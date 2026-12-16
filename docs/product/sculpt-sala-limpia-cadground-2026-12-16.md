# SCULPT · Sala limpia adaptada a agentes: ideas de cadground para OP-12, FOT-02 y G-04

**Fecha:** 16/12/2026. **Responsable:** Claude Code, por encargo del propietario. **Método:** [cartera canónica SCULPT](sculpt-metodologia-y-cartera-2026-11-10.md), con sus gates del §6 y los campos del §7, más el protocolo de sala limpia del §3 de este anexo. **Autoridad de producto:** [catálogo maestro](rubik-catalogo-maestro-mejoras-2026-11-09.md) (fila F14) y Documento Maestro (`docs/ESTADO-MAESTRO-RUBIK-SOTA.md`).
**Base de RUBIK consultada:** `master@74169a160dda` y la rama `claude/vibrant-clarke-woev1u` (PR [#380](https://github.com/Juanmaes83/floorplan-3d/pull/380), en borrador).

> **Este anexo es solo documentación. Queda guardado para implementarlo a medio plazo.** No autoriza implementación, fusión, publicación, gasto ni dependencias nuevas. Cada corte del §6 pide la orden del propietario sobre su SHA. Tampoco es un dictamen jurídico: el dictamen GOV-05 es obligatorio antes de llevar cualquier pieza a producción.

## 0. Mandato del propietario (16/12/2026)

> «OK, lo hacemos así, ahora documentamos sala limpia SCULPT adaptada a agentes. OP-12 (MCP): herramientas para que el agente inspeccione el plano (foto ortográfica, medir, comprobar si encaja) y una tarjeta para preguntar al usuario en vez de inventar. FOT-02 y G-04: importar un escaneo de visita de obra (E57 o PLY), compararlo con el plano y marcar o excluir zonas. Y lo dejamos guardado para medio plazo implementarlo.»

**Antecedente.** El 16/12/2026 se auditaron cadground y REA:

- **cadground** es GPL-3.0-only. Se descartó como donante de código y se aceptó como referencia funcional.
- **REA** no resuelve la licencia. Sirve para analizar programas sin código fuente, y cadground ya publica el suyo. Su propio aviso excluye «copiar software protegido o reproducir su código».

Por eso se eligió la sala limpia. Copiar el código o adaptarlo línea a línea queda descartado.

## 1. SOURCE · procedencia, licencia y decisión

| Campo | Valor |
|---|---|
| Referencia funcional | **cadground** 0.4.0, de Optelos y Flatlogic. Copia en [`Juanmaes83/cadground`](https://github.com/Juanmaes83/cadground) |
| Commit revisado | `1902c377024a7fecd53d13c1bd3ea656cabb7e5d` (15/12/2026) |
| Licencia | **GPL-3.0-only** (`package.json` y `LICENSE`) |
| Dependencias relevantes | OpenCascade a través de replicad (LGPL-2.1-only) y web-ifc (MPL-2.0) |
| Datos de ejemplo | Escaneos CC BY 4.0, CC BY-SA 4.0 o con permiso privado de Optelos |
| Qué es | Herramienta local que abre escaneos (nubes de puntos y mallas) y CAD. Da a un agente de IA 52 herramientas MCP para mirar, medir, reconstruir CAD y medir el ajuste con el escaneo. Es de escaneo a CAD para piezas industriales; no trata planos de vivienda, presupuesto ni entrega |
| Herramienta descartada | **REA** (`Juanmaes83/rea`, MIT, `3a988251f6f92fd6f87d9b0bb06a7e2b7df9d7ea`). Analiza binarios y webs sin código; no aporta nada ante un donante con el código publicado. No se usa |
| Decisión SOURCE | **NO GO para código.** No se copia, traduce, adapta ni sigue su estructura. **HOLD para datos:** ningún escaneo suyo entra en RUBIK ni en sus pruebas. **GO solo para ideas funcionales**, a través de la sala limpia del §3 |

**Base jurídica de la decisión.** Es la orientación del equipo y no sustituye el dictamen GOV-05.

- No protegen las ideas, los principios, los algoritmos ni el comportamiento funcional de un programa: Directiva 2009/24/CE, art. 1.2.
- Quien usa legítimamente un programa puede observarlo, estudiarlo y probarlo para entender esas ideas: art. 5.3 de la misma Directiva. En España lo recoge la LPI en los arts. 96 a 100.
- Lo que sí protege la GPL es la expresión: el código y, según el caso, su estructura, orden y organización. Por eso la persona o agente que escribe el código de RUBIK no puede haber visto el de cadground.

## 2. Qué tiene RUBIK hoy (base que no se duplica)

| Capacidad | Dónde | Estado |
|---|---|---|
| MCP local de solo lectura sobre un JSON exportado. Incluye `measure_elements` (distancia 2D entre dos IDs), `check_route_2d`, `inspect_pair_clearance`, `review_layout`, `diagnose_project` y `propose_layout` (etapa 2, no aplica nada) | `tools/rubik-mcp/` (v0.1.5, SDK MCP 1.32.1) | Integrado en laboratorio local |
| Asistente con sesiones, intenciones, propuestas y GenUI | `js/assistant-*.js` (M05) | Integrado |
| Importación y unión rígida de escaneos RoomPlan por una puerta (OP-04, donante OpenPlan3D, MIT) | `js/scan-alignment.js`, `js/plan-intake.js` | Integrado, con límites |
| Comprobaciones del plano ArchLang AL-00 a AL-05 | `js/plan-rules-*.js` | Laboratorio, PR #380 |
| FOT-02, foto a espacio métrico editable | — | ND (P6/D) |
| G-04, foto, LiDAR o IFC a métrico | — | ND (P6/D); OP-04 lo cubre solo en parte |
| Lectura de nubes de puntos E57 o PLY | — | **No existe** |
| Imagen del plano para el agente | — | **No existe** |

## 3. Protocolo de sala limpia adaptado a agentes

### 3.1 Roles

| Rol | Quién | Puede ver cadground | Qué hace |
|---|---|---|---|
| **Analista** | La sesión de Claude que redactó este anexo (`claude/vibrant-clarke-woev1u`) | Sí. Queda **contaminada** para estas piezas | Lee la referencia y escribe las fichas del §5 con palabras y diseño propios. **No escribe código de RUBIK para CG-01 a CG-07** |
| **Revisor** | Juanma | No le hace falta | Aprueba cada ficha. Comprueba que no lleva código, nombres internos ni estructura del donante (§3.2) |
| **Implementador** | Una sesión **nueva** de Claude o Codex | **No** | Escribe el código de RUBIK solo con las fichas aprobadas, el repositorio de RUBIK, normas públicas y artículos o especificaciones públicas |
| **Verificador** | Cualquier sesión o persona | Solo ejecutando las dos herramientas (caja negra) | Compara los resultados de RUBIK con datos propios. Nunca reutiliza código ni datos de cadground |

### 3.2 Qué puede llevar una ficha

| Sí | No |
|---|---|
| Qué hace la función, para quién y para qué | Código, seudocódigo calcado o fragmentos traducidos |
| Entradas, salidas, unidades, estados y errores, con nombres de RUBIK | Nombres de funciones, clases, archivos, herramientas o parámetros del donante |
| Casos límite y criterios de aceptación | Estructura de módulos, orden de llamadas o esquemas copiados del donante |
| Algoritmos públicos citados por su fuente original (artículo, norma, manual) | Comentarios, textos de interfaz o mensajes del donante |
| Formatos de archivo públicos y sus especificaciones | Escaneos, imágenes o pruebas del donante |

### 3.3 Reglas para el implementador

1. **Entorno limpio.** La sesión empieza en un contenedor sin la copia de cadground. Tiene prohibido clonarla, consultarla en la web o buscar su código. Su primer mensaje declara que no ha visto cadground.
2. **Solo fichas aprobadas.** Si una ficha es ambigua, pregunta al revisor. Nunca mira la referencia para resolver la duda.
3. **Contaminación.** Si la sesión ve código del donante por accidente, se detiene y lo anota en `PROCEDENCIA.md`. Esa pieza la rehace otra sesión limpia.
4. **Dependencias.** Solo bibliotecas con licencia compatible, revisadas pieza a pieza y anotadas: MIT, BSD, Apache-2.0, BSL-1.0; LGPL o MPL solo con dictamen y sin modificar. Una dependencia que comparta cadground no es motivo para usarla. Toda dependencia nueva requiere autorización.
5. **Datos de prueba.** Siempre sintéticos o propios con permiso. Los escaneos reales de clientes se evalúan en local y nunca se suben.

### 3.4 Procedencia

Cada corte añade `labs/sculpt/sala-limpia-cg/PROCEDENCIA.md` con lo siguiente:

- quién fue analista;
- qué fichas aprobó el propietario y en qué SHA;
- qué sesión implementó y su declaración de entorno limpio;
- qué fuentes públicas citó;
- qué dependencias usó, con licencia y huella;
- qué datos de prueba usó y su permiso.

**No se copia ningún archivo del donante.** A diferencia de ArchLang, aquí no hay carpeta `donor/`.

## 4. ISOLATE y CLASSIFY · qué ideas se toman

| Idea funcional observada en la referencia | Decisión | Piedra RUBIK |
|---|---|---|
| El agente obtiene una vista ortográfica a escala para razonar sobre planos, alzados y secciones | **GENERALISE** | CG-01 (OP-12) |
| El agente mide entre puntos libres, con desnivel y ángulo | **GENERALISE**, ampliando el `measure_elements` existente | CG-02 (OP-12) |
| El agente mide si una geometría «encaja» con una referencia, con tolerancia declarada y cobertura en los dos sentidos | **GENERALISE** | CG-03 (OP-12), núcleo compartido con CG-06 |
| El agente pregunta al usuario con una tarjeta persistente en vez de inventar | **GENERALISE** | CG-04 (OP-12 y M05) |
| Abrir nubes de puntos E57 y PLY en local | **GENERALISE** | CG-05 (G-04) |
| Comparar el escaneo con el plano | **GENERALISE** | CG-06 (G-04 y FOT-02) |
| Marcar zonas del escaneo y excluirlas del cálculo sin tocar el archivo original | **GENERALISE** | CG-07 (G-04) |
| Reconstrucción de CAD (B-spline, Poisson, PolyFit), dron virtual, chat con varios agentes, exportar STEP | **REMOVE** (fuera de alcance) | — STEP queda para cuando lo pida un cliente |

## 5. Fichas funcionales

Todas las fichas comparten estas reglas:

- unidades en mm enteros, como `FloorPlanProjectV1`;
- textos visibles en ES, EN y ZH por `t()`, y nombres visibles por `nm()` / `window.FloorPlanDisplayName` (sin chino en ES/EN);
- el MCP sigue siendo de solo lectura (no escribe en el proyecto);
- toda salida lleva la huella SHA-256 del JSON leído;
- ninguna salida dice «cumple» ni certifica una medida.

### CG-01 · Imagen ortográfica del plano para el agente (OP-12)

- **Para qué.** El agente «ve» el plano a escala constante antes de opinar, en vez de deducirlo solo de listas de coordenadas.
- **Diseño propio de RUBIK.** La imagen se genera **desde el JSON exportado**, de forma determinista y sin WebGL ni navegador, reutilizando el dibujo 2D que ya usa RUBIK. No depende del editor en vivo ni lo cambia.
- **Entradas:**
  - planta;
  - encuadre: todo, o una estancia o un elemento por ID con margen en mm;
  - capas: muros, huecos, estancias, muebles, cotas y rejilla;
  - tamaño máximo en píxeles;
  - formato SVG o PNG.
- **Salida:**
  - la imagen;
  - la escala (mm por píxel) y el origen, para que el agente convierta un píxel en coordenadas del plano;
  - la lista de capas dibujadas;
  - avisos, por ejemplo de escala estimada o de elementos fuera del encuadre.
- **Más adelante.** Un corte de sección a una altura dada y alzados por muro. Requiere el modelo 3D y queda como opción.
- **Casos límite:**
  - plano vacío;
  - una planta sin escala real (aviso visible);
  - un encuadre de una estancia inexistente (error claro);
  - nombres en chino guardados (se dibujan por `nm()`).
- **Aceptación:**
  - el mismo JSON da la misma imagen;
  - una cota medida sobre la imagen con la escala devuelta coincide con la del JSON a ±1 px;
  - no hay red;
  - no se modifica el archivo.

### CG-02 · Medir entre puntos libres (OP-12)

- **Para qué.** Hoy `measure_elements` mide en 2D entre dos IDs. Falta medir entre puntos cualesquiera, también los que el agente lee sobre la imagen de CG-01.
- **Entradas:** dos o tres puntos `{x, y}` en mm, o en píxeles de una imagen de CG-01 junto con su escala, y la altura opcional de cada punto.
- **Salida:**
  - distancia en planta;
  - desnivel y distancia 3D si hay alturas;
  - rumbo;
  - ángulo A-B-C si hay tres puntos;
  - el elemento más cercano a cada punto (muro, hueco o estancia), con su distancia.
- **Casos límite:** puntos iguales, puntos fuera de la planta y píxeles fuera de la imagen.
- **Aceptación:** pruebas con valores conocidos a mano y la misma salida para la misma entrada.

### CG-03 · Comprobar si encaja (OP-12; núcleo compartido con CG-06)

- **Para qué.** Medir cuánto se parece una geometría de RUBIK a una referencia. Primer uso: el plano frente a un levantamiento o escaneo (CG-06). Segundo uso: una propuesta frente al plano vigente.
- **Entradas:**
  - geometría A, por ejemplo los muros del plano;
  - referencia B, puntos o segmentos;
  - **tolerancia declarada obligatoria en mm.** No hay valor por defecto, con el mismo criterio que la holgura de `review_layout`;
  - ámbito: todo, o una estancia o zona;
  - zonas excluidas (CG-07).
- **Salida:**
  - en los dos sentidos, A→B y B→A: porcentaje dentro de la tolerancia, mediana y máximo de la desviación;
  - lista de los tramos de muro que más se desvían;
  - método usado, incluida la densidad de puntos si B es una nube;
  - límites: las distancias no tienen signo y no se tiene en cuenta lo que tapa a qué.
- **Algoritmos públicos permitidos:**
  - distancia de punto a segmento (ya existe en `js/scan-alignment.js`);
  - búsqueda del vecino más cercano con rejilla uniforme o árbol k-d;
  - si hace falta alinear antes, ICP (Besl y McKay, 1992) sobre una alineación inicial dada.
- **Lectura del resultado.** «Encaja» significa solo «dentro de la tolerancia declarada en el ámbito evaluado». Nunca indica que algo esté completo ni que cumpla.
- **Aceptación:**
  - casos sintéticos con desviación conocida: muro desplazado 20 mm con tolerancia de 10 mm o de 30 mm;
  - nube incompleta;
  - zona excluida;
  - rendimiento medido con 1 y 5 millones de puntos.

### CG-04 · Tarjeta para preguntar al usuario (OP-12 y M05)

- **Para qué.** Cuando al agente le falta un dato, como la altura libre, el uso de una estancia o qué escaneo vale, lo pregunta en vez de inventarlo.
- **Diseño propio de RUBIK:**
  1. **MCP.** Se usa primero la petición estándar de datos al usuario del protocolo MCP (*elicitation*) si el cliente la admite. Si no, la herramienta devuelve una «pregunta pendiente» estructurada y el agente se detiene en ese punto.
  2. **Asistente M05.** Una tarjeta en el panel del Asistente muestra la pregunta, hasta seis opciones y respuesta libre. Es persistente, no bloquea el resto del trabajo y guarda la respuesta en la sesión.
- **Límites:**
  - no sirve para pedir permisos, autorizaciones ni gasto, que siguen su propio flujo de confirmación;
  - no guarda datos personales fuera de la sesión;
  - la pregunta y las opciones pasan por `t()`.
- **Aceptación:**
  - la tarjeta aparece y se responde en ES, EN y ZH, sin chino en ES/EN;
  - la respuesta llega al agente en el mismo hilo;
  - una pregunta sin responder no bloquea las demás acciones.

### CG-05 · Abrir un escaneo de visita de obra en E57 o PLY (G-04)

- **Para qué.** El técnico lleva a RUBIK la nube de puntos tomada en la visita de obra.
- **Formatos:**
  - **PLY**, especificación pública de 1994, ASCII y binario. three.js incluye `PLYLoader` (MIT), pero RUBIK no lo tiene en `vendor/three`; añadirlo requiere autorización.
  - **E57**, norma ASTM E2807. Candidatos a revisar: la biblioteca libE57Format (licencia a confirmar, se espera BSL-1.0) compilada a WebAssembly, o un lector propio a partir de la norma. La elección depende de la licencia y del coste de la norma, y se documenta en el corte.
- **Comportamiento:**
  - se lee **en local**, en un *worker*, sin subir el archivo;
  - se detectan las unidades y, si faltan, se preguntan con CG-04;
  - se reduce la muestra para verla, con tope de puntos y memoria declarado;
  - la nube se muestra como **capa de referencia** sobre el plano 2D y en la vista 3D;
  - **no se escribe en la geometría del proyecto.** La referencia guarda nombre, huella y transformación, nunca la nube completa.
- **Casos límite:**
  - archivo corrupto, demasiado grande o sin unidades;
  - E57 con varios escaneos;
  - PLY con caras: se trata como puntos y se avisa.
- **Aceptación:**
  - nubes sintéticas de tamaño y medidas conocidos (habitación de 4×3×2,5 m);
  - medida en RUBIK igual a la sintética a ±1 mm;
  - sin red;
  - memoria máxima medida.

### CG-06 · Comparar el escaneo con el plano (G-04 y FOT-02)

- **Para qué.** Saber dónde el plano de RUBIK no coincide con la obra real antes de presupuestar.
- **Comportamiento:**
  1. **Alinear.** Por dos o tres puntos de control que marca el usuario, o con la unión de OP-04 si procede. Después, opcionalmente, un ajuste fino con ICP (CG-03).
  2. **Cortar.** Se toma una franja horizontal de la nube a una altura de muros configurable, por defecto entre 1,0 y 1,5 m, y se proyecta a planta.
  3. **Comparar.** Con el núcleo de CG-03 y la tolerancia declarada.
  4. **Mostrar.** Mapa de desviación por tramo de muro con escala de color y valor numérico, más una lista ordenada «revisar este muro».
- **Salida.** Solo informe. **Corregir el plano es otra decisión:** se hace como propuesta revisable con ProposalV1, aplicar y deshacer, nunca de forma automática.
- **FOT-02.** Usa el mismo comparador cuando la referencia venga de una foto con escala conocida. No se infiere la escala con IA.
- **Aceptación:**
  - plano sintético frente a nube sintética con un muro movido 50 mm: se detecta ese muro y solo ese;
  - plano correcto: sin avisos;
  - zona excluida: no cuenta.

### CG-07 · Marcar y excluir zonas del escaneo (G-04)

- **Para qué.** Quitar del cálculo lo que no es obra, como muebles, personas, reflejos, el exterior o andamios, sin tocar el archivo original.
- **Comportamiento:**
  - se marca con caja en planta, polígono o pincel sobre la vista;
  - cada zona tiene nombre, color y uno de dos estados: **visible u oculta** (solo afecta a la vista) y **excluida o incluida** (solo afecta a CG-03 y CG-06). Son estados independientes;
  - las zonas se guardan junto a la referencia del escaneo, por huella del archivo, y se pueden deshacer;
  - el archivo de la nube **nunca** se reescribe.
- **Casos límite:**
  - zonas que se solapan: gana la exclusión y se avisa;
  - escaneo sustituido por otro con distinta huella: las zonas quedan marcadas «de otro escaneo».
- **Aceptación:**
  - una zona excluida cambia el resultado de CG-06 de forma predecible;
  - ocultar no cambia el cálculo;
  - deshacer devuelve el estado anterior.

## 6. Cortes propuestos (medio plazo, no autorizados)

| Corte | Piedras | Depende de | Gates |
|---|---|---|---|
| **SL-0** | Aprobación de las fichas CG-01 a CG-07 por el propietario y alta de IDs en el catálogo | — | HUMAN REVIEW de las fichas |
| **SL-A · OP-12 inspección** | CG-01, CG-02, CG-03 (núcleo) y CG-04. **Se hará junto con IN-A** (decisión del propietario, 16/12/2026; [anexo de interiorismo §10](sculpt-interiorismo-roomsketch-2026-12-16.md#10-decisión-del-propietario-16122026)) | SL-0; MCP local v0.1.5 | TEST (sintéticos y regresión del MCP), PREVIEW local, HUMAN REVIEW |
| **SL-B · Escaneo de obra** | CG-05, CG-06 y CG-07 | SL-A (núcleo CG-03 y CG-04); autorización de dependencias (PLY, E57) | Las de SL-A más memoria y rendimiento medidos, privacidad (sin subida) y GOV-05 |

**Orden recomendado.** Después de cerrar la cola ArchLang (AL-06 a AL-09) y el hito A, salvo otra orden. SL-A puede adelantarse porque solo toca el MCP local y el Asistente.

**Antes de producción.** Hace falta el dictamen GOV-05 sobre la sala limpia y las dependencias. Fusionar y publicar llevan sus dos autorizaciones separadas.

## 7. Registro de piedras (campos del §7 de la cartera)

| Alias | ID maestro | Fuente | Licencia del resultado | Estado | Autoridad del dato | Riesgos |
|---|---|---|---|---|---|---|
| CG-01 | OP-12 | Ficha §5 (idea observada en cadground `1902c377`) | La de RUBIK; código propio | **ficha redactada** | `FloorPlanProjectV1` | Imagen distinta del editor en vivo; escala estimada |
| CG-02 | OP-12 | Ficha §5 | La de RUBIK | **ficha redactada** | `FloorPlanProjectV1` | Confundir medida orientativa con medida certificada |
| CG-03 | OP-12, G-04 | Ficha §5; ICP (Besl y McKay, 1992) | La de RUBIK | **ficha redactada** | Proyecto y referencia | Tolerancia por defecto inventada (prohibida); rendimiento |
| CG-04 | OP-12, M05 | Ficha §5; especificación MCP (*elicitation*) | La de RUBIK | **ficha redactada** | Sesión del Asistente | Usarla para permisos o gasto (prohibido) |
| CG-05 | G-04 | Ficha §5; PLY (1994), ASTM E2807 | La de RUBIK; dependencia a revisar | **ficha redactada** | Referencia externa (no geometría) | Licencia del lector E57; memoria; datos de clientes |
| CG-06 | G-04, FOT-02 | Ficha §5 | La de RUBIK | **ficha redactada** | Informe; cambios solo por ProposalV1 | Alineación mala que parezca desviación real |
| CG-07 | G-04 | Ficha §5 | La de RUBIK | **ficha redactada** | Referencia externa | Zonas huérfanas al cambiar de escaneo |

«Ficha redactada» es anterior a «identificada → clonada → …» del §7 de la cartera. Aquí no se clona nada.

## 8. Decisiones pendientes del propietario

1. Aprobar o corregir las fichas CG-01 a CG-07 (corte SL-0).
2. Confirmar los IDs: OP-12 para CG-01 a CG-04, y G-04 / FOT-02 para CG-05 a CG-07.
3. Decidir cuándo se abre SL-A: tras AL-09 y el hito A, o antes. **16/12/2026: decidido que SL-A se hará junto con IN-A**; la fecha de apertura sigue pendiente.
4. Autorizar, llegado SL-B, las dependencias de lectura PLY y E57 tras revisar sus licencias.
5. Encargar el dictamen GOV-05 sobre la sala limpia antes de producción.

## 9. Bloque para el Documento Maestro

> **Sala limpia SCULPT · cadground (16/12/2026).** Por orden del propietario se documenta, para implementarlo a medio plazo, una sala limpia adaptada a agentes. cadground (Optelos y Flatlogic, `1902c377`) es GPL-3.0-only: NO GO para código y HOLD para sus datos. Solo se toman ideas funcionales. Un analista redacta las fichas, el propietario las aprueba y una sesión nueva que nunca vio cadground escribe el código. Siete fichas en `docs/product/sculpt-sala-limpia-cadground-2026-12-16.md` (fila F14 del catálogo):
> - **OP-12:** imagen ortográfica del plano, medir entre puntos, comprobar si encaja con tolerancia declarada y tarjeta para preguntar al usuario;
> - **G-04 y FOT-02:** abrir escaneos E57 o PLY en local, compararlos con el plano y marcar o excluir zonas sin tocar el archivo.
>
> Cortes SL-0, SL-A y SL-B, no autorizados. Requieren dictamen GOV-05 antes de producción. REA (MIT) se evaluó y no se usa.
