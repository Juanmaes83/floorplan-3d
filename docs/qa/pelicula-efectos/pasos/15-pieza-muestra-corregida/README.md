# Paso 15 · Pieza a pieza · muestra corregida de 9 s (C3.1 del relevo nocturno del 03/12)

- **Candidata**: el commit que añade esta carpeta, en `claude/pieza-a-pieza-relevo`.
- **Base**: `claude/pelicula-efectos@8bf9baa3791579fd8924c1114e826406a3b1011a`.
- **Responde al** G7 de Codex sobre `0fbc5d37` (confirmación antes del último encaje, perfil del `.bat`, código de salida de `rodar.sh`, verificador sin JSON y con CP1252). Las correcciones están en `20f79cff` y `e154bcee`; este paso no toca el kit.
- **Código de la muestra**:
  - el ZIP se exportó desde el árbol de `20f79cff587b789062301ad304ca13f318bb7913`;
  - entre ese commit y la candidata solo cambian herramientas de QA (`scripts/qa/pelicula/*`), que no entran en el ZIP;
  - por tanto, el kit, `rodar.sh` y `RODAR-windows.bat` del ZIP son idénticos byte a byte a los de la candidata (comprobación «kit del ZIP = kit de la candidata»).
- Sustituye al [paso 14](../14-pieza-muestra-oficial/README.md), que queda como contraste histórico.

## Qué revisar
- **[`muestra.mp4`](muestra.mp4)**: fotogramas 168–383 del guion. Llegan los muros y encajan; luego, huecos y carpinterías con sus volúmenes de destino.
- **Orden medido en Blender** (informe › `encaje.grupos`, evaluando cada fotograma):

| Grupo | Piezas | Último encaje | Retirada de la última guía | Sin rótulo | Primer fotograma de «… encajados» | Cobertura |
|---|---|---|---|---|---|---|
| Muros | 70 | **263** | — (los muros no llevan guía) | 263–264 | **265** | MP4 |
| Huecos y carpinterías | 26 | **346** | **349** | 349–350 | **351** | MP4 |
| Mobiliario | 46 | **443** | **446** | 446–447 | **448** | **suplementaria** (fuera de los 9 s) |

- **Hojas del MP4** (fotogramas completos):
  - [muros](hojas/encaje-walls-f257-f273.png): llegando → último encaje → sin rótulo → confirmación → legible;
  - [huecos](hojas/encaje-openings-f340-f359.png): llegando → último encaje → guía retirada → sin rótulo → confirmación → legible.
- **Rótulos a tamaño real** (recorte 1:1 de la franja a 1280 × 720):
  - dentro de [muros](hojas/relevo-walls-rotulo-1a1.png) y de [huecos](hojas/relevo-openings-rotulo-1a1.png);
  - entre grupos: [suelos→muros](hojas/relevo-entre-floors-walls-1a1.png), [muros→huecos](hojas/relevo-entre-walls-openings-1a1.png) y [huecos→mobiliario](hojas/relevo-entre-openings-furniture-1a1.png). Esta última solo llega hasta el 383, el fin de la muestra.
- **Mobiliario (cobertura suplementaria, no está en el MP4)**:
  - [hoja](suplemento-mobiliario/encaje-furniture-f437-f456.png) y [rótulo ampliado](suplemento-mobiliario/relevo-furniture-rotulo-ampliado.png), de una validación a 480 × 270 y 2 muestras;
  - mismo kit (`6a3f9017…`) y otra exportación del mismo proyecto ([resumen](suplemento-mobiliario/resumen-validacion.json));
  - el mismo calendario consta en el informe de esta muestra (`encaje.grupos` › `furniture`), porque el kit monta y mide el guion completo.

