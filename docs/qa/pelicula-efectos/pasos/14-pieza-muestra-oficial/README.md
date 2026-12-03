# Paso 14 · Pieza a pieza · muestra oficial para revisión (9 s · 1280 × 720 · 24 fps)

**Candidata**: el commit que añade esta carpeta, en `claude/pieza-a-pieza-relevo`. **Base**: `claude/pelicula-efectos@8bf9baa3791579fd8924c1114e826406a3b1011a`.
**Código de la muestra**: `46604792f8163ecc519751a1bdb367e8eb69e2f8`. El ZIP oficial se exportó desde ese árbol y el kit de rodaje no cambia desde `856e1c19`.
Responde al [G7 de Codex sobre 449056f8](https://github.com/Juanmaes83/floorplan-3d/blob/0dc53cd2225d7ed1e817b881620b7f05f31319ba/docs/auditorias/G7-PIEZA-A-PIEZA-449056F8.md).

## Qué revisar
- **[`muestra.mp4`](muestra.mp4)**: fotogramas 168–383 del guion. Llegan los muros y encajan sobre su huella; luego empieza el grupo de huecos y carpinterías, con sus volúmenes de destino.
- **Relevos a tamaño real** (recorte 1:1 de la franja del rótulo a 1280 × 720):
  - [dentro de muros](hojas/relevo-1-muros-dentro-f268-f281.png): 273–274 sin rótulo;
  - [entre grupos](hojas/relevo-2-entre-grupos-f294-f306.png): 299 sin rótulo;
  - [dentro de huecos](hojas/relevo-3-huecos-dentro-f352-f365.png): 357–358 sin rótulo.
- **[Hoja del tramo](hojas/hoja-tramo-f230-f287-f330-f375.jpg)**: llegan los muros → muros encajados → llegan los huecos (volúmenes naranjas en su sitio) → huecos encajados.

## Resultados
| Comprobación | Resultado |
|---|---|
| ZIP exportado por la interfaz frente a la revisión abierta (`verificar-zip.py --kit-esperado`) | **14/14**, código de salida 0 ([JSON](verificacion-zip.json)) |
| Además, rodaje frente a ZIP y modelo (`--rodaje`): piezas animadas, encaje medido y relevo | **25/25**, código de salida 0 ([JSON](verificacion-zip-rodaje.json)) |
| MP4 frente a ZIP e informe (`verificar-muestra.py`) | **12/12**, código de salida 0 ([JSON](verificacion-muestra.json)) |
| Control A: datos de la aplicación con otra revisión | 13/14, **código de salida 1**, diagnóstico conservado ([JSON](controles/control-A-app-otra-revision.json)) |
| Control B: copia del ZIP con el guion de otra revisión | 11/14, **código de salida 1**, diagnóstico conservado ([JSON](controles/control-B-zip-guion-otra-revision.json)) |
| `tests/pieza-relevo.test.cjs` + núcleo + kit + entrega de escena | **23/23**. La prueba del relevo también pasa con solo `python` en el PATH (como en Windows) |

- **ZIP**:
  - proyecto `prj_reference-home`; su revisión, entrada y huella canónica son las abiertas al exportar;
  - efecto `pieza-a-pieza`, perfil `revision`;
  - cada fichero coincide con su huella;
  - el kit, `rodar.sh` y `RODAR-windows.bat` son idénticos byte a byte a los de la candidata.
- **Piezas**:
  - 70 muros, 13 estancias, 46 objetos, 20 huecos con carpintería y 6 hojas: glTF = modelo = piezas animadas;
  - los 2 huecos libres (`opn_bay-0/1`) son un vacío en su muro y no tienen pieza propia.
- **Encaje medido** (informe › `encaje`):
  - **142 piezas** vuelven a su posición y escala de entrada en su fotograma de encaje, con error **0,0 mm** y **0** relativo;
  - **72 volúmenes de destino** están centrados en su pieza encajada, con desvío **0,0 mm**.
- **Relevo** (informe › `rotulosGrupo`): 8 rótulos secuenciales con huecos `2, 1, 2, 1, 2, 1, 2`. Ninguno coincide con el siguiente.
- **MP4**:
  - H.264, 1280 × 720, 24 fps, **216 fotogramas, 9,000 s**;
  - decodificación completa (`-xerror`) sin errores;
  - sin fotogramas negros (`blackdetect`) ni tramos congelados (`freezedetect`, 0,25 s);
  - continuo: sin saltos entre fotogramas consecutivos;
  - cada fotograma corresponde, en orden, al PNG cuya huella figura en el informe.
- **Render**: perfil revisión (1280 × 720, 16 muestras), CPU, **una sola tanda**: 19:03 → 20:14 UTC, de 13 a 22 s por fotograma.
  Equipo y tiempos en `rodaje-report.json` › `equipment` y `frames`.

## Incidencia corregida durante el encargo
La primera tanda (ZIP de `856e1c19`) renderizó los 216 fotogramas, pero `rodar.sh muestra` no montó el MP4.
El modo «muestra» usaba `$((10#…))`, que es sintaxis de bash, y `sh`/dash la rechaza.
- **Corrección** en `46604792`: los ceros iniciales se quitan con `sed`, en POSIX. `RODAR-windows.bat` no tenía el fallo.
- **El verificador del MP4** fallaba con una traza si no había MP4. Ahora lo declara, guarda su JSON y sale con código 1.
- **Prueba de la corrección** sobre una copia de aquella tanda: el lanzador corregido salta los fotogramas hechos, monta el MP4 y da 12/12 ([JSON](controles/prueba-montaje-lanzador-corregido.json)).
- **Para que el ZIP oficial lleve el lanzador correcto**, se volvió a exportar desde `46604792` y la muestra oficial se rodó entera en una sola tanda. Es la que se entrega aquí.

## Huellas
[`huellas.txt`](huellas.txt): ZIP (14 124 600 bytes), `manifest.json`, guion, kit, `rodar.sh`, `RODAR-windows.bat`, `scene.glb`, `muestra.mp4` y `rodaje-report.json`.
El ZIP no se sube al repositorio. Se publican su manifiesto, su guion y los datos de la revisión abierta al exportar ([`app-al-exportar.json`](app-al-exportar.json)).

## Reproducir del ZIP al MP4
```bash
# 0. Pruebas (Linux/macOS: python3; Windows: python o «py -3»; PYTHON=<ruta> lo fija)
node --test tests/pieza-relevo.test.cjs tests/pelicula-efectos-core.test.cjs
# 1. Exportar desde la interfaz real (Entregar › Vídeo › Pieza a pieza › Revisión › Escena para Blender)
CHROME=<chromium> node scripts/qa/pelicula/exportar-zip.cjs "$PWD" <salida>
# 2. Descomprimir el ZIP en <zip> y verificarlo frente a la revisión abierta y el kit de la candidata
python3 -I scripts/qa/pelicula/verificar-zip.py <zip> <salida>/app-al-exportar.json verif-zip.json --kit-esperado scripts/interop/blender-rodaje.py
# 3. Rodar la muestra con el kit y el guion del ZIP (una tanda; reanudable)
cd <zip> && sh rodar.sh muestra          # Windows: RODAR-windows.bat muestra
# 4. Verificar el MP4 y el rodaje frente al ZIP y el modelo
python3 -I scripts/qa/pelicula/verificar-muestra.py <zip> <zip>/resultados/muestra verif-muestra.json
python3 -I scripts/qa/pelicula/verificar-zip.py <zip> <salida>/app-al-exportar.json verif-rodaje.json --kit-esperado scripts/interop/blender-rodaje.py --rodaje <zip>/resultados/muestra/rodaje-report.json
# 5. Hojas de los relevos
sh scripts/qa/pelicula/hoja-relevos.sh <zip>/resultados/muestra/frames hojas
```
- **Blender:** aquí se usó `bpy 5.2.1` mediante [`envoltorio-blender-bpy.sh`](envoltorio-blender-bpy.sh), que recibe los mismos argumentos que `blender --background --python`, con `BLENDER=<envoltorio> sh rodar.sh muestra`. Con Blender instalado no hace falta.
- **Texturas:** las CC0 ya verificadas estaban en `<zip>/rodaje-texturas`; sin ellas, el kit las descarga con `--fetch`.
- **Windows:** `RODAR-windows.bat muestra` sigue el mismo camino, con `set /a INI=1!INI:~1! - 10000` para el primer fotograma. No se ha ejecutado aquí.

## Límites
- La aprobación visual de esta muestra precede a los renders finales de más de 20 s y a la preparación del delta de integración.
- La superficie de Entregar (`js/professional-workspace-ui.js`) tiene un conflicto de composición con `master` y se deja para la integración coordinada por Codex. Este encargo solo toca el kit, sus pruebas y la evidencia.
