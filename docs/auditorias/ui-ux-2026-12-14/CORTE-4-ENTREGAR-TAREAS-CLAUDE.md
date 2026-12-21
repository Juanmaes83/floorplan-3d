# Auditoría UI-UX 14/12/2026 · Corte 4 · «Entregar ordenado por tareas» (Claude Code)

**Puntos cubiertos: 10 y 11.** Codex supervisa la integración y Juanma valida la experiencia.

## Punto de partida

| | |
|---|---|
| Repositorio | `Juanmaes83/floorplan-3d` |
| Rama | `claude/auditoria-uiux-1214` · PR borrador #378 (base `master`, apilada sobre #376) |
| Base de este corte | corte 3b cerrado en `e7ca01f`; trabajo en curso de la sesión anterior en `b08cbe96b263ba79b1f2cdee6cae973a500b0da5` (aplicado, sin validar) |
| Fuentes | AGENTS.md; `RELEVO-CORTES-4-A-7.md`; informes de los cortes 1, 2, 3 y 7 de esta carpeta |

## Diagnóstico (antes)

- Entregar agrupaba las fichas por **tipo de documento** («Documentación», «La vivienda, para tu cliente», «Seguimiento del proyecto»), no por lo que el profesional tiene que hacer. El presupuesto (S1) estaba en «Seguimiento» y el archivo para el cliente (P7), mezclado con las piezas de la propuesta.
- Las alternativas de reforma A/B/C solo eran accesibles desde dentro del Material board (P5): no tenían ficha propia ni estado.
- Ningún grupo decía qué hacer a continuación.

## Cambios

| Archivo | Cambio |
|---|---|
| `js/professional-workspace-ui.js` | El índice de Entregar se ordena en cuatro tareas: **Documentar el estado actual** (D1, D2, S1, D4, D3), **Presentar la propuesta** (P1, P2, R1, P5, P3, P8, P9, P12, P11, P4, P6), **Comparar y pedir una decisión** (B6, P10, S2) y **Preparar la entrega final** (P7, D5). Las herramientas (T1, T2, P13) quedan aparte. Las claves internas de grupo se conservan, porque otros módulos insertan fichas por ellas. Filtros: Todo / Estado actual / Propuesta / Decisión / Entrega final / Herramientas. Ficha nueva **B6 «Alternativas de reforma A/B/C»** con dos accesos (`renovation-alternatives`, `renovation-compare`) y portada propia: el estado actual real y los huecos A, B y C. D3 cierra la primera tarea, así que la ficha que ocupa la fila entera lleva su portada real y no un marcador vacío. |
| `js/perla-entregar-ui.js` | Subtítulo «Recibe: …» en cada tarea. Botón **«Siguiente: ‹ficha› · código»**: lleva el foco a la acción principal de la ficha pendiente y la hace visible, **sin ejecutarla** ni abrir ningún diálogo. Regla: la primera ficha que falta y, si no hay, la primera que se prepara. «Requiere la vista 3D abierta» (P8, P9, T1) es una condición del momento y cuenta como «se prepara». Una ficha «lista» con huecos en su lista de piezas (P7 sin vistas) no se da por lista. P8 y P9 usan su nombre corto traducido, porque su título viene del módulo BPDP, que solo existe en español. Textos de B6 (qué es, qué recibe el cliente). |
| `css/perla-entregar.css` | Estilo del botón «Siguiente» (con foco visible de 3 px) y de la portada A/B/C de B6. En pantallas de menos de 600 px, «Recibe: …» y «Siguiente» pasan a su propia línea; antes el subtítulo quedaba en una columna estrecha. |
| `tests/auditoria-1214-entregar.browser.test.cjs` | Nueva, con 10 casos (ver «Pruebas»). |
| `tests/regression-partitions.json` | Registrada en el fragmento `entregar-accesos`, con su clasificación. |
| `tests/professional-workspace.browser.test.cjs`, `tests/bpdp-routes.browser.test.cjs` | Ajustadas a los nombres nuevos de las regiones y del filtro (de la sesión anterior). |

Correcciones hechas al validar lo que estaba en curso:
1. Proyecto vacío: «Preparar la entrega final» decía «Todo listo en esta tarea» con un P7 sin vistas ni superficies. Ahora apunta a P7, como pendiente.
2. «Siguiente» en «Presentar la propuesta» mandaba a P8 solo porque la vista 3D estaba cerrada. Ahora apunta a la primera pieza que falta de verdad (en el ejemplo, P4 «Evolución de obra»).
3. En inglés, «Siguiente» mostraba «Blueprint 3D · planta, cotas, alzados y secciones». Ahora dice «Blueprint 3D» / «Exploded 3D».
4. Con el nuevo orden, D4 (sin imagen) quedaba sola a todo el ancho con una portada vacía. Ahora cierra la tarea D3, con su portada real.
5. B6 reutilizaba la portada de P5. Recortada, se leía «emplo» y nombres de materiales en español también en inglés. Ahora tiene su propia portada, sin texto incrustado.

