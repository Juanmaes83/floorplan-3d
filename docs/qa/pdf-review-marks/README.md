# Marcas de revisión sobre PDF y anexo de D4

Candidata de RUBIK en la rama codex/pdf-review-marks, sobre aacb7923b83e288b3078f2f548e36fff4fd34e6f, que contiene la comparación de revisiones. El corte base de PDF externo continúa en [#332](https://github.com/Juanmaes83/floorplan-3d/pull/332). Se recupera el [ensayo propio del laboratorio](https://github.com/Juanmaes83/floorplan-3d/commit/6c3f98b6) usando el proyecto y la persistencia de RUBIK.

## Recorrido del profesional

1. **Analizar → Medir sobre plano PDF**. Elegir **Nota**, **Cota de comprobación** o **Aclaración**. Marcar los puntos sobre la hoja. La cota usa las dos referencias de escala verificadas y queda como dato informativo.
2. Una **Aclaración** se vincula a una medición de la hoja y revisión activas. La partida conserva su cantidad, precio, revisión económica y procedencia. En **Presupuestar**, la partida muestra «Aclaración pendiente». Para aplicar una nueva medición se deben resolver las aclaraciones tanto de esa medición como de la que justifica la partida.
3. Volver a la hoja de origen y guardar la respuesta. A continuación, confirmar la nueva cantidad si procede. La respuesta por sí sola conserva el importe anterior.
4. **Entregar → Dossier económico → Plano con anexo de revisión**. Marcar las casillas que se desean compartir y descargar la selección. La selección empieza vacía en cada apertura. Las aclaraciones pendientes quedan fuera. El PDF muestra el plano con números en las marcas seleccionadas y un anexo con sus textos, hoja, revisión y huella. La descarga habitual del plano marcado, el dossier y los informes estructurados conservan su propio contenido.

## Evidencia

- En R1, se guardaron una nota privada, una cota de 4 m y una aclaración. R2 abrió sin esas marcas. El intento de aplicar 14 m² a la misma partida quedó bloqueado antes y después de recargar. Se conservaron los 11 m², los 25 €/m², los 275 € sin IVA y la revisión económica.
- La aclaración pendiente no aparecía entre las opciones de D4. Tras resolverla se descargó un PDF con la cota y la aclaración seleccionadas. La nota privada quedó desmarcada. Luego se aplicó R2 explícitamente y la partida pasó a 350 € sin IVA.
- Chromium en escritorio y táctil a 390×844, Firefox y WebKit de Playwright en Windows. El verificador realiza el recorrido de producto con sesión F0.2b, incluida la prueba de que una pestaña obsoleta no añade una marca.
- 107/107 unitarias del núcleo y de sus consumidores. 12/12 casos dirigidos de navegador en Chromium 1234.
- Se reabrieron las dos páginas con Poppler y se revisó visualmente que solo se leyera el contenido seleccionado. El verificador de PDF confirma el recuento de páginas, sus imágenes y que el área que habría ocupado la nota privada es idéntica en los dos PDF.

[Cantidad bloqueada](cantidad-bloqueada.png) · [Selección en D4](seleccion-d4.png) · [PDF con anexo](plano-review-anexo.pdf) · [PDF habitual](plano-sin-anexo.pdf)

[Chromium](resultado-desktop.json) · [Móvil emulado](resultado-mobile.json) · [Firefox](resultado-firefox.json) · [WebKit](resultado-webkit.json)

## Reproducción y límites

Usar [verify.cjs](../pdf-measurements/verify.cjs) y las variables del [expediente de PDF](../pdf-measurements/README.md). Para verificar los PDF guardados en la carpeta de este expediente, ejecutar python verificar_pdf.py con pypdf y Pillow instalados.

El anexo es un PDF rasterizado de una hoja de origen y sus páginas de marcas. Las marcas residen en los datos editables del proyecto. Compartir ese archivo editable incluye sus datos internos, mientras que los entregables de D4 se componen por separado. Quedan la aceptación en móvil físico y la CI sobre la base de integración efectiva. El corte permanece separado de C-05, A0 y del desglose por hoja y estancia.
