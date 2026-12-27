#!/usr/bin/env node
// Checks the finished MP4: size, audio, length, loudness, black ending. Saves the first and last frames to look at.
// Usage: node check_export.mjs export/final.mp4 [--max-seconds 90] [--frames work/check]
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: { "max-seconds": { type: "string", default: "90" }, frames: { type: "string", default: "work/check" } },
});
const file = positionals[0];
if (!file) {
  console.error("Usage: node check_export.mjs export/final.mp4 [--max-seconds 90] [--frames work/check]");
  process.exit(2);
}
const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.error || r.status !== 0) {
    console.error(`error: ${cmd} failed: ${r.error?.message ?? r.stderr.slice(-400)}`);
    process.exit(2);
  }
  return r;
};
const info = JSON.parse(run("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", file]).stdout);
const video = info.streams.find((s) => s.codec_type === "video");
const audio = info.streams.find((s) => s.codec_type === "audio");
const seconds = Number(info.format.duration);
let failed = 0;
const say = (ok, text) => {
  if (!ok) failed++;
  console.log(`${ok ? "[OK]  " : "[FAIL]"} ${text}`);
};

const size = video ? `${video.width}x${video.height}` : "no video";
say(["1080x1920", "2160x3840"].includes(size), `size ${size}`);
say(video?.pix_fmt === "yuv420p", `pixel format ${video?.pix_fmt} (phones need yuv420p)`);
say(seconds > 0 && seconds <= Number(o["max-seconds"]), `length ${seconds.toFixed(2)}s (limit ${o["max-seconds"]}s)`);
say(Boolean(audio), audio ? `audio ${audio.codec_name}` : "no audio track");

if (audio) {
  const log = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr;
  const summary = log.slice(log.lastIndexOf("Summary:"));
  const loudness = Number(summary.match(/I:\s+(-?[\d.]+|-inf) LUFS/)?.[1]);
  const peak = Number(summary.match(/Peak:\s+(-?[\d.]+|-inf) dBFS/)?.[1]);
  say(loudness >= -16 && loudness <= -13, `loudness ${loudness} LUFS (target -14)`);
  say(peak <= -1, `true peak ${peak} dBTP (limit -1)`);
}
if (video) {
  const log = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-map", "0:v:0", "-vf", "blackdetect=d=0.1:pix_th=0.05", "-f", "null", "-"]).stderr;
  const ends = [...log.matchAll(/black_end:([\d.]+)/g)].map((m) => Number(m[1]));
  const blackEnd = ends.some((t) => t >= seconds - 0.15);
  say(!blackEnd, blackEnd ? "video ends on black" : "ending is not black");
  mkdirSync(o.frames, { recursive: true });
  run("ffmpeg", ["-v", "error", "-y", "-i", file, "-frames:v", "1", join(o.frames, "first.jpg")]);
  run("ffmpeg", ["-v", "error", "-y", "-sseof", "-0.5", "-i", file, "-update", "1", join(o.frames, "last.jpg")]);
  console.log(`Look at ${join(o.frames, "first.jpg")} and ${join(o.frames, "last.jpg")}`);
}
console.log(`EXPORT_OK=${failed === 0}`);
process.exit(failed ? 1 : 0);
