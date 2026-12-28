#!/usr/bin/env node
// Installs and checks everything the skill needs, on macOS, Windows and Linux.
//   npx github:muralisugumar/shortform-style-editor     set up everything, asking before each install
//   node scripts/setup.mjs --yes                        set up without questions
//   node scripts/setup.mjs --check                      only check, change nothing
import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, symlinkSync } from "node:fs";
import { homedir, platform } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const CHECK = args.includes("--check");
const YES = args.includes("--yes") || args.includes("-y");
const WIN = platform() === "win32";
const MAC = platform() === "darwin";
const HOME = homedir();
const ME = "shortform-style-editor";
const HERE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SHARED = join(HOME, ".agents", "skills");
const CLAUDE = join(HOME, ".claude");
const FIX = "npx github:muralisugumar/shortform-style-editor";
const EARSHOT = "earshot @ git+https://github.com/Leonxlnx/earshot";
const VIDEO_SKILLS = ["hyperframes", "hyperframes-cli", "hyperframes-registry", "media-use"];
const SOURCES = [
  { repo: `muralisugumar/${ME}`, skills: [ME] },
  { repo: "heygen-com/hyperframes", skills: VIDEO_SKILLS },
  { repo: "Leonxlnx/earshot", skills: ["earshot"] },
];

// Tools installed a moment ago can be missing from PATH until a new terminal opens.
for (const extra of [join(HOME, ".local", "bin"), "/opt/homebrew/bin", "/usr/local/bin"]) {
  if (existsSync(extra) && !process.env.PATH.split(delimiter).includes(extra)) process.env.PATH += delimiter + extra;
}
const quote = (a) => (WIN && /[\s@*]/.test(a) ? `"${a}"` : a);
const quiet = (cmd, list = []) => spawnSync(cmd, list.map(quote), { encoding: "utf8", shell: WIN, maxBuffer: 1 << 26 });
const has = (cmd, flag = "--version") => {
  const r = quiet(cmd, [flag]);
  return !r.error && r.status === 0;
};
const install = (cmd, list) => {
  console.log(`\n> ${cmd} ${list.map((a) => (/[\s@*]/.test(a) ? `"${a}"` : a)).join(" ")}`);
  const r = spawnSync(cmd, list.map(quote), { stdio: "inherit", shell: WIN });
  return !r.error && r.status === 0;
};

const PLACES = [
  dirname(HERE),
  join(process.cwd(), ".agents", "skills"),
  SHARED,
  join(CLAUDE, "skills"),
  join(HOME, ".codex", "skills"),
  join(HOME, ".gemini", "config", "skills"),
  join(HOME, ".gemini", "skills"),
  join(HOME, ".cursor", "skills"),
];
const find = (name) => PLACES.map((p) => join(p, name)).find((p) => existsSync(join(p, "SKILL.md")));
const python = () => ["python3", "python"].find((p) => {
  const r = quiet(p, ["-c", "import sys;sys.exit(sys.version_info<(3,10))"]);
  return !r.error && r.status === 0;
});
const ffmpegState = () => {
  if (!has("ffmpeg", "-version") || !has("ffprobe", "-version")) return "missing";
  return /-fps_mode/.test(quiet("ffmpeg", ["-hide_banner", "-h", "full"]).stdout ?? "") ? "ok" : "old";
};
const linkState = (name) => {
  try {
    lstatSync(join(CLAUDE, "skills", name));
    return true;
  } catch {
    return false;
  }
};