## Resultados
| Comprobación | Resultado |
|---|---|
| ZIP de la interfaz frente a la revisión abierta y el kit de la candidata (`verificar-zip.py --kit-esperado`) | **PASS 14/14**, código 0 ([JSON](verificacion-zip.json)) |
| Además, rodaje frente a ZIP y modelo (`--rodaje`), incluida «… encajados» tras el último encaje y la retirada de la guía en cada grupo | **PASS 26/26**, código 0 ([JSON](verificacion-zip-rodaje.json)) |
| MP4 frente a ZIP e informe (`verificar-muestra.py`) | **PASS 12/12**, código 0 ([JSON](verificacion-muestra.json)) |
| Controles de los verificadores: 13 entradas dañadas o contrastes, cada uno con su código esperado (`controles-verificadores.sh`) | **PASS 13/13** ([resumen](controles/resumen.txt)) |
| Lanzador POSIX con Blender real sobre una extracción nueva del ZIP (`probar-lanzador-posix.sh`) | **PASS** ([resultado](lanzador-posix/blender-real/resultado.txt), logs `prueba-1…4`) |
| Lanzador POSIX con Blender sustituido (a–e, como en el G7) | **PASS**: a 0 · b 7 · c 0 (MP4 idéntico a a) · d 3 · e 0, el contraste del `rodar.sh` de `0fbc5d37`, que ocultaba el fallo ([logs](lanzador-posix/sustituto/)) |
| Lanzador Windows (`RODAR-windows.bat muestra`) con el ZIP real | **NOT_RUN**: no hay Windows en este entorno, y la instalación de Wine fue denegada. Instrucciones para Codex más abajo |
| `node --test tests/pieza-relevo.test.cjs tests/pelicula-efectos-core.test.cjs tests/scene-kit-heads*.test.cjs tests/scene-delivery*.test.cjs` | **PASS 24/24** |

- **Controles** ([carpeta](controles/)):
  - 00 correcto → 0;
  - 01 sin `scene.glb`, 02 `scene.glb` truncado, 03 manifiesto dañado, 04 informe ausente → 2, cada uno con JSON `error`;
  - 05 datos de la app con otra revisión → 1;
  - 06 informe sin `encaje.grupos` → 1;
  - 07 confirmación adelantada (huecos en 345, antes del encaje 346) → 1;
  - 08 muestra sin MP4 → 1;
  - 09 informe de la muestra dañado → 2;
  - 10 consola CP1252 con el verificador actual → 0;
  - 11 CP1252 con la orden documentada `python -I -X utf8` → 0;
  - 12 CP1252 con el verificador de `0fbc5d37` → 1 (contraste): se cae con `UnicodeEncodeError` después de escribir `todas: true` en su JSON.
- **Prueba real del lanzador**:
  1. `muestra` → código 0, 216 fotogramas y ningún fotograma renderizado de nuevo. Los PNG se extraen de esta muestra y el informe los da por hechos, que es el mismo criterio de reanudación.
  2. `pelicula` con Blender inexistente → código 1, sin fotogramas.
  3. FFmpeg con un fallo real (la salida es una carpeta) → **código 235**, con su mensaje y los 216 PNG intactos.
  4. Reanudar → código 0 y MP4 montado de nuevo.
- **MP4**:
  - H.264, 1280 × 720, 24 fps, **216 fotogramas, 9,000 s**;
  - decodificación estricta sin errores, sin fotogramas negros ni tramos congelados, continuo;
  - cada fotograma corresponde, en orden, al PNG de su huella.
- **Encaje**: **142 piezas** a 0,0 mm y error de escala 0; **72 volúmenes de destino** centrados a 0,0 mm. Los rótulos se relevan en orden y ninguno se solapa con el siguiente.
- **Render**:
  - una sola tanda: 21:37:12 → 22:45:30 UTC;
  - CPU Intel Xeon a 2,10 GHz, 4 hilos, 15,7 GB de RAM;
  - perfil revisión (1280 × 720, 16 muestras), de 11,9 a 30,5 s por fotograma (media 18,7 s; 67,2 min en total).

## Política de reanudación
- El kit escribe cada fotograma como `_fNNNN.part.png` y lo renombra a `fNNNN.png` al terminar. Lo apunta en el informe con su tiempo y su huella.
- Al relanzar, salta todo fotograma que exista **y** figure en el informe. Un fotograma a medias nunca cuenta.
- `rodar.sh` y `RODAR-windows.bat` nunca borran nada.
- Si FFmpeg falla, el lanzador termina con el código de FFmpeg (POSIX) o con 1 (Windows) y conserva los PNG. Relanzar la misma orden solo vuelve a montar el MP4.
- Sin FFmpeg, en película o muestra: código 3 (POSIX) o 1 (Windows).

## Windows · pendiente para Codex (NOT_RUN aquí)
1. **ZIP exacto**: SHA-256 `c6443e752bb3e1f1dcb44bbfecf1ccb3749c60c307c0c52479015730e22a7ccd`, 14 130 412 bytes ([huellas](huellas.txt)).
   - No se sube al repositorio. Puedo entregarlo por el canal que indique el propietario.
   - Para reproducir uno equivalente: `CHROME=<chromium> node scripts/qa/pelicula/exportar-zip.cjs "$PWD" <salida>` desde esta candidata. Variarán la entrada de revisión y la fecha; el kit, los lanzadores, el modelo y el guion (salvo `revision.entryId`) serán los mismos.
   - Después, `python -I -X utf8 scripts/qa/pelicula/verificar-zip.py <zip> <salida>/app-al-exportar.json v.json --kit-esperado scripts/interop/blender-rodaje.py` → 14/14 y código 0.
