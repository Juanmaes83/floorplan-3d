# Visita de obra · Notas por zona e informe de medidas

**13 de diciembre de 2026 · Primer recorrido de SC-01 y SC-02 · Candidata en revisión.**

Un reformista puede volver de la visita con varias fichas de radiadores, comprobar las medidas una a una y preparar un PDF para consultar al instalador. Puede empezar en el móvil sin disponer de un plano. El cliente y el instalador distinguen los datos que el profesional ha comprobado de los que quedan pendientes.

[Documento Maestro #339](https://github.com/Juanmaes83/floorplan-3d/pull/339) · [Protocolo de coordinación](../../agents/PROTOCOLO-COORDINACION-MULTIAGENTE.md) · [Rama codex/visita-obra-sc01](https://github.com/Juanmaes83/floorplan-3d/tree/codex/visita-obra-sc01)

| Referencia | Identificación |
| --- | --- |
| Base de master tras #358 | [c2022843125b214342ed2de804e12cfa228970d1](https://github.com/Juanmaes83/floorplan-3d/commit/c2022843125b214342ed2de804e12cfa228970d1) |
| Primera implementación | [483887bca969d742c3eb63f1b1a8c5af8ba6d36e](https://github.com/Juanmaes83/floorplan-3d/commit/483887bca969d742c3eb63f1b1a8c5af8ba6d36e) |
| Árbol inicial | `4464cc3b9b7c525f043195416c77bf96ca245592` |
| Corrección y prueba de integridad | [f99232498dac6b2f157a5c04dc1358921bf40d04](https://github.com/Juanmaes83/floorplan-3d/commit/f99232498dac6b2f157a5c04dc1358921bf40d04) |
| Árbol del código corregido | `5b25bdaaf7accbe0c44b596a9a4cbe6e48c910e2` |
| Entorno acreditado aquí | Chromium, Firefox y WebKit locales con datos de prueba. [PR #359](https://github.com/Juanmaes83/floorplan-3d/pull/359) para la Preview y los resultados del último SHA. |

## Superficies de la visita

**SC-03 parcial · 13 de diciembre.** Codex, rama `codex/visita-zonas-sc03`. Base de [#359](https://github.com/Juanmaes83/floorplan-3d/pull/359) `ffe2bae247954d24c421f8da585363eda34ff3de`, cuya regresión local ampliada pasó 150/150 y la Preview 28/28. Cambio de código `7795e5c8b79a6a889ec28429d895f779b660dfeb`, árbol `7c84ebca315536262d39eff4fda32cf3e44fb7d1`. No consta una fusión.

**Prueba manual.** En la visita, añadir una nota, seleccionar una habitación del plano y abrir «¿Qué quieres señalar?». Elegir una pared, comprobar el muro resaltado en el esquema y escribir una observación. En la misma habitación añadir otra nota para una franja o un elemento concreto. Abrir Datos y vistas. El detalle conserva la descripción y se indica que falta medir. En Preparar envío decidir expresamente si se incluye la referencia de superficie. [Captura en móvil simulado](12-wall.png).

| Selección | Origen | Límite |
| --- | --- | --- |
| Zona general | Proyecto y planta de la visita. Estancia si se eligió en el plano | Un nombre libre no establece un vínculo geométrico. |
| Pavimento | Identificador de la estancia y material de suelo | Importe solo con partida y precio revisados, escala medida y cantidad completa. |
| Pared | Estancia, identificador de muro y cara de la medición existente | Solo se muestra área neta medida con asociación, geometría y huecos completos. Se omiten candidatas ambiguas o demolidas. El número visible identifica la opción en esa revisión. El dibujo muestra el eje completo del muro recto para orientarse. No se representa una curva por su cuerda. |
| Franja o elemento | Descripción escrita por quien hace la visita | No se usa el área total de una pared, un precio de pavimento o una medida estimada. |

**Continuidad técnica.** `js/site-visit-surfaces.js` consume `FloorPlanQuantities.room` de `js/quantity-core.js`. Las fichas anteriores sin `surface` siguen siendo válidas. Las nuevas guardan una referencia opcional dentro de la nota, no una copia del área ni de precios. Un cambio de revisión obliga a revisar. Las vías Material board y Render siguen partiendo de la estancia. No existe aún aplicación 3D del revestimiento a una franja. El comparador 360° continúa comparando pavimentos. No se ha modificado el proyecto, la oferta o la planificación al registrar la nota.

**Pruebas locales.** 33/33 de datos y medición. Chromium 11/11, Firefox 10/10 y WebKit 10/10 en la visita. El banco incluye una pared con cara identificada y un detalle en la misma estancia, rechazo de costes cruzados, control de envío y conservación de la geometría. Ampliar a baño, cocina y exterior con la misma función. Las magnitudes sintéticas de las pruebas nunca se trasladan al proyecto.

**Siguiente decisión de diseño.** Para medir una franja harán falta límites verificables en su cara y descontar únicamente los huecos que la intersectan. Conservar referencia y revisión. Si falta un extremo o se solapan franjas, resolverlo antes de presupuestar. Para seleccionar un producto habrá que registrar fuente y fecha, mantener alternativas separadas y revisar la oferta sin inventar precios.

## Notas de visita y conexiones

**13 de diciembre · Ampliación de SC-01 y SC-02.** En Inicio → Reformas → Visita de obra, elegir «Añadir nota de voz o texto». También está disponible al crear un proyecto vacío. Se puede trabajar sin radiadores. Desde Analizar se vuelve a la misma visita. Se guarda una observación privada por responsable, fecha, planta y revisión. Una nota destacada aparece primero.

| Situación | Acción | Comprobación |
| --- | --- | --- |
| Interior o exterior con plano | Elegir la estancia de la planta | Se guarda su identificador. Terraza y balcón proponen exterior. |
| Patio, jardín o estancia a mano | Escribir la zona | Se indica que falta el vínculo. Aunque coincida el nombre, no se asigna geometría. |
| Hablar o escribir | Grabar y detener, adjuntar audio o añadir texto | Escuchar antes de compartir. Sin permiso o grabador se conserva la alternativa de texto y archivo. Cerrar libera el micrófono. |
| Enviar al colaborador | Compartir nota → seleccionar texto, audio o ambos y, opcionalmente, nombre de la zona | Revisar el contenido y abrir el selector del dispositivo. También se ofrece TXT, audio original o ZIP de los dos. Sin registro de recepción. |
| Notas en una ficha de radiador | Guardar la ficha y compartir su nota desde la lista | Sin fotos, cotas ni responsable añadidos al envío. El PDF continúa excluyendo todas las notas y audios. |
| Material board o Render | Abrir Datos y vistas del proyecto | Se elige la estancia vinculada si existe la vista. En 360° el profesional elige el acabado B. Falta de cámara se comunica en Render. No se envían notas a IA. |
| Antes y después | Elegir una variante comparable en Historia del cambio | Sin original y variante se explica el requisito. El vínculo es de proyecto. |
| Presupuestar | Consultar la visita para pedir oferta | Superficie medida, misma partida de pavimento y material, precio revisado y presupuesto guardado en EUR. Se muestra el neto con merma y sin IVA. No es el precio de reparar la incidencia. |
| Evolución de obra | Entregar → P4 → Ver detalles → Consultar visita de obra | El vínculo aparece cuando hay visita local. Consultar no cambia el avance. Se distingue plan ausente, por revisar, vigente o sin verificar. |
| Entregar | Catálogo → Informe de visita de obra | Si solo hay notas se abre su revisión. Si hay fichas, se ofrece ir a notas desde el informe. |

**Evidencia de prueba en móvil simulado.** [Registrar](08-note.png) · [Zona sin vincular](09-context.png) · [Selección y cancelación](10-share.png). Las pruebas usan datos sintéticos, un WAV de prueba y una fuente de audio artificial. Nunca se escribe al cliente.

**Reproducción.** Ejecutar los comandos de §8. La prueba de visita del código `1e96bc65` pasó en Chromium 10/10, Firefox 9/9 y WebKit 9/9. Las pruebas puras de visita pasaron 6/6 y Material board 9/9. El recorrido 3D con cámara real del proyecto se comprueba en Chromium. WebKit de Windows carece de MediaRecorder y comprueba la alternativa sin grabación. La prueba de compartir intercepta el selector, comprueba los datos y simula cancelación. Queda usar un móvil físico, escuchar el audio y confirmar con un destinatario de prueba autorizado. No consta una entrega externa.

**Código y continuidad.** `e40be676` (árbol `1956972348492c0202b6a242458fb68891606178`) añade `js/site-visit-notes.js` y la colección opcional `notes` del registro local. `1e96bc65` (árbol `a7a68cd7952bad32acad3cf11c72f013b6e28bcf`) conecta los consumidores y reutiliza el cálculo de Presupuestar. Los cambios de revisión requieren volver a comprobar. Las notas no se copian al crear una variante. La voz original puede contener datos privados y metadatos. Descargar una selección no crea una copia restaurable de la visita.

**Regresión precedente.** En `75bc5b28` fallaron la comprobación del aviso de borrado y el tiempo del caso G7-3b. `3ce8956` verifica la advertencia y usa el proyecto pequeño del mismo banco para la transición de Render a 2D. La regresión local de 24 archivos con el primer corte de notas pasó 140/140. Consultar la PR para el control conjunto más reciente.

## 1. Capacidad y límite

La unidad de trabajo es una visita local por proyecto y planta, con una ficha por radiador. Puede haber dos en la misma estancia. Cada ficha conserva el responsable que se declara, la fecha, la estancia, seis cotas, su origen, el estado de cada comprobación y el historial de medidas. El PDF refleja la versión seleccionada al generarlo. La declaración del profesional no supone una certificación independiente.

## 2. Dónde encontrarlo

| Área | Acción | Qué se obtiene |
| --- | --- | --- |
| Inicio → ¿En qué trabajas? → Reformas | Iniciar visita de obra o Continuar visita | Elegir el proyecto activo o crear otro vacío. Sigue disponible la carga de plano. |
| Inicio → Soluciones o recorrido de Reformas | Visita de obra | Mismo inicio. La búsqueda reconoce «radiador», «visita de obra» y «site visit». «Visita 3D» mantiene su destino. |
| Analizar → Medidas y superficies | Revisar visita de obra | Fichas y cotas por comprobar. Si no existen, permite crear la primera. |
| Presupuestar → Presupuesto | Revisar visita para pedir oferta | Disponible al abrir el área con una visita guardada. Permite consultar el PDF. Conserva cantidades, partidas y precios. |
| Entregar → Catálogo → Documentos | Informe de visita de obra → Revisar informe | Revisión de fuentes y privacidad antes de descargar el PDF. |

## 3. Recorrido de aceptación

1. Desde Reformas, comenzar sin plano. Nombrar el proyecto y comprobar que el anterior sigue en la colección.
2. Introducir estancia, responsable y fecha. Adjuntar, si procede, fotografía, croquis o nota de voz. Registrar en cm las medidas tomadas. Para cada valor, elegir medición directa, croquis o foto acotada. Las dos últimas opciones exigen el archivo correspondiente.
3. Marcar solo las cotas comprobadas. Guardar, añadir un segundo radiador en la misma estancia y dejar una medida vacía. Si el muro carece de hueco, marcarlo expresamente. Recargar y volver por Analizar.
4. Corregir una medida comprobada. La confirmación previa se retira, se exige un motivo y la versión anterior sigue visible. Si se edita el plano, la descarga queda bloqueada hasta revisar las fichas afectadas.
5. Consultar por Presupuestar. Revisar la copia en Entregar y elegir qué imágenes incluir. Descargar el PDF. Verificar los dos radiadores, el estado de borrador, el origen de las medidas y la ausencia de notas privadas.
6. Volver al proyecto original. No debe mostrar la visita del nuevo proyecto. Si se elimina la visita, confirmar que no quedan sus fichas. Para la prueba de borrado usar exclusivamente un proyecto desechable.

## 4. Visibilidad

Función visible en la candidata. Las notas se admiten para todo tipo de zona. Las fichas dimensionales y su PDF se limitan a radiadores. No hay reconocimiento de fotos, creación de geometría, sugerencias de potencia, solicitudes de oferta automáticas ni comunicación con proveedores. Las imágenes de este directorio y el [PDF de dos páginas](visita-qa.pdf) son ensayos sintéticos y nunca se cargan como datos del usuario.

## 5. Componentes y datos

- `index.html` crea una entrada vacía en la colección mediante la importación existente. Guarda antes de cambiar de proyecto. El cambio de entrada cierra la ficha y al borrar una entrada se intenta limpiar su visita y sus adjuntos.
- `js/site-visit-core.js` conserva la expresión decimal del profesional y la convierte a mm. Vacío, no aplicable, introducido y comprobado se distinguen. Cero, valores negativos y formatos ambiguos se rechazan. Las correcciones guardan valor anterior, responsable, fecha y motivo.
- `js/site-visit-store.js` guarda por identificador de entrada y de planta en IndexedDB local. El registro y sus archivos se confirman juntos. Se comprueba la barrera A0 y se compara la versión anterior y la identidad de la primera ficha para evitar sobrescribir otra pestaña.
- `js/site-visit-ui.js` compara la huella SHA-256 de `FloorPlanGuide.revision` al guardar y exportar. En las fichas de radiadores el nombre de la estancia es texto, con sugerencias del plano. Falta vincularlo a una entidad geométrica estable. Una etiqueta traducida no debe sustituir el valor original.
- `js/site-visit-pdf.js` usa el codificador de PDF de mediciones. Incluye versión, ficha, referencia del plano, medidas y procedencia. Los alzados separados requieren ancho y alto comprobados. No se deduce la posición del radiador en el hueco.
- `guide-core`, `guide-ui`, `professional-workspace-ui` y `perla-entregar-ui` comparten la misma visita. No hay una segunda copia en Presupuestar.

## 6. Interacción y recuperación

El diálogo conserva los controles visibles al desplazarse, deja sitio al Asistente y usa una acción principal por paso. Una ficha incompleta se guarda y el PDF indica «Borrador parcial». Corregir la medida o aportar el archivo si falta una fuente. Si otra pestaña guarda primero, la versión persistida se mantiene y la edición en conflicto sigue en pantalla para copiarla antes de volver a abrir. El cierre con cambios pide confirmación.

## 7. Condiciones de uso y privacidad

Se necesita un origen seguro o localhost, almacenamiento local disponible y un navegador compatible. Una foto y un croquis en JPG, PNG o WebP y un audio compatible por radiador, hasta 10 MiB por archivo y 48 MiB de adjuntos por visita. La ficha de radiador admite un archivo de audio y la nota independiente también permite grabar. La versión anterior conserva las cotas y las referencias de origen, pero no archiva los binarios sustituidos.

Las imágenes del PDF requieren selección expresa en cada revisión y se vuelven a dibujar sin los metadatos de los archivos originales. Las notas internas y audios se excluyen. La copia incluye proyecto y responsable. Revisar también el contenido visible de las fotos. No hay sincronización, recuperación en otro equipo ni inclusión en el ZIP. Descargar el informe y cada nota necesaria antes de borrar datos locales. El PDF no restaura el expediente editable. El borrado de la entrada y el de su almacenamiento auxiliar no son atómicos. Si falla la limpieza, se avisa.

## 8. Verificación reproducible

Con Node y Playwright disponibles, ejecutar desde la raíz con Chromium configurado como en Consolidation. La variable opcional `VISIT_OUT` permite conservar las capturas y el PDF.

```sh
node --test tests/site-visit.test.cjs tests/site-visit.browser.test.cjs
node scripts/qa/check-browser-test-coverage.cjs
node --test --test-concurrency=2 tests/site-visit.test.cjs tests/site-visit.browser.test.cjs tests/guide.test.cjs tests/home-ux312.browser.test.cjs tests/home-catalogo.browser.test.cjs tests/entregar-accesos.browser.test.cjs tests/guide.browser.test.cjs tests/a0-writer-fence.browser.test.cjs tests/no-chinese-display.browser.test.cjs tests/perla-return.browser.test.cjs tests/presupuestar-analizar-corte2.browser.test.cjs tests/browser-test-coverage.test.cjs tests/presupuestar-analizar-estados.browser.test.cjs tests/presupuestar-analizar-estandar.browser.test.cjs tests/professional-workspace.browser.test.cjs tests/project-identity.test.cjs tests/project-identity.browser.test.cjs tests/perla-dialog-assistant.browser.test.cjs tests/perla-semaforo.browser.test.cjs tests/perla-done.browser.test.cjs tests/cabecera-proyectos.browser.test.cjs tests/language-home-navigation.browser.test.cjs
```

- **10/10 propias**. Cinco pruebas puras y cinco recorridos de navegador. Incluyen dos pestañas reales, cierre de acceso al PDF por cambio de plano, borrado del proyecto, confirmaciones, archivo inválido, origen obligatorio, comprobación del presupuesto intacto y barrera A0. La prueba de navegador queda como bloqueante en el manifiesto.
- **125/125 en la selección conjunta de 22 archivos**, incluidas las propias. Home, idioma, teclado, cambio de área, retorno, asistentes, identidad, Perla, Entregar, Presupuestar y Analizar. Cobertura de navegador comprobada sobre 254 archivos, ninguno sin asignar.
- **Prueba general en Windows**. De 1.882 casos puros, 1.851 pasaron, 22 fallaron y 9 se omitieron. Cinco fallos eran comparaciones de archivos o invocación de Python. Una repetición con el contenido del índice de Git en LF, Python 3 y Git Bash dio 78/78, incluidas las cinco comprobaciones, seis casos de Blender simulado omitidos inicialmente y las pruebas propias. Estas tandas se solapan. Las 17 pruebas de cuota y gasto dependen de Redis con socket Unix. Verificar en Linux. Las tres omisiones restantes requieren Blender/bpy y la verificación externa MSPDI/MPXJ. No declarar verde global con estas cifras.
- En la [CI Linux inicial](https://github.com/Juanmaes83/floorplan-3d/actions/runs/49101604623/job/151040759558) de `97c6c62d` se ejecutaron los dos grupos de Redis. Resultado global de esa batería pura de 1.882 casos — 1.879 pasaron, ninguno falló y se omitieron las tres pruebas opcionales de Blender e interoperabilidad.
- Sin ensayo en dispositivo físico, lector de pantalla, Safari de iOS ni una visita profesional con datos privados. Las revisiones de privacidad cubren el flujo aquí descrito, sin auditoría externa.

### Corrección posterior a la primera Preview

La primera Preview pasó los cinco recorridos en Chromium y Firefox. En WebKit pasaron cuatro. La escritura de un croquis produjo `UnknownError` al preparar el archivo para IndexedDB. El cambio de `f9923249` guarda bytes y tipo antes de abrir la transacción, reconstituye el archivo al leer y admite el formato de la Preview anterior. Tras recargar, la nueva prueba exige que los bytes completos del croquis y su MIME coincidan. El servidor de pruebas local declara los tipos de los módulos ES y de WebAssembly.

Los cinco recorridos corregidos pasaron en cada uno de los tres motores locales. Para repetir, configurar `VISIT_ENGINE` como `chromium`, `firefox` o `webkit`, con su binario de Playwright instalado. El navegador usa un contexto aislado y solo datos sintéticos. `VISIT_BASE` permite comprobar la misma suite en la Preview de la PR. No dirigir las pruebas a Producción. La batería de 125 y los primeros resultados Linux son antecedentes previos a esta corrección. La PR indica el estado de cada ejecución posterior.

## 9. Evidencia local

[Inicio en Reformas](00-home-390.png) · [Captura móvil](03-mobile.png) · [Revisión de dos radiadores](01-review.png) · [Informe en inglés](04-english.png) · [Móvil horizontal](05-landscape.png) · [Revisión a 320 px](06-narrow.png) · [Informe a 320 px](07-narrow-report.png)

El [informe de ejemplo](visita-qa.pdf) se descargó de la aplicación y se revisaron las dos páginas A4. SHA-256 `0432530140333f04906f8ce64b16d4d4c1da63b05c8a683bfc75f7d0643ca002`. Las fechas e identificadores de nuevas ejecuciones cambian.

## 10. Revisión e integración

No fusionado. Sin activaciones externas, envío a clientes, gasto ni intervención en Producción. La validación remota y la decisión de integración corresponden a la PR y al propietario, respectivamente.

## Continuidad del plan de Reformas

1. Completar la prueba de campo en móvil y acordar conservación y traslado seguro de los originales. Resolver el enlace estable entre la estancia y la revisión del proyecto sin perder fichas cuando se importe un plano.
2. Diseño y Material board. Probar baño por zonas, cocina y exterior, con tres alternativas documentadas y comparación de dos opciones bajo el mismo encuadre. Mantener el origen del acabado y una revisión inmutable de la opción elegida.
3. Presupuestar. Recibir ofertas reales con proveedor, fecha, unidad, alcance e impuestos. Someter la incorporación de cada partida al profesional. No sumar dos veces un componente incluido en otro.
4. Decisión, compra, Evolución del proyecto y Entregar. Separar opción propuesta, elegida, comprada y ejecutada. Cada avance requiere su evidencia. Una imagen de diseño no acredita una compra ni la ejecución de obra.
5. IA asistida al final, solo para proponer campos con referencia al documento, con revisión humana. El motor Blender continúa por su línea separada. Esta rama no modifica P12, P7 ni las propuestas RX.

## Bloque A · Inventario y solicitud de oferta · 13/12/2026

Rama `codex/visita-inventario-a` desde [#361](https://github.com/Juanmaes83/floorplan-3d/pull/361) en `8abf17fd7f8ea40ab3ab96aa9071057878e218c7`. Código `8db851da6a8726eb13f1deaa0074cda9b223b4a7`, árbol `078fb60131faa3c8ce5afbc1c3888db8826b26f6`. Este apartado actualiza la limitación anterior a radiadores y la falta de traslado. Mantener el histórico.

### Prueba de aceptación

1. Inicio → Reformas → Visita de obra. Usar proyecto o iniciar sin plano. Elegir radiador, ventana, puerta, mueble, equipamiento u otro con descripción. Indicar interior o exterior si consta. Registrar estancia o zona, responsable, fecha y referencia del elemento. Cada ficha corresponde a una unidad. Los registros antiguos se leen como radiadores y conservan la ubicación sin especificar.
2. Introducir medidas en cm sin redondear las originales. Elegir la fuente de cada cota y contrastarla antes de marcarla. «Sin hueco» solo si se confirma su ausencia. La plantilla común admite envolvente y hueco rectangulares. Una medida desconocida queda pendiente. Cambiar una cota verificada requiere motivo. Las versiones nuevas conservan los adjuntos anteriores. No se pueden recuperar archivos que ya faltaban en copias antiguas.
3. Revisar el inventario de la planta. Analizar permite retomar la visita. En Entregar → Informe de visita descargar el PDF. Los alzados de hueco y pieza son independientes, con ancho y alto comprobados, sin deducir ubicación ni escala constructiva. Las imágenes se incluyen bajo elección expresa. Notas y audio se comparten por separado.
4. Presupuestar → Revisar visita para pedir oferta. Marcar «Solicitar oferta al instalador», escribir el alcance y elegir solo fichas comprobadas. Descargar la solicitud. Cada página indica ficha, revisión, responsable, dimensiones y preguntas para el proveedor. Sin precio supuesto, envío automático ni modificación del presupuesto. Si cambia el plano, revisar antes de emitir.
5. Trasladar visita → Preparar copia privada. Descargar el archivo y custodiar la clave por separado. Ambos son necesarios. No enviar la copia privada al instalador. Incluye notas, historial y originales con sus metadatos. En el destino abrir la misma planta y revisión, sin visita previa, y usar Restaurar visita en la pantalla inicial. La copia no contiene el proyecto. El archivo cifra con AES-GCM y clave aleatoria de 256 bits. Se comprueba identidad de planta y revisión aunque cambie la entrada del navegador. Se rechazan errores sin sustituir el registro existente. Límites de 10 MiB por adjunto, 48 MiB de originales únicos y 1 MiB de manifiesto.

### Evidencia y límites

Ejecutar `node --test tests/site-visit.test.cjs` (9/9) y `node --test tests/site-visit.browser.test.cjs` con VISIT_ENGINE en chromium (12/12), firefox (11/11) y webkit (11/11). Caso nuevo de puerta exterior en móvil, segunda ficha incompleta, PDF de una sola página revisado visualmente, rechazo de clave incorrecta, recuperación y descarga de la imagen histórica idéntica. La prueba pura incluye audio sin ficha, cambio de entrada, planta o revisión incorrecta, copia alterada y visita existente. No confundir la prueba de restauración en navegador con traslado físico entre dos equipos.

Faltan el ensayo físico entre dispositivos, la asociación inequívoca de fichas a elementos del plano, las plantillas específicas por oficio y la comparación de respuestas reales de proveedores. Un croquis no prueba la compatibilidad técnica de una sustitución. La solicitud es una salida de consulta, sin adjudicación, compra ni confirmación de entrega.

## Franja propuesta en una cara de muro · 13/12/2026

Codex · rama `codex/visita-franja-medida`, desde #363 en `a85fb0661196653062d70369bfd985be2a21f70f`. Alcance visible en la visita. No aplica acabados ni precios ni modifica el plano. Esta ampliación complementa el detalle libre sin medición.

1. Abrir Inicio → Reformas → Visita de obra → Añadir nota de voz o texto. Elegir una estancia identificada del plano y «Franja · Pared». Las opciones requieren una cara recta de altura constante y una medición completa. Si la cara no se puede medir, elegir «Describir un detalle sin medir».
2. Indicar en centímetros dos alturas propuestas desde el suelo. Se conserva la escritura original y se calcula en mm. Ver la referencia del muro en planta y la superficie neta. El esquema sitúa el eje completo, no representa la altura ni sustituye un alzado.
3. Guardar y abrir «Datos y vistas del proyecto». La nota conserva la revisión, estancia, identificador y cara del muro, alturas, autor y fecha. No se asigna el material del muro a la propuesta. El enlace a un proyecto desactualizado exige nueva revisión.
4. En Compartir nota comprobar que la selección inicial excluye la superficie. Solo al incluirla aparece la franja, sus alturas y el área propuesta. No se comparte el plano. No se ha enviado nada a terceros.

La función `FloorPlanQuantities.roomBand` reutiliza los intervalos reales del lado de la estancia. Calcula el ancho efectivo por la diferencia de alturas y descuenta la unión de los huecos recortados a ambos límites. Los solapes se descuentan una sola vez. No redondear las entradas de cálculo a partir de los textos de pantalla. Ensayo sintético en tests/quantity-core.test.cjs con ventana parcialmente interceptada, solape, cara opuesta, geometría inválida y escala estimada. El recorrido móvil en tests/site-visit.browser.test.cjs ensaya rechazo de altura excesiva, coma decimal, ausencia de precio, privacidad y conservación del modelo.

Pendientes las zonas parciales en horizontal, muros curvos y con pendiente, vincular productos y ofertas comprobadas y comprobar en dispositivo físico. La altura es una decisión propuesta por el autor, no una medición certificada del estado actual.

[Vista móvil del banco sintético en Chromium](franja-movil-qa.png). En local pasaron 45 pruebas de medición, visita y cantidades y 37 de navegador (Chromium 13, Firefox 12 y WebKit 12). Las alturas de la captura son datos de prueba.

## Revisión funcional de A · 13/12/2026

Codex · `codex/cierre-inventario-a` desde [#364](https://github.com/Juanmaes83/floorplan-3d/pull/364) en `8ecbff5b73868b64bf29be7cda6665be87daf58a` (incluye #363). Implementación `8edc9f8ff43e7c8f9eacd9b50db10eb0d22d57bb` y árbol `b4c03d04d28c96b449d3f70916fa330b8611b4e7`. Sin dependencia de #362 ni intervención en ramas de Claude.

### Qué probar

1. Desde Diseñar → Acciones del proyecto → Estado actual, abrir el inventario de la planta. También desde Inicio → Reformas → Visita de obra o buscando «inventario». Sin plano, escribir la zona y conservar los vínculos vacíos.
2. En la ficha, vincular explícitamente una estancia y una cara de pared recta cuando consten. Ver el eje en planta. No asignar una pared por proximidad. La referencia identifica la cara, no la coordenada del objeto. Registrar posición, conexiones y obstáculos internos. Adjuntar por separado foto de contexto, foto de detalle, croquis y audio. Al cambiar de ubicación volver a verificar las medidas y documentar el motivo.
3. Guardar una cota por comprobar, otra confirmada y otra pendiente. Abrir «Revisar pendientes» por estancia y pulsar la cota. Debe abrirse su campo con el foco y las evidencias disponibles. Revisar la foto y el croquis antes de confirmar. Reabrir tras corregir y consultar la versión anterior.
4. Descargar el inventario CSV por estancia. Revisar el informe PDF desde Entregar y solicitar oferta desde Presupuestar. Una cifra anotada sin verificar se sigue viendo durante la edición, pero queda en blanco en CSV y se presenta con guion y estado en el informe. Entradas pendientes y no aplicables nunca pasan a cero. Las fotos solo entran bajo selección individual. La consulta comercial exige el alcance y las fichas comprobadas. Revisar el contenido de cada imagen por separado, ya que las inscripciones visibles en ella son parte de la imagen.
5. Conservar la copia cifrada privada y su clave por separado. El JSON del plano por sí solo no contiene la visita. Ver la prueba de traslado anterior.

### Límites de aceptación

Banco sintético únicamente. El propietario ha dejado el ensayo real pendiente. No copiar los datos de las referencias ni acreditar un levantamiento sin fuente. Cuando se autorice una visita real, guardar la primera versión, reabrir en otro dispositivo, cotejar originales, corregir una cota con motivo, verificar historial y regenerar inventario, alzado y solicitud. Mantener el material real fuera del repositorio. Requiere aún CI e integración autorizada antes de considerar disponible este flujo en master.

B sigue separado. La franja del #364 es una propuesta medible sobre cara completa. El comparador actual de dos pavimentos no cubre alternativas A/B/C, conjuntos de componentes, ofertas trazables o la representación de todas las zonas interiores y exteriores. No asignar a esas zonas el precio del suelo.

[Pendientes del banco de pruebas móvil](inventario-pendientes-qa.png). Validación del código local con 80/80 en cabecera, guía, idioma, cantidades y visita en Chromium, más 13/13 en Firefox y 13/13 en WebKit de visita. El navegador WebKit del banco no dispone de MediaRecorder. Se verificaron archivo adjunto y texto.

## B1 Reparto de pared

13/12/2026 · codex/b1-balance-franjas sobre #365 b5aca030. En Nota de visita → Ver reparto de esta pared, cotejar el neto de la franja y el resto con la cara medida. quantity-core comprueba también bruto y huecos. Una sola propuesta de ancho completo. No sumar otras notas. [Prueba móvil sintética](balance-b1.png).

En local pasan 75 pruebas de cantidad, BCCA y catálogo y 40 de visita en Chromium, Firefox y WebKit. Falta CI. El ensayo real de A sigue aplazado. Próximo paso B1, delimitar superficies parciales, resolver solapes y validar suelo seco y ducha, además de terraza. Sin geometría acreditada se conserva la descripción sin importe ni área.

### Continuidad económica

Antes de programar B2–B8 revisar las dos pestañas del plan SCULPT, #339, matriz, PR y consumidores del cálculo. Verificar sobre el SHA de trabajo qué está disponible y qué falta. Mantener el piloto Blender separado.

- Precios de referencia reutiliza reference-prices-ui, cost-provider-bcca-es y cost-catalog-core para BC3 local aportado por el profesional. Previsualizar, identificar columna y unidad y confirmar. Sin descarga gestionada.
- Mis catálogos identifica la variante con estudio, catálogo, producto y variante. catalog-placement-core y catalog-budget-core conectan las unidades. Los m² y longitudes exigen medición propia.
- Conservar cost-provider → budget-cost-bridge → budget-core. Distinguir estimación, tarifa y oferta vigente. Si la partida incluye material, exigir desglose antes de reemplazarlo. Si la cobertura es dudosa, mostrar subtotal y pendientes. El precio desconocido permanece nulo.
- B5–B8 conservan A/B/C, comparación equivalente, salidas por revisión y respuesta privada del cliente. B9 opcional, sin activar servicios.

## B1 Tramo parcial · 13/12/2026

PR #366, continuación sobre 43510ed7. Nota de visita → Franja de pared → Inicio y fin del tramo. Ambos vacíos conservan el ancho completo. La distancia parte del inicio de la cara de la estancia en la dirección del eje marcado, no del extremo exterior del muro. Solo se admite tramo parcial sobre una cara recta continua con medición acreditada y altura constante. El esquema identifica el eje completo. [Reparto en móvil](tramo-b1.png).

El cálculo recorta cada hueco en dos dimensiones, une intersecciones y verifica área bruta, descontada y neta de las cinco partes frente a la cara. La prueba divide una ventana entre dos tramos contiguos en interior y terraza. No se combinan notas independientes ni se aplica precio. En local, 40/40 en quantity-core y site-visit, 14/14 Chromium, 13/13 Firefox y 13/13 WebKit. En WebKit sin MediaRecorder se verificó la alternativa por adjunto y texto. Queda la CI del nuevo SHA. En la base #365 revisar historical (presentation-a), instalación de dependencias. El caso local de presentación axonométrica agotó la espera conjunta y pasó aislado en Chrome.

Blender #362 ad62ab5 · check_editor_local --reuse --visit verificó otra vez en local el original ya generado, la copia recibida en P7, la retirada y el rechazo de revisión obsoleta. Sin alojamiento externo. CI observada 37 correctas y una omitida.

Continuar B1 con zonas simultáneas de la misma alternativa y detección de solapes, después superficies horizontales y separación de ducha y suelo seco. Verificar modificación aislada y recarga antes de B2. Google Docs devolvió 404 al intentar recuperar el plan. Sincronizar cuando se recupere el acceso.

## B1 Comprobar franjas juntas

13/12/2026. Sobre ed681c76, PR #366. Revisar visita → Datos y vistas del proyecto → Comprobar franjas juntas. Elegir explícitamente otras franjas de la misma estancia, cara y revisión. La selección temporal se pierde al cerrar, sin modificar precios ni compartir la selección. [Dos contiguas](contiguas.png) y [aviso de solape](solape.png).

roomBandSet contrasta la suma individual con el área de la unión menos los huecos. Si dos acabados ocupan pared común no se ofrece total. Compartir solo un hueco es válido. En local 41/41 pruebas de cantidad y visita, 14 Chromium, 13 Firefox y 13 WebKit. En el piloto #362 ad62ab5d se revalidó la película previa con check_editor_local --reuse --visit, incluida la retirada del original. Pendientes el guardado de agrupaciones por alternativa, zonas horizontales, separación de ducha y resto y la integración alojada de Blender. Volver a consultar CI por SHA, incluida la instalación de dependencias de presentation-a en #365.

## B1 Grupos guardados

13/12/2026. PR #366 sobre 857b5212. Revisar visita → Datos y vistas del proyecto → Comprobar franjas juntas. Elegir A, B o C, marcar franjas compatibles y guardar. Abrir la visita desde una nota del grupo y seleccionar su letra para recuperar el reparto. Sustituir exige confirmación. Se guardan referencias a las notas de una misma revisión, estancia, pared y cara. El área se vuelve a calcular y un solape impide guardar. Las notas independientes siguen privadas. El grupo viaja en la copia cifrada de la visita, no modifica el presupuesto ni constituye una alternativa completa de B5.

Pruebas locales 42/42 cantidad y visita, con traslado cifrado y rechazo de referencias incompatibles. Chromium 14/14, Firefox y WebKit 13/13 cada uno. Repetición Chromium a 1440 × 900. [Móvil](grupo-movil.png) y [vista amplia](grupo-amplio.png). Pendiente la CI del nuevo SHA y la validación de suelo seco y ducha, exterior y solapes horizontales. El ensayo real de A continúa aplazado.

Blender #362, 97961778 sobre ad62ab5d. Corregida la indicación para originales que superan 64 MiB en laboratorio. Pasaron 10 pruebas P7 y la repetición del piloto local con el vídeo existente. Quedan persistencia tras reinicio y alojamiento. No habilitar servicios externos.

## B1 Zonas de suelo

13/12 · #366 sobre 3df57dcf. En Visita de obra → Nota de visita, elige una estancia y «Zona de suelo o ducha». Introduce en cm los límites iniciales y finales de X e Y desde el origen marcado en el esquema. Son propuestas del profesional. La superficie de referencia procede del plano calibrado. El profesional puede comprobar la superficie asignada y el resto antes de guardar.

En Revisar visita, selecciona las zonas de una misma propuesta y guarda el grupo A, B o C. Al reabrir, comprueba los miembros y el saldo. Las zonas contiguas son válidas. Las superpuestas bloquean el guardado del grupo. Cada grupo es independiente de las franjas de pared y de las alternativas completas previstas en B5. El cálculo deja intactos el modelo, su material y el presupuesto. Si falta precio o referencia comercial, quedan pendientes.

Alcance del piloto: rectángulos paralelos a los ejes en recintos poligonales simples medidos. Se comprueba que ningún borde invada la zona, incluso en entrantes. Sin escala confirmada, con huecos interiores, curvas o geometría inválida no se certifica el reparto. Baño y terraza excluida del cómputo global se ensayan con datos sintéticos. El ensayo real de A sigue pendiente.

Prueba reproducible: `node --test tests/quantity-core.test.cjs tests/site-visit.test.cjs` (43/43). Ejecutar `node --test tests/site-visit.browser.test.cjs` con VISIT_ENGINE en chromium, firefox y webkit. En Chromium se detectó una reapertura antes de la retirada del diálogo anterior. El ensayo espera ahora la retirada efectiva del nodo, sin pausa fija.

Resultado local final: Chromium 15/15, Firefox 14/14 y WebKit 14/14. En WebKit sin MediaRecorder se comprobó la alternativa con archivo y texto. Evidencias sintéticas de [ducha en móvil](ducha-movil.png) y [grupo reabierto en escritorio](grupo-suelo.png). Pendientes CI y revisión de Preview sobre esta versión. Después, B2 enlazará las referencias comerciales de Mis catálogos por superficie, sin atribuirles precios de la BCCA.

## B2 Referencia por zona

13/12/2026 · Primer corte sobre #366 f6033e44. Su Preview sirvió los cuatro módulos de B1 y superó 2/2 recorridos de franja y ducha. La geometría de terraza con hueco, el aseo y las zonas contiguas tienen ensayos sintéticos. El cambio de acabado visual por alternativa completa sigue pendiente.

En Revisar visita → Datos y vistas del proyecto → Vincular producto de Mis catálogos, elige la variante y guarda. La referencia privada pertenece a la nota de superficie. Identidad exacta por estudio, catálogo, revisión, huella, producto y variante. Si cambia el catálogo, revisar o desvincular. Nunca sustituir por coincidencia de nombre, SKU o posición. Se conserva la referencia sin precio ni copia de la ficha. La selección no repinta el 3D ni modifica las mediciones, los grupos o el presupuesto. Los grupos que compartan una nota consultan la misma referencia.

Pruebas con el catálogo sintético QA de dos variantes del mismo producto para comprobar identidad, sin prescribir el uso de ese producto como revestimiento. 57/57 de cantidad, visita y catálogo. Navegador en tests/site-visit.browser.test.cjs con VISIT_ENGINE en Chromium 16/16, Firefox 15/15 y WebKit 15/15. Se corrigió el desbordamiento de la etiqueta al elegir una referencia larga en WebKit. [Móvil](b2-variante-movil.png) · [Escritorio](b2-variante-escritorio.png).

Siguiente corte de B2: entrada equivalente desde Material board y selección 3D, mostrar ficha, dimensiones, procedencia y estado de muestra cuando consten. Conservar diferencia entre producto, acabado aplicado y simulación. FastNoise #367 queda en laboratorio y Blender #362 en piloto local. El ensayo de A con ficha real sigue pendiente.

## B2 Material board y selección 3D

13/12/2026 · B1 #366 cerrado técnicamente en f6033e44. [Consolidation](https://github.com/Juanmaes83/floorplan-3d/actions/runs/49161574690) superado. 49 comprobaciones correctas, 1 omitida. No implica fusión.

En Material board → Productos por zona · 3D, elegir estancia y tocar la cara o la zona, o seleccionarla en la lista. Ambas vías abren el mismo selector y la misma ficha de Mis catálogos. Funciona sin visita previa. Crear una nota conserva la superficie y la variante seleccionadas. La referencia se guarda solo al completar el autor y el texto o audio. Se puede consultar la ficha sin guardar. Si el catálogo cambia se exige revisión. La muestra por sí sola no acredita una referencia.

La axonometría interactiva proyecta las caras interiores medidas en milímetros. Descuenta huecos y permite girar. Las zonas superpuestas se distinguen en la lista. Las caras curvas o sin geometría verificable se consultan en la lista. Es un selector de superficies dentro del Material board, sin repintar el visor principal ni modificar el PNG del tablero. Los datos comerciales proceden de CatalogProduct.sheet y se separan de los costes de obra. Las alternativas independientes pertenecen a B5.

QA local sintética · 57 pruebas de núcleo, 7 de Material board y 360°, y Visita en Chromium 17, Firefox 16 y WebKit 16. Comprobar referencia antes y después de reabrir, cambio de revisión, giro, acceso sin visita, alta desde suelo y conservación de medidas. [Baño](b2-bano.png) · [Ficha de prueba](b2-ficha.png) · [Zonas](b2-zonas.png). Pendiente de CI remota y Preview del nuevo SHA.

### B2 · revisión visual de la lámina 02

[Escritorio](b2-inspector.png) · [Móvil](b2-inspector-movil.png). Material board → Productos por zona → seleccionar zona → Ficha comercial. En escritorio desde 900 px se separan el lienzo y el inspector. Con 600 px o más de altura la zona permanece visible al desplazar la ficha. Por debajo, el desplazamiento es libre para dejar espacio al teclado. Reducir y ampliar mantienen la zona y variante. El resumen conserva el identificador guardado mientras el selector permite comparar otra variante. Los metadatos ya no repiten la descripción completa.

Pruebas con catálogo sintético. Visita 17/17 Chromium y 16/16 en Firefox y WebKit. Tras ajustar el margen fijo se repitieron los dos casos de B2 en cada motor, 6/6. La axonometría señala el área medida, no previsualiza todavía el acabado. Quedan la CI y la Preview de esta revisión.

### B2 · intervención cromática
[Escritorio](color-pc.png) · [Móvil](color-movil.png). La vista anterior 0806afa pasó 4/4 en Preview. Ahora el contorno señala la superficie y el punto marca el centro si cae dentro del polígono. Se lee el color válido del material completo. Una franja o zona sin referencia propia queda sin color documentado. Probar color permite visualizar y quitar un ensayo temporal que se pierde al salir o cambiar de estancia. No asigna productos ni envía una propuesta. Prueba sintética con giro y retirada, 6/6 en tres motores. Pendientes CI y Preview de este cambio.

### B2 · axonometría amueblada y planta

[Axonometría en escritorio](b2-estancia-3d.png) · [Planta en móvil](b2-estancia-planta.png). La vista desde Material board usa los modelos de mobiliario incorporados en RUBIK, el pavimento asignado y las caras interiores medidas con sus huecos. En 3D se apartan las paredes cercanas y la vista en planta permite comprobar la distribución. El contorno de selección se conserva al girar y cambiar de vista. El ensayo cromático sigue siendo temporal y se muestra sobre la zona en el lienzo. Los modelos externos, las texturas de pared y la comparación de revisiones guardadas requieren su propia comprobación. Sin WebGL o en recintos con huecos interiores se mantiene el selector esquemático. Las capturas usan la vivienda de ejemplo.

### B2 · paredes, modelos externos y propuesta de color

[Escritorio con yeso y GLB de prueba](b2-pared-modelo.png) · [Móvil](b2-pared-movil.png). El lienzo toma el acabado de la cara interior y utiliza el mapa verificado del catálogo con UV en metros. El cargador de modelos aplica el permiso y las dimensiones del objeto. Si un modelo no se puede abrir, la vista lo omite y muestra un aviso. El motor conserva el selector esquemático cuando WebGL no está disponible.

La propuesta de color se guarda en este navegador para el proyecto, revisión, estancia y zona específicos. El ensayo se puede quitar del lienzo y recuperar desde «Ver color guardado». El guardado conserva un color por zona. Las alternativas completas y la decisión del cliente corresponden a B5 y B8.

Validación local de dos casos en cada uno de Chromium, Firefox y WebKit. En Chromium se forzó además la comprobación de la textura de pared y un GLB autorizado, con un proyecto de prueba. Se corrigió una carrera de WebKit al medir la vista mientras cambiaba el SVG. Pendientes CI y Preview del commit.
### B3 · revisar partida desde la zona
Primer tramo de solo lectura. Abrir Revisar partida en Productos por zona. Solo el suelo completo con medición coincidente puede mostrar la estimación de visitFloorCost. Las zonas parciales quedan pendientes aunque exista tarifa. Pruebas B2 ampliadas con control de ausencia de euros en zona parcial, 6/6. Pendientes prueba positiva del inspector, origen BCCA u oferta, desglose de cobertura y duplicidades.

B3 muestra por separado la cantidad medida y la procedencia del precio guardado. Para una referencia de precios, conserva la fuente y el código registrados. Para un precio introducido, muestra la etiqueta y fecha si constan. La cobertura por componentes y la alerta de duplicidad siguen pendientes. Pruebas locales de precio de visita y selección B2, 3/3 en Chromium.

B3 actualizado sobre B2 34e2a66. El recorrido positivo de Chromium abre la partida de suelo medido, muestra el precio revisado y conserva la etiqueta, fecha e indicación de IVA. El recorrido de una zona parcial mantiene el precio pendiente. Los dos recorridos de Material board pasan en Chromium, Firefox y WebKit. El estado de cobertura se indica como pendiente hasta comprobar los componentes.

### B3 · cobertura y duplicidad de componentes
[Escritorio](b3-cobertura-pc.png) · [Móvil](b3-cobertura-movil.png). Desde Revisar partida se elige Acabados o Lavabo y accesorios y se revisa el alcance por componente. Para registrar una inclusión, exclusión o componente no aplicable se exige una referencia de documento. Si la válvula está incluida en la grifería, la revisión avisa de posible duplicidad hasta marcar el componente independiente como no aplicable. La revisión local corresponde al proyecto, zona, revisión y precio consultado. El presupuesto conserva sus importes. La referencia se introduce manualmente. Cargar el documento y comprobar oferta y vigencia corresponde a B4.

Dos recorridos en cada uno de Chromium, Firefox y WebKit. Se comprobó que la zona parcial conserva su precio pendiente, que se exige la referencia y que aparece la alerta con datos sintéticos. Pendientes CI y Preview.

### B4 · registrar ficha y oferta de una variante
[Escritorio](b4-ficha-oferta-pc.png) · [Móvil](b4-ficha-oferta-movil.png). En Material board, abrir la ficha del producto ya vinculado a la nota y desplegar «Ficha de fabricante y oferta». Se separan fabricante, enlace y referencia de ficha del emisor, documento, fecha y condiciones de oferta. Para registrar una oferta se requieren emisor, referencia y fecha. Los campos opcionales se conservan tal como se documentan. Una URL HTTPS identifica el documento, y el profesional verifica su contenido. El registro queda en este navegador para la zona y variante exactas. La oferta no modifica partidas ni disponibilidad.

Pruebas con datos sintéticos, dos casos en cada uno de Chromium, Firefox y WebKit. Se verifica rechazo de URL HTTP y oferta sin referencia y fecha, reapertura del documento registrado e importe vacío. Pendientes archivo adjunto, importación asistida con revisión, exportación y comprobación de vigencia.

### B4 · adjuntar y recuperar los PDF originales

[Escritorio](b4-pdf-pc.png) · [Móvil](b4-pdf-movil.png). La ficha y la oferta admiten un PDF por documento, hasta 10 MB por archivo. El formulario comprueba el tipo y la cabecera. Los originales y sus metadatos se guardan juntos en el archivo privado de la visita, con la variante de catálogo correspondiente. Al reabrir la ficha aparece la descarga. La copia cifrada permite recuperar los PDF y el informe público usual sigue utilizando sus campos explícitos.

QA con PDF sintético. Se rechazó un archivo con tipo PDF y cabecera inválida, se reabrió el original y se verificó SHA-256 tras restaurar la copia cifrada. Dos casos en Chromium, Firefox y WebKit. Núcleo de visita 13/13. Pendientes importación asistida y uso de vigencia en B4.

### B4 · sugerencias de CSV y vigencia

[Escritorio](b4-csv-pc.png) · [Móvil](b4-csv-movil.png). «Revisar datos de un CSV» ofrece una plantilla de dos columnas. Se carga localmente y cada campo llega desmarcado. «Copiar filas seleccionadas» solo completa el formulario. Guardar evidencia requiere otra acción. Se rechazan cabeceras desconocidas, campos repetidos y fechas imposibles. El importe conserva el texto de origen. Se muestra la vigencia según la fecha registrada, o que falta documentarla.

Dos recorridos en cada uno de Chromium, Firefox y WebKit. En el caso sintético se copiaran documento y fechas dejando el importe sin seleccionar. Núcleo 14/14. El PDF se conserva como evidencia y la hoja de cálculo se puede usar mediante exportación a la plantilla CSV. Sigue pendiente extraer propuestas directamente de PDF o XLSX.

### B4 · sugerencias del texto de un PDF

[Escritorio](b4-pdf-texto-pc.png) · [Móvil](b4-pdf-texto-movil.png). Tras adjuntar la oferta, «Leer texto del PDF de oferta adjunto» busca campos con etiqueta explícita en la capa de texto, hasta diez páginas. Cada sugerencia identifica su página y requiere selección. Si una etiqueta aparece varias veces se omite para que el estudio revise el original. Para PDF escaneado, textos no reconocidos o fechas que requieren interpretación, queda la entrada manual. La lectura se hace en el navegador y no cambia el documento ni el presupuesto.

QA con PDF sintético, sin servicio externo. Verificados documento e importe con página de origen y sugerencias desmarcadas. Navegador 6/6 y núcleo 15/15. Pendiente lectura directa de plantilla XLSX.

### B4 · plantilla Excel con revisión por fila

[Escritorio](b4-xlsx-pc.png) · [Móvil](b4-xlsx-movil.png). La plantilla de dos columnas se puede abrir en Excel y guardar como XLSX de una sola hoja. Se leen valores estáticos en A y B. Las fechas se escriben como texto AAAA-MM-DD. El lector conserva las sugerencias desmarcadas y el profesional copia las filas elegidas antes de guardar. Se rechazan fórmulas, varias hojas y archivos fuera del formato acotado. Si el documento tiene otra estructura, queda el registro manual desde la evidencia.

Pruebas de navegador 6/6 con plantilla sintética. Se comprobó que el alcance de Excel solo aparece en el formulario al copiarlo. Núcleo de visita, edificio y expediente 48/48. Pendiente CI y Preview del commit.

### B5 · tres borradores desde el estado actual

[Escritorio](b5-abc-pc.png) · [Móvil](b5-abc-movil.png). En Material board → Alternativas de reforma, «Crear opciones A, B y C» crea tres copias de trabajo identificadas por proyecto. Parte del estado visible guardado y conserva activo el original. Si existe un presupuesto guardado se reutiliza el mecanismo de copia de la biblioteca. Entrar en una opción y volver al estado actual mantiene el proyecto original. La biblioteca local conserva el vínculo entre las opciones.

Núcleo 8/8. Se comprobó edición de B sin cambios en A, C ni el original, y los identificadores independientes de presupuesto. Navegador 4/4 en escritorio y móvil. Este tramo crea borradores editables. Sigue pendiente capturar por alternativa la evidencia privada, las zonas y la revisión que se enviará al cliente.

### B5 · conservar una revisión de una opción

[Escritorio](b5-revision-pc.png) · [Móvil](b5-revision-movil.png). En una opción, «Guardar revisión de esta opción» guarda una captura local con su fecha, modelo, presupuesto guardado, acabados por zona y cobertura registrada. Conserva las fichas de productos disponibles de la revisión exacta y la copia cifrada de la visita de esa opción. Se puede volver a ver el Material board guardado. Un cambio posterior al borrador no sustituye la captura. El registro queda en este navegador. La entrega al cliente tiene su propio flujo.

Con datos sintéticos se comprobó que la captura conserva el modelo previo tras editar B, que coincide el presupuesto guardado y que se recupera una nota de la visita privada. El guardado recoge la visita de la opción activa. Sigue pendiente trasladar al inicio las evidencias del estado actual con trazabilidad y decidir qué se mostrará al cliente en B8. La CI anterior de B5 hizo visible una suposición en dos pruebas de 360° que buscaban el primer desplegable. Las pruebas apuntan ahora al comparador mediante su atributo propio.

### B5 · copiar la visita del estado actual

[Escritorio](b5-traslado-pc.png) · [Móvil](b5-traslado-movil.png). La opción puede recibir fichas, notas, adjuntos y grupos vinculados a la misma revisión. «Copiar visita del estado actual» exige que la opción conserve la revisión de origen y que aún esté vacía. La copia registra el proyecto, revisión y secuencia de origen. Se conserva el original. Si la opción ya tiene evidencias o si cambian geometría o acabados, se indica el motivo y se evita sobrescribir o reasignar medidas.

Se verificó en dos tamaños el traslado de una nota sintética con identidad de origen, el rechazo del segundo traslado y la captura privada posterior. Biblioteca, visita y auditoría R03 29/29. Material board y 360° 9/9. El control de carga R03 clasificó un almacén de Reformas como laboratorio por el nombre del archivo. Se renombró el almacén, conservando el control. Un trabajo histórico de CI recibió HTTP 403 al instalar las dependencias de navegador en Ubuntu 26.04. Estos trabajos pasan a usar Ubuntu 24.04. Pendiente comprobar la CI del commit.

**Corrección de CI.** El intento de fijar Ubuntu 24.04 reprodujo el HTTP 403 del repositorio de Microsoft y cambió el contrato del workflow. Se restaura el entorno anterior. Si vuelve a fallar el aprovisionamiento se reintentará el trabajo sobre el mismo SHA. Los controles de pruebas y de preservación del flujo siguen vigentes.

### B6 · comparar revisiones guardadas

[Escritorio](b6-comparar-pc.png) · [Móvil](b6-comparar-movil.png). Material board → Alternativas de reforma → Comparar revisiones guardadas. Se eligen dos capturas y se muestran sus plantas con el mismo encuadre y escala. La tabla inicial compara pavimentos por estancia. Exige una partida por cada estancia, cantidades medidas del archivo y precios revisados. Solo calcula la diferencia sin IVA si coinciden moneda, tratamiento fiscal y cobertura documentada del precio. Si falta transporte en una alternativa o se agrupan varias estancias en una partida, explica el motivo y omite la diferencia. Sigue pendiente el resto de superficies y partidas, así como las vistas de render equivalentes.

Núcleo 13/13. Se comprobó importe comparable, exclusión de transporte, falta de cobertura e IVA distinto. La prueba de huella del dossier histórico requirió usar los bytes canónicos de Git en lugar del archivo CRLF de Windows. Navegador 4/4 en escritorio y móvil. Se comprobó el mismo encuadre en planta y la ausencia de importes sin respaldo. Pendientes CI y Preview.

### B6 · intervenciones por zona

[Escritorio](b6-zonas-pc.png) · [Móvil](b6-zonas-movil.png). La comparación de revisiones abre sus notas privadas en el navegador y coteja las caras de pared, las franjas y las zonas de suelo con el mismo identificador y dimensiones. Muestra la medición que el motor puede acreditar, el producto vinculado y el color guardado si constan en esa captura. Una zona ausente se señala como no registrada. Los precios de zona quedan pendientes de una partida propia. Las notas de otra revisión y las repeticiones de la misma zona quedan fuera del cálculo.

QA local, núcleo de visita 16/16 y navegador 4/4. Se comprobaron una zona medida de 0,09 m², la ausencia de esa zona en otra revisión y la conservación del estado pendiente sin importe heredado. B5 tuvo un fallo remoto al atravesar una puerta en móvil. El registro confirma que la puerta se abrió y el control no llegó al baño. El recorrido local pasó. Se relanzó el trabajo remoto del mismo SHA.

### B7 · salidas desde una revisión

[Escritorio](b7-salidas-pc.png) · [Móvil](b7-salidas-movil.png). En Material board se puede guardar una revisión del estado actual o de una opción, con vista general o estancia. El 360° se abre con la estancia guardada. Render IA prepara el recorrido de la vista del modelo y distingue la imagen propuesta con IA. Antes y después coteja las plantas del estado actual y de la opción guardada. La película abre el selector P12 desde una revisión de vista general. La generación real de MP4 continúa en Blender.

Render, 360° y película requieren que el proyecto activo coincida con la revisión guardada. Después de editar, el panel pide guardar una revisión nueva antes de preparar esas salidas. Las plantas guardadas siguen siendo consultables. Navegador 6/6 con comprobación en escritorio y móvil. Se probó la estancia vinculada, la comparación de plantas, la preparación de una película y el bloqueo de Render IA tras un cambio. No se generaron imágenes con IA ni películas durante la prueba.

### B8 · entregar una revisión y registrar la respuesta

[Cliente móvil](b8-cliente-movil.png) · [Estudio en escritorio](b8-estudio-pc.png). En Entregar → P7 → Entregar revisión de reforma, el estudio elige una opción guardada y descarga su HTML. También se puede llegar desde la revisión en Material board. El archivo funciona sin conexión y lleva solo el Material board y el identificador de esa revisión. El estudio lo envía por su canal habitual. El cliente descarga su preferencia o petición de cambios y puede adjuntar expresamente un audio de hasta 1 MB. La preferencia queda separada de la autorización de compra.

P7 importa el JSON devuelto y lo vincula a la captura exacta. Si ya hay una revisión posterior, la respuesta queda marcada como anterior. Una segunda importación de la misma respuesta se identifica como duplicada. El archivo de audio recibido se mantiene en el archivo local privado y se puede descargar desde la respuesta. El identificador acredita el documento al que responde el archivo. La identidad de la persona debe verificarse por el canal del estudio.

QA sintética en escritorio y móvil. Se comprobó elección, petición de cambios con WAV, importación de respuestas a una revisión anterior y rechazo del duplicado. Navegador 8/8. En esta fase la entrega es un HTML descargable con retorno por archivo. Pendiente CI, Preview y una entrega real con el estudio.

### Revisión visual en la candidata integrada

El baño principal de la plantilla tiene cuatro lados en planta y diez tramos de muro, incluidos los anfitriones de puerta y ventana. El selector agrupa los tramos por lado y mantiene la identidad del muro y de su cara. La planta y la axonometría muestran la geometría disponible aunque la escala siga estimada. El inspector identifica la vista orientativa, mantiene las medidas sin confirmar y conserva los requisitos de medición para franjas, mediciones y precios. La opción de lista sigue disponible para caras que el visor no puede representar.

La revisión visual posterior detectó que un perímetro parcialmente asociado, como el de un salón abierto o un pasillo, descartaba todo el contexto de paredes. La vista orientativa dibuja ahora los tramos rectos asociados y deja visibles los lados abiertos. Conserva los controles de medición y de huecos. Desde Revisar visita se puede volver al mismo tramo, estancia y orientación de Productos por zona. Desde el selector se puede volver a Material board.

En la revisión de Material board, los accesos a Productos por zona, comparación 360° del proyecto, ejemplo 360° y paleta aparecen antes de la lámina. Cambiar de alternativa conserva abierto el bloque A/B/C e identifica la opción en edición. La paleta muestra el estado de carga y explica los requisitos del tablero. El selector añade marcadores de mobiliario y huecos con geometría vinculada. Los nombres se guardan localmente para la visita, asociados a identificadores del modelo. La plantilla de prueba cubre sus 13 estancias. Los planos sin asociaciones de muro suficientes necesitan revisar el modelo de origen.
