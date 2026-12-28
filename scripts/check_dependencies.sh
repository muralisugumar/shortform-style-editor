#!/usr/bin/env bash
# Checks the setup without changing anything. On Windows, run: node scripts/setup.mjs --check
if ! command -v node >/dev/null 2>&1; then
  echo "[MISS] Node.js 22 or newer. Install it from https://nodejs.org"
  echo "ALL_READY=false"
  exit 1
fi
exec node "$(dirname "${BASH_SOURCE[0]}")/setup.mjs" --check
