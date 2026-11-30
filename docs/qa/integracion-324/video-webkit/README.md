# C-01 #324 · vídeo del recorrido (P10) reproducible fuera de Chromium

**Bloqueo (G7 de Codex sobre `22368c30`):** el MP4 de P10 (H.264 `avc3`) se decodificaba con FFmpeg y se reproducía en Chromium, pero en WebKit (Playwright 2359, Windows) dos páginas terminaron con `duration=0/currentTime=0`. Un control recodificado a `avc1` sí llegó al final en ese mismo WebKit.

## 1. Diagnóstico del archivo original (`antes/`)

Analizado con [`herramientas/cajas-mp4.py`](herramientas/cajas-mp4.py), FFprobe y FFmpeg ([`estructura-y-decodificacion.txt`](estructura-y-decodificacion.txt)). El MP4 lo escribía `MediaRecorder` (`recorder.start(250)`):

| Propiedad | Original (`22368c30`) |
|---|---|
| Contenedor | **MP4 fragmentado**: `moov` con `stts/stsz/stco` vacías + `mvex/trex`, después `moof/mdat` ×2 y `mfra` |
| Entrada de muestra | **`avc3`** (con `avcC`: Constrained Baseline, nivel 3.2) |
| Duración | `mvhd` 10 790 ms, pero **`mdhd` dice `duration=10790` con `timescale=30000` (0,36 s)**: Chromium escribe la duración de la pista en ms con otra escala |
| Cadencia | variable (≈ 1 fps con SwiftShader): 10 paquetes en 10,8 s |
| Píxel | `yuv420p` |

Las tres propiedades marcadas difieren de un MP4 «normal». El control de Codex se recodificó con FFmpeg y cambió a la vez el códec, el contenedor y la duración de la pista, así que **no aísla la causa**. Este entorno no tiene WebKit (y no se instalan navegadores de Playwright), de modo que la propiedad concreta que rechaza WebKit Windows **queda sin aislar aquí**. La batería de §3 la aísla en una sola pasada.

## 2. Corrección (opción 1 del encargo: grabación directa con parámetros compatibles y estables)

Archivo modificado: `js/tour-recorder.js`. Sin dependencias nuevas, servicios ni red.

- Donde hay **WebCodecs H.264** y el **multiplexor del producto** `FloorPlanConstructionMp4` (`js/construction-mp4-muxer.js`, sin modificar; el mismo que usan Evolución, la película de la presentación y Blueprint), el lienzo de composición se **muestrea a cadencia fija sobre el reloj real** (30 fps). Mientras el 3D pinta despacio se repite la última imagen, así que la duración y las marcas de parada siguen siendo las reales. El resultado es un **MP4 progresivo e indexado**:
  - `avc1` con su `avcC`;
  - `mvhd` y `mdhd` coherentes;
  - `stts`, `stss` (un fotograma clave por segundo), `stsz` y `stco`;
  - `yuv420p` BT.709 en rango limitado.
- El archivo se comprueba con `FloorPlanConstructionMp4.inspect` antes de devolverlo: si no es válido, le faltan fotogramas o no coincide la resolución, **no se entrega nada**.
- **MediaRecorder** se mantiene sin cambios como alternativa cuando el navegador no tiene WebCodecs H.264.
- Detalles comprobados en este entorno, todos con pruebas:
  1. Las capturas se crean desde los píxeles del lienzo (`getImageData` → `VideoFrame` RGBA), no desde el lienzo. Con `--use-angle=swiftshader`, un `VideoFrame` creado desde el lienzo pasaba por el proceso GPU saturado: el codificador daba unas 15 salidas por minuto y la memoria crecía hasta agotarse.
  2. Las muestras repetidas son vistas de la misma captura: una copia de píxeles por muestra nueva, como mucho 30 por segundo.
  3. El pintado se detiene antes del vaciado final del codificador, para que no quede ningún fotograma encolado después.
  4. Un error del codificador detiene la grabación en la siguiente parada: no se graba hasta el final para luego descartarlo.
  5. Color: un color conocido codificado por esta vía sale con un error de ±2/255.

