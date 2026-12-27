#!/usr/bin/env node
// Finds good cover frames in a video and builds the cover image.
//   node cover.mjs frames <video> --out work/cover [--transcript work/transcript.json] [--count 24]
//   node cover.mjs frames <video> --out work/cover --at 14.2
//   node cover.mjs face <photo> --box x,y,w,h --out work/cover/face.jpg
//   node cover.mjs preview work/cover/cover.json --out work/cover/choose.html
//   node cover.mjs make work/cover/cover.json --pick 1 --out work/cover/final.html
//   node cover.mjs check work/cover/elements.json --out export/cover.jpg
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const FONTS = join(dirname(fileURLToPath(import.meta.url)), "..", "assets", "fonts");
const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: Object.fromEntries(["out", "transcript", "count", "at", "box", "pick"].map((k) => [k, { type: "string" }])),
});
const [command, input] = positionals;
const fail = (m) => {
  console.error(`error: ${m}`);
  process.exit(2);
};
const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.error || r.status !== 0) fail(`${cmd} failed: ${r.error?.message ?? r.stderr.slice(-400)}`);
  return r;
};
const round = (n) => Math.round(n * 100) / 100;
if (!input || !existsSync(input)) fail("use frames, face, preview, make or check, followed by an existing file");

const W = 1080;
const H = 1920;
const TOP = 240; // the profile grid shows only 240 to 1680
const BOTTOM = 1680;

