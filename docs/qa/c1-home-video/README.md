# Corte 1 · Home, vídeo cinematográfico y entrega con capítulos

Encargo: `docs/auditorias/ENCARGO-CLAUDE-CODE-2-UX-PRESENTACION-RENDER.md` (rama de auditoría, `37f46701`). Base: `master` `d4228d9823db6d5d3bd2665d9ac9d57a21caccf7`. Rama: `claude/c1-home-video-capitulos`. El SHA final, el árbol y los resultados están en la PR.

## Qué cambia

| Parte | Archivo | Cambio |
|---|---|---|
| A · Home | `js/home-ficha-ejemplo.js` (nuevo), `js/guide-ui.js` (1 línea), `index.html` (1 script) | En **¿En qué trabajas?** se elige el **tipo de proyecto** (Piso, Chalet, Oficina, Comercio en planta baja), independiente de la profesión. Con **Reformas → Piso** aparece la ficha de la vivienda de ejemplo con tres acciones: **Ver el vídeo** (reproductor con capítulos), **Explorar la vivienda** (`?demo=recorrido`) y **Ver la entrega** (página del cliente con el mismo vídeo). Cada acción dice qué se va a ver y la ficha identifica proyecto y revisión. Sin ejemplo verificado para otro tipo, lo dice y enseña el del piso. Mantiene «Probar el ejemplo», «Abrir mi plano» y la indicación de «Crear copia». |
| B · Presentación | `js/tour-video-ui.js` | **Cinematográfico se propone** cuando el navegador confirma WebCodecs H.264. La elección explícita se conserva y **Por paradas** queda como alternativa. Bajo la vista previa del archivo ya grabado aparecen **capítulos navegables** (`{stop,label,atMs}` normalizados contra la duración real): nombre, tiempo y estado activo. Pulsar salta, también hacia atrás; funcionan con teclado (Tab, Enter, ← →) y con toque (44 px). |
| B · Rótulos | `js/presentation-film.js` | **Rótulos en la imagen** del MP4 cinematográfico (no son capítulos): nombre breve de la estancia del guion, abajo a la izquierda, por encima de los controles (≥ 14 % del alto) y dentro del margen del 5 %. Fundido de 0,3 s, sin fundido con movimiento reducido. La apertura («Del plano a la vivienda») es el primer capítulo, en 0:00. |
| C · Destino | `js/tour-video-ui.js`, `js/share-link-ui.js`, `js/client-share-ui.js`, `js/presentation-film.js` | El vídeo queda ligado a su **entrada y revisión**: al cambiar de proyecto se borra (como antes) y, con otra revisión, deja de ofrecerse como salida actual y lo dice. **Enlace con vídeo (B4)**: la página reproduce el mismo vídeo con sus capítulos (y funciona sin marcas). El MP4 cinematográfico **ajusta su tasa** a la duración del guion para caber en el límite de 4 MB (objetivo ≤ 3,8 MB, entre 1,2 y 6 Mbit/s). **B1** (archivo offline), **Evolución y N.12** no cambian. |

## Salidas reales del ejemplo (`assets/welcome/en-accion/`)

Se generan con `scripts/qa/c1-ficha-ejemplo.cjs`, por el flujo del producto: Probar el ejemplo → Entregar → Preparar presentación (Dormitorio principal y Salón) → Grabar vídeo → Cinematográfico.

- **Vídeo** `pelicula-ejemplo.mp4`:
  - MP4 H.264, 1280 × 720, 30 fps, 827 fotogramas, 27,567 s (FFprobe), 3,37 MB, ≈ 0,98 Mbit/s.
  - Cabe en el límite B4.
  - Proyecto «Proyecto de ejemplo» (`prj_reference-home`), revisión **e33407d8**.
- **Capítulos** (ES / EN):

  | Tiempo | ES | EN |
  |---|---|---|
  | 0:00 | Del plano a la vivienda | From plan to home |
  | 0:06 | Vista general | Overview |
  | 0:11 | Dormitorio principal | Master Bedroom |
  | 0:22 | Salón | Living Room |
  | 0:25 | Vista general | Overview |

