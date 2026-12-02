# Medición trazable desde un PDF externo

Candidata de producto de `Juanmaes83/floorplan-3d`, rama `codex/pdf-measurements-product`, sobre `6f1794dd59d454bc89887b2e14e34d4fc8f232ef` (C‑04). Recupera la calibración, las mediciones y la trazabilidad probadas en el [laboratorio SCULPT](https://github.com/Juanmaes83/floorplan-3d/tree/da84baeff8fd59ee29ece760171c33c99292f202/labs/sculpt/opentakeoff). Usa el PDF.js, la persistencia del proyecto y las autoridades de presupuesto y dossier de RUBIK.

## Recorrido del profesional

| Dónde | Qué se hace | Qué queda acreditado |
|---|---|---|
| **Analizar → Medidas y superficies → Medir sobre plano PDF** | Adjuntar el archivo o una nueva revisión. Elegir hoja, calibrar con dos cotas en direcciones distintas y trazar una superficie, longitud o recuento. En superficies se pueden restar huecos. | El archivo se reconoce por SHA‑256. El trazado registra revisión, hoja, rotación, cotas y geometría. Una diferencia superior al 2 % entre cotas impide medir. Hay zoom y ajuste a extremos cuando la hoja los ofrece. |
| **Confirmar cantidad en presupuesto → Presupuestar** | Vincular el trazado a una partida de la misma unidad o crear una sin precio. Usar **Ver medición de origen** desde la partida para regresar a la hoja que la justifica. | Para una partida existente se sustituye la cantidad y se conservan precio, BC3, merma e IVA. La revisión de precio anterior vuelve a pendiente al cambiar la medición. Adjuntar otro PDF conserva el vínculo hasta que el profesional confirma el trazado nuevo. |
| **Entregar → D4 Dossier económico** | Consultar las mediciones enlazadas en Profesional o Cliente. Abrir la hoja de origen o descargar el plano marcado. | El dossier lee la misma partida y el mismo importe que Presupuestar. El anexo contiene la hoja marcada, las cotas y el hash del original. El JSON y el CSV del informe conservan el identificador de medición, la revisión, la hoja y el hash. |

## Evidencia reproducida

Se usaron dos revisiones de un expediente sintético externo de tres hojas y un PDF escaneado girado 90°. Los archivos de entrada se descargan del [laboratorio congelado](https://github.com/Juanmaes83/floorplan-3d/tree/da84baeff8fd59ee29ece760171c33c99292f202/labs/sculpt/opentakeoff/fixtures).

- En R1, una superficie de 4 × 3 m menos un hueco de 1 m² dio **11 m²**. En R2, 5 × 3 m menos el mismo hueco dio **14 m²**. La misma partida pasó de 275 a **350 € sin IVA** a 25 €/m². Se conservó su precio y la revisión económica quedó pendiente.
- Al recargar se conservaron el proyecto, la entrada de biblioteca, la partida, el precio y el mismo vínculo a R2, hoja 1. D4 abrió esa hoja y descargó el PDF marcado. El PDF se abrió con Poppler y se revisaron las cotas, la deducción, el texto de procedencia y la huella.
- Una pestaña cargada antes de adjuntar R3 intentó escribir sobre el estado anterior. RUBIK pidió recargar y el vínculo válido siguió intacto. Se comprobó también que la ausencia del archivo original se informa y que adjuntar los mismos bytes recupera la hoja sin crear otra revisión.
- El recorrido completo pasó en Chromium 157 a 1440 × 900, con y sin sesión F0.2b, y a 390 × 844 con entradas táctiles de Playwright. También pasó en Firefox 155 y WebKit 26.6 de Playwright sobre Windows. Cada registro recoge el motor, la resolución, las huellas y los errores de página.
- Las pruebas dirigidas de lógica cubren la deducción, el recuento, las líneas repetidas, el aislamiento entre proyectos, la invalidación de revisión aunque el valor coincida y la conservación del precio BC3 de **42,75 €/m²**.
- Regresión local dirigida del corte y sus consumidores: **103/103 pruebas unitarias** y **17/17 de navegador** de Presupuesto, BC3, Dossier y texto visible ES/EN.

[Analizar R1](evidencia/analizar-r1.png) · [Analizar en móvil emulado](evidencia/analizar-movil.png) · [Dossier R2](evidencia/dossier-r2.png) · [PDF marcado](evidencia/rubik-medicion-R2-hoja-1.pdf) · [Recorrido grabado](evidencia/recorrido.mp4)

[Chromium](evidencia/resultado-desktop.json) · [Con sesión](evidencia/resultado-session.json) · [Táctil](evidencia/resultado-mobile.json) · [Firefox](evidencia/resultado-firefox.json) · [WebKit](evidencia/resultado-webkit.json)

## Reproducir

Con Playwright instalado en el entorno de pruebas y sus navegadores disponibles, asigna `PDF_MEASURE_FIXTURES` a `tests/fixtures/pdf-measurements` y `PDF_MEASURE_OUTPUT` a una carpeta temporal vacía. Ejecuta `node docs/qa/pdf-measurements/verify.cjs`. Para reproducir las variantes, usa `PDF_MEASURE_AUTHORITY=1`, `PDF_MEASURE_MOBILE=1` o `PDF_MEASURE_BROWSER=firefox` / `webkit`. El valor `PDF_MEASURE_RECORD=1` habilita el vídeo.

La CI ejecuta `tests/pdf-measurements.browser.test.cjs` en el shard `historical (pdf-measurements)`. Ese caso debe aparecer en verde en su log para aceptar esta candidata. El shard se ejecuta en paralelo con `contract`.

```text
node --test tests/pdf-measurements.test.cjs tests/project-library.test.cjs tests/budget-draft.test.cjs tests/budget-core.test.cjs tests/budget-presentation.test.cjs tests/economic-dossier.test.cjs tests/bc3-budget.test.cjs tests/budget-cost-bridge.test.cjs
```

## Límites del corte

- Los originales residen en IndexedDB del navegador y del origen web. El JSON del proyecto conserva las referencias y trazados. Para recuperar la hoja en otro navegador mediante ese JSON hay que volver a adjuntar el original de idéntica huella y mantener la identidad del proyecto.
- Un vínculo activo por partida y una partida por medición guardada. El corte valida la geometría dentro de cada trazado. El análisis de solapes entre trazados de partidas diferentes y la comparación visual automática de revisiones corresponden a trabajos posteriores.
- El plano marcado es un PDF rasterizado de una hoja, con la resolución del original limitada a 2400 píxeles por el lado largo del render. El original conserva sus bytes y queda disponible en el navegador. El JSON y el CSV del dossier son las salidas estructuradas con trazabilidad.
- La comprobación de dos pestañas corresponde a este flujo y reutiliza la sesión de persistencia cuando está activa. La protección de escrituras de otros módulos se sigue evaluando en su corte A0.
- Safari nativo y móvil físico quedan pendientes de validación.