## Verificación ruta a ruta

Sonda `sondas-corte-4/rutas-entregar.cjs`: pulsa cada ruta de Entregar en un contexto nuevo y anota si abre un diálogo, descarga algo, cambia de área o muestra un estado, y si hay errores de página. Resultados en `sondas-corte-4/resultado-rutas-{ejemplo,vacio}.jsonl`.

| Modo | Rutas | Errores de página | Sin rastro para la sonda |
|---|---|---|---|
| ejemplo | 32 | 0 | 3: `images`, `client-view`, `studio-profile` |
| vacío | 31 | 0 | 2: `images`, `studio-profile` |

Las tres sin rastro se comprobaron aparte:
- `images` cambia la pantalla de Entregar a «Generar imágenes» y no abre diálogo.
- `client-view` abre la vista previa del cliente con el aviso «Vista previa abierta. No se ha publicado nada.»; ese aviso lo exige la prueba nueva.
- `studio-profile` es el desplegable «Firmar con»: un clic no cambia nada.

El resto abre su diálogo (ficha, lámina, dossier, dossier económico, presentación, Render, Material board, A/B/C, películas, gestos, plan de obra, observaciones, revisión de reforma, enlace, E3, proyectos, marca), descarga el HTML del cliente (`client-file`) o lleva a su área (Presupuestar, Mi estudio, Diseñar).

## Pruebas

`tests/auditoria-1214-entregar.browser.test.cjs` (Chromium):

1–4. Orden y títulos de las cinco regiones, «Recibe:», «Siguiente» con código propio, contenido de cada tarea, filtros (con «Decisión» solo queda la tercera tarea; «Todo» las devuelve), sin chino visible, sin desbordamiento horizontal y sin cambios en el modelo. ES/EN × escritorio/móvil.
5–6. «Siguiente» de las cuatro tareas con ratón (escritorio) y toque (móvil): el foco queda en la ficha indicada, a la vista, sin abrir diálogos y sin salir de Entregar. Con teclado, Intro sobre «Siguiente» de la entrega final lleva el foco a P7, con anillo visible.
7–8. B6 en ES y EN, en tres estados:
   - Vacía: «Necesita opciones A/B/C», estado «Requiere». «Comparar revisiones» explica que faltan dos revisiones guardadas.
   - Con opciones, creadas con «Crear opciones A, B y C» del Material board: «3 opciones listas · A, B, C», estado «Listo», y la tarea avanza a la ficha siguiente.
   - Con una revisión guardada (se abre la opción A y se guarda su revisión): sigue lista.
9. P7 distingue sus tres medios:
   - «Descargar archivo para el cliente» descarga un `.html` y muestra el tamaño y la versión.
   - «Publicar enlace para el cliente» abre su diálogo con el código vacío y no publica.
   - «Ver como cliente» abre una vista previa que dice «No se ha publicado nada».
   - Ningún medio contacta con servicios externos.
10. Proyecto vacío: la primera tarea apunta a D1, la de decisión a B6 y la entrega final a P7 como pendiente; P8 y P9 no cuentan como pieza que falta.

Resultados (Chromium 158, local, sobre el árbol de este commit):

| Prueba | Resultado | Árbol |
|---|---|---|
| `auditoria-1214-entregar` (nueva) | 10/10 | final |
| `professional-workspace` (regiones con los nombres nuevos) | 17/17 | final |
| `entregar-accesos` | 5/5 | final |
| `bpdp-routes` (filtro «Estado actual»; servidor en el puerto 43987) | 2/2 | final |
| `perla-semaforo` | 2/2 | final |
| `auditoria-1214-perla` (corte 2) | 10/10 | final |
| `anchored-comments` | 1/1 | final |
| `no-chinese-display` (guarda ES/EN) | 7/7 | final |
| `moodboard` (A/B/C, revisiones) | 13/13 | final |
| `auditoria-1214-rutas` (corte 1) | 10/10 | intermedio¹ |
| `auditoria-1214-fases` (corte 3) | 10/10 | intermedio¹ |
| `home-catalogo` | 4/4 | intermedio¹ |
| `bpdp-candidate` | 12/12 | intermedio¹ |
| `scene-export` | 8/8 | intermedio¹ |
| `fot01-casos` | 2/2 | intermedio¹ |
| `gesture-lab` | 19/19 | intermedio¹ |
| `movil-revision` | 13/13 | intermedio¹ |
| `site-visit` | 23/23 | intermedio¹ |

