# RUBIK · Plan de cortes de rollo

Candidata de producto de la línea SCULPT OpenTakeoff. Base directa de acabados, rodapié y recetas: [1c91e54d](https://github.com/Juanmaes83/floorplan-3d/commit/1c91e54de6474cd435bd21274d56c281c9373aae). Este corte usa código propio de RUBIK.

## Recorrido

1. Abre **Presupuestar → Abrir presupuesto → Medición de acabados → Plan de cortes de rollo**.
2. Introduce el ancho, el stock disponible y el escalón de compra en milímetros. Comprueba con la ficha de suministro las tolerancias, el margen por lado y si el dibujo se repite en sentido longitudinal.
3. Añade ancho y largo de cada pieza rectangular. El ancho queda transversal al rollo y el largo sigue la dirección del material. **Calcular cortes** muestra la longitud de compra y las superficies neta y comprada, con el inicio transversal y longitudinal de cada corte.
4. Si el cálculo encaja, guarda el plan en el proyecto o descarga el JSON. El plan reaparece al recargar. El JSON conserva el identificador de proyecto, entradas y resultado.

El cálculo agrupa las piezas por bandas, respeta la repetición, suma el margen a ambos lados y redondea la longitud de compra antes de comprobar el stock. El ancho excesivo obliga a revisar el despiece. Si falta longitud, se muestran los límites y hay que separarlo en lotes. La asignación a bandas es determinista. Quedan fuera las formas irregulares, giros, empalmes, coincidencias transversales de dibujo y optimización global. El cálculo es un anexo técnico descargable. Las partidas y los precios se gestionan en el presupuesto.

El guardado reutiliza la autoridad de proyecto y el bloqueo de la mesa de acabados. Los campos de proveedor empiezan vacíos. Los datos se almacenan en la extensión de proyecto, con recálculo al abrir.

## Validación

| Evidencia | Resultado |
| --- | --- |
| [Plan reabierto](plan-reabierto.png) · [JSON descargado](plan.json) | Cuatro piezas, dos bandas, **5,60 m lineales** de compra y **11,20 m²** frente a **8,255 m²** netos. Se conservan cantidades y posiciones al recargar. |
| [Chromium de escritorio](resultado-desktop.json) · [Chromium táctil emulado](resultado-movil.json) | Guardado, reapertura, descarga, ancho y stock. |
| [Firefox](resultado-firefox.json) · [WebKit](resultado-webkit.json) | El mismo recorrido, en Windows con Playwright. |
| Pruebas de cálculo y regresión de acabados | 3 casos de cálculo del rollo, 5 casos de acabados y recorrido anterior de acabados en Chromium. |

### Fichas y supuestos

- Altro Cantata declara rollos de **2 m × 20 m**. La prueba comprueba también el caso de compra de un rollo completo de ese formato. [Ficha técnica Altro](https://www.altro.com/uk/technical-documents/altro-cantata-tender-text)
- Forbo declara **2 m de ancho nominal** y **hasta 33 m de longitud de rollo** para las familias de Marmoleum indicadas en su ficha. Se ensayó el cálculo con ese límite y material liso. [Ficha técnica Forbo](https://www.forbo.com/media/document/bc0c359f-c030-42bf-b1b3-afaf5a0d5ac0#page=1)
- Para el ejemplo descargado, el margen de **25 mm**, la repetición de **200 mm** y el escalón de **100 mm** son supuestos de ensayo. La existencia de stock y los incrementos de venta dependen del pedido. Queda pendiente contrastar un albarán o pedido real del estudio.

Reproducción desde la raíz con las dependencias de navegador del repositorio:

~~~sh
node --test tests/roll-plan.test.cjs tests/roll-plan.browser.test.cjs tests/finish-takeoff.test.cjs tests/finish-takeoff.browser.test.cjs
node scripts/qa/check-browser-test-coverage.cjs
~~~

El recorrido de rollo está registrado en su propia partición histórica, que debe verificarse expresamente en la CI de integración. Estado: desarrollada y validada como candidata. CI remota, Safari nativo y móvil físico quedan pendientes. La integración depende de la entrada de la base de acabados. Home y Production quedan fuera del corte.
