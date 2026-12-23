#!/bin/bash
# Uso, desde la raíz del repositorio: tools/mod-qa/reparto/correr.sh <lista.txt> <carpeta-de-registros> [paralelo=4]
# Escribe una línea por archivo en <carpeta>/resultado.log y el registro completo de cada uno. Para seguir tras un corte, se vuelve a lanzar: salta lo que ya pasó.
set -u; LISTA=$1; export L=$2; mkdir -p "$L"
export LC_ALL=C.UTF-8 RUBIK_ROOT=$PWD THREE_LOCAL_DIR=$PWD/vendor/three NODE_PATH=${NODE_PATH:-/opt/node-tools/node_modules}
export CHROME=${CHROME:-$(ls -d /opt/pw-browsers/chromium-*/chrome-linux64/chrome 2>/dev/null | tail -1)}
r(){ o=$L/$(echo "$1" | tr / _).txt; timeout 1800 node --test --test-concurrency=1 "$1" >"$o" 2>&1; c=$?; echo "$c $1 $(grep -E '^# (pass|fail)' "$o" | tr '\n' ' ')" >> "$L/resultado.log"; }; export -f r
python3 -m http.server 43987 --bind 127.0.0.1 >/dev/null 2>&1 & srv=$!; trap 'kill $srv' EXIT
touch "$L/resultado.log"; grep -vxFf <(sed -nE 's/^0 ([^ ]+) .*/\1/p' "$L/resultado.log") "$LISTA" | xargs -P"${3:-4}" -I{} bash -c 'r {}'
echo FIN >> "$L/resultado.log"
