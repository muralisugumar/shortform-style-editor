#!/usr/bin/env node
// Fonts, highlight colours and theme for the hook, captions and buttons.
// Themes: dark and light put text on a card. clear has no card and suits dark footage only.
//   node look.mjs list
//   node look.mjs preview --frame frame.jpg --looks 1,2,4 --theme both --hook "Line one|Line two" --caption "Save *5,000* a month" --out work/looks.html
//   node look.mjs apply --look 2 --theme dark [--font 3] [--accent "#112233"] --project <hyperframes project> --out work/look.json
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const ASSETS = join(dirname(fileURLToPath(import.meta.url)), "..", "assets");
const DATA = JSON.parse(readFileSync(join(ASSETS, "looks.json"), "utf8"));
const RANGE = { tamil: "U+0B80-0BFF, U+200C-200D, U+25CC", latin: "U+0000-00FF, U+2000-206F, U+20B9" };
const fail = (m) => {
  console.error(`error: ${m}`);
  process.exit(2);
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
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
const pick = (n) => DATA.looks.find((l) => l.id === Number(n)) ?? fail(`no look number "${n}", use 1 to ${DATA.looks.length}`);
const files = (font) => font.weights.flatMap((w) => ["tamil", "latin"].map((set) => ({ set, w, file: `${font[set]}-${w}-normal.woff2` })));

function resolve(lookId, theme, fontId, accent) {
  if (!DATA.themes[theme]) fail('theme must be "dark", "light" or "clear"');
  const look = { ...pick(lookId) };
  if (fontId) look.font = pick(fontId).font;
  if (accent) {
    if (!/^#[0-9a-f]{6}$/i.test(accent)) fail("accent must be a colour like #1A2B3C");
    look.accent = accent;
    look.onAccent = contrast("#FFFFFF", accent) >= 4.5 ? "#FFFFFF" : "#15171C";
    if (look.key === "bar") look.key = "box";
    if (look.key === "text" && contrast(accent, DATA.themes.dark.card) < 4.5) look.key = "box";
    look.name = `${look.name} with your colour`;
  }
  const font = DATA.fonts[look.font];
  return { ...look, theme, ...DATA.themes[theme], family: `Look-${look.font}`, weight: font.weights[0], bold: font.weights[1], font };
}
const faces = (l, url) => files(l.font).map((f) => `@font-face { font-family: "${l.family}"; font-weight: ${f.w}; src: url("${url(f.file)}") format("woff2"); unicode-range: ${RANGE[f.set]}; }`).join("\n");

function css(l, scope) {
  const light = l.theme === "light";
  const clear = l.theme === "clear";
  const hookCard = light ? "#FFFFFF" : "rgba(14,15,18,0.86)";
  const capCard = light ? "rgba(255,255,255,0.95)" : "rgba(14,15,18,0.82)";
  const bar = l.bar && l.key === "bar" ? `linear-gradient(90deg, ${l.bar.map((c, i) => `${c} ${i * 25}% ${(i + 1) * 25}%`).join(", ")})` : "";
  const box = `background: ${l.accent}; color: ${l.onAccent}; border-radius: 16px; padding: 0 20px; text-shadow: none;`;
  // Soft text colours vanish on white, so the light theme turns them into a box.
  const key = l.key === "bar" ? `padding-bottom: 10px; background: ${bar} bottom / 100% 10px no-repeat;` : l.key === "box" || light ? box : `color: ${l.accent};`;
  const pill = l.key === "bar"
    ? `background: ${bar} bottom / 100% 12px no-repeat, ${light ? "#15171C" : "#FDFBF7"}; color: ${light ? "#FDFBF7" : "#15171C"}; padding-bottom: 18px; border-radius: 20px 20px 0 0;`
    : `background: ${l.accent}; color: ${l.onAccent}; border-radius: 20px;`;
  return `${scope} .look-hook, ${scope} .look-cap { font-family: "${l.family}", sans-serif; font-weight: ${l.weight}; color: ${l.text}; text-align: center; line-height: 1.3; }
${scope} .look-hook { font-size: 84px; ${clear ? "text-shadow: 0 4px 18px rgba(0,0,0,0.75);" : `display: inline-block; background: ${hookCard}; border-radius: 34px; padding: 18px 36px 28px; box-shadow: 0 16px 44px rgba(0,0,0,0.28);`} }
${scope} .look-pill { display: inline-block; font-weight: ${l.bold}; line-height: 1.6; margin-top: 12px; padding: 0 36px; text-shadow: none; ${pill} }
${scope} .look-cap { display: inline-block; font-size: 76px; ${clear ? "text-shadow: 0 0 5px rgba(0,0,0,0.9), 0 5px 20px rgba(0,0,0,0.8);" : `background: ${capCard}; border-radius: 26px; padding: 12px 32px; box-shadow: 0 12px 36px rgba(0,0,0,0.28);`} }
${scope} .look-key { display: inline-block; font-weight: ${l.bold}; line-height: 1.35; ${key} }`;
}
const marked = (t) => esc(t).replace(/\*([^*]+)\*/g, '<span class="look-key">$1</span>');

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: Object.fromEntries(["frame", "looks", "theme", "hook", "caption", "out", "look", "font", "accent", "project"].map((k) => [k, { type: "string" }])),
});
const command = positionals[0];

