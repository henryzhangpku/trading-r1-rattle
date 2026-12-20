#!/usr/bin/env bash
# Only publish the allowlisted static files, never a source checkout.
set -euo pipefail
cd "$(dirname "$0")/.."
out=.build/pages
mkdir -p "$out"
rustc --edition 2024 --target wasm32-unknown-unknown --crate-type cdylib \
  -C opt-level=s -C panic=abort -C strip=symbols -A dead_code web/bridge.rs -o "$out/finance.wasm"
chmod 644 "$out/finance.wasm"
cp web/index.html web/style.css web/app.js web/icon.svg web/sitemap.xml web/robots.txt web/README.md "$out/"
cp docs/assets/social.png LICENSE NOTICE "$out/"
touch "$out/.nojekyll"
