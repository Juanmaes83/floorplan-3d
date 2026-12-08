# G7 de Codex · procedencia de la paleta y reapertura de Render

5 de diciembre de 2026. Revisión de [#344](https://github.com/Juanmaes83/floorplan-3d/pull/344) sobre `927212ff55894ece3f105968915f2f4a13fe72f2`, árbol `064490c46706bf3fef248cf104e78b78143e9331`, base `master@133c3a09`. GitHub indicaba 114 comprobaciones correctas y una omisión prevista, `full-regression`.

## Paleta · cambio de proyecto durante la conversión a PNG

El guardado comprueba el destino antes y después de IndexedDB. P5 convertía antes el tablero con `canvas.toBlob()` y solo entonces llamaba al guardado. Al cerrar P5 y cambiar de proyecto durante esa espera, el guardado tomaba el nuevo destino. En dos proyectos con geometría inicialmente igual, el tablero de A llegó a B **como vigente** porque coincidía el código de revisión. La misma prueba verifica que B conserva su paleta anterior.

P5 fija el destino, el tablero y sus metadatos cuando se pulsa «Añadir a la entrega». El guardado rechaza ese contexto si cambió el proyecto, la planta o la revisión. El aviso llega también si se cerró P5. El usuario puede volver a A y reintentar.

## Fachada · reapertura mientras Render aún devuelve el visor a 2D

En Windows, el primer Render se cerraba y empezaba su retorno a 2D. Durante ese retorno, al abrir Render sobre el edificio, la galería nueva tomaba el visor todavía en 3D. A continuación terminaba el cierre anterior, devolvía el visor a 2D y lo suspendía. El diálogo nuevo quedaba en «Abriendo la vista 3D…» sin tarjetas. Se reprodujo en `G7-3` y se confirmó trazando llamadas a `setView` y `setSuspended`.

Una nueva apertura espera el retorno anterior. Al terminar la espera comprueba que la petición todavía pertenece al mismo proyecto, planta y área. La prueba dirigida mantiene el retorno a 2D pendiente hasta solicitar la reapertura, lo que reproduce el orden de eventos con independencia de la velocidad del equipo.

## Validación

- Windows, Chromium 151. Las nuevas comprobaciones de P5 y reapertura fallan sobre `927212ff`. Con la corrección pasan. Las cinco pruebas G7 pasan, incluida la fachada de dos plantas que agotaba la espera en Windows.
- Paleta 4/4 y entrega conjunta Paleta + Fachada 4/4 en escritorio y móvil emulado, ES y EN. La entrega abre sin red y se usa un almacén en memoria para el enlace.
- El rótulo «Imágenes del proyecto» se comprobó en la CI de `927212ff` y en la prueba de dossier en escritorio y móvil. La comprobación de cobertura sigue en cero pruebas descubiertas.

La corrección se publica en una rama de Codex para incorporarla a #344. La CI y el G7 deben corresponder al SHA que vaya a integrarse. El proveedor de IA, el almacén real para P7 y los dispositivos físicos quedan fuera de esta ejecución.
