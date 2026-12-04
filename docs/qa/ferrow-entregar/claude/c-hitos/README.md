# Ferrow C · Hitos del plan sincronizados con el vídeo de Evolución

Recorrido: **Entregar → Evolución → Entrega**.

Datos sintéticos: los proyectos FIXTURE A (vivienda de una planta) y FIXTURE B (vivienda en L de dos plantas), con su plan y su presupuesto de laboratorio. No hay datos catastrales ni de obra real.

## Qué hace

- **Hitos junto al vídeo.** El documento del cliente (vista previa, HTML descargado y página publicada) muestra «Hitos del plan» en la misma tarjeta que el vídeo.
  - Cada hito tiene nombre, fecha y estado activo («· en el vídeo»).
  - Hay como máximo 3 inicios (el primero, uno intermedio y el último) y el cierre «Fin previsto de los trabajos».
  - El enlace «Ver fases del plan completo» lleva a la tabla de fases.
- **Fases simultáneas.** Las fases que empiezan el mismo día forman un solo hito, «N fases a la vez», que las nombra todas.
- **Planes cortos.**
  - Un plan de un solo día muestra únicamente el inicio y el fin previsto.
  - Las fechas coincidentes no se repiten.
  - Solo aparecen los hitos que existen.
- **Salto al primer fotograma verificable.**
  - La marca (`atMs`) es el primer fotograma del MP4 en el que el storyboard ya muestra esa fecha, o el cierre si se trata del fin, y en el que el fotograma anterior todavía no la muestra.
  - Se calcula con el mismo `storyboard` y los mismos fps que el vídeo indexado: 25 fps sin conexión y 30 fps en la prueba del núcleo.
  - Un hito sin un fotograma así no tiene enlace.
- **Estado activo.** Se actualiza al reproducir (`timeupdate`), al avanzar y retroceder en la barra (`seeking`/`seeked`) y al pulsar un hito con el ratón, por toque o con el teclado (Tab, Espacio, Enter).
  - Durante un intervalo sin trabajos (un fin de semana) sigue activo el hito anterior.
- **Sin vídeo sincronizable.** El HTML no incluye ningún script y la cronología se puede leer igual, con una nota que explica cómo consultar el plan en cada caso:
  - el vídeo es WebM de MediaRecorder o no tiene un reloj verificable;
  - el vídeo se entrega como archivo aparte;
  - no hay vídeo.
- **CSP.** El único script es fijo (`MILESTONE_SCRIPT`), y la CSP lo autoriza por su hash solo cuando hay hitos interactivos.
  - Si no los hay, el script no se incluye y `script-src` sigue cerrado.
  - La página publicada (`api/view`) se probó con su CSP real.
- **Coherencia.** El proyecto, la revisión, las fechas del plan y el reloj del MP4 (`video.clock = sb`, `fps`, duración declarada igual a la de la tabla de muestras) salen del mismo manifiesto congelado. La prueba los contrasta con la huella y el sha256 del vídeo.
- **Idioma.** `phaseName` quita el prefijo FIXTURE y nunca muestra chino: un título en escritura Han se presenta como «Fase del plan».

## Evidencia ([`pruebas.txt`](pruebas.txt), código de salida 0)

| Prueba | Resultado | Cubre |
|---|---|---|
| `tests/construction-delivery-core.test.cjs` | **16/16** | Pruebas 10–13: primer fotograma verificable a 25 y 30 fps; fases simultáneas y fin de semana sin trabajos; plan de un día, de dos fechas y con título Han; salida sin vídeo sincronizable (WebM, archivo aparte, tipo distinto, sin vídeo); sincronización parcial; coherencia de fechas, huella y sha |
| `tests/ft3d-8-delivery.browser.test.cjs` (Chromium, `QA_SHOTS`) | **6/6** | Vista previa; HTML descargado abierto **sin red** (`file://`) a 1440 (ratón y teclado) y a 390 (toque, sin desplazamiento horizontal); página publicada simulada con la CSP de `api/view`; hitos estáticos en móvil sin vídeo; MediaRecorder real sin H.264 con hitos estáticos y sin script |

En cada superficie, `driveMilestones` comprueba:

- que cada marca es el fotograma del storyboard de su fecha y que 40 ms antes todavía no lo es;
- que un clic o un toque del último hito al primero fija `currentTime` y `aria-current`;
- Tab, Espacio y Enter;
- saltos de la barra entre marcas, hasta el final, hasta el fin de semana sin trabajos y hasta la apertura;
- que la reproducción alcanza el hito 2 por sí sola.

### Capturas

| Captura | Qué muestra |
|---|---|
| [hitos-descargado-1440.png](hitos-descargado-1440.png) · [detalle](hitos-descargado-1440-detalle.png) | HTML descargado a 1440, con el hito 2 activo en 0:08 (lun 11 oct 2027) |
| [hitos-descargado-390-tactil.png](hitos-descargado-390-tactil.png) · [detalle](hitos-descargado-390-detalle.png) | HTML descargado a 390 tras un toque, con el hito 3 activo |
| [hitos-publicado-simulado.png](hitos-publicado-simulado.png) | Página publicada (simulada) con la CSP de `api/view` |
| [hitos-sin-h264.png](hitos-sin-h264.png) | Vídeo de MediaRecorder sin reloj verificable: cronología estática y su nota |
| [hitos-sin-video-390.png](hitos-sin-video-390.png) | Entrega sin vídeo en el móvil |
| [04b-hitos-del-plan.png](04b-hitos-del-plan.png) | Vista previa en Entregar |
| `A-hito-N-fecha-ms.png` | El fotograma del MP4 en cada marca: [1 · 6 sep](A-hito-1-2027-09-06-3640ms.png), [2 · 11 oct](A-hito-2-2027-10-11-8560ms.png), [3 · 15 nov](A-hito-3-2027-11-15-13440ms.png), [4 · fin previsto, 26 nov](A-hito-4-2027-11-26-15120ms.png) |

[A-video-properties.json](A-video-properties.json) contiene las propiedades del MP4 medidas en la prueba: avc1, 1280×720, 25 fps, 40,12 s, sha256 y puntos de salto. El MP4 no se publica aquí, porque se regenera de forma determinista con la prueba.

## Límites

- Probado en Chromium (Playwright), en escritorio y en un móvil emulado.
- Quedan pendientes Safari/iOS, Firefox y Android físicos. En Safari conviene verificar especialmente `seeking` con `preload="metadata"`.
- El hito activo se marca por fecha del storyboard y no por fase. Dentro de un mismo hito, el detalle fase a fase está en el propio vídeo y en «Ver fases del plan completo».
