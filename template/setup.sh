#!/bin/bash
# One-time setup in this folder. The voice model (about 115 MB) is shared in ~/.cache/product-film.
set -euo pipefail; cd "$(dirname "$0")"
for tool in node ffmpeg uv curl; do command -v $tool >/dev/null || { echo "Missing: $tool. Install it first (macOS: brew install $tool)."; exit 1; }; done
npm install --silent --no-fund --no-audit && npx playwright install chromium
[ -x .venv/bin/python ] || uv venv -q -p 3.12 .venv; uv pip install -q -p .venv/bin/python kokoro-onnx soundfile numpy
C=~/.cache/product-film; U=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0; mkdir -p $C
[ -s $C/kokoro.onnx ] || { curl -fSL -o $C/k.part $U/kokoro-v1.0.int8.onnx && mv $C/k.part $C/kokoro.onnx; }
[ -s $C/voices.bin ] || { curl -fSL -o $C/v.part $U/voices-v1.0.bin && mv $C/v.part $C/voices.bin; }
echo "Ready. Next: node film.mjs shoot"
