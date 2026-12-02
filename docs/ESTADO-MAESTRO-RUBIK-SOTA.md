# RUBIK SOTA — ESTADO MAESTRO ÚNICO Y PLAN DE CIERRE

**Versión:** 1.0.16

**Fecha de corte:** 2 de diciembre de 2026

**Repositorio de producto:** [Juanmaes83/floorplan-3d](https://github.com/Juanmaes83/floorplan-3d)  
**Repositorio de laboratorio:** [Juanmaes83/rubik-sculpt-simulator-lab](https://github.com/Juanmaes83/rubik-sculpt-simulator-lab)  
**Propietario y autoridad de aceptación:** Juanma  
**Naturaleza:** fuente única de coordinación, continuidad, estado, priorización y decisiones de integración.  
**Estado de este documento:** revisión documental de la [v1.0.7 de #326](https://github.com/Juanmaes83/floorplan-3d/blob/3c993069dad0eea3ee985929411973e012df04d4/docs/ESTADO-MAESTRO-RUBIK-SOTA.md), preparada sobre el master vigente. La incorporación de esta revisión a master sigue pendiente. Los contratos aprobados de cada módulo se mantienen.

> **REGLA CENTRAL DEL PROYECTO.** PRIMERO recuperar, validar conjuntamente e integrar lo que YA está desarrollado y CERRADO. SEGUNDO terminar, validar e integrar lo que YA está avanzado pero aún tiene defectos o gates abiertos. TERCERO desarrollar lo pendiente que todavía no existe. No comenzar desde cero, no duplicar motores, no introducir errores heredados, no sacrificar las funciones operativas y no ampliar el alcance sin autorización. **Una Preview, una rama o un test aislado NO equivalen a integración.**

## 0. Cómo utilizar y mantener este documento

1. **Leer primero este archivo** antes de asignar trabajo a ChatGPT, Claude Code, Codex o cualquier persona. Los demás handoffs son **fuentes de evidencia y contratos especializados**; no generan una segunda autoridad de prioridades.
2. **No rehacer una auditoría general.** Actualizar únicamente la fila afectada cuando haya nueva evidencia verificable: PR, SHA, resultado de prueba, revisión humana o decisión del propietario.
3. **No cambiar de fase por entusiasmo.** Cada candidato debe cumplir el gate definido en §3 antes de fusionarse. Si falla, queda en HOLD y se sigue con otro candidato aislado y no conflictivo de la misma fase.
4. **No equiparar aprobación de una Preview con aprobación de un merge.** Una aceptación visual anterior permanece válida para el aspecto y SHA revisados; si cambia la composición, deben comprobarse las diferencias y los recorridos afectados.
5. Cada modificación de este documento debe indicar fecha, responsable, SHA probado, motivo y cambio de estado. No crear otros documentos de «estado general», «roadmap vigente» o «handoff maestro» que compitan con él. Los informes detallados pueden existir, pero sus decisiones se reflejarán aquí.
6. Si una afirmación no está demostrada, usar **NO ACREDITADO**, **NOT_RUN** o **PENDIENTE**, nunca inventar un PASS.
7. Si surge conflicto entre un párrafo histórico de los handoffs y un estado remoto actual, prevalece la evidencia del **SHA actual** y queda registrada la discrepancia.

**Alcance de esta versión.** Registra el G7 y la PR de A0, las validaciones pendientes de OpenTakeoff y el encaje de SimuLab Arqui y BIMCraft en los cortes ya identificados. El reparto de trabajo y la secuencia de aceptación están en §9.

## 1. Objetivo de producto y criterio de cierre

RUBIK SOTA debe permitir a un profesional **crear/importar un proyecto, comprender y comprobar su geometría, diseñar, amueblar, visualizar, analizar, presupuestar, planificar y entregar resultados fiables**. El cliente debe poder revisar los entregables y recorrer la vivienda sin conocer el editor.

**Cierre de producto** significa un conjunto de prestaciones explícitamente definido, integrado en una base única, capaz de superar pruebas completas sobre varios proyectos, con navegación clara, persistencia segura, entregas verificables, datos trazables, permisos y costes controlados. No significa terminar todas las ideas de I+D. Las funciones fuera del alcance de un piloto pueden permanecer desactivadas y honestamente etiquetadas.

**Tres fases inalterables:**

- **FASE 1 — CONSOLIDAR LO TERMINADO:** integrar solo cambios ya cerrados y probados que superen el gate de composición sobre la base vigente. No incorporar nuevas funcionalidades durante esta fase.
- **FASE 2 — TERMINAR LO AVANZADO:** corregir y validar módulos ya implementados o en laboratorios; integrarlos uno por uno una vez cerrados. No reescribirlos desde cero.
- **FASE 3 — DESARROLLAR LO NO INICIADO:** abrir nuevos cortes solo cuando la base consolidada sea estable, con alcance, propietario, contrato y pruebas. Priorizar valor para el piloto.

**Estado global al 02/12.** C‑01 a C‑05, incluido C‑02b, están integrados. También están integrados los tres cortes preparados de OpenTakeoff, desde el PDF externo hasta Acabados y rollos. A0 sigue en HOLD sobre 08cac7af. P13 quedó corregido y la CI de #335 cerró con 108 checks correctos y uno omitido. El G7 independiente volvió a detectar ResizeObserver en WebKit Windows con F0.2b. La integración espera el siguiente corte y su autorización. F0 y C‑06 dependen de su cierre. El MVP se acepta sobre una sola candidata según §10.

## 2. Fotografía verificable del repositorio a 02/12/2026

| Referencia | Estado observado | Consecuencia |
|---|---|---|
| master | **[935189ce39be063b3108b9433678b83bd735c3d5](https://github.com/Juanmaes83/floorplan-3d/commit/935189ce39be063b3108b9433678b83bd735c3d5)**, árbol `76155ad8c28046628e6f4251b5ae67595e8b3e90`. | Coincide con el árbol auditado de #334 e incluye C‑05 y los tres cortes de OpenTakeoff. |
| PR [#331](https://github.com/Juanmaes83/floorplan-3d/pull/331) | **Fusionada** el 02/12 desde e15fe159d24da85631b113ec92d0623cde5cbefa como b9c3b0af9b89e907c156b4cecf7bcae49bb5f2fc. | Visita 3D aprobada en móvil físico. G7 técnico PASS. |
| PR [#332](https://github.com/Juanmaes83/floorplan-3d/pull/332) | **Fusionada** el 02/12 desde b5a04a3b61b318e7f935afbabcd56452f4fca239 como b8dfc935. | PDF externo, medición trazable, Presupuestar y D4. |
| PR [#333](https://github.com/Juanmaes83/floorplan-3d/pull/333) | **Fusionada** el 02/12 desde `024084352fd4d45622df77ed938be157d21b7d7a` como `f8f799d4c56fa3d695e540940dd942191396fcbf`. | Revisión e inspección de PDF integradas con trazabilidad hasta D4. |
| PR [#334](https://github.com/Juanmaes83/floorplan-3d/pull/334) | **Fusionada** el 02/12 desde `ea176e4d54e73df865f9e4a5488a91f34c61fe02` como `935189ce39be063b3108b9433678b83bd735c3d5`, con autorización del propietario. | CI de la candidata con 101 comprobaciones correctas, una omitida y cero fallos. `contract` pasó 227/227 pruebas de navegador. Tras la fusión, las pruebas dirigidas de acabados y rollos pasaron 8/8 en el nuevo `master`. [CI de la candidata](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46868384766). |
| PR [#328](https://github.com/Juanmaes83/floorplan-3d/pull/328) | **Fusionada** sobre `0d07e0ecf4f732e538d2afb538d6b00db6b47230`. | C-02b integrado en master. |
| PR [#329](https://github.com/Juanmaes83/floorplan-3d/pull/329) | **Fusionada** sobre `754be98f14ffa0ff00e635d92116b3b0bb671018`. | C-03 en master `f0e065f5`. |
| PR [#330](https://github.com/Juanmaes83/floorplan-3d/pull/330) | **Fusionada** sobre `f23dfe36bbe44c041488265b6959398df8f7de0a`. | C-04 en master `6f1794dd`. |
| PR [#327](https://github.com/Juanmaes83/floorplan-3d/pull/327) | **Fusionada** el 01/12 sobre `8c710373cd12ddadf9dd434c3cf94ab439eff15d`. | C-02 integrado en master. |
| Vercel · Production | **READY en `dacb5d395abf32449102d73ffd03200e6c09c019`** como destino de Production. [Despliegue](https://vercel.com/juanma-espinosas-projects/floorplan-3d/AtRK5FP79yQSdQjRNWbXxtt13eYd). El alias `git-master` sigue en `e63ad7f9`. | Vercel omitió el build del merge de #334 por la regla `Ignored Build Step`. La regla sigue activa para `master` y Production. [Registro](https://vercel.com/juanma-espinosas-projects/floorplan-3d/FHAvxq5papRtyMwxeAuec8qNCJqS). |
| PR [#324](https://github.com/Juanmaes83/floorplan-3d/pull/324) | **Fusionada** el 30/11 sobre el SHA auditado 7f586f01945a1c7bd89491d061e9f9b04a94bc05 (merge e63ad7f9) | C-01 cerrado (§4.2). Production desplegada automáticamente desde master. |
| [Rama NAV‑3D](https://github.com/Juanmaes83/floorplan-3d/tree/claude/nav3d-waypoint) | HEAD comprobado a1a50b77dc4c0a6de27ad998debf9d1f5d6bc67e. Destinos, marcadores y rutas en rama. | Aceptación e integración de Waypoint pendientes. C‑05 ya cubre la visita del cliente. |
| PR [#335](https://github.com/Juanmaes83/floorplan-3d/pull/335) | Borrador de A0 sobre master 935189ce. HEAD 08cac7af4605ea711f8642142f37e5ed774fe275, árbol 4f9d945975d97fac1bcf98e4fff7da714ee55717. | CI 108 en verde y 1 omitido. Integración en HOLD por avisos en WebKit Windows. [G7 Windows](https://github.com/Juanmaes83/floorplan-3d/blob/01283f61f9ab84b6334b6c13d2ecafb01f349782/docs/qa/a0-composicion-6f1794dd/g7-windows-08cac7af/README.md). #273 y [#310](https://github.com/Juanmaes83/floorplan-3d/pull/310) quedan como referencias históricas. |
| PR [#296](https://github.com/Juanmaes83/floorplan-3d/pull/296) | Abierta sobre una base histórica. El código de invalidación de caché y su prueba coinciden con master `a6c9e0e1`. | Recuperación cubierta. Mantener la validación de NAV-3D en su propio corte. |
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
| G8 — Aprobación y postmerge | Juanma autoriza **ese SHA**. Codex fusiona, verifica el árbol de `master`, comprueba las rutas críticas y registra el resultado. Production requiere decisión aparte. | HOLD hasta la autorización o la verificación aplicable. |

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
- **ESTADO 30/11/2026: INTEGRADO.** Detalle en el cierre, al final de este bloque.
- **Cierre en curso · 30/11/2026 · Claude Code 1** (registro detallado en el historial):
  - G0/G2 · composición: `master` `a0a6e2a9` (solo añade este documento) incorporado en la rama sin conflictos; el código es idéntico al de `7cea42dd`.
  - G3 · la regresión completa local del conjunto (466 PASS, 8 FAIL clasificados: 3 heredados de master G-02, R2 P16 y Estudio de imágenes; 1 de entorno; 4 de la candidata ya corregidos) sigue válida: desde `ad928d43` solo cambia `js/tour-recorder.js`. Se lanza `full-regression` en GitHub Actions sobre el SHA final para cubrir lo que la CI de la PR omite.
  - G6 · vídeo: P10 §8.3 PASS con exportación; MP4 H.264 avc3 1280×720 decodificado completo, archivo = vista previa ([evidencia](qa/integracion-324/video-avc3/README.md)). Safari/iOS y WebKit: **NOT_RUN**.
  - G4/G5 · integridad, navegación y móvil: auditoría de Codex V01–V09 corregida con pruebas permanentes y grabaciones ([auditoría](qa/integracion-324/auditoria-codex/README.md)); recorridos P10/D3/§9 grabados en escritorio y móvil ([recorridos](qa/integracion-324/README.md)).
  - G3 · `full-regression` sobre `22368c30`: 43/44; los 11 subtrabajos «base» de E2 necesitan evento de PR (`BASE_SHA` vacío en lanzamiento manual; master `dacb5d39` falla igual) → NOT_RUN operativo. CI de PR 31/31.
  - **G7 Codex (30/11) sobre `22368c30`: HOLD** por el MP4 de P10: `duration=0` en WebKit Windows ([dictamen](https://github.com/Juanmaes83/floorplan-3d/pull/324#issuecomment-7285473287)).
  - **Corrección del bloqueo (30/11, Claude Code 1):** `js/tour-recorder.js` graba con WebCodecs H.264 y el multiplexor del producto `FloorPlanConstructionMp4`. Sale un MP4 progresivo `avc1` indexado, con duración coherente y `yuv420p` BT.709. MediaRecorder queda como alternativa. Chromium: reproducción completa de dos grabaciones P10 y de una secuencia de 3 paradas; regresión del vídeo PASS salvo el heredado `tour-recorder` V1 l.83. **WebKit Windows, Firefox y Safari: NOT_RUN** ([evidencia, variantes y orden de reproducción](qa/integracion-324/video-webkit/README.md)).
  - ~~Pendiente: G7 dirigido de Codex y G8 del propietario.~~ Resuelto abajo.
  - **G7 dirigido de Codex (30/11) sobre `7f586f01`: PASS** ([dictamen](https://github.com/Juanmaes83/floorplan-3d/pull/324#issuecomment-7290115879)).
    - WebKit Windows por HTTP con rangos: fallan los dos MP4 fragmentados (A avc3 y D avc1) y se reproducen los progresivos (B, C) y la salida nueva (E1–E3: 12,40 / 12,90 / 13,97 s).
    - ZIP de P10 regenerado: SHA-256 = manifiesto, decodificación estricta, 14,10 s en WebKit.
  - **G8 del propietario (30/11):** la vista previa del vídeo funciona en **Safari real**. Fusión autorizada.
  - **Cierre:** #324 fusionada sobre el SHA exacto `7f586f01` → master `e63ad7f9b2a3f17003cf7b6c2ebfba07e9ff1b96`. El árbol de master es idéntico al auditado (`3b5b121c`). Production (Vercel) se desplegó automáticamente desde master: READY.
  - **Verificación en master `e63ad7f9`** (Chromium local, sin GPU), rutas críticas **32/32**: `tour-recorder-ci` 1/1, P10 `story-assist` 1/1, `auditoria-324` 8/8, `story-layers` 4/4, `story-layers-core` 5/5, `no-chinese-display` 7/7 y `ft3d-8-delivery` 6/6. CI de master: workflows en verde, con `full-regression` omitido como en la PR.
  - **Riesgos residuales:**
    - En el WebKit de Playwright para Windows, el vídeo servido por `blob:` no se reproduce, ni siquiera el de control. En Safari real sí funciona (G8).
    - Firefox y la grabación con MediaRecorder (navegadores sin WebCodecs H.264): **NOT_RUN**.
    - `tour-recorder` V1 l.83 sigue fallando; es un fallo heredado.
    - El script `video-webkit/herramientas/reproducir.cjs` sirve sin peticiones por rango y da error 4 en WebKit. Es una herramienta de evidencia, no producto; queda por corregir.

**C-02 — §5.2 BC3: comparar y aplicar precios de referencia.**

- Rama: claude/ux-bc3@a9bac71854272b88d23bcdbde337ced5c4ba37a4. Preview aprobada previamente.
- Falta: componer después de #324 y comprobar conflicto en css/perla-editor.css, sin perder persistencia de precios de #323. Repetir el mismo BC3 sintético: búsqueda, bloqueo, revisión, cancelación, aplicación y recarga.
- **Decisión:** candidata prioritaria tras #324; no incorporar un catálogo gestionado sin permisos.
- **Histórico de preparación · 30/11/2026 · Claude Code 1.**
  - Composición en la rama `claude/integracion-bc3`: master `e63ad7f9` + `claude/ux-bc3@a9bac718`.
  - Su código es idéntico al SHA aprobado por el propietario (`cb51c9a1`); entre ambos solo cambian documentos.
  - Único conflicto: aditivo, en `css/perla-editor.css`. Se conservan las reglas §9 de #324 y la regla §5.2 del Asistente en Presupuesto.
  - `js/reference-prices-ui.js`, `css/construction.css` y las pruebas BC3 no cambian frente a la rama aprobada. Master no los tocó tras #323.
  - Publicada en `claude/integracion-bc3@1f8e9137aeb5716405f59fdd5e4f5592ab08fe4d`, árbol `14429c12`.
  - **Pruebas locales en Chromium:** unitarias de presupuesto y BC3 **105/105**; navegador **24/24**.
    - Navegador: `bc3-comparar-aplicar` 2/2, `bc3-revision-humana` 2/2 (escritorio y 390 px), `budget-ui` 4/4, `perla-dialog-assistant` 2/2, `cabecera-proyectos` 2/2, `h02-cabecera-economica` 2/2, `ux07-ent04-budget` 3/3 y `no-chinese-display` 7/7.
    - Cubren búsqueda, bloqueo por unidad, revisión, cancelación sin cambios, aplicación y recarga con persistencia (#323).
  - **PR [#327](https://github.com/Juanmaes83/floorplan-3d/pull/327)** (borrador), HEAD `f94dea14cad8d6528a10bde42d8c389e22e68359`, árbol `d62fd92e`.
  - **CI 30/30 success** (1 skipped: full-regression).
  - Defectos que la CI encontró y se corrigieron:
    1. Las dos pruebas BC3 no estaban registradas en `tests/regression-partitions.json`. Ahora están en la partición bloqueante.
    2. **Defecto real de la rama BC3:** el acceso del Asistente en Presupuesto ocupaba todo el ancho del diálogo y un clic fuera del botón no abría el panel. Lo detectó la prueba bloqueante `e2-comparativas`. Ahora el acceso ocupa solo su botón, como en los demás diálogos. `e2-comparativas` 14/14.
  - **G7 de Codex sobre `f94dea14` (30/11): HOLD**, con dos criterios abiertos:
    1. El Asistente en Presupuesto a 390 px.
    2. El historial BC3 desde el proyecto de ejemplo. Es heredado de master.
  - **Criterio 1, resuelto en `ae462f43d6b6f241d164b2903f24bd1d2f21f0ed`**, con CI 30/30 y una prueba bloqueante nueva (`c02-asistente-presupuesto`).
  - **Criterio 2, diagnóstico y propuesta fuera de #327:**
    - Rama `claude/c02-identidad-ejemplo@90a72617`.
    - Causa: sin sesión de persistencia (Preview y Production), la entrada del ejemplo cambiaba de identidad en cada carga. Afecta a unos 20 módulos que guardan datos por entrada.
    - Propuesta: identidad determinista hasta la primera escritura de la colección.
    - Pruebas: falla en master y pasa con la propuesta. Regresión de navegador 251/252; el único rojo es R2 P16, heredado.
  - **Decisión del propietario (01/12/2026):** se incorpora a #327 la corrección de identidad. Codex verificó el Asistente en la Preview de `ae462f43` y, por separado, las pruebas de identidad. El historial tras recargar forma parte de la aceptación de C-02.
  - **Candidata conjunta:** `8c710373cd12ddadf9dd434c3cf94ab439eff15d`, árbol `476834d1`, [Preview](https://floorplan-3d-f8czwm6y9-juanma-espinosas-projects.vercel.app).
    - **CI 35/35 success** ([ejecución](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46609788701)). La partición bloqueante pasa 214/214 e incluye `c02-asistente-presupuesto`, `c02-bc3-recarga` y `c02-identidad-ejemplo`.
    - Aceptación BC3 con recarga normal, desde el ejemplo y desde una copia, con y sin sesión: PASS 4/4. Sin la corrección falla el ejemplo sin sesión.
    - Expediente: `docs/qa/ux-bc3/c02-candidata/`.
    - **Límite:** la corrección estabiliza la entrada para los cambios futuros. Los historiales ya huérfanos quedan fuera de esta entrega.
  - **Cierre 01/12/2026 · Codex. C-02 INTEGRADO.** G7 PASS en la Preview exacta desde el ejemplo y una copia, a 1440 y 390 px, con recarga normal. CI final de la PR: 36 comprobaciones verdes y una omitida, `full-regression`. [Checks de #327](https://github.com/Juanmaes83/floorplan-3d/pull/327/checks)
  - **G8.** Juanma autorizó exclusivamente `8c710373cd12ddadf9dd434c3cf94ab439eff15d`. [#327 se fusionó](https://github.com/Juanmaes83/floorplan-3d/pull/327) como `bf79a52e03dce1df4389806c2adba334db6af175`. Árbol auditado y árbol de master iguales (`476834d1e105c3640080bcbd8ccea26bbaa0d84f`). Pruebas dirigidas posfusión **8/8** en Chromium y guard con cero archivos de pruebas sin cubrir. [Checks posfusión en GitHub](https://github.com/Juanmaes83/floorplan-3d/commit/bf79a52e03dce1df4389806c2adba334db6af175/checks)
  - Vercel omitió el build del merge por `Ignored Build Step`; el alias `git-master` sigue sirviendo `e63ad7f9`.
  - Historial previo:
  - ~~Pendiente~~ (superado):
    - nuevo G7 de Codex sobre `ae462f43` y sobre la propuesta ([entrega](https://github.com/Juanmaes83/floorplan-3d/pull/327#issuecomment-7296351902));
    - decisión: incorporar la propuesta a #327 o integrarla como candidato propio tras C-02;
    - G8 del propietario.

**C-02b — Cero fallos heredados en master** (decisión del propietario, 30/11/2026).

- Objetivo: que master no tenga pruebas en rojo. Va justo después de C-02 y antes de C-03.
- Fallos conocidos y registrados:
  - G-02;
  - R2 P16;
  - Estudio de imágenes;
  - `tour-recorder` V1 l.83 (queda en pantalla un texto «grabar/record»);
  - el fallo «de entorno» de la regresión de C-01.
- Método:
  1. Reproducir la regresión completa sobre el master vigente y listar **todo** lo que esté en rojo, con evidencia.
  2. Corregir cada fallo en un cambio mínimo con su prueba, respetando la política de defectos heredados (§3): sin relajar aserciones ni cambiar funciones ajenas.
  3. Si un fallo resulta ser una aserción obsoleta, se documenta y se pide decisión antes de cambiarla.
  4. Se cierra con los mismos gates que el resto de candidatos y con la verificación de master tras la fusión.
- **Decisión:** obligatorio antes de C-03; responsable, Claude Code 1.
- **Estado según Codex (01/12/2026):**
  - En sus pruebas dirigidas sobre `e63ad7f9` pasaron G-02, R2 P16 y Estudio de imágenes.
  - La última ejecución completa de la partición historical en master fue la de `dacb5d39`: 35 suites, sin rojos.
  - **Para `e63ad7f9`, la partición historical completa está NOT_RUN.**
- **Observación local (Claude Code 1):** `presentation` · «R2 P16 … 1440x900» falla en master `e63ad7f9`, dos veces de dos, en Chromium sin GPU. La parada seleccionada se sale 12 px de la tarjeta. Hay que clasificarlo por entorno.

- **Corte vigente · 01/12/2026 · Codex.** En master `bf79a52e`, Chromium local: G-02, P16 (1440×900) y Estudio de imágenes **3/3 PASS**; novato V5, escritorio y móvil, **2/2 PASS**. Conservar el contraste de P16 que sí falló en el entorno de Claude. La partición `historical` de la candidata BC3 registró 35 suites y cero rojos en el mismo árbol que master. Ese resultado corresponde al evento de PR. [Ejecución](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46609788701)
- **`tour-recorder` V1.** Fallo reproducido en master en la aserción final que exigía la ausencia del texto «Grabar vídeo». Juanma autorizó actualizar solo ese contrato. [Parche publicado `190ea8b6`](https://github.com/Juanmaes83/floorplan-3d/commit/190ea8b68a24e03b0f4de6a69eaeafc260e99749), base `bf79a52e`. Suite completa **4/4 PASS** en Chromium y MP4 H.264 1280×720 reconocido por FFprobe. La prueba comprueba que la acción vuelve a estar disponible y conserva todas las validaciones del vídeo. Recuperado sin cambios funcionales en la candidata de #328.
- **Cierre 01/12/2026 · Codex.** Juanma autorizó `0d07e0ecf4f732e538d2afb538d6b00db6b47230`. [#328](https://github.com/Juanmaes83/floorplan-3d/pull/328) se fusionó como `a6c9e0e127736e429568d5c9d974a1cd45dbb74c`, árbol auditado `6b4351bd38a0102c60fa770de5b7cce3a6ca810e`. La CI de la PR cerró con 20 checks verdes y uno omitido, incluido el estado Vercel en el recuento. Contrato bloqueante 73/73 unitarias y 214/214 de navegador. Las 35 suites históricas están en verde. Posfusión, el grabador pasó **4/4** en Chromium local sobre master. [Checks de #328](https://github.com/Juanmaes83/floorplan-3d/pull/328/checks) · [Checks posfusión](https://github.com/Juanmaes83/floorplan-3d/commit/a6c9e0e127736e429568d5c9d974a1cd45dbb74c/checks)
- **Alcance de CI.** En C-02b la suite completa `tour-recorder.browser.test.cjs` se acreditó 4/4 en local. C-03 la incorporó a la CI bloqueante. P16 queda como defecto preexistente con resultados distintos según el entorno.

**C-03 — §5.3 Presupuestar y Analizar · INTEGRADO el 01/12.**

- Juanma aprobó visualmente el recorrido y autorizó la fusión. [#329](https://github.com/Juanmaes83/floorplan-3d/pull/329) se fusionó desde `754be98f14ffa0ff00e635d92116b3b0bb671018` como `f0e065f5cbf9f6ff402aa3afe7563227ca8f6979`, con el mismo árbol `86c370877677729af8094b8e9a589dfa17fc2b24`. [CI final: 35 checks de GitHub más Vercel en verde, uno omitido](https://github.com/Juanmaes83/floorplan-3d/pull/329/checks).
- Plan vacío, borrador y revisado, cantidades y vuelta desde Analizar con precio, procedencia e historial BC3 conservados tras recarga (prueba dirigida 2/2). Las suites CI de Blueprint/Despiece pasaron sobre el SHA final. El timeout local del vídeo se conserva como incidencia local. La aserción de `tour-video` se ajustó al texto ya aprobado de Retranqueo. [Expediente](https://github.com/Juanmaes83/floorplan-3d/tree/754be98f14ffa0ff00e635d92116b3b0bb671018/docs/qa/ux-presupuestar-analizar/c03).

**C-04 — Corrección puntual MDT05 · INTEGRADO el 01/12.**

- [Parche de origen](https://github.com/Juanmaes83/floorplan-3d/commit/6c88d08e). La [candidata limpia #330](https://github.com/Juanmaes83/floorplan-3d/pull/330) recupera solo el proveedor y su prueba. Se verificó su identidad con el corte `82d157f3` validado contra el IGN. El recuadro desalineado se amplía a la malla de 5 m, el terreno cubre el recuadro original y la app muestra fuente, CRS y atribución. El recuadro ya alineado conserva su petición. El expediente integrado contiene el panel recortado y las respuestas del IGN. [Evidencia](https://github.com/Juanmaes83/floorplan-3d/tree/f23dfe36bbe44c041488265b6959398df8f7de0a/docs/qa/c04-mdt05).
- G7 de Codex: GO sobre `f23dfe36bbe44c041488265b6959398df8f7de0a`. [CI](https://github.com/Juanmaes83/floorplan-3d/pull/330/checks): 23 checks de GitHub más Vercel en verde, uno omitido. Terreno PASS. [`contract`](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46647451315/job/142667157266): 73/73 unitarias y 227/227 de navegador tras un único relanzamiento. El fallo inicial de foco de cabecera no se repitió. Su causa exacta no quedó confirmada.
- Juanma autorizó el SHA exacto. Codex fusionó como `6f1794dd59d454bc89887b2e14e34d4fc8f232ef` y comprobó que master conserva el árbol auditado `afc737fb6fec78a2c5c1dbf47440c7d939db7c65`. Production sigue en `e63ad7f9` con los builds automáticos pausados. La rama de evidencia inicial queda fuera de esta fusión.

**C‑05 — §5.1 Visita 3D · INTEGRADO el 02/12.**

- [#331](https://github.com/Juanmaes83/floorplan-3d/pull/331) se fusionó desde e15fe159d24da85631b113ec92d0623cde5cbefa como [b9c3b0af](https://github.com/Juanmaes83/floorplan-3d/commit/b9c3b0af9b89e907c156b4cecf7bcae49bb5f2fc). Se comprobó el mismo árbol d418f6c7d294a5261af8ed39e19409f3a91651e4 antes y después. Evidencia final de CI de la PR, 98 correctas, 1 omitida y 0 fallos.
- El G7 independiente pasó **26/26** en Windows, incluidas **10/10** de visita táctil. Acredita joystick, un solo minimapa y salida, Atrás por niveles, reentrada con un toque aunque falte el clic sintetizado y recuperación de posición, rumbo e inclinación. Juanma aprobó el móvil físico y autorizó la fusión de ese SHA. [Expediente G7](https://github.com/Juanmaes83/floorplan-3d/blob/bf813ef04604ccedb066e45dbede39d15b3114f7/docs/qa/c05-visita-3d/g7-codex-e15fe159/README.md)
- Continúan **A‑01 y A‑02** para Waypoint, marcadores, rutas desde la posición actual y la UX móvil del resto de superficies. La barra del editor visible en la tarjeta de entrada y el intermitente anterior del Asesor quedaron anotados en el expediente.

**C-06 — Muros descubiertos, curvas y composición geométrica.**

- Ramas: claude/muros-forma-descubrible@94f5b981b466033a5ef966a6a3e2dadcb193edee; claude/geometria-composicion@eb5723d4e9cd186a236a658835c77d69ea298d4b; OP-07 en #267.
- Evidencia: revisión visual previa de control y cota, pero la base y A0 afectan al comportamiento estructural.
- Falta: reconciliar con A0, comparar 2D/3D, curva/recto, asas, cotas, Deshacer, guardar y reabrir, pruebas WebKit/Firefox, sin arrastrar evidencias generadas.
- **Decisión:** no candidata directa hasta cerrar dependencia A0. Pasar a fase 2 si el gate estructural permanece abierto.

**NO confundir fase 1 con «fusionar todo hoy».** El objetivo de hoy es cerrar el mayor número de candidatas que **realmente superen G0–G8**, no maquillar el semáforo.

### 4.3. OpenTakeoff · tres cortes integrados

| Corte | Estado acreditado | Qué queda y por qué |
|---|---|---|
| **Base de PDF externo** | **INTEGRADO**. [#332](https://github.com/Juanmaes83/floorplan-3d/pull/332), HEAD b5a04a3b61b318e7f935afbabcd56452f4fca239, merge b8dfc935. La composición con C‑05 conservó el árbol probado. La partida de prueba pasó de 11 a 14 m², conservó 25 €/m² y D4 abrió R2, hoja 1, con 350 € sin IVA tras recargar. [Expediente](qa/pdf-measurements/README.md) | Esta base sostiene las dos ampliaciones. Los PDF originales quedan en el navegador y pueden recuperarse adjuntando un archivo de huella idéntica. |
| **Revisión e inspección PDF** | **INTEGRADO**. [#333](https://github.com/Juanmaes83/floorplan-3d/pull/333), HEAD `024084352fd4d45622df77ed938be157d21b7d7a`, merge `f8f799d4`, árbol `00a5aa0f41f399c6be4aab1164bb1ca3d8713f25`. Comparación de revisiones, notas y cotas con anexo en D4, desglose por hoja y estancia, búsqueda y citas, recuento confirmado de símbolos, capas y unión de recortes. [Expediente](https://github.com/Juanmaes83/floorplan-3d/tree/024084352fd4d45622df77ed938be157d21b7d7a/docs/qa/pdf-inspection). | Se conserva el vínculo hasta D4. Móvil físico sobre la candidata y Safari nativo quedan NOT_RUN. |
| **Acabados y rollos** | **INTEGRADO**. [#334](https://github.com/Juanmaes83/floorplan-3d/pull/334), HEAD `ea176e4d54e73df865f9e4a5488a91f34c61fe02`, merge `935189ce`. `master` conserva el árbol auditado `76155ad8c28046628e6f4251b5ae67595e8b3e90`. [Rodapié, juntas y recetas](https://github.com/Juanmaes83/floorplan-3d/blob/935189ce39be063b3108b9433678b83bd735c3d5/docs/qa/finish-takeoff/README.md) y [cortes de rollo](https://github.com/Juanmaes83/floorplan-3d/blob/935189ce39be063b3108b9433678b83bd735c3d5/docs/qa/roll-plan/README.md). | Cierra la cola preparada de OpenTakeoff. Suministro por rollo contrastado con un pedido público. Queda el despiece de pavimento con lista de cortes real. Móvil físico y Safari nativo quedan NOT_RUN para este corte. |

El recuento probado cubre círculos con cruz en PDF vectorial y requiere confirmación del profesional. Las capas y la unión se verificaron con planos sintéticos de arquitectura e instalaciones. El rollo admite piezas rectangulares de dirección fija y deja al profesional confirmar ancho, stock y escalón de compra. Estos límites forman parte del alcance de aceptación. [Hoja de ruta del laboratorio](https://github.com/Juanmaes83/floorplan-3d/blob/0ad76ac2254c79c42a5f8acf317748a01b9eb6d0/labs/sculpt/opentakeoff/HOJA-DE-RUTA-LAB.md)

**Validaciones de campo de OpenTakeoff.** Codex verificó sobre el master integrado 12/12 recorridos en cuatro entornos, además de 18/18 pruebas de contrato y trazabilidad. Probó un expediente vectorial de 25 hojas, otro rasterizado, capas nativas y unión por punto de control con calibración. El contraste con un pedido público verifica longitud, unidad de suministro y bloqueo al exceder el stock. Quedan móvil físico, Safari nativo y el contraste de un despiece de pavimento con su lista de cortes real. Ampliar patrones de símbolos u OCR conserva su propio alcance. [Expediente de campo](qa/opentakeoff-campo/README.md).

## 5. FASE 2 — Ya avanzado, pero no terminado o no aprobado

| ID | Bloque y autoridad | Estado real y evidencia | Qué falta antes de integración |
|---|---|---|---|
| A-01 | NAV‑3D / Waypoint — Claude Code 1 | [Rama a1a50b77](https://github.com/Juanmaes83/floorplan-3d/tree/a1a50b77dc4c0a6de27ad998debf9d1f5d6bc67e). Destino, ruta desde la posición actual y marcador en escena. | Recuperar el delta sobre C‑05 con una sola cámara, un solo minimapa y un retorno fiable. Comprobar destinos límite, geometrías cóncavas, sincronía 2D/3D y móvil físico. |
| A-02 | UX móvil transversal — Claude Code 1 | Atrás, joystick e inmersión de la visita del cliente cubiertos por C‑05. Persisten por revisar las demás superficies. | Auditar menús, solapes, etiquetas, foco y retorno por recorrido afectado, en vertical y horizontal. Conservar lo aprobado de C‑05. |
| A-03 | A0 · Puerta de escritores/concurrencia — Claude Code y Codex | **HOLD** en 08cac7af. WebKit 26.6 Windows dio 16/18 en escritorio, 18/18 en móvil emulado y 18/19 residuales. El arranque bloqueado ES/EN pasó 2/2. Las comprobaciones de escritura en los casos afectados pasaron antes de la aserción de consola. [G7 Windows](https://github.com/Juanmaes83/floorplan-3d/blob/01283f61f9ab84b6334b6c13d2ecafb01f349782/docs/qa/a0-composicion-6f1794dd/g7-windows-08cac7af/README.md) | Claude aísla ResizeObserver en la batería completa y en R1-T04 F0.2b. Codex vuelve a revisar el SHA y su CI. Juanma autoriza la fusión. La activación se decide aparte. |
| A-04 | F0.2c/F0.3 persistencia y seguridad del proyecto | PR #274, #276, #277, #278, #279 encadenadas. Depende de A0 y conserva su autorización propia. | Demostrar transacción, copia/restauración, migración recuperable y estados de guardado con datos poblados y fallo a mitad de operación. La observación mínima de siete días de F0.2c se cuenta desde la activación autorizada de A0. |
| A-05 | Blueprint 3D + Despiece premium — Claude Code 2 | Laboratorio premium claude/bpdp-premium-v2@3dbcd9262ee78c20a282791d36a0d45de835b94a, candidata de producto e informe independiente Codex. Descargas PNG/MP4 y algunos ensayos GPU documentados; issue #3 mantuvo NO-GO visual para G1. | Cerrar encuadre móvil, paneles, capas, componente real vs sintético, integridad/retorno; impresión física A3 y navegadores/dispositivos pendientes; volver a demostrar la experiencia premium ante Juanma. Sin editar shell de Claude 1. |
| A-06 | Tres efectos de película — equipo Blender dedicado | `claude/pelicula-efectos@8bf9baa3` contiene interfaces, kit y pruebas parciales. | Validar muestras desde ZIP real y cerrar rótulos de Pieza a pieza, cámara de Maqueta abierta y continuidad terreno–camino–puerta de Desde el paisaje. Tres MP4 independientes de más de 20 s con informe y revisión. Aplicar los criterios de [calidad visual](#calidad-visual-de-las-salidas). |
| A-07 | Rodaje local premium/tapicería — equipo Blender dedicado | `claude/rodaje-cierre-1440@230c7316` contiene kit y comparativas. El laboratorio de materiales verificó tres fotogramas de una estancia vacía exportada por RUBIK. | Validar el perfil de Escena para Blender con interior amueblado y exterior, recursos verificables, modo estricto, revisión de imagen y salida continua. Seguir los criterios de [calidad visual](#calidad-visual-de-las-salidas). |
| A-08 | Gesture Labs / P11 — propietario de laboratorio | claude/gesture-labs@92ffb5f130035228d38f5de9ace57b0c699e93f6; pruebas sintéticas publicadas. **30/11: V1 en NO-GO** tras la prueba del propietario con webcam física; **la cámara no se apaga al salir: P0 de privacidad**. Encargo **Gesture Labs V2 · Focus Experience** registrado y aprobado en `claude/gesture-labs@6a5190d96b144562ff0bb0668fbf08315e093b83` ([encargo](https://github.com/Juanmaes83/floorplan-3d/blob/claude/gesture-labs/docs/qa/gesture-labs/v2/ENCARGO-GESTURE-LABS-V2.md)): cuatro escenas, cuatro gestos y modo inmersivo. | **Fase 2, sin adelantar ni interrumpir la fase 1.** V1 no se promueve. Cuando llegue su turno, el primer corte obligatorio es la privacidad de la cámara. **La cámara solo se activa por decisión voluntaria, nunca al entrar**, aunque la imagen de referencia diga lo contrario. Validación física con webcam de ordenador y cámara frontal del móvil; las pruebas sintéticas no la sustituyen. |
| A-09 | OP-05 GLB privados y activos | Laboratorios P1–P4 con limitaciones de persistencia y privacidad. | Flujo completo carga → biblioteca privada → guardado/recuperación → escena → exportación sin filtraciones; C1 NO-GO hasta prueba. |
| A-10 | F2 / fiabilidad de importación y verificación geométrica | Importadores y evaluación experimental ya existentes. | Validación de fidelidad frente a planos originales, umbrales por fuente y revisión profesional; sin prometer exactitud no acreditada. |
| A-11 | Datos, identidad y gasto IA | Mecanismos parciales en master; consentimientos y ledger existentes. | Ensayos de identidad real, aislamiento entre personas/proyectos, reservas/cuotas persistentes y autorización de llamadas facturables; «simulado» sigue siendo simulado. |
| A-12 | Corrección de rutas R02-A #296 | El código de invalidación y su prueba ya se acreditaron en master a6c9e0e1. #296 continúa abierta como referencia histórica. | Conservar la cobertura en el delta NAV‑3D. Reabrir el diagnóstico si aparece una regresión reproducible sobre la base efectiva. |

**Regla de esta fase:** no abrir «un gran rediseño» adicional. Elegir el siguiente corte ya parcialmente implementado, establecer exactamente qué falta, probar ese delta y llevarlo a la cola de integración solo cuando esté cerrado.

### Calidad visual de las salidas

**Pendiente de producto, con ensayo inicial publicado.** La mejora abarca Escena para Blender, los tres efectos y los vídeos del navegador. La prueba A/B en Blender conservó escena, cámara y luz y mostró la aportación de los mapas escaneados de color, rugosidad y normales. La prueba C cambió luz y transformación de color juntas. Sigue pendiente comparar AgX y Khronos PBR Neutral con las demás variables fijas, validar la calidad en movimiento y componer los cambios en producto. [Auditoría, fotogramas y plan por salida](https://github.com/Juanmaes83/floorplan-3d/blob/fe19ca4ee09c1bec56091b498c2e782c23356875/labs/sculpt/donantes-3d/materiales-rodaje/README.md)

- **Blender y películas.** Reutilizar Material Tokens y los perfiles del kit. Mantener el tono elegido en RUBIK al aplicar microtextura a paredes lisas. Registrar fuente, licencia, escala, orientación, mapas y huella de cada recurso utilizado. Usar rutas relativas y modo estricto de entrega para recursos requeridos ausentes, ilegibles o alterados. Emplear escaneos CC0 de Poly Haven y ambientCG donde proceda, con variantes 4K si el encuadre y la memoria lo justifican. Instanciar vegetación escaneada con variación y exclusiones para caminos, edificios y terrazas. Validar encuadre y luz con stills, con un perfil neutro para revisar acabados y una opción editorial para presentar al cliente.
- **Vídeos del navegador.** Mejorar la legibilidad, cámara, cadencia y reproducción de Presentación 3D, Dibujo vivo, Vídeo del recorrido y Evolución de obra con recursos ligeros. En Blueprint 3D y Despiece 3D comprobar cotas, rótulos, líneas, contraste y separación de sistemas en los MP4 existentes a 1080p y 30 fps.
- **Entrega y aceptación.** Claude prepara la comparativa en un interior amueblado y un proyecto con exterior desde el ZIP de la misma revisión. Primero vistas fijas y fotogramas críticos. Después, muestras continuas de los tres efectos a 720p y 24 fps. Codex verifica fidelidad geométrica, integridad al mover el ZIP, licencia y huellas, revisión y decodificación completa del vídeo. Los renders finales de más de 20 s por efecto se hacen al final del desarrollo, uno cada vez. El examen de los cinco proyectos sigue como última acción de aceptación.

### Aportes de SimuLab Arqui y BIMCraft

| Referencia | Dónde encaja y qué queda | Responsables |
|---|---|---|
| **SimuLab Arqui / tuplano-3D · A-06/A-07** | En Entregar → Vídeo y Escena para Blender, ensayar cronología por ID de pieza/grupo, planta ilustrada de la misma revisión, control estricto de recursos y cámara e iluminación continuas. Reusar materiales y perfiles de RUBIK siguiendo [calidad visual](#calidad-visual-de-las-salidas). Para Pieza a pieza, verificar montaje y rótulos. Para Maqueta abierta y Desde el paisaje, verificar sus recorridos propios. La referencia incluye una cronología y el ensayo de materiales aporta tres stills. La muestra continua del proyecto de RUBIK sigue pendiente. El audio por eventos queda como variante de laboratorio posterior. | Claude implementa el delta del kit y los perfiles. Codex verifica con ZIP real, fotogramas críticos, MP4 continuo y manifiesto por revisión. Juanma acepta la muestra antes de los renders finales. |
| **BIMCraft · A-10, importación e interoperabilidad** | En la importación IFC de RUBIK, reproducir en navegador la mezcla de plantas observada en la sonda de 2.500 mm. Acreditar pertenencia de muros, huecos y estancias, IDs, coordenadas y pérdidas por planta con un IFC de dos plantas y un lote de contraste validado externamente. La exportación IFC, BCF y RVT/DWG quedan como decisiones de alcance posteriores. | Claude prepara la reproducción y el delta del importador cuando llegue A-10. Codex contrasta en RUBIK con el lote de referencia y revisa el resultado por planta antes de integrar. |

[Auditoría SCULPT](https://github.com/Juanmaes83/floorplan-3d/blob/fe19ca4ee09c1bec56091b498c2e782c23356875/labs/sculpt/donantes-3d/README.md)

## 6. FASE 3 — Desarrollos previstos pero no disponibles como producto terminado

| ID | Iniciativa | Estado y dependencias | Prioridad relativa |
|---|---|---|---|
| P-01 | Carta de materiales PBR: cerámica, maderas, telas/hilos, cuero, plásticos, electrodomésticos, muebles, cuadros y diez casos de validación | **NO INICIADA** como carta completa; existen materiales/tokens parciales y propuesta de contrato Blender. Requiere kit y licencia. | Después de estabilizar rodaje y entrega |
| P-02 | Catálogo BCCA gestionado por RUBIK | **BLOQUEADO POR DERECHOS**; BC3 aportado por el usuario sí es otro modo de uso. Se necesita ficha de derechos por edición antes de alojar, copiar o redistribuir. | No activar hasta documentación jurídica |
| P-03 | Servicios técnicos: ficha de inmueble/parcela/orientación, comparativa de envolvente, revisión previa de habitabilidad | Contratos y referencias documentados; pilotos técnicos no acreditados. Validar fuentes, reglas, región y profesional. | Después de prueba de valor con cliente/piloto |
| P-04 | Presupuestar P1–P4: unificación, catálogos importados y sistemas constructivos | Roadmap conceptual de ampliación. Las recetas y compras del corte de acabados ya están integradas en #334 (§4.3). | Por valor profesional medido y delta frente al motor existente. |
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
| 7 — Visita 3D | **C‑05 INTEGRADO** mediante #331. Waypoint y UX móvil transversal continúan en **A‑01/A‑02**. |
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
| Desarrollo de los cortes pendientes | **Claude Code** | Implementa y corrige el delta en su rama, ejecuta las pruebas dirigidas y entrega un SHA con evidencia revisable. Mantiene un responsable por archivo compartido. |
| Revisión independiente, composición e integración | **Codex** | Audita el SHA y su composición con `master` en un worktree propio. Emite GO/HOLD, devuelve hallazgos a Claude y fusiona exclusivamente el SHA autorizado por Juanma. Verifica `master` y actualiza este documento. |
| Aprobación funcional, autorización de fusión y Production | **Juanma** | Autoriza el SHA exacto tras el dictamen. La aprobación funcional, la fusión y el despliegue o activación se deciden por separado. |

Antes de comenzar un corte, registrar la **matriz real de archivos** con responsable, rama y HEAD. Si dos cortes necesitan index.html, CSS común o el mismo núcleo, no trabajar simultáneamente sobre ese archivo. Emplear interfaces/adaptadores documentados y una única ventana de composición.

## 9. Plan operativo único de ejecución: cerrar sin dispersión

### Ciclo repetible por cada candidato

**Reparto permanente.** Claude Code desarrolla y corrige. Codex revisa, integra y fusiona tras la autorización de Juanma sobre el SHA exacto. Los hallazgos vuelven a Claude con el caso, el entorno y la evidencia. La revisión de Codex permanece independiente del desarrollo de la corrección.

1. **Elegir el siguiente corte de la cola** y confirmar `master`, el contrato y el responsable en GitHub. Revisar primero las candidatas cerradas y trabajar después el delta pendiente de cada bloque.
2. Recuperar su **último HEAD y contrato**, no reconstruir el desarrollo ni crear otra rama de implementación sin necesidad.
3. Revisar únicamente **delta contra master actual**, propietarios de archivos y PR simultáneas. No hacer otra auditoría global.
4. Crear un **worktree temporal de composición**, sin tocar master ni otras ramas.
5. Ejecutar comparaciones dirigidas y la regresión pertinente. Mantener logs por SHA y plataforma. Si una suite crítica está skipped, cubrirla de otra forma equivalente o mantener HOLD.
6. Ejecutar **prueba de usuario de extremo a extremo** en escritorio y móvil para las acciones afectadas, incluyendo Volver, Atrás, Escape, foco, scroll y restauración.
7. Comparar proyecto antes/después: geometría, selección, materiales, cronograma, presupuesto, persistencia y descargas. Utilizar fixtures sintéticos y datos poblados.
8. Solicitar QA Codex independiente sobre **el mismo SHA**. Registrar limitaciones NOT_RUN y defectos heredados con evidencia de master.
9. Mostrar a Juanma una ficha de máximo una página: objetivo, mejoras reales, SHA, tests, vídeo/Preview, riesgos abiertos, GO/HOLD y efectos sobre el resto.
10. **Codex fusiona el SHA autorizado expresamente por Juanma** y verifica el árbol resultante, la CI posfusión y las rutas críticas. Production es un gate independiente.
11. Actualizar **una sola fila** aquí: estado, SHA final, PR, fecha, PASS/FAIL/SKIP, responsable, evidencia y siguiente.
12. Pasar al siguiente candidato sin reabrir el anterior salvo regresión comprobada.

### Orden de integración y cierre del MVP

1. **Consolidación de los cortes preparados.** C‑01 a C‑05, incluido C‑02b, y OpenTakeoff #332 → #333 → #334 están en `master`.
2. **Cerrar A0 primero.** Codex lleva [#335](https://github.com/Juanmaes83/floorplan-3d/pull/335), comprueba la CI del SHA auditado y prepara la fusión para autorización de Juanma. Si CI revela un defecto, Claude corrige el caso acreditado y Codex comprueba el delta. Un frente independiente puede avanzar con alcance y archivos propios.
3. **Cerrar los bloques avanzados por dependencia y valor para el piloto.** La tabla siguiente define el trabajo de Claude y la comprobación de Codex. Antes de consolidar la candidata de aceptación, Juanma fija qué capacidades avanzadas entran en el piloto. Los demás cortes siguen en la cola del producto.
4. **Dejar las tandas largas de Blender para el final del desarrollo.** Antes, validar la muestra desde un ZIP real, los rótulos de **Pieza a pieza**, la cámara de **Maqueta abierta** y la continuidad terreno, camino y puerta de **Desde el paisaje**. Luego renderizar uno a uno los tres efectos finales, cada uno de más de 20 segundos con su informe y revisión.
5. **Hacer del examen de cinco proyectos la última acción de aceptación.** Ejecutarlo sobre una única candidata consolidada, con una planta regular, una irregular, una reforma parcial, un proyecto de varias plantas y uno con datos incompletos. El recorrido **Diseñar → Analizar → Presupuestar → Entregar** debe conservar datos y revisión, y el cliente debe poder abrir o reproducir los entregables anunciados (§10). El despliegue en Production necesita su propia decisión.

### Trabajo que puede avanzar mientras se cierra A0

- **NAV‑3D es el siguiente candidato avanzado para preparar.** El SHA histórico a1a50b77 pasó 12/12 unitarias de Waypoint en el contraste de Codex. La composición completa sobre 935189ce presenta conflictos en `index.html`, `css/delivery-client.css` y `js/delivery-client.js`. El solape de archivos con A0 es `index.html`. Preparar el núcleo de destinos, marcadores y rutas sobre el motor existente, conservar la visita aprobada de C‑05 y reconciliar el archivo común sobre la base efectiva antes del G7. Aceptación dirigida en móvil físico.
- **Rodaje y Blueprint/Despiece conservan su entrega en cola.** El próximo resultado de rodaje es la muestra profesional desde un ZIP real con revisión, MP4 e informe. Para Blueprint/Despiece premium, cerrar en una misma previa móvil el encuadre, los paneles y el retorno y comprobar PNG, MP4 y A3. Ambas validaciones pueden avanzar en ramas propias mientras se resuelve A0.
- **F0 y C‑06 conservan su dependencia estructural.** Preparar la recuperación de sus ramas y casos de prueba mientras se cierra A0. La integración usa la base resultante. La convivencia de F0.2c cuenta desde la activación autorizada.
- **Preparación del piloto en paralelo.** Reutilizar la evidencia del flujo integrado. Cualquier candidato avanzado que supere su gate se puede incorporar antes de consolidar la versión del piloto, con autorización sobre su SHA. Los renders largos van al final del desarrollo y el examen de los cinco proyectos es la última acción de aceptación.

### Cola de entrega y comprobación

| Orden y bloque | Qué falta y por qué | Entrega de Claude Code | Gate de Codex antes de fusionar |
|---|---|---|---|
| **1. A0 · ahora** | [#335](https://github.com/Juanmaes83/floorplan-3d/pull/335) sigue en borrador. P13 y la CI pasaron. El G7 queda en HOLD por ResizeObserver en WebKit Windows. | Aislar el aviso en los casos F0.2b afectados y documentar el contraste de coexistencia táctil de UX‑08. | Codex comprueba WebKit Windows, CI, SHA y árbol. Verifica master tras la fusión autorizada. |
| **2. F0 y C‑06 · después de A0** | F0 tiene su pila de PR. Muros y geometría tienen piezas aprobadas que dependen de la base estructural. | Reconciliar cada corte con `master`. F0 acredita autoridad de escritura, copia/restauración y migración recuperable con un fallo a mitad de operación. C‑06 recupera los controles, cotas y curvas aprobados y cubre Deshacer, guardado y reapertura. | Revisar F0 y C‑06 como candidatos separados, con las pruebas aplicables de persistencia y geometría en 2D/3D. Los siete días para F0.2c cuentan desde la activación autorizada de A0. |
| **3. NAV‑3D y UX móvil · fase 2** | C‑05 está en `master`. Waypoint, destinos y marcadores siguen en su rama. | Recuperar el delta sobre C‑05 y cerrar destinos límite, rutas desde la posición actual y retorno con una sola cámara y un solo minimapa. | Probar el recorrido y la recuperación de cámara en una Preview exacta. Incorporar la aceptación en móvil físico. |
| **4. Entrega premium y películas · fase 2** | Blueprint/Despiece premium, rodaje y los tres efectos tienen trabajo avanzado. El ensayo de calidad visual cubre tres fotogramas de laboratorio. | Cerrar paneles, encuadre móvil y salidas técnicas. Validar [calidad visual](#calidad-visual-de-las-salidas) primero en Escena para Blender y las muestras de los tres efectos, y luego por exportador de navegador. | Abrir los entregables de la revisión correcta y verificar PNG, MP4 y A3 cuando correspondan. Validar las muestras antes de autorizar los renders largos. |
| **5. Gesture Labs V2 · fase 2, privacidad primero** | V1 tiene un NO‑GO por cámara activa al salir. V2 tiene encargo aprobado y código pendiente. | Entregar primero activación voluntaria, apagado y limpieza al salir, volver, ocultar la pestaña o interrumpir una solicitud. Después completar escenas, gestos y controles alternativos según el encargo. | Acreditar el ciclo de cámara con webcam de escritorio y cámara frontal del móvil. El primer gate es la privacidad. El cierre de V2 incluye el recorrido completo. |
| **Importación, GLB privados e IA · candidatos separados de fase 2** | Tienen piezas parciales y gates distintos en §5. | Preparar un SHA por capacidad. Medir fidelidad geométrica frente al plano fuente, demostrar aislamiento y recuperación de GLB, y acreditar identidad, permisos y coste consentido para IA. | Auditar cada contrato sobre datos representativos. Pedir a Juanma las autorizaciones de activación que correspondan. |

La carta de materiales y los demás desarrollos de §6 conservan su lugar en el backlog. El orden de los trabajos de fase 2 se puede ajustar según alcance del piloto, dependencias y trabajo listo para revisión. Los renders largos cierran el desarrollo. El examen de los cinco proyectos cierra la aceptación.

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

**Comprobación previa sobre el master integrado.** Codex verificó en Chromium Windows 17/17 casos de Visita C‑05, entrega B1 e identidad y reapertura. Esta evidencia adelanta la preparación del piloto. El examen final sigue sobre una sola candidata consolidada. [Resultados](qa/mvp-piloto/README.md).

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

| Decisión | Estado al 02/12 | Umbral para solicitarla |
|---|---|---|
| Integración de #324, #327 y #328 | Autorizaciones ejecutadas por SHA | C-01, C-02 y C-02b en master |
| Integración de C-03 §5.3 y C-04 MDT05 | Autorizaciones ejecutadas por SHA | #329 y #330 en master; Production preservada |
| Integración de C‑05 · Visita 3D | Ejecutada sobre el SHA autorizado | #331 integrada, G7 de Windows y móvil físico aprobados. |
| Integración de PDF externo | Ejecutada sobre el SHA autorizado | #332 integrada. El PDF se vincula a la partida y a D4. |
| Integración de revisión e inspección PDF | Ejecutada por SHA | #333 en master `f8f799d4`. |
| Integración de acabados y rollos | Ejecutada por SHA | #334 en master `935189ce`, árbol idéntico al auditado. Production preservada. |
| Autorizar A0/F0 y muros | Pendiente por corte | CI verde en 08cac7af. G7 en HOLD por ResizeObserver en WebKit Windows. F0 y muros conservan sus propios gates. |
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
| 30/11/2026 | 1.0 | Primera consolidación del estado comprobado y del plan Fase 1 → 2 → 3. Se conserva en rama documental para aceptación. | **Documento preparado, sin cambios de código ni fusiones de producto.** |
| 02/12/2026 | 1.0.16 | Codex comprueba NAV‑3D 12/12 unitarias y registra los conflictos de composición con C‑05 y los frentes que pueden avanzar mientras se cierra A0. | **Preparar NAV‑3D y validar muestras y entregables en paralelo.** |
| 02/12/2026 | 1.0.15 | Codex acredita un control previo de 17/17 casos de visita, entrega e identidad sobre el master integrado. | **Preparación del piloto en paralelo a A0. Examen final pendiente.** |
| 02/12/2026 | 1.0.14 | Codex verifica 08cac7af. P13 corregido y CI en verde. ResizeObserver vuelve en el G7 de WebKit Windows. | **A0 sigue en HOLD.** |
| 02/12/2026 | 1.0.13 | Codex registra la validación de campo de OpenTakeoff y el resultado de la CI de A0. | **OpenTakeoff integrado con validación ampliada. A0 en HOLD por P13.** |
| 02/12/2026 | 1.0.12 | Codex registra G7 de A0 sobre cfa8ff24, abre #335 y consolida la validación de campo de OpenTakeoff y los aportes de SimuLab Arqui y BIMCraft. | **A0 en CI. Integración y activación pendientes de sus autorizaciones.** |
| 02/12/2026 | 1.0.11 | Codex registra el pendiente transversal de calidad visual de Blender, los tres efectos y los vídeos del navegador, con evidencia de laboratorio `fe19ca4e` y pruebas de aceptación. | **A‑06 y A‑07 pendientes de integración y validación. A0 mantiene su prioridad.** |
| 02/12/2026 | 1.0.10 | Codex registra el reparto permanente entre Claude Code, Codex y Juanma y la cola con entregables y gates por bloque. Base verificada `935189ce`. | **A0 primero. OpenTakeoff integrado. Los demás cortes conservan su estado y su siguiente gate.** |
| 02/12/2026 | 1.0.9 | Codex registra #333 y #334 fusionadas por SHA, árbol de master verificado, CI de #334 y build de Production omitido. Actualiza el G7 de A0 en Windows. | **Cola de OpenTakeoff integrada. A0 en HOLD y queda como siguiente prioridad.** |
| 02/12/2026 | 1.0.8 | Codex registra #331 y #332 fusionadas, aprobación física de C‑05, Production verificada, #333 en CI y acabados en prevalidación. Se incorpora el contraste WebKit de A0 y se actualiza la secuencia del MVP. | **Inspección PDF → acabados y rollos. A0 en HOLD. Examen de cinco proyectos al final.** |
| 01/12/2026 | 1.0.7 | Codex registra #329 y #330 fusionadas, verificación de árboles, CI y Production preservada. | **C-03 y C-04 integrados. C-05 es el siguiente corte, condicionado a la composición con NAV-3D.** |
| 01/12/2026 | 1.0.6 | Codex registra #328 integrado, grabador posfusión 4/4, Production preservada y estado comunicado de C-03. | **C-02b INTEGRADO. C-03 pendiente de clasificar dos fallos y publicar candidata.** |
| 01/12/2026 | 1.0.5 | Codex registra la fusión de C-02 (#327), las 8 pruebas posfusión, la pausa de builds de Production y el parche dirigido de C-02b. | **C-02 INTEGRADO en master. C-02b en curso.** |
| 30/11/2026 | 1.0.4 | C-02b «Cero fallos heredados en master» añadido a la cola tras C-02 (decisión del propietario). | **Cola: C-02 → C-02b → C-03.** |
| 30/11/2026 | 1.0.3 | C-01: G7 PASS de Codex, G8 del propietario (Safari real), fusión de #324 sobre `7f586f01` → master `e63ad7f9` y verificación de rutas críticas 32/32. A-08: Gesture Labs V1 en NO-GO y V2 registrado. C-02: composición iniciada (Claude Code 1). | **C-01 INTEGRADO. C-02 en cierre.** |
| 30/11/2026 | 1.0.2 | C-01 #324: corrección del bloqueo MP4 de P10 (WebCodecs + `FloorPlanConstructionMp4`), evidencia y batería para WebKit (Claude Code 1). | **C-01 en HOLD hasta el G7 dirigido de Codex en WebKit Windows.** |
| 30/11/2026 | 1.0.1 | C-01 #324: composición con `a0a6e2a9`, evidencia del vídeo avc3 y estado G0–G8 (Claude Code 1). Rama `claude/integracion-cabecera-entregar`; código = `7cea42dd`. | **C-01 en cierre: pendiente full-regression, G7 Codex y G8 propietario.** |

---

**ORDEN PERMANENTE PARA TODO AGENTE QUE ABRA RUBIK SOTA:** consulta este documento; verifica únicamente el HEAD del bloque que vas a tocar; protege master/Production; recupera primero código existente; no dupliques trabajo; cierra el gate con evidencia del mismo SHA; presenta la aceptación humana; actualiza esta única autoridad y pasa al siguiente candidato. **El objetivo no es producir más ramas. Es terminar el producto de forma segura.**
