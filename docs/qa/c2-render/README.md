# Corte 2 · Render por estancia · evidencia

Encargo: `ENCARGO-CLAUDE-CODE-2-ENTREGABLES-POR-ESTANCIA.md` (`89b521cb`). Auditoría: `AUDITORIA-C1-C2-VIDEO-RENDER-2026-12-03.md` (`be6e8820`).
Rama: `claude/c2-render-estilos`, sobre #340 (`8f1bf1a2`). Sin llamadas reales a la IA ni a proveedores: la IA de las pruebas y de esta evidencia es **simulada** y devuelve la imagen que recibe.

## Recorrido

Este es el recorrido que se pide aceptar:

1. Desde el capítulo **Dormitorio principal** del reproductor, «Preparar entrega de esta estancia» abre la galería con su tarjeta visible y elegida.
2. Se ajusta el encuadre.
3. Se preparan el PNG, la escena para Blender y la imagen con IA desde la misma vista, planta y revisión.
4. El mismo flujo se abre desde el Visor 3D (antes de grabar) y desde Entregar.
5. Al cerrar desde el reproductor, se vuelve al mismo segundo y al mismo botón.

**Recorrido grabado:** [`recorrido-c2.mp4`](recorrido-c2.mp4) (1280 × 800, 54,1 s, 1,27 MB). Va de Presentación a MP4 cinematográfico real, capítulo Dormitorio principal, Render con su tarjeta, Salón y vuelta al mismo segundo. La espera de la grabación del MP4 se recorta. Se genera con `scripts/qa/c2-evidencia.cjs video`.

## Archivos reales de la misma vista y revisión (`archivos/`, `evidencia.json`)

Todos son de Dormitorio principal, parada `room:rom_master`, revisión `e33407d8`, con encuadre ajustado.

| Archivo | Qué es |
|---|---|
| `rubik-sota-proyecto-de-ejemplo-dormitorio-principal-re33407d8-entrega-1600x1000.png` | PNG de entrega (compositor existente, banda en ES) |
| `rubik-sota-proyecto-de-ejemplo-dormitorio-principal-re33407d8-limpia-1600x900.png` | Vista limpia nativa |
| `rubik-escena-blender-proyecto-de-ejemplo-dormitorio-principal-re33407d8.zip` | Escena para Blender: GLB, manifiesto con `selection` y `RUBIK_camera`, y `referencia-rubik.png` |
| `referencia-rubik-del-zip.png` | La referencia extraída del ZIP |
| `rubik-sota-example-project-living-room-re33407d8-entrega-1600x1000.png` | PNG de entrega en **inglés**, generado en el móvil: «1 room · Approx. usable area 21.5 m² · Indicative image created with Rubik Sota» |

**Una cámara para todas las salidas.** La pose confirmada, la del PNG y la de `RUBIK_camera` coinciden:
- confirmada frente a PNG: diferencia máxima de 8,9 × 10⁻¹⁶ m;
- PNG frente a manifiesto: 2,4 × 10⁻⁷ m (redondeo del manifiesto a µm).

Las revisiones de tarjeta, PNG, ZIP y manifiesto son `e33407d8`. La deriva que vio la auditoría venía de la inercia de OrbitControls y del reencuadre del PNG. Se corrigió en `presentationRestorePose` y en `deliveryShot({frame:false})`.

**IA simulada:**
- Abrir el diálogo hace **0 peticiones**.
- Con la captura 1 se genera su resultado (`c2-ev-3`).
- Después se reencuadra y se vuelve a capturar con la misma luz y estilo:
  - la comparación de la captura nueva queda **vacía** (`c2-ev-4`), sin el resultado anterior;
  - al generar, muestra **su** antes/después (`c2-ev-5`).
- Las claves terminan en `cap1-…` y `cap2-…`.

## Pruebas (Chromium 1243 headless con SwiftShader, Linux, sin `RENDER_TIME_SCALE`)

`tests/c2-render-estancia.browser.test.cjs` está registrada en el shard histórico `render-estancia`.

| Caso | Qué demuestra | Resultado |
|---|---|---|
| C2-A · Visor 3D, 1440 ES | Abre con tarjetas con miniatura real. Al elegir Dormitorio y ajustar el encuadre, la pose se mide en el clic de confirmación. Produce el PNG y el ZIP con la misma cámara y revisión, con el alcance de la luz y sin que el Asistente tape controles. Con IA simulada: reencuadre y nueva captura, cada una con su antes/después y el anterior retirado. Ante un cambio de revisión no etiqueta nada. Escape restaura | ok (85 s) |
| C2-B · Entregar, móvil 390 EN táctil | Salón, PNG, alcance en EN. Sin solapes del Asistente. Al volver a Entregar se restaura la suspensión del visor y el foco | ok (20 s) |
| C2-C · Presentación y capítulo, 1440 ES | MP4 cinematográfico real. Desde el capítulo Dormitorio, la etiqueta «… de esta estancia» y su tarjeta elegida y visible. Después Salón y vuelta al mismo segundo y botón | ok (627 s) |
| C2-D · Dos plantas con la misma estancia | Tarjetas por planta e ID. Captura de la otra planta y vuelta a la planta de origen | ok (15 s) |
| C2-E · Sin 3D | Lo explica y no cambia el proyecto | ok (3 s) |
| C2-F · Vigencia de la IA | 0 peticiones al abrir. Cambio de revisión con el diálogo abierto: no se envía nada. Cambio de revisión mientras llega la respuesta: no se guarda ni se compara. Cambio de proyecto (copia): no se envía nada y se respeta la navegación nueva | ok (54 s) |

**Regresiones en esta rama:**
- `ai-render` 1/1, `scene-export` 8/8.
- `client-share` (B1) 2/2, `share-link` (B4) 1/1, `tour-video` (B3) 6/6.
- `professional-entry` 10/10, `welcome-capabilities` 8/8, `no-chinese-display` 7/7.
- `share-withdraw` (S2) 2/2, `gov08-s3-expiry` (S3) 4/4, `c1-home-video-capitulos` 3/3.
- Pruebas puras:
  - `delivery-image`: 6/6, con un caso nuevo para la banda en EN;
  - `ai-render-api`: 14/14;
  - `scene-delivery`: 5/5;
  - `scene-delivery-kit`: 6/6;
  - `blender-review-core`: 7/7;
  - `render-styles`: 3/3.
- Guarda de cobertura: 0 sin cubrir.

## Cómo reproducir

```bash
CHROME=/opt/pw-browsers/chromium node --test tests/c2-render-estancia.browser.test.cjs
CHROME=/opt/pw-browsers/chromium node scripts/qa/c2-evidencia.cjs            # archivos, EN y recorrido grabado
CHROME=/opt/pw-browsers/chromium node scripts/qa/c2-evidencia.cjs archivos en # sin el vídeo (unos 3 min)
```

## Límites

- Firefox, WebKit y un móvil físico no se han ejecutado; aquí solo hay Chromium.
- La IA solo es simulada. El proveedor real no se ha llamado.
- Para una estancia, `RUBIK_camera` la encuadra y el ZIP contiene la planta completa, como dice la galería.
- El entorno (Estudio, Jardín, Ciudad) solo se aplica a la captura y a la imagen de referencia. La luz elegida viaja al kit de Blender.
- Quedan para cortes posteriores, con su propio alcance: clip independiente, Dibujo vivo, películas Blender, Blueprint, Despiece y Evolución.
