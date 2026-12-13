# RUBIK SOTA · Auditoría SCULPT de ocho repositorios

Guía de implementación y relevo · 11 de diciembre de 2026

Base de producto `426bbeccf33149e922164e43323ff12b64bc6da5`, árbol `8b1c63f39eb751e972ef9bc19596c026f4262e15`. Este expediente desarrolla el encargo de la [cola del Documento Maestro](../ESTADO-MAESTRO-RUBIK-SOTA.md#cola-sculpt-de-presentación-render-y-bim).

## Qué debe mejorar y qué merece entrar primero

El profesional debe poder presentar una vivienda comprensible y entregar imágenes en las que el cliente pueda elegir un acabado con confianza. Cada resultado debe conservar la estancia, la versión del proyecto, la cámara y los materiales aprobados. El cliente recibe una presentación o un entregable listo para revisar. El editor profesional y su proyecto son la fuente de las medidas y la geometría.

1. Presentación 3D · Preparar «Del plano a la vivienda» reutilizando la historia existente. Beneficio inmediato con poco acoplamiento externo. Usar las recetas de 3D Viz Pro Max y la verificación visual de Linegel como referencias de implementación.

2. Material board → Render · Asegurar la fidelidad de los materiales desde la escena real hasta una imagen entregable. Reutilizar OP-10, usar solo el preflight y el ciclo de vida de OpenPlan3D como donantes de comportamiento y evaluar madera procedural como recurso opcional.

3. Render → Captura · Con el transporte de materiales validado, comparar una captura WebGL de RUBIK con trazado progresivo en un laboratorio. La decisión depende de calidad, tiempo, memoria y cobertura. Una prueba positiva habilita evaluar una «Captura de alta calidad».

4. Asistente e IFC · Dos pruebas condicionadas y separadas. Aedifex aporta un patrón de propuesta, y That Open aporta inspección del original BIM. Cada una debe demostrar una carencia del flujo existente antes de abrir un corte de producto.

WebGPU es una opción de implementación del laboratorio. El trabajo vigente de P12 «Generar y entregar la película desde RUBIK» mantiene su propia cola. Un PNG progresivo no acredita un MP4, una escena editable, un panorama 360° ni el mismo comportamiento en móvil.

## Cómo se aplica SCULPT en este encargo

Aplicar SOURCE → ISOLATE → CLASSIFY → SCULPT → NORMALIZE → TEST → PREVIEW → HUMAN REVIEW → MERGE. Cruzar primero cada pieza con la cartera y el relevo existente. Los nombres de esta guía son descripciones del trabajo. Si no hay correspondencia en el maestro, registrar «Pendiente de decisión». [Metodología y cartera](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/docs/product/sculpt-metodologia-y-cartera-2026-11-10.md) · [Protocolo de transferencia](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/docs/sculpt/SCULPT-GIT-TRANSFER-v1.md).

**SOURCE e ISOLATE ·** Fijar repositorio, SHA, rutas, licencia por archivo y dependencias. Reutilizar el material ya aislado. Si se selecciona una copia, registrar el Git blob SHA, ambos paths y SHA-256 cuando se calcule, guardar licencias y pruebas junto al donante y mantener los originales inmutables en upstream dentro del laboratorio. Usar una única rama de trabajo y comprobar las ramas abiertas antes del primer cambio.

**CLASSIFY ·** KEEP conserva el comportamiento que se verifica. GENERALISE lo adapta a nuestros datos y contratos. OPTIONALISE lo deja como módulo o modo optativo. REPLACE usa la autoridad que RUBIK ya tiene para esa responsabilidad. REMOVE excluye del corte las partes ajenas al problema. Las etiquetas de las ocho fichas son recomendaciones de auditoría. El manifiesto de ejecución las confirma por archivo.

**SCULPT y NORMALIZE ·** Antes de copiar, reproducir el caso original de la familia seleccionada o documentar por qué queda pendiente. Montar la variante aislada con fixtures de RUBIK. Usar los IDs, unidades, persistencia, revisiones y traducciones existentes. El adaptador solo transforma un resultado autorizado y sabe qué hacer ante datos ausentes o incompletos.

**TEST y PREVIEW ·** Comparar base y candidata con el mismo proyecto y la misma intención. Registrar comandos, casos, artefactos, métricas, resultados y límites. Publicar una Preview del SHA candidato con la ruta exacta de usuario. REVIEW y MERGE se deciden con esa evidencia. La autorización de producción es independiente.

## Hallazgo de código que cambia el orden

RUBIK ya tiene el puente de OP-10 y la captura de la escena observada. El exportador recoge indicadores hasMap y hasNormalMap y genera factores PBR de color, metal y rugosidad. Los materiales texturizados salen hoy como referencia de color. En el escritor auditado no se emite TEXCOORD_0 para transportar esas texturas. Material board sí sabe qué material está asignado y qué muestra puede enseñar. El render de alta calidad debe partir de un transporte reproducible de UV y recursos, o declarar dónde conserva solo el color. [Captura y escritor GLB](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/js/scene-capture-core.js) · [Salida Escena para Blender](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/js/scene-export-ui.js) · [Material board](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/js/moodboard-core.js) · [Evidencia OP-10](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/labs/sculpt/op-10/HANDOFF.md).

La primera entrega técnica debe poder leer, desde el laboratorio, dos variantes del suelo de la misma escena. Al elegir A o B, comprobar cámara, revisión, escala y material. El presupuesto, el modelo y los archivos previos deben conservar sus huellas. Para los casos sin mapas se debe registrar una razón y poder usar la captura actual.

## Las ocho piedras de la auditoría

### 1. Three.js · Encapsular la compatibilidad del laboratorio

GENERALISE / OPTIONALISE. Revisé WebGPURenderer, el renderer común y el ejemplo GLTF. El primero selecciona backend y admite forceWebGL. Esa compatibilidad de Three.js es distinta de la que exige un path tracer WebGPU. Conservaría la carga GLB y el ciclo de vida como referencia. [Selección del backend](https://github.com/mrdoob/three.js/blob/30aceff835ce30a822a60f19ccd507bd10170470/src/renderers/webgpu/WebGPURenderer.js) · [Ejemplo GLTF](https://github.com/mrdoob/three.js/blob/30aceff835ce30a822a60f19ccd507bd10170470/examples/webgpu_loader_gltf.html).

**Implementación propuesta ·** En el laboratorio de Render, cargar una sola versión moderna de Three.js y el trazador juntos, de forma dinámica. Pasar una escena serializada y la pose, nunca objetos del visor WebGL r160. JSON o GLB es la frontera. El componente de captura existente sigue siendo dueño de cámara y revisión. Si falla la inicialización, la interfaz muestra «Captura del modelo» y permite continuar por ese camino. Al cerrar, cancelar el bucle y liberar recursos. [Versión instalada en RUBIK](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/vendor/three/manifest.json).

**Criterio ·** Escribir una prueba de adaptador GPU ausente o dispositivo perdido, otra de cierre durante la carga y un ciclo repetido de apertura y cierre. Verificar que abre el editor y conserva tanto la cámara como la selección, y que la versión de producción no descarga el motor experimental en la entrada normal. Evitar el salto masivo de versión del editor.

### 2. 3D Viz Pro Max · Hacer legible la secuencia del proyecto

GENERALISE como referencia de guion y QA. La receta courtyard-house-cutaway define prioridades visuales y controles, y declara su geometría de ejemplo sin prueba de runtime. Capture.py y viewer-contract.js muestran un patrón para fijar la cámara, esperar una escena lista e inspeccionar fotogramas. construction-sequence-playback sí diferencia tareas dependientes y estados de elementos. Esa semántica correspondería a Construir → Evolución, donde RUBIK ya trata capas, temporales y demoliciones. [Receta de vivienda seccionada](https://github.com/viettranx/3dviz-pro-max/blob/d077e0e68915c25be8e71d74684d3144fd1c2aca/skills/3dviz-pro-max/data/recipes/courtyard-house-cutaway.json) · [Receta de planificación 4D](https://github.com/viettranx/3dviz-pro-max/blob/d077e0e68915c25be8e71d74684d3144fd1c2aca/skills/3dviz-pro-max/data/recipes/construction-sequence-playback.json) · [Arnés de cámara y captura](https://github.com/viettranx/3dviz-pro-max/blob/d077e0e68915c25be8e71d74684d3144fd1c2aca/skills/3dviz-pro-max/templates/kits/_harness/viewer-contract.js).

**Implementación propuesta ·** En Presentación 3D, probar una secuencia «Del plano a la vivienda» aprovechando plan-reveal, la vista de conjunto y room-descent o living-drawing según la ruta existente. Unificarlo en la selección de escena que ya entiende el profesional. Caso inicial con vivienda de ejemplo. Para el cliente, cada parada explica una única cosa: distribución, volumen y estancia. Si falta una estancia seleccionada, ofrecer la vista general. Usar la política actual de movimiento reducido. [Escenas y tiempos de RUBIK](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/js/presentation-story-core.js) · [Estados reales del 4D](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/js/construction-visual-state.js).

**Criterio ·** Ver la secuencia completa, saltar al final y volver al inicio en escritorio y móvil. El mismo punto del guion conserva encuadre y fase. Entre escenas, comprobar huella del proyecto y ausencia de materiales, luces y recortes remanentes. Para 4D, aplicar la idea de oráculos en límites de fecha solo si aparece una carencia real. Los intervalos diarios de RUBIK mandan. P12 Pieza a pieza se comunica como montaje visual, sin atribuirle calendario de obra.

### 3. Linegel · Comprobar cada afirmación visual con un oráculo

KEEP como pauta de verificación. En visual-validation se pide evidencia directa por afirmación y fotogramas de inicio, cambio, reposo y reinicio. Cámara exige que el primer update al devolver el control preserve pose y objetivo. Fallbacks exige declarar qué capacidad se conserva o se degrada. Aplicaría estos contratos de verificación al arnés que ya usa RUBIK. [Validación visual](https://github.com/linegel/threejs-complete-set-of-skill/blob/e3c9563a070b214aa73b84d1ea6026c9ec4db6cb/skills/threejs-visual-validation/SKILL.md) · [Transferencia de cámara](https://github.com/linegel/threejs-complete-set-of-skill/blob/e3c9563a070b214aa73b84d1ea6026c9ec4db6cb/skills/threejs-camera-controls-and-rigs/SKILL.md) · [Degradación de capacidad](https://github.com/linegel/threejs-complete-set-of-skill/blob/e3c9563a070b214aa73b84d1ea6026c9ec4db6cb/skills/threejs-compatibility-fallbacks/SKILL.md).

**Implementación propuesta ·** En las pruebas de Dibujo vivo, Panel y Render, conservar dos imágenes por fase cuando proceda: captura completa que prueba la interfaz y medición de escena sin la barra. Registrar pose, campo de visión, parada y estado del motor. El cambio de cámara debe invalidar el render anterior. En configuraciones incompatibles, devolver una razón verificable y mantener la captura base. Empezar por las pruebas existentes antes de crear otro arnés. [Panel de Presentación](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/tests/presentacion-panel.browser.test.cjs) · [Dibujo vivo](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/tests/presentation-living-drawing.browser.test.cjs).

**Criterio ·** Tres afirmaciones con pruebas distinguibles. El cliente ve el material declarado, la primera interacción tras devolver el control no desplaza la cámara y cerrar libera el contexto. Una captura bonita solo prueba lo visible en ese fotograma. Registrar NO EJECUTADO cuando falte la prueba de movimiento, dispositivo o navegación.

### 4. TSL Textures · Un acabado procedural portátil, a escala

GENERALISE. processedWood usa posición, escala exponencial, ángulo, semilla y ruido. Marble usa otra función procedural. Roman paving produce un patrón con fase y profundidad propios. Empezaría por una variante de madera genérica, con un tablero de contraste. Evaluar primero la textura del catálogo RUBIK en los dos acabados base y activar la procedural como comparación opcional. [Madera procesada](https://github.com/boytchev/tsl-textures/blob/a7d5da1bb69a27df1f0d9f47cbe428e79d13a1c6/src/processed-wood.js) · [Ruido compartido](https://github.com/boytchev/tsl-textures/blob/a7d5da1bb69a27df1f0d9f47cbe428e79d13a1c6/src/tsl-utils.js) · [Mármol](https://github.com/boytchev/tsl-textures/blob/a7d5da1bb69a27df1f0d9f47cbe428e79d13a1c6/src/marble.js).

**Implementación propuesta ·** En el laboratorio, generar mapas reutilizables con tamaño del módulo en metros, orientación y semilla declaradas. Validar que la textura se repite sin costuras y que la escala de la veta se conserva. Registrar baseColor en sRGB y, si se generan mapas válidos, roughness y normal como datos lineales. La tarjeta Material board se vincula al material de RUBIK. Etiquetar «Acabado genérico» cuando no exista referencia de producto. Los ajustes comerciales los aporta el catálogo o el profesional. [Modelo del Material board](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/js/moodboard-core.js).

**Criterio ·** Una planta, mismo suelo y cámara, dos salidas donde se distingue cada acabado y coincide la escala. Comprobar orientación en ambas caras de una unión, persistencia al recargar la comparación, ausencia de textura externa y salida controlada si un mapa falta. Los archivos generados necesitan procedencia y huellas. Si no se logra una baldosa repetible, conservar solo una muestra o cancelar la variante.

### 5. three-gpu-pathtracer · Probar calidad medible en una imagen fija

OPTIONALISE. El código expone setScene, updateCamera, updateMaterials, renderSample, reset y dispose. GLTFShadingModel tiene su propio modelo de materiales. La versión fijada 0.0.31 declara Three.js ≥0.187.0 y three-mesh-bvh ≥0.10.1. La vía WebGPU requiere calificación propia y fijar las dos dependencias. El Render Lab del donante 6 documenta una referencia diferente, 0.0.24 con WebGL 2. Mantener ambas líneas comparativas identificadas. [Ciclo de render](https://github.com/gkjohnson/three-gpu-pathtracer/blob/398074a75a0c3ea91d87579c518eb99082c49d4b/src/webgpu/WebGPUPathTracer.js) · [Modelo de materiales](https://github.com/gkjohnson/three-gpu-pathtracer/blob/398074a75a0c3ea91d87579c518eb99082c49d4b/src/webgpu/shadingModels/GLTFShadingModel.js) · [Dependencias](https://github.com/gkjohnson/three-gpu-pathtracer/blob/398074a75a0c3ea91d87579c518eb99082c49d4b/package.json).

**Implementación propuesta ·** Piloto aislado de «Captura de alta calidad» en Render. Una vez cargada la escena observada, limitar trabajo por muestra y detenerlo al ocultar el visor, cancelar, cerrar o cambiar de revisión. Registrar tiempo hasta la primera imagen útil y el PNG final, tamaño, muestras y errores. La salida N debe heredar la cámara, revisión e ID de estancia del origen. Probar primero luz diurna en el salón y un segundo fixture con vidrio y oclusión. [Captura existente](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/js/render-flow-ui.js).

**Criterio ·** A/B con `Captura del modelo` a la misma resolución y encuadre. Confirmar que límites del modelo, huecos, posición del mobiliario y escala de acabados coinciden. Medir GPU y CPU declaradas, latencia, memoria estimada disponible por navegador, peso y cancelación. Si una cámara nueva no reinicia acumulación, aparecen materiales mezclados, el lienzo pierde contexto o falta compatibilidad, la candidata no avanza a producto. No trasladar el trazador a P12 como consecuencia de una buena imagen fija.

### 6. openPlan3D · Tomar preflight y ciclo de vida, reutilizar OP-10

KEEP del trabajo propio ya realizado, GENERALISE del donante nuevo. portableRenderScene recorre geometría visible, transforma centímetros a metros y rechaza mallas instanciadas o animadas. RUBIK ya tiene tratamiento de instancias y multimaterial en OP-10. El nuevo valor está en validateLocalGLB y createViewer. El preflight revisa cabecera, tamaño, JSON, URI externas y vértices antes de montar. El visor reinicia muestras al mover cámara y libera materiales, ImageBitmap y texturas. Sus límites son un punto de comparación de laboratorio. [Exportador portátil](https://github.com/laanlabs/openPlan3D/blob/05e792bdbb378dd32e9fbe024636d8cea7a7d13d/src/lib/utils/portableRenderScene.ts) · [Validador GLB](https://github.com/laanlabs/openPlan3D/blob/05e792bdbb378dd32e9fbe024636d8cea7a7d13d/src/lib/renderLab/glb.ts) · [Ciclo de vida del visor](https://github.com/laanlabs/openPlan3D/blob/05e792bdbb378dd32e9fbe024636d8cea7a7d13d/src/lib/renderLab/viewer.ts) · [Reutilización DXF ya registrada](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/vendor/g02-dxf/README.md).

**Implementación propuesta ·** En Crear captura de alta calidad, aceptar primero solo la escena de prueba generada por RUBIK y un GLB autónomo local en el laboratorio. Reutilizar captura, IDs, límites y eje vertical de RUBIK. Preservar grupos de materiales, instancias, unidades en metros y cámara RUBIK_camera. Resolver mapas autorizados en la frontera serializada. Versionar cualquier ampliación solo cuando haya contrato y pruebas. Evitar cambiar el ZIP vigente hasta probar sus consumidores. [Contrato de escena de RUBIK](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/js/scene-capture-core.js).

**Criterio ·** GLB truncado, JSON fuera de límites, acceso externo y fixture sobredimensionado fallan con mensaje y sin descargar recursos. Archivo válido reabre dos veces con idéntica geometría y materiales. La salida anterior permanece legible en Blender y prueba de exportación. Mantener la validación del donante como referencia, sin atribuirle resistencia frente a todos los archivos no confiables.

### 7. Aedifex · Propuestas acotadas con validación y revisión

GENERALISE el contrato, REPLACE el modelo y las operaciones del donante por los nuestros. design-brief separa restricciones, fuente de mobiliario y alcance. author-scene describe piezas con esquemas. batch enumera herramientas permitidas y contracts-purity prueba independencia de dependencias de ejecución. La ruta de chat confirma que el asistente tiene un backend propio. El valor para RUBIK está en encerrar la propuesta dentro de un contrato comprobable y mantener la revisión humana. [Brief y procedencia](https://github.com/TangSY/aedifex/blob/17b313069c9c5af8c5266448a4d5ff79fc6e233c/packages/core/src/agent-tools/design-brief.ts) · [Herramientas por lote](https://github.com/TangSY/aedifex/blob/17b313069c9c5af8c5266448a4d5ff79fc6e233c/packages/core/src/agent-tools/batch.ts) · [Prueba de pureza del contrato](https://github.com/TangSY/aedifex/blob/17b313069c9c5af8c5266448a4d5ff79fc6e233c/packages/core/src/agent-tools/contracts-purity.test.ts).

**Implementación propuesta ·** En el Asistente de Diseñar, empezar con una estancia existente: «Cambiar el suelo del salón y mover el sofá 20 cm». Usar materialId, objectId y milímetros de RUBIK. En el primer corte, mostrar las operaciones soportadas como propuestas individuales vinculadas a la revisión actual. Al aplicar una, recalcular la siguiente con el nuevo estado. Si se quisiera aplicar un lote de una vez, diseñar una transacción completa y comprobarla aparte. Render y Presupuesto leen el resultado confirmado. [Operaciones y revisión base](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/js/assistant-proposals-core.js).

**Criterio ·** Simular la respuesta del proveedor y probar material inexistente, unidad ambigua, mueble que invade la circulación, cambio de proyecto y cambio de revisión entre propuesta y aplicación. Nada se aplica sin confirmar. Deshacer restaura la huella y cancelar descarta el previo. Un briefing no habilita crear muros, nuevas habitaciones ni usar activos o precios sugeridos sin validación.

### 8. That Open · Consultar el IFC original antes de convertir

HOLD hasta que un caso de arquitecto justifique inspección que hoy no podamos resolver. ItemsFinder devuelve mapas por modelo que se pueden buscar por categoría, atributos y relaciones. Highlighter une selección y consulta de atributos. FragmentsManager pide un worker compatible y libera sus recursos. IfcLoader convierte a fragmentos. La piedra es la consulta por planta y selección con procedencia. RUBIK ya importa IFC localmente con web-ifc: consultar primero si el mismo parser puede resolver las propiedades requeridas. [Búsqueda por categoría y planta](https://github.com/ThatOpen/engine_components/blob/7888ed9a9f260a6a9c6f6417e00368672cfa140d/packages/core/src/fragments/ItemsFinder/example.ts) · [Selección y atributos](https://github.com/ThatOpen/engine_components/blob/7888ed9a9f260a6a9c6f6417e00368672cfa140d/packages/front/src/fragments/Highlighter/example.ts) · [Ciclo de vida de fragmentos](https://github.com/ThatOpen/engine_components/blob/7888ed9a9f260a6a9c6f6417e00368672cfa140d/packages/core/src/fragments/FragmentsManager/index.ts).

**Implementación propuesta ·** En Imaginar → Subir plano → Revisión IFC, mostrar el original en modo lectura y resaltar, por ejemplo, un hueco de la planta baja que se convertirá. Conectar datos solo con mapeo confirmado del modelo de origen y planta. Si está disponible, presentar GlobalId como procedencia. Mantener separados los IDs de fragmentos y los IDs editables de RUBIK. Si hace falta el donante, fijar worker y dependencias locales con sus licencias. [Extracción IFC actual](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/js/plan-intake.js) · [Interfaz de importación](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/js/plan-intake-ui.js).

**Criterio ·** Probar IFC2x3 e IFC4 con dos plantas y elementos homónimos. La planta activa, unidad, categoría y GlobalId coinciden con el origen en los casos disponibles. Los elementos sin conversión aparecen con motivo comprobable. Cargar otro IFC o cerrar elimina el filtro anterior y libera worker y visor. Sin enlace por identidad, mostrar el elemento solo en el original. Usar fixtures públicos o sintéticos. Publisher y flujo de publicación quedan fuera.

## Primer corte para que otra persona pueda retomarlo

Ejecutar dos ramas de trabajo solo si se asignan explícitamente distintas responsabilidades. Por defecto, un responsable por corte, una base verificada y un relevo. Los nombres de carpeta siguientes identifican laboratorios propuestos, sin asignar IDs nuevos al maestro.

### Corte 1 · Narración sobre el proyecto real de RUBIK

1. Reproducir la historia disponible con vivienda de ejemplo. Anotar revisión, vista general y estancia elegida. Guardar capturas del inicio, transición, final y regreso al control. Medir qué acción toma el profesional para encontrar el flujo hoy.

2. Montar la variante en un laboratorio aislado y reutilizar el secuenciador. Implementar los tres momentos sobre las entidades existentes. Comprobar qué ocurre si la planta está vacía, si se cambia de estancia a mitad del recorrido o si está activado movimiento reducido.

3. Aplicar los controles de Panel y Dibujo vivo. Registrar si la revisión y las superficies coinciden, si la primera acción de órbita preserva la pose y si teclado y toque permiten volver al editor. Hacer revisión humana de qué se entiende sin explicación externa. La salida del corte es un recorrido navegable de prueba con un relevo para decidir su incorporación visible.

**Pruebas de partida ·** node --test tests/presentation-story.test.cjs tests/presentation-story-living.test.cjs. Luego las suites de navegador de Panel de Presentación y Dibujo vivo con las dependencias de navegador del repositorio. La Preview debe abrir en la ruta documentada. [Historia e integración de escenas](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/tests/presentation-story-living.test.cjs).

### Corte 2 · Escena con acabados fieles

1. En un laboratorio aislado que referencia OP-10, usar la vivienda de ejemplo y guardar una evidencia inicial con la captura actual. Usar roble y nogal disponibles como primera pareja. Fijar planta, estancia, pose, FOV, proporción, luz y resolución. Registrar el ID de la variante sin grabar cambios en el proyecto activo. Fotografías privadas o proyectos reales quedan fuera del banco público.

2. Probar un adaptador de materiales al borde de la captura. Identificar caras y material por identidad de escena. Mantener el contrato de unidades y ejes. El manifiesto de prueba registra revisión, planta, estancia, cámara, variante, identificadores, dimensiones de repetición, orientación, tipo de mapa, espacio de color, hash y procedencia. Comprobar UV por triángulo, grupos de materiales e instancias. Compilar mapas nuevos solo cuando falten y se puedan distinguir de una referencia comercial.

3. Probar en este orden: color existente, GLB con mapa autorizado y procedencia, exportación PNG desde la misma cámara. Comparar variante A/B en navegador y lectura por un consumidor GLB independiente. Si más tarde se toca Escena para Blender, repetir la prueba de compatibilidad con el kit P12 e incluir un ZIP de la versión anterior como fixture. Documentar explícitamente cualquier dato descartado, convertido o aproximado.

**Pruebas de partida ·** node --test tests/scene-capture-core.test.mjs tests/moodboard.test.cjs. Después scene-export.browser.test.cjs, incluyendo GLB anterior y nuevo. Añadir una regresión que falle si el mapa desaparece, cambia la escala o cambia el color visible por tratar datos lineales como sRGB. [Pruebas del contrato GLB](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/tests/scene-capture-core.test.mjs) · [Integración de exportación](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/tests/scene-export.browser.test.cjs).

### Corte 3 · Render de alta calidad

Abrirlo solo con el transporte de acabados validado. Comparar A captura actual, B comportamiento del Render Lab de OpenPlan3D y C candidato WebGPU si el dispositivo lo soporta. Mantener idénticos el material y la geometría. Si cambia la iluminación, registrar sus parámetros y hacer también una comparación con la misma luz. Repetir varias veces con dispositivo y navegador declarados. Anotar la mediana de tiempo a primera imagen y al PNG, además de resolución, muestras, fallos y recursos liberados.

Se considera útil si la revisión humana distingue el acabado y la luz mejora sin alterar la geometría, los recursos se liberan de forma reproducible y los tiempos son aceptables para el perfil profesional que se valide. Fijar los presupuestos con la línea base y el dueño antes de aprobar el producto. Mientras tanto, el resultado es una comparación de laboratorio. No se promete fotorrealismo universal ni se añade un botón público.

### Cortes condicionados · Asistente e inspección IFC

Asistente · Ejecutar tests/assistant-ai-v2.test.cjs y los recorridos de navegador con proveedor simulado. Hacer primero la prueba de descartar o deshacer sobre una estancia existente. Decidir si agrupar operaciones aporta valor suficiente para cambiar el contrato. IFC · Empezar por tests/plan-intake.test.cjs y dos archivos públicos con planta y GlobalId conocidos. Comparar primero web-ifc existente frente a la misma consulta en That Open. Seleccionar por evidencia el adaptador más pequeño. [Contratos del Asistente](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/tests/assistant-ai-v2.test.cjs) · [Pruebas de importación](https://github.com/Juanmaes83/floorplan-3d/blob/426bbeccf33149e922164e43323ff12b64bc6da5/tests/plan-intake.test.cjs).

## Decisión de integración y relevo

Al preparar el relevo, incluir la rama, base y árbol, SHAs de donantes y candidato, licencia por archivo, lista de archivos clasificados, fixture, comandos reproducibles, resultados y enlace de Preview. Para cada prueba registrar PASS, FAIL, SKIP, NOT_RUN o BLOCKED, con el motivo. Entregar capturas completas y evidencia de escena, tamaños y huellas. Anotar quién decide la siguiente fase y cuál es el primer cambio pendiente.

Matriz mínima de navegador · Chromium escritorio y móvil emulado, orientación vertical y horizontal, movimiento reducido y retorno al editor. Las pruebas que dependen de WebGPU requieren una GPU compatible y una comprobación separada del modo de respaldo. Declarar equipo real, software o emulación. Añadir máquinas o navegadores según el alcance previsto del producto.

**Bloquean la integración ·** Revisión o proyecto cambiado por una acción de solo lectura, pérdida de materiales sin indicación, archivos antiguos que dejan de abrir, falta de propiedad o procedencia de un recurso, salida que no coincide con lo que se aprueba, fuga al cerrar o una función ofrecida a un dispositivo que no puede completarla.

La revisión humana valida dos perspectivas. El profesional puede preparar, revisar y rehacer la salida sin perder el contexto. El receptor puede leer qué está viendo y decidir entre las opciones entregadas. Cualquier decisión de integración, publicación comercial, gasto o promoción de Producción pasa por su autorización correspondiente.

## Evidencia de esta auditoría

Ocho árboles de Git inspeccionados y fijados por SHA. Se leyeron rutas de implementación, contratos, ejemplos y tests seleccionados. Se contrastaron con código y laboratorios de RUBIK. Se comprobó el master remoto. No se ejecutó código de los donantes ni se hicieron capturas de las mejoras propuestas.

**Comprobación de regresión de RUBIK ·** 97 de 98 casos pasaron en el checkout Windows. AG-0 compara bytes exactos y falló con los JSON Schema convertidos a CRLF en el checkout. El generador --check pasó sobre los objetos Git exactos recuperados en un directorio temporal. La auditoría no cambia este comportamiento ni acredita una nueva candidata.

Licencias de los repositorios según sus metadatos de origen. Antes de extraer una pieza, verificar LICENSE y avisos para sus archivos y dependencias. El repositorio `web-ifc` presente en RUBIK lleva MPL-2.0. El uso de código de una herramienta no acredita derechos sobre modelos, planos, tipografías, texturas o fotografías.

1. [mrdoob/three.js](https://github.com/mrdoob/three.js/tree/30aceff835ce30a822a60f19ccd507bd10170470) · 30aceff835ce30a822a60f19ccd507bd10170470 · MIT.

2. [viettranx/3dviz-pro-max](https://github.com/viettranx/3dviz-pro-max/tree/d077e0e68915c25be8e71d74684d3144fd1c2aca) · d077e0e68915c25be8e71d74684d3144fd1c2aca · MIT.

3. [linegel/threejs-complete-set-of-skill](https://github.com/linegel/threejs-complete-set-of-skill/tree/e3c9563a070b214aa73b84d1ea6026c9ec4db6cb) · e3c9563a070b214aa73b84d1ea6026c9ec4db6cb · ISC.

4. [boytchev/tsl-textures](https://github.com/boytchev/tsl-textures/tree/a7d5da1bb69a27df1f0d9f47cbe428e79d13a1c6) · a7d5da1bb69a27df1f0d9f47cbe428e79d13a1c6 · MIT.

5. [gkjohnson/three-gpu-pathtracer](https://github.com/gkjohnson/three-gpu-pathtracer/tree/398074a75a0c3ea91d87579c518eb99082c49d4b) · 398074a75a0c3ea91d87579c518eb99082c49d4b · MIT.

6. [laanlabs/openPlan3D](https://github.com/laanlabs/openPlan3D/tree/05e792bdbb378dd32e9fbe024636d8cea7a7d13d) · 05e792bdbb378dd32e9fbe024636d8cea7a7d13d · MIT.

7. [TangSY/aedifex](https://github.com/TangSY/aedifex/tree/17b313069c9c5af8c5266448a4d5ff79fc6e233c) · 17b313069c9c5af8c5266448a4d5ff79fc6e233c · MIT.

8. [ThatOpen/engine_components](https://github.com/ThatOpen/engine_components/tree/7888ed9a9f260a6a9c6f6417e00368672cfa140d) · 7888ed9a9f260a6a9c6f6417e00368672cfa140d · MIT.

**Estado de relevo ·** Auditoría y propuesta de cortes. Próximo paso técnico tras asignación: reproducir el recorrido de Presentación en el SHA de trabajo y registrar la línea base del primer corte. Al iniciar cualquier corte, comprobar si el maestro o una rama activa ya lo cubren.
