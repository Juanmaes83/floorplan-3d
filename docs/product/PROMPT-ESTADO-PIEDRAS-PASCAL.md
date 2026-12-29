# Prompt de relevo · Auditoría de Pascal Editor y estado real de las piedras

> **Copia del 29/12/2026** desde `claude/sculpt-datos-prueba` (`87c4c7c1`). Es la foto de los laboratorios al 23/12. Desde entonces PSC-03, 05, 36, 37, 50, 59 y 78 están en `claude/union-piedras-tanda1`: donde diga que nada está conectado, vale [PIEDRAS-INTEGRACION](../../tools/mod-qa/PIEDRAS-INTEGRACION.md).


> Copia este texto entero en una sesión nueva (o dáselo a otro agente) para retomar el trabajo sin perder contexto. Fecha de corte: 23/12/2026. Repositorio: `Juanmaes83/floorplan-3d`. Punta de la pila: rama `claude/sculpt-datos-prueba`.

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
| **Versión vigente** del documento y del registro, con el avance de cada laboratorio | punta de la pila de ramas (§4): `docs/product/PIEDRAS-PASCAL-EDITOR.md` | rama `claude/sculpt-datos-prueba` (la punta de la pila) |
| Registro máquina de las 86 piedras (factores V/I/D/T/L, estado en RUBIK, siguiente paso) | `docs/product/evidence/sculpt-pascal-2026-12-22/piedras.json` | idem |
| Manifiesto de fuentes (366 rutas del donante) y prueba base (26 772 pruebas, 0 fallos atribuidos) | `docs/product/evidence/sculpt-pascal-2026-12-22/source-manifest.json` y `baseline.md` | idem |
| Verificador de fuentes | `scripts/sculpt/verify-donor-manifest.py` | idem |
| Auditoría de octubre (P1–P11) | `docs/proposals/PASCAL-RUBIK-INTEGRATION-ROADMAP.md` §7 | master |
| Este prompt | `docs/product/PROMPT-ESTADO-PIEDRAS-PASCAL.md` | punta de la pila: rama `claude/sculpt-datos-prueba` |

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

Las ramas forman una **pila**: cada una parte de la anterior, así que la última (`claude/sculpt-datos-prueba`) contiene todas. Ninguna está conectada al producto ni fusionada.

**«Depende de Claude»** es trabajo de agente que se puede hacer sin preguntar. **«No depende de Claude»** son decisiones o permisos de Juanma.

