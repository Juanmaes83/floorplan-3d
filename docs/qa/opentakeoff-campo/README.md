# OpenTakeoff · validación sobre master integrado

Corte del 02/12/2026 en `Juanmaes83/floorplan-3d`. SHA de producto `935189ce39be063b3108b9433678b83bd735c3d5`, árbol `76155ad8c28046628e6f4251b5ae67595e8b3e90`. Los recorridos usaron una copia local de ese árbol con la sesión F0.2b. La publicación contiene documentación y evidencia resumida.

## Pruebas dirigidas

| Entorno | Inspección PDF | Rodapié, juntas y recetas | Rollos |
|---|---|---|---|
| Chromium 153 Windows, escritorio | PASS | PASS | PASS |
| Chromium 153 Windows, táctil emulado 390 × 844 | PASS | PASS | PASS |
| Firefox 155 Windows, escritorio | PASS | PASS | PASS |
| WebKit 26.6 de Playwright Windows, escritorio | PASS | PASS | PASS |

Son **12/12 recorridos**. Además, **18/18** en la tanda de contratos, con 17 pruebas de cálculo y almacenamiento y el recorrido completo PDF externo → Presupuestar → recarga → D4. [Salidas resumidas](pruebas.txt).

En el caso de Acabados, el proyecto de referencia muestra los bordes sin resolver y bloquea la adopción hasta aclararlos. En el modelo controlado, se descontaron 3,30 m de 26,40 m brutos para obtener **23,10 m de rodapié neto**. La junta midió **1,20 m**. La receta requirió **52,668 kg**, redondeó a **3 sacos de 25 kg**, total **48 € sin IVA** a 16 € por saco. Reapertura y salida D4 conservaron la cantidad y el origen.

## Planos representativos

- **Expediente arquitectónico vectorial.** Farmhouse Drawing Set V-001 de Amatect, con 25 hojas de arquitectura e instalaciones. El original descargado tiene SHA-256 `5d3c5552f4fc5710e1bef0b92c6c5f35f460da47b22e7a80e9e4183b56dbfdbf`. Se recorrió en Microsoft Edge de escritorio desde Analizar. La búsqueda de HARDWOOD FLOOR dio nueve citas en las hojas 6, 7, 11, 17 y 25. Una cita abrió R1, hoja 6 (A1.2) y resaltó la posición en el plano. [Original y atribución CC BY-SA 3.0](https://commons.wikimedia.org/wiki/File:Farmhouse_Drawing_Set_V-001.pdf).
- **Medición y D4.** En A1.2 se calibró con 32 y 16 pies, introducidos como 9,7536 y 4,8768 m. La longitud guardada fue **9,754 m**. La partida del presupuesto y el expediente persistieron al recargar. Se abrió Presupuestar para preparar el borrador y después Entregar → Dossier económico → Cliente. D4 reabrió **R1, hoja 6**, y descargó un PDF marcado de una página que se volvió a renderizar para comprobar trazado y pie de procedencia. [Vista del PDF marcado](d4-r1-hoja-6.png), adaptación de la hoja de Amatect bajo [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Huella SHA-256 de la descarga `4d794171c8c7313d70340d14d679fef441073d73d3e893e59e134c4d3a40feba`.
- **Capas nativas.** La hoja A1.2 expone dos grupos, 0 y 1. Ocultarlos por separado cambió 26.480 y 48.361 píxeles de la vista. Al restaurar cada capa se recuperó la imagen inicial píxel por píxel. El expediente, incluida su medición y vínculo, conservó la misma representación serializada.
- **Unión sobre la hoja A1.2.** Se sacaron dos recortes solapados de la planta, con dos pares de ajuste y un tercer par separado. Se ensayó el bloqueo con **3,12 px** de error y se guardó una unión corregida con **2,37 px**. Quedó como PDF nuevo de una hoja, con las dos huellas. Se calibró con dos cotas impresas, con una discrepancia de escala del **0,65 %**, y se guardó una medición de **9,754 m** en R2, hoja 1. El vínculo anterior de D4 se ensayó por separado sobre R1, hoja 6.
- **Expediente de obra rasterizado.** El archivo disponible en la copia del proyecto tiene 42 hojas y 25.324.959 bytes. RUBIK mostró el límite de 24 MiB. Se extrajeron localmente las hojas 5–7 (2.068.935 bytes) y RUBIK aceptó las tres con el aviso de que carecen de texto extraíble y capas configurables. El registro conserva resultados y dimensiones. Los archivos de obra permanecen en local.
- **Símbolos.** El recorrido automatizado conserva la cobertura del banco etiquetado de círculos con cruz y su confirmación manual antes de vincular el resultado. La ampliación a otros patrones o al análisis de páginas rasterizadas sigue pendiente de su propio alcance.

## Pedido público de rollos

El registro de compras del estado de Nebraska identifica la línea de rodapié vinílico **OP-1116897**, **7 rollos de 100 pies lineales**, **6 pulgadas** de ancho. El pedido documenta **30,48 m por rollo** y **213,36 m en total**. El ancho nominal equivale a 152,4 mm. Para el campo entero de RUBIK se usaron **152 mm**, y para este control de suministro se puso margen y repetición a cero. [Registro público de compras de Nebraska, buscar OP-1116897](https://das.nebraska.gov/materiel/docs/NE_DAS_Materiel-Purchase_Order_Vendor_Information_Report_October_2021_December_2021.pdf#page=1058).

En Presupuestar → Abrir presupuesto → Medición de acabados → Plan de cortes de rollo, se ensayó un rollo completo como stock y escalón de compra de 30.480 mm. Con un tramo de 30.480 mm se obtuvo **30,48 m de compra** y el JSON conservó las entradas. Con 30.481 mm, RUBIK bloqueó el guardado y pidió otro lote. [JSON descargado](pedido-nebraska-plan.json).

**Alcance del contraste.** El documento acredita material, ancho, número de rollos y longitud de suministro por rollo. El pedido no trae lista de piezas, márgenes de instalación, repetición ni partes de corte ejecutadas. El cálculo verificado corresponde a una unidad de suministro de rodapié. Para cerrar la validación del despiece de pavimento se necesita un pedido o albarán que incluya las piezas o su plano de corte y las condiciones del material.

## Cierre

Los tres cortes siguen integrados. Quedan **NOT_RUN** el recorrido en móvil físico y Safari nativo y el contraste de un despiece real de pavimento con lista de cortes. Registrar la aceptación de esos escenarios sobre la versión que los sirva.
