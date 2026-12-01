#!/usr/bin/env bash
# Builds dist/TheApartment.exe (portable Windows x64). Run from the desktop/ folder.
set -euo pipefail
cd "$(dirname "$0")"
rm -rf game && mkdir -p game
cp -r ../index.html ../css ../lib ../src ../assets game/
npm install --no-audit --no-fund
npx electron-builder --win portable --x64 ${EB_ARGS:-}
echo "Built: $(pwd)/dist/TheApartment.exe"
