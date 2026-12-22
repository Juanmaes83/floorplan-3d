# PIEDRAS DE PASCAL EDITOR · Documento único (SCULPT + REA)

**Versión:** 2.0, 22/12/2026. **Sustituye** al anexo `sculpt-pascal-297a880-2026-12-22.md` (publicado en `18fdafff`), que se retira para que no existan dos documentos de piedras de Pascal.  
**Ámbito:** todas las piedras extraídas del donante Pascal Editor, desde la auditoría de octubre hasta hoy.  
**Base RUBIK:** `master@74169a16278d45287014cb787bcfa1644cfb5ed1`.  
**Donante:** `pascalorg/editor@297a880032d408fc8ab6d7320fbe873b73a241b9` (21/12/2026), idéntico al fork de Juanma, más los 9 plugins que fija `apps/editor/package.json`.  
**Autoridad:** subordinado a la [metodología SCULPT y cartera de piedras](sculpt-metodologia-y-cartera-2026-11-10.md) (§8.9) y al [plan maestro v1.12](PLAN-MAESTRO-RUBIK-SOTA-v1.12.md). Los `PSC-xx` son alias de investigación; no crean IDs maestros, olas ni prioridades.  
**Fuera de alcance:** no autoriza copiar código, abrir laboratorios, fusionar, gastar ni **pasar trabajo a Codex**. Cada corte requiere una orden expresa del propietario.

## Resumen

**Parte 1 · Las 11 piedras de octubre (P1–P11), comprobadas en master `74169a16`:**

| Resultado | Cuántas | Cuáles |
|---|---:|---|
| **Aplicadas por completo** | **5** | P1, P2, P3, P5, P6 |
| **Aplicadas en parte** | **2** | P4 (sin supermuestreo ni recorte de área), P7 (sin JSON Patch general ni guardas de borrado) |
| **No aplicadas** | **4** | P8 y P9 aplazadas en octubre; P10 y P11 descartadas en octubre |
| **Total** | **11** | **7 aplicadas (5 + 2) · 4 no aplicadas** |

Matiz importante: de las 4 no aplicadas, RUBIK cubre parte de la capacidad **por otras vías**, no con la piedra de Pascal:

| Piedra | Capacidad equivalente en RUBIK | Origen |
|---|---|---|
| P8 | Armarios paramétricos | R03 |
| P9 | Edificio con plantas y escaleras | FloorPlanBuildingV1, implementación propia |
| P10 | Sección (FT3D-3) y Despiece 3D | Otras vías |

**Parte 2 · Piedras nuevas:** **86 piedras** (PSC-01 a PSC-86), en dos pasadas:
- **Primera pasada (PSC-01 a PSC-56):** cubre el perímetro completo del donante.
- **Segunda pasada (PSC-57 a PSC-86):** baja al detalle de edición de planta, objetos, exterior, agente, plataforma y rendimiento.

| Resultado | Cifras |
|---|---|
| Disposición | 23 ADAPT · 10 REIMPLEMENT · 15 KEEP EXISTING · 9 REFERENCE ONLY · 22 DEFER · 6 REJECT · 1 UNRESOLVED. Ninguna es REUSE literal. |
| Estado en RUBIK | 17 ALREADY SOLVED (equivalencia citada) · 42 UNVERIFIED (equivalente parcial en código, sin comparación controlada) · 27 MISSING (no hallado en el alcance auditado) |

**Valor profesional alto** (V=HIGH, no es orden de implementación):

| Piedra | Capacidad |
|---|---|
| PSC-03 | Detección de espacios |
| PSC-05 | Informe honesto de verificación |
| PSC-08 | Muros con capas |
| PSC-27 | Sanitarios paramétricos (HOLD legal) |
| PSC-36 | Cuadros de carpintería en planos |
| PSC-37 | IFC con identidad estable |
| PSC-41 | Guardas de escritura del agente |
| PSC-43 | Señalar y preguntar |
| PSC-50 | Lecciones de seguridad |
| PSC-57 | Mover estancias con sus muros (UX-14) |
| PSC-58 | Dividir estancias y separadores de planta abierta |
| PSC-59 | Cotas que mueven la geometría |
| PSC-63 | Objetos en pared, techo o encimera |
| PSC-78 | Lista de materiales, base del libro FF&E (ENT-05) |

**Verificación:**
- **SOURCE:** 366 rutas del donante verificadas en sus commits fijos, fuentes y pruebas citadas, con [`scripts/sculpt/verify-donor-manifest.py`](../../scripts/sculpt/verify-donor-manifest.py).
- **RUBIK:** de las 181 rutas citadas, todas existen en master salvo `js/ifc-export.js`, que solo está en `codex/mod-06-08`, como se declara.
- **ISOLATE:** prueba base del donante con 26 772 pruebas y 0 fallos atribuidos ([`baseline.md`](evidence/sculpt-pascal-2026-12-22/baseline.md)).

## Parte 1 · Las 11 piedras de octubre

Fuente: [auditoría de octubre](../proposals/PASCAL-RUBIK-INTEGRATION-ROADMAP.md) §7, sobre Pascal `67f8041`. Estado comprobado leyendo el código de master `74169a16` y los documentos de integración citados.