// ---------- set up ----------
if (!CHECK) {
  console.log("Setting up Shortform Style Editor. Nothing you already have is replaced.");
  const terminal = process.stdin.isTTY && !YES ? createInterface({ input: process.stdin, output: process.stdout }) : null;
  const ask = async (question) => {
    if (YES) return true;
    if (!terminal) {
      console.log(`${question} Skipped, because this is not an interactive terminal. Run again with --yes to allow it.`);
      return false;
    }
    return !/^n/i.test((await terminal.question(`${question} [Y/n] `)).trim());
  };

  if (Number(process.versions.node.split(".")[0]) < 22) {
    console.log(`\nNode.js 22 or newer is needed, and you have ${process.versions.node}. Install it from https://nodejs.org, then run this again.`);
    process.exit(1);
  }

  const ff = ffmpegState();
  if (ff !== "ok") {
    const word = ff === "old" ? "Update" : "Install";
    if (MAC && has("brew")) {
      if (await ask(`\n${word} FFmpeg with Homebrew?`)) install("brew", [ff === "old" ? "upgrade" : "install", "ffmpeg"]);
    } else if (WIN && has("winget")) {
      if (await ask(`\n${word} FFmpeg with winget?`)) install("winget", [ff === "old" ? "upgrade" : "install", "--id", "Gyan.FFmpeg", "-e"]);
    } else if (MAC) console.log("\nFFmpeg is needed. Install Homebrew from https://brew.sh, then run this again.");
    else console.log(`\nFFmpeg 5.1 or newer is needed. ${WIN ? "Get it from https://ffmpeg.org/download.html" : "Install it with your package manager, such as: sudo apt install ffmpeg"}, then run this again.`);
  }

  for (const s of SOURCES) {
    const missing = s.skills.filter((k) => !existsSync(join(SHARED, k, "SKILL.md")));
    if (missing.length && (await ask(`\nInstall ${missing.join(", ")} from github.com/${s.repo}?`))) install("npx", ["-y", "skills", "add", s.repo, "--skill", ...missing, "-g", "-y"]);
  }

  if (!has("earshot", "--help")) {
    const py = python();
    if (!py) console.log("\nPython 3.10 or newer is needed for sound effects. Install it from https://www.python.org/downloads/, then run this again.");
    else if (await ask("\nInstall earshot, the sound effects tool?")) {
      if (MAC && has("brew") && !has("uv") && !has("pipx")) install("brew", ["install", "pipx"]);
      const done = has("uv") ? install("uv", ["tool", "install", EARSHOT]) : has("pipx") ? install("pipx", ["install", EARSHOT]) : install(py, ["-m", "pip", "install", "--user", EARSHOT]);
      if (!done) console.log(`\nearshot was not installed. ${MAC ? "Run: brew install pipx" : "Install pipx (https://pipx.pypa.io)"}, then run this again.`);
    }
  }

  // Claude Code reads its own folder, so connect the shared one to it.
  if (existsSync(CLAUDE)) {
    mkdirSync(join(CLAUDE, "skills"), { recursive: true });
    for (const name of [ME, ...VIDEO_SKILLS, "earshot"]) {
      const from = join(SHARED, name);
      if (!existsSync(join(from, "SKILL.md")) || linkState(name)) continue;
      try {
        symlinkSync(from, join(CLAUDE, "skills", name), WIN ? "junction" : "dir");
        console.log(`Connected ${name} to Claude Code`);
      } catch (e) {
        console.log(`Could not connect ${name} to Claude Code: ${e.message}`);
      }
    }
  }
  terminal?.close();
}

// ---------- check ----------
console.log("\n=== Shortform Style Editor: Setup Check ===\n");
const bins = [];
const skills = [];
const line = (ok, text, list, name) => {
  console.log(`${ok ? "[OK]  " : "[MISS]"} ${text}`);
  if (!ok) list.push(name);
};
line(Number(process.versions.node.split(".")[0]) >= 22, `Node.js 22 or newer (${process.versions.node})`, bins, "node");
const ff = ffmpegState();
line(ff === "ok", ff === "old" ? "FFmpeg is too old, 5.1 or newer is needed" : "FFmpeg 5.1 or newer, with FFprobe", bins, "ffmpeg");
line(has("earshot", "--help"), "earshot, the sound effects tool", bins, "earshot");
for (const name of [...VIDEO_SKILLS, "earshot"]) line(Boolean(find(name)), `skill: ${name}`, skills, name);
const media = find("media-use");
if (media && !existsSync(join(media, "scripts", "transcript-cut.mjs"))) line(false, "media-use is too old. Run: npx skills update -g", skills, "media-use-update");
for (const name of ["image", "yt-dlp-broll"]) if (!find(name)) console.log(`[INFO] optional skill not installed: ${name} (you can supply your own images and clips)`);
if (existsSync(CLAUDE)) {
  const unlinked = [ME, ...VIDEO_SKILLS, "earshot"].filter((n) => !existsSync(join(CLAUDE, "skills", n, "SKILL.md")));
  if (unlinked.length) console.log(`[INFO] not connected to Claude Code: ${unlinked.join(", ")}. If you use it, run: ${FIX}`);
  else console.log("[OK]   connected to Claude Code");
}

const own = existsSync(join(SHARED, ME, "SKILL.md")) && !CHECK ? join(SHARED, ME) : HERE;
console.log(`\nSKILL=${own}`);
if (media) console.log(`MEDIA=${join(media, "scripts")}`);
const ready = bins.length === 0 && skills.length === 0;
console.log(`\nALL_READY=${ready}`);
if (bins.length) console.log(`MISSING_BINS=${bins.join(" ")}`);
if (skills.length) console.log(`MISSING_SKILLS=${skills.join(" ")}`);
if (!ready) console.log(`To fix this, run: ${FIX}`);
else if (!CHECK) console.log(`\nDone. Restart your AI agent, open the folder with your video, and say:\n  "Edit my-video.mp4 using ${ME}"`);
process.exit(ready ? 0 : 1);
