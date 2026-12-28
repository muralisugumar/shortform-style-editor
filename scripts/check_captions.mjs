#!/usr/bin/env node
// Fails when captions are too long, too slow, overlapping, or outside the safe area.
// Usage: node check_captions.mjs captions.json --face TOP,BOTTOM [--height 1920] [--duration SECONDS]
// --face is the head from hair to chin in pixels, as it appears in the edited frame. Use --face none if nobody is on screen.
// A caption shown while a full screen graphic hides the speaker can have "face": false.
// captions.json: [{ "start": 0.2, "end": 1.6, "text": "Two to five words", "top": 1075, "bottom": 1200 }, ...]
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

const MAX_WORDS = 5;
const MAX_SECONDS = 3;
const MIN_SECONDS = 0.35;
const LOWEST = 0.65; // caption bottom edge, share of frame height
const HIGHEST = 0.14;
const LONG_LINE = 34; // visible characters, for languages with long words

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: { height: { type: "string", default: "1920" }, duration: { type: "string" }, face: { type: "string" } },
});
if (!positionals[0]) {
  console.error("Usage: node check_captions.mjs captions.json --face TOP,BOTTOM [--height 1920] [--duration SECONDS]");
  process.exit(2);
}
const caps = JSON.parse(readFileSync(positionals[0], "utf8"));
if (!Array.isArray(caps) || caps.length === 0) {
  console.error("error: captions.json has no captions");
  process.exit(2);
}
const height = Number(o.height);
const letters = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const errors = [];
const warnings = [];
const face = o.face && o.face !== "none" ? o.face.split(",").map(Number) : null;
if (!o.face) errors.push("--face is missing: measure the head from hair to chin in a frame of the edit, for example --face 640,1050");
else if (face && (face.length !== 2 || !(face[1] > face[0]))) errors.push("--face must be two numbers, top then bottom");
let previousEnd = 0;
caps.forEach((c, i) => {
  const text = String(c.text ?? "").replace(/<br\s*\/?>/gi, " ").trim();
  const name = `#${i + 1} "${text}"`;
  if (![c.start, c.end, c.top, c.bottom].every(Number.isFinite)) {
    errors.push(`${name}: start, end, top and bottom must all be numbers`);
    return;
  }
  const words = text.split(/\s+/).filter(Boolean).length;
  const seconds = c.end - c.start;
  if (words === 0) errors.push(`${name}: empty caption`);
  if (words > MAX_WORDS) errors.push(`${name}: ${words} words, limit is ${MAX_WORDS}`);
  if (seconds > MAX_SECONDS) errors.push(`${name}: on screen ${seconds.toFixed(2)}s, limit is ${MAX_SECONDS}s`);
  if (seconds < MIN_SECONDS) errors.push(`${name}: on screen ${seconds.toFixed(2)}s, too short to read`);
  if (c.start < previousEnd - 0.001) errors.push(`${name}: overlaps the caption before it`);
  if (c.bottom <= c.top) errors.push(`${name}: bottom must be below top`);
  if (c.bottom > height * LOWEST + 0.5) errors.push(`${name}: bottom edge ${c.bottom}px is under the app buttons, limit is ${Math.round(height * LOWEST)}px`);
  if (c.top < height * HIGHEST) errors.push(`${name}: top edge ${c.top}px is under the app header`);
  if (face && c.face !== false && c.top < face[1] && c.bottom > face[0]) errors.push(`${name}: covers the speaker's face (${face[0]} to ${face[1]}px)`);
  if (o.duration && c.end > Number(o.duration) + 0.001) errors.push(`${name}: ends after the video`);
  const length = [...letters.segment(text)].length;
  if (length > LONG_LINE) warnings.push(`${name}: ${length} characters, check that it fits`);
  if (text.includes("\u2014")) warnings.push(`${name}: contains an em dash`);
  previousEnd = Math.max(previousEnd, c.end);
});
for (const w of warnings) console.log(`[WARN] ${w}`);
for (const e of errors) console.log(`[FAIL] ${e}`);
console.log(`${caps.length} captions, ${errors.length} errors, ${warnings.length} warnings`);
console.log(`CAPTIONS_OK=${errors.length === 0}`);
process.exit(errors.length ? 1 : 0);
