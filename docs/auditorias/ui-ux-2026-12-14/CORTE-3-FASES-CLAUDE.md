# Auditoría UI-UX 14/12/2026 · Corte 3 · «Las herramientas de cada fase» (Claude Code)

**Puntos cubiertos: 2 y 5.** Codex supervisa la integración y Juanma valida la experiencia.

## Punto de partida

| | |
|---|---|
| Repositorio | `Juanmaes83/floorplan-3d` |
| Rama | `claude/auditoria-uiux-1214`, sobre las decisiones del corte 7 (`f6ea91de3125adc216a7158f99989fda110540cf`) |
| Pila | cortes 1, 2 y 7 (propuesta) → candidata #376 (`481bfc54d07856970afadc0f21dcf575b6b00b28`) → master |
| Fuentes | AGENTS.md; `INFORME.md` (inventario: «Catálogo de fases y destinos desalineados. Unificar metadatos y destinos antes del diseño visual»), `CORTE-1-RUTAS-CLAUDE.md`, `CORTE-2-PERLA-HERO-CLAUDE.md` |

## Diagnóstico

- **Una banda, tres sitios, destinos propios.** Home, Mi estudio y Entregar ya usan el mismo generador (`js/studio-hero-ui.js`, `FASES()`), pero varias herramientas de la banda abrían su función por un camino propio y no por la ficha de su área. Ejemplo: «Presupuesto» desde la banda abría el diálogo sin pasar por Presupuestar, de modo que al cerrarlo el profesional no sabía dónde estaba.
- **Sin dirección.** Ninguna herramienta decía dónde vive. Un usuario que la encuentra en la banda no puede volver a ella desde el área de trabajo.
- **Ids incompletos.** De las 37 herramientas, 23 no tenían id estable. Sin id no se puede probar ni enlazar.
- **Nombre ambiguo.** «Variantes» se confundía con las A/B/C de Material board (punto 3 del corte 1).
- **Teclado.** `all:unset` en `.studio-opcion` quitaba el anillo de foco.

## Cambios

| Archivo | Cambio |
|---|---|
| `js/studio-hero-ui.js` | Las 37 herramientas tienen id estable `studio-<fase>-<herramienta>`. Mapa único `DONDE` (id → área, ruta canónica y código de ficha). Cada opción muestra «En Presupuestar», «En Entregar · P7», «In Analyze»… Las herramientas con ficha canónica abren esa ficha en su área con `canonica()`: localización → Analizar · informe de solar; catastro y exterior → Analizar · territorio; presupuesto → Presupuestar · presupuesto; plan de obra → Presupuestar · plan; variantes → Entregar · T2. Si la ruta no existe, se usa la acción directa de siempre. «Variantes» pasa a «Variantes de distribución» / «Layout variants». Anillo de foco vino de 3 px. |
| `js/professional-workspace-ui.js` | `ir(ruta, área)` se generaliza: antes solo servía para Entregar. Ahora cierra diálogos, abre el área pedida y pulsa la ficha; devuelve `false` si la ficha no existe, para que la banda caiga en su acción directa. |
| `tests/auditoria-1214-fases.browser.test.cjs` | Nueva, 8 pruebas (ver abajo). |
| `tests/regression-partitions.json` | Registrada en el fragmento `entregar-accesos`, con su clasificación. |

**Criterio aplicado.** Solo se enruta por la ficha cuando la ficha hace lo mismo que la banda. «Vista del cliente» exige la vista 3D, la presentación tiene un tratamiento propio y «Render IA» no es igual que «Generar imágenes»: esas herramientas conservan su acción directa y solo ganan la etiqueta de dónde viven. Así ninguna función cambia de comportamiento sin necesidad.

## Pruebas

`tests/auditoria-1214-fases.browser.test.cjs`, Chromium, proyecto de ejemplo:

