#!/usr/bin/env bash
# Blender SIMULADO para probar comparar.sh sin Blender, sin rodaje y sin archivos del emplazamiento (tests/paisaje-comparar.test.cjs).
# Uso: BLENDER=/ruta/blender-simulado.sh SIM_FALLA=vista CAMARA=x.json bash comparar.sh (en una carpeta vacía). No genera imágenes reales.
# SIM_FALLA = "todo" | "vista" | "<lado>:<fotograma> ..." | "mudo:<lado>:<fotograma>" (sale con 0 sin dejar la imagen);
# SIM_ACCESO=omitida simula una senda omitida por los datos (la vista no se renderiza y el kit lo declara).
a=("$@"); out=""; fr=""; vista=0
for ((i=0;i<${#a[@]};i++)); do case ${a[i]} in --) out=${a[i+3]};; --frames) fr=${a[i+1]%%-*};; --vista-acceso) vista=1;; esac; done
mkdir -p "$out/frames"; F=" ${SIM_FALLA:-} "
if [ $vista = 1 ]; then
  case $F in *" todo "*|*" vista "*) echo "Error: fallo simulado de Blender (vista)" >&2; exit 1;; esac
  if [ "${SIM_ACCESO:-propuesta}" = omitida ]; then echo '{"vistaAcceso": {"estado": "sin senda propuesta", "motivo": "la calle elegida no lleva acera en el modelo de RUBIK"}}'; exit 0; fi
  printf x > "$out/revision-acceso.png"; echo '{"vistaAcceso": {"estado": "renderizada", "archivo": "revision-acceso.png", "seconds": 1.5}}'; exit 0
fi
lado=${out%%-*}
case $F in *" todo "*|*" $lado:$fr "*) echo "Error: fallo simulado de Blender ($lado f$fr)" >&2; exit 1;; *" mudo:$lado:$fr "*) exit 0;; esac
printf x > "$out/frames/f$(printf %04d "$fr").png"; echo "{\"frame\": $fr, \"of\": 600, \"seconds\": 1.2}"
