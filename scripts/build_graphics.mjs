#!/usr/bin/env node
// Builds explainer graphics from what the speaker says, in the chosen look, as one HyperFrames scene.
//   node build_graphics.mjs work/graphics.json --out project/compositions/graphics.html [--sfx work/graphics_sfx.json] [--cta work/cta.json]
//   node build_graphics.mjs work/graphics.json --preview work/frame.jpg --out work/graphics.html
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const FONTS = join(dirname(fileURLToPath(import.meta.url)), "..", "assets", "fonts");
const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: { out: { type: "string" }, sfx: { type: "string" }, cta: { type: "string" }, preview: { type: "string" } },
});
if (!positionals[0] || !o.out) {
  console.error("Usage: node build_graphics.mjs work/graphics.json --out compositions/graphics.html [--sfx FILE] [--cta work/cta.json] [--preview frame.jpg]");
  process.exit(2);
}
const cfg = JSON.parse(readFileSync(positionals[0], "utf8"));
if (!cfg.look || !existsSync(cfg.look)) {
  console.error("error: graphics.json needs look, the file made by look.mjs apply");
  process.exit(2);
}
const look = JSON.parse(readFileSync(cfg.look, "utf8"));
const TYPES = ["counter", "comparison", "steps", "checklist", "bars", "ring", "flow", "phone"];
const X = 90;
const WIDTH = 900;
const ZONE = { top: { y: 285, h: 515 }, full: { y: 285, h: 755 } };

