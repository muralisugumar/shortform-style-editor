#!/usr/bin/env node
// Moves corrected word timings onto the cut video, so the transcript is not transcribed again after cutting.
// Usage: node remap_transcript.mjs --transcript work/transcript.corrected.json --segments work/segments.json --out work/transcript.cut.json
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";

const { values: a } = parseArgs({
  options: { transcript: { type: "string" }, segments: { type: "string" }, out: { type: "string" } },
});
if (!a.transcript || !a.segments || !a.out) {
  console.error("Usage: node remap_transcript.mjs --transcript IN.json --segments SEGMENTS.json --out OUT.json");
  process.exit(2);
}
const raw = JSON.parse(readFileSync(a.transcript, "utf8"));
const words = Array.isArray(raw) ? raw : raw.words;
const segments = JSON.parse(readFileSync(a.segments, "utf8"));
if (!Array.isArray(words) || !Array.isArray(segments) || segments.length === 0) {
  console.error("error: need a word list and at least one kept segment");
  process.exit(2);
}

const round = (n) => Math.round(n * 1000) / 1000;
const out = [];
let dropped = 0;
for (const w of words) {
  const mid = (w.start + w.end) / 2;
  let offset = 0;
  let hit = null;
  for (const s of segments) {
    if (mid >= s.start && mid <= s.end) {
      hit = { s, offset };
      break;
    }
    offset += s.end - s.start;
  }
  if (!hit) {
    dropped++;
    continue;
  }
  out.push({
    id: `w${out.length}`,
    text: w.text ?? w.word,
    start: round(hit.offset + Math.max(w.start, hit.s.start) - hit.s.start),
    end: round(hit.offset + Math.min(w.end, hit.s.end) - hit.s.start),
  });
}
writeFileSync(a.out, JSON.stringify(out, null, 2) + "\n");
const total = segments.reduce((t, s) => t + s.end - s.start, 0);
console.log(`kept ${out.length} words, removed ${dropped}, new length ${total.toFixed(2)}s -> ${a.out}`);
