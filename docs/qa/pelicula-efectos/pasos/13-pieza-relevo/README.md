# Paso 13 · Pieza a pieza · relevo secuencial de rótulos, desde un ZIP exportado por RUBIK

Rama `claude/pieza-a-pieza-relevo` desde `claude/pelicula-efectos@8bf9baa3`. Kit corregido en `34c92f0c`. El SHA de esta entrega es el del commit que añade esta carpeta.
Muestra para revisión de Codex **antes de los renders largos**.

## Corrección (kit `scripts/interop/blender-rodaje.py`)
- El paso 12 tenía un defecto: «Llegan …» y «… encajados» se fundían a la vez en el mismo sitio y se superponían unos 6 fotogramas.
- `relevo_rotulos(S, fps, grupos)` es una función pura, sin Blender, que calcula el calendario del relevo:
  - «Llegan …» va de [inicio del plano] a [corte = 1,1 s antes del final];
  - «… encajados» va de [corte + 2] al final del plano.
- Cada rótulo se ve, con opacidad mayor que 0, en `[on, off−1]`.
- La función **falla en vez de solapar**: exige `off(uno) < on(siguiente)` y una duración suficiente para los fundidos de 6 fotogramas.
- Resultado: dentro de un grupo quedan **2 fotogramas sin rótulo**. Entre grupos queda **1**, porque los planos del guion son contiguos.
- El informe del rodaje publica `rotulosGrupo` (el calendario efectivo) y `piezasAnimadas` (los `rubik_id` por papel).
  Su campo `pelicula.formato` nombra ya el efecto real; antes decía «Maqueta abierta» para cualquier guion.
- Prueba sin Blender: `tests/pieza-relevo.test.cjs`, 2/2. Extrae la misma función del kit y la aplica al guion real del núcleo. Con el núcleo de efectos: 8/8.

## Desde un ZIP exportado por RUBIK
1. **Exportación por la interfaz real** (`exportar-zip.cjs`): proyecto de ejemplo → Entregar › Vídeo › Pieza a pieza › perfil `revision` → Preparar →
   Escena para Blender → Preparar → Descargar. Al exportar se guarda lo que la aplicación tenía abierto (`app-al-exportar.json`):
   proyecto, entrada, fecha, huella canónica e identificadores de muros, huecos (con su tipo), objetos y estancias.
   - ZIP: `rubik-escena-blender-prj_reference-home.zip`, 14 122 612 bytes, sha256 en `zip-sha256.txt`.
   - El ZIP no se sube al repositorio; se publican su `manifest.json` y su `rubik-pelicula-guion.json`.
2. **Verificación** (`verificar-zip.py`): **16/16** comprobaciones en verde (`verificacion-zip.json`).
   - El manifiesto y el guion son de este proyecto, esta entrada y esta revisión. La huella canónica es la de la aplicación. El efecto es `pieza-a-pieza` y el perfil `revision`.
   - Cada fichero del ZIP coincide con su huella del manifiesto.
   - Piezas del glTF frente al modelo:
     - **70 muros**, **13 estancias** y **46 objetos**: idénticos uno a uno;
     - **20 huecos con carpintería** (12 ventanas, 6 puertas, 2 correderas) más 6 hojas, cada hoja de un hueco del modelo;
     - los **2 huecos libres** (`opn_bay-0/1`, pasos a los miradores sin carpintería) no son pieza: son un vacío en su muro, y lo declaro.
   - El rodaje anima exactamente esas piezas: `piezasAnimadas` coincide con el modelo, 70/46/13/20.
   - El `manifestSha256` del informe del rodaje es el del ZIP.
3. **Rodaje con el kit y el guion del propio ZIP**: el kit del ZIP es idéntico byte a byte al de la rama (sha256 `b74a3d36…`).
   Fotogramas 255–320, continuos a 24 fps, 960×540 y 4 muestras: código de salida 0, 66 fotogramas.

## Qué revisar
- `clip-relevo-f255-f320.mp4` (2,75 s): «Llegan los muros» → vacío → «Muros encajados» → vacío → «Llegan huecos y carpinterías».
- `relevo-dentro-del-grupo-f266-f281.png`: tira del rótulo; 273 y 274 sin rótulo.
- `relevo-entre-grupos-f294-f306.png`: tira del rótulo; 299 sin rótulo.
- `fotogramas/`: 272–275 y 298–301 completos.
- Calendario completo de los 8 rótulos en `rodaje-report.json › rotulosGrupo`.

## Comandos
```bash
# 1. Prueba del relevo y del núcleo (sin Blender)
node --test tests/pieza-relevo.test.cjs tests/pelicula-efectos-core.test.cjs
# 2. Exportar el ZIP desde la interfaz real (sirve el repositorio)
CHROME=<chromium> node docs/qa/pelicula-efectos/pasos/13-pieza-relevo/exportar-zip.cjs "$PWD" <salida>
# 3. Verificar piezas, modelo y revisión (descomprimir el ZIP en <zip-dir>)
python3 -I docs/qa/pelicula-efectos/pasos/13-pieza-relevo/verificar-zip.py <zip-dir> <salida>/app-al-exportar.json <verificacion.json>
# 4. Preparar y rodar el tramo del relevo con el kit y el guion del ZIP (Blender 5.2 o bpy 5.2.1)
cd <zip-dir>
blender --background --factory-startup --python-exit-code 1 --python rubik_blender_prepare.py -- . escena-preparada
blender --background --factory-startup --python-exit-code 1 --python rubik_blender_rodaje.py -- escena-preparada . resultados/relevo --con-guion --frames 255-320 --res 960x540 --samples 4 --tex rodaje-texturas --fetch
ffmpeg -framerate 24 -start_number 255 -i resultados/relevo/frames/f%04d.png -c:v libx264 -pix_fmt yuv420p clip.mp4
```
Aquí se ejecutó con `bpy 5.2.1` como Python (`python rubik_blender_*.py -- …`) y las texturas CC0 ya descargadas.

## Límites
- Es una muestra corta a 960×540 y 4 muestras, no el render de entrega. Los renders largos esperan a esta revisión.
- `sh rodar.sh muestra` (tramo completo de la muestra a 1280×720) sigue sin validarse de extremo a extremo.
