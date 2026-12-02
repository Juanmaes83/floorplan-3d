# RUBIK · Inspección y medición de planos PDF

Candidata de producto de la línea SCULPT OpenTakeoff, sobre el [desglose por hoja y estancia](https://github.com/Juanmaes83/floorplan-3d/commit/d42d04d1b7f38fc3da725f7f919ea4ba05abb90e). Reutiliza PDF.js, el extractor vectorial de RUBIK, el expediente PDF del proyecto y su enlace al presupuesto. El código de los ensayos y la implementación son propios de RUBIK. [Experimentos de origen](https://github.com/Juanmaes83/floorplan-3d/blob/0ad76ac2254c79c42a5f8acf317748a01b9eb6d0/labs/sculpt/opentakeoff/HOJA-DE-RUTA-LAB.md)

## 4 · Búsqueda, citas y símbolos

Ruta **Analizar → Medir sobre plano PDF**.

- **Buscar en el plano** recorre las hojas de la revisión activa. Cada cita abre el archivo y la hoja de los que sale y encuadra el bloque de texto que coincide. En una planta de dos hojas, **TAR‑09** abre **R1, hoja 2** y marca su texto en el cuadro de acabados. Los PDF escaneados sin texto extraíble aparecen en el aviso de hojas sin texto. La búsqueda funciona con la capa de texto del PDF y no aplica OCR. [Cita abierta](cita-hoja-2.png)
- **Recuento de símbolos** admite círculos con cruz de geometría vectorial y tamaño comparable. Se dibuja un ámbito, se señala un ejemplo y se confirman las sugerencias una a una. En dos planos sintéticos etiquetados se detectaron los **9 de 9** candidatos del patrón. Las **3** muestras de leyenda quedaron fuera del ámbito y los **8** distractores de las dos hojas no entraron en los resultados. La hoja de control negativo dio **0** candidatos. Los resultados acreditan esas hojas y ese patrón. [Banco etiquetado](../../../tests/fixtures/pdf-inspection/labels.json)
- En el recorrido se seleccionan tres símbolos girados. Al pasarlos a la mesa quedan **en borrador**, en la hoja y revisión activas. Después de guardar la medición se puede vincular la cantidad al presupuesto mediante su acción de confirmación. El recuento no crea una partida por sí solo. [Selección de tres](simbolos-confirmados.png)

## 5 · Capas PDF y unión de recortes

- **Capas PDF** trabaja con los grupos de visibilidad del PDF en una vista propia. Se comprobó un plano con muros y mobiliario y otro de instalaciones con agrupación de capas y alumbrado oculto de inicio. Cambiar la visibilidad altera los píxeles de la vista, mantiene los datos del expediente idénticos y recupera la configuración inicial del documento al volver a abrir. [Capas activas](capas-activas.png) · [Mobiliario oculto](capa-oculta.png)
- **Unir recortes** admite dos PNG o JPEG de una misma hoja. Dos pares de puntos ajustan giro, escala uniforme y traslación. Un tercer par separado verifica el resultado. Si se supera el límite de **3 px**, el botón de adjuntar queda bloqueado. En la unión de prueba, el segundo recorte partía con un giro de 90° y otra escala. La desviación máxima observada en los cuatro recorridos fue de 2,27 px. El recorte A manda en la zona de solape. [Recortes unidos](recortes-registrados.png)
- La unión se adjunta explícitamente como un **PDF nuevo de una hoja**, con las dos huellas de origen, la transformación y el error de control. Sigue siendo necesario calibrarla con dos cotas conocidas. El recorrido usó las cotas impresas de **4 m y 3 m**, guardó una nueva medición de **4 m** y reabrió el proyecto con el mismo origen. El PDF compuesto tiene una imagen aplanada y se mide con puntos manuales. Las huellas identifican los recortes de origen, que el profesional conserva por su cuenta. [Resultado de Chromium](resultado-desktop.json)

## Evidencias y puerta de integración

| Navegador | Entorno y evidencia |
| --- | --- |
| Chromium | [Escritorio](resultado-desktop.json) y [390 × 844 táctil emulado](resultado-movil.json) |
| Firefox | [Playwright Windows](resultado-firefox.json) |
| WebKit | [Playwright Windows](resultado-webkit.json) |

Los PDF y recortes son sintéticos. Los dos bancos reproducen estructuras comunes de exportaciones de arquitectura e instalaciones. No constituyen una validación de todos los exportadores CAD, todos los tipos de símbolo ni todos los materiales de cliente. Las referencias rotadas y los distractores se registran en las etiquetas de ensayo.

Se ejecutaron además **9 pruebas unitarias** del contrato PDF y su recorrido previo hasta D4. La prueba nueva está en su propia partición histórica, cuyo resultado hay que revisar en la CI de integración. Quedan la CI remota sobre la base efectiva, el ensayo en móvil físico y Safari nativo. La candidata depende de la cadena PDF, anotaciones y desglose. Home y Production quedan fuera del corte.

Reproducción desde la raíz con las dependencias de navegador del repositorio:

~~~sh
node --test tests/pdf-inspection.browser.test.cjs tests/pdf-measurements.test.cjs tests/pdf-measurements.browser.test.cjs
node scripts/qa/check-browser-test-coverage.cjs
~~~
