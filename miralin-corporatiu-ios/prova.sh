#!/usr/bin/env bash
# Totes les proves del nucli, amb el Miralín HTTP simulat. Linux o macOS.
set -euo pipefail
cd "$(dirname "$0")"
P=${PORT:-8413}
node simulador/simulador.mjs "$P" & SIM=$!
trap 'kill $SIM' EXIT
sleep 1
MIRALIN_SIM=http://127.0.0.1:$P swift test "$@"
