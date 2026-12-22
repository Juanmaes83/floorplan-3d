# Prompt de relevo · Auditoría de Pascal Editor y estado real de las piedras

> Copia este texto entero en una sesión nueva (o dáselo a otro agente) para retomar el trabajo sin perder contexto. Fecha de corte: 22/12/2026. Repositorio: `Juanmaes83/floorplan-3d`.

## 1. Quién eres y qué reglas mandan

Trabajas en RUBIK SOTA. Antes de tocar nada, lee `AGENTS.md`, el protocolo de coordinación (`docs/agents/PROTOCOLO-COORDINACION-MULTIAGENTE.md`) y el handoff maestro (`docs/integration/HANDOFF-MAESTRO-RUBIK-SOTA.md`). Órdenes vigentes del propietario:

- **Las piedras NO se conectan al producto todavía.** Cada piedra vive en un laboratorio aislado (`labs/sculpt/psc-XX/`) y una prueba comprueba que el producto no la carga. No se tocan `index.html`, `js/`, `api/`, `docs/contracts/`, `.github` ni `tests/`.
- **No se pasa nada a Codex todavía.**
- Sin PR, fusión, despliegue, migración ni gasto salvo autorización expresa de Juanma sobre un SHA exacto. Producción congelada.
- Nunca se muestra texto en chino en español o inglés (interfaz, capturas, entregables).
- Repositorio público: no publicar referencia catastral, calles, coordenadas, correos ni el enlace del proyecto de Modelizer.

## 2. Dónde está guardada la auditoría

| Qué | Dónde | Commit |
|---|---|---|
| Cartera original (86 piedras con verificación de fuente) | rama `claude/sculpt-pascal-piedras` | `18fdafff413d14aaafde10cd8bba126f8bcf2872` |
| Documento único (octubre P1–P11 + 86 piedras) | rama `claude/sculpt-pascal-piedras`, `docs/product/PIEDRAS-PASCAL-EDITOR.md` | `69c0887e38730649cee6580a0463857ce18562bd` |
| **Versión vigente** del documento y del registro, con el avance de cada laboratorio | punta de la pila de ramas (§4): `docs/product/PIEDRAS-PASCAL-EDITOR.md` | la punta más reciente de la pila |
| Registro máquina de las 86 piedras (factores V/I/D/T/L, estado en RUBIK, siguiente paso) | `docs/product/evidence/sculpt-pascal-2026-12-22/piedras.json` | idem |
| Manifiesto de fuentes (366 rutas del donante) y prueba base (26 772 pruebas, 0 fallos atribuidos) | `docs/product/evidence/sculpt-pascal-2026-12-22/source-manifest.json` y `baseline.md` | idem |
| Verificador de fuentes | `scripts/sculpt/verify-donor-manifest.py` | idem |
| Auditoría de octubre (P1–P11) | `docs/proposals/PASCAL-RUBIK-INTEGRATION-ROADMAP.md` §7 | master |
| Este prompt | `docs/product/PROMPT-ESTADO-PIEDRAS-PASCAL.md` | rama `claude/sculpt-psc50-seguridad` |

Donante: `pascalorg/editor@297a880032d408fc8ab6d7320fbe873b73a241b9` (código MIT; casi todos sus activos sin licencia registrada). No se ha copiado código del donante: cada piedra reimplementa el principio sobre `FloorPlanProjectV1`.

## 3. Piedras antiguas · las 11 de octubre (P1–P11), comprobadas en master `74169a16`

