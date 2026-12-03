# Corte 2 · Render y estilos · relevo (estado parcial)

Encargo: `docs/auditorias/ENCARGO-CLAUDE-CODE-2-ENTREGABLES-POR-ESTANCIA.md` @ `5bda9361`, con las referencias 1 (diseño de Render) y 2 (recorrido RUBIK).
Rama: `claude/c2-render-estilos`, apilada sobre `claude/c1-home-video-capitulos` (`9e38d016`, PR #340 = corte 1). Base de master: `d4228d98`.
Sin PR. Sin llamadas reales a la IA ni a proveedores. **Estado: candidata a medias.** Las pruebas y la revisión quedan para el relevo.

## Qué hay

| Archivo | Cambio |
|---|---|
| `js/render-flow-ui.js` (nuevo) | Una galería de Render con tres pasos. **1** Tarjetas con miniatura real, nombre, alcance (Proyecto, Planta, Estancia o Vista libre), planta y estado (Falta capturar, Cambió la revisión, Encuadre ajustado), con «Ajustar» y «Capturar» en cada tarjeta. **2** Salida: Captura (entorno, luz y píxeles), Escena para Blender (alcance explícito) o Imagen con IA (sólo aquí los seis estilos). **3** Previa, PNG con el compositor de entrega, vista limpia e instrucciones, ZIP de la vista, e IA con antes y después. La identidad es entrada + proyecto/planta + revisión de esa planta + parada; se comprueba tras cada paso asíncrono. Al cerrar se restauran la planta, la pose, el ambiente, el modo y el foco. Accesos: `#renderFlowOpen3d` (Visor 3D), tarjeta de Entregar y `#presentationPrepareDelivery` en `#presentationTools`. |
| `css/render-flow.css` (nuevo) | Tokens PERLA; 980 y 600 px. |
| `js/tour-video-ui.js` | En el estado `done`, `#tourVideoPrepare` («Preparar entrega de esta estancia/vista») toma el capítulo activo y lo congela. Si su parada es verificable (plan de la Presentación y vídeo vigente), abre Render con esa tarjeta elegida; si no, abre Render sin elegir y lo dice. Al volver, el reproductor queda en el mismo punto y con el foco en la acción. |
| `js/ai-render-ui.js` | `availability`: lo que respondió el servicio en esta sesión, sin sondear. `open(view,{style})` preselecciona el estilo. |
| `js/scene-export-ui.js`, `js/scene-delivery-core.js` | `prepare({selection})` escribe `manifest.selection` (parada, estancia, planta, alcance y revisión de la vista; RUBIK_camera y `referencia-rubik.png` corresponden a esa vista). Sin `selection`, el manifiesto no cambia. |
| `js/professional-workspace-ui.js`, `index.html` | Tarjeta «Render» en Entregar y la etiqueta `<script>`. |
| `tests/c2-render-estancia.browser.test.cjs` (nuevo) | C2-A…E escritos; **sin ejecutar completos** y **sin añadir** a `tests/regression-partitions.json`. |

## Comprobado a mano (sondas Playwright, Chromium 1243 con SwiftShader, sin ejecutar la prueba)
- **Visor 3D, 1440 ES, proyecto de ejemplo:**
  - seis tarjetas con miniatura real;
  - Dormitorio principal con PNG de entrega de 1600 × 1000 y vista limpia de 1600 × 900;
  - ZIP con la cámara del manifiesto igual a la pose elegida (con una diferencia menor de 1e-5);
  - en la vista IA, ninguna petición al abrir; el estilo no mueve la cámara; un solo diálogo activo;
  - al cerrar se restauran el modo, el ambiente y el foco.
- **Presentación con Dormitorio principal y Salón:**
  - «Preparar entrega de esta vista» abre Render con las paradas de la Presentación;
  - Escape vuelve a la misma pose, la luz neutra y el foco en la acción.
- `node --test tests/scene-delivery*.test.cjs tests/blender-review-core.test.cjs`: sin fallos.

## Pendiente para el relevo
1. **Ejecutar y ajustar** `tests/c2-render-estancia.browser.test.cjs`:
   - C2-A: Visor 3D, encuadre, PNG, ZIP, IA simulada y cambio de revisión;
   - C2-B: móvil 390 EN táctil;
   - C2-C: Presentación y capítulo con grabación real, Dormitorio → Salón → mismo punto del vídeo;
   - C2-D: edificio de dos plantas con la misma estancia y vuelta a la planta de origen;
   - C2-E: sin 3D.

   Después, añadirla a `regression-partitions.json` (la guarda `check-browser-test-coverage` lo exige).
2. **Sin verificar todavía:**
   - el camino del capítulo con vídeo real (la sonda quedó cortada por el reinicio del trabajador);
   - el edificio de dos plantas;
   - el caso sin WebGL;
   - el cambio de proyecto durante la preparación.
3. **Regresiones:** `ai-render`, `scene-export`/`scene-delivery*`, `tour-video`, `client-share` (B1), `share-link` (B4), `no-chinese-display`, `professional-entry`.
4. **Revisión de código:**
   - en el modo Presentación, el cambio de luz «La del visor» no se ofrece (sólo Neutra o Cálida);
   - el botón flotante «Asistente» queda por encima del diálogo (ajeno a este corte);
   - `FloorPlanDeliveryImage.content` sólo da los hechos en ES.
5. **Evidencia §4.3:** capturas, vídeo corto, PNG y ZIP de la misma selección, README de resultados, PR en borrador (base `claude/c1-home-video-capitulos`) y entrega a Codex.
6. **Después**, según el encargo: clip independiente, Dibujo vivo, películas Blender, Blueprint, Despiece y Evolución, cada uno con su alcance demostrado (estancia, planta o proyecto).