| Piedra | Qué es y qué hace | Rama | Commit | Estado | Depende de Claude | No depende de Claude (Juanma) |
|---|---|---|---|---|---|---|
| **PSC-36** Cuadro de carpintería | Numera puertas y ventanas (P-01, V-01…), dibuja sus marcas en el plano y genera el cuadro con medidas, giro y estancias. Guarda las marcas de dos formas: campo `mark` opcional (contrato 1.13.0 propuesto) y mapa en el expediente | `claude/sculpt-psc36-carpinteria` | `764857eba6f941515664c3d060a232399ce07356` y `0bac87aabcf7b2549d14c8669dd38b2dfc99c789`; dato corregido en `7a6f34ebf146bbc8a3160237e70f8936ebe69f5c` | Terminada en laboratorio | Nada | Aprobar el contrato 1.13.0 o usar solo el mapa del expediente; cuándo conectarla |
| **PSC-43** Señalar y preguntar | Se señala un punto del plano o del 3D y se pregunta; queda una chincheta con estado y la respuesta llega como propuesta que solo cambia el proyecto al confirmar. Asistente simulado, sin coste | `claude/sculpt-psc43-senalar` | `3113e508b802665a37580b6f77d563e888c7a4a1` | Terminada en laboratorio | Nada | D-PSC43-1..4 (asistente real o local, imagen, quién señala, cuándo conectar) |
| **PSC-59** Cotas motrices | Se escribe una medida y los muros se mueven; resuelve tabiques compartidos que hoy `room-layout.resize` rechaza | `claude/sculpt-psc59-cotas` | `b8be4f832eb8d21102bcff6d25ec14378b70cb02` | Terminada en laboratorio | Nada | D-PSC59-1..4 (muros estructurales, lado por defecto, mínimos, cuándo conectar) |
| **PSC-78** Lista de materiales (base FF&E) | Lista por estancia de suelo, paredes, rodapié, carpintería y productos de catálogo, que cuadra con `FloorPlanQuantities`. Hallazgo: el material del peto no llega a `rubik-materiales.json` ni al moodboard | `claude/sculpt-psc78-materiales` | `7ca537ae47dbc3da2f66764673036cb16b747856`; dato corregido en `7a6f34ebf146bbc8a3160237e70f8936ebe69f5c` | Terminada en laboratorio | Nada | D-PSC78-1..5 |
| **PSC-05** Verificación honesta | Un único informe agrupado que dice qué comprobó, qué no comprobó y distingue «resuelto» de «ya no se comprueba» | `claude/sculpt-psc05-verificacion` | `95e8df69c431e950b48687a0143ae7be696705c9` | Terminada en laboratorio | Nada | D-PSC05-1..5 |
| **PSC-03** Estancias desde los muros | Deduce estancias de la red de muros como propuesta revisable (ajustar, partir, unir, crear) conservando identidad, muebles y fase de obra. Hallazgo: partir no reparte los muebles ligados | `claude/sculpt-psc03-espacios` | `6a1178dbac38f16956947a2c0651e39dd91fcfe2` | Terminada en laboratorio | Nada | D-PSC03-1..5 |
| **PSC-08** Tipos de muro por capas | Tipos de muro con capas (extensión opcional, sin cambiar el contrato), lado exterior por las estancias, medición por capa y comparación con el presupuesto. Hallazgo: la pintura cuenta la cara exterior de las fachadas | `claude/sculpt-psc08-tipos-muro` | `45e38fecf85f43aec42d01cab457e81894e6240f` | Terminada en laboratorio | Nada | D-PSC08-1..5 |
| **PSC-37** IFC de ida y vuelta | Exporta IFC4 determinista con GUID estables (estancias, puertas y ventanas con geometría, fase de obra) y lo reimporta: 33 de 33 GUID conservados; IfcOpenShell sin errores. Hallazgo: la exportación de la Fase 5 cambia los GUID en cada exportación y el importador inventa el giro de las puertas | `claude/sculpt-psc37-ifc` | `ca30689ef1fd43b2b599992208a1a37698ef77e3` | Terminada en laboratorio | Nada | D-PSC37-1..5 y D-PSC-1 (a quién y cuándo se encarga el hallazgo IFC) |
| **PSC-41** Escritura protegida del asistente | Lote atómico con 9 guardas ordenadas y 23 códigos de rechazo que reutilizan las reglas del producto; vista previa, confirmación por una persona, deshacer exacto y puntos de control. Hallazgo: el contrato acepta dos huecos solapados en el mismo muro | `claude/sculpt-psc41-guardas` | `e8cb070c05412720971e89dd96323de4a6d4d9fa` | Terminada en laboratorio | Nada | D-PSC41-1..5 |
| **PSC-50** Lecciones de seguridad | Revisión dirigida de `api/` y del cargador de modelos contra el código real: 28 casos, 21 protegidos, 6 hallazgos (2 de gravedad media en el render IA, ninguno alto) y 1 que depende de la plataforma | `claude/sculpt-psc50-seguridad` | `8ef2df9f1731e943577d96766fb8302948dbf4e2` | Terminada en laboratorio | Nada | D-PSC50-1..5 (tope global del render, bloqueo por cliente, regla de origen, URL de la ubicación, cuándo corregir) |
| **PSC-57** Mover estancias con sus muros | Arrastrar una estancia mueve sus muros compartidos con «Desplazar muro» (M08) y se lleva sus huecos y muebles; propone, valida y nunca escribe sin confirmar. Hallazgo: M08 y el contrato aceptan un tabique que termina dentro de una puerta | `claude/sculpt-psc57-mover-estancias` | `79c4d5da88b1b623eb859c28b922b9df90da082d`; datos depurados en `7a6f34ebf146bbc8a3160237e70f8936ebe69f5c` | Terminada en laboratorio | Nada | D-PSC57-1..5 |
| **PSC-58** Dividir estancias y planta abierta | Parte una estancia con un separador sin muro (cocina-salón) o con un tabique nuevo, y lo deshace; el separador vive en una extensión válida, sin cambiar el contrato. Hallazgo: M08 deja el separador desfasado (el laboratorio lo detecta y lo recoloca) | `claude/sculpt-psc58-dividir` | `8312370c9a4c9734c13a5a8957b8379faec2e9d9` | Terminada en laboratorio | Nada | D-PSC58-1..5 (separador en extensión o en el contrato; aviso W2 del editor en las zonas) |
| **PSC-63** Objetos en pared, techo o encimera | Coloca un objeto sobre una pared, colgado del techo o sobre la tapa de un mueble, con la altura deducida del soporte y comprobación en altura. **Corrige el registro:** `elevationMm` ya existe en el contrato; no hace falta cambiarlo. Hallazgos: el 3D del televisor y del aire acondicionado suma su altura propia; la revisión de distribución no mira la altura y por eso PSC-41 bloquea un televisor sobre su mueble | `claude/sculpt-psc63-anclar` | `a4081746833a0817a4b63edbc15ad27f90d9b34d` | Terminada en laboratorio | Nada | D-PSC63-1..5 |
| **PSC-27** Sanitarios paramétricos (bath-space) | Inodoro, lavabo, ducha, mampara y bañera paramétricos | — | — | **Bloqueada por licencia** | Nada: no se toca | Pedir el LICENSE al autor o descartarla (D-PSC-4) |

