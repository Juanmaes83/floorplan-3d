#!/usr/bin/env bash
# Pares antes/después de «Desde el paisaje» con la MISMA cámara (archivo de cámara por fotograma) y registro de tiempos.
# Uso, dentro de una COPIA SEPARADA de la carpeta del ZIP ya preparada (rubik_blender_prepare.py → escena-preparada):
#   CAMARA=camara-sintetica.json PROF=revision FR="60 200 263" bash comparar.sh
# «antes» = --suelo modelo (suelo de maqueta); «después» = --suelo pbr (por defecto). Misma luz, cielo, guion y cámara.
# La primera llamada que termina bien lleva --fetch: descarga y verifica (SHA-256) los recursos CC0 de rodaje-recursos.json.
# El rodaje SALTA los fotogramas que ya existen: por eso, antes de cada uno, se borra el de una ejecución anterior (CONSERVAR=1 lo
# evita). Ese borrado SUSTITUYE los fotogramas de comparativas anteriores de la misma carpeta: úsese una copia aparte del ZIP.
# Al final, VISTA=1 (por defecto) renderiza la vista de revisión del acceso (despues-$PROF/revision-acceso.png, sin rótulos).
#
# Resultado: cada render se da por bueno solo si Blender sale con 0 Y deja su imagen (frames/fNNNN.png o revision-acceso.png).
# Cualquier otro caso es un FALLO, con el lado, el fotograma o la vista y su archivo de log. Si la senda se omite por los datos
# (el kit declara «sin senda propuesta» y su motivo), la vista no tiene imagen: es el RESULTADO del caso, no un fallo.
# El resumen va a la salida y a comparar-resultado.txt. Código de salida: 0 si todo terminó; 1 si falló cualquier render.
set -u
BLENDER=${BLENDER:-blender}; PROF=${PROF:-revision}; FR=${FR:-"60 200 263"}; CAMARA=${CAMARA:?archivo de cámara (--camara)}
RES=comparar-resultado.txt; : > "$RES"; FETCH=--fetch; FALLOS=0; OK=0; ESTADO_ACCESO="no comprobado (VISTA=0): ver despues-$PROF/rodaje-report.json › accesoPropuesto"
linea() { echo "$*"; echo "$*" >> "$RES"; }
cola() { tail -n 3 "$1" 2>/dev/null | sed 's/^/    | /' | tee -a "$RES"; }
segundos() { grep -o '"seconds": [0-9.]*' "$1" 2>/dev/null | tail -1 | grep -o '[0-9.]*$'; }
pared() { awk -v a="$1" -v b="$(date +%s.%N)" 'BEGIN { printf "%.1f", b - a }'; }
linea "comparar.sh · perfil $PROF · fotogramas $FR · cámara $CAMARA · $(date -u +%Y-%m-%dT%H:%M:%SZ)"
for lado in ${LADOS:-despues antes}; do
  [ "$lado" = antes ] && SU=modelo || SU=pbr
  for f in $FR; do
    img="$lado-$PROF/frames/f$(printf %04d "$f").png"; log="log-$lado-$PROF-$f.txt"
    [ "${CONSERVAR:-0}" = 1 ] || rm -f "$img"
    t0=$(date +%s.%N)
    "$BLENDER" --background --factory-startup --python-exit-code 1 --python rubik_blender_rodaje.py -- escena-preparada . "$lado-$PROF" \
      --profile "$PROF" --shot pelicula --light dia --tex rodaje-texturas $FETCH --con-guion --camara "$CAMARA" --suelo "$SU" --frames "$f-$f" \
      > "$log" 2>&1
    rc=$?
    if [ $rc -eq 0 ] && [ -s "$img" ]; then
      FETCH=; OK=$((OK + 1)); linea "OK    lado=$lado fotograma=$f rc=0 render=$(segundos "$log")s pared=$(pared "$t0")s imagen=$img log=$log"
    else
      FALLOS=$((FALLOS + 1)); motivo=$([ $rc -ne 0 ] && echo "Blender salió con $rc" || echo "Blender salió con 0 pero falta la imagen")
      linea "FALLO lado=$lado fotograma=$f rc=$rc ($motivo; falta $img) log=$log"; cola "$log"
    fi
  done
done
if [ "${VISTA:-1}" = 1 ]; then
  img="despues-$PROF/revision-acceso.png"; log="log-vista-acceso-$PROF.txt"; rm -f "$img"; t0=$(date +%s.%N)
  "$BLENDER" --background --factory-startup --python-exit-code 1 --python rubik_blender_rodaje.py -- escena-preparada . "despues-$PROF" \
    --profile "$PROF" --shot pelicula --light dia --tex rodaje-texturas --con-guion --camara "$CAMARA" --suelo pbr --vista-acceso > "$log" 2>&1
  rc=$?; estado=$(grep -o '"vistaAcceso": {"estado": "[^"]*"' "$log" 2>/dev/null | tail -1 | sed 's/.*"estado": "//; s/"$//')
  if [ $rc -eq 0 ] && [ "$estado" = renderizada ] && [ -s "$img" ]; then
    OK=$((OK + 1)); ESTADO_ACCESO="senda propuesta (vista de revisión en $img)"
    linea "OK    vista=acceso rc=0 render=$(segundos "$log")s pared=$(pared "$t0")s imagen=$img log=$log"
  elif [ $rc -eq 0 ] && [ "$estado" = "sin senda propuesta" ]; then
    motivo=$(grep -o '"vistaAcceso": {[^}]*' "$log" | tail -1 | grep -o '"motivo": "[^"]*"' | sed 's/"motivo": "//; s/"$//')
    ESTADO_ACCESO="sin senda propuesta · motivo: ${motivo:-sin motivo declarado}"
    linea "CASO  vista=acceso rc=0 sin imagen: RESULTADO DEL CASO, no es un fallo de Blender ($ESTADO_ACCESO) log=$log"
  else
    FALLOS=$((FALLOS + 1)); motivo=$([ $rc -ne 0 ] && echo "Blender salió con $rc" || echo "Blender salió con 0 pero falta la imagen o el estado de la vista (${estado:-ninguno})")
    linea "FALLO vista=acceso rc=$rc ($motivo; falta $img) log=$log"; cola "$log"
  fi
fi
linea "ACCESO: $ESTADO_ACCESO"
if [ $FALLOS -eq 0 ]; then
  linea "COMPARATIVA COMPLETA: $OK renders correctos, 0 fallos (código de salida 0)"; exit 0
fi
linea "COMPARATIVA INCOMPLETA: $FALLOS fallos y $OK renders correctos (código de salida 1). Revisar los logs indicados y repetir."
exit 1