const errors = [];
const warnings = [];
// Cards stop above the speaker's head. head_top is the highest point of the hair in a 1920 px tall frame.
const LEAST = 380;
if (Number.isFinite(cfg.head_top)) ZONE.top.h = Math.min(515, cfg.head_top - 25 - ZONE.top.y);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const t3 = (n) => Number(n).toFixed(3);
const graphemes = (t) => [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(String(t))].length;
const words = (t) => String(t ?? "").trim().split(/\s+/).filter(Boolean).length;
const longest = (list) => list.flatMap((t) => String(t).trim().split(/\s+/)).reduce((a, b) => (graphemes(b) > graphemes(a) ? b : a), "");
const fit = (text, base, room, least = 30) => Math.max(least, Math.min(base, Math.floor(room / (graphemes(text) * (/[^\u0000-\u024F\u2000-\u20BF]/.test(text) ? 0.76 : 0.6)))));
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const luminance = (h) => {
  const [r, g, b] = rgb(h).map((c) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
// Soft accents are deepened (or lifted) for bars, rings and lines until they show on the card.
const visible = (color, least) => {
  const goal = luminance(look.card) > 0.5 ? 0 : 255;
  let c = color;
  for (let i = 0; i < 14 && contrast(c, look.card) < least; i++) c = `#${rgb(c).map((v) => Math.round(v + (goal - v) * 0.1).toString(16).padStart(2, "0")).join("")}`;
  return c;
};
const fill = visible(look.accent, 2.2);
const strong = visible(look.accent, 3.2);
const onFill = contrast("#FFFFFF", fill) >= 3 ? "#FFFFFF" : "#15171C";
const soft = luminance(look.card) > 0.5 ? "rgba(20,24,32,0.09)" : "rgba(255,255,255,0.13)";
const number = (v, it) => `${it.prefix ?? ""}${Number(v).toLocaleString(it.locale ?? (it.prefix === "₹" ? "en-IN" : "en-US"), { maximumFractionDigits: it.decimals ?? 0, minimumFractionDigits: it.decimals ?? 0 })}${it.suffix ?? ""}`;

// ---------- checks ----------
const duration = Number(cfg.duration);
if (!(duration > 0)) errors.push("duration must be the video length in seconds");
const items = [...(cfg.items ?? [])].sort((a, b) => a.start - b.start);
if (items.length === 0) errors.push("nothing to build: add items");
const LIST = { steps: [2, 4], checklist: [2, 4], bars: [2, 5], flow: [2, 4], phone: [2, 5] };
let last = null;
let covered = 0;
for (const it of items) {
  const at = `${it.type} at ${it.start}s`;
  if (!TYPES.includes(it.type)) {
    errors.push(`unknown type "${it.type}", use ${TYPES.join(", ")}`);
    continue;
  }
  it.zone ??= it.type === "phone" ? "full" : "top";
  if (!ZONE[it.zone]) errors.push(`${at}: zone must be top or full`);
  if (it.zone === "top") {
    if (!Number.isFinite(cfg.head_top)) errors.push(`${at}: set head_top, measured from a frame of the video, or use zone "full"`);
    else if (ZONE.top.h < LEAST) errors.push(`${at}: a card would cover the speaker's head, use zone "full"`);
  }
  if (!Number.isFinite(it.start) || !Number.isFinite(it.duration)) errors.push(`${at}: start and duration must be numbers`);
  if (it.duration < 2 || it.duration > 7) errors.push(`${at}: keep it on screen for 2 to 7 seconds`);
  if (it.start + it.duration > duration + 0.001) errors.push(`${at}: ends after the video`);
  if (last && it.start < last.start + last.duration) errors.push(`${at}: overlaps the ${last.type} before it`);
  const short = (text, max, name) => words(text) > max && errors.push(`${at}: ${name} has ${words(text)} words, limit is ${max}`);
  short(it.title, 6, "the title");
  short(it.label, 6, "the label");
  if (LIST[it.type]) {
    const [low, high] = LIST[it.type];
    if (!Array.isArray(it.items) || it.items.length < low || it.items.length > high) errors.push(`${at}: needs ${low} to ${high} items`);
    for (const x of it.items ?? []) short(x.label ?? x, 4, `"${x.label ?? x}"`);
    if (["steps", "checklist", "bars"].includes(it.type) && ZONE[it.zone] && (ZONE[it.zone].h - 80 - (it.title ? 82 : 0)) / (it.items?.length || 1) < 62) errors.push(`${at}: too many items for this space, use zone "full" or fewer items`);
    if (it.at && it.at.length !== it.items?.length) errors.push(`${at}: at needs one time for each item`);
  }
  if (it.type === "bars" && it.items?.some((x) => !(x.value >= 0))) errors.push(`${at}: every bar needs a value of 0 or more`);
  if (it.type === "counter" && ![it.from, it.to].every(Number.isFinite)) errors.push(`${at}: from and to must be numbers`);
  if (it.type === "ring" && !(it.value >= 0 && it.value <= 100)) errors.push(`${at}: value must be 0 to 100`);
  if (it.type === "comparison") {
    if (!it.left?.title || !it.right?.title) errors.push(`${at}: left.title and right.title are required`);
    for (const s of [it.left, it.right]) {
      short(s?.title, 3, "a side title");
      if ((s?.points ?? []).length > 3) errors.push(`${at}: at most 3 points on a side`);
      for (const p of s?.points ?? []) short(p, 3, `"${p}"`);
    }
  }
  for (const time of it.at ?? []) if (!(time >= it.start && time <= it.start + it.duration - 0.4)) errors.push(`${at}: the time ${time} is outside the graphic`);
  covered += it.duration || 0;
  last = it;
}
if (duration > 0 && covered / duration > 0.5) warnings.push(`graphics cover ${Math.round((covered / duration) * 100)}% of the video. Keep the speaker visible for at least half of it`);
if (o.cta) {
  const c = JSON.parse(readFileSync(o.cta, "utf8"));
  const busy = [c.name_tag && { n: "name tag", ...c.name_tag }, ...(c.cues ?? []).map((x) => ({ n: `${x.type} button`, ...x })), c.end && { n: "ending", ...c.end }].filter(Boolean);
  for (const it of items) for (const b of busy) if (it.start < b.start + (b.duration ?? 3) && b.start < it.start + it.duration) errors.push(`${it.type} at ${it.start}s: shares its time with the ${b.n} at ${b.start}s`);
}
for (const w of warnings) console.log(`[WARN] ${w}`);
if (errors.length) {
  for (const e of errors) console.log(`[FAIL] ${e}`);
  console.log("GRAPHICS_OK=false");
  process.exit(1);
}

// ---------- drawing ----------
const sfx = [];
const cue = (tag, time) => sfx.push({ tag, time: Math.round(time * 1000) / 1000 });

function draw(it, id) {
  const js = [];
  const full = it.zone === "full";
  const z = ZONE[it.zone];
  const s = it.start;
  const e = s + it.duration;
  const n = it.items?.length ?? 0;
  const from = s + 0.45;
  const room = Math.max(0.2, it.duration - 1.6);
  const when = (i, count = n) => it.at?.[i] ?? from + (count > 1 ? (Math.min(room, count * 0.8) * i) / count : 0);
  const pop = (sel, t, extra = "y: 34") => js.push(`tl.fromTo("${sel}", { opacity: 0, ${extra} }, { opacity: 1, x: 0, y: 0, scale: 1, duration: 0.38, ease: "power3.out" }, ${t3(t)});`);
  const head = it.title ? `<div class="head" style="font-size:${fit(it.title, 50, 800)}px">${esc(it.title)}</div>` : "";
  const bodyH = z.h - 80 - (it.title ? 82 : 0);
  let body = "";
  let cls = "";

  if (it.type === "counter") {
    const steps = Math.max(12, Math.min(45, Math.round(Math.min(1.5, it.duration - 1.2) * 30)));
    const run = Math.min(1.5, it.duration - 1.2);
    const begin = it.at?.[0] ?? from;
    const longest = [number(it.from, it), number(it.to, it)].sort((a, b) => graphemes(b) - graphemes(a))[0];
    body = `<div class="mid" style="height:${bodyH}px"><div id="${id}-n" class="big" style="font-size:${fit(longest, full ? 230 : 190, 800)}px">${esc(number(it.from, it))}</div>${it.label ? `<div id="${id}-l" class="sub" style="font-size:${fit(it.label, 54, 800)}px">${esc(it.label)}</div>` : ""}</div>`;
    for (let i = 1; i <= steps; i++) {
      const p = 1 - (1 - i / steps) ** 3;
      js.push(`tl.set("#${id}-n", { textContent: ${JSON.stringify(number(i === steps ? it.to : it.from + (it.to - it.from) * p, it))} }, ${t3(begin + (run * i) / steps)});`);
    }
    js.push(`tl.to("#${id}-n", { scale: 1.07, duration: 0.14, yoyo: true, repeat: 1, ease: "power2.out" }, ${t3(begin + run)});`);
    if (it.label) pop(`#${id}-l`, begin + 0.15);
    cue("counter_tick", begin);
    cue("card_pop", begin + run);
  } else if (it.type === "ring") {
    const size = Math.min(bodyH, full ? 520 : 390);
    const r = 42;
    const round = 2 * Math.PI * r;
    const begin = it.at?.[0] ?? from;
    const run = Math.min(1.3, it.duration - 1.2);
    body = `<div class="${full ? "mid" : "row"}" style="height:${bodyH}px"><div class="ring" style="width:${size}px;height:${size}px"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="${r}" fill="none" stroke="${soft}" stroke-width="11"/><circle id="${id}-r" cx="50" cy="50" r="${r}" fill="none" stroke="${fill}" stroke-width="11" stroke-linecap="${it.value > 0 ? "round" : "butt"}" stroke-dasharray="${round.toFixed(2)}" stroke-dashoffset="${round.toFixed(2)}" transform="rotate(-90 50 50)"/></svg><div id="${id}-n" class="inring" style="font-size:${Math.round(size * 0.27)}px">0%</div></div>${it.label ? `<div id="${id}-l" class="sub wrap" style="font-size:${fit(longest([it.label]), full ? 60 : 56, full ? 800 : 380)}px;${full ? "max-width:800px;" : "text-align:left;"}">${esc(it.label)}</div>` : ""}</div>`;
    js.push(`tl.to("#${id}-r", { strokeDashoffset: ${(round * (1 - it.value / 100)).toFixed(2)}, duration: ${t3(run)}, ease: "power2.out" }, ${t3(begin)});`);
    for (let i = 1; i <= 30; i++) js.push(`tl.set("#${id}-n", { textContent: "${Math.round(it.value * (1 - (1 - i / 30) ** 2))}%" }, ${t3(begin + (run * i) / 30)});`);
    if (it.label) pop(`#${id}-l`, begin + 0.2);
    cue("counter_tick", begin);
  } else if (it.type === "steps" || it.type === "checklist") {
    const h = Math.min(full ? 150 : 104, Math.floor(bodyH / n));
    const size = Math.min(...it.items.map((x) => fit(x, full ? 62 : 52, 760)));
    const mark = (i) => it.type === "steps"
      ? `<b class="dot" style="background:${fill};color:${onFill}">${i + 1}</b>`
      : it.mark === "cross"
        ? `<b class="dot" style="background:#E5484D"><svg viewBox="0 0 24 24"><path id="${id}-m${i}" d="M7 7 17 17M17 7 7 17" class="tick"/></svg></b>`
        : `<b class="dot" style="background:${fill}"><svg viewBox="0 0 24 24"><path id="${id}-m${i}" d="M5.500 12.500 10 17 18.500 7.500" class="tick" style="stroke:${onFill}"/></svg></b>`;
    body = `<div class="list" style="height:${bodyH}px;--d:${Math.min(full ? 92 : 72, h - 12)}px">${it.items.map((x, i) => `<div id="${id}-i${i}" class="line" style="height:${h}px;font-size:${size}px">${mark(i)}<span>${esc(x)}</span></div>`).join("")}</div>`;
    it.items.forEach((_, i) => {
      pop(`#${id}-i${i}`, when(i), "x: -46");
      if (it.type === "checklist") js.push(`tl.fromTo("#${id}-m${i}", { strokeDashoffset: 32 }, { strokeDashoffset: 0, duration: 0.3, ease: "power2.out" }, ${t3(when(i) + 0.2)});`);
      cue(it.type === "steps" ? "card_pop" : "ui_click", when(i));
    });
  } else if (it.type === "bars") {
    const top = Math.max(...it.items.map((x) => x.value), 1);
    const h = Math.min(full ? 140 : 100, Math.floor(bodyH / n));
    const size = Math.min(...it.items.map((x) => fit(x.label, 42, 235, 26)));
    const best = it.highlight ?? it.items.findIndex((x) => x.value === top);
    body = `<div class="list" style="height:${bodyH}px">${it.items.map((x, i) => `<div id="${id}-i${i}" class="bar" style="height:${h}px"><span class="name" style="font-size:${size}px">${esc(x.label)}</span><span class="track"><i id="${id}-b${i}" style="width:${Math.max(2, (x.value / top) * 100).toFixed(1)}%;height:${Math.round(h * 0.56)}px;background:${i === best ? fill : luminance(look.card) > 0.5 ? "#C3C9D2" : "#5A606B"}"></i></span><span id="${id}-v${i}" class="value" style="font-size:${fit(number(x.value, it), 44, 165, 26)}px;${i === best ? `color:${strong}` : ""}">${esc(number(x.value, it))}</span></div>`).join("")}</div>`;
    it.items.forEach((_, i) => {
      pop(`#${id}-i${i}`, when(i), "x: -30");
      js.push(`tl.fromTo("#${id}-b${i}", { scaleX: 0 }, { scaleX: 1, duration: 0.65, ease: "power3.out" }, ${t3(when(i) + 0.1)});`);
      pop(`#${id}-v${i}`, when(i) + 0.45, "x: -16");
      cue("card_pop", when(i));
    });
  } else if (it.type === "comparison") {
    const nameSize = Math.min(...[it.left, it.right].map((x) => fit(x.title, 60, 300, 30)));
    const points = [...(it.left.points ?? []), ...(it.right.points ?? [])];
    const pointSize = Math.min(...points.map((q) => fit(q, 42, 390, 28)), 42);
    const side = (x, k) => {
      const win = it.winner === k;
      return `<div id="${id}-${k}" class="side" style="height:${bodyH}px;${win ? `border-color:${fill}` : ""}"><div class="name" style="font-size:${nameSize}px;${win ? `color:${strong}` : ""}">${esc(x.title)}</div>${(x.points ?? []).map((p, i) => `<div id="${id}-${k}${i}" class="point" style="font-size:${pointSize}px">${esc(p)}</div>`).join("")}${win ? `<b id="${id}-w" class="dot win" style="background:${fill}"><svg viewBox="0 0 24 24"><path d="M5.500 12.500 10 17 18.500 7.500" class="tick" style="stroke:${onFill}"/></svg></b>` : ""}</div>`;
    };
    const [a, b] = it.at ?? [from, from + Math.min(0.7, room / 2)];
    body = `<div class="row" style="height:${bodyH}px;gap:34px">${side(it.left, "left")}${side(it.right, "right")}<div id="${id}-vs" class="vs" style="background:${look.card};color:${look.text};border-color:${soft}">VS</div></div>`;
    pop(`#${id}-left`, a, "x: -70");
    pop(`#${id}-right`, b, "x: 70");
    js.push(`tl.fromTo("#${id}-vs", { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2)" }, ${t3(b + 0.15)});`);
    [["left", a], ["right", b]].forEach(([k, t]) => (it[k].points ?? []).forEach((_, i) => pop(`#${id}-${k}${i}`, t + 0.25 + i * 0.18, "y: 18")));
    if (it.winner) {
      js.push(`tl.fromTo("#${id}-w", { opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(2.2)" }, ${t3(Math.min(e - 0.9, b + 1))});`);
      cue("follow_chime", Math.min(e - 0.9, b + 1));
    }
    cue("card_pop", a);
    cue("card_pop", b);
  } else if (it.type === "flow") {
    // Two or three boxes fit in a row. Four, or any full screen flow, run downwards.
    const down = full || n > 3;
    const gap = down ? 44 : 62;
    const w = down ? 640 : Math.floor((820 - gap * (n - 1)) / n);
    const h = down ? Math.min(112, Math.floor((bodyH - gap * (n - 1)) / n)) : 190;
    const size = down ? Math.min(...it.items.map((x) => fit(x, 50, w - 60, 28))) : fit(longest(it.items), 48, w - 40, 24);
    body = `<div class="flow ${down ? "down" : ""}" style="height:${bodyH}px;gap:${gap}px">${it.items.map((x, i) => `<div id="${id}-i${i}" class="node" style="width:${w}px;height:${h}px;font-size:${size}px;${i === n - 1 ? `background:${fill};color:${onFill};border-color:${fill}` : ""}">${esc(x)}${i < n - 1 ? `<svg id="${id}-a${i}" class="arrow" viewBox="0 0 40 40" style="${down ? `left:50%;margin-left:-20px;bottom:${-gap / 2 - 20}px;rotate:90deg` : `top:50%;margin-top:-20px;right:${-gap / 2 - 22}px`}"><path d="M5 20H33M22 9 33 20 22 31" fill="none" stroke="${strong}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>` : ""}</div>`).join("")}</div>`;
    it.items.forEach((_, i) => {
      pop(`#${id}-i${i}`, when(i), down ? "y: -26" : "x: -30");
      if (i) js.push(`tl.fromTo("#${id}-a${i - 1}", { opacity: 0 }, { opacity: 1, duration: 0.2 }, ${t3(when(i) - 0.1)});`);
      cue("paper_slide", when(i));
    });
  } else {
    const h = Math.min(132, Math.floor((z.h - 170) / n));
    const size = Math.min(...it.items.map((x) => fit(x, 42, 400, 26)));
    const tap = it.tap ?? n - 1;
    const press = it.at?.[tap] ?? Math.min(e - 0.9, from + 0.4 + n * 0.12 + 0.5);
    cls = "device";
    body = `<div class="bezel" style="border-color:${luminance(look.card) > 0.5 ? "#22262E" : "#3A3F49"}"><div class="screen" style="background:${look.card}"><div class="pill"></div><div class="app" style="font-size:${fit(it.title ?? "", 46, 480, 28)}px">${esc(it.title ?? "")}</div>${it.items.map((x, i) => `<div id="${id}-i${i}" class="cell" style="height:${h - 14}px;font-size:${size}px;background:${soft}">${i === tap ? `<i id="${id}-hit" class="hit" style="background:${fill}"></i>` : ""}<span ${i === tap ? `id="${id}-t"` : ""}>${esc(x)}</span><em ${i === tap ? `id="${id}-c"` : ""}>&#8250;</em></div>`).join("")}<div id="${id}-finger" class="finger" style="top:${118 + tap * h + (h - 14) / 2 - 45}px;border-color:${look.text}"></div></div></div>`;
    it.items.forEach((_, i) => pop(`#${id}-i${i}`, from + i * 0.12, "y: 22"));
    js.push(`tl.fromTo("#${id}-finger", { opacity: 0, scale: 1.9 }, { opacity: 0.95, scale: 1, duration: 0.35, ease: "power2.out" }, ${t3(press - 0.35)});`);
    js.push(`tl.to("#${id}-finger", { opacity: 0, scale: 1.5, duration: 0.35, ease: "power2.out" }, ${t3(press + 0.08)});`);
    js.push(`tl.fromTo("#${id}-hit", { opacity: 0 }, { opacity: 1, duration: 0.15 }, ${t3(press)});`);
    js.push(`tl.to(["#${id}-t", "#${id}-c"], { color: "${onFill}", duration: 0.15 }, ${t3(press)});`);
    cue("ui_click", press);
  }

  js.unshift(`tl.fromTo("#${id}-card", { opacity: 0, y: 46, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: "power3.out" }, ${t3(s)});`);
  if (full) js.unshift(`tl.fromTo("#${id}-back", { opacity: 0 }, { opacity: 1, duration: 0.25 }, ${t3(s)});`);
  js.push(`tl.to(${full ? `["#${id}-card", "#${id}-back"]` : `"#${id}-card"`}, { opacity: 0, duration: 0.22, ease: "power2.in" }, ${t3(e - 0.24)});`);
  cue("whip_pan", s);
  const card = cls ? `<div id="${id}-card" class="${cls}" style="height:${z.h}px">${body}</div>` : `<div id="${id}-card" class="card" style="${full ? "background:none;box-shadow:none;" : ""}">${head}${body}</div>`;
  return {
    js,
    html: `${full ? `<div id="${id}-b" class="clip back" data-start="${s}" data-duration="${it.duration}" data-track-index="0"><div id="${id}-back" class="fillback"></div></div>` : ""}<div id="${id}" class="clip slot" style="top:${z.y}px;height:${z.h}px" data-start="${s}" data-duration="${it.duration}" data-track-index="1">${card}</div>`,
  };
}

const backdrop = luminance(look.card) > 0.5 ? "#F1F3F6" : "#14161B";
const css = (fontCss) => `${fontCss}
#root { position: relative; width: 1080px; height: 1920px; overflow: hidden; pointer-events: none; font-family: "${look.family}", sans-serif; font-weight: ${look.weight}; color: ${look.text}; }
#root * { box-sizing: border-box; }
#root .back { position: absolute; inset: 0; } #root .fillback { position: absolute; inset: 0; background: radial-gradient(circle at 50% 32%, color-mix(in srgb, ${backdrop} 90%, ${look.accent}), ${backdrop} 62%); }
#root .slot { position: absolute; left: ${X}px; width: ${WIDTH}px; display: flex; align-items: flex-start; justify-content: center; }
#root .card { width: ${WIDTH}px; padding: 40px; border-radius: 40px; background: ${look.card}; box-shadow: 0 22px 60px rgba(0,0,0,0.35); }
#root .head { height: 82px; line-height: 1.3; font-weight: ${look.bold}; text-align: center; white-space: nowrap; }
#root .mid { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; } #root .row { position: relative; display: flex; align-items: center; justify-content: center; gap: 48px; }
#root .big { font-weight: ${look.bold}; line-height: 1.15; color: ${strong}; white-space: nowrap; } #root .sub { line-height: 1.35; text-align: center; white-space: nowrap; } #root .wrap { white-space: normal; max-width: 430px; }
#root .ring { position: relative; flex: none; } #root .ring svg { width: 100%; height: 100%; display: block; } #root .inring { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-weight: ${look.bold}; }
#root .list { display: flex; flex-direction: column; justify-content: center; } #root .line { display: flex; align-items: center; gap: 30px; font-weight: ${look.bold}; white-space: nowrap; }
#root .dot { flex: none; width: var(--d, 72px); height: var(--d, 72px); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: calc(var(--d, 72px) * 0.58); line-height: 1; } #root .dot svg { width: 66%; height: 66%; }
#root .tick { fill: none; stroke: #FFFFFF; stroke-width: 3.4; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 32; }
#root .bar { display: flex; align-items: center; gap: 22px; } #root .bar .name { flex: none; width: 240px; line-height: 1.2; text-align: right; } #root .track { flex: 1; } #root .track i { display: block; border-radius: 12px; transform-origin: 0 50%; } #root .value { flex: none; width: 170px; font-weight: ${look.bold}; white-space: nowrap; }
#root .side { position: relative; flex: 1; border: 5px solid ${soft}; border-radius: 30px; padding: 26px 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; text-align: center; } #root .side .name { font-weight: ${look.bold}; line-height: 1.3; } #root .point { line-height: 1.35; white-space: nowrap; }
#root .vs { position: absolute; left: 50%; top: 50%; width: 92px; height: 92px; margin: -46px 0 0 -46px; border: 5px solid; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 36px; font-weight: ${look.bold}; } #root .win { position: absolute; top: -26px; right: -18px; }
#root .flow { display: flex; align-items: center; justify-content: center; } #root .flow.down { flex-direction: column; } #root .node { position: relative; flex: none; display: flex; align-items: center; justify-content: center; padding: 0 16px; border: 5px solid ${soft}; border-radius: 28px; text-align: center; line-height: 1.25; font-weight: ${look.bold}; } #root .arrow { position: absolute; width: 40px; height: 40px; }
#root .bezel { width: 600px; height: 100%; padding: 16px; border: 6px solid; border-radius: 62px; background: #0A0B0D; box-shadow: 0 26px 70px rgba(0,0,0,0.4); } #root .screen { position: relative; width: 100%; height: 100%; border-radius: 42px; padding: 0 26px; overflow: hidden; }
#root .pill { width: 130px; height: 10px; margin: 16px auto 0; border-radius: 5px; background: ${soft}; } #root .app { height: 92px; line-height: 92px; font-weight: ${look.bold}; white-space: nowrap; } #root .cell { position: relative; display: flex; align-items: center; padding: 0 26px; margin-bottom: 14px; border-radius: 22px; overflow: hidden; white-space: nowrap; } #root .cell span { position: relative; flex: 1; } #root .cell em { position: relative; font-style: normal; opacity: 0.8; } #root .hit { position: absolute; inset: 0; }
#root .finger { position: absolute; right: 90px; width: 90px; height: 90px; border: 7px solid; border-radius: 50%; background: rgba(140,150,165,0.35); }`;

mkdirSync(dirname(o.out), { recursive: true });
if (o.preview) {
  const type = { ".jpg": "jpeg", ".jpeg": "jpeg", ".png": "png" }[extname(o.preview).toLowerCase()];
  if (!type || !existsSync(o.preview)) {
    console.error("error: the preview frame must be an existing JPG or PNG");
    process.exit(2);
  }
  const photo = `data:image/${type};base64,${readFileSync(o.preview).toString("base64")}`;
  const fonts = look.fontCss.replace(/url\("assets\/fonts\/([^"]+)"\)/g, (_, f) => `url("data:font/woff2;base64,${readFileSync(join(FONTS, f)).toString("base64")}")`);
  const cards = items.map((it, i) => {
    const shifted = { ...it, start: 0, at: it.at?.map((x) => x - it.start) };
    const d = draw(shifted, `g${i + 1}`);
    return { js: d.js, dur: it.duration, html: `<figure><div class="phone"><div class="stage"><div id="root" data-n="${i}">${d.html}</div></div></div><figcaption><b>${i + 1}</b> ${esc(it.type)}, ${it.start}s<br><small>${esc(it.says ?? "")}</small></figcaption></figure>` };
  });
  writeFileSync(o.out, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Choose graphics</title><style>${css(fonts)}
body { margin: 0; padding: 32px; background: #f4f5f7; color: #15171c; font: 18px/1.4 system-ui, sans-serif; } h1 { font-size: 28px; margin: 0 0 6px; } p { color: #59606b; margin: 0 0 24px; } main { display: flex; flex-wrap: wrap; gap: 28px; } figure { margin: 0; width: 324px; } figcaption { padding: 12px 4px; } small { color: #59606b; }
.phone { width: 324px; height: 576px; border-radius: 26px; overflow: hidden; } .stage { width: 1080px; height: 1920px; transform: scale(0.3); transform-origin: 0 0; background: #222 url("${photo}") center / cover; }</style>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script></head><body><h1>Choose the graphics by number</h1><p>Reply with what to keep, change or skip, for example "keep 1 and 3, make 2 a checklist". They replay by themselves.</p><main>${cards.map((c) => c.html).join("")}</main>
<script>if (window.gsap) { ${cards.map((c, i) => `(() => { const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.6 }); ${c.js.join(" ")} (window.previews ??= [])[${i}] = tl; })();`).join("\n")} }</script></body></html>
`);
} else {
  const drawn = items.map((it, i) => draw(it, `g${i + 1}`));
  writeFileSync(o.out, `<template>
  <style>
${css(look.fontCss)}
  </style>
  <div id="root" data-composition-id="graphics" data-start="0" data-duration="${duration}" data-width="1080" data-height="1920">
    ${drawn.map((d) => d.html).join("\n    ")}
  </div>
  <script>
    window.__timelines = window.__timelines || {};
    const tl = gsap.timeline({ paused: true });
    ${drawn.flatMap((d) => d.js).join("\n    ")}
    window.__timelines["graphics"] = tl;
  </script>
</template>
`);
  if (o.sfx) writeFileSync(o.sfx, JSON.stringify(sfx.sort((a, b) => a.time - b.time), null, 2) + "\n");
}
console.log(items.map((i) => `${i.start}s ${i.type}`).join(", "));
console.log(`GRAPHICS_OK=true -> ${o.out}`);