| Piedra de octubre | Estado en master | Evidencia | Piedra nueva relacionada |
|---|---|---|---|
| **P1** Contrato de informe honesto de distribución | **APLICADA** | Fase A, PR #27: js/layout-review.js devuelve checked/partial/insufficient_evidence, skipped y unsupported; el MCP añade hash SHA-256. | PSC-07, PSC-05 |
| **P2** Zona libre de puerta | **APLICADA** | PR #27: barrido de hoja con swing real (js/layout-review.js, swingDoors); mejora el rectángulo simétrico de Pascal. | PSC-07 |
| **P3** Búsqueda de posición válida | **APLICADA** | js/furniture-placement.js (FloorPlanPlacement.find/findAnyRoom) usado en index.html al colocar muebles; propose_layout del MCP (Etapa 2) busca candidatas que pasan layout-review. Solo sugiere. | PSC-07, PSC-41 |
| **P4** Opciones de captura | **APLICADA PARCIAL** | Fase B, PR #29: tamaño y proporciones (16:9, 9:16, 4:3, 1:1) y restauración de cámara. Excluidos a propósito: recorte de área y supermuestreo (docs/technical/capture-3d-phase-b.md). | PSC-35 |
| **P5** Variante = copia validada | **APLICADA** | Fase C, PR #30: original y hasta dos variantes, comparación y borrado (docs/technical/variants-phase-c.md, js/project-variants.js). | — |
| **P6** Servidor MCP local de solo lectura | **APLICADA** | PR #31 y evolución: tools/rubik-mcp con 10 herramientas (diagnose, measure, route, clearance, propose y simulate), stdio, solo lectura y hash por consulta. | PSC-41, PSC-48, PSC-70 |
| **P7** Propuestas como diff revisable | **APLICADA PARCIAL** | AG-2/AG-3 en js/assistant-proposals-core.js: copia, diff legible, confirmación y aplicación revalidando en un solo paso; ProposalV1 (K13, #287). Faltan: JSON Patch general, guardas de borrado y aplicación desde el MCP (propose_layout devuelve applied:false a propósito). | PSC-41 |
| **P8** Recetas paramétricas declarativas | **NO APLICADA** | Clasificada en octubre como demasiado grande. Los armarios paramétricos llegaron por otro donante (R03, js/r03-cabinet-*), no por esta piedra. | PSC-16 |
| **P9** Niveles, cubierta y escalera | **NO APLICADA (desde Pascal)** | RUBIK tiene edificio con plantas y escaleras por implementación propia (FloorPlanBuildingV1, opción D de #50, contrato aún «pendiente de aceptación») y envolvente de cubierta sin persistir (js/roof-core.js). Nada procede de Pascal. | PSC-04, PSC-11, PSC-12 |
| **P10** X-ray, corte interactivo, exploded del tejado, sistemas ocultos | **NO APLICADA (descartada en octubre: solo demo)** | La sección (FT3D-3) y el Despiece 3D (bpdp/) existen por otras vías; el X-ray no existe. | PSC-31, PSC-21 |
| **P11** Runtime ARKit/RoomPlan y photo_to_scene | **NO APLICADA (descartada en octubre)** | Depende de hardware y proveedores externos (D-08); F2 sigue experimental. | PSC-45, PSC-53 |

## Parte 2 · Piedras nuevas

### Método aplicado

1. **SCULPT canónico:** SOURCE → ISOLATE → CLASSIFY. Este documento llega hasta CLASSIFY. SCULPT, NORMALIZE, TEST, PREVIEW, HUMAN REVIEW y MERGE requieren un corte autorizado por piedra.
2. **Formato de la reconciliación de donantes** ([ft3d-donor-global-reconciliation](ft3d-donor-global-reconciliation-2026-11-01.md) §1):
   - **Estado:** `ALREADY SOLVED` solo con equivalencia citada. `UNVERIFIED` cuando hay un equivalente parcial sin comparación controlada; no se adjudica `ACTIVE BUT UNDERUSED` por intuición. `MISSING` significa «no hallado en el alcance auditado», no «ausencia probada».
   - **Técnica, disposición y factores V/I/D/T/L**, tal como los define esa reconciliación.
3. **REA** (`morluto/rea`, MIT): su guía indica que, con el código fuente completo, se usan las herramientas del repositorio. Por eso **REA no se aplica a Pascal**. Se reserva para objetivos sin fuente, como Modelizer (§HOLD), siempre para entender y nunca para copiar.
4. **CLASSIFY por piedra:** KEEP, GENERALISE, OPTIONALISE, REPLACE o REMOVE.

### Fuentes (SOURCE)

| Donante | Commit | Licencia y activos |
|---|---|---|
| `pascalorg/editor` (= fork de Juanma) | `297a880032d408fc8ab6d7320fbe873b73a241b9` | Código MIT © 2026 Pascal Group Inc. `ASSETS.md`: catálogo 3D, texturas, iconos, audio grabado, demo y preview de material **sin licencia registrada**; fixtures IFC **sin licencia o en conflicto**; 3 HDRI CC0; fuentes OFL-1.1; media CC BY 4.0 |
| `AxiomeCG/environment` | `1aa0bc3cbed273dbf751e9af79e446f6de105c90` | MIT © 2026 Pascal; pide recursos a Supabase de Pascal, gstatic y jsdelivr |
| `pascalorg/plugin-streetscape` | `bb563f3739a0dbaf7a3d0cc40f7ef9486951b0a1` | MIT © 2026 Pascal; sin binarios |
| `pascalorg/plugin-trees` | `56d978cd9b409b716207b3f3d269455d3cd6f067` | MIT © 2026 Pascal; sin binarios |
| `sudhir9297/pascal-cluster` (landscape) | `d60ee247334dad037e02a432a50bed9264193402` | MIT © 2026 Pascal; 40 binarios por revisar |
| `sudhir9297/pascal-cluster` (bath-space) | `357338ddb7e042498fca7b6e6ee2054edbeb70b7` | **Sin archivo LICENSE en el commit** → HOLD |
| `sudhir9297/pool-pascal-plugin` | `1da7fb0d29691f3e2e488e24b436261266c692ce` | MIT © 2026 Pascal |
| `pascalorg/plugin-bones` | `5679260261ee1c733656ff6dfb99e30bb24b58a7` | MIT © 2026 Julien Brissonneau |
| `sudhir9297/webxr-pascal-plugin` | `9cd90457fc823d5d633d38e9575856c854aeb4d4` | MIT © 2026 WebXR contributors |
| `mintdotgg/mint-pascal-plugin` | `902c546dbaece6b31455c0dc394afe6b9cd136fe` | MIT © 2026 Mint; cuenta y servicio de pago |

Nada del donante se ha copiado a RUBIK. Los snapshots son de lectura y viven fuera del repositorio.

### Registro completo

Fuente de verdad: [`piedras.json`](evidence/sculpt-pascal-2026-12-22/piedras.json). Contiene, por piedra, las rutas de origen, la evidencia, la prueba base y la tanda; también el registro P1–P11. La identidad Git de cada ruta está en [`source-manifest.json`](evidence/sculpt-pascal-2026-12-22/source-manifest.json).

Factores: **V** valor profesional · **I** impacto visual · **D** preparación del dato · **T** riesgo técnico · **L** riesgo legal.

### A. Modelo, coherencia y verificación

| Piedra | Capacidad del donante | RUBIK hoy (estado · rutas) | Técnica · CLASSIFY · Disposición | V/I/D/T/L | ID maestro · alias | Siguiente gate |
|---|---|---|---|---|---|---|
| **PSC-01** Grafo de escena tipado, registro de nodos y autoría de plugins (`pascal`) | Nodos zod versionados, registro con contribuciones por plugin, definiciones de edición/render separadas. | **ALREADY SOLVED** (equivalencia citada) · docs/contracts/FloorPlanProjectV1.md, js/project-core.js, js/project-schema.js, js/building-core.js, js/capability-registry.js. RUBIK tiene contrato canónico propio en mm enteros; un segundo grafo sería un segundo escritor. | DONOR-SPECIFIC · **REPLACE** · **REFERENCE ONLY** | LOW/LOW/READY/HIGH/LOW | PENDIENTE DE DECISIÓN (GOV-03 registro de capacidades es referencia parcial) · — · oct. — | Ninguno: solo lectura de patrón de extensiones (`extensions` declaradas por plugin). Riesgo: Migrar el modelo rompería FloorPlanProjectV1, la persistencia F0 y todos los consumidores. |
| **PSC-02** Historial, comandos y SceneCommit (un deshacer por lote) (`pascal`) | Cada lote de cambios es un commit atómico con un único paso de deshacer y eventos para sincronización. | **ALREADY SOLVED** (equivalencia citada) · index.html (deshacer/rehacer del editor), js/assistant-proposals-core.js (AG-3 aplicar revalidando). Deshacer existe; falta acreditar «un solo paso de deshacer por propuesta aplicada» en AG-3. | PRINCIPLE ONLY · **GENERALISE** · **REFERENCE ONLY** | MEDIUM/LOW/READY/MEDIUM/LOW | AG-3 (aplicar con confirmación y deshacer) · — · oct. P7 (parcial) | TEST: caso sintético en AG-3 (propuesta de N cambios = 1 deshacer). Riesgo: Ninguno legal; riesgo de duplicar historial si se copia el store. |
| **PSC-03** Detección de espacios y reconciliación estructural (muros → estancias, forjados y techos) (`pascal`) | Deriva estancias, placas de forjado y techos de la red de muros; conserva identidad al partir estancias. | **MISSING** (no hallado en el alcance auditado) · js/project-core.js (estancias como polígonos declarados), js/r02a-ceiling-core.js (techos R02-A). RUBIK declara estancias; no las deriva de muros. Útil para planos importados (F2/G-01) y para dividir estancias. Laboratorio PSC-03: deduce estancias de los muros como propuesta revisable; partir no repartía los muebles ligados (roomId). | PRINCIPLE ONLY · **GENERALISE** · **REIMPLEMENT** | HIGH/MEDIUM/PARTIAL/HIGH/LOW | PENDIENTE DE DECISIÓN (UX-14 no equivale) · G6 · oct. — | Decisiones D-PSC03-1..5 (herencia al partir, suelo al crear, superviviente al unir, umbrales, cuándo conectar). Conectar exige la orden del propietario. Riesgo: Riesgo de segundo escritor de estancias; debe proponer, nunca sobrescribir polígonos declarados. |
| **PSC-04** Modelo vertical multiplanta (cotas de planta, cubiertas que siguen a su planta, entreplantas) (`pascal`) | Cotas de forjado, alturas de planta, cubiertas ligadas a la planta que cubren, mover plantas sin romper apoyos. | **UNVERIFIED** (parcial en fuente, L2) · js/building-core.js (FloorPlanBuildingV1: levels, elevationMm, stairs), js/building-ui.js. RUBIK ya tiene edificio con plantas y escaleras; faltan reglas de coherencia al mover plantas. | PRINCIPLE ONLY · **GENERALISE** · **DEFER** | MEDIUM/MEDIUM/PARTIAL/HIGH/LOW | PENDIENTE DE DECISIÓN (D-16 multiplanta) · G12 · oct. P9 | DEFER hasta decisión D-16; extraer solo casos de prueba de coherencia vertical. Riesgo: Alcance grande; cambia contrato de edificio. |
| **PSC-05** Verificación honesta de escena y grupos de incidencias (`pascal`) | Informe de problemas agrupados, con política de qué se comprueba y qué queda sin comprobar. | **UNVERIFIED** (parcial en fuente, L2) · js/plan-validation-core.js (SCULPT 1.1), js/tracing-core.js (W1–W4), js/layout-review.js, tools/rubik-mcp/src/diagnostics.cjs. RUBIK tiene validaciones dispersas; falta un informe único con «no comprobado» explícito para PRE-01. Laboratorio PSC-05: reúne validador, W1–W4, plan-validation, layout-review, materiales y MCP en un informe; añade el acceso a cada estancia. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | HIGH/LOW/READY/MEDIUM/LOW | PRE-01 (preflight de integridad); AG-1 · G11 · oct. P1 | Decisiones D-PSC05-1..5 (qué impide el uso, proyecto inválido, umbrales, diagnóstico MCP, cuándo conectar). Corregir el dato de PSC-78 (aparador en el barrido de la puerta). Conectar exige la orden del propietario. Riesgo: No presentar como cumplimiento normativo. |
| **PSC-06** Circulación y accesibilidad (grafo de recorridos, estancias inalcanzables) (`pascal`) | Grafo estancia-puerta y detección de estancias a las que no se llega desde la entrada. | **UNVERIFIED** (parcial en fuente, L2) · tools/rubik-mcp/src/route.cjs (check_route_2d), tools/rubik-mcp/src/clearance.cjs, js/nav3d-core.js. RUBIK comprueba una ruta entre dos puntos; no tiene el chequeo global de estancias inalcanzables. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | MEDIUM/LOW/READY/LOW/LOW | PENDIENTE DE DECISIÓN (UX-23 accesos por estancia es parcial) · G11 · oct. P2 (parcial) | TEST: fixture sintético con estancia sin puerta en tools/rubik-mcp; herramienta de solo lectura. Riesgo: Orientativo, no accesibilidad normativa (CTE DB-SUA). |
| **PSC-07** Colisiones, holguras y barrido de puertas (`pascal`) | Solapes, holgura mínima, zona libre de puerta y búsqueda de posición válida. | **ALREADY SOLVED** (equivalencia citada) · js/layout-review.js, js/furniture-overlaps-ui.js, tools/rubik-mcp/src/clearance.cjs, tools/rubik-mcp/src/proposal.cjs. Integrado por #27 y ampliado en el MCP (propose_layout). RUBIK usa giro real de hoja (swing). | ALREADY SOLVED · **KEEP** · **KEEP EXISTING** | MEDIUM/LOW/READY/LOW/LOW | AG-1; integrado en Fase A (#27) · G11 · oct. P1, P2, P3 | Ninguno. |

### B. Geometría constructiva

| Piedra | Capacidad del donante | RUBIK hoy (estado · rutas) | Técnica · CLASSIFY · Disposición | V/I/D/T/L | ID maestro · alias | Siguiente gate |
|---|---|---|---|---|---|---|
| **PSC-08** Muros: tipos por capas, juntas, tirar/empujar, ramificar desde cota medida, caras (`pascal`) | Tipos de muro con capas y espesor, uniones limpias, edición por empuje y por cara. | **UNVERIFIED** (parcial en fuente, L2) · js/wall-geometry-core.js (OP-07 curvos e inclinados), js/wall-move-core.js, js/masonry-core.js, js/wall-assist.js. Curvos e inclinados ya están (OP-07). Faltan tipos de muro con capas, que conectarían con partidas BC3. Laboratorio PSC-08: hallazgo, la pintura del presupuesto cuenta la cara exterior de las fachadas (86,94 de 260,46 m² en la vivienda de prueba) y «Tabiquería nueva» incluye las fachadas. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | HIGH/MEDIUM/PARTIAL/MEDIUM/LOW | OBR-04 parcial; PENDIENTE DE DECISIÓN · G7 · oct. — | Decisiones D-PSC08-1..5 (dónde vive el tipo, catálogo con fuente citada, cómo llega al presupuesto/BC3, grosor que no cuadra, cuándo conectar). Conectar exige la orden del propietario. Riesgo: Cambio de contrato si se persiste la capa. |
| **PSC-09** Huecos paramétricos y revisión de carpintería (incl. correderas automáticas, ventana en esquina) (`pascal`) | Revisión de puertas y ventanas, galces, alféizares, fusión de ventanas y puertas correderas. | **UNVERIFIED** (parcial en fuente, L2) · js/opening-edit.js, js/opening-ui.js. RUBIK edita huecos con giro; falta revisión de carpintería (incoherencias) y tipos correderos. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | MEDIUM/MEDIUM/READY/MEDIUM/LOW | PENDIENTE DE DECISIÓN · — · oct. — | NORMALIZE: lista de comprobaciones de hueco para PRE-01 + cuadro de carpintería (PSC-37). |
| **PSC-10** Suelos, placas, huecos de forjado y techos (`pascal`) | Placas de suelo por grupo de estancias, recrecidos, huecos de escalera y techos por estancia. | **UNVERIFIED** (parcial en fuente, L2) · js/r02a-ceiling-core.js, js/surface-core.js. Techos R02-A ya en RUBIK; recrecidos y huecos de forjado no. | PRINCIPLE ONLY · **OPTIONALISE** · **DEFER** | MEDIUM/LOW/PARTIAL/HIGH/LOW | PENDIENTE DE DECISIÓN (G4 sin ID) · G4 · oct. — | DEFER (G4). |
| **PSC-11** Cubiertas detalladas (faldones, aleros, buhardillas, lucernarios, chimeneas, canalones, bajantes, ventilación, cubiertas acristaladas) (`pascal`) | Cubiertas editables con elementos de cubierta. | **UNVERIFIED** (parcial en fuente, L2) · js/roof-core.js (8B-A envolvente sin persistir), js/exterior-volumes.js. RUBIK deriva envolvente para exterior/paisaje; no edita cubiertas. | PRINCIPLE ONLY · **OPTIONALISE** · **DEFER** | MEDIUM/HIGH/BLOCKED/HIGH/LOW | PENDIENTE DE DECISIÓN · G7 · oct. P9 | DEFER con PSC-04. Riesgo: Alcance grande. |
| **PSC-12** Escaleras, ascensores y entreplantas (`pascal`) | Tramos y mesetas, huella en planta, soporte de ascensor. | **UNVERIFIED** (parcial en fuente, L2) · js/building-core.js (stairs, stairId), js/plan-validation-core.js (referencias de escalera). Escaleras existen en el edificio; sin ascensor ni entreplanta. | PRINCIPLE ONLY · **OPTIONALISE** · **DEFER** | LOW/MEDIUM/PARTIAL/HIGH/LOW | PENDIENTE DE DECISIÓN (D-16) · G12 · oct. P9 | DEFER con PSC-04. |
| **PSC-13** Estructura (vigas, pilares, rejilla estructural, entramados, cimentación) (`pascal`) | Elementos estructurales y entramados de madera; cimentación declarada. | **UNVERIFIED** (parcial en fuente, L2) · js/construction-demo-core.js, js/construction-project-adapter.js, js/masonry-core.js (Evolución 4D). RUBIK usa pilares y vigas en la Evolución; no los edita como elementos del proyecto. | PRINCIPLE ONLY · **OPTIONALISE** · **REFERENCE ONLY** | LOW/MEDIUM/PARTIAL/HIGH/MEDIUM | OBR-04 parcial · G7 · oct. — | REFERENCE ONLY. Riesgo: Nunca presentar como cálculo estructural. |

### C. Interior y acabados

| Piedra | Capacidad del donante | RUBIK hoy (estado · rutas) | Técnica · CLASSIFY · Disposición | V/I/D/T/L | ID maestro · alias | Siguiente gate |
|---|---|---|---|---|---|---|
| **PSC-14** Acabados por estancia: alicatado, zonas húmedas, rodapiés, caras de muro (`pascal`) | Acabados por estancia y cara, zonas húmedas y rodapié. | **ALREADY SOLVED** (equivalencia citada) · js/finish-takeoff-core.js, js/surface-core.js, js/quantity-core.js (B1 reparto de pared y zonas de ducha en #366). RUBIK va por delante para presupuesto (franjas por cara, reglas económicas). Revisar solo la regla de zona húmeda. | ALREADY SOLVED · **KEEP** · **KEEP EXISTING** | MEDIUM/LOW/READY/LOW/LOW | C1–C4/BC3; B1 visita de obra · G9 · oct. — | Comparar regla room-wet con B1 (lectura). |
| **PSC-15** Pintura por región y cara, cuentagotas y aislamiento de pintura (`pascal`) | Pintar caras/regiones en 3D, copiar material con cuentagotas. | **UNVERIFIED** (parcial en fuente, L2) · js/surface-ui.js, js/surface-core.js. Acabado por estancia/pared existe; cuentagotas no. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | MEDIUM/MEDIUM/READY/LOW/LOW | UX-11 (acabado de pared desde el 3D) · G8 · oct. — | UX: cuentagotas sobre UX-11. |
| **PSC-16** Muebles a medida y recetas procedurales (armarios, estantes, encimeras, cocinas) (`pascal`) | Muebles paramétricos sin código ejecutable (recetas declarativas). | **ALREADY SOLVED** (equivalencia citada) · js/r03-cabinet-core.js, js/r03-cabinet-geometry.js, js/own-furniture-core.js. R03 cubre armarios/cocina; las recetas declarativas son referencia para ampliar familias. | PRINCIPLE ONLY · **KEEP** · **KEEP EXISTING** | MEDIUM/MEDIUM/READY/MEDIUM/LOW | CAT-03 parcial; R03 · G10 · oct. P8 | Ninguno inmediato. |
| **PSC-17** Amueblar estancia y colocar por tipo (`pascal`) | Amueblado automático por tipo de estancia. | **ALREADY SOLVED** (equivalencia citada) · js/smart-furnishing-core.js (UX-12/UX-13), js/furniture-placement.js. Equivalente funcional en RUBIK. | ALREADY SOLVED · **KEEP** · **KEEP EXISTING** | LOW/LOW/READY/LOW/LOW | UX-12 · G8 · oct. — | Ninguno. |
| **PSC-18** Convención de partes pintables en GLB (`slot_<parte>`) (`pascal`) | Material cuyo nombre empieza por slot_ = parte pintable; id derivado normalizado. | **MISSING** (no hallado en el alcance auditado) · js/material-tokens-core.js, js/catalog-product-core.js, js/asset-loader.mjs. RUBIK no tiene convención de partes pintables en modelos propios. | DIRECT · **GENERALISE** · **REIMPLEMENT** | MEDIUM/MEDIUM/READY/LOW/LOW | CAT-02 / CAT-03 · G8 · oct. — | SCULPT pequeño: derivar id de slot + prueba sintética con un GLB generado. |
| **PSC-19** Biblioteca de materiales PBR nativa (`pascal`) | Biblioteca de materiales con categorías. | **ALREADY SOLVED** (equivalencia citada) · docs/technical/surface-material-library.md (50 CC0), js/surface-catalog.js. Las texturas de Pascal no tienen licencia registrada. | DONOR-SPECIFIC · **REMOVE** · **REJECT** | LOW/MEDIUM/BLOCKED/LOW/HIGH | IMG-05/IMG-06; F3 · G8 · oct. — | REJECT activos. Riesgo: Activos sin licencia (ASSETS.md). |

### D. Instalaciones

| Piedra | Capacidad del donante | RUBIK hoy (estado · rutas) | Técnica · CLASSIFY · Disposición | V/I/D/T/L | ID maestro · alias | Siguiente gate |
|---|---|---|---|---|---|---|
| **PSC-20** Instalaciones MEP: conductos, tuberías, sifones, equipos, puertos y esquema de montantes, validación DWV (`pascal`) | Trazado de instalaciones con conectividad, montantes y validación de desagüe/ventilación. | **MISSING** (no hallado en el alcance auditado) · —. RUBIK no modela instalaciones. Para reformas de baño/cocina solo tendría sentido un esquema orientativo. | PRINCIPLE ONLY · **OPTIONALISE** · **DEFER** | MEDIUM/MEDIUM/BLOCKED/HIGH/MEDIUM | X-03 (descartado con normativa china); sin ID aprobado · G5 · oct. — | Reapertura expresa de G5; si se abre, solo esquema orientativo sin certificar. Riesgo: DWV sigue reglas de fontanería estadounidense: no extrapolar al CTE HS-5. |
| **PSC-21** Plugin Bones: rayos X constructivo (entramado, cimentación, cableado, fontanería, conductos) (`plugin-bones`) | Vista «lo que se construye» bajo los acabados, con reglas por jurisdicción. | **UNVERIFIED** (parcial en fuente, L2) · bpdp/ (Despiece 3D), js/construction-visual-state.js. El Despiece 3D cubre la narrativa visual; Bones añade capas técnicas. | PRINCIPLE ONLY · **OPTIONALISE** · **REFERENCE ONLY** | MEDIUM/HIGH/BLOCKED/HIGH/MEDIUM | PENDIENTE DE DECISIÓN · G5/G7 · oct. P10 | REFERENCE ONLY. Riesgo: Reglas de jurisdicción norteamericana. |

### E. Exterior y entorno

| Piedra | Capacidad del donante | RUBIK hoy (estado · rutas) | Técnica · CLASSIFY · Disposición | V/I/D/T/L | ID maestro · alias | Siguiente gate |
|---|---|---|---|---|---|---|
| **PSC-22** Terreno editable (campo de alturas, curvas de nivel, pincel de esculpido) (`pascal`) | Terreno con codificación, curvas y edición por pincel. | **UNVERIFIED** (parcial en fuente, L2) · js/terrain-core.js (8C-D), js/ign-mdt05-terrain-provider.js, js/terrain-site-adapter.js. RUBIK usa terreno real del IGN; no permite esculpirlo (ni debe alterar el dato real sin rotularlo). | PRINCIPLE ONLY · **OPTIONALISE** · **DEFER** | LOW/MEDIUM/READY/MEDIUM/LOW | PENDIENTE DE DECISIÓN · — · oct. — | DEFER; curvas de nivel quizá útiles para la hoja de emplazamiento. Riesgo: Mezclar terreno real y diseñado sin rótulo. |
| **PSC-23** Vegetación y jardinería (árboles, setos, césped, plantación, rocas, flores, praderas) (`pascal`; `plugin-trees`; `plugin-landscape`) | Vegetación procedural sin activos externos; caminos, pérgolas y riego. | **UNVERIFIED** (parcial en fuente, L2) · js/exterior-core.js, js/urban-context-core.js. Paisaje urbano usa entorno OSM; la jardinería de parcela es escasa. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | MEDIUM/HIGH/READY/MEDIUM/LOW | PENDIENTE DE DECISIÓN · — · oct. — | SCULPT en laboratorio: seto y césped procedurales para Paisaje (sin activos). Riesgo: Rendimiento móvil (GOV-07). |
| **PSC-24** Plugin Environment: cubierta vegetal GPU, pintura de suelo, estanques y ríos, alrededores procedurales, atmósfera (cielo, niebla, lluvia, nieve) (`plugin-environment`) | Entorno de presentación: hierba, agua, cielo y clima. | **UNVERIFIED** (parcial en fuente, L2) · js/urban-context-core.js, js/solar-core.js, kit Blender (rodaje). La atmósfera (lluvia, nieve, niebla) no existe en RUBIK; el entorno real sí. | PRINCIPLE ONLY · **OPTIONALISE** · **REFERENCE ONLY** | MEDIUM/HIGH/READY/HIGH/MEDIUM | PENDIENTE DE DECISIÓN · — · oct. — | REFERENCE ONLY; si se pide, laboratorio de atmósfera sin red. Riesgo: Peticiones a Supabase de Pascal, gstatic y jsdelivr; WebGPU/TSL. |
| **PSC-25** Plugin Streetscape: farolas, señales, mobiliario urbano procedural (`plugin-streetscape`) | Mobiliario urbano paramétrico, sin binarios. | **MISSING** (no hallado en el alcance auditado) · js/osm-urban-provider.js, js/urban-context-core.js. El entorno urbano de RUBIK tiene viales y edificios; no tiene farolas ni señales. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | MEDIUM/HIGH/READY/MEDIUM/LOW | PENDIENTE DE DECISIÓN · — · oct. — | SCULPT en laboratorio: farola y bolardo procedurales en el ZIP de Paisaje. Riesgo: Señales de tráfico norteamericanas: sustituir por catálogo español. |
| **PSC-26** Plugin Pool: piscinas con equipos (skimmer, bomba, filtro, escalera) (`plugin-pool`) | Piscinas paramétricas. | **MISSING** (no hallado en el alcance auditado) · —. Sin equivalente. | PRINCIPLE ONLY · **OPTIONALISE** · **DEFER** | MEDIUM/HIGH/READY/HIGH/LOW | PENDIENTE DE DECISIÓN · — · oct. — | DEFER (segmento vivienda unifamiliar). |
| **PSC-27** Plugin Bath-space: sanitarios paramétricos (inodoro, lavabo, ducha, mampara, bañera, grifería) (`plugin-bath-space`) | Aparatos sanitarios procedurales. | **UNVERIFIED** (parcial en fuente, L2) · js/asset-catalog.js, js/generic-catalog.js. RUBIK tiene catálogo genérico; sanitarios paramétricos ayudarían en reforma de baño. | UNVERIFIED · **OPTIONALISE** · **UNRESOLVED** | HIGH/HIGH/BLOCKED/MEDIUM/HIGH | CAT-03 parcial · G8 · oct. — | HOLD legal: pedir archivo LICENSE en ese commit o un commit con licencia. Riesgo: Sin archivo de licencia. |
| **PSC-28** Parcela: retranqueos, límites, vallas y puertas de valla, urbanización (`pascal`) | Envolvente de retranqueos y elementos de parcela. | **UNVERIFIED** (parcial en fuente, L2) · js/parcel-core.js, js/catastro-parcel-provider.js, js/parcel-association-core.js. RUBIK conoce la parcela catastral; no dibuja retranqueos. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | MEDIUM/MEDIUM/READY/LOW/LOW | PENDIENTE DE DECISIÓN · — · oct. — | Laboratorio: envolvente de retranqueo con distancias declaradas por el profesional. Riesgo: No presentar como cumplimiento urbanístico. |
| **PSC-29** Paneles solares y elementos de cubierta técnicos (`pascal`) | Paneles en cubierta. | **MISSING** (no hallado en el alcance auditado) · js/solar-core.js (soleamiento). Solo soleamiento. | PRINCIPLE ONLY · **OPTIONALISE** · **DEFER** | LOW/MEDIUM/BLOCKED/MEDIUM/LOW | UX-21 parcial · — · oct. — | DEFER con PSC-11. |

### F. Visualización

| Piedra | Capacidad del donante | RUBIK hoy (estado · rutas) | Técnica · CLASSIFY · Disposición | V/I/D/T/L | ID maestro · alias | Siguiente gate |
|---|---|---|---|---|---|---|
| **PSC-30** Motor de visor WebGPU/TSL (MRT, id-pass, oclusión, nivel de dispositivo, demanda de fotogramas, workers) (`pascal`) | Rendimiento por niveles de dispositivo y render bajo demanda. | **UNVERIFIED** (parcial en fuente, L2) · js/view3d-frame-scheduler.mjs, js/gl-quality-core.js (GOV-07), js/asset-loader.mjs. RUBIK usa WebGL2 con planificador de fotogramas; el nivel de dispositivo es una idea útil. | PRINCIPLE ONLY · **REPLACE** · **REFERENCE ONLY** | MEDIUM/LOW/READY/HIGH/LOW | GOV-07 · G12 · oct. — | REFERENCE ONLY para GOV-07 (perfiles por dispositivo). Riesgo: WebGPU no disponible en todos los móviles. |
| **PSC-31** Sección, rayos X, aislamiento y capas (`pascal`) | Corte, transparencia de lo que tapa y aislamiento de elementos. | **UNVERIFIED** (parcial en fuente, L2) · js/presentation-section-core.js (FT3D-3), bpdp/. Sección existe; rayos X no. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | MEDIUM/HIGH/READY/MEDIUM/LOW | FT3D-3 sección (integrada) · — · oct. P10 | Laboratorio: rayos X de muros que tapan la cámara en el recorrido. |
| **PSC-32** Revelado constructivo animado con eventos (caída, asentamiento, polvo, final) (`pascal`) | Animación de obra con eventos para sonido, tarjetas y cámara. | **ALREADY SOLVED** (equivalencia citada) · js/construction-visual-state.js, js/masonry-core.js, js/construction-mp4-muxer.js (Evolución, Pieza a pieza). RUBIK tiene Evolución 4D; el contrato de eventos (land/settle/finale) es referencia para sincronizar rótulos. | PRINCIPLE ONLY · **KEEP** · **KEEP EXISTING** | LOW/MEDIUM/READY/LOW/LOW | VID-01; FT3D-8 · — · oct. — | Ninguno. |
| **PSC-33** Recorrido: pasos y sonido, interruptor de luces, puertas que se abren, dron, vistas guardadas, SpaceMouse, WebXR (`pascal`; `plugin-webxr`) | Recorrido inmersivo con audio, luces y periféricos. | **UNVERIFIED** (parcial en fuente, L2) · js/nav3d-core.js, js/nav3d-waypoint.js, js/tour-recorder.js, js/project-views-ui.js, js/plan-sun-drone-core.js. RUBIK tiene recorrido, vistas y dron; no audio, luces conmutables, SpaceMouse ni realidad virtual. | PRINCIPLE ONLY · **OPTIONALISE** · **DEFER** | LOW/MEDIUM/READY/MEDIUM/LOW | ENT-01; UX-22; UX-25 · — · oct. — | DEFER. Riesgo: Audio grabado sin licencia. |
| **PSC-34** Luz diurna, fondos, temas de escena y aristas a tinta (`pascal`) | Estilos de presentación. | **ALREADY SOLVED** (equivalencia citada) · js/solar-renderer-adapter.js, js/presentation-living-drawing.js, js/render-styles.js. Equivalente en RUBIK. | ALREADY SOLVED · **KEEP** · **KEEP EXISTING** | LOW/LOW/READY/LOW/LOW | UX-21; LUZ-01 · — · oct. — | Ninguno. |
| **PSC-35** Captura de imagen configurable (`pascal`) | Presets de aspecto, área y supermuestreo. | **ALREADY SOLVED** (equivalencia citada) · js/scene-capture-core.js, docs/technical/capture-3d-phase-b.md. Integrado por #29. | ALREADY SOLVED · **KEEP** · **KEEP EXISTING** | LOW/LOW/READY/LOW/LOW | Fase B (#29) · — · oct. P4 | Ninguno. |

### G. Documentación y exportación

| Piedra | Capacidad del donante | RUBIK hoy (estado · rutas) | Técnica · CLASSIFY · Disposición | V/I/D/T/L | ID maestro · alias | Siguiente gate |
|---|---|---|---|---|---|---|
| **PSC-36** Planos PDF vectoriales con cuadros (carpintería, superficies) y marcas coherentes (`pascal`) | Hoja PDF vectorial; filas tipadas de cuadros; la marca del plano coincide con la fila. | **UNVERIFIED** (parcial en fuente, L2) · js/sheet-ui.js (hoja SVG), js/site-visit-pdf.js (escritor PDF), js/quantity-schedule-core.js, js/dxf-export.js. RUBIK tiene hoja SVG y cuadros de cantidades; falta el cuadro de carpintería con marcas en el plano. Laboratorio PSC-36: el contrato no admite `mark` en los huecos; sin guardarlas, insertar un hueco renumeró 4 marcas existentes. | PRINCIPLE ONLY · **GENERALISE** · **REIMPLEMENT** | HIGH/MEDIUM/READY/MEDIUM/LOW | G-02 (DXF profesional) relacionado; ENT-04; PENDIENTE DE DECISIÓN para PDF · G9 · oct. — | D-PSC36-1 DECIDIDA (guardar de las dos formas: campo mark 1.13.0 propuesto + mapa en el expediente), implementada y probada en el laboratorio. Pendientes D-PSC36-2..4; aplicar contrato y expediente exige la orden de conexión. Riesgo: No añadir un segundo escritor PDF. |
| **PSC-37** IFC: exportación e importación de ida y vuelta (GUID deterministas, espacios, forjados, puertas con geometría) (`pascal`) | GUID estable derivado del id de nodo; IfcSpace, IfcSlab, IfcSite; puertas y ventanas con representación. | **UNVERIFIED** (parcial en fuente, L2) · js/plan-intake.js (importación IFC con web-ifc); js/ifc-export.js solo en la rama codex/mod-06-08 (GUID aleatorio con crypto.randomUUID, sin IfcSite/IfcSpace/IfcSlab, huecos sin geometría). Defecto real en la rama de Fase 5: la identidad IFC cambia en cada exportación. Laboratorio PSC-37: confirma el defecto de Fase 5 (GUID y fecha cambian en cada exportación; puertas y ventanas sin geometría) y halla que el importador de plan-intake inventa el giro de todas las puertas y pierde uso, estado y GlobalId. | DIRECT · **GENERALISE** · **REIMPLEMENT** | HIGH/LOW/READY/LOW/LOW | G-04 (IFC a espacio métrico); Fase 5 de codex/mod-06-08 · G9 · oct. P6 (§8.6) | Decisiones D-PSC37-1..5 (exportación de RUBIK, fase por defecto, qué más viaja, importador, cuándo conectar). Conectar exige la orden del propietario. Riesgo: Fixtures IFC de Pascal sin licencia: no usarlos. |
| **PSC-38** Exportaciones 3D: GLB con metadatos, USDZ, OBJ, STL, 3MF para impresión (compilador de carcasa con manifold) (`pascal`) | Exportar la maqueta a realidad aumentada (USDZ) o a impresión 3D (3MF). | **UNVERIFIED** (parcial en fuente, L2) · js/scene-delivery-core.js (scene.glb en el ZIP), js/scene-capture-core.js#toGLB. GLB existe; USDZ (AR en iPhone) y 3MF (maqueta impresa) no. | PRINCIPLE ONLY · **OPTIONALISE** · **DEFER** | MEDIUM/HIGH/READY/MEDIUM/LOW | ENT-01 / ENT-05 relacionados; PENDIENTE DE DECISIÓN · — · oct. — | Decisión comercial: ¿maqueta en AR o impresa como extra de Entregar? Riesgo: manifold-3d es WASM (Apache-2.0); revisar dependencia. |
| **PSC-39** Medición: medida rápida y analizador de cotas escritas (`pascal`) | Medir con un gesto e interpretar «2,5 m», «250 cm», pies y pulgadas. | **ALREADY SOLVED** (equivalencia citada) · js/live-dimensions-core.js, js/pdf-measurements-core.js. Equivalente; comparar el analizador de cotas para entradas numéricas. | ALREADY SOLVED · **KEEP** · **KEEP EXISTING** | LOW/LOW/READY/LOW/LOW | G-06; UX-08 · G3 · oct. — | Lectura comparativa del analizador. |
| **PSC-40** Cantidades por zona y unidad (`pascal`) | Superficies y recuentos. | **ALREADY SOLVED** (equivalencia citada) · js/quantity-core.js, js/quantity-schedule-core.js. RUBIK más completo (C1–C4/BC3). | ALREADY SOLVED · **KEEP** · **KEEP EXISTING** | LOW/LOW/READY/LOW/LOW | C1–C4 · G9 · oct. — | Ninguno. |

### H. Agentes e IA

| Piedra | Capacidad del donante | RUBIK hoy (estado · rutas) | Técnica · CLASSIFY · Disposición | V/I/D/T/L | ID maestro · alias | Siguiente gate |
|---|---|---|---|---|---|---|
| **PSC-41** MCP con escritura protegida: lote atómico, guardas de parche, rechazos con código, vista previa, puntos de control (`pascal`) | Cada cambio del agente pasa por guardas ordenadas que lo rechazan con código y motivo. | **UNVERIFIED** (parcial en fuente, L2) · tools/rubik-mcp/src/proposal.cjs (propose_layout, applied:false), tools/rubik-mcp/src/simulation.cjs, js/assistant-proposals-core.js. RUBIK propone sin escribir; las guardas con código de rechazo encajan en AG-2/AG-3. Laboratorio PSC-41: el contrato acepta dos huecos montados en el mismo muro (solo lo impide opening-edit.js); el asistente solo tiene 2 operaciones y el MCP no escribe. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | HIGH/LOW/READY/MEDIUM/LOW | AG-2, AG-3, AG-0 · G11 · oct. P6, P7 | Decisiones D-PSC41-1..5 (quién escribe por este camino, regla de huecos montados en el contrato, marca de lo creado por el asistente, alcance de operaciones, puntos de control). Conectar exige la orden del propietario. |
| **PSC-42** Autoría por agente: brief de diseño, author_scene, casa desde brief, variantes, iterar con comentarios (`pascal`) | Generar o modificar una escena completa desde un brief. | **UNVERIFIED** (parcial en fuente, L2) · js/assistant-proposals-core.js, js/project-variants.js, js/proposal-options-core.js. RUBIK propone cambios acotados y variantes locales; no genera viviendas desde cero. | PRINCIPLE ONLY · **OPTIONALISE** · **REFERENCE ONLY** | MEDIUM/MEDIUM/PARTIAL/HIGH/MEDIUM | GEN-01; AG-2 · G11 · oct. P5 | REFERENCE ONLY; el contrato del brief puede inspirar GEN-01. Riesgo: Coste y control humano. |
| **PSC-43** Señalar y preguntar (contexto de punto, chincheta persistente, estados) (`pascal`) | Señalar elementos en 3D y preguntar al agente; respuesta anclada en una chincheta. | **MISSING** (no hallado en el alcance auditado) · js/assistant-ui.js, js/review-anchors.js, js/review-notes-core.js. Asistente y chinchetas existen por separado; falta el contrato que los une. Laboratorio PSC-43: cada objetivo señalado lleva el ancla de las observaciones del cliente; el asistente solo propone y una escritura directa deja la chincheta en error. | PRINCIPLE ONLY · **GENERALISE** · **REIMPLEMENT** | HIGH/MEDIUM/READY/MEDIUM/LOW | AG-1 · G11 · oct. — | Decisiones D-PSC43-1..4 (asistente real o solo local, imagen sí/no, quién señala, cuándo conectar). Conectar exige la orden del propietario. |
| **PSC-44** Regla de paridad entre superficies de agente (operación una sola vez) (`pascal`) | Misma operación, mismas reglas y rechazos para chat y MCP. | **MISSING** (no hallado en el alcance auditado) · js/assistant-domain-tools-core.js, tools/rubik-mcp/src/core.cjs. Asistente y MCP evolucionan por separado. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | MEDIUM/LOW/READY/LOW/LOW | AG-0 · G11 · oct. — | Documento de gobierno en el protocolo multiagente. |
| **PSC-45** Visión: plano en imagen a escena, foto de estancia, reforma desde fotos (`pascal`) | Análisis por el modelo del cliente MCP (sampling) con esquema de salida de muros y estancias. | **UNVERIFIED** (parcial en fuente, L2) · js/plan-intake.js, js/photo-reform-core.js, labs (F2/R01). Mismo problema que F2: sin precisión acreditada. | PRINCIPLE ONLY · **OPTIONALISE** · **DEFER** | MEDIUM/MEDIUM/BLOCKED/HIGH/MEDIUM | FOT-01, FOT-02, G-04; F2 · G1/G2 · oct. P11 | DEFER a F2 (20 planos con referencia). Riesgo: Privacidad y coste (D-08). |
| **PSC-46** Scripts de geometría generados por IA (three.js y Blender bpy a GLB) (`pascal`) | Ejecuta código generado por IA para crear objetos. | **MISSING** (no hallado en el alcance auditado) · scripts/f3-pipeline (pipeline Blender propio). Ejecución de código arbitrario. | DONOR-SPECIFIC · **REMOVE** · **REJECT** | LOW/MEDIUM/BLOCKED/HIGH/LOW | X-05 relacionado · — · oct. P8 | REJECT. Riesgo: Seguridad (GOV-06a). |
| **PSC-47** Servicios alojados: Architect, servicios hosted, plugin Mint (generación 3D de pago), chat de plugin (`pascal`; `plugin-mint`) | Funciones que dependen de cuenta, clave o créditos de terceros. | **MISSING** (no hallado en el alcance auditado) · —. Fuera de la política local. | DONOR-SPECIFIC · **REMOVE** · **REJECT** | LOW/LOW/BLOCKED/MEDIUM/HIGH | AG-5; ECO-01 · — · oct. — | REJECT. Riesgo: Gasto, cuentas y datos de clientes hacia terceros. |
| **PSC-48** Skills de agente publicadas y evaluaciones (`pascal`) | Guía de uso del MCP para agentes externos con casos de evaluación. | **MISSING** (no hallado en el alcance auditado) · tools/rubik-mcp/README.md. El MCP de RUBIK tiene README; no tiene skill ni evaluaciones. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | MEDIUM/LOW/READY/LOW/LOW | AG-0 · G11 · oct. — | Skill de solo lectura para rubik-mcp con 5 evaluaciones sintéticas. |

### I. Plataforma

| Piedra | Capacidad del donante | RUBIK hoy (estado · rutas) | Técnica · CLASSIFY · Disposición | V/I/D/T/L | ID maestro · alias | Siguiente gate |
|---|---|---|---|---|---|---|
| **PSC-49** Persistencia: almacén con revisiones, artefactos por SHA-256, ciclo de vida de activos locales (`pascal`) | Direccionamiento por contenido y recolección de activos huérfanos. | **ALREADY SOLVED** (equivalencia citada) · js/persistence-store.js, js/storage-persistence.js, docs/contracts/persistencia-v1.md. F0 adoptó bloques de openPlan3D. La limpieza de activos huérfanos es referencia. | PRINCIPLE ONLY · **KEEP** · **KEEP EXISTING** | LOW/LOW/READY/MEDIUM/LOW | F0 (persistencia-v1) · — · oct. — | Ninguno. |
| **PSC-50** Lecciones de seguridad recientes: cabecera Host, lecturas anónimas, límites por proxy, lista blanca de activos, URL anidadas en glTF (`pascal`) | Correcciones de seguridad publicadas en el tramo auditado. | **UNVERIFIED** (parcial en fuente, L2) · api/_share-auth.js, api/share.js, api/view.js, js/asset-loader.mjs, js/own-furniture-core.js. No auditado en RUBIK: convertir cada lección en un caso de prueba. Laboratorio PSC-50: los topes horarios del render son por instancia y el bloqueo por códigos falsos es común a todos; la regla de origen está copiada en cuatro funciones y solo photo-reform mira Sec-Fetch-Site; la URL de fuente de la ubicación admite cualquier esquema. El cargador de modelos es más estricto que el del donante. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | HIGH/LOW/READY/MEDIUM/LOW | GOV-08; ENT-02; GOV-06a · — · oct. — | Decisiones D-PSC50-1..5 (tope global del render, bloqueo por cliente, regla de origen única, URL de la ubicación en el contrato, cuándo corregir). Corregir exige la orden del propietario. |
| **PSC-51** Herramientas de traducción: pseudo-traducción y detector de literales (`pascal`) | Detecta textos sin traducir y desbordes de interfaz. | **UNVERIFIED** (parcial en fuente, L2) · tests/no-chinese-display.browser.test.cjs, función tr(es,en,zh) en módulos. RUBIK protege contra chino visible; no detecta español sin traducir en EN. | PRINCIPLE ONLY · **GENERALISE** · **REIMPLEMENT** | MEDIUM/LOW/READY/LOW/LOW | PENDIENTE DE DECISIÓN · — · oct. — | Script propio: literal ES fuera de tr() en módulos de interfaz. |
| **PSC-52** Prioridad de gestos táctiles, ayuda contextual y atajos (`pascal`) | Resolución de conflictos entre gestos en móvil. | **UNVERIFIED** (parcial en fuente, L2) · js/guide-core.js, js/app-shell.js, gesture-lab/. Gesture Labs cubre parte; comparar la tabla de prioridad. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | MEDIUM/LOW/READY/LOW/LOW | UX-04; GOV-07 · — · oct. — | Lectura comparativa en Gesture Labs. |
| **PSC-53** Referencias escaneadas y nubes de puntos; alineación de guía (`pascal`) | Capa de referencia de escaneo y alineación. | **UNVERIFIED** (parcial en fuente, L2) · js/scan-alignment.js (OP-04 openPlan3D), js/tracing-core.js. Alineación ya adoptada (OP-04); la nube de puntos no. | PRINCIPLE ONLY · **OPTIONALISE** · **DEFER** | MEDIUM/MEDIUM/BLOCKED/HIGH/MEDIUM | G-04; G-08 · G1 · oct. P4 (§8.6), P11 | DEFER (D-08). Riesgo: Datos personales de escaneos. |
| **PSC-54** Sonidos de interfaz (`pascal`) | Señales sonoras de interfaz. | **MISSING** (no hallado en el alcance auditado) · —. No es prioridad. | DONOR-SPECIFIC · **REMOVE** · **REJECT** | LOW/LOW/BLOCKED/LOW/HIGH | — · — · oct. — | REJECT. Riesgo: Audio grabado sin licencia. |
| **PSC-55** Robots y puntos de aparición (`pascal`) | Elementos de demostración. | **MISSING** (no hallado en el alcance auditado) · —. Sin valor para el negocio. | DONOR-SPECIFIC · **REMOVE** · **REJECT** | LOW/LOW/READY/LOW/LOW | — · — · oct. — | REJECT. |
| **PSC-56** Gobierno documental del donante (DECISIONS, design-qa, wiki de arquitectura) (`pascal`) | Registro de decisiones y control de calidad de diseño. | **ALREADY SOLVED** (equivalencia citada) · docs/ESTADO-MAESTRO-RUBIK-SOTA.md, docs/agents/. Equivalente. | ALREADY SOLVED · **KEEP** · **KEEP EXISTING** | LOW/LOW/READY/LOW/LOW | GOV-03 · — · oct. — | Ninguno. |

### J. Edición de planta (segunda pasada)

| Piedra | Capacidad del donante | RUBIK hoy (estado · rutas) | Técnica · CLASSIFY · Disposición | V/I/D/T/L | ID maestro · alias | Siguiente gate |
|---|---|---|---|---|---|---|
| **PSC-57** Mover estancias arrastrando sus muros (empujar cotas, transformar estancia, plan de movimiento) (`pascal`) | Empujar una cota o arrastrar una estancia arrastra los muros compartidos y conserva la topología. | **MISSING** (no hallado en el alcance auditado) · js/wall-move-core.js (mover un muro), js/room-layout.js (rectángulos con cota numérica). La matriz registra UX-14 sin hacer y con un solver como dependencia; Pascal aporta el planteamiento por sesión de transformación. | PRINCIPLE ONLY · **GENERALISE** · **REIMPLEMENT** | HIGH/MEDIUM/READY/HIGH/LOW | UX-14 (Move Rooms topológico; matriz v1.12: N/ND, P7 INV) · G6 · oct. — | Investigación (INV de la matriz): leer el plan de movimiento y sus pruebas antes de diseñar el solver propio. Riesgo: Riesgo de romper estancias declaradas; debe proponer y validar con W1–W4. |
| **PSC-58** Dividir estancias y separadores sin muro (planta abierta) (`pascal`) | Partir una estancia con una línea y delimitar zonas de una planta abierta sin levantar muro. | **MISSING** (no hallado en el alcance auditado) · js/project-core.js (estancias como polígonos). No hay herramienta de dividir ni separador virtual (cocina abierta al salón). | PRINCIPLE ONLY · **GENERALISE** · **REIMPLEMENT** | HIGH/LOW/READY/MEDIUM/LOW | PENDIENTE DE DECISIÓN (G6 sin ID) · G6 · oct. — | Decisión: ¿separador virtual como dato del proyecto (contrato) o solo como herramienta que crea dos polígonos? Riesgo: Cambio de contrato si el separador se persiste. |
| **PSC-59** Cotas que mueven la geometría (dimension drive) y cotas constructivas (`pascal`) | Escribir un número en una cota y que el muro o el hueco se desplace en consecuencia. | **MISSING** (no hallado en el alcance auditado) · js/live-dimensions-core.js (UX-08, no escribe), js/room-layout.js (solo rectángulos). RUBIK muestra cotas pero no las usa para editar salvo estancias rectangulares. Laboratorio PSC-59: generaliza room-layout.resize a tabiques compartidos y uniones en T; el producto hoy rechaza el muro compartido. | PRINCIPLE ONLY · **GENERALISE** · **REIMPLEMENT** | HIGH/LOW/READY/MEDIUM/LOW | UX-08 (cotas en vivo, solo lectura); G-06 · G3 · oct. — | Decisiones D-PSC59-1..4 (muros estructurales, lado por defecto, mínimos, cuándo conectar). Corregir el dato de prueba de PSC-36 (tabique que corta la corredera). Conectar exige la orden del propietario. |
| **PSC-62** Ajuste y guías de alineación (anclas, guías de hueco, paralelo a muro, rejilla, guías de superficie) (`pascal`) | Guías visibles de alineación con muros, huecos y objetos. | **UNVERIFIED** (parcial en fuente, L2) · index.html (snap y snapRects del editor 2D). RUBIK ajusta a rejilla y rectángulos; no muestra guías de alineación con huecos y ejes. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | MEDIUM/MEDIUM/READY/LOW/LOW | UX-04 relacionado · — · oct. — | Laboratorio de guías de alineación en el editor 2D. |
| **PSC-64** Portapapeles y duplicación con su anfitrión (muro, planta, escalera, cubierta) (`pascal`) | Copiar y pegar conservando la relación con el muro o la planta. | **UNVERIFIED** (parcial en fuente, L2) · index.html (Duplicar, duplicateSel, duplicateActive), js/building-core.js. RUBIK duplica selección y plantas; falta pegar un hueco con su muro. | PRINCIPLE ONLY · **KEEP** · **KEEP EXISTING** | LOW/LOW/READY/LOW/LOW | — · — · oct. — | Ninguno inmediato. |
| **PSC-65** Vista dividida 2D/3D con gestos compartidos (`pascal`) | Plano y 3D a la vez, sincronizados. | **MISSING** (no hallado en el alcance auditado) · index.html (alternancia 2D/3D). No hay vista dividida. | PRINCIPLE ONLY · **OPTIONALISE** · **DEFER** | MEDIUM/MEDIUM/READY/MEDIUM/LOW | UX-05 relacionado · — · oct. — | DEFER; medir antes en móvil (GOV-07). Riesgo: Rendimiento móvil. |
| **PSC-86** Grupos de objetos y colecciones (`pascal`) | Mover o duplicar un conjunto (mesa y sillas) como una unidad. | **MISSING** (no hallado en el alcance auditado) · index.html (selección múltiple). Sin grupos persistentes en el editor. | PRINCIPLE ONLY · **OPTIONALISE** · **DEFER** | MEDIUM/LOW/READY/MEDIUM/LOW | — · — · oct. — | Decisión: ¿grupo persistente en el contrato o solo selección? Riesgo: Cambio de contrato. |

### K. Objetos, interiores y presentación (segunda pasada)

| Piedra | Capacidad del donante | RUBIK hoy (estado · rutas) | Técnica · CLASSIFY · Disposición | V/I/D/T/L | ID maestro · alias | Siguiente gate |
|---|---|---|---|---|---|---|
| **PSC-63** Colocar objetos sobre superficies (pared, techo, encimera, forjado) (`pascal`) | Objetos alojados en paredes, techos o encimeras, con altura relativa al soporte. | **MISSING** (no hallado en el alcance auditado) · js/project-core.js (objetos sin cota de elevación), js/r03-cabinet-geometry.js (armarios propios), js/r02a-ceiling-core.js (puntos de techo). Los objetos genéricos de RUBIK se apoyan en el suelo; cuadros, apliques o espejos no tienen altura propia. | PRINCIPLE ONLY · **GENERALISE** · **REIMPLEMENT** | HIGH/HIGH/PARTIAL/MEDIUM/LOW | CAT-03 relacionado · G8 · oct. — | Decisión de contrato: ¿altura de montaje opcional en objetos (minor de FloorPlanProjectV1)? Riesgo: Cambio de contrato. |
| **PSC-78** Lista de materiales de la escena (base de un libro FF&E) (`pascal`) | Qué materiales y productos usa el proyecto y dónde. | **UNVERIFIED** (parcial en fuente, L2) · js/material-tokens-core.js, js/finish-takeoff-core.js, js/moodboard-core.js, js/catalog-product-core.js. RUBIK tiene tokens, catálogos y mediciones; falta la lista única por estancia que pide ENT-05. Laboratorio PSC-78: hallazgo, rubik-materiales.json y el moodboard no ven el material del peto (roofParapet.materialId). | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | HIGH/LOW/READY/LOW/LOW | ENT-05 (matriz: «sin libro FF&E») · G8 · oct. — | Decisiones D-PSC78-1..5 (material por cara de muro, material del rodapié, unificar/retirar, medición del peto, cuándo conectar). Conectar exige la orden del propietario. |
| **PSC-85** Luces de la vivienda encendibles y emisión procedural (`pascal`) | Encender y apagar luminarias de la escena. | **UNVERIFIED** (parcial en fuente, L2) · index.html (modo noche y grupos de luminarias), js/r02a-ceiling-core.js. RUBIK tiene modo noche y puntos de techo; no interruptor por luminaria. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | MEDIUM/HIGH/READY/LOW/LOW | LUZ-01 (matriz: IR) · — · oct. — | Laboratorio sobre LUZ-01, rotulado «sin cálculo de iluminancia». |

### L. Exterior (segunda pasada)

| Piedra | Capacidad del donante | RUBIK hoy (estado · rutas) | Técnica · CLASSIFY · Disposición | V/I/D/T/L | ID maestro · alias | Siguiente gate |
|---|---|---|---|---|---|---|
| **PSC-66** Terrazas, porches y barandillas (`pascal`) | Estancias exteriores sobre placa, con barandilla y tarima. | **UNVERIFIED** (parcial en fuente, L2) · js/exterior-core.js (clasifica terraza y balcón). RUBIK reconoce terrazas; no dibuja barandillas. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | MEDIUM/MEDIUM/READY/LOW/LOW | PENDIENTE DE DECISIÓN · — · oct. — | Laboratorio: barandilla derivada del borde de terraza. |
| **PSC-67** Rasante, cota de suelo y sótanos (`pascal`) | Relación de la planta con el terreno y plantas bajo rasante. | **MISSING** (no hallado en el alcance auditado) · js/terrain-core.js, js/building-core.js. Sin cota de rasante ni plantas enterradas. | PRINCIPLE ONLY · **OPTIONALISE** · **DEFER** | LOW/MEDIUM/PARTIAL/MEDIUM/LOW | PENDIENTE DE DECISIÓN · — · oct. — | DEFER con PSC-04. |
| **PSC-68** Fachada a partir de una foto (`pascal`) | Reconstruir un alzado desde una fotografía. | **MISSING** (no hallado en el alcance auditado) · js/photo-reform-core.js (reforma visual, no geometría). Sin equivalente. | PRINCIPLE ONLY · **OPTIONALISE** · **DEFER** | MEDIUM/HIGH/BLOCKED/HIGH/MEDIUM | FOT-02 relacionado · G1/G2 · oct. — | DEFER (D-08 y F2). Riesgo: Precisión no acreditada. |
| **PSC-84** Cómputo de entramado y madera (Bones) (`plugin-bones`) | Medición de piezas de entramado. | **MISSING** (no hallado en el alcance auditado) · js/quantity-core.js. Construcción en madera norteamericana; fuera del uso habitual en España. | PRINCIPLE ONLY · **REMOVE** · **REJECT** | LOW/LOW/BLOCKED/MEDIUM/LOW | C1–C4 relacionado · G9 · oct. — | REJECT. Riesgo: Normativa ajena. |

### M. Agente (segunda pasada)

| Piedra | Capacidad del donante | RUBIK hoy (estado · rutas) | Técnica · CLASSIFY · Disposición | V/I/D/T/L | ID maestro · alias | Siguiente gate |
|---|---|---|---|---|---|---|
| **PSC-69** Vista de la escena para el agente (imagen que el agente puede ver) (`pascal`) | El agente pide una imagen de la escena para razonar sobre ella. | **MISSING** (no hallado en el alcance auditado) · tools/rubik-mcp (solo datos JSON). El MCP de RUBIK no devuelve imágenes. | PRINCIPLE ONLY · **OPTIONALISE** · **DEFER** | MEDIUM/LOW/READY/MEDIUM/MEDIUM | AG-1 · G11 · oct. — | DEFER: el MCP de RUBIK lee un JSON sin navegador. Riesgo: Coste y privacidad si la imagen sale del equipo. |
| **PSC-70** Ciclo de vida de las herramientas del agente (retiradas, anotaciones, objetivos logrados, pasos pausados) (`pascal`) | Retirar herramientas sin romper clientes y declarar lectura o escritura. | **UNVERIFIED** (parcial en fuente, L2) · tools/rubik-mcp/README.md (anotaciones de solo lectura). RUBIK anota sus herramientas; no tiene política de retirada. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | LOW/LOW/READY/LOW/LOW | AG-0 · G11 · oct. — | Añadir política de retirada al README del MCP. |
| **PSC-79** Lecturas de estancia para el agente (hallazgos, objetos en pared y techo, resumen de planta) (`pascal`) | Descripciones estructuradas que el agente lee antes de proponer. | **UNVERIFIED** (parcial en fuente, L2) · js/assistant-domain-tools-core.js, tools/rubik-mcp/src/spatial.cjs. RUBIK ofrece relación espacial; no una lectura resumida por estancia. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | MEDIUM/LOW/READY/LOW/LOW | AG-1 · G11 · oct. — | Herramienta MCP de solo lectura `describe_room`. |

### N. Plataforma y rendimiento (segunda pasada)

| Piedra | Capacidad del donante | RUBIK hoy (estado · rutas) | Técnica · CLASSIFY · Disposición | V/I/D/T/L | ID maestro · alias | Siguiente gate |
|---|---|---|---|---|---|---|
| **PSC-60** Puntos de control con nombre (versiones del proyecto) (`pascal`) | Guardar y volver a un estado nombrado de la escena. | **UNVERIFIED** (parcial en fuente, L2) · js/renovation-revision-store.js (instantáneas privadas de alternativas), js/persistence-store.js. RUBIK guarda revisiones de reforma; no hay puntos de control nombrados del proyecto general. | PRINCIPLE ONLY · **GENERALISE** · **DEFER** | MEDIUM/LOW/READY/MEDIUM/LOW | F0.3 (historial de versiones, candidato en persistencia-v1) · — · oct. — | DEFER a F0.3, sin autoridad paralela de persistencia. Riesgo: Segundo sistema de versiones. |
| **PSC-61** Unidades de vivienda dentro de un edificio (informe por unidad) (`pascal`) | Agrupar estancias en viviendas y obtener superficies por vivienda. | **MISSING** (no hallado en el alcance auditado) · js/building-core.js (plantas), js/quantity-core.js. Sin concepto de vivienda dentro de una planta (promociones). | PRINCIPLE ONLY · **OPTIONALISE** · **DEFER** | MEDIUM/LOW/PARTIAL/MEDIUM/LOW | HOM-02 (perfil Constructora) relacionado; PENDIENTE DE DECISIÓN · — · oct. — | Decisión comercial: segmento promotora. Riesgo: Cambio de contrato. |
| **PSC-71** Plantillas de proyecto y escenas de ejemplo (`pascal`) | Empezar desde una plantilla. | **ALREADY SOLVED** (equivalencia citada) · js/home-demos.js, js/reference-project.js, js/home-ficha-ejemplo.js. Equivalente. | ALREADY SOLVED · **KEEP** · **KEEP EXISTING** | LOW/LOW/READY/LOW/LOW | HOM-04 (demostraciones guiadas) · — · oct. — | Ninguno. Riesgo: Escena demo de Pascal sin licencia. |
| **PSC-72** Visor incrustable en otra web (embed) (`pascal`) | Insertar el modelo 3D en la web del estudio o de la promotora. | **MISSING** (no hallado en el alcance auditado) · api/view.js, js/client-share-ui.js (enlace de cliente). RUBIK comparte por enlace; no ofrece código para incrustar. | PRINCIPLE ONLY · **OPTIONALISE** · **DEFER** | MEDIUM/MEDIUM/READY/MEDIUM/MEDIUM | ENT-07 (portal y white-label, ND); ENT-01 · — · oct. — | Decisión comercial; depende de GOV-08 y ENT-02. Riesgo: Seguridad del enlace (GOV-08). |
| **PSC-73** Adjuntos del proyecto (subir y recuperar archivos) (`pascal`) | Archivos asociados al proyecto. | **ALREADY SOLVED** (equivalencia citada) · js/expediente-core.js, js/persistence-store.js. El expediente RUBIK ya transporta adjuntos. | ALREADY SOLVED · **KEEP** · **KEEP EXISTING** | LOW/LOW/READY/LOW/LOW | Expediente F0.1 · — · oct. — | Ninguno. |
| **PSC-74** Fusión de geometría y caché de compilación (`pascal`) | Menos llamadas de dibujo en escenas grandes. | **UNVERIFIED** (parcial en fuente, L2) · js/view3d-frame-scheduler.mjs, js/gl-quality-core.js. No auditado en RUBIK. | PRINCIPLE ONLY · **GENERALISE** · **REFERENCE ONLY** | MEDIUM/LOW/READY/MEDIUM/LOW | GOV-07 · G12 · oct. — | Medir primero escenas grandes (G12). |
| **PSC-75** Texturas comprimidas KTX2 (`pascal`) | Menos memoria de GPU en móvil. | **MISSING** (no hallado en el alcance auditado) · vendor/three (sin KTX2Loader vendorizado), js/asset-loader.mjs. RUBIK no usa KTX2. | PRINCIPLE ONLY · **OPTIONALISE** · **DEFER** | MEDIUM/LOW/PARTIAL/MEDIUM/LOW | GOV-07 · G12 · oct. — | DEFER: requiere conversión de texturas y decodificador local (sin CDN). Riesgo: El donante carga Basis desde jsdelivr: prohibido en RUBIK. |
| **PSC-76** Telemetría de rendimiento y presupuestos de tiempo en pruebas (`pascal`) | Medir tareas largas y tiempos por paso; pruebas que fallan si una operación se vuelve lenta. | **UNVERIFIED** (parcial en fuente, L2) · js/gl-quality-core.js (GOV-07). RUBIK mide continuidad de la vista; no tiene presupuestos de tiempo en pruebas. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | MEDIUM/LOW/READY/LOW/LOW | GOV-07 · G12 · oct. — | Presupuesto de tiempo en 2–3 operaciones críticas, con margen para CI. Riesgo: Pruebas sensibles a carga (lo vimos en la prueba base). |
| **PSC-77** Cámara que no atraviesa suelos y plano cercano adaptativo (`pascal`) | La órbita no se mete bajo el suelo ni corta paredes cercanas. | **UNVERIFIED** (parcial en fuente, L2) · index.html (maxPolarAngle, minDistance), js/nav3d-core.js. Límites fijos; sin plano cercano adaptativo. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | MEDIUM/MEDIUM/READY/LOW/LOW | GOV-07; NAV3D · — · oct. — | Laboratorio de cámara en Gesture Labs. |
| **PSC-80** Límites de los campos del inspector (`pascal`) | Cada campo numérico declara mínimo, máximo y paso. | **UNVERIFIED** (parcial en fuente, L2) · index.html (paneles de propiedades). No auditado de forma sistemática. | PRINCIPLE ONLY · **GENERALISE** · **ADAPT** | LOW/LOW/READY/LOW/LOW | UX-03 relacionado · — · oct. — | Inventario de campos sin límites. |
| **PSC-81** Lint de arquitectura y detección de ciclos de importación (`pascal`) | Pruebas que impiden dependencias prohibidas entre módulos. | **MISSING** (no hallado en el alcance auditado) · tests/. RUBIK no comprueba dependencias entre módulos. | PRINCIPLE ONLY · **OPTIONALISE** · **REFERENCE ONLY** | LOW/LOW/READY/LOW/LOW | — · — · oct. — | REFERENCE ONLY. |
| **PSC-82** Lista de comprobación de calidad de diseño (design-qa) (`pascal`) | Criterios de revisión visual. | **ALREADY SOLVED** (equivalencia citada) · docs/agents/PROTOCOLO-UX-FIRST-RUBIK-SOTA.md. Equivalente propio. | ALREADY SOLVED · **KEEP** · **KEEP EXISTING** | LOW/LOW/READY/LOW/LOW | — · — · oct. — | Lectura comparativa. |
| **PSC-83** Distribución del MCP: CLI local, registro público de MCP y Docker (`pascal`) | Instalar y publicar el servidor MCP. | **UNVERIFIED** (parcial en fuente, L2) · tools/rubik-mcp/package.json, tools/rubik-mcp/README.md. RUBIK se arranca por ruta local; no se publica. | PRINCIPLE ONLY · **OPTIONALISE** · **DEFER** | LOW/LOW/READY/LOW/MEDIUM | AG-0 · G11 · oct. — | DEFER: publicar exige decisión del propietario. Riesgo: Publicación externa. |


## Hallazgo IFC de la Fase 5 (PSC-37) · pendiente de decisión del propietario

**No se ha pasado a Codex.** Queda registrado aquí hasta que Juanma decida.

- **Rama afectada, sin modificar:** `codex/mod-06-08@9054e529`, archivo `js/ifc-export.js`.
- **Defecto, leído en el código y sin ejecutar:**
  - `guid()` usa `crypto.randomUUID()`, así que cada exportación crea identidades nuevas;
  - no hay `IfcSite`, `IfcSpace` ni `IfcSlab`;
  - `IFCDOOR` e `IFCWINDOW` se escriben con representación `$`.
- **Patrón del donante** (MIT; se reescribiría, sin copia literal): `packages/ifc-converter/src/export/guid.ts` deriva el GUID de un hash estable del id del nodo. Sus pruebas pasaron en la prueba base (`ifc-converter`, 179 pruebas).
- **Criterio de aceptación propuesto:**
  - el mismo proyecto da los mismos GUID en dos exportaciones;
  - proyectos distintos dan GUID distintos;
  - `tools/mod-qa/check-ifc.py` sigue validando;
  - se añaden `IfcSite` e `IfcSpace`.

## Fuentes en HOLD (REA)

| Fuente | Bloqueo | Qué hace falta | Qué NO se hará |
|---|---|---|---|
| **Modelizer** (`modelizer-editor.web.app`; el enlace al proyecto del propietario no se publica: repositorio público) | Host no permitido por la red de la sesión (`ENOTFOUND`). Por la captura: chat de asistente, dibujo de muros, plantas y cubierta, cotas de nivel y Microsoft Clarity. | Permitir el host o capturar en el equipo del propietario. Después: REA `analyze-javascript-application` y registro con este mismo formato. | Copiar código o activos (aplicación cerrada). Introducir datos reales de clientes en una página que graba sesiones. |
| **Vídeo YouTube `bhfZ-GUJEI4`** | `www.youtube.com` no permitido | Título, descripción o transcripción, o permitir el host | Inventar su contenido |
| **Vídeo subido** | Ya no existe tras sustituirse el contenedor | Volver a subirlo | — |

## Riesgos de la cartera

1. **Licencias.** Solo el código es MIT. De los activos solo se pueden usar los HDRI CC0 y las fuentes OFL. Bath-space (PSC-27) no tiene LICENSE.
2. **Ritmo del donante.** 535 commits en 11 semanas: citar siempre el commit de origen y no vendorizar.
3. **Stack.** TypeScript 7, React, React Three Fiber, Next, WebGPU/TSL y bun 1.5. Casi todo es PRINCIPLE ONLY y se reimplementa en JS sobre `FloorPlanProjectV1`.
4. **Terceros.** Architect, Mint, la visión por *sampling* y los recursos remotos de Environment y KTX2. Todo ello REJECT o DEFER.
5. **Jurisdicción.** DWV (PSC-20), Bones (PSC-21 y PSC-84) y las señales de tráfico (PSC-25) siguen normas norteamericanas.
6. **Contrato.** PSC-58, PSC-61, PSC-63 y PSC-86 piden ampliar `FloorPlanProjectV1`: requieren decisión de contrato.
7. **Segundo escritor.** PSC-03, PSC-41, PSC-42 y PSC-57 solo pueden proponer, nunca escribir sin confirmación (AG-2/AG-3).

## Decisiones pendientes para Juanma

| Decisión | Opciones |
|---|---|
| D-PSC-1 · Hallazgo IFC | (a) Encargarlo a quien decidas y cuando decidas. (b) Esperar a cerrar la Fase 5. Hasta entonces, no se pasa a nadie. |
| D-PSC-2 · Primer corte SCULPT, si se autoriza | PSC-36 cuadro de carpintería · PSC-43 señalar y preguntar · PSC-59 cotas motrices · PSC-78 lista de materiales (ENT-05) · PSC-05 informe PRE-01 |
| D-PSC-3 · Ampliaciones de contrato | Altura de montaje de objetos (PSC-63), separador de planta abierta (PSC-58), grupos (PSC-86), unidades de vivienda (PSC-61) |
| D-PSC-4 · Licencia de bath-space | Pedir el LICENSE o descartar |
| D-PSC-5 · Red para REA | Permitir `modelizer-editor.web.app` y `www.youtube.com`, o capturar en local |
| D-PSC-6 · Fork propio | Espejo de solo lectura o archivarlo |

## Avance de cortes SCULPT

| Piedra | Estado | Dónde | Conectada al producto |
|---|---|---|---|
| PSC-36 Cuadro de carpintería | SCULPT en laboratorio aislado: núcleo (19 pruebas), guardado de las marcas de las dos formas según D-PSC36-1 (13 pruebas) y recorrido en navegador (22/12/2026) | [`labs/sculpt/psc-36`](../../labs/sculpt/psc-36/README.md) | **No**, por orden del propietario. El contrato 1.13.0 y el documento del expediente están propuestos, no aplicados |
| PSC-43 Señalar y preguntar | SCULPT en laboratorio aislado: núcleo (20 pruebas), circuito completo con propuesta real que solo cambia el proyecto al confirmar, y recorrido en navegador (22/12/2026). Asistente simulado, sin modelo ni coste | [`labs/sculpt/psc-43`](../../labs/sculpt/psc-43/README.md) | **No**, por orden del propietario. Pendientes D-PSC43-1..4 |
| PSC-59 Cotas motrices | SCULPT en laboratorio aislado: núcleo (15 pruebas), mismo resultado que `room-layout.resize` donde este funciona y tabiques compartidos donde hoy se rechaza; recorrido en navegador (22/12/2026) | [`labs/sculpt/psc-59`](../../labs/sculpt/psc-59/README.md) | **No**, por orden del propietario. Pendientes D-PSC59-1..4 |
| PSC-78 Lista de materiales | SCULPT en laboratorio aislado: núcleo (15 pruebas), lista por estancia con suelo, paredes, rodapié, carpintería y productos de catálogo, que concuerda con `FloorPlanQuantities`; recorrido en navegador (22/12/2026). Hallazgo: el material del peto no llega a `rubik-materiales.json` ni al moodboard | [`labs/sculpt/psc-78`](../../labs/sculpt/psc-78/README.md) | **No**, por orden del propietario. Pendientes D-PSC78-1..5 |
| PSC-05 Verificación honesta | SCULPT en laboratorio aislado: núcleo (15 pruebas), informe único agrupado que dice lo que no comprobó y distingue «resuelto» de «ya no se comprueba»; recorrido en navegador (22/12/2026). Hallazgo: en los datos de PSC-78 la puerta de entrada choca con el aparador | [`labs/sculpt/psc-05`](../../labs/sculpt/psc-05/README.md) | **No**, por orden del propietario. Pendientes D-PSC05-1..5 |
| PSC-03 Estancias desde los muros | SCULPT en laboratorio aislado: núcleo (14 pruebas), propuesta revisable de ajustar, partir, unir y crear estancias desde la red de muros, con identidad, muebles y fase de obra; recorrido en navegador (22/12/2026). Hallazgo: partir una estancia no reparte los muebles ligados a ella | [`labs/sculpt/psc-03`](../../labs/sculpt/psc-03/README.md) | **No**, por orden del propietario. Pendientes D-PSC03-1..5 |
| PSC-08 Tipos de muro por capas | SCULPT en laboratorio aislado: núcleo (17 pruebas), tipos por capas como extensión opcional del proyecto (sin cambio de contrato), lado exterior por las estancias, avisos de grosor y uso, medición por capa y comparación con el presupuesto de hoy; recorrido en navegador (22/12/2026). Hallazgo: la pintura de hoy cuenta la cara exterior de las fachadas y «Tabiquería nueva» incluye las fachadas | [`labs/sculpt/psc-08`](../../labs/sculpt/psc-08/README.md) | **No**, por orden del propietario. Pendientes D-PSC08-1..5 |
| PSC-37 IFC de ida y vuelta | SCULPT en laboratorio aislado: núcleo (16 pruebas), IFC4 determinista con GUID estables, parcela sin ubicación, estancias, puertas y ventanas con geometría y fase de obra; ida y vuelta con web-ifc y el importador del producto, 33 de 33 GUID conservados; IfcOpenShell sin errores (22/12/2026). Hallazgos: la exportación de Fase 5 cambia de GUID en cada exportación y el importador inventa el giro de todas las puertas | [`labs/sculpt/psc-37`](../../labs/sculpt/psc-37/README.md) | **No**, por orden del propietario. Pendientes D-PSC37-1..5 |
| PSC-41 Escritura protegida | SCULPT en laboratorio aislado: lote atómico con 9 guardas ordenadas y 23 códigos de rechazo, que reutilizan las reglas del producto; vista previa, confirmación por persona, deshacer exacto y puntos de control; núcleo (13 pruebas) y navegador (22/12/2026). Hallazgo: el contrato acepta dos huecos montados en el mismo muro | [`labs/sculpt/psc-41`](../../labs/sculpt/psc-41/README.md) | **No**, por orden del propietario. Pendientes D-PSC41-1..5 |
| PSC-50 Lecciones de seguridad | SCULPT en laboratorio aislado: revisión dirigida GOV-08 con 28 casos contra el código real de `api/` y del cargador de modelos; 21 protegidos, 6 hallazgos (ninguno alto) y 1 de plataforma; núcleo (7 pruebas) y navegador (22/12/2026). Hallazgos: los topes del render son por instancia y el bloqueo por códigos falsos es común a todos | [`labs/sculpt/psc-50`](../../labs/sculpt/psc-50/README.md) | **No**, por orden del propietario. Pendientes D-PSC50-1..5 |

## Revisión de la versión anterior (`18fdafff`)

| Corrección | Detalle |
|---|---|
| Pruebas citadas inexistentes | 8 piedras (PSC-05, 06, 09, 14, 18, 22, 28 y 39) citaban archivos de prueba que **no existen**. Corregido: se citan las pruebas reales (`verify-scene-typed`, `verify-scene` del MCP, `unreachable-rooms-check`, `paint`, `native-materials`) o se declara NOT_RUN. |
| Verificador ampliado | Ahora también falla si una prueba citada no existe. |
| Relevo a Codex retirado | Era la sección 6. El hallazgo IFC queda como decisión del propietario. |
| Parte 1 añadida | Estado de P1–P11, que no estaba respondido. |
| Segunda pasada | 30 piedras nuevas (PSC-57 a PSC-86). |
| Documento único | Este documento sustituye al anexo anterior; los enlaces de la metodología (§8.9) y de la auditoría de octubre apuntan aquí. |

## Reproducir la verificación

```bash
python3 -I scripts/sculpt/verify-donor-manifest.py \
  docs/product/evidence/sculpt-pascal-2026-12-22/piedras.json /tmp/manifest.json \
  --donor pascal=/ruta/pascal --donor plugin-streetscape=/ruta/streetscape ...
```

## Límites

- No hay Preview, ejecución en navegador ni comparación visual de ninguna piedra. V/I/D/T/L son valoraciones inferidas.
- Los estados RUBIK salen de leer el código de master (L2). Para P1–P11 se usan además los documentos de integración (#27, #29, #30, #31, K13 #287).
- Los plugins no tienen prueba base propia. Siete módulos del donante no tienen una prueba dedicada identificada.
- Ningún estado de este documento implica aprobación humana.
