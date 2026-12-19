#!/bin/sh
set -eu

root=$(CDPATH='' cd -- "$(dirname -- "$0")/../../../.." && pwd)
library="$root/media/tmp/opuscar-lab/upstream"
revision=439b98af08b04400f8fd8a8dd19cd773c0c96532

if [ ! -d "$library/.git" ]; then
  mkdir -p "$(dirname "$library")"
  git init "$library"
  git -C "$library" remote add origin https://github.com/lemomo-ai/lemo-opuscar.git
  git -C "$library" config remote.origin.promisor true
  git -C "$library" config remote.origin.partialclonefilter blob:none
  git -C "$library" sparse-checkout set core plugin/skills/lemo-opuscar styles/watercolor styles/gilded-illumination
fi

if [ "$(git -C "$library" rev-parse --verify HEAD 2>/dev/null || true)" != "$revision" ]; then
  git -C "$library" fetch --depth 1 --filter=blob:none origin "$revision"
  git -C "$library" checkout --detach "$revision"
fi

if [ "$(git -C "$library" config --bool core.sparseCheckout || true)" = true ]; then
  git -C "$library" sparse-checkout add styles/gilded-illumination
fi

cd "$library"
npm ci --ignore-scripts --no-audit --no-fund
PLAYWRIGHT_BROWSERS_PATH="$library/.browser" node node_modules/playwright-core/cli.js install chromium-headless-shell