// ---------- frames ----------
const GW = 270;
const GH = 480;
async function scan(video, fps) {
  const list = [];
  let previous = null;
  let rest = Buffer.alloc(0);
  const p = spawn("ffmpeg", ["-v", "error", "-i", video, "-an", "-vf", `fps=${fps},scale=${GW}:${GH}:force_original_aspect_ratio=increase,crop=${GW}:${GH},format=gray`, "-f", "rawvideo", "-"]);
  let problem = "";
  p.stderr.on("data", (d) => (problem += d));
  const measure = (g) => {
    let sum = 0, sum2 = 0, light = 0, move = 0, n = 0;
    // Upper and middle part, where the speaker's face is.
    for (let y = 48; y < 336; y++) for (let x = 40; x < GW - 40; x++) {
      const i = y * GW + x;
      const l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - GW] - g[i + GW];
      sum += l;
      sum2 += l * l;
      light += g[i];
      if (previous) move += Math.abs(g[i] - previous[i]);
      n++;
    }
    list.push({ time: list.length / fps, sharp: sum2 / n - (sum / n) ** 2, light: light / n, move: move / n });
    previous = g;
  };
  for await (const chunk of p.stdout) {
    rest = rest.length ? Buffer.concat([rest, chunk]) : chunk;
    while (rest.length >= GW * GH) {
      measure(Buffer.from(rest.subarray(0, GW * GH)));
      rest = rest.subarray(GW * GH);
    }
  }
  if (list.length === 0) fail(`could not read the video: ${problem.slice(-300)}`);
  return list;
}
function pauses(video, duration) {
  const gaps = [];
  if (o.transcript) {
    const raw = JSON.parse(readFileSync(o.transcript, "utf8"));
    const words = Array.isArray(raw) ? raw : raw.words;
    let end = 0;
    for (const w of [...words, { start: duration, end: duration }]) {
      if (w.start - end >= 0.25) gaps.push([end + 0.08, w.start - 0.05]);
      end = Math.max(end, w.end);
    }
    return gaps;
  }
  const log = run("ffmpeg", ["-hide_banner", "-nostats", "-i", video, "-vn", "-af", "silencedetect=noise=-32dB:d=0.25", "-f", "null", "-"]).stderr;
  const starts = [...log.matchAll(/silence_start: (-?[\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  starts.forEach((s, i) => gaps.push([s + 0.08, (ends[i] ?? duration) - 0.05]));
  return gaps;
}
async function frames() {
  if (!o.out) fail("frames needs --out");
  const info = JSON.parse(run("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", input]).stdout);
  const stream = info.streams.find((s) => s.codec_type === "video") ?? fail("no video in this file");
  const duration = Number(info.format.duration);
  const sound = info.streams.some((s) => s.codec_type === "audio");
  let chosen;
  if (o.at) {
    const t = o.at.includes(":") ? o.at.split(":").reduce((a, b) => a * 60 + Number(b), 0) : Number(o.at);
    if (!(t >= 0 && t <= duration)) fail(`--at must be between 0 and ${round(duration)}`);
    chosen = Array.from({ length: 9 }, (_, i) => t + (i - 4) * 0.1).filter((x) => x >= 0 && x < duration - 0.05).map((time) => ({ time, pause: false }));
  } else {
    const all = await scan(input, 5);
    const gaps = sound || o.transcript ? pauses(input, duration) : [];
    const middle = [...all].map((f) => f.sharp).sort((a, b) => a - b)[Math.floor(all.length / 2)] || 1;
    const usable = all.filter((f) => f.light > 40 && f.light < 225 && f.sharp > middle * 0.6 && f.time < duration - 0.1);
    for (const f of usable) {
      f.pause = gaps.some(([a, b]) => f.time >= a && f.time <= b);
      f.score = Math.min(f.sharp / middle, 1.6) + (f.pause ? 1 : 0) - Math.min(f.move / 10, 1);
    }
    const count = Math.max(6, Math.min(48, Number(o.count ?? 24)));
    const space = Math.min(0.5, duration / count / 2);
    chosen = [];
    for (const f of usable.sort((a, b) => b.score - a.score)) {
      if (chosen.length === count) break;
      if (chosen.every((c) => Math.abs(c.time - f.time) >= (f.pause && c.pause ? 0.19 : space))) chosen.push(f);
    }
    if (chosen.length === 0) fail("no clear, well lit frame found. Ask the user for a photo");
  }
  const hdr = ["arib-std-b67", "smpte2084"].includes(stream.color_transfer);
  const canConvert = hdr && / zscale /.test(run("ffmpeg", ["-hide_banner", "-filters"]).stdout);
  const color = canConvert ? "zscale=t=linear:npl=100,tonemap=hable:desat=0,zscale=p=bt709:t=bt709:m=bt709:r=pc,format=yuv420p" : "null";
  const dir = join(o.out, "frames");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  chosen.forEach((f, i) => {
    f.file = join(dir, `${String(i + 1).padStart(2, "0")}.jpg`);
    run("ffmpeg", ["-v", "error", "-y", "-ss", f.time.toFixed(3), "-i", input, "-frames:v", "1", "-vf", color, "-q:v", "2", f.file]);
  });
  const sheets = [];
  for (let s = 0; s * 6 < chosen.length; s++) {
    const file = join(o.out, `sheet-${s + 1}.jpg`);
    run("ffmpeg", ["-v", "error", "-y", "-start_number", String(s * 6 + 1), "-i", join(dir, "%02d.jpg"), "-frames:v", "1", "-vf", "scale=540:-2,tile=3x2:padding=8:color=white", "-q:v", "3", file]);
    sheets.push(file);
  }
  writeFileSync(join(o.out, "frames.json"), JSON.stringify(chosen.map((f, i) => ({ number: i + 1, file: f.file, time: round(f.time), pause: Boolean(f.pause) })), null, 2) + "\n");
  if (hdr && !canConvert) console.log("[WARN] this is an HDR video and this FFmpeg cannot convert its colours, so frames may look flat. Prefer the exported video or a photo");
  console.log(`${chosen.length} frames, ${chosen.filter((f) => f.pause).length} from pauses in speech`);
  console.log(`Look at every sheet (6 frames each, left to right, numbered from 1): ${sheets.join(", ")}`);
}

// ---------- layouts ----------
// face: where the face should sit. text: the area the title may use. photo: the area the picture fills.
const LAYOUTS = {
  A: { name: "Bold Title", face: { x: 540, y: 690, h: 520 }, photo: { y: 0, h: H }, text: { x: 80, y: 1130, w: 920, h: 500 }, size: 128 },
  B: { name: "Top Panel", face: { x: 540, y: 1300, h: 470 }, photo: { y: 900, h: 1020 }, text: { x: 80, y: 290, w: 920, h: 560 }, size: 122 },
  C: { name: "Big Number", face: { x: 755, y: 760, h: 520 }, photo: { y: 0, h: H }, text: { x: 80, y: 1220, w: 920, h: 410 }, size: 116 },
  D: { name: "Magazine", face: { x: 540, y: 690, h: 500 }, photo: { y: 0, h: H }, text: { x: 80, y: 1170, w: 920, h: 460 }, size: 124 },
};
const NUMBER = { x: 80, y: 290, w: 370, h: 370 };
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

function place(option, i) {
  const l = LAYOUTS[option.layout] ?? fail(`option ${i}: layout must be A, B, C or D`);
  if (!option.photo || !existsSync(option.photo)) fail(`option ${i}: photo not found: ${option.photo}`);
  if (!option.title) fail(`option ${i}: title is missing`);
  if (option.layout === "C" && !/^\S{1,3}$/.test(String(option.number ?? ""))) fail(`option ${i}: the Big Number layout needs a number, for example "5"`);
  const f = option.face;
  if (!Array.isArray(f) || f.length !== 4 || f.some((v) => !(v >= 0 && v <= 1)) || f[2] <= 0 || f[3] <= 0) fail(`option ${i}: face must be [x, y, width, height] as parts of the photo from 0 to 1`);
  const [w, h] = run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0:s=x", option.photo]).stdout.trim().split("x").map(Number);
  const smallest = Math.max(W / w, l.photo.h / h);
  let scale = Math.max(smallest, Math.min(l.face.h / (f[3] * h), smallest * 1.9));
  // Zoom in a little when that is what it takes to move the person beside the number.
  if (option.layout === "C") scale = Math.max(scale, Math.min(l.face.x / ((f[0] + f[2] / 2) * w), smallest * 1.6));
  const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
  const left = clamp(l.face.x - (f[0] + f[2] / 2) * w * scale, W - w * scale, 0);
  const top = clamp(l.face.y - (f[1] + f[3] / 2) * h * scale, l.photo.y + l.photo.h - h * scale, l.photo.y);
  const box = { l: left + f[0] * w * scale, t: top + f[1] * h * scale, r: left + (f[0] + f[2]) * w * scale, b: top + (f[1] + f[3]) * h * scale };
  const errors = [];
  const over = (a, name) => {
    const x = Math.min(box.r, a.x + a.w) - Math.max(box.l, a.x);
    const y = Math.min(box.b, a.y + a.h) - Math.max(box.t, a.y);
    if (x > 12 && y > 12) errors.push(`the ${name} would cover the face`);
  };
  over(l.text, "title");
  if (option.layout === "C") over(NUMBER, "number");
  if (box.l < 0 || box.r > W || box.t < Math.max(TOP, l.photo.y) || box.b > BOTTOM) errors.push("the face is cut off in the cover or the profile grid");
  if (scale > 2) errors.push("the photo is too small and would look blurry");
  return { l, scale, left, top, w, h, errors };
}

function scene(option, look, i) {
  const p = place(option, i);
  const light = luminance(look.card) > 0.5;
  const photo = `data:image/${extname(option.photo).toLowerCase() === ".png" ? "png" : "jpeg"};base64,${readFileSync(option.photo).toString("base64")}`;
  const t = p.l.text;
  const title = option.title.split("|").map((line) => esc(line).replace(/\*([^*]+)\*/g, '<span class="look-key">$1</span>')).join("<br>");
  const bare = contrast(look.accent, look.card) >= 3;
  const ground = look.card;
  const parts = [
    `<div class="photo" style="top:${p.l.photo.y}px;height:${p.l.photo.h}px"><img src="${photo}" alt="" style="left:${p.left}px;top:${p.top - p.l.photo.y}px;width:${p.w * p.scale}px;height:${p.h * p.scale}px"></div>`,
  ];
  if (option.layout === "B") parts.push(`<div class="panel" style="background:${ground};border-bottom:14px solid ${look.accent}"></div>`);
  else parts.push(`<div class="shade" style="background:linear-gradient(transparent 46%, ${ground}${light ? "f7" : "f2"} ${option.layout === "C" ? 68 : 64}%)"></div>`);
  if (option.layout === "C") parts.push(`<div id="cover-number" class="number ${bare ? "" : "boxed"}" style="left:${NUMBER.x}px;top:${NUMBER.y}px;${bare ? `color:${look.accent};text-shadow:0 0 60px ${ground},0 0 24px ${ground}` : `background:${look.accent};color:${look.onAccent}`}">${esc(option.number)}</div>`);
  const tag = option.tag ? `<span class="tag" style="background:${look.accent};color:${look.onAccent}">${esc(option.tag)}</span><br>` : "";
  parts.push(`<div class="area" style="left:${t.x}px;top:${t.y}px;width:${t.w}px;height:${t.h}px;text-align:${option.layout === "D" ? "center" : "left"}"><div id="cover-title" class="title" data-size="${p.l.size}" style="font-size:${p.l.size}px;font-weight:${option.layout === "D" ? look.weight : look.bold};color:${look.text}">${tag}${title}</div></div>`);
  return { html: parts.join(""), errors: p.errors, name: p.l.name };
}

function load() {
  const cfg = JSON.parse(readFileSync(input, "utf8"));
  if (!cfg.look || !existsSync(cfg.look)) fail("cover.json needs look, the file made by look.mjs apply");
  if (!Array.isArray(cfg.options) || cfg.options.length === 0) fail("cover.json needs at least one option");
  const look = JSON.parse(readFileSync(cfg.look, "utf8"));
  const css = readFileSync(cfg.look.replace(/\.json$/, ".css"), "utf8").replace(/url\("assets\/fonts\/([^"]+)"\)/g, (_, f) => `url("data:font/woff2;base64,${readFileSync(join(FONTS, f)).toString("base64")}")`);
  const style = `${css}
* { box-sizing: border-box; margin: 0; padding: 0; }
#root { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: ${look.card}; font-family: "${look.family}", sans-serif; }
#root .photo { position: absolute; left: 0; width: ${W}px; overflow: hidden; } #root .photo img { position: absolute; max-width: none; }
#root .panel { position: absolute; left: 0; top: 0; width: ${W}px; height: 900px; } #root .shade { position: absolute; inset: 0; }
#root .area { position: absolute; } #root .title { display: inline-block; line-height: 1.34; white-space: nowrap; }
#root .tag { display: inline-block; font-size: 0.44em; line-height: 1.6; padding: 0 0.55em; border-radius: 0.28em; margin-bottom: 0.4em; }
#root .number { position: absolute; font-size: 440px; line-height: ${NUMBER.h}px; height: ${NUMBER.h}px; font-weight: ${look.bold}; } #root .number.boxed { width: ${NUMBER.w}px; text-align: center; font-size: 300px; border-radius: 60px; }`;
  const fit = `document.querySelectorAll(".title").forEach((e) => { const a = e.parentElement; let s = Number(e.dataset.size); while (s > 40 && (e.offsetWidth > a.clientWidth || e.offsetHeight > a.clientHeight)) e.style.fontSize = (s -= 2) + "px"; if (s < 72) e.dataset.small = "yes"; });
document.querySelectorAll(".number").forEach((e) => { let s = parseFloat(getComputedStyle(e).fontSize); while (s > 120 && e.scrollWidth > ${NUMBER.w}) e.style.fontSize = (s -= 8) + "px"; });`;
  return { cfg, look, style, fit };
}
const report = (n, s) => {
  for (const e of s.errors) console.log(`[FAIL] option ${n}: ${e}`);
  return s.errors.length === 0;
};

if (command === "frames") {
  await frames();
} else if (command === "face") {
  const b = (o.box ?? "").split(",").map(Number);
  if (b.length !== 4 || b.some((v) => !(v >= 0 && v <= 1)) || !o.out) fail("face needs --box x,y,w,h (parts of the photo from 0 to 1) and --out");
  const [x, y, w, h] = b;
  run("ffmpeg", ["-v", "error", "-y", "-i", input, "-vf", `crop=iw*${Math.min(w, 1 - x)}:ih*${Math.min(h, 1 - y)}:iw*${x}:ih*${y},scale=900:-2:flags=lanczos`, "-q:v", "2", o.out]);
  console.log(`Look closely at the eyes and mouth: ${o.out}`);
} else if (command === "preview") {
  if (!o.out) fail("preview needs --out");
  const { cfg, look, style, fit } = load();
  let ok = true;
  const cards = cfg.options.map((option, i) => {
    const s = scene(option, look, i + 1);
    if (!report(i + 1, s)) ok = false;
    return `<figure><div class="full"><div id="root">${s.html}</div></div><div class="grid"><div id="root">${s.html}</div></div><figcaption><b>${i + 1}</b> ${esc(s.name)}</figcaption></figure>`;
  });
  writeFileSync(o.out, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Choose a cover</title><style>${style}
body { padding: 32px; background: #f4f5f7; color: #15171c; font: 18px/1.4 system-ui, sans-serif; } h1 { font-size: 28px; margin-bottom: 6px; } p { color: #59606b; margin-bottom: 24px; } main { display: flex; flex-wrap: wrap; gap: 32px; }
.full { width: 324px; height: 576px; border-radius: 24px; overflow: hidden; } .full #root { transform: scale(0.3); transform-origin: 0 0; } .grid { width: 162px; height: 216px; margin-top: 14px; overflow: hidden; } .grid #root { transform: translateY(-36px) scale(0.15); transform-origin: 0 0; } figcaption { padding: 10px 2px; }</style></head>
<body><h1>Choose a cover by its number</h1><p>Large: the full cover. Small: how it looks in the Instagram profile grid.</p><main>${cards.join("")}</main><script>document.fonts.ready.then(() => { ${fit} });</script></body></html>
`);
  console.log(`COVER_OK=${ok} -> ${o.out}`);
  process.exit(ok ? 0 : 1);
} else if (command === "make") {
  const { cfg, look, style, fit } = load();
  const n = Number(o.pick ?? 1);
  if (!o.out || !cfg.options[n - 1]) fail("make needs --out and a --pick number that exists");
  const s = scene(cfg.options[n - 1], look, n);
  const ok = report(n, s);
  if (ok) writeFileSync(o.out, `<!doctype html><html lang="en" data-resolution="portrait"><head><meta charset="utf-8"><style>${style}</style></head><body><div id="root" data-composition-id="cover" data-start="0" data-duration="1" data-width="${W}" data-height="${H}">${s.html}</div><script>document.fonts.ready.then(() => { ${fit} });</script></body></html>
`);
  console.log(`COVER_OK=${ok}${ok ? ` -> ${o.out}` : ""}`);
  process.exit(ok ? 0 : 1);
} else if (command === "check") {
  if (!o.out) fail("check needs --out");
  const frame = JSON.parse(readFileSync(input, "utf8")).frames?.[0] ?? fail("no picture in this file");
  const title = frame.elements.find((e) => e.kind === "block" && e.selector.includes("area")) ?? frame.elements.find((e) => e.selector === "#cover-title");
  const errors = [];
  if (!title) errors.push("the title is not visible");
  else {
    const [l, t, r, b] = title.box;
    if (l * W < 50 || r * W > W - 50) errors.push("the title is too close to the side");
    if (t * H < TOP || b * H > BOTTOM) errors.push("the title would be cropped in the profile grid");
    if ((b - t) * H < 90) errors.push("the title is too small, use fewer words");
  }
  if (frame.width !== W || frame.height !== H) errors.push(`the cover is ${frame.width}x${frame.height}, it must be ${W}x${H}`);
  for (const e of errors) console.log(`[FAIL] ${e}`);
  if (errors.length === 0) {
    mkdirSync(dirname(o.out), { recursive: true });
    run("ffmpeg", ["-v", "error", "-y", "-i", frame.path, "-q:v", "2", o.out]);
    run("ffmpeg", ["-v", "error", "-y", "-i", frame.path, "-vf", `crop=${W}:${BOTTOM - TOP}:0:${TOP},scale=360:-2`, "-q:v", "3", join(dirname(input), "grid.jpg")]);
    console.log(`Look at ${o.out} and at the profile grid view, ${join(dirname(input), "grid.jpg")}`);
  }
  console.log(`COVER_OK=${errors.length === 0}`);
  process.exit(errors.length ? 1 : 0);
} else {
  fail("use frames, face, preview, make or check");
}
