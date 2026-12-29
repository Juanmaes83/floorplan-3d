# RUBIK · Relevo 17-12-2026

> **Actualización del 29/12/2026** · Punto de entrada vigente: [HANDOFF-2026-12-29](HANDOFF-2026-12-29.md). Los registros de abajo conservan el estado de su fecha.


> **Actualización del 22/12/2026** · Consulta el [estado contrastado con el código](CIERRE-13.md) y las [tareas de continuidad](CLAUDE-CONTINUIDAD.md). Los registros anteriores conservan el estado de su fecha.


Trabajo en borrador. Sin promoción, fusión de PR ni activación de servicios. Seguir SCULPT + REA + LOOP, Chromium y Playwright. Ver README.md y MOD05.md de esta carpeta.

## Ramas y archivos

- [#381](https://github.com/Juanmaes83/floorplan-3d/pull/381) codex/mod-01-04, 70bd066. [Drive tarifas](https://drive.google.com/file/d/1g2dTZ0FeiB9GX1nqCO2JBIFD1U87I10l/view). Lectura de tarifas compatibles, confirmación y recarga. Solo pintura y tabique. No es sincronización comercial ni oferta.
- [#382](https://github.com/Juanmaes83/floorplan-3d/pull/382) codex/mod-05, 2f88027. [Drive GLB](https://drive.google.com/file/d/11UOhmzEl341TzmgGmCAq3j4bzhRvahyG/view). BRIMNES cargado en A y B a tres tamaños. Faltan geometrías genéricas fieles, acabados completos y atribución de costes compartidos.
- codex/mod-06-08 parte de 2f88027. Cambios en js/mod-inspector.js, js/assistant-ui.js, js/plan-intake-ui.js, index.html y css/site-visit.css. MOD-06 ofrece medir el muro seleccionado y consultar capas. MOD-07 es un estudio de espesores de sesión con descarga JSON y lectura del núcleo de geometría existente. Falta integrar capas persistentes en el modelo, verificar curvas y salidas. MOD-08 presenta el informe de importación IFC/DXF con descarga JSON. No se implementó exportación IFC.

## Reanudación

1. Consultar SHA y CI actuales de los tres PR. #381 y #382 seguían en curso con Vercel bloqueado. La supervisión programada cubre solo esos dos. No activar ni gastar.
2. En la raíz de codex/mod-06-08 servir con python -m http.server 8168 --bind 127.0.0.1. Con Playwright disponible ejecutar node tools/mod-qa/inspect.cjs. Usar #uploadIn para DXF e IFC. #fileIn solo acepta proyectos JSON. Los informes detectaron cinco muros en cada archivo a 1440 × 900 y 390 × 844. La prueba de 844 × 390 encuentra #modWallContext en el DOM pero invisible. Inspeccionar estilos del asistente en horizontal. No forzar clic ni eliminar aserciones. Repetir y revisar las grabaciones. Todavía no hay captura REA específica de este corte.
3. Ampliar QA de MOD-01 a MOD-05 y continuar los tres prototipos. Mantener separación por rama y documentación por corte. Guardar evidencia en GitHub y Drive. Pendiente aceptación visual y móvil físico.

## LOOP horizontal · posterior a b8cc8d9

Resuelto el bloqueo de .assistant-chips en paisaje. Solo los controles contextuales se priorizan bajo el título. El primer arreglo permitía el clic automatizado pero dejaba el control bajo el formulario fijo. La segunda pasada exige elementFromPoint sobre el botón antes de cualquier desplazamiento a 844 × 390. Inspección visual satisfactoria. Los tres recorridos abren capas, medición, DXF e IFC y verifican cinco muros en cada informe. 31 regresiones correctas antes del ajuste final de posición. REA comprobó el arranque en 8168, evidencia ev_c904cdb4db21a1361e8c622229e161da69d30078ab7ecf159a3937965bb520a7.

## Estado vigente · persistencia, comparación e intercambio

Este apartado actualiza la descripción inicial. La corrección Nuance de #381 (7e8b827) pasó a #382 (e9186c8) y a esta rama. Los tres PR siguen separados.

MOD-07 guarda nombre y espesor de las capas en extensions.x-rubik-wall-layers con applyExtension, comprobación de biblioteca actual y guardado obligatorio. Se conservan las demás extensiones. Un corte horizontal continuo dibuja los límites de las capas a partir de la directriz y desplazamientos del núcleo. No representa huecos ni cambia las mallas 3D o las partidas. Ensayos de muro con curva, pendiente y hueco, JSON, espesores inválidos y versión desconocida en tests/mod-wall-layers.test.cjs.

MOD-08 muestra advertencia de IFC de varias plantas y exporta la planta desde el informe. Al reimportar un IFC de 2700 mm a través de DXF se detectó una altura de 2800 mm. El informe emite comentarios DXF 999 con la altura de arranque bajo la comprobación de integridad existente. Si cambia el archivo se ignora el dato. El exportador general conserva el contrato anterior byte a byte. El formato no representa un modelo BIM completo. El importador actual toma una planta del IFC y las curvas del DXF se segmentan.

Comprobaciones: node --test tests/g02-dxf.test.cjs tests/op07-s6-dxf.test.cjs tests/plan-intake.test.cjs tests/mod-wall-layers.test.cjs (22/22). tools/mod-qa/inspect.cjs importa DXF e IFC en los tres tamaños, guarda capas y recarga, descarga y vuelve a leer cada DXF. Compara extremos, espesor, altura, asociación del hueco al muro por índice, posición, ancho, tipo y polígonos de estancia. Los identificadores se regeneran. No acredita móvil físico ni aceptación de Preview.

## Verificación integrada del 17 de diciembre sobre e74ab7f

Base #381 7e8b827, historial #382 c24ac07 y laboratorio #383 f107812 integrados localmente en e74ab7f. Sustituye los estados anteriores de estos ensayos. Los PR siguen en revisión.

- En Chromium local pasaron history y shared en tres tamaños. Las partidas compartidas se cuentan una vez y permiten localizar todas las habitaciones afectadas. El texto se ajusta en móvil.
- En el primer servidor fallaron inspect y levels durante el arranque. Con servidor local concurrente, cola 128 y MOD_URL apuntando a la misma compilación en 8188, terminaron con código 0 levels, inspect, eight, geometry, wall, pick, external y record. Se conservan los primeros errores. Grabación de cortes en anchos 1440, 390 y 844. REA completó ejemplo, diseño, asistente, Preguntar y cierre.
- El asistente horizontal mantiene las acciones táctiles accesibles a 844 × 390. En el simulador Nuance se espera la respuesta de la llamada concreta. El timeout móvil original de CI no se reprodujo localmente.
- Regresión conjunta anterior a integrar c24ac07 sobre f107812 con 118 pruebas superadas. No equivale al conjunto completo de Actions.
- Pendientes de aceptación final la CI de cada SHA, Vercel y móvil físico. Alcance limitado a los casos ensayados de catálogo y fidelidad visual. No se acreditan despiece y precios 3D por capa ni intercambio IFC completo multiplanta.

## Tabletas táctiles · rama de integración #383 desde 760ce05

MOD_TABLET=1 añade una ejecución independiente de 768 × 1024 y 960 × 600. MOD_URL apunta al servidor de la rama. En levels se bloqueó un cambio al fallar la persistencia, se aisló la otra planta y se restauraron tres muros. En eight se comprobó el filtro 8 → 5 → 8 y la tarifa de catálogo. En record tablet se inspeccionaron los tres planos y sus inversas en ambos tamaños, el CSV y el selector de 14 opciones. La barra de herramientas aún ocupa espacio en horizontal. history y history --shared pasaron como línea base de comparación. Emulación Chromium. El recorrido de trazado con ratón sigue siendo de escritorio.

## MOD-05 · Pavimentos en comparación

Cada revisión genera las texturas de sus pavimentos predefinidos a escala métrica con la función del visor. Las cachés se aíslan por revisión y se liberan con la escena. Los materiales sin patrón admitido conservan el color base. history y history --shared pasaron a 1440, 390, 844, 768 y 960 px con un GLB y pavimento texturado en cada alternativa. Pendientes las texturas externas y los modelos genéricos.

## MOD-06 a 08 · segundo ciclo 17/12/2026

Rama codex/mod-06-08, PR #383. [Pruebas anteriores y parche MOD-01 a 05](https://drive.google.com/file/d/13EKJgER8EUyXd7OJ4Juc41mY7ZDnUirb/view). Esta rama reúne los tres cortes para validar la combinación sin alterar las dos anteriores.

- 06. Seleccionar una estancia y abrir el asistente ofrece medir sus paredes en Cantidades. El ensayo comprueba la identidad de la estancia y filas visibles.
- 07. El inspector y su JSON indican volumen estimado por capa a partir de la cara neta, descontados los huecos según el núcleo. Sin ajustes de radios o encuentros. Se omite si faltan mediciones o el espesor es incoherente. Sin imputación automática al presupuesto.
- 08. Se elige una cota IFC antes de crear proyecto. Agrupación geométrica de arranques en bandas redondeadas de 500 mm. Los desniveles pueden dividir una planta. No interpreta la jerarquía IfcBuildingStorey. Revisar huecos y espacios próximos a límites. Sin exportación IFC ni importación simultánea de varias plantas.
- REA ev_4816c220ff93532c97cdf408a9730117fd479e73d2f8a779dc3058b9f7d71878 en 8197. Playwright inspect.cjs con MOD_TABLET=1 y luego 0 en Chromium. El primer intento encontró una carrera al cerrar el informe y al leer el anterior. Se espera desmontaje y cambio de proyecto. Pasaron 768, 960, 1440, 390 y 844. IFC y DXF de prueba reales, segundo nivel simulado tras extracción, cancelar mantiene el proyecto y elegir 3 m devuelve cinco muros. Pruebas node --test de g02-dxf, op07-s6-dxf, plan-intake y mod-wall-layers, 24/24.
- Pendiente de CI y pruebas físicas. Siguiente corte técnico de Codex dedicado a geometría 3D de capas y casos de intercambio con modelos externos. Juanma conserva la aceptación visual.
