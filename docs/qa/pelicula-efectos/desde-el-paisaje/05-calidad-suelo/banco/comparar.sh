#!/usr/bin/env bash
# Pares antes/después de «Desde el paisaje» con la MISMA cámara (archivo de cámara por fotograma) y registro de tiempos.
# Uso, dentro de la carpeta del ZIP ya preparada (rubik_blender_prepare.py → escena-preparada):
#   CAMARA=camara-sintetica.json PROF=revision FR="60 200 263" bash comparar.sh
# «antes» = --suelo modelo (suelo de maqueta); «después» = --suelo pbr (por defecto). Misma luz, cielo, guion y cámara.
# La primera ejecución añade --fetch: descarga y verifica (SHA-256) los recursos CC0 de rodaje-recursos.json.
set -u
BLENDER=${BLENDER:-blender}; PROF=${PROF:-revision}; FR=${FR:-"60 200 263"}; CAMARA=${CAMARA:?archivo de cámara (--camara)}
FETCH=--fetch
for lado in ${LADOS:-despues antes}; do
  [ "$lado" = antes ] && SU=modelo || SU=pbr
  for f in $FR; do
    t0=$(date +%s.%N)
    "$BLENDER" --background --factory-startup --python-exit-code 1 --python rubik_blender_rodaje.py -- escena-preparada . "$lado-$PROF" \
      --profile "$PROF" --shot pelicula --light dia --tex rodaje-texturas $FETCH --con-guion --camara "$CAMARA" --suelo "$SU" --frames "$f-$f" \
      > "log-$lado-$PROF-$f.txt" 2>&1
    rc=$?; FETCH=
    echo "$lado $PROF f$f rc=$rc pared=$(echo "$(date +%s.%N) - $t0" | bc)s $(grep -o '"seconds": [0-9.]*' "log-$lado-$PROF-$f.txt" | tail -1)"
  done
done