- **Rótulos en la imagen:** Del plano a la vivienda · Vista general · Entrar en Dormitorio principal · Dormitorio principal · Salón.
- **Entrega** `entrega-ejemplo.html`: la página del cliente B4 con ese mismo vídeo y sus capítulos (aquí del mismo origen, `media-src 'self'`). Lleva la misma revisión: `data-revision="e33407d8"`.
- **Manifiesto** `pelicula-ejemplo.json`: proyecto, revisión (versionCode y SHA-256), vídeo (SHA-256), capítulos, rótulos y entrega.

## Decisiones

- Los **capítulos** saltan en el reproductor de RUBIK y en la página publicada. Los **rótulos** orientan si el MP4 se ve fuera de RUBIK. No se embeben metadatos ni subtítulos en el MP4 (aceptación propia).
- Los rótulos del MP4 están en el idioma con el que se grabó (ES en el ejemplo). Los nombres de los capítulos se muestran en ES o EN.
- El nombre del proyecto de ejemplo («Proyecto de ejemplo») es el nombre guardado en alfabeto latino: pasa intacto por `nm()` también en EN, según la regla.
- Ficha para chalet, oficina o comercio: aún no hay un ejemplo verificado; la ficha lo dice y no inventa uno.

## Pruebas

- **Nueva:** `tests/c1-home-video-capitulos.browser.test.cjs`. Escritorio 1440 × 900 ES y móvil 390 × 844 EN táctil.
  - Home: profesión y tipo independientes.
  - Revisión en la ficha, el vídeo, la visita y la entrega.
  - Capítulos adelante y atrás, con ratón, toque y teclado.
  - Sin chino visible y cero peticiones externas.
  - Presentación: Cinematográfico propuesto, Por paradas que se conserva, cancelar y volver.
- **Nueva:** `tests/c1-video-cinematografico.browser.test.cjs` (C1-C). Graba el MP4 cinematográfico real con capítulos y rótulos, navega por los capítulos, comprueba que la descarga es el mismo archivo revisado, que B4 lo ofrece mientras es de esta entrada y revisión y cabe en 4 MB, y que un cambio de revisión lo retira de B4. Corre en su propio shard histórico `video-cine` (un proceso, `RENDER_TIME_SCALE`).
- **Nuevo ayudante:** `tests/helpers/tour-video-record.cjs`. Cada prueba elige el modo de su contrato y, si no hay archivo, el fallo dice el modo, la fase alcanzada y el error real del grabador.
- **Existentes:** `tour-video` (B3) y `share-link` (B4) graban «Por paradas» de forma explícita; `gov08-s3-expiry` (S3) y `share-withdraw` (S2) simulan el vídeo con el contrato vigente (`current` con entrada y revisión).

## Corrección tras la auditoría del 03/12/2026 (CI de `9e38d016`)

| Fallo de CI | Causa | Corrección |
|---|---|---|
| `contract`: C1-B/C agotó 900 s | El MP4 cinematográfico real (≈ 830 fotogramas con SwiftShader) corría dentro de `contract` | C1-B queda en `contract` sin grabar; la grabación real pasa a C1-C, shard `video-cine` |
| `project-first`: B4 sin `#tourVideoDownload` a 300 s; B3 1440 sin vista previa | Desde el corte 1 se propone Cinematográfico: B3 y B4 grababan el MP4 cinematográfico sin elegirlo | B3 y B4 eligen «Por paradas», su contrato, con traza de fase |
| `contract`: S3 no podía marcar «Incluir vídeo»; `project-first`: S2 30 s | Los simulacros daban `.result`; el enlace consume `.current` | Simulacros con `result` y `current` (entrada y revisión); S3 comprueba además que un vídeo de otra revisión queda deshabilitado con su aviso |
| `contract` de `8f1bf1a2`: §8.3 P10 (`story-assist`) sin vista previa a 300 s | La misma causa que B3/B4: grababa sin elegir modo | Elige «Por paradas» (vídeo vigente de la variante) con el mismo ayudante y traza |

