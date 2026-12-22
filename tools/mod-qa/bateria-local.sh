#!/usr/bin/env bash
# QA-13 · Batería local, sin GitHub Actions. Repite en solitario cada fallo y separa «fallo» de «intermitente».
# Uso: bateria-local.sh todo | cambios <base> | <fichero de prueba>…      Reanudable: omite lo ya aprobado con el mismo commit.
# Variables: NODE_PATH (Playwright), CHROME, HILOS (4), OUT (output/bateria-local)
set -u; cd "$(git rev-parse --show-toplevel)"; SHA=$(git rev-parse HEAD); export THREE_LOCAL_DIR=${THREE_LOCAL_DIR:-$PWD/vendor/three} RUBIK_ROOT=${RUBIK_ROOT:-$PWD}
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "Hay cambios sin confirmar: el resultado no correspondería a un commit." >&2; exit 2; }
export LC_ALL=C.UTF-8 # sin UTF-8 Chromium pierde los acentos en los nombres de descarga
export OUT=$(realpath -m "${OUT:-output/bateria-local}")/$SHA; mkdir -p "$OUT/log"; touch "$OUT/resultado.tsv"
all(){ git ls-files | grep -E '\.test\.(c|m)?js$' | grep -v '^docs/' | sort; }
case "${1:-}" in
 todo) LIST=$(all);;
 cambios) # Pruebas cambiadas y pruebas que nombran un fichero cambiado. Es un filtro de desarrollo, no la puerta de integración.
  CH=$(git diff --name-only "$2"...HEAD); LIST=$( { grep -E '\.test\.(c|m)?js$' <<<"$CH"; for f in $CH; do case $f in *.js|*.mjs|*.cjs|*.css|*.json) grep -rlF --include='*.test.*' "$(basename "$f")" tests tools labs scripts;; index.html) echo tests/browser.test.cjs;; esac; done; echo tests/no-chinese-display.browser.test.cjs; } | sort -u | while read -r f; do [ -f "$f" ] && echo "$f"; done);;
 ''|-h) sed -n 2,5p "$0"; exit 0;;
 *) LIST=$(printf '%s\n' "$@");;
esac
one(){ local f=$1 tag=$2 log=$OUT/log/${1//\//_}.$2.txt t=$SECONDS rc; timeout 2700 node --test --test-concurrency=1 "$f" >"$log" 2>&1; rc=$?
 printf '%s\t%s\t%s\t%s\t%s\t%s\n' "$f" "$tag" "$rc" "$(sed -n 's/^# pass //p' "$log")" "$(sed -n 's/^# fail //p' "$log")" $((SECONDS-t)) >>"$OUT/resultado.tsv"; }
export -f one
python3 -m http.server 43987 --bind 127.0.0.1 >/dev/null 2>&1 & SRV=$!; trap 'kill $SRV 2>/dev/null' EXIT
passed(){ awk -F'\t' '$3==0{print $1}' "$OUT/resultado.tsv" | sort -u; }
comm -23 <(sort -u <<<"$LIST") <(passed) | xargs -r -P"${HILOS:-4}" -I{} bash -c 'one "$1" 1' _ {}
FAILED=$(comm -23 <(sort -u <<<"$LIST") <(passed)); for f in $FAILED; do one "$f" repetido; done
STILL=$(comm -23 <(sort -u <<<"$LIST") <(passed)); FLAKY=$(comm -23 <(sort -u <<<"$FAILED") <(sort -u <<<"$STILL"))
echo "commit $SHA · $(wc -l <<<"$LIST") ficheros"; echo "intermitentes: ${FLAKY:-ninguno}"; echo "fallos: ${STILL:-ninguno}"; [ -z "$STILL" ]
