#!/usr/bin/env node
// Builds the animated name tag and the like, comment, share, save and follow/subscribe buttons as one HyperFrames scene.
// Every name, handle, colour and time comes from the config. Nothing is filled in for the user.
// Usage: node build_cta.mjs work/cta.json --platform instagram|youtube --out project/compositions/cta.html [--sfx work/cta_sfx.json]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { parseArgs } from "node:util";

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: { platform: { type: "string" }, out: { type: "string" }, sfx: { type: "string" } },
});
if (!positionals[0] || !o.out || !["instagram", "youtube"].includes(o.platform)) {
  console.error("Usage: node build_cta.mjs work/cta.json --platform instagram|youtube --out compositions/cta.html [--sfx work/cta_sfx.json]");
  process.exit(2);
}
const cfg = JSON.parse(readFileSync(positionals[0], "utf8"));

const W = 1080;
const SAFE_TOP = 269; // app header
const SAFE_BOTTOM = 1040; // captions start below this
const HEIGHT = { name: 150, like: 150, comment: 150, share: 150, save: 150, follow: 170 };
const LEAST = { name: 2, like: 1.6, comment: 2, share: 1.8, save: 1.6, follow: 2 };
const LIMIT = { name: 40, role: 45, label: 30, keyword: 20, handle: 32, done: 18 };
const NON_LATIN = /[^\u0000-\u024F\u2000-\u206F]/;
const graphemes = (t) => [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(String(t))].map((g) => g.segment);
const errors = [];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const hex = (v, name) => {
  if (!/^#[0-9a-f]{6}$/i.test(v ?? "")) errors.push(`brand.${name} must be a colour like #1A2B3C`);
  return v;
};
const luminance = (h) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

const duration = Number(cfg.duration);
if (!(duration > 0)) errors.push("duration must be the video length in seconds");
// A look file (scripts/look.mjs apply) supplies the font, theme and card colours. Without it, brand and font are used.
const look = cfg.look ? JSON.parse(readFileSync(cfg.look, "utf8")) : null;
const brand = look ? { accent: look.accent, background: look.card, text: look.text, ...cfg.brand } : (cfg.brand ?? {});
const platformColors = cfg.button_colors !== "brand" && (Boolean(look) || cfg.button_colors === "platform");
const PLATFORM = {
  instagram: { follow: "#0095F6", like: "#FF3040", share: "#0095F6" },
  youtube: { follow: "#FF0033", like: "#FF0033", share: null },
}[o.platform];
const accent = hex(brand.accent, "accent");
const ground = hex(brand.background, "background");
const ink = hex(brand.text, "text");

const items = [];
if (cfg.name_tag) items.push({ ...cfg.name_tag, type: "name" });
for (const c of cfg.cues ?? []) items.push({ ...c });
if (cfg.end) {
  const e = cfg.end[o.platform];
  if (!e) errors.push(`end.${o.platform} is missing`);
  else items.push({ ...e, type: "follow", start: cfg.end.start, duration: cfg.end.duration, top: cfg.end.top });
}
if (items.length === 0) errors.push("nothing to build: add name_tag, cues or end");

items.sort((a, b) => a.start - b.start);
let last = null;
for (const it of items) {
  const at = `${it.type} at ${it.start}s`;
  if (!(it.type in HEIGHT)) {
    errors.push(`unknown type "${it.type}", use like, comment, share or save`);
    continue;
  }
  it.top ??= 290;
  it.duration ??= it.type === "name" ? 3 : 2.4;
  if (!Number.isFinite(it.start) || it.start < 0) errors.push(`${at}: start must be a number`);
  if (it.duration < LEAST[it.type]) errors.push(`${at}: needs at least ${LEAST[it.type]}s`);
  if (it.start + it.duration > duration + 0.001) errors.push(`${at}: ends after the video`);
  if (it.top < SAFE_TOP || it.top + HEIGHT[it.type] > SAFE_BOTTOM) errors.push(`${at}: top must be between ${SAFE_TOP} and ${SAFE_BOTTOM - HEIGHT[it.type]}`);
  for (const [key, max] of Object.entries(LIMIT)) {
    if (it[key] && graphemes(it[key]).length > max) errors.push(`${at}: ${key} is too long, use at most ${max} characters`);
  }
  if (it.type === "name" && !it.name) errors.push("name_tag.name is missing");
  if (["like", "share", "save"].includes(it.type) && !it.label) errors.push(`${at}: label is missing`);
  if (it.type === "comment" && !it.keyword && !it.label) errors.push(`${at}: add a keyword or a label`);
  if (it.type === "follow" && (!it.label || !it.done)) errors.push(`end.${o.platform}: label and done are required, for example "Follow" and "Following"`);
  if (last && it.start < last.start + last.duration - 0.001) errors.push(`${at}: overlaps ${last.type}, show one at a time`);
  last = it;
}
const allText = items.flatMap((i) => [i.name, i.role, i.label, i.keyword, i.handle, i.done]).filter(Boolean).join(" ");
const font = cfg.font ?? {};
if (!look && NON_LATIN.test(allText) && !font.file && !font.local) {
  errors.push("this text is not in Latin letters: set font.file (a file in assets/fonts) or font.local (a font installed on this computer)");
}
if (errors.length) {
  for (const e of errors) console.log(`[FAIL] ${e}`);
  console.log("CTA_OK=false");
  process.exit(1);
}
if (contrast(ink, ground) < 4.5) console.log("[WARN] brand.text is hard to read on brand.background");

const button = platformColors ? PLATFORM.follow : accent;
const onButton = platformColors ? "#FFFFFF" : contrast("#ffffff", accent) >= contrast("#111111", accent) ? "#ffffff" : "#111111";
const tint = (type) => (platformColors ? (PLATFORM[type] ?? ink) : accent);
const edge = platformColors ? (luminance(ground) > 0.5 ? "rgba(0,0,0,0.10)" : "rgba(255,255,255,0.16)") : accent;
const doneFill = platformColors ? (look?.done ?? (luminance(ground) > 0.5 ? "#E7E9ED" : "#363636")) : "transparent";
const heavy = look?.bold ?? 900;
const medium = look?.weight ?? 700;
const face = look
  ? look.fontCss
  : font.file
  ? `@font-face { font-family: "CtaFont"; src: url("${esc(font.file)}"); font-weight: 100 900; }`
  : font.local
    ? `@font-face { font-family: "CtaFont"; src: local("${esc(font.local)}"); font-weight: 100 900; }`
    : "";
const family = look ? `"${esc(look.family)}", Inter, sans-serif` : face ? `"CtaFont", Inter, sans-serif` : `${font.family ? `"${esc(font.family)}", ` : ""}Inter, sans-serif`;
const fit = (text, base, room) => {
  const n = graphemes(text).length;
  return Math.max(28, Math.min(base, Math.floor(room / (n * (NON_LATIN.test(text) ? 0.74 : 0.6)))));
};

const ICON = {
  like: `<svg viewBox="0 0 48 48"><path class="line" d="M24 41S6 30 6 17.5C6 11 10.7 7 15.5 7c3.700 0 6.700 2 8.500 5.200C25.800 9 28.800 7 32.500 7 37.300 7 42 11 42 17.500 42 30 24 41 24 41Z"/><path class="fill" d="M24 41S6 30 6 17.5C6 11 10.7 7 15.5 7c3.700 0 6.700 2 8.500 5.200C25.800 9 28.800 7 32.500 7 37.300 7 42 11 42 17.500 42 30 24 41 24 41Z"/></svg>`,
  comment: `<svg viewBox="0 0 48 48"><path class="line" d="M10 8h28a5 5 0 0 1 5 5v17a5 5 0 0 1-5 5H23l-10 8v-8h-3a5 5 0 0 1-5-5V13a5 5 0 0 1 5-5Z"/><circle class="dot" cx="15" cy="21.500" r="2.800"/><circle class="dot" cx="24" cy="21.500" r="2.800"/><circle class="dot" cx="33" cy="21.500" r="2.800"/></svg>`,
  share: `<svg viewBox="0 0 48 48"><path class="fill" d="M44 5 3 20.500l14 6.300Z"/><path class="fill soft" d="M44 5 17 26.800 20.500 43Z"/><path class="fill" d="M44 5 20.500 43l5.500-12.500 9.500 4.500Z"/></svg>`,
  save: `<svg viewBox="0 0 48 48"><path class="line" d="M12 6h24v36L24 33 12 42Z"/><path class="fill" d="M12 6h24v36L24 33 12 42Z"/></svg>`,
};

const html = [];
const js = [];
const sfx = [];
const cue = (tag, time) => sfx.push({ tag, time: Math.round(time * 1000) / 1000 });
items.forEach((it, i) => {
  const id = `cta-${i + 1}-${it.type}`;
  const s = it.start;
  const e = s + it.duration;
  const card = `#${id}-card`;
  const leave = (extra = "") => js.push(`tl.to("${card}", { opacity: 0, scale: 0.92${extra}, duration: 0.22, ease: "power2.in" }, ${(e - 0.24).toFixed(3)});`);
  const open = `<div id="${id}" class="clip slot" style="top:${it.top}px" data-start="${s}" data-duration="${it.duration}" data-track-index="0">`;
  if (it.type === "name") {
    const size = fit(it.name, 60, 800);
    html.push(`${open}<div id="${id}-card" class="tag"><div id="${id}-bar" class="bar"></div><div class="who"><div id="${id}-name" class="name" style="font-size:${size}px">${esc(it.name)}</div>${it.role ? `<div id="${id}-role" class="role" style="font-size:${fit(it.role, 34, 800)}px">${esc(it.role)}</div>` : ""}</div></div></div>`);
    js.push(`tl.fromTo("${card}", { opacity: 0, x: -90 }, { opacity: 1, x: 0, duration: 0.4, ease: "power3.out" }, ${s});`);
    js.push(`tl.fromTo("#${id}-bar", { scaleY: 0 }, { scaleY: 1, duration: 0.4, ease: "power3.out" }, ${(s + 0.12).toFixed(3)});`);
    if (it.role) js.push(`tl.fromTo("#${id}-role", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" }, ${(s + 0.3).toFixed(3)});`);
    leave(", x: -60");
    cue("whip_pan", s);
    return;
  }
  if (it.type === "follow") {
    const tap = s + Math.min(0.9, it.duration * 0.4);
    html.push(`${open}<div id="${id}-card" class="card follow">${it.handle ? `<div class="handle" style="font-size:${fit(it.handle, 40, 430)}px">${esc(it.handle)}</div>` : ""}<div id="${id}-btn" class="btn"><div id="${id}-on" class="btn-bg"></div><span id="${id}-a" class="state a" style="font-size:${fit(it.label, 42, 320)}px">${esc(it.label)}</span><span id="${id}-b" class="state b" style="font-size:${fit(`${it.done} ok`, 42, 340)}px">${esc(it.done)} &#10003;</span></div><div id="${id}-ring" class="ring"></div></div></div>`);
    js.push(`tl.fromTo("${card}", { opacity: 0, y: 70, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: "back.out(1.6)" }, ${s});`);
    js.push(`tl.to("#${id}-btn", { scale: 0.9, duration: 0.1, ease: "power2.in" }, ${tap.toFixed(3)});`);
    js.push(`tl.to("#${id}-btn", { scale: 1, duration: 0.35, ease: "back.out(3)" }, ${(tap + 0.1).toFixed(3)});`);
    js.push(`tl.fromTo("#${id}-ring", { opacity: 0.9, scale: 0.2 }, { opacity: 0, scale: 1.5, duration: 0.5, ease: "power2.out", immediateRender: false }, ${(tap + 0.08).toFixed(3)});`);
    js.push(`tl.to(["#${id}-on", "#${id}-a"], { opacity: 0, duration: 0.12 }, ${(tap + 0.1).toFixed(3)});`);
    js.push(`tl.fromTo("#${id}-b", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.22, ease: "power2.out" }, ${(tap + 0.16).toFixed(3)});`);
    if (e < duration - 0.05) leave();
    cue("card_pop", s);
    cue("ui_click", tap + 0.08);
    cue("follow_chime", tap + 0.2);
    return;
  }
  const text = it.type === "comment" && it.keyword ? it.keyword : it.label;
  const letters = graphemes(text);
  const size = fit(text, 56, 400);
  const typed = it.type === "comment" && it.keyword;
  const words = typed
    ? `<div class="copy">${it.label ? `<div class="small" style="font-size:${fit(it.label, 30, 400)}px">${esc(it.label)}</div>` : ""}<div class="big" style="font-size:${size}px">${letters.map((l, n) => `<span id="${id}-l${n}">${l === " " ? "&nbsp;" : esc(l)}</span>`).join("")}<i id="${id}-caret" class="caret"></i></div></div>`
    : `<div class="copy"><div class="big" style="font-size:${size}px">${esc(text)}</div></div>`;
  const bits = it.type === "like" ? Array.from({ length: 8 }, (_, n) => `<b id="${id}-p${n}" class="bit"></b>`).join("") : "";
  const trail = it.type === "share" ? `<i id="${id}-t1" class="trail"></i><i id="${id}-t2" class="trail two"></i>` : "";
  html.push(`${open}<div id="${id}-card" class="card" style="--c:${tint(it.type)}"><div class="icon">${trail}<div id="${id}-icon" class="glyph ${it.type}">${ICON[it.type]}</div>${bits}</div>${words}</div></div>`);
  js.push(`tl.fromTo("${card}", { opacity: 0, y: 50, scale: 0.8 }, { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: "back.out(1.8)" }, ${s});`);
  cue("card_pop", s);
  const hit = s + 0.55;
  if (it.type === "like" || it.type === "save") {
    js.push(`tl.fromTo("#${id}-icon .fill", { opacity: 0, scale: 0.3, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2.5)" }, ${hit.toFixed(3)});`);
    js.push(`tl.fromTo("#${id}-icon", { scale: 1 }, { scale: 1.25, duration: 0.14, yoyo: true, repeat: 1, ease: "power2.out" }, ${hit.toFixed(3)});`);
    cue("ui_click", hit);
  }
  if (it.type === "like") {
    for (let n = 0; n < 8; n++) {
      const a = (n / 8) * Math.PI * 2;
      js.push(`tl.fromTo("#${id}-p${n}", { opacity: 0, x: 0, y: 0, scale: 1 }, { keyframes: [{ opacity: 1, duration: 0.05 }, { x: ${(Math.cos(a) * 74).toFixed(1)}, y: ${(Math.sin(a) * 74).toFixed(1)}, opacity: 0, scale: 0.3, duration: 0.5, ease: "power2.out" }] }, ${hit.toFixed(3)});`);
    }
  }
  if (it.type === "comment") {
    js.push(`tl.fromTo("#${id}-icon .dot", { opacity: 0.25 }, { opacity: 1, duration: 0.14, stagger: 0.12, yoyo: true, repeat: 1 }, ${(s + 0.3).toFixed(3)});`);
    if (typed) {
      const step = Math.min(0.09, (it.duration - 1.2) / letters.length);
      letters.forEach((_, n) => js.push(`tl.set("#${id}-l${n}", { opacity: 1 }, ${(hit + n * step).toFixed(3)});`));
      js.push(`tl.fromTo("#${id}-caret", { opacity: 1 }, { opacity: 0, duration: 0.01, repeat: 4, yoyo: true, delay: 0.2, repeatDelay: 0.22, immediateRender: false }, ${(hit + letters.length * step).toFixed(3)});`);
      cue("counter_tick", hit);
    }
  }
  if (it.type === "share") {
    js.push(`tl.to("#${id}-icon", { x: -14, y: 12, rotation: -8, duration: 0.18, ease: "power2.out" }, ${hit.toFixed(3)});`);
    js.push(`tl.to("#${id}-icon", { x: 150, y: -130, rotation: 8, scale: 0.6, opacity: 0, duration: 0.42, ease: "power2.in" }, ${(hit + 0.18).toFixed(3)});`);
    js.push(`tl.fromTo(["#${id}-t1", "#${id}-t2"], { opacity: 0, scaleX: 0 }, { keyframes: [{ opacity: 0.9, scaleX: 1, duration: 0.2 }, { opacity: 0, duration: 0.25 }] }, ${(hit + 0.3).toFixed(3)});`);
    js.push(`tl.set("#${id}-icon", { x: -70, y: 60, rotation: 0, scale: 1 }, ${(hit + 0.64).toFixed(3)});`);
    js.push(`tl.to("#${id}-icon", { x: 0, y: 0, opacity: 1, duration: 0.3, ease: "back.out(1.6)" }, ${(hit + 0.66).toFixed(3)});`);
    cue("whip_pan", hit + 0.18);
  }
  leave();
});

const scene = `<template>
  <style>
    ${face}
    #root { position: relative; width: ${W}px; height: 1920px; overflow: hidden; pointer-events: none; font-family: ${family}; color: ${ink}; }
    #root .slot { position: absolute; left: 65px; right: 65px; display: flex; justify-content: center; }
    #root .slot:has(.tag) { justify-content: flex-start; }
    #root .card { position: relative; display: flex; align-items: center; gap: 28px; height: 150px; padding: 0 46px 0 34px; border-radius: 40px; background: ${ground}; border: 3px solid ${edge}; box-shadow: 0 18px 50px rgba(0,0,0,0.45); }
    #root .icon { position: relative; width: 92px; height: 92px; flex: none; }
    #root .glyph, #root .glyph svg { width: 92px; height: 92px; display: block; overflow: visible; }
    #root .line { fill: none; stroke: var(--c); stroke-width: 3.5; stroke-linejoin: round; }
    #root .fill, #root .dot { fill: var(--c); }
    #root .soft { opacity: 0.6; }
    #root .bit { position: absolute; left: 39px; top: 39px; width: 14px; height: 14px; border-radius: 50%; background: var(--c); opacity: 0; }
    #root .trail { position: absolute; left: 0; top: 74px; width: 84px; height: 6px; border-radius: 3px; background: var(--c); opacity: 0; rotate: -40deg; }
    #root .trail.two { left: 24px; top: 88px; width: 56px; }
    #root .small { font-weight: ${medium}; line-height: 1.3; opacity: 0.85; white-space: nowrap; }
    #root .big { font-weight: ${heavy}; line-height: 1.25; white-space: nowrap; }
    #root .big span { opacity: 0; }
    #root .caret { display: inline-block; width: 5px; height: 0.85em; margin-left: 6px; background: var(--c); vertical-align: -0.08em; opacity: 0; }
    #root .tag { display: flex; align-items: stretch; gap: 24px; height: 150px; padding: 20px 44px 20px 24px; border-radius: 20px; background: ${ground}; box-shadow: 0 18px 50px rgba(0,0,0,0.45); }
    #root .bar { width: 10px; border-radius: 5px; background: ${accent}; transform-origin: 50% 0; }
    #root .who { display: flex; flex-direction: column; justify-content: center; }
    #root .name { font-weight: ${heavy}; line-height: 1.2; white-space: nowrap; }
    #root .role { font-weight: ${medium}; line-height: 1.35; opacity: 0.85; white-space: nowrap; }
    #root .follow { height: 170px; padding: 0 34px 0 46px; }
    #root .handle { font-weight: ${medium}; white-space: nowrap; }
    #root .btn { position: relative; width: 370px; height: 104px; border-radius: 52px; border: 3px solid ${platformColors ? "transparent" : accent}; background: ${doneFill}; overflow: hidden; }
    #root .btn-bg { position: absolute; inset: -3px; background: ${button}; }
    #root .state { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-weight: ${heavy}; white-space: nowrap; }
    #root .a { color: ${onButton}; }
    #root .b { opacity: 0; }
    #root .ring { position: absolute; right: 149px; top: 15px; width: 140px; height: 140px; border-radius: 50%; border: 6px solid ${ink}; opacity: 0; }
  </style>
  <div id="root" data-composition-id="cta" data-start="0" data-duration="${duration}" data-width="${W}" data-height="1920">
    ${html.join("\n    ")}
  </div>
  <script>
    window.__timelines = window.__timelines || {};
    const tl = gsap.timeline({ paused: true });
    ${js.join("\n    ")}
    window.__timelines["cta"] = tl;
  </script>
</template>
`;
mkdirSync(dirname(o.out), { recursive: true });
writeFileSync(o.out, scene);
sfx.sort((a, b) => a.time - b.time);
if (o.sfx) writeFileSync(o.sfx, JSON.stringify(sfx, null, 2) + "\n");
console.log(items.map((i) => `${i.start}s ${i.type}`).join(", "));
console.log(`CTA_OK=true -> ${o.out}`);
