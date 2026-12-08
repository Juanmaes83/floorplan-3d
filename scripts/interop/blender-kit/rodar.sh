#!/bin/sh
# RUBIK SOTA · Rodaje local con Blender Cycles (macOS / Linux) · §4
# Uso, desde esta carpeta:  sh rodar.sh [revision|entrega1440|entrega4k] [interior|aereo|detalle|balcon] [dia|tarde] [fotogramas, p. ej. 0-11]
#   Película elegida en RUBIK › Entregar › Vídeo («Tu proyecto cobra vida»):  sh rodar.sh pelicula
#   (lee rubik-pelicula-guion.json: efecto, guion y perfil; deja resultados/pelicula/pelicula.mp4 y rodaje-report.json)
#   Muestra antes de confirmar el render largo:  sh rodar.sh muestra   (solo la transición representativa del efecto,
#   continua a 24 fps; deja resultados/muestra/muestra.mp4 y rodaje-report.json)
#   revision = 1280×720 rápido · entrega1440 = 2560×1440 nativo (recomendado) · entrega4k = 3840×2160 nativo (opcional)
# 1) prepara la escena (si falta), 2) descarga y verifica los recursos CC0 (una vez), 3) renderiza los fotogramas
# (reanudable), 4) monta el MP4 con FFmpeg si está instalado. Nunca borra nada. Tu proyecto de RUBIK no cambia.
set -u
cd "$(dirname "$0")" || exit 1
PERFIL="${1:-revision}"; TOMA="${2:-interior}"; LUZ="${3:-dia}"; FR="${4:-}"
PELI=""; MUESTRA=""; [ "$PERFIL" = "muestra" ] && { MUESTRA="--muestra"; PERFIL="pelicula"; }
if [ "$PERFIL" = "pelicula" ]; then
  [ -f rubik-pelicula-guion.json ] || { echo "Falta rubik-pelicula-guion.json: prepara la película desde RUBIK › Entregar › Vídeo"; exit 2; }
  PELI="--con-guion"; PERFIL="$(sed -n 's/.*"profile": *"\([a-z0-9]*\)".*/\1/p' rubik-pelicula-guion.json | head -1)"; PERFIL="${PERFIL:-revision}"; TOMA="pelicula"
fi
case "$PERFIL" in revision|entrega1440|entrega4k) ;; *) echo "Perfil desconocido / unknown profile: $PERFIL"; exit 2;; esac
BL="${BLENDER:-}"
if [ -z "$BL" ]; then
  for c in blender /Applications/Blender.app/Contents/MacOS/Blender "$HOME/Applications/Blender.app/Contents/MacOS/Blender" /snap/bin/blender /usr/local/bin/blender /usr/bin/blender; do
    if command -v "$c" >/dev/null 2>&1; then BL="$(command -v "$c")"; break; fi
    if [ -x "$c" ]; then BL="$c"; break; fi
  done
fi
[ -z "$BL" ] && { echo "No se encuentra Blender / Blender not found: BLENDER=/ruta/a/blender sh rodar.sh"; exit 2; }
ejecutar() { s="$1"; shift; "$BL" --background --factory-startup --python-exit-code 1 --python "$s" -- "$@"; }
if [ ! -f escena-preparada/scene.blend ]; then
  echo "1/4 · Preparando la escena…"; ejecutar rubik_blender_prepare.py . escena-preparada || { echo "✗ La preparación falló"; exit 1; }
fi
SALIDA="resultados/rodaje-$PERFIL-$TOMA-$LUZ"; [ -n "$PELI" ] && SALIDA="resultados/pelicula"; [ -n "$MUESTRA" ] && SALIDA="resultados/muestra"; mkdir -p resultados
echo "2–3/4 · Recursos y rodaje ($PERFIL, $TOMA, $LUZ)…"
ejecutar rubik_blender_rodaje.py escena-preparada . "$SALIDA" --profile "$PERFIL" --shot "$TOMA" --light "$LUZ" --tex rodaje-texturas --fetch $PELI $MUESTRA ${FR:+--frames "$FR"} \
  || { echo "✗ El rodaje se detuvo. Vuelve a lanzarlo: continúa por el primer fotograma que falte."; exit 1; }
if command -v ffmpeg >/dev/null 2>&1; then
  echo "4/4 · Montando el MP4…"
  INI="$(ls "$SALIDA/frames" | sed -n 's/^f\([0-9]*\)\.png$/\1/p' | sort -n | head -1)"; NOMBRE="$( [ -n "$MUESTRA" ] && echo muestra || { [ -n "$PELI" ] && echo pelicula || echo rodaje; } )"
  INI="$(printf %s "${INI:-0}" | sed 's/^0*//')"; INI="${INI:-0}"   # sin ceros iniciales (POSIX sh: «10#» es de bash)
  # El código de FFmpeg se conserva y decide la salida del lanzador: un montaje fallido nunca termina con 0. Los PNG no se
  # tocan: basta con volver a lanzar el mismo comando (el rodaje salta los fotogramas hechos y solo vuelve a montar).
  ffmpeg -y -loglevel error -framerate 24 -start_number "$INI" -i "$SALIDA/frames/f%04d.png" -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -movflags +faststart "$SALIDA/$NOMBRE.mp4"
  RC=$?
  if [ "$RC" -ne 0 ]; then
    echo "✗ El montaje del MP4 falló (FFmpeg devolvió $RC). Los fotogramas siguen en $SALIDA/frames: vuelve a lanzar «sh rodar.sh $1» para montarlo de nuevo."
    exit "$RC"
  fi
  echo "✓ MP4 en $SALIDA/$NOMBRE.mp4"
else
  echo "4/4 · FFmpeg no está instalado: los fotogramas están en $SALIDA/frames (móntalos con cualquier editor a 24 fps)."
  # En película y muestra el MP4 es el entregable: sin él, el lanzador no termina con éxito.
  [ -n "$PELI" ] && { echo "✗ Sin MP4: instala FFmpeg y vuelve a lanzar «sh rodar.sh $1» (los fotogramas se conservan)."; exit 3; }
fi
echo "Informe: $SALIDA/rodaje-report.json (equipo, tiempos, acabados y aproximaciones). Ábrelo en RUBIK › Entregar."
exit 0