**Resumen:** 13 terminadas en laboratorio y 1 bloqueada por licencia (PSC-27). Los dos datos de prueba que faltaban (PSC-36 y PSC-78) y los enlaces de catálogo huérfanos del piso de PSC-57 están corregidos en `7a6f34ebf146bbc8a3160237e70f8936ebe69f5c`. **Ninguna está en producción ni conectada.**

Pruebas en la punta de la pila (23/12/2026): las 211 pruebas de los 13 laboratorios pasan, núcleo y navegador (escritorio y móvil). Prueba de mutaciones en los laboratorios de esta tanda: PSC-57 16 de 16, PSC-58 26 de 26 y PSC-63 23 de 23.

Cómo comprobar una piedra:

```bash
git fetch origin claude/sculpt-datos-prueba
```

```bash
node --test labs/sculpt/psc-63/tests/core.test.cjs
```

```bash
node --test labs/sculpt/psc-63/tests/lab.browser.test.cjs
```

Cada laboratorio tiene su `README.md` con qué hace, decisiones pendientes, hallazgos y cómo se conectaría.

## 5. Cómo aplicarlas: dónde, por qué y en qué orden

**Cómo se aplica cualquier piedra** (solo con orden expresa y un SHA aprobado):
1. El núcleo del laboratorio (`labs/sculpt/psc-XX/src/*-core.js`) pasa a `js/` sin cambiar su comportamiento.
2. Sus pruebas pasan a `tests/` y a la CI; se retira su prueba de aislamiento.
3. Se añade la superficie de interfaz indicada abajo, con su prueba de navegador y la guarda de idioma.
4. Una PR productiva por piedra o por tanda, con su Preview, revisión humana y fusión autorizada.

**Regla de orden:** primero lo que solo lee el proyecto y protege el negocio; después lo que escribe, siempre detrás de PSC-41; al final lo que cambia el contrato o depende de terceros.

### Tanda 1 · Solo leen el proyecto; riesgo bajo

| Orden | Piedra | Dónde entra en el producto | Por qué (negocio) | Antes hace falta |
|---:|---|---|---|---|
| 1 | PSC-50 Seguridad | `api/view.js`, una regla de origen común en `api/`, `api/render.js` y, en el contrato, `sourceUrl` de la ubicación | El render IA es gasto real: hoy dos instancias permiten el doble del tope y cualquiera puede bloquear el render de todos durante una hora | D-PSC50-1..5 |
| 2 | PSC-05 Verificación honesta | Un informe único antes de Entregar, sobre las comprobaciones que ya existen | El cliente recibe un proyecto con lo comprobado y lo no comprobado dicho claro; se evita entregar una puerta que no abre | D-PSC05-1..5 |
| 3 | PSC-78 Lista de materiales | Entregar y el presupuesto, sobre `FloorPlanQuantities` | Base del libro FF&E y del presupuesto por estancia; además, el peto hoy se queda fuera de `rubik-materiales.json` | D-PSC78-1..5 |
| 4 | PSC-36 Cuadro de carpintería | Hoja del plano (`js/sheet-ui.js`), cuadros de cantidades, DXF y expediente | Documento que pide cualquier proyecto de obra; con el mapa del expediente no exige tocar el contrato | Elegir el campo `mark` (contrato 1.13.0) o solo el mapa |

### Tanda 2 · Escriben el proyecto; todas pasan por PSC-41

