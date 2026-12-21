# Presupuestar · auditoría inicial · 21 de diciembre

Proyecto de ejemplo. Chromium en 390×844, 844×390 y 1440×900. Los 18 controles visibles en cada sesión respondieron sin errores de ejecución ni desbordamiento horizontal del documento o diálogo. Se incluyen navegación, desplegables y categorías. No se han completado 54 expedientes comerciales.

|ID|Evidencia|Propuesta|
|---|---|---|
|PRE-01 P0|Solicitar oferta abre RubikSiteVisit.open('report'). Sin visita muestra inventario vacío y Añadir elemento. La solicitud agrupada está en Presupuesto → Proveedores y ofertas.|Ofrecer directamente solicitar por partidas o iniciar visita, explicar requisitos y volver al borrador.|
|PRE-02 P1|A 390 px el resumen ocupa la primera pantalla. En el ejemplo hay 11 partidas sin precio y el acceso de edición queda abajo.|Acciones visibles para completar precios y revisar partidas.|
|PRE-03 P1|Ver cantidades, superficies y productos por zona abren tres destinos distintos.|Vincular desde cada cantidad a estancia, origen, partida y vuelta a la misma fila.|
|PRE-04 P1|Abrir presupuesto en 844×390 muestra explicación, IVA y desplegables antes que las partidas.|Cabecera compacta con total provisional, pendientes y salto a partidas.|
|PRE-05 P1|El acceso a precios de referencia y la carga de base BC3 están separados. Al pulsar figura como estado.|Mostrar base activa, fecha y unidad. Unir buscar, comparar, aplicar y deshacer con confirmación.|
|PRE-06 P1|En solicitud agrupada a 390 px los nombres se parten en varias líneas y las cantidades muestran hasta cinco decimales.|Fila completa seleccionable, nombre y cantidad alineados. Redondear solo presentación, conservar precisión exportada.|
|PRE-07 P1|Crear plan de obra y Buscar precios aparecen después de cinco grupos de fases y el buscador global en el orden de navegación.|Priorizar las tareas económicas, dejando el catálogo general como acceso secundario.|
|PRE-08 P2|El 25 % equivale a una de cuatro piezas listas. No indica el porcentaje del coste ya valorado.|Separar progreso de tareas, cobertura de precios y alcance del importe.|
|PRE-09 P2|Hay enlaces de vuelta a fichas, detalles técnicos de fuentes y ayuda de estados.|Volver a la fila y conservar filtros, indicar origen por partida.|
|PRE-10 P1|El presupuesto ofrece exportación CSV, JSON y BC3. El dossier y el informe de visita pertenecen a otros recorridos.|Resumen de preparación para entregar, exclusiones y avisos antes de exportar.|

## Alcance

Ejecutar node tools/mod-qa/budget-audit.cjs y node tools/mod-qa/budget-details.cjs. Incluye la apertura de BC3, proveedores y precio de catálogo. Los 102 ensayos de presupuesto, catálogo, BC3 y visita corresponden a budget-core, budget-draft, budget-ui.browser, c03-presupuestar-bc3.browser, bc3-comparar-aplicar.browser, catalog-budget-core, site-visit y site-visit.browser. No se enviaron ofertas. Pendiente el recorrido integrado con varios proveedores, plazos, exclusiones e impuestos, revisión de importaciones reales, vuelta entre fases con estado y dispositivos físicos. Estas propuestas no modifican Presupuestar.
