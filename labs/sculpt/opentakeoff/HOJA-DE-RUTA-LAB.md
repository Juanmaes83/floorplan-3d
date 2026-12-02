# OpenTakeoff · Continuidad del laboratorio SCULPT

Base del laboratorio `da84baeff8fd59ee29ece760171c33c99292f202`. Implementación propia de RUBIK. La [auditoría del donante](AUDITORIA-OPEN-TAKEOFF.md) conserva la procedencia y el alcance de cada piedra.

| Orden | Capacidad | Estado y destino |
|---|---|---|
| 1 | Hojas, escala, revisión, ajuste a extremos y escaneado girado | Demostrado en el [expediente multipágina](EXPEDIENTE-PDF.md). Incorporado a la candidata productiva [#332](https://github.com/Juanmaes83/floorplan-3d/pull/332), con presupuesto y D4. La galería de hojas con asociación explícita a planta queda como mejora de interfaz. |
| 2 | Comparar revisiones y marcar mediciones afectadas | Ensayo reproducido. Destino **Analizar → Medir sobre plano PDF → Hojas → Comparar revisiones**. La alerta de Presupuestar debe conservar la cantidad y el precio aplicados hasta una confirmación profesional. |
| 3 | Notas, cotas y aclaraciones | Ensayo reproducido. Destino **Analizar**, con anexo técnico seleccionado en **D4**. |
| 4 | Rodapié neto, juntas y recetas | Ensayo reproducido con geometría sintética. **Presupuestar → Pavimentos y rodapiés**, midiendo huecos y juntas verificables. Recetas reutilizables en **Mi estudio**. |
| 5 | Búsqueda, citas de acabados, símbolos | Ensayo reproducido para texto vectorial y un símbolo. **Hojas → Buscar en el plano** y **Recuento → Buscar símbolos similares**, con confirmación profesional. |
| 6 | Desglose, capas, unión y rollos | Ensayos reproducidos con datos sintéticos. Desglose por hoja y estancia en Presupuestar y D4, capas y unión en Hojas, despiece de rollo junto a Pavimentos. La transferencia depende de corpus y contratos específicos. |

## Comparación de revisiones

El ensayo coteja las imágenes de dos revisiones de la misma hoja. El profesional confirma la alineación. Las diferencias de tinta se muestran por separado y se cruzan con la geometría del trazado aplicado. El informe conserva las huellas SHA‑256 del PDF y de cada imagen procesada, los parámetros y el resultado por medición.

- **A‑01 R1 → R2.** Se amplía la zona de pavimento. El trazado aplicado de 11 m² se señala para revisión. El remate de 3 m se mantiene con el estado «Sin cambio detectado en el trazado». El presupuesto previo suma 299 € sin IVA y su JSON vuelve a salir idéntico. El PDF marcado de R1 sigue disponible.
- **A‑02 R1 → R2.** Cambia el rótulo de revisión, con dibujo de planta idéntico. Las marcas quedan en la banda superior.
- **Rechazos comprobados.** Otra hoja, misma revisión, alineación sin confirmar, huella de origen incorrecta y hoja excluida.
- El aviso en **Revisión y presupuesto** sigue visible durante la sesión mientras coincida el informe original comparado. La prueba comprueba el aviso al volver a R1 y descarga otra vez el presupuesto.
- **Límite.** El detector señala cambios visibles en el render y proximidad al trazado. El significado de cada cambio, las cotas nuevas, el registro geométrico automático y la aceptación del nuevo importe requieren trabajo profesional. La prueba usa documentos sintéticos del catálogo. La comprobación de móvil corresponde a emulación de layout.

[Captura](evidence/revision-compare/comparar-A-01.png) · [Vídeo](evidence/revision-compare/recorrido.mp4) · [Informe de comparación](evidence/revision-compare/comparacion-A-01.json) · [Resultado de QA](evidence/revision-compare/resultado.json)

Repite con `node verify_revision_compare.cjs` y el servidor local de `lab.py`.

## Notas, cotas y aclaraciones

Las marcas se guardan por hoja y revisión. Una nota es privada inicialmente. La cota usa la escala verificada y no entra en cantidades. Una aclaración vinculada a un trazado vigente impide aprobar o aplicar cantidades nuevas hasta que se resuelva. La cantidad y el importe ya aplicados se conservan. Tras recargar, las marcas reaparecen en R1 y R2 conserva su propia lista.

El anexo requiere dos decisiones. El profesional selecciona qué marcas resueltas incluye y confirma el anexo al descargar. El PDF básico tiene una hoja. El ensayado con anexo tiene dos e incluye la cota de 4 m y la aclaración resuelta, con número de hoja y revisión. La nota privada no aparece. No hay envío de mensajes ni flujo de comunicaciones en este ensayo.

[Aclaración pendiente](evidence/review-marks/aclaracion-pendiente.png) · [Vídeo](evidence/review-marks/recorrido.mp4) · [PDF verificado](evidence/review-marks/plano-con-anexo.pdf) · [Resultados](evidence/review-marks/resultado.json)

Repite con `node verify_review_marks.cjs` y `python verify_review_marks_pdf.py <carpeta-de-salida>`.

## Rodapiés, juntas y recetas

Modelo métrico con cuatro estancias y dos acabados. El perímetro bruto de **64 m** pasa a **53,70 m netos** al descontar la unión de los huecos y encuentros abiertos por recinto. Un tramo duplicado no resta longitud adicional. Dos acabados distintos unidos por paso o encuentro abierto generan **3,20 m** de juntas. El tabique cerrado y los pasos entre acabados iguales quedan fuera de ese cómputo.

La receta sintética de cerámica requiere 118,80 kg de adhesivo, con compra de 125 kg en cinco sacos. La de madera requiere 38,52 m² y redondea a 39,60 m² en 18 cajas. Superficie, consumo base, merma, envase y cantidad efectivamente comprada se ven separados. Estos datos se exportan con la procedencia de los huecos. Falta componer el adaptador de la geometría y los huecos del producto antes de presentar esas cantidades en Presupuestar.

[Pantalla](evidence/finishes/cantidades-acabados.png) · [Informe métrico](evidence/finishes/acabados.json). Repite con `python verify_finishes.py` y `node verify_finishes.cjs`.

## Buscar texto y citar un cuadro de acabados

PDF.js indexa el texto del expediente y la revisión activos. Hay un cuadro sintético de dos hojas. «Salón» devuelve ambas coincidencias y deja elegir. `TAR-09` abre **F‑02, hoja 2** y resalta el fragmento de origen. La cita contiene texto, caja, hoja, revisión y SHA‑256 del PDF. El escaneado girado informa que carece de capa de texto. OCR y asignación automática de acabados requieren otros ensayos.

[Cita visible en la hoja 2](evidence/sheet-search/cita-hoja-F02.png) · [JSON descargado](evidence/sheet-search/citas.json) · [Comprobaciones](evidence/sheet-search/resultado.json). Repite con `node verify_sheet_search.cjs`.

## Recuento de un símbolo

Una muestra vectorial de círculo con dos ejes cruzados devuelve cuatro candidatos de tamaño equivalente dentro del área de planta, tres de ellos girados. Se excluye un ejemplar de leyenda. El ensayo incluye distractores de tamaño distinto, círculo sin cruz, cruz sin círculo y un solo eje. La selección de tres candidatos pasa a borrador y exige guardar, aprobar y aplicar para obtener **3 ud y 45 € sin IVA** al precio sintético. Se conserva la hoja y la huella de origen. La técnica está acotada al patrón y al área de búsqueda de S‑01.

[Captura](evidence/symbols/candidatos-seleccionados.png) · [Vídeo](evidence/symbols/recorrido.mp4) · [Recuento confirmado](evidence/symbols/recuento-confirmado.json). Repite con `node verify_symbols.cjs`.

## Cuadro de mediciones por hoja y estancia

El cuadro usa cantidades aplicadas de una sola revisión. En R1, **A‑01 Cocina 11 m² + A‑02 sin estancia asignada 14 m² = 25 m²**. D‑01 está excluida. En R2, las dos hojas de planta constan como **sin medición aplicada** y el total queda vacío. La asignación de estancia es explícita. Los subtotales separan las unidades y el JSON conserva trazados, páginas y huellas.

[Cuadro visible](evidence/breakdown/cuadro-por-hoja.png) · [R1](evidence/breakdown/cuadro-r1.json) · [R2](evidence/breakdown/cuadro-r2.json). Repite con `node verify_breakdown.cjs`.

## Capas PDF

La hoja L‑01 incluye dos grupos PDF de contenido opcional, Muros y Mobiliario. El visor usa el PDF.js de RUBIK. Se desactiva cada grupo por separado y se comprueba por píxel que el otro permanece visible. Se verifica la respuesta de un PDF sin capas. La selección solo modifica la vista de inspección de la fuente.

[Muros](evidence/layers-roll/solo-muros.png) · [Mobiliario](evidence/layers-roll/solo-mobiliario.png). Repite con `node verify_layers_roll.cjs`.

## Registro de recortes

Dos recortes de A‑01 R1 comparten una parte del dibujo. B tiene un giro de 90° y una escala diferente. Dos pares fijan la transformación y el tercer par la comprueba. Una correspondencia incorrecta bloquea la confirmación. En Chromium el error del caso válido fue **1,54 px**. Tras confirmar se descarga el JSON con transformación y huellas, y la vista unida en PNG. El PNG conserva A en la zona común. El destino de esta salida es la revisión de planos, con calibración independiente antes de medir sobre una imagen compuesta.

[Revisión visual](evidence/stitch/recortes-registrados.png) · [PNG unido](evidence/stitch/vista-unida.png) · [Registro](evidence/stitch/registro.json). Repite con `node verify_stitch.cjs`.

## Plan de cortes de rollo

Modelo de cuatro piezas rectangulares, dirección fija, ancho de 2 m, 25 mm por borde y repetición de 200 mm. El plan ocupa dos bandas y compra **5,60 m lineales (11,20 m²)** para **8,255 m² netos**. Distingue espacio de corte, margen, recorte de alineación y escalón de compra. Se rechaza una pieza que supera el ancho con margen. La colocación por bandas es reproducible. Una búsqueda de óptimo, las formas irregulares y el despiece de una pieza demasiado ancha quedan fuera de este algoritmo.

[Plan visible](evidence/layers-roll/plan-rollo.png) · [JSON de corte](evidence/layers-roll/plan-rollo.json). Repite con `python verify_roll.py` y `node verify_layers_roll.cjs`.

## Cierre de la tanda y orden para producto

La suite histórica de geometría, medida, concurrencia y presupuesto conservó **30/30** en Chromium, además del recorrido inicial y del expediente multipágina. Pasaron **ocho recorridos nuevos** en Chromium, Firefox y WebKit de Playwright en Windows. Las pruebas puras de acabados y rollo suman **10/10**. Se reabrieron las hojas marcadas y el anexo de notas con pypdf. Móvil físico y Safari nativo pertenecen a la aceptación posterior de estos cortes.

1. Cerrar primero #332, que contiene las piedras ya conectadas al producto.
2. Recuperar en un único corte la comparación y su aviso, con validación en PDF externos representativos. Añadir notas y cuadro trazable en su propia candidata cuando se acuerde el contrato de exportación a D4.
3. Conectar rodapiés y juntas con los huecos del modelo de RUBIK. Después, conectar recetas con sus propias unidades y envases.
4. Llevar búsqueda y citas, y después el primer símbolo con un corpus etiquetado. Cualquier extrapolación necesita mediciones de falsos positivos y negativos.
5. Capas y unión, y plan de rollos, conservan aceptación especializada antes de integrarse en producto.

La rama conserva la regresión histórica y añade los verificadores de cada corte. En los verificadores nuevos se puede usar `RUBIK_SCULPT_ENGINE=firefox` o `webkit`. El laboratorio usa entradas sintéticas locales y una implementación propia. Para la incorporación a RUBIK quedan la adaptación, la privacidad del anexo, el guardado real, los datos de campo y las autorizaciones de cada candidata.
