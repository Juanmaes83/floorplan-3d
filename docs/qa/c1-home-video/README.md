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

Las capturas están en `capturas/`.