## 3. Batería para aislar la causa en WebKit (`variantes/`)

Mismo flujo H.264 del original, **remultiplexado sin recodificar** (`ffmpeg -c copy`):

| Archivo | Códec | Contenedor |
|---|---|---|
| `A-avc3-fragmentado-original.mp4` | avc3 | fragmentado (es el original) |
| `B-avc3-progresivo-remux.mp4` | avc3 | progresivo |
| `C-avc1-progresivo-remux.mp4` | avc1 | progresivo |
| `D-avc1-fragmentado-remux.mp4` | avc1 | fragmentado |
| `despues/E*-producto-avc1-indexado-*.mp4` | avc1 | progresivo e indexado (salida nueva del producto) |

Si en WebKit Windows A y B fallan y C y D se reproducen, la causa es la etiqueta `avc3`. Si A y D fallan y B y C se reproducen, la causa es la fragmentación. Si solo falla A, es la combinación.

**Orden para repetirlo** (desde esta carpeta, con el paquete `playwright` y su WebKit instalados):

```
node herramientas/reproducir.cjs webkit antes/*.mp4 variantes/*.mp4 despues/*.mp4
```

Cada archivo se reproduce de verdad en un `<video>` hasta `ended`, con un tope de duración + 30 s. Se registra una línea JSON por archivo: resultado, duración, tiempo alcanzado, error y dimensiones.

## 4. Resultados por navegador

| Motor | Original A | B · C · D | Salida nueva E1 · E2 · E3 |
|---|---|---|---|
| **Chromium 1243** (este entorno) | ended 10,79 s | ended 11,42 s cada una | **ended** 12,40 s · 12,90 s · 13,97 s ([registro](reproduccion-chromium.jsonl)) |
| **WebKit Windows** (donde falló) | FAIL (Codex, G7) | **NOT_RUN** | **NOT_RUN**: pendiente de la revisión G7 dirigida de Codex |
| **WebKit Linux / Firefox** | NOT_RUN | NOT_RUN | NOT_RUN (no instalados aquí) |
| **Safari macOS / iOS nativo** | NOT_RUN | NOT_RUN | **NOT_RUN**. WebKit Windows no equivale a Safari nativo |

**FFprobe y FFmpeg** de la salida nueva: E1 372, E2 387 y E3 419 fotogramas decodificados de 1280×720, con 0 avisos de decodificación. La duración del contenedor es igual al número de muestras dividido entre 30.

## 5. Contratos comprobados en la salida nueva (Chromium, código final)

| Contrato | Evidencia |
|---|---|
| Mismo archivo en vista previa, descarga y ZIP | P10 §8.3 exige bytes iguales entre la vista previa y el ZIP. Dos grabaciones independientes PASS. SHA-256 del vídeo = manifiesto (`31eb893c…`, `ee0a682e…`) |
| Resolución y duración íntegras | 1280×720; duración = muestras / 30; la cadencia sigue al reloj real |
| Todas las paradas en el vídeo y en orden | `tour-recorder` V1: la secuencia de fotogramas pasa por las 3 paradas en orden (E3, 13,97 s) |
| El vídeo no se congela | `tour-recorder-ci`: primer y último fotograma distintos (detectó y obligó a corregir una versión intermedia que repetía la primera imagen) |
| Cancelación sin archivo y grabador libre | `tour-recorder` «cancel leaves no video» PASS |
| Fallos sin bloqueo | [`fallos-grabador.json`](fallos-grabador.json): MediaRecorder no se construye o no arranca, el codificador no se construye o falla al codificar. Los cuatro rechazan con `busy=false` y la presentación sigue activa |
| Cámara, proyecto y contexto restaurados | `tour-recorder`, `tour-video`, `story-assist` y `auditoria-324` PASS |
| Sin recursos residuales | `VideoFrame` base y codificador se cierran en `finally`; las pistas de MediaRecorder se detienen como antes |

**Fallo heredado, no introducido:** `tour-recorder` V1, línea 83 (queda en pantalla un texto «grabar/record»). Falla igual con el código intacto de `22368c30` (misma aserción `1 !== 0`).