## Resultados (Chromium 1243 headless con SwiftShader, Linux, 4 vCPU, sin `RENDER_TIME_SCALE`)

| Prueba | Resultado |
|---|---|
| `c1-home-video-capitulos` · C1-A escritorio 1440 ES / móvil 390 EN táctil · C1-B | **3/3** (44,6 s) |
| `c1-video-cinematografico` · C1-C (grabación real) | **1/1** (634 s; archivo en 604 s): MP4 1280×720 · 30 fps · 27,567 s · 827 fotogramas · 3,37 MB · 5 capítulos · 5 rótulos · descarga = vista previa · B4 vigente · retirada al cambiar la revisión |
| `tour-video` (B3, Simulator B, SCULPT) | 6/6 (Por paradas: archivo en 7,7–10,3 s) |
| `share-link` (B4) | 1/1 (Por paradas: archivo en 9,7 s) |
| `story-assist` (§8.3 P10) | 1/1 (Por paradas: archivo en 9,9 s; 37,7 s) |
| `share-withdraw` (S2) | 2/2 |
| `gov08-s3-expiry` (S3) | 4/4 |
| `client-share` (B1), `professional-entry` + `welcome-capabilities` | 2/2 y 18/18 en `9e38d016` (sin cambios en este delta) |

**Corrección tras la primera CI (`4bfb1eb4`):** la ficha añadía párrafos dentro de `#welcomeAudiencePurpose` y las pruebas de Home existentes leen `#welcomeAudiencePurpose p` como un único párrafo (jobs `home` y `real-3d`). La ficha usa ahora bloques `div` con las mismas clases e IDs.

Capturas en `capturas/` (C1-C: `c1-cine-capitulos.png`, `c1-cine-b4-vigente.png`, `c1-cine-b4-otra-revision.png`). **Recorrido grabado** (pantalla, 1280 × 800, 40,8 s): [`recorrido-c1.mp4`](recorrido-c1.mp4). Se genera con `scripts/qa/c1-recorrido-grabado.cjs`.

## Cómo reproducir

```bash
CHROME=/opt/pw-browsers/chromium node --test tests/c1-home-video-capitulos.browser.test.cjs
CHROME=/opt/pw-browsers/chromium node --test tests/c1-video-cinematografico.browser.test.cjs   # MP4 real: unos 10 min sin GPU
CHROME=/opt/pw-browsers/chromium node scripts/qa/c1-ficha-ejemplo.cjs      # regenera vídeo, manifiesto y entrega del ejemplo
CHROME=/opt/pw-browsers/chromium node scripts/qa/c1-recorrido-grabado.cjs  # recorrido grabado
ffprobe -v error -show_entries stream=width,height,r_frame_rate,nb_frames -show_entries format=duration,size assets/welcome/en-accion/pelicula-ejemplo.mp4
```

Desde la interfaz: Inicio → ¿En qué trabajas? → Reformas → Piso → Ver el vídeo / Explorar la vivienda / Ver la entrega. Con tu proyecto: Entregar → Preparar presentación → Grabar vídeo (Cinematográfico) → capítulos bajo la vista previa → Publicar enlace para el cliente con el vídeo.

## Límites

- Firefox, WebKit y un móvil físico: no ejecutados (en este entorno solo hay Chromium).
- Cinematográfico necesita WebCodecs H.264; sin él se propone Por paradas, que no lleva marcas ni capítulos.
- Los rótulos del MP4 quedan en el idioma de la grabación.
- No hay ficha verificada para chalet, oficina ni comercio en planta baja.
- La CI normal del SHA queda para la integración.

## Continuidad de #340 · presupuesto del MP4 para el enlace

