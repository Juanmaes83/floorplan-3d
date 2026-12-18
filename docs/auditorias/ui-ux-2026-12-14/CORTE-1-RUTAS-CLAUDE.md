# Auditoría UI-UX 14/12/2026 · Corte 1 · Verificación de rutas (Claude Code)

**Puntos cubiertos: 2, 3, 4 y 10.** Corte previo al rediseño. Codex supervisa la integración y Juanma valida la experiencia.

## Punto de partida

| | |
|---|---|
| Repositorio | `Juanmaes83/floorplan-3d` |
| Rama | `claude/auditoria-uiux-1214` |
| Parte de | la candidata #376 (`codex/integracion-reformas-b1-b8`) en `481bfc54d07856970afadc0f21dcf575b6b00b28`, árbol `e79bff2f9431c7e628597248517eda04bc8952a7`. Es el HEAD remoto comprobado el 14/12 y ya contiene Reformas B1–B8 |
| Base | master `c2022843125b214342ed2de804e12cfa228970d1` (merge-base) |
| Fuentes leídas | AGENTS.md; `INFORME.md` y `PLAN.md` de esta carpeta; estado de las PR abiertas y de la CI de #376 |

**Fuentes no consultadas.** El Word «AUDITORIA DE UI-UX DE FLOOR PLAN 3D RUBIK 14-12-26 PARA CODEX.docx» y el bloque de auditoría en Drive no son accesibles desde esta sesión: no hay conector de Drive y no se aportó ningún enlace. La fuente usada es el informe aprobado de GitHub.

**Histórico.** Según el encargo, el punto 9 del documento es un salto editorial y parte del texto está repetido. Se registra aquí y no se convierte en funcionalidad.

