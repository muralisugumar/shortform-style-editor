#!/usr/bin/env bash
set -euo pipefail

SKILLS_DIR="${HOME}/.agents/skills"
REQUIRED_SKILLS=(
  "hyperframes"
  "hyperframes-cli"
  "hyperframes-registry"
  "media-use"
  "earshot"
  "yt-dlp-broll"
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

echo ""
missing_skills=()
for skill in "${REQUIRED_SKILLS[@]}"; do
  if [ -d "${SKILLS_DIR}/${skill}" ] && [ -f "${SKILLS_DIR}/${skill}/SKILL.md" ]; then
    echo "[OK]   skill:  $skill"
  else
    echo "[MISS] skill:  $skill"
    missing_skills+=("$skill")
  fi
done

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
