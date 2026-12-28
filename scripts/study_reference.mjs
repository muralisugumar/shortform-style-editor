#!/usr/bin/env node
// Studies reference videos and pictures, so their editing style can guide a new edit.
//   node study_reference.mjs <file or folder> [more files] --out work/reference
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { parseArgs } from "node:util";

const { values: o, positionals } = parseArgs({ allowPositionals: true, options: { out: { type: "string" } } });
const VIDEO = [".mp4", ".mov", ".m4v", ".webm", ".mkv"];
const IMAGE = [".jpg", ".jpeg", ".png", ".webp"];
const MAX = 6;
const fail = (m) => {
  console.error(`error: ${m}`);
  process.exit(2);
};
if (!positionals.length || !o.out) fail("use: node study_reference.mjs <file or folder> --out work/reference");
const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.error?.code === "ENOENT") fail(`${cmd} is not installed`);
  return r.error || r.status !== 0 ? null : r;
};
const round = (n) => Math.round(n * 100) / 100;

const found = positionals.flatMap((p) => {
  if (!existsSync(p)) fail(`not found: ${p}`);
  return statSync(p).isDirectory() ? readdirSync(p).filter((f) => !f.startsWith(".")).sort().map((f) => join(p, f)) : [p];
}).filter((f) => [...VIDEO, ...IMAGE].includes(extname(f).toLowerCase()) && statSync(f).isFile());
if (found.length === 0) fail("no videos or pictures there");
if (found.length > MAX) console.log(`[WARN] ${found.length} files found, studying the first ${MAX}. Name the ones that matter most: ${found.map((f) => basename(f)).join(", ")}`);

rmSync(o.out, { recursive: true, force: true });
mkdirSync(o.out, { recursive: true });
const report = [];
for (const [i, file] of found.slice(0, MAX).entries()) {
  const id = String(i + 1);
  if (IMAGE.includes(extname(file).toLowerCase())) {
    const picture = join(o.out, `${id}-picture.jpg`);
    if (!run("ffmpeg", ["-v", "error", "-y", "-i", file, "-frames:v", "1", "-vf", "scale='min(1080,iw)':-2", picture])) {
      console.log(`[WARN] could not read ${basename(file)}`);
      continue;
    }
    report.push({ file: basename(file), kind: "picture", look_at: [picture] });
    continue;
  }
  const probe = run("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", file]);
  const info = probe && JSON.parse(probe.stdout);
  const video = info?.streams.find((s) => s.codec_type === "video");
  const seconds = Number(info?.format.duration);
  if (!video || !(seconds > 0)) {
    console.log(`[WARN] could not read ${basename(file)}`);
    continue;
  }
  const log = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-an", "-vf", "scale=320:-2,select='gt(scene,0.3)',showinfo", "-f", "null", "-"])?.stderr ?? "";
  const cuts = [];
  for (const m of log.matchAll(/pts_time:([\d.]+)/g)) if (Number(m[1]) - (cuts.at(-1) ?? 0) > 0.2) cuts.push(round(Number(m[1])));
  const sheet = (name, start, length, count, columns) => {
    const out = join(o.out, `${id}-${name}.jpg`);
    const ok = run("ffmpeg", ["-v", "error", "-y", "-ss", String(start), "-t", String(length), "-i", file, "-an", "-frames:v", "1", "-vf", `fps=${(count / length).toFixed(4)},scale=360:-2,tile=${columns}x${Math.ceil(count / columns)}:padding=6:color=white`, "-q:v", "3", out]);
    return ok && existsSync(out) ? out : null;
  };
  const sheets = [sheet("opening", 0, Math.min(3, seconds), 8, 4)];
  const part = seconds / 2;
  sheets.push(sheet("first-half", 0, part, 12, 4), sheet("second-half", part, part, 12, 4));
  const sound = info.streams.some((s) => s.codec_type === "audio");
  report.push({
    file: basename(file),
    kind: "video",
    seconds: round(seconds),
    size: `${video.width}x${video.height}`,
    hard_cuts: cuts.length,
    seconds_per_shot: round(seconds / (cuts.length + 1)),
    first_cut: cuts[0] ?? null,
    cuts_in_first_5s: cuts.filter((c) => c <= 5).length,
    cut_times: cuts,
    has_sound: sound,
    look_at: sheets.filter(Boolean),
  });
}
if (report.length === 0) fail("none of the files could be read");
writeFileSync(join(o.out, "reference.json"), JSON.stringify(report, null, 2) + "\n");
for (const r of report) {
  console.log(r.kind === "video" ? `${r.file}: ${r.seconds}s, ${r.hard_cuts} hard cuts, ${r.seconds_per_shot}s per shot` : `${r.file}: picture`);
  console.log(`  look at: ${r.look_at.join(", ")}`);
}
console.log(`REFERENCE_OK=true -> ${join(o.out, "reference.json")}`);