2. **Orden**, dentro del ZIP extraído, con Blender 5.2.x y FFmpeg/ffprobe en el PATH:
   ```bat
   probar-lanzador-windows.cmd <ruta>\muestra.mp4 <ruta>\rodaje-report.json
   ```
   Usa [`scripts/qa/pelicula/probar-lanzador-windows.cmd`](../../../../../scripts/qa/pelicula/probar-lanzador-windows.cmd) con el `muestra.mp4` y el `rodaje-report.json` de esta carpeta. Para una prueba completa con render, basta `RODAR-windows.bat muestra` (≈ 1 h en CPU).
3. **Resultado esperado**: `RESULTADO: PASS`.
   - En `prueba-1-muestra.log`: «Perfil del guion / script profile: revision», código 0 y `resultados\muestra\muestra.mp4` de 216 fotogramas a 1280 × 720 y 24 fps, sin fotogramas renderizados de nuevo.
   - `pelicula` sin Blender: perfil `revision`, sin «Perfil desconocido» y código distinto de 0.
   - FFmpeg con fallo real: código distinto de 0, «El montaje del MP4 fallo» y 216 PNG.
   - Reanudar: código 0.
   - Luego `python -I -X utf8 scripts\qa\pelicula\verificar-muestra.py <zip> <zip>\resultados\muestra v.json` → **11/12** y código 1. La única que falla, y es esperado, es «cada PNG = su huella»: los PNG se extrajeron del MP4, no se renderizaron. Medido aquí con el gemelo POSIX: 11/12. Con un render real (`RODAR-windows.bat muestra`), el resultado esperado es 12/12.
4. **Contraste sin Windows**: el gemelo POSIX (`probar-lanzador-posix.sh`, mismos pasos y criterios) pasó aquí con Blender real. El análisis del perfil del `.bat` se emuló en el paso del G7: `'"revision"'` antes, `'revision'` después.

## Reproducir del ZIP al MP4 (Linux/macOS)
```bash
node --test tests/pieza-relevo.test.cjs tests/pelicula-efectos-core.test.cjs
CHROME=<chromium> node scripts/qa/pelicula/exportar-zip.cjs "$PWD" <salida>
python3 -I -X utf8 scripts/qa/pelicula/verificar-zip.py <zip> <salida>/app-al-exportar.json verif-zip.json --kit-esperado scripts/interop/blender-rodaje.py
(cd <zip> && sh rodar.sh muestra)        # BLENDER=<blender o envoltorio>
python3 -I -X utf8 scripts/qa/pelicula/verificar-muestra.py <zip> <zip>/resultados/muestra verif-muestra.json
python3 -I -X utf8 scripts/qa/pelicula/verificar-zip.py <zip> <salida>/app-al-exportar.json verif-rodaje.json --kit-esperado scripts/interop/blender-rodaje.py --rodaje <zip>/resultados/muestra/rodaje-report.json
sh scripts/qa/pelicula/hoja-relevos.sh <zip>/resultados/muestra/frames <zip>/resultados/muestra/rodaje-report.json hojas
sh scripts/qa/pelicula/controles-verificadores.sh <zip> <salida>/app-al-exportar.json <zip>/resultados/muestra controles
(cd <zip-extraído-de-nuevo> && BLENDER=<blender> sh probar-lanzador-posix.sh <muestra.mp4> <rodaje-report.json>)
```

## Entorno
- Linux 6.18 x86_64, sin GPU.
- Blender: `bpy 5.2.1 LTS`, mediante [`envoltorio-blender-bpy.sh`](envoltorio-blender-bpy.sh), que recibe los mismos argumentos que `blender --background --python`.
- Chromium 153 (Playwright 1.63.0), Node 22.23.5, Python 3.13.18 y FFmpeg 6.1.1.
- Texturas CC0 verificadas en `<zip>/rodaje-texturas`.

## Límites
- La revisión visual de esta muestra precede a los renders de más de 20 s y al delta de integración.
- La superficie de Entregar (`js/professional-workspace-ui.js`) sigue fuera de este corte; su integración la coordina Codex.
- No se publican el ZIP, los PNG ni `qa-results/`.
