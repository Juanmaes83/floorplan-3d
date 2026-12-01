# SCULPT · Cierre de los tres fallos del laboratorio

Se corrigieron los tres fallos del [corte histórico](PRUEBAS-COMPLEJAS.md) sobre la rama `codex/sculpt-opentakeoff`. El alcance de la validación es el laboratorio local con los dos PDF sintéticos, Chromium 157 y almacenamiento del navegador. La adopción en el producto requiere validar PDF externos, rotación, varias páginas y persistencia real de RUBIK.

| Fallo | Corrección y comprobación |
|---|---|
| Una pestaña podía sustituir datos guardados desde otra | Cada hoja dispone de un bloqueo de escritura. Dentro del bloqueo se compara la revisión leída con la que sigue guardada. Si difieren, se detiene el guardado y se mantiene el trazado en la pestaña. **Cargar revisión guardada** trae el estado vigente y conserva ese trazado para revisarlo. En Chromium se ejercitaron ambas pestañas y un caso en el que las dos escrituras quedaron en cola contra la misma revisión. Solo una confirmó. |
| Una medición nueva podía cambiar el importe sin revisión | El presupuesto aplicado se conserva aparte del borrador. Tras reconciliar la pestaña y guardar 7 m nuevos, siguen vigentes los **200,00 €** aprobados. Se descargaron el PDF y el JSON de esa revisión y se comprobaron sus cantidades. Solo después de aprobar y aplicar de nuevo el importe pasa a **256,00 €**. Los presupuestos válidos guardados en el formato anterior se pueden reabrir. |
| Dos longitudes compartían recorrido y ambas se sumaban | El evaluador rechaza la longitud compartida y la interfaz la resalta. Se verificaron 3 m compartidos en el caso original, retroceso dentro de una polilínea, tramos consecutivos y cruces que comparten solo un punto. |
| Una desviación exacta del 2 % se rechazaba | El límite incluye el 2 %. Se probaron distancias inmediatamente inferiores y superiores, además de los casos anteriores de 1,67 % y 2,22 %. |

El bloqueo está limitado a pestañas que ejecutan esta versión en el mismo origen. Si el navegador no ofrece el bloqueo, el laboratorio rechaza el guardado y muestra un aviso. El trazado pendiente se conserva en memoria durante la reconciliación de la pestaña. La sincronización entre dispositivos queda para la persistencia de producto.

## Resultados y evidencia

- **30/30** en la tanda compleja de Chromium. El caso irregular conservó **11,50 m², 12 m, 3 ud y 428,50 € sin IVA** tras recargar. [Resultados](evidence/fixes/resultado-complejo.json) · [PDF complejo](evidence/fixes/plano-complejo-marcado.pdf)
- El flujo base pasó en ambos PDF. Conservó **352,00 €** en el vectorial y **420,00 €** en el rasterizado. Se verificaron ambas exportaciones PDF y sus huellas. [Pruebas de navegador](evidence/fixes/comprobaciones.json) · [Pruebas de PDF](evidence/fixes/comprobaciones-pdf.json)
- El aviso de conflicto mantiene visible el borrador. Al guardar el borrador sobre la revisión cargada, los 7 m aparecen en **En revisión** y el importe aplicado continúa en 200,00 €. [Aviso de conflicto](evidence/fixes/pestana-en-conflicto.png) · [Borrador e importe conservado](evidence/fixes/borrador-y-presupuesto-conservado.png) · [Presupuesto guardado](evidence/fixes/presupuesto-conservado.json)
- El solape se marca sobre el plano y el aviso indica su longitud. [Solape lineal](evidence/fixes/solape-lineal.png)

Para repetir ambas tandas, sigue la preparación del [README](README.md) y ejecuta `node verify_complex.cjs` y `node verify.cjs` con Chrome y Playwright disponibles. Para reabrir y contrastar los PDF del recorrido base, ejecuta `python verify_pdf.py <directorio-de-la-ejecución>`.