if (command === "list") {
  for (const l of DATA.looks) console.log(`${l.id}  ${l.name.padEnd(12)} ${l.accent}  ${l.for}`);
} else if (command === "preview") {
  if (!o.frame || !o.out || !o.caption) fail("preview needs --frame, --caption and --out");
  const type = { ".jpg": "jpeg", ".jpeg": "jpeg", ".png": "png", ".webp": "webp" }[extname(o.frame).toLowerCase()] ?? fail("the frame must be a JPG, PNG or WebP image");
  const image = `data:image/${type};base64,${readFileSync(o.frame).toString("base64")}`;
  const ids = (o.looks ?? DATA.looks.map((l) => l.id).join(",")).split(",");
  const themes = !o.theme || o.theme === "both" ? ["dark", "light"] : o.theme === "all" ? Object.keys(DATA.themes) : [o.theme];
  const [one, two] = (o.hook ?? "").split("|");
  const data = (f) => `data:font/woff2;base64,${readFileSync(join(ASSETS, "fonts", f)).toString("base64")}`;
  const seen = new Set();
  let style = "";
  const tiles = ids.flatMap((id) => themes.map((theme) => {
    const l = resolve(id, theme, o.font, o.accent);
    if (!seen.has(l.family)) style += `${faces(l, data)}\n`;
    seen.add(l.family);
    const cls = `t${l.id}${theme}`;
    style += `${css(l, `.${cls}`)}\n`;
    return `<figure><div class="phone"><div class="frame ${cls}">${one ? `<div class="at-hook"><div class="look-hook">${esc(one)}${two ? `<br><span class="look-pill">${esc(two)}</span>` : ""}</div></div>` : ""}<div class="at-cap"><div class="look-cap fit">${marked(o.caption)}</div></div></div></div><figcaption><b>${l.id} ${theme[0].toUpperCase()}${theme.slice(1)}</b> ${esc(l.name)}<br><small>${esc(l.for)}</small></figcaption></figure>`;
  }));
  mkdirSync(dirname(o.out), { recursive: true });
  writeFileSync(o.out, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Choose a look</title><style>
${style}* { box-sizing: border-box; } body { margin: 0; padding: 32px; background: #f4f5f7; color: #15171c; font: 18px/1.4 system-ui, sans-serif; } h1 { font-size: 28px; margin: 0 0 24px; }
main { display: flex; flex-wrap: wrap; gap: 28px; } figure { margin: 0; width: 324px; } figcaption { padding: 12px 4px; } small { color: #59606b; }
.phone { width: 324px; height: 576px; border-radius: 26px; overflow: hidden; } .frame { position: relative; width: 1080px; height: 1920px; transform: scale(0.3); transform-origin: 0 0; background: #222 url("${image}") center / cover; }
.at-hook, .at-cap { position: absolute; left: 65px; right: 65px; text-align: center; white-space: nowrap; } .at-hook { top: 110px; } .at-cap { top: 1075px; }
</style></head><body><h1>Choose a look by its number and theme, for example "2 dark"</h1><main>${tiles.join("")}</main>
<script>document.fonts.ready.then(() => document.querySelectorAll(".look-cap, .look-hook").forEach((e) => { let s = parseFloat(getComputedStyle(e).fontSize); while (s > 40 && (e.offsetWidth > 820 || e.scrollWidth > 820)) e.style.fontSize = (s -= 2) + "px"; }));</script></body></html>
`);
  console.log(`LOOKS_OK=true -> ${o.out}`);
} else if (command === "apply") {
  if (!o.look || !o.theme || !o.project || !o.out) fail("apply needs --look, --theme, --project and --out");
  const l = resolve(o.look, o.theme, o.font, o.accent);
  const target = join(o.project, "assets", "fonts");
  mkdirSync(target, { recursive: true });
  for (const f of files(l.font)) copyFileSync(join(ASSETS, "fonts", f.file), join(target, f.file));
  const fontCss = faces(l, (f) => `assets/fonts/${f}`);
  const cssFile = o.out.replace(/\.json$/, "") + ".css";
  mkdirSync(dirname(o.out), { recursive: true });
  writeFileSync(cssFile, `${fontCss}\n${css(l, "#root")}\n`);
  writeFileSync(o.out, JSON.stringify({ look: l.id, name: l.name, theme: l.theme, family: l.family, weight: l.weight, bold: l.bold, accent: l.accent, onAccent: l.onAccent, text: l.text, card: l.card, done: l.done, fontCss }, null, 2) + "\n");
  console.log(`${l.name}, ${l.theme} theme\nLOOK_OK=true -> ${o.out} and ${cssFile}`);
} else {
  fail("use list, preview or apply");
}
