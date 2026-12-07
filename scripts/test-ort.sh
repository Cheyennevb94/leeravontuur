#!/usr/bin/env bash
# Test: Whisper-rekenkern (onnxruntime) laadt onder de CSP van de app (geen blob:-import).
# Gebruikt een klein nepmodel (sigmoid uit de onnxruntime-Python-voorbeelden); geen internet nodig.
set -euo pipefail
cd "$(dirname "$0")/.."
npx vite build -c tests/ort-harness/vite.config.ts >/dev/null
mkdir -p /tmp/ort-harness-dist/ort && cp public/ort/* /tmp/ort-harness-dist/ort/
(cd /tmp/ort-harness-dist && python3 -m http.server 4599 >/dev/null 2>&1) & SRV=$!
trap 'kill $SRV 2>/dev/null || true' EXIT
sleep 1
node scripts/test-ort.cjs
