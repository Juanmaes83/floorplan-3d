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
  - Presentación: Cinematográfico propuesto, Por paradas que se conserva, cancelar y volver, grabación real con capítulos y rótulos, y cambio de revisión.
- **Existentes:** `tour-video` 6/6 con Cinematográfico por defecto, `client-share` (B1) 2/2, `share-link` (B4) 1/1 tras el ajuste de tasa.

## Resultados (este SHA, Chromium 1243 headless con SwiftShader, Linux, 4 vCPU)

| Prueba | Resultado |
|---|---|
| `c1-home-video-capitulos` · C1-A escritorio 1440 ES | **ok** |
| `c1-home-video-capitulos` · C1-A móvil 390 EN táctil | **ok** |
| `c1-home-video-capitulos` · C1-B/C Presentación (grabación real) | **ok**: MP4 1280×720 · 30 fps · 27,567 s · 827 fotogramas · 3,36 MB · 5 capítulos · rótulos |
| `tour-video` (B3, Simulator B, SCULPT) | 6/6 |
| `client-share` (B1) | 2/2 |
| `share-link` (B4) | 1/1 |
| `professional-entry` + `welcome-capabilities` (Home existentes) | 18/18 tras la corrección de CI |

**Corrección tras la primera CI (`4bfb1eb4`):** la ficha añadía párrafos dentro de `#welcomeAudiencePurpose` y las pruebas de Home existentes leen `#welcomeAudiencePurpose p` como un único párrafo (jobs `home` y `real-3d`). La ficha usa ahora bloques `div` con las mismas clases e IDs. La prueba nueva se añade a `tests/regression-partitions.json` (`blocking`), como exige `scripts/qa/check-browser-test-coverage.cjs` (jobs `guard` y `contract`).

Capturas en `capturas/`. **Recorrido grabado** (pantalla, 1280 × 800, 40,8 s): [`recorrido-c1.mp4`](recorrido-c1.mp4). Se genera con `scripts/qa/c1-recorrido-grabado.cjs`.

## Cómo reproducir

```bash
CHROME=/opt/pw-browsers/chromium node --test tests/c1-home-video-capitulos.browser.test.cjs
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
