#!/usr/bin/env bash
# VD Manager · deja el ordenador (o GitHub Actions) listo para las pruebas.   bash pruebas/preparar.sh [completas]
# 14.0 (AUD-017): versiones fijas (requirements.txt, package-lock.json) y Chromium de Playwright. Lo usa .github/workflows/pruebas.yml.
#   Necesita: Python 3.10+ y Node 18+ (con npm). ffmpeg es opcional (solo para las pruebas de vídeo de «completas»).
set -eu
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PY="${PYTHON:-python3}"
command -v "$PY" >/dev/null || { echo "❌ Falta Python 3 (python3)."; exit 2; }
command -v node >/dev/null && command -v npm >/dev/null || { echo "❌ Falta Node.js con npm."; exit 2; }
echo "→ Python: $($PY --version) · Node: $(node --version)"
"$PY" -m pip install --quiet -r "$DIR/requirements.txt"
[ "${1:-}" = "completas" ] && "$PY" -m pip install --quiet -r "$DIR/requirements-completas.txt"
if [ "$(uname)" = "Linux" ] && command -v sudo >/dev/null && [ -n "${CI:-}" ]; then "$PY" -m playwright install --with-deps chromium; else "$PY" -m playwright install chromium; fi
(cd "$DIR" && npm ci --no-audit --no-fund --silent)
command -v ffmpeg >/dev/null || echo "ℹ Sin ffmpeg: las pruebas de vídeo de «completas» lo necesitan (sudo apt-get install ffmpeg)."
"$PY" "$DIR/chromium.py" && echo "✔ Listo: bash pruebas/ci.sh rapidas"