| Orden | Piedra | Dónde entra en el producto | Por qué (negocio) | Antes hace falta |
|---:|---|---|---|---|
| 5 | PSC-41 Escritura protegida | Bajo el asistente y bajo toda herramienta que escriba | Es la condición para que nada, ni el asistente ni una herramienta, cambie el proyecto sin vista previa, confirmación y deshacer | D-PSC41-1..5 |
| 6 | PSC-59 Cotas motrices | Cotas del plano en Diseñar, generalizando `js/room-layout.js` | Escribir una medida y que la vivienda se ajuste, también con tabiques compartidos, es lo que más tiempo ahorra al dibujar | D-PSC59-1..4 |
| 7 | PSC-57 Mover estancias | Diseñar, sobre «Desplazar muro» (M08) | Reorganizar la planta arrastrando estancias en lugar de muro a muro | D-PSC57-1..5; aviso de tabique que termina dentro de una puerta |
| 8 | PSC-63 Colocar sobre superficies | Amueblar: soporte pared, techo o mueble; el 3D ya lee `elevationMm` | Televisores, espejos, cuadros y lámparas a su altura real en el 3D y en las entregas | D-PSC63-2 (3D del televisor y del aire acondicionado) y D-PSC63-3 (revisión con altura), o PSC-41 seguirá bloqueando colocaciones correctas |
| 9 | PSC-58 Dividir estancias | Diseñar: separador sin muro o tabique nuevo | Plantas abiertas (salón-comedor, cocina abierta) medidas por zonas | D-PSC58-1..5; que el editor no avise W2 en las zonas de un separador |
| 10 | PSC-03 Estancias desde los muros | Al terminar un trazado o una importación, y como propuesta del asistente | Menos trabajo tras importar un plano: las estancias salen de los muros | D-PSC03-1..5 |
| 11 | PSC-43 Señalar y preguntar | Plano de Diseñar, panel del asistente y observaciones del cliente en Entregar | Conversación concreta sobre un punto del plano, para el equipo y para el cliente | D-PSC43-1 (asistente real, con coste por pregunta, o respuestas locales) |

### Tanda 3 · Contrato, intercambio con terceros o cambio de medición

| Orden | Piedra | Dónde entra en el producto | Por qué (negocio) | Antes hace falta |
|---:|---|---|---|---|
| 12 | PSC-08 Tipos de muro por capas | Panel del muro, medición y presupuesto, importación de planos | Medir y presupuestar por capa (ladrillo, aislante, yeso, pintura) | D-PSC08-1..5; cambia cifras del presupuesto actual (la pintura de fachada) |
| 13 | PSC-37 IFC de ida y vuelta | Entregar (exportación) y subida de planos (importación) | Intercambio con arquitectos e ingenierías sin perder identidades | D-PSC-1 y D-PSC37-1..5; la exportación de la Fase 5 tiene su propio hallazgo |

### Defectos del producto encontrados por los laboratorios

Son defectos de RUBIK, no de las piedras. Se pueden corregir aunque no se conecte ninguna piedra, cada uno con su orden:
- **IFC (Fase 5):** la exportación cambia los GUID en cada exportación y el importador inventa el giro de las puertas (PSC-37).
- **Contrato:** acepta dos huecos solapados en el mismo muro (PSC-41) y un tabique que termina dentro de una puerta (PSC-57).
- **3D:** el televisor y el aire acondicionado suman su altura propia a `elevationMm` (PSC-63; por lectura de código, no ejecutado en 3D). Hoy no se ve, porque ningún control escribe `elevationMm`.
- **Revisión de distribución:** no mira la altura y da por solape lo que está colgado encima de un mueble (PSC-63).
- **Materiales:** el material del peto no llega a `rubik-materiales.json` ni al moodboard (PSC-78).
- **Medición:** la pintura cuenta la cara exterior de las fachadas (PSC-08).
- **Seguridad:** los 6 hallazgos de PSC-50.

## 6. El resto de piedras (72) en orden de importancia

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

## 7. Qué sigue

1. **Hecho en este bucle:**
   - PSC-50, PSC-57, PSC-58 y PSC-63 terminadas y publicadas;
   - datos de prueba de PSC-36 y PSC-78 corregidos, y el piso de PSC-57 sin enlaces huérfanos;
   - documento único, registro y este prompt actualizados.
2. **Juanma decide:**
   - (a) pasar piedras a producción: cuáles y en qué orden (propuesta en §5);
   - (b) seguir con piedras nuevas de §6;
   - (c) corregir primero los defectos del producto de §5, que no dependen de conectar ninguna piedra.
3. Ninguna piedra se conecta, se pasa a Codex ni se fusiona sin esa decisión.

Bloqueos externos abiertos:
- licencia de bath-space (PSC-27);
- red para Modelizer y YouTube;
- volver a subir el vídeo.