¹ «Intermedio»: ya con las cuatro tareas, B6, «Siguiente» y su regla corregida, pero antes de tres ajustes de maquetación de Entregar: D3 al final de la primera tarea, la portada propia de B6 y el CSS de móvil. Esos ajustes solo tocan el índice de Entregar, y las suites que lo recorren se repitieron sobre el árbol final (filas marcadas «final»).

`node scripts/qa/check-browser-test-coverage.cjs`: 258 archivos de prueba de navegador · 136 en el manifiesto · 0 sin cubrir.

## Capturas

En `capturas-corte-4/`, revisadas una a una: sin chino visible y sin textos en español en las capturas EN, sin excepciones tras la decisión 2.
- `antes-{documentation,coordination}-{es,en}-{escritorio,movil}.png`: estado del corte 3b («Documentación», «Seguimiento del proyecto»).
- `despues-{documentation,coordination,final}-{es,en}-{escritorio,movil}.png`: las cuatro tareas con «Recibe:» y «Siguiente», B6 con su portada y la tarea final.
- La prueba genera además capturas propias con `QA_SHOTS=<dir>` (filtro «Decisión», B6 con revisión, proyecto vacío).

Script de capturas: `sondas-corte-4/capturas-antes-despues.cjs <raíz> <salida> <prefijo>`.

## Decisiones de Juanma (14/12/2026), aplicadas

1. **Estado de P7: SÍ.** La ficha ya no dice «Listo para enviar» si le faltan piezas. Nombra las que faltan («Faltan: vistas, plano firmado… · se puede enviar sin ellas» / «Missing: views… · it can be sent without them») con el tono «Se prepara». Solo con vistas, plano firmado, superficies y orientación dice «Listo para enviar · sin servidor». Cambio en `js/professional-workspace-ui.js`. Prueba: `auditoria-1214-entregar`, en ES y EN, escritorio y móvil.
2. **Fichas BPDP en inglés: SÍ.** `bpdp/runtime/entregar.js` traduce al inglés el título, la descripción, el estado y los botones (`Blueprint 3D · plan, dimensions, elevations and sections`, `Exploded 3D · how it comes apart and goes together`, `Open the 3D view`, `Preview sheet`, `Prepare video`…). El español sigue siendo el texto de siempre, byte a byte. Prueba: títulos exactos en ES y en EN, sin rastro de español en estado y botones en EN.
3. **Subgrupo plegable en «Presentar la propuesta»: NO.** Se mantiene la lista de 11 fichas tal como está.

Capturas revisadas: `capturas-corte-4/decisiones-{p7-es-escritorio,p7-en-movil,p8-es-escritorio,p8-en-escritorio}.png`.

## Tabla 1–12

| Punto | Estado tras el corte 4 |
|---|---|
| 1 · Jerarquía vino | Corte 2 (hecho) |
| 2 · Rutas de la banda | Corte 3 (hecho) |
| 3 · Variantes frente a A/B/C | Corte 1 y 3. Ahora además A/B/C tiene ficha propia (B6) en Entregar |
| 4 · Blueprint/Despiece | Corte 1 (verificado). Ahora también en inglés (decisión 2) |
| 5 · «Las herramientas de cada fase» | Corte 3 (hecho) |
| 6 · Hero | Corte 2 (hecho) |
| 7 · Visita por estado | Corte 2 (hecho) |
| 8 · Nota de voz | Pendiente, corte 6 (necesita dispositivo físico) |
| 9 · Salto editorial | Registrado en el histórico; no es funcionalidad |
| 10 · P7 y rutas de Entregar | **Hecho.** Las 32 rutas del ejemplo y las 31 del proyecto vacío, verificadas una a una, sin errores. P7 distingue HTML, vista del cliente y enlace, con prueba, y nombra las piezas que faltan (decisión 1) |
| 11 · Entregar por tareas | **Hecho.** Cuatro tareas con «Recibe:» y «Siguiente», ficha B6 y filtros por tarea; ES/EN, escritorio y móvil, teclado y toque; vacío, borrador y revisión lista |
| 12 · Espacio de edición por estancia | Pendiente, corte 5 |

## Límites

- Solo Chromium. Firefox y WebKit no se han probado en este corte.
- Móvil emulado (390×844 con toque); sin dispositivo físico.
- Algunas suites necesitan `CHROME` con la ruta de Chromium (por ejemplo, anchored-comments) o el servidor de `bpdp-browser.yml` en el puerto 43987 (bpdp-routes). Se ejecutaron así en local.
- Sin fusión, promoción, activación, despliegue, gasto ni contacto con clientes.

## Siguiente acción

Corte 5 (punto 12): espacio visual de edición de estancias, sobre `js/site-visit-notes.js` `products()` y `css/site-visit.css`.
