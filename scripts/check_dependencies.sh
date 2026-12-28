#!/usr/bin/env bash
set -euo pipefail

SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# Companion skills can sit beside this one or in the folder of another AI tool.
SKILL_PLACES=(
  "$(dirname "$SKILL_DIR")"
  "${PWD}/.agents/skills"
  "${HOME}/.agents/skills"
  "${HOME}/.claude/skills"
  "${HOME}/.codex/skills"
  "${HOME}/.gemini/config/skills"
  "${HOME}/.gemini/skills"
  "${HOME}/.cursor/skills"
)
find_skill() {
  local place
  for place in "${SKILL_PLACES[@]}"; do
    if [ -f "${place}/$1/SKILL.md" ]; then
      echo "${place}/$1"
      return 0
    fi
  done
  return 1
}
REQUIRED_SKILLS=(
  "hyperframes"
  "hyperframes-cli"
  "hyperframes-registry"
  "media-use"
  "earshot"
)

echo "=== Shortform Style Editor: Dependency Check ==="
echo ""

missing_bins=()
for bin in ffmpeg ffprobe node npx earshot; do
  if command -v "$bin" >/dev/null 2>&1; then
    echo "[OK]   binary: $bin ($(command -v "$bin"))"
  else
    echo "[MISS] binary: $bin"
    missing_bins+=("$bin")
  fi
done

if command -v ffmpeg >/dev/null 2>&1; then
  if ffmpeg -hide_banner -h full 2>/dev/null | grep -c -- "-fps_mode" >/dev/null; then
    echo "[OK]   ffmpeg is new enough for cutting"
  else
    echo "[MISS] FFmpeg 5.1 or newer is needed for cutting (macOS: brew upgrade ffmpeg)"
    missing_bins+=("ffmpeg5.1")
  fi
fi

if command -v node >/dev/null 2>&1; then
  node_major="$(node -p 'process.versions.node.split(".")[0]')"
  if [ "$node_major" -lt 22 ]; then
    echo "[MISS] Node.js 22 or newer (found $node_major)"
    missing_bins+=("node22")
  fi
fi

echo ""
missing_skills=()
for skill in "${REQUIRED_SKILLS[@]}"; do
  if find_skill "$skill" >/dev/null; then
    echo "[OK]   skill:  $skill"
  else
    echo "[MISS] skill:  $skill"
    missing_skills+=("$skill")
  fi
done

media_dir="$(find_skill media-use || true)"
if [ -n "$media_dir" ] && [ ! -f "${media_dir}/scripts/transcript-cut.mjs" ]; then
  echo "[MISS] media-use is too old: transcript-cut.mjs is missing"
  missing_skills+=("media-use-update")
fi

for skill in image yt-dlp-broll; do
  if find_skill "$skill" >/dev/null; then
    echo "[OK]   optional skill: $skill"
  else
    echo "[INFO] optional skill not installed: $skill (you can supply your own images and clips)"
  fi
done

echo ""
echo "SKILL=${SKILL_DIR}"
if [ -n "$media_dir" ]; then echo "MEDIA=${media_dir}/scripts"; fi

echo ""
if [ ${#missing_bins[@]} -eq 0 ] && [ ${#missing_skills[@]} -eq 0 ]; then
  echo "ALL_READY=true"
  exit 0
else
  echo "ALL_READY=false"
  if [ ${#missing_bins[@]} -gt 0 ]; then
    echo "MISSING_BINS=${missing_bins[*]}"
  fi
  if [ ${#missing_skills[@]} -gt 0 ]; then
    echo "MISSING_SKILLS=${missing_skills[*]}"
  fi
  exit 1
fi