1. Las 37 herramientas tienen id único con el patrón de su fase y una etiqueta de dónde viven, en ES y EN.
2. «Variantes de distribución» con su nombre nuevo.
3. Anillo de foco de teclado de 3 px, ES/EN × escritorio/móvil.
4. Home → banda → ficha canónica: localización (`siteReportDialog`), catastro y exterior (`territoryDialog`), presupuesto (`budgetDialog`), plan de obra (`planDialog`). Cada una llega a su área; al cerrar el diálogo el área de trabajo sigue visible en esa área. Variantes cierra la bienvenida. Escritorio (1440×900) y móvil (390×844).
5. La banda de Entregar muestra las mismas 37 etiquetas, ES y EN.

| Prueba | Resultado |
|---|---|
| `auditoria-1214-fases` (nueva) | 8/8 |
| `home-ux312` (banda de 37, ruta de Armarios) | 8/8 |
| `welcome-capabilities` | 8/8 |
| `auditoria-1214-rutas` (corte 1: banda → P8/P9, Reformas) | 10/10 |
| `auditoria-1214-perla` (corte 2) | 10/10 |
| `entregar-accesos` (usa `FloorPlanProfessionalUI.ir`) | 5/5 |
| `guide-navigation` | 14/14 |
| `moodboard` | 13/13 |
| `perla-dialog-assistant` | 2/2 |
| `ent09-paleta-entrega` | 2/2 |
| `ent-g7-correcciones` | 6/6 |
| `no-chinese-display` (guarda ES/EN) | 7/7 |
| `check-browser-test-coverage` | 0 sin cubrir |

## Capturas

En `capturas-corte-3/`, revisadas una a una, sin chino visible:

- `banda-disenar-es-escritorio.png`, `banda-disenar-en-escritorio.png`: fase Diseñar con «En Diseñar», «En Analizar», «En Entregar · T2», «En Mi estudio».
- `banda-disenar-es-movil.png`, `banda-disenar-en-movil.png`: lo mismo a 390 px.
- `banda-presupuesto-escritorio.png`, `banda-presupuesto-movil.png`: Home → banda → Presupuesto abre la ficha de Presupuestar con el proyecto de ejemplo.

## Decisiones abiertas para Juanma

1. **Presupuestar conserva tarjetas propias.** El inventario lo señala; no se han fusionado con la banda porque son tarjetas de trabajo (estado, cifras), no accesos. Propuesta: mantenerlas y que la banda lleve a ellas, como ya hace.
2. **Herramientas sin ficha** (Render IA, vista del cliente, presentación): conservan su acción directa. Si se quiere que todas pasen por una ficha, hace falta crear la ficha primero (fuera de este corte).

## Tabla 1–12

| Punto | Estado tras el corte 3 |
|---|---|
| 1 · Jerarquía vino | Corte 2 (hecho) |
| 2 · Rutas de la banda | Hecho: un mapa único de destinos; las fichas canónicas se abren en su área, en Home y Entregar |
| 3 · Variantes frente a A/B/C | Corte 1, más el nombre «Variantes de distribución» en este corte |
| 4 · Blueprint/Despiece | Corte 1 (verificado); ahora además dicen «En Entregar · P8/P9» |
| 5 · «Las herramientas de cada fase» | Hecho: 37 herramientas con id, dirección visible y foco de teclado; misma banda en Home, Mi estudio y Entregar |
| 6 · Hero | Corte 2 (hecho) |
| 7 · Visita por estado | Corte 2 (hecho) |
| 8 · Nota de voz | Pendiente, corte 6 (dispositivo físico con Codex y Juanma) |
| 9 · Salto editorial | Registrado en el histórico; no es funcionalidad |
| 10 · P7 y rutas de Entregar | Corte 1 y 2. Verificación ficha a ficha en el corte 4 |
| 11 · Entregar por tareas | Pendiente, corte 4 |
| 12 · Espacio de edición por estancia | Pendiente, corte 5 |

## Límites

- Solo Chromium. Firefox y WebKit no se han probado en este corte.
- Las rutas canónicas se prueban con el proyecto de ejemplo; con proyecto vacío las fichas ya estaban cubiertas en el corte 1.
- Sin fusión, promoción, activación, gasto ni contacto con clientes.

## Siguiente acción

Corte 4: Entregar ordenado por tareas (puntos 10 y 11), con verificación de cada ruta de Entregar una a una.
