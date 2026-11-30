#!/bin/sh
set -eu

: "${CAP_MENTOR_ENGINE_TOKEN:?Jeton local requis}"
: "${CAP_MENTOR_VOICES:?Répertoire des voix requis}"
: "${CAP_MENTOR_VTUBER_CHECKOUT:?Checkout Open-LLM-VTuber requis}"

cd "$(dirname "$0")"
export PYTHONPATH="$CAP_MENTOR_VTUBER_CHECKOUT"
exec .venv/bin/python -m uvicorn engine:app --host 127.0.0.1 \
    --port "${CAP_MENTOR_ENGINE_PORT:-8765}" --no-access-log
