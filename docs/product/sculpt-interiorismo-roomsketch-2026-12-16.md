# SCULPT · Auditoría de interiorismo: RoomSketch, Planner 5D y cinco repositorios

**Fecha:** 16/12/2026. **Responsable:** Claude Code, por encargo del propietario. **Método:** [cartera canónica SCULPT](sculpt-metodologia-y-cartera-2026-11-10.md) y el protocolo de sala limpia del [anexo de cadground](sculpt-sala-limpia-cadground-2026-12-16.md#3-protocolo-de-sala-limpia-adaptado-a-agentes). **Autoridad de producto:** [catálogo maestro](rubik-catalogo-maestro-mejoras-2026-11-09.md) (fila F15) y Documento Maestro (`docs/ESTADO-MAESTRO-RUBIK-SOTA.md`).
**Base de RUBIK consultada:** `master@74169a160dda` y la rama `claude/vibrant-clarke-woev1u` (PR [#380](https://github.com/Juanmaes83/floorplan-3d/pull/380), en borrador).

> **16/12/2026 · Anexo aprobado por el propietario (IN-0).** IN-A se hará junto con SL-A. Orden expresa: «déjalo documentado y guardado, no ejecutes código». La aprobación no autoriza implementación: abrir IN-A y SL-A requiere una orden nueva ([§10](#10-decisión-del-propietario-16122026)).

> **Este anexo es solo documentación.** No autoriza implementación, fusión, publicación, gasto, cuentas en servicios de terceros ni claves de API. Cada corte del §6 pide la orden del propietario sobre su SHA. Tampoco es un dictamen jurídico: el dictamen GOV-05 es obligatorio antes de producción.

## 0. Mandato del propietario (16/12/2026)

> «Audita estos enlaces, accede, navega y audita. Además revisa las imágenes adjuntas y lo compares contra nuestro código y nuestro repo y me digas si nos interesa o no […]. Esto sí que nos interesa y muchísimo. Audita, entrega un documento con enlaces, con ingeniería inversa junto con nuestra metodología SCULPT podemos aprovechar al máximo.»

Enlaces recibidos:

| Enlace | Tipo |
|---|---|
| <https://roomsketch.vercel.app/projects/new> | Editor web (SaaS) |
| <https://roomsketch.vercel.app/assets> | Biblioteca de recursos (SaaS) |
| <https://roomsketch.vercel.app/docs/mcp> | Documentación del MCP (SaaS) |
| <https://github.com/Juanmaes83/awesome-interior-design> | Lista de recursos |
| <https://github.com/gdoaju/interior-design-software> | Lista de programas |
| <https://github.com/immex-tech/decor8ai-sdk> | SDK de una API de pago |
| <https://github.com/narender-rk10/Gen-AI-Home-Interior-Designer> | Demo de IA generativa |
| <https://github.com/SamurAIGPT/ai-real-estate-stager> | SaaS de *virtual staging* |
| Cinco capturas: RoomSketch (recurso, cubierta, biblioteca y portada) y precios de Planner 5D | Imágenes adjuntas |

**Los enlaces `/fork` no se han ejecutado.** Hacer un fork crea repositorios en tu cuenta de GitHub, y esa decisión es tuya. Los repositorios se han auditado en copias locales de solo lectura.

## 1. Cómo se ha auditado y qué no se ha hecho

**Qué se hizo:**
- **Webs.** Se navegaron como un visitante anónimo con Chromium (Playwright): portada, editor con la plantilla de piso, biblioteca, documentación del MCP, comunidad, y los precios, la página WebMCP, el plugin de Claude y el estimador de reparaciones de Planner 5D. Con `curl` el control de seguridad de Vercel devolvía 403; con el navegador, la respuesta fue normal.
- **Repositorios.** Se clonaron en local, en solo lectura, con un clon superficial. Se registran el SHA, la licencia y los archivos.

**Qué no se hizo, por protección legal:**
- no se ha creado ninguna cuenta;
- no se ha conectado ningún MCP de terceros;
- no se ha usado ninguna clave de API;
- no se han descargado modelos 3D ni texturas;
- no se ha descompilado ni copiado el código JavaScript de ninguna web;
- no se ha intentado saltar ningún control.

**Qué entendemos por ingeniería inversa.** Observar cómo se comporta una web pública y documentar sus ideas con palabras propias. No es copiar su código ni sus recursos.

**Privacidad.** Una de las capturas recibidas muestra datos personales de la cuenta del propietario en una ventana de inicio de sesión. **No se reproduce en este documento ni se sube al repositorio.** Las capturas de webs de terceros quedan solo en local.

## 2. Ficha de cada fuente (SOURCE)

| Fuente | SHA o fecha | Licencia | Decisión |
|---|---|---|---|
| **RoomSketch** (<https://roomsketch.vercel.app>) | Navegado el 16/12/2026 | **Propietario.** Pie de página «© 2026 RoomSketch. All rights reserved.» Las páginas de Términos y Privacidad dan 404. No hay repositorio público: la búsqueda en GitHub solo encuentra proyectos homónimos sin relación | **NO GO para código, recursos y marca. GO solo ideas por observación**, en sala limpia |
| **Planner 5D** (<https://planner5d.com>): [precios](https://planner5d.com/pricing), [WebMCP](https://planner5d.com/ai/webmcp), [plugin de Claude](https://planner5d.com/ai/claude-plugin), [estimador de reparaciones](https://planner5d.com/repairestimator) | Navegado el 16/12/2026 | Propietario (Planner5D UAB, Vilna) | **GO solo ideas** |
| **Plugin de Claude de Planner 5D** ([`planner5d/claude-ui`](https://github.com/planner5d/claude-ui)) | `e5f9c95b008f2159a02b34ac6fbe1d69e7ebc44b` (18/11/2026) | **Apache-2.0**, con NOTICE y TRADEMARKS. La marca no se puede usar | **GO para adaptar el patrón de su habilidad** (`skills/check-floor-plan/SKILL.md`), con atribución y NOTICE. No hay más código que copiar: el servidor MCP es remoto y de pago |
| [`Juanmaes83/awesome-interior-design`](https://github.com/Juanmaes83/awesome-interior-design) (fork de `mrspartak/awesome-interior-design`) | `f36ec82f9b98cb7bd834f83729635051fd1a3432` (14/12/2026) | **Sin archivo de licencia** | **Directorio de consulta.** Los enlaces son hechos; no se republica la lista |
| [`gdoaju/interior-design-software`](https://github.com/gdoaju/interior-design-software) | `1201ecfb1d3f5fbbe34fef91a5c836f5ab9db63c` (09/10/2025) | Sin licencia; es un artículo comercial | **Solo lista de competidores.** Sus cifras (por ejemplo «±2 cm») no están verificadas |
| [`immex-tech/decor8ai-sdk`](https://github.com/immex-tech/decor8ai-sdk) | `472383649596a2c75722ed1f38cf532f7222e0d2` (07/02/2026) | **SDK MIT; la API es propietaria y de pago.** Su contrato de API prohíbe «derivar las ideas o algoritmos» de la API, salvo lo que permita la ley. Las imágenes generadas son de quien llama | **GO como proveedor candidato** de FOT-01, con autorización de gasto y GOV-05. **No se integra su SDK:** se llamaría desde nuestro adaptador de proveedor |
| [`narender-rk10/Gen-AI-Home-Interior-Designer`](https://github.com/narender-rk10/Gen-AI-Home-Interior-Designer) | `154fff25044926ae3b6330527e0321aea27052f5` (20/04/2025) | **CC BY-NC-ND 4.0**: no comercial y sin obras derivadas | **NO GO.** No aporta nada que no cubran FOT-01 e IMG |
| [`SamurAIGPT/ai-real-estate-stager`](https://github.com/SamurAIGPT/ai-real-estate-stager) | `b76c4b92e571966b09a8fee1f55f455f6e70ed38` (27/07/2026) | «MIT Licensed» en el README, **sin archivo LICENSE** ni campo en `package.json` | **GO solo ideas** hasta confirmar la licencia. Contiene dos malas prácticas que no debemos copiar (§3.5) |

## 3. Qué ofrece cada fuente

### 3.1 RoomSketch: editor y biblioteca

Observado en el editor (`/projects/new?template=apartment`) y en las capturas:

- **2D y 3D a la vez.** Vista partida (3D, 2D o las dos) y modos de inspección Sólido, Corte y Rayos X. La primera vez muestra la pista «See inside · Try Cutaway».
- **Barra de herramientas.** Cada herramienta lleva su atajo de teclado: seleccionar (V), desplazar (H), estancia (R), puerta (D), ventana (N), arco, escalera (S), etiqueta (A), mueble (F) y borrar. También hay tira LED, luz tubular y acera. Un contador muestra estancias, muros, objetos y escaleras.
- **Cubierta por planta.** Forma ninguna, plana, a dos aguas, a cuatro aguas, a un agua o compuesta. Se aplica a toda la cubierta o por secciones y «sigue a las estancias automáticamente».
- **Revisar y reparar** (botón «Review & repair ✓»).
- **Otras funciones del editor:**
  - punto de control para comparar versiones;
  - nombre alternativo;
  - importar una imagen para calcar;
  - plantillas de estancia;
  - altura de techo editable.
- **Tramos de muro de tres tipos:** macizo, barandilla y abierto.
- **Ambiente** en una sola píldora: dirección del sol, hora del día y clima.
- **Paseo** (*Walk Mode*), **Vistas** y **Vista previa**.
- **Actividad del agente** visible dentro del editor (panel «Architect activity»).
- **Borrador sin cuenta.** Se dibuja antes de registrarse; el aviso «Sign in to save» aparece al guardar.
- **Biblioteca** (`/assets`): **454 recursos.**

  | Grupo | Recursos | Detalle |
  |---|---|---|
  | Muebles | 158 | 15 familias |
  | Iluminación | 12 | |
  | Arquitectura | 23 | Puertas, ventanas, huecos y escaleras |
  | Exterior | 15 | |
  | Materiales | 246 | Baldosa 100, madera 30, piedra 33, ladrillo 24, tela 20, entre otros |

  Cada ficha tiene:
  - visor 3D (girar y acercar);
  - acabado y medidas (ancho × fondo × alto, más la altura del asiento);
  - **muestras de tapizado con color personalizado y «restaurar original»**;
  - «ver la pieza a juego», por ejemplo el sofá de la misma colección;
  - **copiar el ID del recurso**;
  - «abrir el editor».
- **Producto.**
  - Plan gratuito con un proyecto y el MCP incluido. Pro añade paseo, acabados y enlace para el cliente; Studio, equipos.
  - Comunidad de proyectos públicos ordenados por estrellas.
  - Exportación 2D en SVG, PNG y PDF.
  - Vistas 3D (planta, isométrica, frontal y lateral) y conjunto de presentación en ZIP.

### 3.2 RoomSketch: el MCP ([`/docs/mcp`](https://roomsketch.vercel.app/docs/mcp))

Es el hallazgo más valioso para RUBIK: un **MCP remoto que escribe en el proyecto con garantías**. Ideas observadas, descritas con nuestras palabras:

1. **Primero se previsualiza y luego se aplica.**
   - El agente pide una vista previa de un lote de cambios, que no se guarda.
   - El usuario la aprueba.
   - Se aplica con el **recibo de la vista previa, la revisión de partida y un identificador de reintento**.
   - Si el proyecto cambió entretanto, se rechaza y hay que volver a previsualizar.
2. **Historial para el agente.**
   - listar revisiones;
   - ver una revisión;
   - ver los cambios desde una revisión conocida;
   - restaurar una revisión;
   - **deshacer el último cambio del agente** sin tocar los del usuario.
3. **Descubrimiento.** El agente puede leer:
   - capacidades, unidades y límites de la cuenta;
   - el esquema de construcción con sus campos;
   - una guía de diseño por actividades del espacio;
   - el catálogo con búsqueda por uso y materiales por superficie.
4. **Comprobaciones:**
   - validar el proyecto (medidas y límites de huecos, con la advertencia de que «no es una evaluación normativa»);
   - comprobar la distribución (colisiones, huecos, circulación e iluminación, de forma heurística);
   - comprobar rutas con una holgura pedida;
   - resumen de holguras por estancia.
5. **Comparar dos o tres propuestas contra el mismo encargo**, con vistas previas y **cobertura de requisitos**. El agente entrega además una **lista de requisitos con su estado** y declara lo que no ha podido hacer o ha aproximado.
6. **Plantillas de estancia** con sus supuestos de distribución, además de amueblar y aplicar un estilo, siempre con revisión previa.
7. **Objetos a medida.** El agente propone un objeto hecho de cajas y cilindros, y solo se crea tras la aprobación del dueño.
8. **Imágenes esquemáticas** en SVG o PNG del proyecto o del borrador, y **exportaciones en segundo plano** (JSON, PNG, PDF, DXF y GLB aproximado).
9. **Accesos:**
   - inicio de sesión en el navegador (OAuth) o token manual **limitado a proyectos concretos**;
   - caducidad de 30 días (OAuth) o 90 días (token manual), y revocación;
   - 120 peticiones por minuto y 100 operaciones por lote;
   - mismas reglas para Codex, Claude Code, Claude.ai y ChatGPT, más un plugin local de Claude Code.

### 3.3 Planner 5D (capturas y webs)

- **Herramientas de IA:** Copilot, AI Studio, **Web MCP**, plugin de ChatGPT y Codex, **plugin de Claude**, conversor de planos, **estimador de reparaciones** y herramientas de interiorismo. En la web, el enlace del menú «Web MCP» da «Not found»; la página correcta es `/ai/webmcp`.
- **Productos y plataformas:** importar modelos 3D, *mood boards*, visita 360, colaboración, **escáner de vivienda**, contratar diseñador; iOS, Android, macOS, Windows y visionOS.
- **Precios** (en la web en USD; en la captura, en EUR):

  | Plan | Precio anual | Créditos al mes |
  |---|---|---|
  | Free | 0 | 0, con paquetes sueltos |
  | Premium | 4,99 al mes (59,99 al año) | 100 |
  | Professional | 33,33 al mes (399,99 al año) | De 1.000 a 8.000, por asientos, con prueba de 7 días y 50 créditos |

  Los créditos se comparten entre Copilot y AI Studio.
- **WebMCP.** Las herramientas **las expone la propia página abierta**, con la sesión del usuario. No hay servidor MCP que instalar: el agente con navegador integrado usa la pestaña abierta. Es una propuesta emergente; hay que verificar su estado de estandarización.
- **Plugin de Claude (Apache-2.0).** Su habilidad de importar planos fija reglas muy maduras:
  - la escala solo se fija con **un tramo medido con extremos claros**;
  - las **medidas medidas y las inferidas se mantienen separadas**, y las ilegibles se marcan como desconocidas;
  - la operación **gratuita** y la **de pago** están separadas, y un fallo de la gratuita **nunca** dispara la de pago;
  - los **identificadores son idempotentes**: un reintento recupera la petición anterior en vez de repetirla;
  - las credenciales nunca aparecen en el chat.
- **Estimador de reparaciones.** El usuario sube el **informe de inspección en PDF**. Recibe:
  - una estimación inicial en 10 a 30 segundos;
  - en menos de 3 horas, un documento con **cada reparación**, su **criticidad** y dos costes (calidad y económico), ajustados por código postal;
  - recomendaciones para vendedor o comprador.

  Cuesta 39,99 USD.

### 3.4 Decor8 AI (SDK)

Operaciones sobre fotos:

- amueblar una estancia vacía (*virtual staging*) o proponer un diseño (más de 50 estilos y 25 tipos de estancia);
- **pintar paredes** con un código de color;
- **cambiar el color de los muebles de cocina**;
- **reformar cocina o baño**;
- quitar objetos (con máscara opcional);
- preparar paredes, cambiar el cielo o el jardín;
- pasar de boceto a render;
- mejorar la resolución.

Ofrece SDK en Python, JavaScript y Dart, un nodo de ComfyUI y plugins de WordPress y Wix.

### 3.5 EstateStager (ai-real-estate-stager)

**Ideas útiles:**
- comparador **antes y después** con una barra que se arrastra, con ratón o dedo;
- prompt construido a partir del tipo de estancia y el estilo, **editable, con botón para restaurar** el original;
- trabajos asíncronos con estado (generando, terminado o fallido), aviso del proveedor por *webhook* y consulta periódica cada 4 s;
- créditos con «saldo insuficiente» (402) antes de llamar al proveedor.

**Malas prácticas que no se copian:**
- guarda en la base de datos, en claro, la clave de API del usuario;
- si no hay clave, devuelve **fotos de stock de Unsplash como si fueran el resultado**: un resultado falso presentado como real.

### 3.6 Listas

- **awesome-interior-design** sirve como directorio de:
  - bibliotecas PBR: Architextures, Lightbeans, FreePBR, 3D Textures, Poliigon gratis; cada una con su licencia, por revisar en OP-10;
  - TrueDraft CAD (AGPL-3.0: HOLD para código);
  - plantillas de contrato, propuesta, cuestionario del cliente y estructuras de honorarios, útiles para el expediente y AL-12 (encargo);
  - un test de estilo para el cliente.
- **interior-design-software**: 14 competidores (Homestyler, Planner 5D, SketchUp, Coohom, RoomSketcher, Cedreo, Chief Architect, Sweet Home 3D, Live Home 3D, HomeByMe, Roomle, Floorplanner, PlanningWiz y AutoCAD Architecture). Sirve como lista de referencia.

## 4. Comparación con RUBIK

| Capacidad | RoomSketch / Planner 5D | RUBIK hoy | Hueco |
|---|---|---|---|
| Plano 2D y 3D en vivo, varias plantas, escaleras | Sí | Sí (editor, edificio y NAV-3D) | — |
| Paseo en primera persona, visita del cliente | Sí (Pro) | Sí (visita multiplanta, minimapa y Waypoint) | — |
| Sol y hora del día | Sí, con clima | Sí (solar, sin clima) | Pequeño |
| Corte y rayos X en 3D | Sí | Secciones en Blueprint (P3); en el visor 3D, por verificar | **Medio** |
| Muro macizo, barandilla o abierto | Sí | Por verificar | Pequeño o medio |
| Cubiertas por forma y por planta | Sí | Volúmenes exteriores con cubierta y antepecho (`js/exterior-volumes.js`) | Por contrastar |
| Calcar sobre imagen y reconocer planos | Sí | Sí (`js/tracing-ui.js`, `js/plan-intake.js`, R01 en laboratorio) | Reglas de escala del §3.3 |
| Biblioteca pública con ID, medidas y variantes de color | Sí (454) | Catálogo interno (`js/asset-catalog.js`, CAT-IA), sin página pública ni muestras de tapizado | **Medio** |
| Exportar SVG, PNG, PDF, DXF y GLB, y láminas en ZIP | Sí | Sí (Entregar, Studio, K15 DXF, GLB) | — |
| Revisiones y comparación | Punto de control | Sí (`js/revision-compare-core.js`) | — |
| **MCP con escritura revisada** | **Sí, remoto** | MCP local **de solo lectura**, más `propose_layout` en etapa 2, que nunca aplica | **Grande** (OP-12, etapas 3 y 4) |
| Varias propuestas frente al encargo, con lista de requisitos | Sí | ProposalV1 y opciones (`js/proposal-options-core.js`) sin cobertura de requisitos | **Grande** (AL-12) |
| Actividad del agente visible en el editor | Sí | El Asistente M05 en su panel | Medio |
| Reglas del plano | Heurísticas | **ArchLang AL-00 a AL-05** (57 comprobaciones medidas) y perfil España en curso | **Ventaja de RUBIK** |
| **Presupuesto, mediciones y expediente** | No (Planner 5D: estimador de reparaciones aparte) | **Sí** (Presupuestar, visita de obra B1, Entregar) | **Ventaja de RUBIK** |
| **Presupuesto desde un informe de inspección** | Planner 5D, 39,99 USD | No | **Grande y muy alineado** |
| Reforma sobre foto (staging, pintura, cocina, baño) | Decor8, EstateStager, Planner 5D AI Studio | FOT-01 en simulación; falta un proveedor real (IMG-04 y GOV-05) | Grande, depende de gasto |
| Comparador antes y después | EstateStager | Comparadores de revisión y propuesta, sin barra sobre foto | Pequeño |
| MCP expuesto por la propia página (WebMCP) | Planner 5D | No | **Grande y barato para RUBIK**, que no tiene servidor |
| Precios por créditos | Planner 5D | Decisión ECO-02 pendiente | Información para decidir |

**Conclusión.** **Sí nos interesa, y mucho, pero como fuente de ideas, no de código.**

- **No interesa:** el editor de RoomSketch o de Planner 5D. RUBIK ya hace casi todo eso y además presupuesta.
- **Sí interesa:**
  1. su forma de dejar que **un agente modifique el proyecto con garantías** (vista previa, recibo, revisión y deshacer);
  2. **comparar propuestas contra el encargo**;
  3. **presupuestar desde un informe de inspección**;
  4. **WebMCP** para una app sin servidor como la nuestra;
  5. la **ficha de recurso** con variantes de color.

## 5. Piedras propuestas (fichas en el registro del §7)

| Alias | Qué es | Destino en RUBIK | Prioridad | Fuente de la idea |
|---|---|---|---|---|
| **IN-01** | Escritura del agente con vista previa, recibo, revisión de partida, reintento idempotente, conflicto de revisión, «deshacer el último cambio del agente», «cambios desde la revisión N» y capacidades con límites | OP-12 etapas 3 y 4, AL-15, ProposalV1 | **Alta** | RoomSketch (observación), plugin de Planner 5D (Apache-2.0) |
| **IN-02** | Comparar 2 o 3 propuestas contra el encargo, con lista de requisitos y su estado, y declaración de aproximaciones | AL-12 (encargo), ProposalV1, M05 | **Alta** | RoomSketch |
| **IN-03** | Presupuesto de reparaciones desde un informe técnico en PDF (inspección, ITE o IEE): partidas con criticidad y coste de calidad y económico, con precios de nuestra base | Presupuestar, visita de obra B1, R01 o intake | **Alta** | Planner 5D (idea) |
| **IN-04** | WebMCP: la propia app de RUBIK expone herramientas (leer el proyecto, proponer y aplicar con IN-01) al agente del navegador, sin servidor y con la sesión local | OP-12, alternativa al MCP remoto | **Alta**, tras verificar el estándar | Planner 5D (idea) |
| **IN-05** | Reglas de importación de planos: escala solo desde un tramo medido, medidas medidas e inferidas por separado, operación gratuita y de pago explícitas, identificadores idempotentes | R01, F2, OP-04, IMG-04 | Media-alta | Plugin de Planner 5D (Apache-2.0) |
| **IN-06** | Ficha pública de recurso: visor, medidas, acabado, **muestras de color con color libre y «restaurar»**, «a juego con», ID copiable que usa el MCP | Catálogo, CAT-IA, OP-05 | Media | RoomSketch |
| **IN-07** | Reforma sobre foto con proveedor externo: catálogo de operaciones, comparador antes y después con barra, trabajos asíncronos con estado y **tope de gasto**, sin resultados de relleno | FOT-01, IMG-04, K8 | Media (depende de gasto) | Decor8 (SDK MIT, API de pago), EstateStager (idea) |
| **IN-08** | Inspección 3D con Corte y Rayos X, y tipo de tramo de muro (macizo, barandilla, abierto) | Visor 3D, OP-07 | Media-baja | RoomSketch |
| **IN-09** | Actividad del agente dentro del editor, con aviso de «hay una revisión nueva» | M05, OP-12 | Media-baja | RoomSketch |
| **IN-10** | Cuestionario y test de estilo del cliente, y plantillas de contrato, propuesta y honorarios redactadas por nosotros | Expediente, AL-12 | Baja | awesome-interior-design (enlaces) |
| **IN-11** | Ambiente en una píldora (sol, hora y clima) y luminarias lineales (tira LED, tubo) | Escena, Studio | Baja | RoomSketch |
| **IN-12** | Datos para el modelo de precios: plan gratuito de un proyecto con MCP incluido; créditos por IA compartidos; asientos | ECO-02 | Información | RoomSketch, Planner 5D |

## 6. Cortes propuestos (no autorizados)

| Corte | Piedras | Depende de | Gates |
|---|---|---|---|
| **IN-0** | Aprobación de este anexo y alta de IDs en el catálogo | — | HUMAN REVIEW. **Aprobado el 16/12/2026**; el alta de IDs queda pendiente |
| **IN-A · Agente que escribe con garantías** | IN-01, IN-02 y IN-09 | OP-12 etapa 2, ProposalV1 y [SL-A](sculpt-sala-limpia-cadground-2026-12-16.md#6-cortes-propuestos-medio-plazo-no-autorizados) (imagen, medir, encajar y tarjeta para preguntar) | TEST, PREVIEW local, HUMAN REVIEW; sin escritura remota |
| **IN-B · WebMCP** | IN-04 | IN-A; estado del estándar verificado | Las anteriores más permisos del navegador y privacidad |
| **IN-C · Presupuesto desde informe** | IN-03 e IN-05 | R01 o intake, base de precios, visita de obra B1 | TEST con informes sintéticos; F2 con informes reales en local; GOV-05 |
| **IN-D · Catálogo y foto** | IN-06, IN-07 e IN-08 | OP-05, CAT-IA, IMG-04, K8 | Autorización de gasto, GOV-05 y licencias de cada recurso |

**Sala limpia en todos los cortes.** RoomSketch y Planner 5D son propietarios. Se aplica el [protocolo del anexo de cadground](sculpt-sala-limpia-cadground-2026-12-16.md#3-protocolo-de-sala-limpia-adaptado-a-agentes):

- esta sesión es la **analista** y no implementa estas piezas;
- implementa **una sesión nueva**, que trabaja con las fichas aprobadas, nuestro repositorio y fuentes públicas;
- nunca se usa el código de sus webs, sus recursos 3D ni su marca.

El texto Apache-2.0 del plugin de Planner 5D sí puede adaptarse, con atribución y NOTICE.

**Orden recomendado:**
1. IN-0;
2. IN-A, junto a SL-A;
3. IN-C, por su valor de negocio en reforma;
4. IN-B;
5. IN-D.

Todo ello después de cerrar ArchLang AL-06 a AL-09 y el hito A, salvo otra orden.

## 7. Registro de piedras (campos del §7 de la cartera)

| Alias | ID maestro | Fuente | Licencia del resultado | Estado | Autoridad del dato | Riesgos |
|---|---|---|---|---|---|---|
| IN-01 | OP-12, AL-15 | RoomSketch `/docs/mcp`; `planner5d/claude-ui@e5f9c95b` | La de RUBIK; atribución Apache si se adapta texto | identificada | ProposalV1 y revisión del proyecto | Escritura remota sin gobernanza (prohibida); concurrencia |
| IN-02 | AL-12, ProposalV1 | RoomSketch | La de RUBIK | identificada | Encargo | Requisitos no medibles marcados como cumplidos |
| IN-03 | PENDIENTE (Presupuestar) | Planner 5D, estimador | La de RUBIK | identificada | Informe aportado por el usuario y base de precios | Precios no verificados; datos personales del informe; prometer exactitud |
| IN-04 | OP-12 | Planner 5D, WebMCP | La de RUBIK | identificada | Sesión local del navegador | Estándar inmaduro; permisos del agente |
| IN-05 | R01, F2, IMG-04 | `planner5d/claude-ui` (Apache-2.0) | La de RUBIK con NOTICE | identificada | Plano aportado | Inferir escala con IA (prohibido) |
| IN-06 | CAT-IA, OP-05 | RoomSketch `/assets` | La de RUBIK; recursos con licencia propia | identificada | Catálogo de RUBIK | Copiar recursos o fotos de terceros (prohibido) |
| IN-07 | FOT-01, IMG-04, K8 | Decor8 (API de pago), EstateStager | La de RUBIK; contrato del proveedor | identificada | Foto del usuario | Gasto; resultados de relleno (prohibidos); claves en claro (prohibidas) |
| IN-08 | OP-07 | RoomSketch | La de RUBIK | identificada | Proyecto | Duplicar las secciones de Blueprint |
| IN-09 | M05, OP-12 | RoomSketch | La de RUBIK | identificada | Sesión del Asistente | — |
| IN-10 | Expediente, AL-12 | Enlaces de awesome-interior-design | Textos propios | identificada | — | Copiar plantillas de terceros |
| IN-11 | Studio | RoomSketch | La de RUBIK | identificada | Escena | — |
| IN-12 | ECO-02 | RoomSketch y Planner 5D | — | información | — | Precios cambiantes; solo referencia |

## 8. Decisiones pendientes del propietario

1. ~~Aprobar este anexo (IN-0)~~ **Aprobado el 16/12/2026.** Falta confirmar los IDs; para IN-03 hay que dar de alta un ID nuevo en el catálogo.
2. ~~Decidir si IN-A avanza junto con SL-A o después de ArchLang~~ **Decidido el 16/12/2026: IN-A se hará junto con SL-A.** Queda por decidir cuándo se abren los dos.
3. Autorizar, llegado IN-D, el gasto con un proveedor de foto. Candidatos a comparar con precio, contrato y privacidad: Decor8, Gemini, MuAPI y otros.
4. Decidir si hacer o no los forks de los cinco repositorios. Para auditar no hacen falta.
5. Encargar el dictamen GOV-05 antes de producción.

## 9. Bloque para el Documento Maestro

> **Auditoría SCULPT de interiorismo (16/12/2026).** Se auditaron RoomSketch (propietario), Planner 5D (propietario; su plugin de Claude es Apache-2.0) y cinco repositorios: dos listas, el SDK MIT de Decor8 con API de pago, una demo CC BY-NC-ND (NO GO) y EstateStager (MIT declarado sin archivo).
>
> Veredicto: **interesa como fuente de ideas, no de código.** Doce piedras, IN-01 a IN-12, en `docs/product/sculpt-interiorismo-roomsketch-2026-12-16.md` (fila F15 del catálogo). Prioridad alta:
> - escritura del agente con vista previa, recibo, revisión y deshacer (OP-12 etapas 3 y 4);
> - propuestas comparadas contra el encargo (AL-12);
> - presupuesto de reparaciones desde un informe técnico en PDF (Presupuestar);
> - WebMCP, para que la propia app exponga herramientas al agente sin servidor.
>
> Cortes IN-0 a IN-D, no autorizados, con sala limpia y dictamen GOV-05. Las ventajas de RUBIK siguen siendo el presupuesto, el expediente y las comprobaciones ArchLang.

## 10. Decisión del propietario (16/12/2026)

> «Apruebo el documento de interiorismo (fase IN-0) y que la fase IN-A se haga junto con SL-A. Déjalo documentado y guardado, no ejecutes código.»

| Punto | Decisión | Qué implica |
|---|---|---|
| IN-0 | **Aprobado** | Este anexo y sus piedras IN-01 a IN-12 quedan como cartera aprobada. Los IDs del §7 siguen siendo propuestas hasta darlos de alta en el catálogo |
| IN-A y SL-A | **Se harán juntos** | Un solo corte conjunto para OP-12: imagen ortográfica, medir, comprobar si encaja y tarjeta para preguntar (CG-01 a CG-04), más la escritura del agente con vista previa, recibo, revisión y deshacer, las propuestas frente al encargo y la actividad del agente (IN-01, IN-02 e IN-09). Antes, SL-0: aprobar las fichas CG-01 a CG-07 |
| Ejecución | **No autorizada** | Sin código ni pruebas nuevas. Abrir el corte conjunto requiere una orden expresa del propietario. El orden recomendado sigue siendo después de AL-06 a AL-09 y del hito A, salvo otra orden |
| Sala limpia | Se mantiene | Esta sesión es la analista. El corte conjunto lo implementa una sesión nueva que no haya visto cadground, RoomSketch ni Planner 5D |
