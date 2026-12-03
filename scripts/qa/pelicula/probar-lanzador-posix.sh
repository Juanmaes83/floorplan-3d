#!/bin/sh
# Gemelo POSIX de probar-lanzador-windows.cmd (mismos pasos y criterios), con Blender y FFmpeg reales. DENTRO del ZIP extraído:
#   sh probar-lanzador-posix.sh <muestra.mp4 publicada> <rodaje-report.json publicado>
# Los PNG se extraen de la muestra publicada y el informe publicado los da por hechos: el kit los salta (mismo criterio que al
# reanudar) y rodar.sh recorre su camino real (perfil, preparación, Blender, montaje) sin repetir el render.
#   1. «muestra»: código 0 y muestra.mp4 de 216 fotogramas;
#   2. «pelicula» con Blender inexistente: se detiene con código distinto de 0 sin rodar nada;
#   3. FFmpeg falla de verdad (la salida es una carpeta): código distinto de 0, mensaje y PNG intactos;
#   4. reanudar: código 0 y MP4 montado de nuevo.
# Requisitos: BLENDER (o blender en el PATH), ffmpeg y ffprobe. Resultado: PASS/FAIL y prueba-*.log.
[ $# -eq 2 ] || { echo "uso: sh probar-lanzador-posix.sh <muestra.mp4> <rodaje-report.json>"; exit 2; }
[ -f rodar.sh ] || { echo "Ejecutar dentro del ZIP extraído."; exit 2; }
FALLOS=0; FR=resultados/muestra/frames; mkdir -p "$FR"
mal() { echo "NO $1"; FALLOS=$((FALLOS + 1)); }
cp "$2" resultados/muestra/rodaje-report.json || exit 2
ffmpeg -loglevel error -y -i "$1" -start_number 168 "$FR/f%04d.png" || { echo "NO se pudieron extraer los fotogramas"; exit 2; }
NPNG=$(ls "$FR" | grep -c '^f[0-9]*\.png$'); echo "PNG preparados: $NPNG (se esperan 216)"; [ "$NPNG" = 216 ] || mal "PNG"
nf() { ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "$1" 2>/dev/null; }

echo "== 1. rodar.sh muestra"
sh rodar.sh muestra > prueba-1-muestra.log 2>&1; RC=$?
[ $RC = 0 ] && echo "OK código 0" || mal "código $RC"
N=$(nf resultados/muestra/muestra.mp4); [ "$N" = 216 ] && echo "OK muestra.mp4 216 fotogramas" || mal "muestra.mp4 $N fotogramas"
grep -q '{"frame": ' prueba-1-muestra.log && mal "Blender renderizó fotogramas (debía saltarlos)" || echo "OK ningún fotograma renderizado de nuevo"

echo "== 2. rodar.sh pelicula con Blender inexistente"
BLENDER="$PWD/no-existe/blender" sh rodar.sh pelicula > prueba-2-pelicula.log 2>&1; RC=$?
[ $RC != 0 ] && echo "OK se detiene con código $RC" || mal "código 0 sin Blender"
[ -d resultados/pelicula/frames ] && [ -n "$(ls resultados/pelicula/frames 2>/dev/null)" ] && mal "rodó fotogramas de película" || echo "OK sin fotogramas de película"

echo "== 3. FFmpeg falla (la salida es una carpeta)"
rm -f resultados/muestra/muestra.mp4; mkdir resultados/muestra/muestra.mp4
sh rodar.sh muestra > prueba-3-ffmpeg-falla.log 2>&1; RC=$?
rmdir resultados/muestra/muestra.mp4
[ $RC != 0 ] && echo "OK código $RC" || mal "el fallo quedó oculto (código 0)"
grep -q 'El montaje del MP4 falló' prueba-3-ffmpeg-falla.log && echo "OK mensaje de montaje fallido" || mal "mensaje"
N2=$(ls "$FR" | grep -c '^f[0-9]*\.png$'); [ "$N2" = "$NPNG" ] && echo "OK PNG conservados: $N2" || mal "PNG: $N2 de $NPNG"

echo "== 4. Reanudar con los mismos PNG"
sh rodar.sh muestra > prueba-4-reanudar.log 2>&1; RC=$?
[ $RC = 0 ] && echo "OK código 0" || mal "código $RC"
[ -f resultados/muestra/muestra.mp4 ] && echo "OK muestra.mp4 montada de nuevo" || mal "sin muestra.mp4"

echo
if [ $FALLOS = 0 ]; then echo "RESULTADO: PASS"; exit 0; else echo "RESULTADO: FAIL ($FALLOS)"; exit 1; fi
