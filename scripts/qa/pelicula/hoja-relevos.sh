#!/bin/bash
# Hoja de contactos de los relevos, a tamaño real (recorte 1:1 de la franja del rótulo a 1280×720) y fotogramas completos.
# uso: hoja-relevos.sh <frames-dir> <salida-dir>
F=$1; O=$2; mkdir -p "$O"
tira(){ name=$1; shift; i=0; in=""; fl=""; for f in "$@"; do in="$in -i $F/f$(printf %04d $f).png"; fl="$fl[$i]crop=760:80:0:610,drawtext=text='f$f':x=700:y=6:fontcolor=red:fontsize=20[c$i];"; i=$((i+1)); done
  st=""; for j in $(seq 0 $((i-1))); do st="$st[c$j]"; done; ffmpeg -loglevel error -y $in -filter_complex "$fl${st}vstack=$i" "$O/$name.png"; }
tira relevo-1-muros-dentro-f268-f281 268 271 272 273 274 275 276 281
tira relevo-2-entre-grupos-f294-f306 294 297 298 299 300 301 302 306
tira relevo-3-huecos-dentro-f352-f365 352 355 356 357 358 359 360 365
ffmpeg -loglevel error -y -i $F/f0230.png -i $F/f0287.png -i $F/f0330.png -i $F/f0375.png -filter_complex "[0][1]hstack[a];[2][3]hstack[b];[a][b]vstack,scale=1280:-1" "$O/hoja-tramo-f230-f287-f330-f375.jpg"
