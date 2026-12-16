# RUBIK SOTA — ESTADO MAESTRO ÚNICO Y PLAN DE CIERRE

> **16/12/2026 · Auditoría SCULPT de interiorismo.** [Anexo](product/sculpt-interiorismo-roomsketch-2026-12-16.md): RoomSketch, Planner 5D y cinco repositorios. Interesan como ideas, no como código: escritura del agente con vista previa y deshacer (OP-12), propuestas frente al encargo (AL-12), presupuesto desde informe técnico en PDF y WebMCP. Piedras IN-01 a IN-12; cortes IN-0 a IN-D no autorizados.

> **16/12/2026 · Sala limpia SCULPT guardada para medio plazo.** [Anexo](product/sculpt-sala-limpia-cadground-2026-12-16.md): ideas de cadground (GPL-3.0-only, sin copiar código ni datos) para OP-12 (imagen ortográfica del plano, medir, comprobar si encaja, tarjeta para preguntar) y G-04/FOT-02 (escaneos E57 o PLY frente al plano, zonas excluidas). Fichas CG-01 a CG-07; cortes SL-0, SL-A y SL-B no autorizados.

> **16/12/2026 · Situación y pendientes para terminar.** [Dónde estamos y qué falta](#situación-a-16122026-dónde-estamos-y-qué-falta-para-terminar): producto integrado en `master@74169a16`; ArchLang AL-00 a AL-05 hechos en #380 (67 de 86 comprobaciones) y siguiente AL-09; 18 PR abiertas ya contenidas en master por cerrar; hitos A (MVP) a D con lo que falta en cada uno.

> **13/12/2026 · B1 validado en #366 sobre #365.** [Reparto de pared y reglas económicas](qa/visita-obra/README.md#b1-reparto-de-pared). En #366 se comprobó el tramo parcial vertical. Se detectan solapes y se guardan grupos de franjas por cara en la visita. [Zonas horizontales rectangulares y ducha](qa/visita-obra/README.md#b1-zonas-de-suelo) en #366, Preview 2/2 y 49 comprobaciones correctas, una omitida. [Material board y ficha 3D](qa/visita-obra/README.md#b2-material-board-y-selección-3d) en #368. [B2 · referencia por zona](qa/visita-obra/README.md#b2-referencia-por-zona) en revisión. Reutilizar BC3 local de la BCCA, Mis catálogos y el cálculo único de Presupuestar. Separar estimación, tarifa y oferta. No sumar suministro ya incluido. B9 queda opcional.

**Versión:** 1.0  
**Fecha de corte:** 30 de noviembre de 2026  
**Repositorio de producto:** [Juanmaes83/floorplan-3d](https://github.com/Juanmaes83/floorplan-3d)  
**Repositorio de laboratorio:** [Juanmaes83/rubik-sculpt-simulator-lab](https://github.com/Juanmaes83/rubik-sculpt-simulator-lab)  
**Propietario y autoridad de aceptación:** Juanma  
**Naturaleza:** fuente única de coordinación, continuidad, estado, priorización y decisiones de integración.  
**Estado de este documento:** propuesta en rama documental; será autoridad operativa del repositorio cuando se apruebe su incorporación a master. Hasta entonces, es la propuesta consolidada de referencia y no sustituye los contratos técnicos aprobados de cada módulo.

> **REGLA CENTRAL DEL PROYECTO.** PRIMERO recuperar, validar conjuntamente e integrar lo que YA está desarrollado y CERRADO. SEGUNDO terminar, validar e integrar lo que YA está avanzado pero aún tiene defectos o gates abiertos. TERCERO desarrollar lo pendiente que todavía no existe. No comenzar desde cero, no duplicar motores, no introducir errores heredados, no sacrificar las funciones operativas y no ampliar el alcance sin autorización. **Una Preview, una rama o un test aislado NO equivalen a integración.**

## Situación a 16/12/2026: dónde estamos y qué falta para terminar

Fotografía tomada el 16/12/2026 sobre GitHub (`master@74169a16278d45287014cb787bcfa1644cfb5ed1`, último merge #376 del 15/12) y sobre el [Documento Maestro v1.0.30 de #339](https://github.com/Juanmaes83/floorplan-3d/blob/d60e0bf57e492972e1d94b82f16b69963facbff2/docs/ESTADO-MAESTRO-RUBIK-SOTA.md). No sustituye a esas fuentes: las resume para saber en qué punto está el proyecto. No autoriza fusión, activación, despliegue ni gasto. Production no se ha comprobado en este corte.

### 1. Dónde estamos, en una frase

El producto profesional (Home, Diseñar, Analizar, Presupuestar, Reformas, Presentar, Entregar, Blender, 360°, películas) está **integrado en master**. Lo que falta para **terminar** no es construir más pantallas. Falta esto:

1. **Ordenar** las PR abiertas.
2. **Integrar** las tres líneas de laboratorio que siguen fuera: ArchLang, persistencia F0.2c/F0.3 y auditoría UI-UX.
3. **Hacer el examen del MVP** sobre un solo SHA.
4. **Cumplir las condiciones de la primera versión comercial:** persistencia segura, identidad, enlaces, legal y piloto con profesionales.

### 2. Cola SCULPT ArchLang (PR #380, borrador, laboratorio)

ArchLang aporta 86 comprobaciones del plano (Chan Meng, MIT, `9cf98d7a`). Anexo: [`docs/product/sculpt-archlang-2026-12-15.md`](product/sculpt-archlang-2026-12-15.md).

| Corte | Contenido | Estado a 16/12 |
|---|---|---|
| AL-00 | Fuente fiel del donante y línea base | **Hecho** (56 archivos, manifiesto verificado) |
| AL-01 | Contrato común de hallazgos y perfiles | **Hecho** |
| AL-02 | Puertas y huecos, 14 reglas | **Hecho** |
| AL-03 | Mobiliario y holguras, 22 reglas | **Hecho** |
| AL-04 | Estancias y cerramiento, 20 reglas | **Hecho** |
| AL-05 | Circulación y accesos, 11 reglas | **Hecho** (`24d1e8b4`, CI 125 comprobaciones, 0 fallos) |
| AL-09 | Perfiles de ArchLang (accesibilidad, Reino Unido, EE. UU. y el resto del donante) con fuente y grado | **Siguiente.** Desbloqueado: dependía de AL-02 a AL-05 |
| AL-10 | Perfil España estatal (CTE): cada umbral con cita verificada en el BOE | Pendiente; depende de AL-09 |
| AL-06 | Escaleras, 9 reglas (edificio de dos plantas) | Pendiente |
| AL-07 | Rótulos, cotas y láminas, 9 reglas | Pendiente; **ID maestro sin decidir** |
| AL-08 | Orientación al sol, 1 regla con `solar-core` | Pendiente |
| AL-11 | Comunidades autónomas, un subcorte por comunidad | Pendiente; depende de AL-10 y del orden que fije Juanma |
| AL-14 | Hechos del plano (adyacencias, superficies, circulación) para el Asistente | Pendiente |
| AL-12 | Encargo `RubikEncargoV1` | Pendiente; depende de AL-14 y de F0 |
| AL-13 | Editar una estancia bloqueando las demás | Pendiente; depende de PRE-01 |
| AL-15 | MCP local y, con autorización de gasto y publicación, remoto | Pendiente; el remoto necesita decisión |
| AL-16 | Evaluación de reglas y perfiles en CI | Pendiente; puede ir en paralelo |

**Cuenta de las 86 comprobaciones.** Ya están tratadas 67:

- 57 se miden;
- 5 ya las hacía RUBIK;
- 5 están sin datos o inactivas porque el contrato no tiene el dato.

Faltan 19: 9 de AL-06, 9 de AL-07 y 1 de AL-08. AL-09 a AL-11 no añaden reglas: sustituyen umbrales de ArchLang sin norma por umbrales con fuente.

**Orden recomendado:** AL-09 → AL-10 → AL-06 → AL-08 → AL-07 → AL-11 → AL-14 → AL-12 → AL-13 → AL-15, con AL-16 en paralelo. Juanma autoriza cada corte. Para **cerrar la cola** hace falta además:

1. el dictamen G7 de Codex sobre #380;
2. la autorización de Juanma sobre el SHA final;
3. el merge;
4. la decisión de activar los avisos para los usuarios.

**Decisiones de Juanma pendientes** (anexo §12):
- confirmar los IDs (P-03 y los demás);
- fijar el orden de las comunidades;
- decidir el MCP remoto (alojamiento, gasto, autenticación);
- decidir si los umbrales sin fuente de `plan-validation-core.js` pasan a los del perfil España.

### 3. Otras líneas de Claude fuera de master

| PR | Qué es | Qué falta |
|---|---|---|
| [#379](https://github.com/Juanmaes83/floorplan-3d/pull/379) | F0.2c/F0.3 sobre master: transacción, copia de emergencia, migración, estados y acciones de guardado | Dictamen G7 de Codex. Recomponer sobre master (70 commits por detrás). Después, 7 días de convivencia real antes de migrar datos reales y autorización de migración aparte |
| [#378](https://github.com/Juanmaes83/floorplan-3d/pull/378) | Auditoría UI-UX del 14/12, corte 1 (rutas) | Revisión, G7 y autorización; ya está al día con master |
| [#377](https://github.com/Juanmaes83/floorplan-3d/pull/377) | N5, laboratorio FastNoise Lite | FastNoise ya entró por #367 y #376. Decidir si el laboratorio aporta algo más o se cierra |

### 4. PR abiertas que ya están en master (solo falta cerrarlas)

18 PR tienen su cabeza contenida en master: #356, #357, #360–#366, #368–#375 y #296. Integradas por ascendencia (sobre todo #376). Corresponde a Codex o a Juanma comprobarlo y cerrarlas. Claude no cierra PR ajenas.

### 5. PR antiguas que hay que reconciliar o cerrar

| PR | Situación | Qué decidir |
|---|---|---|
| #273, #310 | A0 antigua; A0 ya está integrada (#335) | Cerrar como sustituidas |
| #274, #276, #277, #278, #279 | Cadena F0.2c/F0.3 original | Sustituida por #379; cerrar cuando #379 avance |
| #267 | OP-07 muros curvos, laboratorio | Mantener como fuente hasta activar la edición curva en un corte propio |
| #339 | Documento Maestro v1.0.30 (Codex) | Recomponer sobre master e integrar; incorporar esta sección |
| #326, #315, #307, #302 | Documentos de cortes anteriores | Cerrar como históricos o absorber en #339 |

### 6. Qué falta para terminar el producto (hitos del Documento Maestro)

| Hito | Significa | Qué falta |
|---|---|---|
| **A · Producto consolidado (MVP)** | Todo lo hecho, en un solo SHA, recorrido de principio a fin | Ordenar las PR (§§4–5). Integrar las líneas que se decidan (#380, #378, #379). Elegir SHA y URL del piloto. **Examen de los cinco proyectos**: crear o importar → diseñar → guardar y reabrir → analizar y presupuestar → presentar y entregar → revisar como cliente. Comprobar rutas en escritorio y móvil físico (Blueprint/Despiece, visita de cliente multiplanta). Resolver EX-01 a EX-03 |
| **B · Primera versión comercial** | Se puede usar con clientes reales | Persistencia segura: F0.2c/F0.3 (#379), 7 días de convivencia y migración autorizada. Identidad y cuotas: K5, K6, GOV-06a, GOV-08 S4/S5. Libro de gasto (K8). Revisión legal y privacidad (GOV-05). Dispositivos físicos (GOV-07). **Piloto con cinco profesionales** (K7, ECO-03). Decisión de precios (ECO-02) |
| **C · Plataforma avanzada** | Más valor profesional | Resultado visual y cámara persistidos (K11, K12), Studio E4/E5, interoperabilidad contrastada (CAD, IFC multiplanta, R01/F2), bibliotecas licenciadas (OP-05, P-01), servicios de IA autorizados (K16), ArchLang con perfil España y comunidades |
| **D · Ecosistema premium** | Ampliaciones | Studio E6/E7 (lotes, portal, firma, equipos), 360 y vídeo generativo, reconstrucción desde foto, generación de distribuciones (GEN-01, OP-09), MCP remoto. Cada una con derechos, coste y aceptación propios |

**Cortes K abiertos:** K3 promoción, K5 identidad, K6 cuotas y Blob privado, K7 piloto, K8 ledger, K11 resultado persistido, K12 cámara 2D y luz, K16 servicios IA. Están integrados K1, K2, K4, K9, K10, K13 y K14. K15 (DXF) está integrado, con la validación externa pendiente.

### 7. Siguiente paso recomendado

1. **Codex:** cerrar las 18 PR ya contenidas en master y recomponer #339 con esta sección.
2. **Codex:** dar el G7 a #379, #378 y #380.
3. **Juanma:** decidir qué entra en el MVP y fijar SHA y URL del piloto.
4. **Claude:** AL-09 cuando Juanma lo autorice, sin bloquear lo anterior.
   **Aprobada el 16/12/2026** la [auditoría de interiorismo](product/sculpt-interiorismo-roomsketch-2026-12-16.md) (IN-0). IN-A y SL-A se harán en un solo corte conjunto para OP-12, sin ejecutar hasta nueva orden.
   Guardado para medio plazo: la [sala limpia SCULPT de cadground](product/sculpt-sala-limpia-cadground-2026-12-16.md) (OP-12, G-04 y FOT-02). Primero SL-0 (aprobar las fichas); SL-A y SL-B, después de AL-09 y del hito A salvo otra orden.
5. **Todos:** examen de los cinco proyectos sobre el SHA elegido (hito A). Después, el carril de persistencia e identidad (hito B).

## 0. Cómo utilizar y mantener este documento

1. **Leer primero este archivo** antes de asignar trabajo a ChatGPT, Claude Code, Codex o cualquier persona. Los demás handoffs son **fuentes de evidencia y contratos especializados**; no generan una segunda autoridad de prioridades.
2. **No rehacer una auditoría general.** Actualizar únicamente la fila afectada cuando haya nueva evidencia verificable: PR, SHA, resultado de prueba, revisión humana o decisión del propietario.
3. **No cambiar de fase por entusiasmo.** Cada candidato debe cumplir el gate definido en §3 antes de fusionarse. Si falla, queda en HOLD y se sigue con otro candidato aislado y no conflictivo de la misma fase.
4. **No equiparar aprobación de una Preview con aprobación de un merge.** Una aceptación visual anterior permanece válida para el aspecto y SHA revisados; si cambia la composición, deben comprobarse las diferencias y los recorridos afectados.
5. Cada modificación de este documento debe indicar fecha, responsable, SHA probado, motivo y cambio de estado. No crear otros documentos de «estado general», «roadmap vigente» o «handoff maestro» que compitan con él. Los informes detallados pueden existir, pero sus decisiones se reflejarán aquí.
6. Si una afirmación no está demostrada, usar **NO ACREDITADO**, **NOT_RUN** o **PENDIENTE**, nunca inventar un PASS.
7. Si surge conflicto entre un párrafo histórico de los handoffs y un estado remoto actual, prevalece la evidencia del **SHA actual** y queda registrada la discrepancia.

**Alcance de esta versión:** reconciliación operativa de la documentación del 25–28 de noviembre y las verificaciones de GitHub realizadas el 30/11. **No constituye una nueva ejecución de suites, una inspección exhaustiva de todas las ramas ni una aceptación humana.** No presenta como terminadas pruebas no ejecutadas.

## 1. Objetivo de producto y criterio de cierre

RUBIK SOTA debe permitir a un profesional **crear/importar un proyecto, comprender y comprobar su geometría, diseñar, amueblar, visualizar, analizar, presupuestar, planificar y entregar resultados fiables**. El cliente debe poder revisar los entregables y recorrer la vivienda sin conocer el editor.

**Cierre de producto** significa un conjunto de prestaciones explícitamente definido, integrado en una base única, capaz de superar pruebas completas sobre varios proyectos, con navegación clara, persistencia segura, entregas verificables, datos trazables, permisos y costes controlados. No significa terminar todas las ideas de I+D. Las funciones fuera del alcance de un piloto pueden permanecer desactivadas y honestamente etiquetadas.

**Tres fases inalterables:**

- **FASE 1 — CONSOLIDAR LO TERMINADO:** integrar solo cambios ya cerrados y probados que superen el gate de composición sobre la base vigente. No incorporar nuevas funcionalidades durante esta fase.
- **FASE 2 — TERMINAR LO AVANZADO:** corregir y validar módulos ya implementados o en laboratorios; integrarlos uno por uno una vez cerrados. No reescribirlos desde cero.
- **FASE 3 — DESARROLLAR LO NO INICIADO:** abrir nuevos cortes solo cuando la base consolidada sea estable, con alcance, propietario, contrato y pruebas. Priorizar valor para el piloto.

**Estado global a 30/11: CONSOLIDACIÓN ABIERTA, NO-GO para declarar RUBIK terminado ni lanzar una fusión indiscriminada.**

## 2. Fotografía verificable del repositorio a 30/11/2026

| Referencia | Estado observado | Consecuencia |
|---|---|---|
| master | dacb5d395abf32449102d73ffd03200e6c09c019 | Base de comparación del presente corte. Reconsultar inmediatamente antes de trabajar. |
| PR [#324](https://github.com/Juanmaes83/floorplan-3d/pull/324) | Abierta, **draft**, HEAD 7cea42ddc6a8f35797e35e236b4db64c9ca4fc22; **95 checks success, 1 skipped: full-regression**; 270 archivos afectados | Candidata principal de integración, pendiente de gate final, revisión conjunta y autorización del SHA exacto. No inferir cobertura total por CI verde. |
| Rama NAV-3D | claude/nav3d-waypoint@cdc91ee96dbe23bfea1c718dc6ccd875208fd4a8 | Código publicado y Preview exacta; no PR. Regresión final y cierre UX todavía pendientes. |
| PR [#310](https://github.com/Juanmaes83/floorplan-3d/pull/310) | Abierta/draft, HEAD 2c7e77392a6137be2d1efb5674fd774385942e85; GitHub señala mergeable=false | A0 no está integrado. Gate de concurrencia WebKit/Firefox y reconciliación con base efectiva. |
| PR [#296](https://github.com/Juanmaes83/floorplan-3d/pull/296) | Abierta/draft, base distinta de master (claude/r02a-aceptacion) | Comparar su mejora de invalidación de rutas con R02-A ya integrado y NAV-3D antes de recuperar deltas. |
| PR [#267](https://github.com/Juanmaes83/floorplan-3d/pull/267) | Abierta/draft de muros curvos/inclinados; laboratorio | No implica integración OP-07 ni aprobación de geometría estructural. |
| PR [#321](https://github.com/Juanmaes83/floorplan-3d/pull/321), [#322](https://github.com/Juanmaes83/floorplan-3d/pull/322) | **Fusionadas** el 25/11 | PERLA/UX-312 base integrada; no programar una segunda implementación. |
| PR [#320](https://github.com/Juanmaes83/floorplan-3d/pull/320), [#323](https://github.com/Juanmaes83/floorplan-3d/pull/323) | **Fusionadas** el 25/11 | MSPDI y persistencia de precios BC3 integrados; validar en composiciones posteriores sin duplicar. |
| PR antiguas F0 | [#274](https://github.com/Juanmaes83/floorplan-3d/pull/274), [#276](https://github.com/Juanmaes83/floorplan-3d/pull/276), [#277](https://github.com/Juanmaes83/floorplan-3d/pull/277), [#278](https://github.com/Juanmaes83/floorplan-3d/pull/278), [#279](https://github.com/Juanmaes83/floorplan-3d/pull/279) abiertas | Persistencia transaccional, backup, migración y UX de guardado pendientes de sus gates; no fusionar la cadena ciegamente. |
| Auditoría de ramas históricas | Checkpoint 28/11: 215 de 337 inventariadas | Inventario **incompleto** y fotografía histórica. No extrapolar que todas las ramas restantes son mejoras pendientes ni repetir toda la auditoría ahora. |

**AVISO:** La fecha del checkpoint o su expresión «en marcha» no asegura que un proceso siga ejecutándose. Lo que cuenta es la evidencia posterior publicada. No afirmar progreso asíncrono sin consultar el SHA correspondiente.

## 3. Semáforo contractual: cuándo algo está «terminado»

**Estados permitidos en este documento:**

- **INTEGRADO:** fusionado en master. Puede requerir QA transversal posterior; su presencia en master es verificable.
- **CANDIDATA CERRADA:** código y pruebas dirigidas disponibles y aceptación parcial/humana registrada; **gate de composición todavía pendiente**.
- **AVANZADO / HOLD:** existe implementación, pero faltan defectos, pruebas, derechos, rendimiento, integración o aceptación.
- **LAB / INVESTIGACIÓN:** demostración o código exploratorio, sin contrato de producción satisfecho.
- **NO INICIADO:** no hay entregable funcional acreditado para el alcance aprobado.
- **BLOQUEADO:** depende de permiso, datos, una base previa o decisión concreta.
- **DESCARTADO / SUSTITUIDO:** no recuperar sin nuevo caso de valor.

**Gate único obligatorio de integración (G0–G8):**

| Gate | Condición verificable | Si no se cumple |
|---|---|---|
| G0 — Alcance | Un objetivo exacto, propietario único de archivos, base y HEAD completos, sin duplicar capacidades de master | HOLD y delimitar el delta |
| G1 — Procedencia | Licencias, activos, dependencias, dato real/sintético, permisos de red y coste identificados | NO-GO si hay infracción o procedencia dudosa |
| G2 — Composición | Comparación con master actual, PR relevantes y ramas concurrentes; **sin conflictos lógicos** aunque Git no muestre conflictos de texto | HOLD, resolver solo en rama de integración aislada |
| G3 — Pruebas | Unitarias, navegadores y regresiones aplicables sobre el **SHA exacto**; resultados PASS/FAIL/SKIP/NOT_RUN clasificados | NO-GO de cierre con fallos no explicados o suites críticas omitidas |
| G4 — Integridad | Proyecto, persistencia, recuperación, geometría, cámara, scroll, selección, revisión, exportación y datos del cliente intactos | NO-GO ante pérdida de datos o regresión |
| G5 — UX real | Recorridos de la misma versión en escritorio y móvil; revisiones humanas necesarias y foco por intención | HOLD si interfaz impide usar la función |
| G6 — Entrega real | Se descarga, abre, decodifica o imprime la salida prometida; misma revisión y contenido mostrado | HOLD cuando solo hay demo o mock |
| G7 — QA independiente | Codex examina el SHA, evidencia y diferencias frente a base. No modifica los archivos del desarrollador | HOLD si no hay dictamen |
| G8 — Aprobación y postmerge | El propietario autoriza **ese SHA**; se fusiona de forma controlada y se repiten checks sobre master. Production requiere decisión aparte | No fusionar o promover automáticamente |

**Bloqueos P0 no negociables:** pérdida o corrupción de proyectos, rutas que atraviesan obstáculos sin avisar, errores de identidad/permisos, costes sin consentimiento, salida anunciada falsa, recursos sin derechos verificables, navegación sin salida, conflictos entre escritores, y regresiones que afectan a contratos ya aprobados.

**Política de defectos heredados:** reproducir en master y candidata con misma prueba y entorno; registrar como heredado solo con evidencia. No «arreglar» tests relajando aserciones; tampoco introducir parches generales que cambien una función ajena. Una tolerancia de producto no reemplaza automáticamente una aserción exacta.

## 4. FASE 1 — Lo integrado y las candidatas ya desarrolladas

### 4.1. Producto ya en master: no rehacer

| ID | Capacidad | Estado y evidencia | Solo acciones permitidas |
|---|---|---|---|
| I-01 | UX-312 / PERLA: Home, Mi estudio, Entregar, continuidad y correcciones base | **INTEGRADO** mediante #321/#322. | Regresiones al componer otras ramas; nuevas mejoras puntuales solo si corrigen un defecto vigente. |
| I-02 | Asesor de Home «Hablar con el Asesor» junto a retratos profesionales | **INTEGRADO como entrada/simulación**, no como activación de voz real de proveedor. js/guide-ui.js contiene el acceso. | Probar el acceso y permisos; no anunciar Nuance real ni usar credenciales/gasto sin gate específico. |
| I-03 | Asistente unificado y memoria consentida del dispositivo | **INTEGRADO con límite:** js/asesor-memory-panel.js usa localStorage y consentimiento local. | No afirmar memoria multiusuario, identidad transversal ni seguridad de servidor; cerrar esos contratos antes de activarlos. |
| I-04 | Render IA: estilos canónicos y descarga mejorada 2K/4K | **INTEGRADO con límite:** api/render.js todavía solicita generación 1536 × 1024. | Distinguir resolución nativa y reescalada, comprobar salidas y gasto; no desarrollar otro motor Render IA. |
| I-05 | Gantt / MSPDI y persistencia de precios importados BC3 | **INTEGRADO** mediante #320/#323. | Validar formato, procedencia e interoperabilidad al componer; evitar importar el exportador por segunda vez. |
| I-06 | Visores/módulos de Blueprint y Despiece presentes en producto | **Existe núcleo en master**, pero NO equivale a aceptación de la candidata premium posterior. | Comparar con el delta premium y las fotos de móvil; no reimplementar un visor desde cero. |
| I-07 | Exportación básica de escena y flujo Blender | **INTEGRADO**: scripts de importación/render y ZIP de escena. | Mejorar por delta, no sustituir exportador ni confundirlo con las películas cinematográficas pendientes. |

### 4.2. Cola cerrada de candidatos de integración, por orden de dependencia

**C-01 — PR #324: Cabecera + D3 + P2/FOT-01 + P8→P9→P10 + estilos + StoryLayersV1.**

- Rama: claude/integracion-cabecera-entregar; SHA 7cea42ddc6a8f35797e35e236b4db64c9ca4fc22; draft; 270 archivos.
- Evidencia actual: 95 checks success y 1 skipped (full-regression); el fallo contract previo por códec se corrigió. Hay aprobaciones visuales de los cortes de Cabecera y Entregar en versiones anteriores.
- Falta: cubrir explícitamente el alcance omitido de regresión; revisar vídeo MP4 y límites Safari/iOS, regreso D3/P2/P10, móvil, foco, persistencia y que la candidata conjunta respeta las Previews ya aprobadas. Codex contrasta la composición y el usuario revisa SHA final.
- Riesgo de solapamiento: index.html, css/perla-editor.css, js/perla-entregar-ui.js, js/tour-recorder.js y superficies de visita/entrega.
- **Decisión:** PRIMER CANDIDATO A CERRAR; no autorizar la fusión hasta satisfacer G0–G8.
- **Cierre en curso · 30/11/2026 · Claude Code 1** (registro detallado en el historial):
  - G0/G2 · composición: `master` `a0a6e2a9` (solo añade este documento) incorporado en la rama sin conflictos; el código es idéntico al de `7cea42dd`.
  - G3 · la regresión completa local del conjunto (466 PASS, 8 FAIL clasificados: 3 heredados de master G-02, R2 P16 y Estudio de imágenes; 1 de entorno; 4 de la candidata ya corregidos) sigue válida: desde `ad928d43` solo cambia `js/tour-recorder.js`. Se lanza `full-regression` en GitHub Actions sobre el SHA final para cubrir lo que la CI de la PR omite.
  - G6 · vídeo: P10 §8.3 PASS con exportación; MP4 H.264 avc3 1280×720 decodificado completo, archivo = vista previa ([evidencia](qa/integracion-324/video-avc3/README.md)). Safari/iOS y WebKit: **NOT_RUN**.
  - G4/G5 · integridad, navegación y móvil: auditoría de Codex V01–V09 corregida con pruebas permanentes y grabaciones ([auditoría](qa/integracion-324/auditoria-codex/README.md)); recorridos P10/D3/§9 grabados en escritorio y móvil ([recorridos](qa/integracion-324/README.md)).
  - G3 · `full-regression` sobre `22368c30`: 43/44; los 11 subtrabajos «base» de E2 necesitan evento de PR (`BASE_SHA` vacío en lanzamiento manual; master `dacb5d39` falla igual) → NOT_RUN operativo. CI de PR 31/31.
  - **G7 Codex (30/11) sobre `22368c30`: HOLD** por el MP4 de P10: `duration=0` en WebKit Windows ([dictamen](https://github.com/Juanmaes83/floorplan-3d/pull/324#issuecomment-7285473287)).
  - **Corrección del bloqueo (30/11, Claude Code 1):** `js/tour-recorder.js` graba con WebCodecs H.264 y el multiplexor del producto `FloorPlanConstructionMp4`. Sale un MP4 progresivo `avc1` indexado, con duración coherente y `yuv420p` BT.709. MediaRecorder queda como alternativa. Chromium: reproducción completa de dos grabaciones P10 y de una secuencia de 3 paradas; regresión del vídeo PASS salvo el heredado `tour-recorder` V1 l.83. **WebKit Windows, Firefox y Safari: NOT_RUN** ([evidencia, variantes y orden de reproducción](qa/integracion-324/video-webkit/README.md)).
  - Pendiente: **G7 dirigido de Codex** al delta del vídeo (reproducir la batería en WebKit Windows) y, solo si pasa, **G8 del propietario** sobre el SHA final.

**C-02 — §5.2 BC3: comparar y aplicar precios de referencia.**

- Rama: claude/ux-bc3@a9bac71854272b88d23bcdbde337ced5c4ba37a4. Preview aprobada previamente.
- Falta: componer después de #324 y comprobar conflicto en css/perla-editor.css, sin perder persistencia de precios de #323. Repetir el mismo BC3 sintético: búsqueda, bloqueo, revisión, cancelación, aplicación y recarga.
- **Decisión:** candidata prioritaria tras #324; no incorporar un catálogo gestionado sin permisos.

**C-03 — §5.3 Presupuestar y Analizar.**

- Rama: claude/ux-presupuestar-analizar@32de044cd9cd6a6ec2c58d0f63fb97049d693ddb. Regresión local publicada 153/153 en su contexto histórico; Preview/corte aprobados.
- Falta: componer sobre master posterior a #324 y a la decisión de BC3; resolver el conflicto de css/perla-presupuestar.css; confirmar plan vacío, borrador, plan revisado, cantidades y navegación. Verificar no pérdida de presupuesto.
- **Decisión:** candidata prioritaria; no repetir la implementación.

**C-04 — Corrección puntual MDT05.**

- Fuente: claude/pelicula-efectos, commit histórico 6c88d08e; cambia la alineación del WCS MDT05 a la malla nativa y añade prueba terrain-provider.
- Falta: aislar exclusivamente el proveedor y su prueba, comparar con master, reproducir sobre geometría no alineada y revisar atribuciones y pruebas de no regresión.
- **Decisión:** valorable como parche independiente si cumple gates; nunca arrastrar la rama completa de películas.

**C-05 — §5.1 Visita 3D anterior.**

- Rama: claude/ux-visita-3d@e20644b9b23341b0d27424cf3e0380ca8c6f6f94. Preview aprobada en su corte.
- **DEPENDENCIA NUEVA:** NAV-3D desarrolla el mismo visor, entradas/salidas, controles y minimapa. No fusionar esta rama entera sin comparar capacidades y propietarios.
- Falta: matriz delta §5.1 vs master vs NAV, elegir una sola autoridad para cada función, preservar pausa, cámara, Escape, ratón, foco y salida.
- **Decisión:** HOLD de integración hasta resolver el solapamiento; recuperar únicamente mejoras sin duplicación ni regresión.

**C-06 — Muros descubiertos, curvas y composición geométrica.**

- Ramas: claude/muros-forma-descubrible@94f5b981b466033a5ef966a6a3e2dadcb193edee; claude/geometria-composicion@eb5723d4e9cd186a236a658835c77d69ea298d4b; OP-07 en #267.
- Evidencia: revisión visual previa de control y cota, pero la base y A0 afectan al comportamiento estructural.
- Falta: reconciliar con A0, comparar 2D/3D, curva/recto, asas, cotas, Deshacer, guardar y reabrir, pruebas WebKit/Firefox, sin arrastrar evidencias generadas.
- **Decisión:** no candidata directa hasta cerrar dependencia A0. Pasar a fase 2 si el gate estructural permanece abierto.

**NO confundir fase 1 con «fusionar todo hoy».** El objetivo de hoy es cerrar el mayor número de candidatas que **realmente superen G0–G8**, no maquillar el semáforo.

## 5. FASE 2 — Ya avanzado, pero no terminado o no aprobado

| ID | Bloque y autoridad | Estado real y evidencia | Qué falta antes de integración |
|---|---|---|---|
| A-01 | NAV-3D / Waypoint — Claude Code 1 | claude/nav3d-waypoint@cdc91ee96dbe23bfea1c718dc6ccd875208fd4a8; destino, ruta desde posición, mapa único, marcador en escena, entrada y pruebas nuevas. Sin PR. | Cerrar casos límite de sincronía 2D/3D, punto de entrada y geometrías cóncavas; regresión definitiva, auditoría Codex, móvil real; integrar con §5.1 sin dos autoridades. |
| A-02 | UX móvil transversal — Claude Code 1 | Fallos humanos reproducibles: menús que invaden escena, Atrás inconsistente, joystick y etiquetas, portada cliente, inmersión. NAV solo cubre parte. | Foco por intención, vista inmersiva, volver/escapar, joystick preciso, menús y mapas únicos; prueba de Android real y escritorio, pantalla vertical/horizontal y vuelta sin perder proyecto. |
| A-03 | A0 · Puerta de escritores/concurrencia — agente estructural designado | PR #310 abierta/draft, con conflicto de integración; ramas de corrección ResizeObserver y pruebas históricas. | Reconciliar candidata con master actual y repetir gate de Firefox/WebKit, pruebas de doble escritor y recuperación; sin parches sin contrato. |
| A-04 | F0.2c/F0.3 persistencia y seguridad del proyecto | PR #274, #276, #277, #278, #279 abiertas, encadenadas. | Autoridad transaccional, backup/restauración, migración recuperable, estados de guardado; ensayos con datos sintéticos poblados y fallo a mitad de operación. Depende de A0. |
| A-05 | Blueprint 3D + Despiece premium — Claude Code 2 | Laboratorio premium claude/bpdp-premium-v2@3dbcd9262ee78c20a282791d36a0d45de835b94a, candidata de producto e informe independiente Codex. Descargas PNG/MP4 y algunos ensayos GPU documentados; issue #3 mantuvo NO-GO visual para G1. | Cerrar encuadre móvil, paneles, capas, componente real vs sintético, integridad/retorno; impresión física A3 y navegadores/dispositivos pendientes; volver a demostrar la experiencia premium ante Juanma. Sin editar shell de Claude 1. |
| A-06 | Tres efectos de película — equipo Blender dedicado | claude/pelicula-efectos@8bf9baa3791579fd8924c1114e826406a3b1011a; interfaces, kit y pruebas parciales. | Rótulos Pieza a pieza (solapamiento), muestra desde ZIP real, validar «Desde el paisaje» con emplazamiento y puerta coherentes, derechos de fuentes, tres MP4 continuos >20 s + report, salida y QA. |
| A-07 | Rodaje local premium/tapicería — equipo Blender dedicado | claude/rodaje-cierre-1440@230c7316695250bced2e073e13f59efff7877ba7; kit y comparativas/pilotos en rama. | Render comprobable y estable, flujo desde ZIP hasta MP4, 4K solo si nativo probado, límites del hardware, materiales, validación de salidas y mantenimiento de licencia. |
| A-08 | Gesture Labs / P11 — propietario de laboratorio | claude/gesture-labs@92ffb5f130035228d38f5de9ace57b0c699e93f6; pruebas sintéticas publicadas. | Grabación con cámara frontal física, inicio/parada, permiso, alternativa manual, navegación y salida, Preview; no publicar como experiencia real acreditada por tests simulados. |
| A-09 | OP-05 GLB privados y activos | Laboratorios P1–P4 con limitaciones de persistencia y privacidad. | Flujo completo carga → biblioteca privada → guardado/recuperación → escena → exportación sin filtraciones; C1 NO-GO hasta prueba. |
| A-10 | F2 / fiabilidad de importación y verificación geométrica | Importadores y evaluación experimental ya existentes. | Validación de fidelidad frente a planos originales, umbrales por fuente y revisión profesional; sin prometer exactitud no acreditada. |
| A-11 | Datos, identidad y gasto IA | Mecanismos parciales en master; consentimientos y ledger existentes. | Ensayos de identidad real, aislamiento entre personas/proyectos, reservas/cuotas persistentes y autorización de llamadas facturables; «simulado» sigue siendo simulado. |
| A-12 | Corrección de rutas R02-A #296 | PR histórica abierta sobre base distinta; NAV reutiliza firma R02-A. | Confirmar qué bug sigue existiendo hoy y recuperar solo prueba o delta si aporta cobertura no existente; evitar doble invalidación y caches contradictorias. |

**Regla de esta fase:** no abrir «un gran rediseño» adicional. Elegir el siguiente corte ya parcialmente implementado, establecer exactamente qué falta, probar ese delta y llevarlo a la cola de integración solo cuando esté cerrado.

## 6. FASE 3 — Desarrollos previstos pero no disponibles como producto terminado

| ID | Iniciativa | Estado y dependencias | Prioridad relativa |
|---|---|---|---|
| P-01 | Carta de materiales PBR: cerámica, maderas, telas/hilos, cuero, plásticos, electrodomésticos, muebles, cuadros y diez casos de validación | **NO INICIADA** como carta completa; existen materiales/tokens parciales y propuesta de contrato Blender. Requiere kit y licencia. | Después de estabilizar rodaje y entrega |
| P-02 | Catálogo BCCA gestionado por RUBIK | **BLOQUEADO POR DERECHOS**; BC3 aportado por el usuario sí es otro modo de uso. Se necesita ficha de derechos por edición antes de alojar, copiar o redistribuir. | No activar hasta documentación jurídica |
| P-03 | Servicios técnicos: ficha de inmueble/parcela/orientación, comparativa de envolvente, revisión previa de habitabilidad | Contratos y referencias documentados; pilotos técnicos no acreditados. Validar fuentes, reglas, región y profesional. | Después de prueba de valor con cliente/piloto |
| P-04 | Presupuestar P1–P4: unificación, recetas/calculadoras, catálogos importados y sistemas constructivos | Roadmap conceptual; comprobar motor existente antes de asignar cada parte. | Por valor profesional medido |
| P-05 | Bibliotecas OP-09/OP-11, Human-3D, exterior/vegetación y activos | Inventarios y transferencias SCULPT parciales; no son todos activos listos en F3. Licencias, escala, duplicados, rendimiento y procedencia por archivo. | Selección por demanda, sin importación masiva |
| P-06 | CAD/BIM y controles técnicos restantes; OP-xx/MDT/terreno ampliados | Backlog amplio con resultados parciales dispersos; **NO ACREDITADO** un inventario único completo. | Después de estabilizar núcleo |
| P-07 | Cinemática territorial y localizaciones ampliadas | Existe piloto parcial de «Desde el paisaje»; extensiones futuras sujetas a ubicación real, datos permitidos y exportación. | Posterior al efecto validado |
| P-08 | Nuevos repositorios donantes (house-plan-designer, open-planner-studio, house-3d, M3DLayout, etc.) | Solo investigación y candidatos, no autoriza nueva implementación. Revisar si aportan un delta inexistente, derechos y riesgos. M3DLayout dataset no comercial en la fuente consultada. | CONGELADO hasta completar fases 1 y 2 |

**Examen de cinco proyectos: gate final, no nueva funcionalidad.** Está definido en §9 del encargo rector; no se ha acreditado como realizado. Se ejecuta cuando exista una candidata consolidada representativa. Casos: planta regular, irregular, reforma parcial, varias plantas y datos incompletos; cada uno con ficha independiente, vídeo de recorrido y comprobación de resultados. Si faltan prestaciones de I+D opcionales, se declaran fuera del alcance del piloto, no se falsean como terminadas.

## 7. Inventario heredado de 14 partidas: mapa a este documento

El checkpoint enumeraba catorce partidas. **No son catorce módulos nuevos.** Se consideran trazadas así:

| Partidas antiguas | Autoridad y destino actual |
|---|---|
| 5, 11, 12 — StoryLayers, plantilla comercial y variante→descarga | **C-01: PR #324** |
| 7 — Visita 3D | **C-05**, condicionada por **A-01/A-02 NAV y UX** |
| 8 — BC3 comparar/aplicar | **C-02** |
| 9 — Presupuestar/Analizar | **C-03** |
| 4 y 13 — A0/geometría y muros descubiertos | **A-03** y **C-06** |
| 1, 2, 3, 10, 14 — Kit, comparativas 1440, lanzador Windows, tapicería y otra escena | **A-07** rodaje y **A-06** efectos; validar por salida y no copiar indiscriminadamente |
| 6 — Carta de materiales | **P-01** |

No rescatar una partida histórica que ya exista de forma equivalente en master. La identidad de la función prevalece sobre el nombre de la rama.

## 8. Colisiones y dueños de archivos: matriz de seguridad

| Superficie o dependencia | Responsable de implementación | Riesgo conocido / regla |
|---|---|---|
| Cabecera, Home, Mi estudio, Entregar, PERLA, retorno/foco | **Un único propietario UX designado** (Claude Code 1 cuando esté trabajando ese corte) | PR #324 modifica index.html, perla-editor, Entregar y vídeo. Bloquear edición paralela del shell por otros agentes. |
| NAV-3D, minimapa, waypoints, cámara y rutas | Claude Code 1 en su rama NAV hasta cierre; responsable técnico del motor explícitamente registrado | La rama antigua de Visita 3D y #296 se solapan conceptualmente. Un solo estado de navegación y minimapa. |
| Blueprint / Despiece internos | Claude Code 2 | No modificar shell global ni motor NAV sin contrato con propietario; devolver cambios de cabecera como petición delimitada. |
| Presupuestar/BC3/Analizar | Propietario único designado para la composición | Conflictos CSS con #324; preservar datos y precios guardados. |
| A0, F0 y geometría/muros | Propietario estructural designado; **no** UX ni Blender en paralelo | Gates de múltiples escritores, persistencia, migraciones y WebKit/Firefox; no desbloquear F0 sin A0. |
| Rodaje/Blender/efectos | Propietario del laboratorio de vídeo | No modificar Entregar/guías de cabecera simultáneamente; usar contrato y adaptador con propietaria UX. |
| QA, contratos, revisión de deltas | Codex **independiente** | Solo lectura, worktrees y evidencias propias; no corregir archivos de producción de otros agentes. |
| Aprobación de SHA, merge y Production | Juanma | Ningún agente puede inferir aprobación por historial, mensaje ambiguo o checks verdes. |

Antes de comenzar un corte, registrar la **matriz real de archivos** con responsable, rama y HEAD. Si dos cortes necesitan index.html, CSS común o el mismo núcleo, no trabajar simultáneamente sobre ese archivo. Emplear interfaces/adaptadores documentados y una única ventana de composición.

## 9. Plan operativo único de ejecución: cerrar sin dispersión

### Ciclo repetible por cada candidato

1. **Elegir SOLO el siguiente candidato de fase 1** que no esté bloqueado por otro. Empezar por #324.
2. Recuperar su **último HEAD y contrato**, no reconstruir el desarrollo ni crear otra rama de implementación sin necesidad.
3. Revisar únicamente **delta contra master actual**, propietarios de archivos y PR simultáneas. No hacer otra auditoría global.
4. Crear un **worktree temporal de composición**, sin tocar master ni otras ramas.
5. Ejecutar comparaciones dirigidas y la regresión pertinente. Mantener logs por SHA y plataforma. Si una suite crítica está skipped, cubrirla de otra forma equivalente o mantener HOLD.
6. Ejecutar **prueba de usuario de extremo a extremo** en escritorio y móvil para las acciones afectadas, incluyendo Volver, Atrás, Escape, foco, scroll y restauración.
7. Comparar proyecto antes/después: geometría, selección, materiales, cronograma, presupuesto, persistencia y descargas. Utilizar fixtures sintéticos y datos poblados.
8. Solicitar QA Codex independiente sobre **el mismo SHA**. Registrar limitaciones NOT_RUN y defectos heredados con evidencia de master.
9. Mostrar a Juanma una ficha de máximo una página: objetivo, mejoras reales, SHA, tests, vídeo/Preview, riesgos abiertos, GO/HOLD y efectos sobre el resto.
10. **Solo con autorización explícita del SHA** realizar merge aislado. Repetir CI posmerge y validación de las rutas críticas. Production es un gate independiente.
11. Actualizar **una sola fila** aquí: estado, SHA final, PR, fecha, PASS/FAIL/SKIP, responsable, evidencia y siguiente.
12. Pasar al siguiente candidato sin reabrir el anterior salvo regresión comprobada.

**Orden propuesto de la primera cola:**

- **1. PR #324**: cerrar gate y decidir integración de Cabecera/Entregar/StoryLayers.
- **2. BC3 §5.2**: aislar diferencias y componer con #324, conservando precios de master.
- **3. Presupuestar/Analizar §5.3**: componer sobre la nueva base y validar los cambios económicos.
- **4. MDT05**: si el delta es realmente independiente, corregir por parche limitado con prueba real.
- **5. Visita §5.1 y geometría/muros**: **no forzar**; pasar a la fase 2 si NAV o A0 impiden un gate seguro.

Este es un **orden de aceptación**, no una orden de fusionar automáticamente.

### Qué NO hacer hoy

- No abrir otro sprint de nuevos repositorios, BIM, IA generativa, cartas de materiales o servicios técnicos.
- No desarrollar por segunda vez un módulo fusionado.
- No rehacer el diseño PERLA ni modificar 270 archivos para corregir un botón.
- No rebasar ni fusionar ramas de agentes sin revisar el delta y la propiedad.
- No lanzar varias tandas pesadas de navegador o Blender que produzcan timeouts no concluyentes.
- No vender como funcional una demo técnica.
- No confundir «funciona en Chromium emulado» con «validado en Android real, iOS y GPU real».
- No promover Production por el mero hecho de que una PR esté verde.

## 10. Criterios de validación transversal antes de un piloto profesional

**Conjunto mínimo de aceptación sobre una sola candidata consolidada:**

| Trayectoria | Evidencia exigida |
|---|---|
| Crear/importar plano | Referencias, escala, cotas y geometría con procedencia; discrepancias visibles |
| Editar 2D/3D | Muros, puertas, estancias, mobiliario; deshacer/rehacer; cámara y regreso |
| Persistencia | Guardar, cerrar, restaurar, copia/backup cuando corresponda, recuperación de error; datos idénticos |
| Analizar/Presupuestar | Cantidades, partidas, precios, procedencia, calendarios y revisión sin cambios silenciosos |
| Presentación y navegación | Móvil y escritorio, sin doble mapa, destino accesible, salir, Atrás, foco y scroll |
| Entregar | Documento, imágenes, vídeo o ZIP anunciados realmente descargados, legibles/decodificables, revisión correspondiente |
| Cliente externo | Solo lectura, permisos, portada clara, disponibilidad online/offline veraz |
| Integridad y seguridad | Sin filtración entre proyectos, credenciales ni datos de otros clientes, ni gasto sin confirmación |
| Compatibilidad | Entornos requeridos claramente identificados con PASS/FAIL/SKIP/NOT_RUN |
| Verificación independiente | Codex y revisión humana documentadas por SHA |

**Examen de cinco proyectos — contrato rector:** no aprobar la plataforma con discrepancias de datos sin resolver, archivos corruptos, controles rotos o formatos anunciados no verificados. Los datos ausentes deben permanecer ausentes. Los fallos menores registrados no se silencian.

## 11. Backlog, prioridades y decisiones reales

### Decisiones que puede tomar el equipo sin ampliar alcance

- Elegir orden de pruebas y reparar un defecto **dentro del contrato ya aprobado** en rama propia.
- Investigar una causa concreta con comparación sobre master, sin reabrir auditoría general.
- Reutilizar código existente, fixtures y pruebas con procedencia.
- Preparar composiciones aisladas y PR draft para revisión cuando exista autorización de crear esa PR.
- Actualizar este documento con evidencias y dejar HOLD cuando falta información.

### Decisiones reservadas a Juanma

| Decisión | Estado a 30/11 | Umbral para solicitarla |
|---|---|---|
| Autorizar integración de #324 | Pendiente del SHA final y gate conjunto | Matriz completa y revisión del candidato |
| Autorizar incorporación de §5.1/§5.2/§5.3 | Aprobaciones visuales históricas, no fusión global | Delta y prueba sobre nueva master, sin conflicto |
| Aprobar arreglo MDT05 aislado | Pendiente | Verificación de WCS real, prueba y ausencia de efectos laterales |
| Autorizar A0/F0 y muros | Pendiente | Gate WebKit/Firefox y persistencia sobre base efectiva |
| Aprobar NAV-3D e inmersión | Pendiente | Móvil real, rutas/cámara/retorno, auditoría independiente |
| Aprobar Blueprint/Despiece premium | Pendiente | Comparativa visual con referencias, salida y rendimiento reales |
| Aprobar renders largos de películas | Pendiente | Previa y ZIP válidos; 3 MP4 finales e informes |
| Activar proveedor IA/voz o datos gestionados | No autorizado aquí | Identidad, derechos, gastos, consentimiento y prueba real |
| Production | No autorizado aquí | Master estable y gate de despliegue independiente |

**No pedir una aprobación ya registrada para la misma Preview y su mismo alcance.** Si cambia el SHA o la integración, pedir solo aceptación del delta y del efecto conjunto.

## 12. Evidencias rectoras: referencias, no fuentes alternativas de estado

- [Encargo de cierre PERLA/Visualización del 25/11](https://github.com/Juanmaes83/floorplan-3d/blob/codex/storylayersv1-encargo-2026-11-25/docs/integration/ENCARGO-CLAUDE-CIERRE-PERLA-VISUALIZACION-2026-11-25.md): contrato de alcance §§0–9 y examen final de cinco proyectos.
- [Checkpoint del 28/11](https://github.com/Juanmaes83/floorplan-3d/blob/claude/cabecera-proyectos/docs/qa/cabecera-proyectos/CHECKPOINT-REANUDACION.md): decisiones históricas y mapa original de 14 partidas. **No trasladar su estado temporal sin comprobar el remoto.**
- [Guía de auditoría e integración del 27/11](https://github.com/Juanmaes83/floorplan-3d/blob/codex/encargo-reutilizacion-cinco-repos/docs/integration/GUIA-AUDITORIA-INTEGRACION-Y-LABORATORIOS.md): candidatos, criterios de transferencia y referencias de laboratorios.
- [Auditoría de #324 Villa Linde](https://github.com/Juanmaes83/floorplan-3d/tree/codex/auditoria-324-villa-linde/docs/qa/auditoria-324-villa-linde): contratos de servicios técnicos, efectos y UX móvil.
- [NAV-3D · contrato y QA](https://github.com/Juanmaes83/floorplan-3d/blob/claude/nav3d-waypoint/docs/nav3d/NAV-3D-WAYPOINT-UX-MOVIL.md): rutas, retornos y pruebas por SHA.
- [Películas · handoff](https://github.com/Juanmaes83/floorplan-3d/blob/claude/pelicula-efectos/docs/qa/pelicula-efectos/HANDOFF.md): tres efectos, ZIP, territorio y restricciones.
- [BP-DP Premium · dictamen Claude](https://github.com/Juanmaes83/rubik-sculpt-simulator-lab/blob/claude/bpdp-premium-v2/BP-DP/premium/docs/DICTAMEN-2026-11-23.md) y [auditoría Codex](https://github.com/Juanmaes83/rubik-sculpt-simulator-lab/blob/codex/bpdp-premium-video-qa/QA-CODEX/ESTADO-PRODUCTO/2026-11-23-bpdp-integracion-perla.md): trabajo premium ya existente y limitaciones.
- [Protocolo de coordinación multiagente](https://github.com/Juanmaes83/floorplan-3d/blob/master/docs/agents/PROTOCOLO-COORDINACION-MULTIAGENTE.md): trabajo aislado y autoridades de fusión.
- [SCULPT-GIT-TRANSFER](https://github.com/Juanmaes83/floorplan-3d/pull/292): licencia, origen, hashes, manifiestos, commits y verificación remota de transferencias.

Estos archivos conservan su valor probatorio y técnico. **No duplicar en ellos el cronograma ejecutivo de este documento**; actualizar la autoridad única cuando cambie el estado.

## 13. Plantilla única para registrar cada cierre

Cuando un bloque supere un gate, añadir una entrada breve al registro de cambios:

| Campo | Obligatorio |
|---|---|
| Fecha y corte | Sí |
| ID del bloque | I/C/A/P correspondiente |
| Función concreta | Sí |
| Master base SHA | Sí |
| Rama / HEAD / árbol | Sí |
| PR y commit de integración | Si existe |
| Archivos compartidos y dueño | Sí |
| Tests / entornos / PASS-FAIL-SKIP-NOT_RUN | Sí |
| Integridad de proyectos y salidas | Sí |
| Preview, capturas, vídeo y evidencia | Según tipo |
| Revisión de Codex / resultado | Sí |
| Aprobación del propietario | Para fusión/Production |
| Estado siguiente y riesgos residuales | Sí |

### Historial de este archivo

| Fecha | Versión | Acción | Estado |
|---|---|---|---|
| 16/12/2026 | 1.0 + decisión IN-0 | El propietario aprueba el anexo de interiorismo (IN-0) y decide que IN-A se haga junto con SL-A. Orden: «déjalo documentado y guardado, no ejecutes código». Claude, rama `claude/vibrant-clarke-woev1u` (#380). | **Aprobado como cartera. Ejecución no autorizada.** |
| 16/12/2026 | 1.0 + interiorismo | Anexo SCULPT de auditoría de interiorismo (RoomSketch, Planner 5D y cinco repositorios): doce piedras IN-01 a IN-12, comparación con RUBIK y cortes IN-0 a IN-D. Claude, rama `claude/vibrant-clarke-woev1u` (#380). | **Documental. Sin autorización de implementación.** |
| 16/12/2026 | 1.0 + sala limpia | Anexo SCULPT de sala limpia adaptada a agentes sobre ideas de cadground (GPL-3.0-only, NO GO para código): fichas CG-01 a CG-07 para OP-12, G-04 y FOT-02, cortes SL-0, SL-A y SL-B. Guardado para medio plazo por orden del propietario. Claude, rama `claude/vibrant-clarke-woev1u` (#380). | **Documental. Sin autorización de implementación.** |
| 16/12/2026 | 1.0 + situación | Sección «Situación a 16/12/2026»: dónde estamos, cola ArchLang (AL-00 a AL-05 hechos; AL-06 a AL-16 pendientes), PR abiertas ya en master, PR por reconciliar e hitos A–D con lo que falta. Claude, rama `claude/vibrant-clarke-woev1u` (#380). | **Documental. Codex la incorpora a #339 al recomponerla.** |
| 30/11/2026 | 1.0 | Primera consolidación del estado comprobado y del plan Fase 1 → 2 → 3. Se conserva en rama documental para aceptación. | **Documento preparado, sin cambios de código ni fusiones de producto.** |
| 30/11/2026 | 1.0.2 | C-01 #324: corrección del bloqueo MP4 de P10 (WebCodecs + `FloorPlanConstructionMp4`), evidencia y batería para WebKit (Claude Code 1). | **C-01 en HOLD hasta el G7 dirigido de Codex en WebKit Windows.** |
| 30/11/2026 | 1.0.1 | C-01 #324: composición con `a0a6e2a9`, evidencia del vídeo avc3 y estado G0–G8 (Claude Code 1). Rama `claude/integracion-cabecera-entregar`; código = `7cea42dd`. | **C-01 en cierre: pendiente full-regression, G7 Codex y G8 propietario.** |

---

**ORDEN PERMANENTE PARA TODO AGENTE QUE ABRA RUBIK SOTA:** consulta este documento; verifica únicamente el HEAD del bloque que vas a tocar; protege master/Production; recupera primero código existente; no dupliques trabajo; cierra el gate con evidencia del mismo SHA; presenta la aceptación humana; actualiza esta única autoridad y pasa al siguiente candidato. **El objetivo no es producir más ramas. Es terminar el producto de forma segura.**
