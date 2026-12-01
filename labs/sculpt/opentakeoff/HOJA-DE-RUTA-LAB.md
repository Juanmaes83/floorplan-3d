# OpenTakeoff · Continuidad del laboratorio SCULPT

Base del laboratorio `da84baeff8fd59ee29ece760171c33c99292f202`. Implementación propia de RUBIK. La [auditoría del donante](AUDITORIA-OPEN-TAKEOFF.md) conserva la procedencia y el alcance de cada piedra.

| Orden | Capacidad | Estado y destino |
|---|---|---|
| 1 | Hojas, escala, revisión, ajuste a extremos y escaneado girado | Demostrado en el [expediente multipágina](EXPEDIENTE-PDF.md). Incorporado a la candidata productiva [#332](https://github.com/Juanmaes83/floorplan-3d/pull/332), con presupuesto y D4. La galería de hojas con asociación explícita a planta queda como mejora de interfaz. |
| 2 | Comparar revisiones y marcar mediciones afectadas | Ensayo reproducido. Destino **Analizar → Medir sobre plano PDF → Hojas → Comparar revisiones**. La alerta de Presupuestar debe conservar la cantidad y el precio aplicados hasta una confirmación profesional. |
| 3 | Notas, cotas y aclaraciones | Ensayo reproducido. Destino **Analizar**, con anexo técnico seleccionado en **D4**. |
| 4 | Rodapié neto, juntas y recetas | Ensayo reproducido con geometría sintética. **Presupuestar → Pavimentos y rodapiés**, midiendo huecos y juntas verificables. Recetas reutilizables en **Mi estudio**. |
| 5 | Búsqueda, citas de acabados, símbolos | Ensayo reproducido para texto vectorial y un símbolo. **Hojas → Buscar en el plano** y **Recuento → Buscar símbolos similares**, con confirmación profesional. |
| 6 | Desglose, capas, unión y rollos | Desglose por hoja y estancia en Presupuestar y D4, capas y unión en Hojas, despiece de rollo junto a Pavimentos. Dependen de corpus y contratos específicos. |

## Comparación de revisiones

El ensayo coteja las imágenes de dos revisiones de la misma hoja. El profesional confirma la alineación. Las diferencias de tinta se muestran por separado y se cruzan con la geometría del trazado aplicado. El informe conserva las huellas SHA‑256 del PDF y de cada imagen procesada, los parámetros y el resultado por medición.

- **A‑01 R1 → R2.** Se amplía la zona de pavimento. El trazado aplicado de 11 m² se señala para revisión. El remate de 3 m se mantiene con el estado «Sin cambio detectado en el trazado». El presupuesto previo suma 299 € sin IVA y su JSON vuelve a salir idéntico. El PDF marcado de R1 sigue disponible.
- **A‑02 R1 → R2.** Cambia el rótulo de revisión, con dibujo de planta idéntico. Las marcas quedan en la banda superior.
- **Rechazos comprobados.** Otra hoja, misma revisión, alineación sin confirmar, huella de origen incorrecta y hoja excluida.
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
