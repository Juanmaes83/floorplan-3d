#!/bin/sh
# Reanudar un rodaje A/B de «Desde el paisaje · entorno urbano» desde su último punto de reanudación.
# Sin datos del emplazamiento: los ZIP, la cámara y los puntos de reanudación llegan por el canal privado.
#
# Uso:  sh reanudar.sh B|A <paquete.zip> <camara-B.json> <trabajo/> [punto.mkv inicio informe.json]...
#   B = urbano.zip (con entorno) · A = actual.zip (fondo actual). Los dos usan la MISMA cámara (camara-B.json).
#   Cada punto: vídeo sin pérdida (libx264rgb -qp 0), número del primer fotograma y su rodaje-report.json.
# Requisitos: Blender 5.2.1 LTS (o bpy 5.2.1 con Python 3.13, envuelto como en BLENDER), ffmpeg, python3 con Pillow.
# BLENDER puede apuntar a un envoltorio; por defecto «blender».
set -eu
[ $# -ge 4 ] || { echo "Uso: sh reanudar.sh B|A paquete.zip camara-B.json trabajo/ [punto.mkv inicio informe.json]..."; exit 2; }
# Rutas absolutas ANTES de entrar en la carpeta de trabajo: el comando documentado usa rutas relativas al ZIP, la cámara,
# los vídeos y los informes, y la carpeta de trabajo puede ser nueva.
abs() { [ -e "$1" ] || { echo "No existe: $1" >&2; exit 2; }; (cd "$(dirname "$1")" && printf '%s/%s\n' "$(pwd)" "$(basename "$1")"); }
PELI=$1; ZIP=$(abs "$2"); CAM=$(abs "$3"); W=$4; shift 4
[ $(( $# % 3 )) -eq 0 ] || { echo "Cada punto son tres argumentos: vídeo inicio informe"; exit 2; }
n=$#; while [ $n -gt 0 ]; do a=$(abs "$1"); b=$2; c=$(abs "$3"); shift 3; set -- "$@" "$a" "$b" "$c"; n=$((n - 3)); done
BLENDER=${BLENDER:-blender}
case "$PELI" in
  B) ZSHA=681e71f213beb4a4e7084bf251964c8e21b4d29fe88fe036f2b1a5cc3c2823c7 ;;
  A) ZSHA=93822c351eb3855fd0bd614eae47713294e47c45512b53747bea8bb4f79c3e70 ;;
  *) echo "Primer argumento: B o A"; exit 2 ;;
esac
CSHA=b804a9617065d108237a33165ac0f05344c3729ccac16428a0c1fe4c75085d20
echo "$ZSHA  $ZIP" | sha256sum -c - ; echo "$CSHA  $CAM" | sha256sum -c -
mkdir -p "$W"; cd "$W"; [ -f manifest.json ] || unzip -q "$ZIP"
OUT=resultados/pelicula; mkdir -p $OUT/frames
# 1) Escena preparada (determinista a partir del ZIP).
[ -f escena-preparada/scene.blend ] || "$BLENDER" --background --factory-startup --python-exit-code 1 --python rubik_blender_prepare.py -- . escena-preparada
# 2) Fotogramas ya rodados: se extraen píxel a píxel (alfa 255, como los PNG originales) y se anotan en el informe.
while [ $# -ge 3 ]; do
  MKV=$1; INI=$2; REP=$3; shift 3
  T=$(mktemp -d); ffmpeg -v error -i "$MKV" -pix_fmt rgba -start_number "$INI" "$T/f%04d.png"
  python3 - "$T" "$OUT" "$REP" "$MKV" <<'PY'
import hashlib, json, os, shutil, sys
t, out, rep_in, mkv = sys.argv[1:5]
src = json.load(open(rep_in)); rp = os.path.join(out, 'rodaje-report.json')
rep = json.load(open(rp)) if os.path.exists(rp) else {k: v for k, v in src.items() if k != 'frames'} | {'frames': {}}
n = 0
for f in sorted(os.listdir(t)):
    i = str(int(f[1:5])); dst = os.path.join(out, 'frames', f); shutil.move(os.path.join(t, f), dst)
    e = dict(src['frames'].get(i, {})); e['restauradoDe'] = os.path.basename(mkv); e['sha256'] = hashlib.sha256(open(dst, 'rb').read()).hexdigest()
    rep['frames'][i] = e; n += 1
json.dump(rep, open(rp, 'w'), ensure_ascii=False, indent=1); print('restaurados', n, 'fotogramas desde', os.path.basename(mkv))
PY
  rmdir "$T"
done
# 3) Rodaje: mismos parámetros; el kit salta los fotogramas presentes en el informe y rueda el resto.
#    Texturas: --fetch las descarga y comprueba su sha256 contra rubik_rodaje_recursos.json (Poly Haven, CC0).
"$BLENDER" --background --factory-startup --python-exit-code 1 --python rubik_blender_rodaje.py -- escena-preparada . $OUT \
  --profile revision --shot pelicula --light dia --tex rodaje-texturas --fetch --con-guion --camara "$CAM"
# 4) Vídeo y comprobación de decodificación completa.
ffmpeg -y -loglevel error -framerate 24 -start_number 0 -i $OUT/frames/f%04d.png -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -movflags +faststart $OUT/pelicula.mp4
ffmpeg -v error -i $OUT/pelicula.mp4 -f null - && ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames,width,height -show_entries format=duration,size -of compact $OUT/pelicula.mp4
sha256sum $OUT/pelicula.mp4
# Imagen de dossier (2560×1440): mismo comando con --profile entrega1440 --frames 60-60 (y 200-200) y salida resultados/dossier.
