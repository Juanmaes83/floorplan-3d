# MOD-05 · Comparación de revisiones locales

Laboratorio aislado codex/mod-05 sobre 421e96d. REA comprobó el arranque del ejemplo en Chrome, puerto 8155. El recorrido profundo se ejecuta con Playwright y Chromium mediante node tools/mod-qa/history.cjs con el servidor local en ese puerto. Datos sintéticos.

En Entregar → Material board → Alternativas, crear opciones, elegir A y guardar dos revisiones distintas. Abrir Comparar revisiones guardadas. En la tira, asignar A (antes) y B (después), comparar y pulsar un cambio para centrar ambas plantas. Ver todo restablece la escala. La copia restaurada pertenece a la opción original, sin respuestas de cliente ni modificación del borrador.

Frente al comparador previo se añaden miniaturas, filtros de cambios, localización, copia inmutable y dos vistas volumétricas generadas con una cámara compartida. Los importes son netos de partidas vinculadas a un solo cambio, sujetos a la coherencia de las capturas. No se reparten partidas compartidas. Las intervenciones de visita mantienen su comparación específica.

LOOP · La primera restauración detectó que faltaba el identificador de la opción en la fila de la tira. Se añadió desde la familia activa y se repitió la prueba con copia, original y borrador independientes, modificación, baja y alta inversa a 1440, 390 y 844 px.

Límites de la primera versión f23bba7 · El 3D inicial era volumétrico, sin recortes de huecos ni mallas GLB. Pendientes las pruebas de atribución económica real por intervención, geometrías complejas combinadas con cortes, selección múltiple transversal, catálogo a partida de extremo a extremo y dispositivo físico. La matriz XYZ cubre seis vistas por tamaño del ejemplo, no todos los planos.

## Segunda pasada · 17 diciembre

Base c7ff98e del PR 381 integrada en la rama de trabajo del PR 382. REA confirmó la entrada al ejemplo en el puerto 8155 (ev_c1eb830342d6d19e0811d3c439236822a555bdab2499868014fca248d7b91046). Playwright y Chromium ejercitan la aplicación desde el tablero.

- Las plantas ahora localizan ventanas, pasos y correderas además de puertas. Una ventana 50 mm más estrecha se resalta en ambas revisiones.
- Comparación 3D con encuadre ortográfico común calculado a partir de las dos escenas. Reutiliza piezas de muro, alféizares, dinteles y colores del proyecto. El mobiliario sigue simplificado. No acredita fidelidad de texturas ni mallas externas.
- Solo se presentan importes netos vinculados de forma única, revisados, en la misma moneda y sin variación de tarifa. La prueba cambia el suelo del dormitorio con tarifas sintéticas de 25 y 45 EUR/m². Resultado esperado y observado +259,73 EUR. Sin importes inventados para la ventana ni los muebles.
- history.cjs comprueba a 1440, 390 y 844 px altas/bajas, cambio de hueco, diferencia económica y restauración en copia. La regresión de presupuesto y tablero se ejecutó antes del ajuste final de encuadre. Después se repitió history.cjs y se revisaron las capturas.
- Siguen pendientes los casos de varios cambios sobre una partida común, la certificación de modelos complejos y el móvil físico. Las pruebas locales no sustituyen CI ni la revisión en Preview.

## Tercera pasada · medios 3D

La comparación resuelve cada assetRef con el catálogo autorizado de RUBIK. Usa el cargador de producción, normaliza en milímetros, aplica posición, elevación y giro de la revisión. Libera geometría, imágenes y texturas al terminar cada vista. Si no está autorizado o disponible el modelo, se conserva su volumen. Las cifras de GLB y volúmenes se muestran por separado junto a los créditos.

history.cjs asocia la cama BRIMNES de prueba a las dos revisiones, exige un GLB cargado en cada lienzo y conserva los controles de coste, cambios y restauración en los tres tamaños. Las geometrías genéricas son aproximaciones y los acabados conservan color base. Este ensayo no certifica todos los activos ni sustituye un móvil real.

## Cuarta pasada · partidas compartidas

Ante un cambio de pavimento en dos dormitorios no se reparte el precio agregado. Cada partida aparece una sola vez con su variación neta si es comparable, revisada y sin cambios de precio. Al pulsar se resaltan las dos estancias en ambas plantas. Repetir node tools/mod-qa/history.cjs con y sin --shared. MOD_URL permite indicar el servidor local de esta rama. Ambos recorridos se ejecutaron en Chromium a 1440, 390 y 844 px. Tras detectar desbordamiento de botones en móvil se permite texto en varias líneas y se comprueba la anchura de la lista y del diálogo.