Rama de Codex `codex/c1-video-limite-b4`. Parte de `f53b69eba36ecd4c020988fd5acb5785094eefd8` integrado con `master@e1e7a4383306436e0319db6d001f97237fd49f72`. El árbol de la composición previa al arreglo es `d9417b30820bc4cd4e5437903f110b0311b8ca4c`. Esta rama conserva la historia de #340. [G7 anterior](https://github.com/Juanmaes83/floorplan-3d/blob/63636785b1da202fe2cfc17be5f336267f2ca485/docs/auditorias/AUDITORIA-C1-C2-VIDEO-RENDER-2026-12-03.md#actualización-del-g7--340-sobre-f53b69eb)

**Flujo.** Entregar → Preparar presentación → Grabar vídeo → Cinematográfico. El grabador usa el límite del enlace de cliente (4.194.304 bytes) y calcula la tasa a partir de la duración del archivo y un margen para el codificador y el contenedor. Mide el MP4 generado y, si excede el límite, hace un intento adicional con una tasa calculada a partir del tamaño real. Conserva formato, resolución, fotogramas por segundo, capítulos y rótulos. Si ambos archivos exceden el límite, el más ligero sigue disponible para descarga. El diálogo explica cómo preparar un recorrido más corto y el enlace mantiene desactivada la opción de incluir ese vídeo.

**Windows · Node 24.14.1 · Playwright 1.62.1 · `RENDER_TIME_SCALE=3`.** Las pruebas de enlace usan almacenamiento simulado.

| Caso | Motor | Resultado |
| --- | --- | --- |
| C1-C original, Dormitorio principal y Salón | Chromium 1234 | 27,567 s, 827 fotogramas, 3.709.532 bytes. Archivo revisado igual a descarga, B4 habilitado y vídeo retirado al cambiar la revisión. |
| C1-C con todas las estancias de ejemplo | Chromium 1243 | 106,8 s, 3.204 fotogramas, 3.515.439 bytes. 16 capítulos y 16 rótulos. Pasan la descarga exacta y la vigencia en B4. |
| Primer MP4 por encima del límite | Chromium 1243 | 4.194.305 → 2.992.351 bytes. Se muestra el estado de ajuste, hay un solo reintento y el segundo archivo es el revisado y descargado. |
| Ambos MP4 por encima del límite | Chromium 1243 | 4.194.305 bytes en ambos intentos. Sigue disponible la descarga y B4 queda deshabilitado. |

Los dos controles de tamaño añaden un bloque MP4 válido de relleno `free` al resultado del muxer, solo en una copia local de la prueba. El primero rellena únicamente el primer montaje. El segundo rellena ambos. El binario y las sumas del archivo descargado se comprueban con la misma lógica de C1-C. La variante larga marca todas las filas de estancias del ejemplo en lugar de las dos del caso original.

```bash
node --test --test-concurrency=1 tests/c1-home-video-capitulos.browser.test.cjs tests/c1-video-cinematografico.browser.test.cjs tests/client-share.browser.test.cjs tests/share-link.browser.test.cjs tests/share-withdraw.browser.test.cjs tests/gov08-s3-expiry.browser.test.cjs tests/tour-video.browser.test.cjs
node --test --test-concurrency=1 tests/ux08-coexistence.browser.test.cjs tests/g02-dxf.test.cjs tests/g02-dxf.browser.test.cjs tests/story-assist.browser.test.cjs
node scripts/qa/check-browser-test-coverage.cjs
```

La primera batería pasa **19/19**. Las pruebas adicionales pasan UX08 2/2, DXF 9/9 y P10 1/1. En Windows, P10 requiere `python3` en la ruta. El primer intento se detuvo con `ENOENT` y la repetición pasó con un alias de Python 3.11.9. La guarda registra **0 archivos sin cobertura**.

**Pendiente.** Actualizar #340 por avance directo desde su SHA actual, si sigue siendo `f53b69eb`. Renovar la CI Linux del nuevo HEAD y decidir la fusión sobre ese SHA. Render por estancia conserva su propia candidata y se compone después como delta independiente.
