# Relevo de Claude Code 3 · cierre de rodaje A-06

4 de diciembre de 2026 · Juanmaes83/floorplan-3d

Juanma aprobó las muestras de **Pieza a pieza** y **Maqueta abierta**, y revisó y aprobó el MP4 largo de **Desde el paisaje**. Codex se ocupa del encaje con master, de la revisión G7 y de tramitar la integración sobre el SHA autorizado. La [candidata de Paisaje](https://github.com/Juanmaes83/floorplan-3d/commit/d189d76859582e01f8da08254ab1a6b178efb050) ya está en [CI](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47370641788). El orden de abajo actualiza para este relevo el [orden de integración del Documento Maestro](../../ESTADO-MAESTRO-RUBIK-SOTA.md#orden-de-integraci%C3%B3n-y-cierre-del-mvp).

## 1. Rodar Pieza a pieza

- Partir de la rama **claude/pieza-a-pieza-relevo**, commit **0604df9112a0be7d76781cd01aa8103088ab2bd4**, en un worktree y una rama propios para el render final.
- Leer el [paso 16 sobre el ZIP y los lanzadores](https://github.com/Juanmaes83/floorplan-3d/blob/0604df9112a0be7d76781cd01aa8103088ab2bd4/docs/qa/pelicula-efectos/pasos/16-lanzador-windows-codigo/README.md) y el [paso 15 con la muestra aprobada](https://github.com/Juanmaes83/floorplan-3d/tree/34b309869ee7783c0e07bf64061ed5e8c34d8058/docs/qa/pelicula-efectos/pasos/15-pieza-muestra-corregida/).
- Codex comprobó el ZIP Windows de ese SHA, las huellas de ambos lanzadores y los registros del lote. El fallo real de FFmpeg con código −13 produjo el diagnóstico, sin anuncio de éxito. El montaje posterior recuperó el MP4 H.264 de 216 fotogramas, con los 216 PNG conservados.
- Exportar un ZIP nuevo desde **Entregar → Vídeo → Pieza a pieza → Escena para Blender**, con perfil de entrega 1440p. Comprobar kit, lanzadores, guion y revisión antes de iniciar. Generar el MP4 completo, 24 s y 576 fotogramas a 24 fps. Verificar los tres relevos, incluido mobiliario, y el orden encaje → retirada de guía, donde exista → rótulo de confirmación.

## 2. Rodar Maqueta abierta

- Comenzar el segundo render al terminar el primero. Partir de la rama **claude/maqueta-abierta-camara**, commit **9ded022862c25c8505179f464ff5b8641a9cdb80**, en su propio worktree y rama.
- Leer la [comparación de cámara aprobada y sus medidas](https://github.com/Juanmaes83/floorplan-3d/blob/9ded022862c25c8505179f464ff5b8641a9cdb80/docs/qa/pelicula-efectos/maqueta-abierta/02-ajuste-camara/README.md). Exportar un ZIP nuevo del efecto desde Entregar con el mismo perfil de entrega. Verificar kit, guion y revisión. Rodar el MP4 completo, 30 s y 720 fotogramas a 24 fps. Acreditar planta legible, descenso continuo, ausencia del giro brusco, giro máximo de 1,5° por fotograma y destino en el Salón a 1,4 m. Revisar la oclusión de entrada frente a la muestra aceptada.

## Entrega para revisión de Codex

Un informe por película con SHA y árbol, ZIP/revisión, huellas del kit, guion y MP4, comandos, entorno, tiempos, decodificación completa, número de fotogramas y revisión de fotogramas críticos. Adjuntar las hojas de contactos y un enlace de revisión del MP4 con la visibilidad autorizada. Mantener el kit aprobado de cada efecto y usar recursos sintéticos o autorizados. Si falta capacidad para 1440p en el entorno disponible, indicar el bloqueo y preservar el punto de reanudación. Los dos rodajes se hacen en serie y separan su evidencia de cualquier cambio de producto. Codex coordina su cruce con los demás flujos de Entregar.

## Siguiente comprobación · OpenTakeoff

La [validación de campo existente](../opentakeoff-campo/README.md) acredita PDF, medición, trazabilidad y suministro por rollo. El pedido de Nebraska acredita longitud, ancho y unidad de suministro; queda pendiente la lista de cortes de un pavimento. Tras poner en marcha el rodaje o si queda bloqueado, buscar un expediente público o autorizado con ancho y longitud de stock, piezas identificadas y sus dimensiones, orientación, márgenes y repetición cuando apliquen. Registrar qué cantidades vienen del expediente y cuáles se introdujeron como supuestos.

Con un expediente suficiente, probar el recorrido de [Plan de cortes de rollo](../roll-plan/README.md) sobre el master vigente. Comparar piezas, posición, compra y merma frente a la referencia y comprobar el JSON tras recargar. Si falta información material, dejar constancia del documento exacto que falta. Esta tarea es de validación del módulo integrado.