**Duplicidad detectada.** Hay dos laboratorios FastNoise:
- Codex: `codex/ruido-procedural-lab` (#367), ya incluido en #376.
- Claude: `claude/ruido-procedural-lab` (#377).

Cada uno se mantiene en su propio corte, según el encargo. Codex y Juanma deciden cuál conservar; en este corte no se toca ninguno.

## Resultado por ruta

Todas las rutas se verificaron pulsando el acceso y comprobando su resultado: el diálogo que abre, el área a la que lleva o el requisito que anuncia. Se probaron con un proyecto vacío y con el ejemplo de 13 estancias, en escritorio (1440×900) y en móvil emulado (390×844).

**Banda de fases → Blueprint / Despiece (puntos 2 y 4)**
- El recorrido completo funciona: Home → «Presentar» → Blueprint 3D / Despiece 3D → ficha P8 / P9 de Entregar → «Abrir la vista 3D» → «Abrir Blueprint» / «Abrir Despiece» → visor.
- La banda ya no los anuncia como «laboratorio».
- En 2D la ficha muestra su requisito: «Requiere la vista 3D…».

**Reformas (puntos 3 y 10)**
- «Alternativas de reforma A/B/C» abre Material board con A/B/C desplegado.
- «Comparar distribuciones» conserva su ruta propia hasta T2.

**Analizar, contrastado con C-03 y las rutas añadidas después**

| Acceso | Resultado |
|---|---|
| Informe de orientación y emplazamiento | `siteReportDialog` |
| Revisar superficies | `surfaceSheetDialog` |
| Estancias y pavimentos | Diseñar → propiedades |
| Calibración | Diseñar |
| Medir sobre plano PDF | `pdfMeasurementDialog` |
| Revisar visita de obra | `siteVisitDialog` |
| Comprobar el plano | `planAnalysisDialog` |
| Orientación | `solarDialog` |
| Estudio solar | `solarDialog` |
| Sol directo por estancia | `planAnalysisDialog` |
| Emplazamiento | `territoryDialog` |
| Petos y propiedades | Diseñar |

No se ha perdido ninguna ruta.

**Presupuestar**
- Los siete accesos abren su diálogo: cantidades, presupuesto, superficies, partidas y fichas por zona, solicitar oferta, plan de obra y precios de referencia.
- La solicitud de oferta está disponible desde el inicio. Con el inventario vacío guía a «Añadir elemento».

**P7, recorrido sin revisiones**
- «Entregar revisión de reforma» explica qué falta.
- El selector de revisión y la importación de respuesta quedan deshabilitados.
- «Preparar alternativas A/B/C» abre Material board.
- El recorrido con revisiones (elegir revisión, descargar el HTML e importar la respuesta) lo cubre la prueba B8: 2/2.

**B1–B8, de la entrada al resultado**

| Bloque | Prueba | Resultado |
|---|---|---|
| B1 | navegador y unitaria | 1 + 1 |
| B2 | navegador y unitaria | 5 + 1 |
| B3/B4 | nueva prueba de navegador desde su entrada en Presupuestar | 1 (detalle abajo) |
| B4 | unitarias de la oferta (CSV y PDF) | 2 |
| B5 | navegador y unitaria | 2 + 1 |
| B6 | unitarias | 2 |
| B7 | navegador | 2 |
| B8 | navegador | 2 |

La prueba nueva de B3/B4 recorre: «Revisar partidas y fichas por zona» → estancia de la nota → «Revisar partida» (cantidad medida y precio o su pendiente) → variante vinculada → «Ficha de fabricante y oferta». El número de partidas del presupuesto no cambia.

## CI del HEAD y prueba de puertas A3

En `481bfc54` hay 99 comprobaciones en verde y una en rojo: `historical (entregar-accesos)`, con 2 fallos de 5.

**No hay ningún fallo de puertas A3 en este HEAD.** En los commits anteriores de #376, los rojos de `browser` y `suites` son cancelaciones por empujes nuevos (`SUITE_RESULT: cancelled`), no fallos de prueba. El rojo de `contract` en `22fc523` (B2, marcadores) lo corrigió el propio Codex en `0c7bc5e0`. Si el fallo de A3 aparece en otra referencia, hace falta su enlace para reproducirlo.

**Causa del rojo de `entregar-accesos`.**
- `481bfc54` hizo incondicional la ruta `client-renovation` en P7 (punto 10). La prueba AE seguía esperando tres rutas en P7.
- En la base master `c2022843` pasa 2/2. En la candidata falla 2/5, también en local.
- Corrección: se añade `client-renovation` a la lista esperada. La prueba conserva su cobertura y vuelve a pasar en local (2/2).

## Cambios de este corte

| Archivo | Cambio |
|---|---|
| `tests/entregar-accesos.browser.test.cjs` | P7 espera las cuatro rutas |
| `tests/auditoria-1214-rutas.browser.test.cjs` | Nueva: 10 recorridos del corte 1 (`AUDITORIA_BASE=<url>` la repite contra una Preview) |
| `tests/site-visit.browser.test.cjs` | Nueva prueba B3/B4 desde Presupuestar |
| `tests/regression-partitions.json` | La prueba nueva entra en el fragmento `entregar-accesos` con su clasificación |

No cambia código de producto.

## Pruebas locales

Entorno: Chromium 1243 con SwiftShader y Playwright 1.62.1.

| Prueba | Resultado |
|---|---|
| `auditoria-1214-rutas` | 10/10 |
| `entregar-accesos` AE (es/en) | 2/2 |
| B1–B8 navegador | 12/12, más 1/1 de B3/B4 |
| B1–B8 unitarias | 7/7 |
| `check-browser-test-coverage` | 0 sin cubrir |

## Hallazgos para los cortes siguientes

Son observaciones de las capturas. No se corrigen en este corte.

1. **Diálogo «Entregar una opción» de P7 (puntos 10 y 11).**
   - El campo de archivo muestra el texto nativo del navegador en inglés («Choose File / No file chosen») con la interfaz en español.
   - Sin revisiones, la acción siguiente, «Preparar alternativas A/B/C», no destaca como principal.
   - «Asistente» se superpone al pie del diálogo en móvil.
2. **Material board (puntos 1 y 12).** Con A/B/C desplegado, «Crear opciones A, B y C» es la única acción del bloque, pero tiene estilo secundario.
3. **Sondeo genérico de Entregar.** Varios accesos descargan un archivo, despliegan un cajón o necesitan una cámara, y no abren diálogo. Se verificarán uno a uno en el corte 4, junto con la ordenación por tareas.

## Siguiente acción

- **Corte 2:** jerarquía Perla (#783B4B) y Hero (puntos 1, 6 y 7), sobre esta rama.
- **Codex:** comprobar este diff, la CI del SHA publicado y una muestra de los recorridos.
- **Juanma:** revisar las capturas en la PR.
