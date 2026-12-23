# Handoff · Tanda 1 de las piedras de Pascal hacia producción (23/12/2026)

> **Unida el 23/12/2026** con las demás piedras y la candidata en `claude/union-piedras-tanda1`. Este documento describe la rama original; lo que cambia está en `tools/mod-qa/UNION-PIEDRAS-TANDA1.md`.

**Repositorio:** `Juanmaes83/floorplan-3d` · **Rama:** `claude/tanda1-produccion` · **Base:** `master` `74169a16278d45287014cb787bcfa1644cfb5ed1` (Merge #376, 15/12/2026), sin deriva al crear la rama.
**Estado:** INTEGRADO en la rama y VALIDADO en local. **No hay PR, ni fusión, ni despliegue.** Producción sigue congelada hasta que el propietario autorice el SHA exacto.

## Decisiones del propietario aplicadas

| Decisión | Valor | Efecto |
|---|---|---|
| Orden | «Producción por tandas», tanda 1: PSC-50 → PSC-05 → PSC-78 → PSC-36 | Las cuatro piedras de solo lectura (más la escritura acotada de las marcas) |
| Render IA | «Mantener render activo» | El tope global de gasto sigue opcional. Exigirlo apagaría el render en producción: `gpt-image-2.5` no tiene un límite de tokens verificado y respondería 503 `quota-bound-unverified` |
| Contrato | «Incluir 1.13.0» | Campo `mark` (PSC-36) y `sourceUrl` solo http(s) (PSC-50). Compatible hacia atrás, sin migración |
| Valores | «Usar los del laboratorio» | D-PSC05-1..5, D-PSC78-1..5 y D-PSC36-2..4 con el valor actual de cada laboratorio; D-PSC36-1 ya decidida: marcas de las dos formas |

## Commits

| Commit | Árbol | Contenido |
|---|---|---|
| `9d46d5ee2bbea40067a0ad01fd238b2ba912b431` | `8d23c6c9668a3d91cb6cb62b84578b29bc65ec95` | PSC-50 · regla única de mismo sitio en `api/`, visor sin usuario/clave/puerto, freno de fallos por cliente en el render |
| `d247e3fc5263fd497c99587197a495b3d0b28cf3` | `6d87c24bcba28a412f7eb14b9abd108384df5440` | Contrato FloorPlanProjectV1 1.13.0 |
| `60b78f33c82eb3b51524e826babfbc0565e2142d` | `eadf61e28335c31e1b796da9d80bceb35d92db17` | Conexión de PSC-05, PSC-78 y PSC-36 al producto |
| El commit de este documento | — | Handoff y resultados de la regresión |

## Qué hace cada piedra en el producto

| Piedra | Qué hace | Dónde | Archivos |
|---|---|---|---|
| PSC-50 Seguridad | Una sola regla de mismo sitio para todas las funciones de `api/` (antes había cuatro copias que no coincidían). El visor rechaza URL con usuario, clave o puerto. El render frena los fallos de código por cliente (huella SHA-256 de la IP, nunca la IP) además del freno global, con la tabla de clientes acotada a 2000 | Servidor (Vercel Functions) | `api/_same-site.js` (nuevo), `api/_share-auth.js`, `api/assistant.js`, `api/photo-reform.js`, `api/render.js`, `api/view.js` |
| Contrato 1.13.0 | `openings[].mark` opcional; `site.location.source.sourceUrl` solo http(s) desde 1.13.0. Escritor `FloorPlanCore.setOpeningMarks`: sube a 1.13.0 (o de 2.0.0 a 2.1.0) solo si queda alguna marca | Núcleo del proyecto, esquema y edificios | `js/project-core.js`, `js/project-schema.js`, `docs/contracts/FloorPlanProjectV1.schema.json`, `js/building-core.js` |
| PSC-05 Verificación honesta | Informe único: hallazgos agrupados por gravedad, lo NO comprobado dicho, comprobaciones y su estado, «desde la verificación anterior». Nunca dice «cumple» | Archivo → Verificar proyecto | `js/project-verify-core.js`, `js/project-documents-ui.js` |
| PSC-78 Lista de materiales | Por estancia (suelo, paredes, rodapié, carpintería, mobiliario), exterior y peto, totales por material, productos, comprobaciones y CSV. Concuerda con «Cantidades del proyecto» | Archivo → Lista de materiales | `js/material-list-core.js`, `js/project-documents-ui.js` |
| PSC-36 Cuadro de carpintería | Cuadro por tipo o por unidad, mano de las puertas, estancias que comunica, avisos y CSV. «Guardar marcas» las guarda en el proyecto (campo `mark`, un paso de deshacer) y en el mapa del expediente; la lámina las dibuja | Archivo → Cuadro de carpintería; Archivo → Abrir lámina | `js/carpentry-schedule-core.js`, `js/carpentry-marks-core.js`, `js/project-documents-ui.js`, `js/sheet-ui.js`, `js/expediente-core.js`, `index.html` (`FloorPlanApp.applyOpeningMarks`) |

## Hallazgo al conectar (corregido en esta rama)

El acceso de PSC-05 solo miraba puertas y pasos. En el **proyecto de ejemplo del producto** (salón, comedor, cocina y recibidor sin tabiques entre ellos) daba 11 de 13 estancias «sin acceso» y el veredicto decía que 12 avisos impedían usar la vivienda. Ahora un tramo de al menos 600 mm sin muro en pie entre dos estancias cuenta como paso; un muro a demoler no cierra nada. Resultado en el ejemplo: ninguna estancia sin acceso; queda un único aviso grave real (la puerta del baño de invitados choca con el mueble de baño a unos 6°, hallazgo de la revisión de distribución que ya existía). Prueba: `tests/psc05-verify.test.cjs`, «planta abierta».

## Los diez puntos (protocolo §4.1)

1. **Capacidad.** Seguridad de `api/` (PSC-50); contrato 1.13.0; tres documentos del proyecto: verificación honesta (PSC-05), lista de materiales (PSC-78) y cuadro de carpintería con marcas estables (PSC-36).
2. **Destino.** Editor, menú «Archivo» (el mismo que «Abrir lámina»); la lámina; el expediente (núcleo); las funciones `api/` de Vercel.
3. **Acceso.** Abrir un proyecto → «Archivo» → «Verificar proyecto», «Lista de materiales» o «Cuadro de carpintería». En el cuadro, «Guardar marcas en el proyecto»; después «Archivo» → «Abrir lámina» muestra las marcas. «Deshacer» las quita. PSC-50 no tiene interfaz: el disparador es cada petición a `api/` (render, asistente, foto-reforma, compartir, visor); consumidores y resultados en `tests/psc50-security.test.cjs`.
4. **Visibilidad.** Visible: los tres documentos y las marcas en la lámina. Automático: la regla de mismo sitio y el freno por cliente. Interno: el mapa en el expediente (el núcleo está listo; el producto no tiene todavía botón de exportar expediente).
5. **Reutilización.** Validador estricto `FloorPlanCore`, avisos W1–W4 `FloorPlanTracing`, referencias `FloorPlanValidation`, `FloorPlanLayoutReview`, `FloorPlanQuantities`, `FloorPlanFinishTakeoff`, vínculos de catálogo CAT-03, `FloorPlanCore.geometry`, el `commit()` del editor (validación, deshacer y guardado), `FloorPlanDisplayName`/`roomDisplay` para todo nombre visible, el almacén y el diario del expediente. Ningún motor nuevo.
6. **Experiencia.** Diálogos modales con título enfocado, Escape y «Cerrar», foco devuelto al cerrar; caben en 390 px (tablas con desplazamiento horizontal); el acceso al Asistente va en flujo al final y no tapa los botones (`data-assistant-inline`). Nada se escribe sin pulsar «Guardar marcas»; si el proyecto no admite el cambio, `commit()` lo deshace y lo dice. Textos de la interfaz en español e inglés; sin chino visible en ES/EN.
7. **Condiciones.** Sin dependencias nuevas, sin red, sin gasto, sin variables de entorno nuevas. El render sigue activo; el tope global de gasto sigue opcional. Un proyecto pasa a 1.13.0 solo cuando se guardan marcas.
8. **Validación.** Ver «Pruebas». Accesibilidad: diálogos nativos, cabeceras de tabla con `scope`, Escape probado. Seguridad: PSC-50 con pruebas adversarias (orígenes, URL del visor, freno por cliente). Regresión: suite completa sin navegador y partición bloqueante del navegador.
9. **Evidencia.** Capturas revisadas a ojo (sin chino) en [`docs/qa/tanda1-produccion/`](../qa/tanda1-produccion/): verificar ES y EN, lista de materiales, cuadro de carpintería en 1440 y en 390, y lámina con marcas. Entorno: servidor local de la rama, Chromium 1440×900 y 390×844, proyecto de ejemplo.
10. **Production.** Pendiente de autorización: PR (borrador), fusión del SHA exacto y despliegue. Variables de Vercel sin cambios. Verificación en producción por hacer tras el despliegue.

## Coordinación con otras ramas

La PR #384 de Codex (borrador, Fase 7) y la #378 modifican `js/perla-entregar-ui.js`, `js/dxf-export.js`, `js/quantity-schedule-ui.js`, `js/capability-registry.js`, `js/professional-workspace-ui.js` y `tests/regression-partitions.json`. **Esta rama no toca ninguno de esos archivos.** Por eso:
- los tres documentos están en «Archivo» y no todavía en el catálogo de «Entregar»;
- las marcas no van todavía al DXF ni a los cuadros de cantidades;
- el registro de capacidades no los lista;
- el CI de la tanda va en un flujo propio (`.github/workflows/tanda1-produccion.yml`) y no en el manifiesto de regresión.

En `index.html` solo hay dos inserciones, lejos de los tramos que cambian las PR abiertas: el método `applyOpeningMarks` y las etiquetas de los nuevos scripts.

## Límites declarados

- Los mensajes que generan los núcleos (hallazgos, partidas, notas) están en español; en inglés la interfaz lo dice. En chino la interfaz se muestra en inglés, porque no se escribe chino literal en el código.
- Expediente: un expediente **con** marcas no lo puede leer una versión anterior de RUBIK, que lo rechaza entero sin escribir nada. Sin marcas, el archivo y su `contentId` son los de antes. El almacén `rubik-carpentry-marks-v1` no está entre las claves de la autoridad F0.2 (`js/persistence-store.js`, hoy solo activa en su origen de prueba); al activarla habrá que añadirlo.
- Paso abierto (PSC-05): umbral de 600 mm y un muro curvo se aproxima por su cuerda; no mide anchura útil ni muebles en el camino (se dice en «No comprobado»).
- PSC-50: un código de render corto no se bloquea, solo se avisa una vez en el registro, porque no se conoce la longitud del código de producción.
- Lista de materiales: unificar y retirar materiales existen en el núcleo, sin botón; escribir el proyecto queda para la tanda 2 (PSC-41).
- Observación ajena a este corte: en inglés, el panel lateral del ejemplo muestra el importe del suelo con el símbolo «¥» (preexistente en master).

## Pruebas

Ejecutadas en local sobre el árbol `eadf61e2` (commit `60b78f33`), Node con Chromium de Playwright, 23/12/2026:

| Conjunto | Resultado |
|---|---|
| Suite sin navegador (214 archivos `tests/*.test.cjs`) | 1983 pruebas · 1980 pasan · 0 fallan · 3 omitidas (preexistentes) |
| `tests/browser.test.cjs` + guarda de cobertura | 40/40 |
| Partición bloqueante del navegador (`check-browser-test-coverage.cjs --list blocking`, 60 archivos, uno por proceso) | 60/60 archivos en verde · 289 pruebas pasan · 0 fallan. `tour-recorder` omite sus 4 pruebas sin `THREE_LOCAL_DIR` (3D local) |
| Nuevas de la tanda | `psc50-security` 8 · `contract-1-13` 5 · `psc05-verify` 14 · `psc78-material-list` + `psc36-carpentry` · `psc36-carpentry-marks` 20 · `tanda1-documents.browser` 4/4 |
| Guarda sin chino, lámina, escala de lámina y expediente en navegador | 24/24 |

Pendiente: el CI de GitHub sobre la rama (se ejecuta al abrir la PR en borrador) y la Preview de Vercel de esa PR. Navegadores Firefox y WebKit: no ejecutados.

## Siguiente acción

Pedir al propietario autorización para abrir la PR en borrador de `claude/tanda1-produccion` contra `master`. Sin fusión ni despliegue hasta su autorización sobre el SHA exacto.