| Piedra | Estado |
|---|---|
| P1 Informe honesto de distribución | Aplicada (PR #27) |
| P2 Zona libre de puerta | Aplicada (PR #27) |
| P3 Búsqueda de posición válida | Aplicada |
| P4 Opciones de captura | Aplicada en parte (sin supermuestreo ni recorte) |
| P5 Variante = copia validada | Aplicada (PR #30) |
| P6 Servidor MCP local de solo lectura | Aplicada (PR #31) |
| P7 Propuestas como diff revisable | Aplicada en parte (sin JSON Patch general ni guardas de borrado; PSC-41 lo cubre en laboratorio) |
| P8 Recetas paramétricas | No aplicada (los armarios llegaron por R03) |
| P9 Niveles, cubierta y escalera | No aplicada desde Pascal (RUBIK tiene implementación propia) |
| P10 Rayos X, corte, despiece del tejado | Descartada en octubre (sección y Despiece 3D existen por otras vías) |
| P11 ARKit/RoomPlan, foto a escena | Descartada en octubre |

**Resultado: 7 aplicadas (5 completas + 2 en parte) y 4 no aplicadas.**

## 4. Piedras nuevas · las 14 de valor alto (13 trabajables + 1 bloqueada por licencia)

Las ramas forman una **pila**: cada una parte de la anterior, así que la última contiene todas. Ninguna está conectada al producto ni fusionada.

**«Depende de Claude»** es trabajo de agente que se puede hacer sin preguntar. **«No depende de Claude»** son decisiones o permisos de Juanma.

| Piedra | Qué es y qué hace | Rama | Commit | Estado | Depende de Claude | No depende de Claude (Juanma) |
|---|---|---|---|---|---|---|
| **PSC-36** Cuadro de carpintería | Numera puertas y ventanas (P-01, V-01…), dibuja sus marcas en el plano y genera el cuadro con medidas, giro y estancias. Guarda las marcas de dos formas: campo `mark` opcional (contrato 1.13.0 propuesto) y mapa en el expediente | `claude/sculpt-psc36-carpinteria` | `764857eba6f941515664c3d060a232399ce07356` y `0bac87aabcf7b2549d14c8669dd38b2dfc99c789` | Terminada en laboratorio | **Corregir el dato de prueba: el muro del armario corta la corredera** | Aprobar el contrato 1.13.0 y cuándo conectarla |
| **PSC-43** Señalar y preguntar | Se señala un punto del plano o del 3D y se pregunta; queda una chincheta con estado y la respuesta llega como propuesta que solo cambia el proyecto al confirmar. Asistente simulado, sin coste | `claude/sculpt-psc43-senalar` | `3113e508b802665a37580b6f77d563e888c7a4a1` | Terminada en laboratorio | Nada | D-PSC43-1..4 (asistente real o local, imagen, quién señala, cuándo conectar) |
| **PSC-59** Cotas motrices | Se escribe una medida y los muros se mueven; resuelve tabiques compartidos que hoy `room-layout.resize` rechaza | `claude/sculpt-psc59-cotas` | `b8be4f832eb8d21102bcff6d25ec14378b70cb02` | Terminada en laboratorio | Nada | D-PSC59-1..4 (muros estructurales, lado por defecto, mínimos, cuándo conectar) |
| **PSC-78** Lista de materiales (base FF&E) | Lista por estancia de suelo, paredes, rodapié, carpintería y productos de catálogo, que cuadra con `FloorPlanQuantities`. Hallazgo: el material del peto no llega a `rubik-materiales.json` ni al moodboard | `claude/sculpt-psc78-materiales` | `7ca537ae47dbc3da2f66764673036cb16b747856` | Terminada en laboratorio | **Corregir el dato de prueba: el aparador está en el barrido de la puerta de entrada** | D-PSC78-1..5 |
| **PSC-05** Verificación honesta | Un único informe agrupado que dice qué comprobó, qué no comprobó y distingue «resuelto» de «ya no se comprueba» | `claude/sculpt-psc05-verificacion` | `95e8df69c431e950b48687a0143ae7be696705c9` | Terminada en laboratorio | Nada | D-PSC05-1..5 |
| **PSC-03** Estancias desde los muros | Deduce estancias de la red de muros como propuesta revisable (ajustar, partir, unir, crear) conservando identidad, muebles y fase de obra. Hallazgo: partir no reparte los muebles ligados | `claude/sculpt-psc03-espacios` | `6a1178dbac38f16956947a2c0651e39dd91fcfe2` | Terminada en laboratorio | Nada | D-PSC03-1..5 |
| **PSC-08** Tipos de muro por capas | Tipos de muro con capas (extensión opcional, sin cambiar el contrato), lado exterior por las estancias, medición por capa y comparación con el presupuesto. Hallazgo: la pintura cuenta la cara exterior de las fachadas | `claude/sculpt-psc08-tipos-muro` | `45e38fecf85f43aec42d01cab457e81894e6240f` | Terminada en laboratorio | Nada | D-PSC08-1..5 |
| **PSC-37** IFC de ida y vuelta | Exporta IFC4 determinista con GUID estables (estancias, puertas y ventanas con geometría, fase de obra) y lo reimporta: 33 de 33 GUID conservados; IfcOpenShell sin errores. Hallazgo: la exportación de la Fase 5 cambia los GUID en cada exportación y el importador inventa el giro de las puertas | `claude/sculpt-psc37-ifc` | `ca30689ef1fd43b2b599992208a1a37698ef77e3` | Terminada en laboratorio | Nada | D-PSC37-1..5 y D-PSC-1 (a quién y cuándo se encarga el hallazgo IFC) |
| **PSC-41** Escritura protegida del asistente | Lote atómico con 9 guardas ordenadas y 23 códigos de rechazo que reutilizan las reglas del producto; vista previa, confirmación por una persona, deshacer exacto y puntos de control. Hallazgo: el contrato acepta dos huecos solapados en el mismo muro | `claude/sculpt-psc41-guardas` | `e8cb070c05412720971e89dd96323de4a6d4d9fa` | Terminada en laboratorio | Nada | D-PSC41-1..5 |
| **PSC-50** Lecciones de seguridad | Revisión dirigida de `api/` y del cargador de modelos con casos reales: cabecera Host, lectura anónima, límites detrás de proxy, lista blanca de activos, URL dentro del GLB y URL dentro del proyecto | `claude/sculpt-psc50-seguridad` | en curso | **En curso** | Terminarla y publicarla | Decidir qué hallazgos se corrigen y cuándo |
| **PSC-57** Mover estancias con sus muros | Arrastrar una estancia mueve sus muros compartidos; propone y valida con W1–W4, nunca escribe sin confirmar | — | — | Pendiente | Hacer el laboratorio | Cuándo conectarla |
| **PSC-58** Dividir estancias y planta abierta | Partir una estancia y separar zonas sin muro (cocina-salón) | — | — | Pendiente | Hacer el laboratorio con las dos opciones | **Decisión de contrato:** separador guardado en el proyecto o solo herramienta que crea dos estancias (D-PSC-3) |
| **PSC-63** Objetos en pared, techo o encimera | Coloca objetos sobre una superficie (apliques, muebles altos, campanas, lámparas) con altura de montaje | — | — | Pendiente | Hacer el laboratorio | **Decisión de contrato:** altura de montaje opcional en objetos (D-PSC-3) |
| **PSC-27** Sanitarios paramétricos (bath-space) | Inodoro, lavabo, ducha, mampara y bañera paramétricos | — | — | **Bloqueada por licencia** | Nada: no se toca | Pedir el LICENSE al autor o descartarla (D-PSC-4) |

**Resumen:** 9 terminadas en laboratorio, 1 en curso (PSC-50), 3 pendientes (PSC-57, 58 y 63) y 1 bloqueada (PSC-27). Quedan 2 datos de prueba por corregir (PSC-36 y PSC-78). **Ninguna está en producción.**

Cómo comprobar una piedra:

```bash
git fetch origin claude/sculpt-psc41-guardas
```

```bash
node --test labs/sculpt/psc-41/tests/core.test.cjs
```

```bash
node --test labs/sculpt/psc-41/tests/lab.browser.test.cjs
```

Cada laboratorio tiene su `README.md` con qué hace, decisiones pendientes, hallazgos y cómo se conectaría.

## 5. El resto de piedras (72) en orden de importancia

Regla de orden, mecánica y reproducible desde `piedras.json`:
1. Valor (alto, medio, bajo).
2. Disposición: primero lo que hay que construir (ADAPT, REIMPLEMENT), después DEFER, KEEP EXISTING, REFERENCE ONLY y REJECT.
3. Estado en RUBIK: primero MISSING, luego UNVERIFIED, luego ALREADY SOLVED.
4. Desempate: dependencias listas, menor riesgo legal y menor coste de integración.

Es un orden de valor, no un plan aprobado: el orden real lo decide Juanma.

Reparto de las 72:
- **20 se pueden construir:** 18 ADAPT y 2 REIMPLEMENT.
- **22 aplazadas (DEFER).**
- **15 ya resueltas en RUBIK (KEEP EXISTING).**
- **9 solo de referencia.**
- **6 descartadas.**

Avisos:
- PSC-25 (Streetscape), PSC-20 y PSC-21/84 siguen normas norteamericanas.
- PSC-61 y PSC-86 piden ampliar el contrato.

| # | Piedra | Qué es | Disposición | Estado en RUBIK | Valor | De quién depende |
|---:|---|---|---|---|---|---|
| 1 | PSC-44 | Regla de paridad entre superficies de agente (operación una sola vez) | ADAPT | MISSING | MEDIUM | Claude puede hacer el laboratorio cuando Juanma la priorice |
| 2 | PSC-48 | Skills de agente publicadas y evaluaciones | ADAPT | MISSING | MEDIUM | Claude puede hacer el laboratorio cuando Juanma la priorice |
| 3 | PSC-18 | Convención de partes pintables en GLB (`slot_<parte>`) | REIMPLEMENT | MISSING | MEDIUM | Claude puede hacer el laboratorio cuando Juanma la priorice |
| 4 | PSC-25 | Plugin Streetscape: farolas, señales, mobiliario urbano procedural | ADAPT | MISSING | MEDIUM | Claude puede hacer el laboratorio cuando Juanma la priorice |
| 5 | PSC-06 | Circulación y accesibilidad (grafo de recorridos, estancias inalcanzables) | ADAPT | UNVERIFIED | MEDIUM | Claude puede hacer el laboratorio cuando Juanma la priorice |
| 6 | PSC-51 | Herramientas de traducción: pseudo-traducción y detector de literales | REIMPLEMENT | UNVERIFIED | MEDIUM | Claude puede hacer el laboratorio cuando Juanma la priorice |
| 7 | PSC-52 | Prioridad de gestos táctiles, ayuda contextual y atajos | ADAPT | UNVERIFIED | MEDIUM | Claude puede hacer el laboratorio cuando Juanma la priorice |
| 8 | PSC-76 | Telemetría de rendimiento y presupuestos de tiempo en pruebas | ADAPT | UNVERIFIED | MEDIUM | Claude puede hacer el laboratorio cuando Juanma la priorice |
| 9 | PSC-79 | Lecturas de estancia para el agente (hallazgos, objetos en pared y techo, resumen de planta) | ADAPT | UNVERIFIED | MEDIUM | Claude puede hacer el laboratorio cuando Juanma la priorice |
| 10 | PSC-09 | Huecos paramétricos y revisión de carpintería (incl. correderas automáticas, ventana en esquina) | ADAPT | UNVERIFIED | MEDIUM | Claude puede hacer el laboratorio cuando Juanma la priorice |
| 11 | PSC-15 | Pintura por región y cara, cuentagotas y aislamiento de pintura | ADAPT | UNVERIFIED | MEDIUM | Claude puede hacer el laboratorio cuando Juanma la priorice |
| 12 | PSC-28 | Parcela: retranqueos, límites, vallas y puertas de valla, urbanización | ADAPT | UNVERIFIED | MEDIUM | Claude puede hacer el laboratorio cuando Juanma la priorice |
| 13 | PSC-62 | Ajuste y guías de alineación (anclas, guías de hueco, paralelo a muro, rejilla, guías de superficie) | ADAPT | UNVERIFIED | MEDIUM | Claude puede hacer el laboratorio cuando Juanma la priorice |
| 14 | PSC-66 | Terrazas, porches y barandillas | ADAPT | UNVERIFIED | MEDIUM | Claude puede hacer el laboratorio cuando Juanma la priorice |
| 15 | PSC-77 | Cámara que no atraviesa suelos y plano cercano adaptativo | ADAPT | UNVERIFIED | MEDIUM | Claude puede hacer el laboratorio cuando Juanma la priorice |
| 16 | PSC-23 | Vegetación y jardinería (árboles, setos, césped, plantación, rocas, flores, praderas) | ADAPT | UNVERIFIED | MEDIUM | Claude puede hacer el laboratorio cuando Juanma la priorice |
| 17 | PSC-31 | Sección, rayos X, aislamiento y capas | ADAPT | UNVERIFIED | MEDIUM | Claude puede hacer el laboratorio cuando Juanma la priorice |
| 18 | PSC-85 | Luces de la vivienda encendibles y emisión procedural | ADAPT | UNVERIFIED | MEDIUM | Claude puede hacer el laboratorio cuando Juanma la priorice |
| 19 | PSC-86 | Grupos de objetos y colecciones | DEFER | MISSING | MEDIUM | Juanma: priorizar más adelante |
| 20 | PSC-65 | Vista dividida 2D/3D con gestos compartidos | DEFER | MISSING | MEDIUM | Juanma: priorizar más adelante |
| 21 | PSC-26 | Plugin Pool: piscinas con equipos (skimmer, bomba, filtro, escalera) | DEFER | MISSING | MEDIUM | Juanma: priorizar más adelante |
| 22 | PSC-69 | Vista de la escena para el agente (imagen que el agente puede ver) | DEFER | MISSING | MEDIUM | Juanma: priorizar más adelante |
| 23 | PSC-72 | Visor incrustable en otra web (embed) | DEFER | MISSING | MEDIUM | Juanma: priorizar más adelante |
| 24 | PSC-61 | Unidades de vivienda dentro de un edificio (informe por unidad) | DEFER | MISSING | MEDIUM | Juanma: priorizar más adelante |
| 25 | PSC-75 | Texturas comprimidas KTX2 | DEFER | MISSING | MEDIUM | Juanma: priorizar más adelante |
| 26 | PSC-20 | Instalaciones MEP: conductos, tuberías, sifones, equipos, puertos y esquema de montantes, validación DWV | DEFER | MISSING | MEDIUM | Juanma: priorizar más adelante |
| 27 | PSC-68 | Fachada a partir de una foto | DEFER | MISSING | MEDIUM | Juanma: priorizar más adelante |
| 28 | PSC-60 | Puntos de control con nombre (versiones del proyecto) | DEFER | UNVERIFIED | MEDIUM | Juanma: priorizar más adelante |
| 29 | PSC-38 | Exportaciones 3D: GLB con metadatos, USDZ, OBJ, STL, 3MF para impresión (compilador de carcasa con manifold) | DEFER | UNVERIFIED | MEDIUM | Juanma: priorizar más adelante |
| 30 | PSC-10 | Suelos, placas, huecos de forjado y techos | DEFER | UNVERIFIED | MEDIUM | Juanma: priorizar más adelante |
| 31 | PSC-04 | Modelo vertical multiplanta (cotas de planta, cubiertas que siguen a su planta, entreplantas) | DEFER | UNVERIFIED | MEDIUM | Juanma: priorizar más adelante |
| 32 | PSC-11 | Cubiertas detalladas (faldones, aleros, buhardillas, lucernarios, chimeneas, canalones, bajantes, ventilación, cubiertas acristaladas) | DEFER | UNVERIFIED | MEDIUM | Juanma: priorizar más adelante |
| 33 | PSC-45 | Visión: plano en imagen a escena, foto de estancia, reforma desde fotos | DEFER | UNVERIFIED | MEDIUM | Juanma: priorizar más adelante |
| 34 | PSC-53 | Referencias escaneadas y nubes de puntos; alineación de guía | DEFER | UNVERIFIED | MEDIUM | Juanma: priorizar más adelante |
| 35 | PSC-07 | Colisiones, holguras y barrido de puertas | KEEP EXISTING | ALREADY SOLVED | MEDIUM | Nadie: RUBIK ya lo resuelve; no se toca |
| 36 | PSC-14 | Acabados por estancia: alicatado, zonas húmedas, rodapiés, caras de muro | KEEP EXISTING | ALREADY SOLVED | MEDIUM | Nadie: RUBIK ya lo resuelve; no se toca |
| 37 | PSC-16 | Muebles a medida y recetas procedurales (armarios, estantes, encimeras, cocinas) | KEEP EXISTING | ALREADY SOLVED | MEDIUM | Nadie: RUBIK ya lo resuelve; no se toca |
| 38 | PSC-30 | Motor de visor WebGPU/TSL (MRT, id-pass, oclusión, nivel de dispositivo, demanda de fotogramas, workers) | REFERENCE ONLY | UNVERIFIED | MEDIUM | Nadie: solo lectura de patrón |
| 39 | PSC-74 | Fusión de geometría y caché de compilación | REFERENCE ONLY | UNVERIFIED | MEDIUM | Nadie: solo lectura de patrón |
| 40 | PSC-24 | Plugin Environment: cubierta vegetal GPU, pintura de suelo, estanques y ríos, alrededores procedurales, atmósfera (cielo, niebla, lluvia, nieve) | REFERENCE ONLY | UNVERIFIED | MEDIUM | Nadie: solo lectura de patrón |
| 41 | PSC-42 | Autoría por agente: brief de diseño, author_scene, casa desde brief, variantes, iterar con comentarios | REFERENCE ONLY | UNVERIFIED | MEDIUM | Nadie: solo lectura de patrón |
| 42 | PSC-21 | Plugin Bones: rayos X constructivo (entramado, cimentación, cableado, fontanería, conductos) | REFERENCE ONLY | UNVERIFIED | MEDIUM | Nadie: solo lectura de patrón |
| 43 | PSC-02 | Historial, comandos y SceneCommit (un deshacer por lote) | REFERENCE ONLY | ALREADY SOLVED | MEDIUM | Nadie: solo lectura de patrón |
| 44 | PSC-70 | Ciclo de vida de las herramientas del agente (retiradas, anotaciones, objetivos logrados, pasos pausados) | ADAPT | UNVERIFIED | LOW | Claude puede hacer el laboratorio cuando Juanma la priorice |
| 45 | PSC-80 | Límites de los campos del inspector | ADAPT | UNVERIFIED | LOW | Claude puede hacer el laboratorio cuando Juanma la priorice |
| 46 | PSC-67 | Rasante, cota de suelo y sótanos | DEFER | MISSING | LOW | Juanma: priorizar más adelante |
| 47 | PSC-29 | Paneles solares y elementos de cubierta técnicos | DEFER | MISSING | LOW | Juanma: priorizar más adelante |
| 48 | PSC-22 | Terreno editable (campo de alturas, curvas de nivel, pincel de esculpido) | DEFER | UNVERIFIED | LOW | Juanma: priorizar más adelante |
| 49 | PSC-33 | Recorrido: pasos y sonido, interruptor de luces, puertas que se abren, dron, vistas guardadas, SpaceMouse, WebXR | DEFER | UNVERIFIED | LOW | Juanma: priorizar más adelante |
| 50 | PSC-83 | Distribución del MCP: CLI local, registro público de MCP y Docker | DEFER | UNVERIFIED | LOW | Juanma: priorizar más adelante |
| 51 | PSC-12 | Escaleras, ascensores y entreplantas | DEFER | UNVERIFIED | LOW | Juanma: priorizar más adelante |
| 52 | PSC-64 | Portapapeles y duplicación con su anfitrión (muro, planta, escalera, cubierta) | KEEP EXISTING | UNVERIFIED | LOW | Nadie: RUBIK ya lo resuelve; no se toca |
| 53 | PSC-17 | Amueblar estancia y colocar por tipo | KEEP EXISTING | ALREADY SOLVED | LOW | Nadie: RUBIK ya lo resuelve; no se toca |
| 54 | PSC-34 | Luz diurna, fondos, temas de escena y aristas a tinta | KEEP EXISTING | ALREADY SOLVED | LOW | Nadie: RUBIK ya lo resuelve; no se toca |
| 55 | PSC-35 | Captura de imagen configurable | KEEP EXISTING | ALREADY SOLVED | LOW | Nadie: RUBIK ya lo resuelve; no se toca |
| 56 | PSC-39 | Medición: medida rápida y analizador de cotas escritas | KEEP EXISTING | ALREADY SOLVED | LOW | Nadie: RUBIK ya lo resuelve; no se toca |
| 57 | PSC-40 | Cantidades por zona y unidad | KEEP EXISTING | ALREADY SOLVED | LOW | Nadie: RUBIK ya lo resuelve; no se toca |
| 58 | PSC-49 | Persistencia: almacén con revisiones, artefactos por SHA-256, ciclo de vida de activos locales | KEEP EXISTING | ALREADY SOLVED | LOW | Nadie: RUBIK ya lo resuelve; no se toca |
| 59 | PSC-56 | Gobierno documental del donante (DECISIONS, design-qa, wiki de arquitectura) | KEEP EXISTING | ALREADY SOLVED | LOW | Nadie: RUBIK ya lo resuelve; no se toca |
| 60 | PSC-71 | Plantillas de proyecto y escenas de ejemplo | KEEP EXISTING | ALREADY SOLVED | LOW | Nadie: RUBIK ya lo resuelve; no se toca |
| 61 | PSC-73 | Adjuntos del proyecto (subir y recuperar archivos) | KEEP EXISTING | ALREADY SOLVED | LOW | Nadie: RUBIK ya lo resuelve; no se toca |
| 62 | PSC-82 | Lista de comprobación de calidad de diseño (design-qa) | KEEP EXISTING | ALREADY SOLVED | LOW | Nadie: RUBIK ya lo resuelve; no se toca |
| 63 | PSC-32 | Revelado constructivo animado con eventos (caída, asentamiento, polvo, final) | KEEP EXISTING | ALREADY SOLVED | LOW | Nadie: RUBIK ya lo resuelve; no se toca |
| 64 | PSC-81 | Lint de arquitectura y detección de ciclos de importación | REFERENCE ONLY | MISSING | LOW | Nadie: solo lectura de patrón |
| 65 | PSC-13 | Estructura (vigas, pilares, rejilla estructural, entramados, cimentación) | REFERENCE ONLY | UNVERIFIED | LOW | Nadie: solo lectura de patrón |
| 66 | PSC-01 | Grafo de escena tipado, registro de nodos y autoría de plugins | REFERENCE ONLY | ALREADY SOLVED | LOW | Nadie: solo lectura de patrón |
| 67 | PSC-55 | Robots y puntos de aparición | REJECT | MISSING | LOW | Nadie: descartada |
| 68 | PSC-84 | Cómputo de entramado y madera (Bones) | REJECT | MISSING | LOW | Nadie: descartada |
| 69 | PSC-46 | Scripts de geometría generados por IA (three.js y Blender bpy a GLB) | REJECT | MISSING | LOW | Nadie: descartada |
| 70 | PSC-47 | Servicios alojados: Architect, servicios hosted, plugin Mint (generación 3D de pago), chat de plugin | REJECT | MISSING | LOW | Nadie: descartada |
| 71 | PSC-54 | Sonidos de interfaz | REJECT | MISSING | LOW | Nadie: descartada |
| 72 | PSC-19 | Biblioteca de materiales PBR nativa | REJECT | ALREADY SOLVED | LOW | Nadie: descartada |

## 6. Qué sigue

1. **Claude, en bucle autónomo:**
   - terminar PSC-50;
   - hacer PSC-57, PSC-58 y PSC-63;
   - corregir los datos de prueba de PSC-36 y PSC-78;
   - actualizar el documento único y este prompt;
   - informar del estado real.
2. **Juanma, después:** decidir entre pasar piedras a producción (y cuáles, en qué orden) o seguir con piedras nuevas de §5.
3. Ninguna piedra se conecta, se pasa a Codex ni se fusiona sin esa decisión.

Bloqueos externos abiertos:
- licencia de bath-space (PSC-27);
- red para Modelizer y YouTube;
- volver a subir el vídeo.
