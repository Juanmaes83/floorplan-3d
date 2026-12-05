# Ferrow · encuadre de salida del vídeo cinematográfico (móvil sin recorte) · relevo Codex 3, punto 4

Rama `claude/sculpt-ferrow-encuadre-movil`.
- **Base:** la composición `490df0d4b34552a4a97a1108350f5f85fa85fa10`.
- **Código del corte:** `9bc875ad` (producto y prueba).
- **Prueba de luz y foco:** `ac66fea565c6c593101145927e46ceffdcf385b2`, árbol `08012f0f0cb37d6dfb00b6020987578482c7c0d7`. Todo lo que figura aquí se ha medido sobre este SHA.
- **Este expediente:** solo añade documentos, registros y MP4.
- **Relevo a Codex (G7):** [`RELEVO-CLAUDE-3-2026-12-04.md`](https://github.com/Juanmaes83/floorplan-3d/blob/claude/sculpt-ferrow-composicion/docs/qa/ferrow-entregar/RELEVO-CLAUDE-3-2026-12-04.md), en la rama de la composición.

Datos: el proyecto de ejemplo de RUBIK (Dormitorio principal y Salón). Sin red ni datos reales.

## Causa

La exportación cinematográfica (`FloorPlanPresentationFilm.exportar`) leía el lienzo 3D **al tamaño de la pantalla** y lo recortaba a 16:9 (`cubrir`). En un móvil en vertical (390 × 844, aspecto 0,46), el vídeo era una franja central de la imagen. A partir del contorno, la maqueta, la vista general y las estancias salían cortadas. Además, las poses de las paradas y las narrativas se calculaban para el aspecto vertical, así que el guion del móvil era otro: 21,4 s frente a 27,5 s.

## Corrección (delta: `index.html` +39/−14 y `js/presentation-film.js` +10/−5)

- **`View3D.presentationOutput(w, h)`.** Mientras dura una exportación, la escena se dibuja a w × h (pixelRatio 1) y la cámara toma ese aspecto.
  - Paradas, narrativas (`plan-reveal`, alzado, sección, axonometría, descenso), traslados y visitas leen el aspecto de salida (`VA()`), no el del escenario.
  - En pantalla, el lienzo conserva su tamaño CSS y muestra la imagen entera (`object-fit: contain`).
  - El observador del escenario no toca el lienzo mientras dura la salida.
  - La función que devuelve deshace todo: tamaño, pixelRatio, aspecto y estilo.
  - Rechaza una segunda salida simultánea y un búfer que el navegador no pueda crear.
- **`presentation-film`.** `exportar`, `fotograma` y `trayectoria` preparan con la salida **antes** de leer las paradas, así que el guion, las láminas de la apertura (capturadas con su cámara), las marcas A/B y la leyenda usan el aspecto del vídeo.
  - La salida se cierra después de devolver la pose de la Presentación (limpieza en orden inverso).
- **Sin cambios:** el vuelo de dron (ya adaptaba su vuelo al aspecto de salida) y la vista previa en tiempo real dentro de la Presentación.

**Efecto en escritorio.** El vídeo de escritorio también cambia un poco. Antes se encuadraba para el escenario (1440 × 900 → aspecto 1,6) y se recortaba; ahora se encuadra a 16:9. El guion pasa de 27,53 s a 28,58 s, y de 31,53 s a 32,58 s con la apertura.

## Resultado

Móvil y escritorio dan **el mismo guion** y el mismo número de fotogramas:

| Vídeo | Antes · escritorio | Antes · móvil | Ahora · escritorio y móvil |
|---|---|---|---|
| Habitual | 27,53 s | 21,45 s | **28,58 s · 859 fotogramas** |
| Con apertura | 31,53 s | 25,45 s | **32,58 s · 979 fotogramas** |

### MP4 completos (1280 × 720, 30 fps, desde la interfaz)

Grabados desde Entregar → Preparar presentación → Grabar vídeo → Cinematográfico, con la casilla de la apertura marcada o no. Se descargaron con «Descargar», que entrega el mismo archivo que se revisó.

| Archivo | Fotogramas | Duración | Bytes | sha256 |
|---|---|---|---|---|
| [encuadre-habitual-escritorio.mp4](encuadre-habitual-escritorio.mp4) | 859 | 28,633 s | 2.991.820 | `dc8ca26ebd8ef8820498b255bc656fabd6101cd703d2a4d63862031da1b596b0` |
| [encuadre-habitual-movil.mp4](encuadre-habitual-movil.mp4) | 859 | 28,633 s | 2.990.346 | `74d247b273be27255ab0f81deb801b8341a3c438783296f679976750c19fbc3c` |
| [encuadre-apertura-escritorio.mp4](encuadre-apertura-escritorio.mp4) | 979 | 32,633 s | 3.642.147 | `18c1321e22677fba71800fbe3dc865a0a0f69b7ffd3b1649a7115dd073eed853` |
| [encuadre-apertura-movil.mp4](encuadre-apertura-movil.mp4) | 979 | 32,633 s | 3.624.738 | `5722397f8e5eccdc2fa1c57ad2acd5f05d4aed9fa9ecc644e1d728eb8e20227e` |

Medición en Linux (`ffprobe -count_frames`; [mp4-ffprobe-ffmpeg.txt](mp4-ffprobe-ffmpeg.txt)):
- H.264 Constrained Baseline, 1280 × 720, 30/1.
- Descodificación completa con `ffmpeg -v error -xerror -i … -f null -`: código 0 en los cuatro.

### Qué comprueba cada MP4 (prueba `SCULPT_FULL_FILM=1`)

- 1280 × 720 a 30 fps.
- Primer capítulo en 0:00: «Del plano a la vivienda» o «De los dibujos a la maqueta».
- Capítulos Dormitorio principal y Salón.
- Tamaño ≤ 4 MiB, el límite del enlace.
- **Vínculo con el proyecto y la revisión:** `entryId` y `revision` del vídeo iguales a los del proyecto abierto, y `FloorPlanTourVideo.current` vigente.
- Sin chino visible.
- **Pose** de la Presentación igual a la de antes (posición, cuaternión, objetivo, fov y aspecto, con diferencia menor que 1e‑8).
- **Lienzo** igual: tamaño, estilo y pixelRatio.
- **Luz** igual: preset, entorno, intensidades, colores, exposición y fondo.
- **Foco** en «Grabar vídeo» (`#presentationVideo`) al cerrar el diálogo.
- Sin errores de página.

## Revisión visual

**Fotogramas extraídos de los MP4.** Transición de la apertura, vista general, entrada, estancias, traslado y vuelta:
- [Con apertura, escritorio | móvil](mp4-apertura-escritorio-movil.png): 0,5 · 3 · 6 · 9,1 · 10,3 · 13 · 16,2 · 22 · 28,4 · 30,6 s.
- [Habitual, escritorio | móvil](mp4-habitual-escritorio-movil.png): 1,8 · 4,5 · 6,3 · 9 · 12,2 · 18 · 24,4 · 26,6 s.
- [Móvil con apertura, antes | después](mp4-apertura-movil-antes-despues.png): el MP4 publicado en `d88e3ed7` frente al de ahora. Antes, desde los 6 s el contorno rebasaba los bordes y en la vista general de 10,3 s la maqueta salía cortada. Ahora, desde los 6 s, la maqueta y la vista general caben enteras, como en escritorio.

**Fotogramas del guion.** `fotograma()` a 1280 × 720, antes (`490df0d4`) y después:
- [móvil con apertura](fotogramas-movil-apertura.png)
- [móvil habitual](fotogramas-movil-habitual.png)
- [escritorio con apertura](fotogramas-escritorio-apertura.png)
- [escritorio habitual](fotogramas-escritorio-habitual.png)

En móvil, antes, el Dormitorio y el Salón eran un primer plano recortado de la cama y de la mesa. Ahora muestran la estancia completa, igual que en escritorio. Datos en [antes](fotogramas-antes-490df0d4.json) y [después](fotogramas-despues.json).

Ninguna captura ni fotograma muestra texto en chino.

## Pruebas ([`pruebas-ac66fea5/`](pruebas-ac66fea5/))

| Prueba | Resultado | Tiempo |
|---|---|---|
| `tests/ferrow-encuadre-salida.browser.test.cjs` por defecto, en escritorio y móvil | 3/3 | 181 s (sobre `9bc875ad`) |
| La misma con `SCULPT_FULL_FILM=1 QA_SHOTS=…` | **7/7**, código 0 | 2178 s |

Por defecto, la prueba comprueba en escritorio y en móvil:
- dentro de la salida, cámara 16:9 y búfer 1280 × 720;
- el guion habitual y con apertura;
- `fotograma()` entero (1280 × 720);
- exportación corta real (640 × 360, 4 fps) habitual y con apertura, con capítulos y la duración del guion 16:9;
- pose, lienzo y luz de vuelta.

Una prueba final compara móvil y escritorio: los mismos planos, tiempos (±1 µs) y capítulos. La prueba está en el shard `ferrow-apertura`, que en CI tardó 710 s sobre `490df0d4`, sin esta prueba.

### Regresión de vídeo sobre `ac66fea5` ([resumen](pruebas-ac66fea5/resumen-regresion.txt))

Un archivo cada vez, sin `RENDER_TIME_SCALE`.

| Prueba | Resultado | Tiempo |
|---|---|---|
| `tests/ferrow-apertura.browser.test.cjs` | 3/3 | 129 s |
| `tests/ferrow-render-capitulos.browser.test.cjs` | 1/1 con MP4 real | 597 s |
| `tests/c1-video-cinematografico.browser.test.cjs` (C1-C de master) | 1/1 | 514 s |
| `tests/tour-video.browser.test.cjs` (Por paradas) | 6/6 | 429 s |
| `tests/c1-home-video-capitulos.browser.test.cjs` | **2/3 en la tanda; 3/3 en tres repeticiones** | 40 s |
| `tests/no-chinese-display.browser.test.cjs` | 7/7 | 37 s |
| `tests/c2-render-estancia.browser.test.cjs` completo (C2-A…C2-C) | 8/8 | 774 s |

**C1-A, intermitente.** En la tanda, C1-A a 1440 × 900 en español falló con un error de página: `A user gesture is required to request Pointer Lock.` ([registro](pruebas-ac66fea5/c1-home-video-capitulos.browser.test.txt)).
- **Causa.** La demo `?demo=recorrido` pulsa «Empezar» por script (`js/home-en-accion.js`, `#walkStart`). En escritorio, eso pide Pointer Lock (`walkCtl.lock()`), y Chromium lo acepta o rechaza según quede activación de usuario del clic anterior.
- **No lo toca este corte.** Ni ese archivo ni la visita usan la salida: fuera de una exportación, `VA()` es exactamente `SW()/SH()`.
- **Repeticiones.** Se repitió tres veces sobre `ac66fea5` y tres sobre `490df0d4`, alternando: **3/3 en las seis** ([registros](pruebas-ac66fea5/c1-home-repeticiones/)). En CI, `contract` sobre `490df0d4` lo pasó en los dos intentos.
- Queda anotado como intermitente ajeno al encuadre. No se ha relajado la prueba.

## Límites

- Probado en Chromium (Playwright, SwiftShader): escritorio 1440 × 900 y móvil emulado 390 × 844, táctil. Quedan pendientes Safari/iOS, Firefox y Android físicos.
- Durante la exportación, el lienzo de la pantalla se ve a 16:9 con bandas (`object-fit: contain`). Detrás del diálogo de grabación, que es modal.
- La vista previa en tiempo real dentro de la Presentación sigue con el aspecto de la pantalla. Lo que se descarga es el MP4 revisado en el reproductor, que ya sale con el encuadre de salida.
- La vista general usa el encuadre de RUBIK para la vista general, con margen, igual que el vídeo de escritorio anterior. En el primer segundo de la apertura, la lámina de la sección toca el borde inferior. Ya ocurría en escritorio con el encaje de los dibujos.
- La aceptación móvil depende de que Codex revise estos MP4.
