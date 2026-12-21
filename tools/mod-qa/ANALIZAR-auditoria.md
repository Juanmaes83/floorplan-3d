# RUBIK · Auditoría de Analizar y seguimiento de Diseñar

21 de diciembre de 2026 · Base 8e09344 · PR 384

## SCULPT, REA y LOOP

Proyecto de ejemplo, Chromium, contextos aislados con ratón a 1440×900 y táctiles a 390×844 y 844×390. Inventario de la superficie profesional y contraste con js/professional-workspace-ui.js. El recorrido abre cada acción desde una sesión nueva. 45 aperturas locales con el servidor Node del kit UX07. No implican 45 procesos completos. Reproducir con node tools/mod-qa/analyze-loop.cjs y Playwright disponible. ANA_DIR cambia la carpeta de evidencias y MOD_URL permite contrastar una Preview.

## Diseñar

- DIS-08. En pruebas concurrentes con el servidor Python de desarrollo se perdieron scripts distintos incluso a 1440 px. No se demostró una causa ligada al ancho. Se separó el aviso de inicio de los problemas del almacén, con instrucciones de recuperación. Pruebas de demora, módulo vacío, interrupción a 960 px y arranque normal. La causa de transporte sigue abierta.
- El controlador de clics de inicio ocultaba el objeto gate en P.session en el origen de prueba F0.2b. La traza de adjuntar PDF mostró gate.check is not a function. Se renombró el controlador sin relajar la validación. La batería pasó de 27/31 a 31/31. No se ha demostrado el mismo fallo en producción.
- DIS-10. El tamaño de render sigue el contenedor 3D. Espacio reservado arriba en vertical y a la derecha en horizontal. Capas de contexto se retira temporalmente. Comprobación geométrica de separación en X, Y y Z a 390 y 844. El recorrido pasó en los cinco tamaños con el servidor del kit.
- DIS-12. Pendiente aceptación física iOS y Android, sin equivalencia con emulación. No se acredita CI global.

## Analizar · inventario y propuestas

|ID|Acción observada y resultado|Propuesta|
|---|---|---|
|ANA-01|Volver a Diseñar cierra el área. Al entrar en el inspector desde Analizar se pierde el contexto de la tarjeta.|Volver a la comprobación con el desplazamiento y elemento previos.|
|ANA-02|Informe de orientación y emplazamiento abre siteReportDialog incluso sin configurar norte y parcela. Botón de 40 px.|Destacar datos ausentes y enlazar su configuración. Igualar los 44 px de las demás acciones.|
|ANA-03|Revisar superficies abre la ficha imprimible. La primera acción de la tarjeta queda bajo el pliegue a 390×844.|Resumen compacto, acceso a cada bloque y vista previa del plano ampliable.|
|ANA-04|Estancias y pavimentos abre el inspector general.|Seleccionar una fila y resaltar la estancia en el plano conservando su ficha.|
|ANA-05|Calibración abre herramientas de trazado y escala. A 390 px el inspector cubre casi todo el plano.|Secuencia guiada con dos puntos, distancia y comprobación, plegado al marcar.|
|ANA-06|Medir sobre plano PDF abre el diálogo. Fallaba el guardado en sesión avanzada, corregido.|Separar errores de adjunto, validación y almacenamiento. Mostrar hoja, escala y revisión activas.|
|ANA-07|Revisar visita abre el inventario vacío del ejemplo.|Mostrar número de notas y distinguir iniciar de continuar antes de entrar.|
|ANA-08|Comprobar el plano abre puertas, alturas y retranqueo. Hay acceso a emplazamiento cuando falta parcela.|Resumen de incidencias por gravedad, filtro por estancia y retorno desde plano.|
|ANA-09|Configurar orientación abre solarDialog.|Identificar norte, ubicación y zona horaria como requisitos compartidos.|
|ANA-10|Ver estudio solar ejecuta el mismo FloorPlanSolarUI.open() que ANA-09.|Con datos válidos abrir directamente el estudio 3D. Sin ellos ofrecer configurar y continuar.|
|ANA-11|Sol directo por estancia indica que faltan datos, sin enlace directo en el aviso.|Configurar y volver conservando fecha. Mostrar resultados por estancia en plano.|
|ANA-12|Emplazamiento abre contexto territorial. Cargar la parcela y colocar el edificio son pasos distintos.|Guía de parcela, colocación, ortofoto y terreno con estados independientes.|
|ANA-13|Revisar exterior salta al visor 3D.|Identificar fachada activa y ofrecer retorno al resumen con una decisión explícita.|
|ANA-14|Petos y propiedades abre el panel en 2D aunque el propio texto indica que el efecto se ve en Exterior.|Abrir con vista exterior y previsualizar la altura junto al campo.|
|ANA-15|Marcar revisión completada sube de 0 a 1 de 4 desde una sesión nueva sin abrir Exterior.|Distinguir declaración manual de inspección visual. Mostrar alcance y fecha, mantener posibilidad de desmarcar.|

## Cobertura y límites

Regresión local con node --test sobre las tres suites presupuestar-analizar y solar, parcel, pdf-measurements y territory-integration. Incluye proyecto, guardado, cálculos, PDF, restauración solar, exportación y contexto territorial. Pendientes las combinaciones exhaustivas de datos reales, proveedores externos y revisión humana en dispositivo. El porcentaje actual cuenta comprobaciones terminadas. Dos iniciadas de cuatro pueden mostrar 0 %. Conviene rotular ambos números y destacar la siguiente acción. Las mejoras ANA son propuestas de auditoría.
