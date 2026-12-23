# PSC-57 · Mover estancias con sus muros (laboratorio aislado)

> **Estado:** SCULPT en laboratorio aislado (22/12/2026). **No está conectado al producto** por orden del propietario: no se toca `index.html`, `js/`, `api/`, `tests/` ni `.github`. Una prueba lo vigila.

## Qué hace

Se arrastra una estancia en horizontal o en vertical, en pasos de 100 mm, con el puntero, las flechas de la pantalla o el teclado.
- **Sus tabiques la acompañan.** Las estancias vecinas crecen o encogen: es lo que en el donante son las «cotas que se empujan».
- **Sus muebles van con ella.** Los de otras estancias apoyados en un tabique que se mueve acompañan a ese tabique.
- **Se ve antes de aplicar:** cómo cambia el ancho o el fondo de cada estancia y hasta dónde se puede llevar en cada sentido, con el motivo que lo para.
- **Nada cambia hasta «Aplicar».** Al aplicar, el cambio pasa por la **escritura protegida de PSC-41**: propuesta, confirmación por una persona y aplicación revalidando. «Deshacer» devuelve el plano exacto.

Principio del donante: `pascalorg/editor@297a880`, en `room-transform-session.ts`, `room-push-dimensions.ts`, `room-handle-drag.ts` y `core/agent-operations/move-plan.ts`. Se reimplementa sin copiar código: mover una estancia es desplazar las caras que la delimitan conservando la topología.

## Cómo está hecho: compone autoridades del producto, no crea otra

| Pieza | Autoridad de RUBIK que se reutiliza |
|---|---|
| Qué caras delimitan la estancia | `FloorPlanQuantities.room` (asociación estancia ↔ caras de muro) |
| Mover cada cara con su contexto (muros que acometen, contornos, huecos, muebles apoyados) | `RubikWallMove.plan` (M08, «Desplazar muro»), una vez por cara. Va primero la cara que va delante, para no cruzar la que la sigue |
| A qué estancias abre cada puerta o ventana, antes y después | `FloorPlanOpenings.spanSides` (la regla de «Abre hacia») |
| Llevar la puerta con la estancia | `FloorPlanOpenings.guard` |
| Contrato | `FloorPlanCore.validate` estricto |
| Avisos | `FloorPlanTracing.warnings` (W2 contorno, W3 mueble); solo cuentan los nuevos |
| Distribución | `FloorPlanLayoutReview` (solapes, puertas, escalera); solo cuentan los nuevos |
| Escribir | `RubikGuardedWriteLab` (PSC-41) con un lote de actualizaciones completas |

Lo que añade este laboratorio son las reglas propias de mover una estancia entera:
- la estancia debe quedar **trasladada exactamente**: si se deformase, no se aplica;
- **ninguna puerta o ventana cambia de estancia**, ni la propia que se queda atrás ni la de una vecina;
- **«Llevar sus puertas»** es opcional, solo desliza las de esa estancia y **nunca las de fachada**;
- **ningún tabique acaba en medio de un hueco** del muro al que acomete;
- **los muros de carga y de fachada no se mueven:** en ese sentido solo se mueven estancias entre tabiques.

## Piso de prueba y casos

El piso es sintético: 12 × 9 m, con fachadas, un pasillo de lado a lado y estancias entre tabiques. Al norte están el Dormitorio principal, el Baño y el Dormitorio 2; al sur, el Salón-comedor y la Cocina.

**Corrección del 23/12/2026:** el piso heredaba del de PSC-03 dos enlaces de catálogo a muebles que aquí no existen (el aparador y la lámpara retirada de PSC-78). Se quitan: este piso no tiene extensiones. PSC-58 y PSC-63 lo heredan así.

| Caso | Resultado |
|---|---|
| Baño 600 mm a la derecha | **Se puede.** Dormitorio principal 3,80 → 4,40 m; Dormitorio 2 5,30 → 4,70 m; la bañera y el lavabo van con el baño y el armario acompaña a su tabique |
| Pasillo 100 mm hacia abajo | **Se puede.** Crecen las tres de arriba y encogen las dos de abajo |
| Baño 1200 mm a la derecha | No: «La puerta entre Baño y Pasillo quedaría a caballo entre dos estancias. Puedes llevarla con la estancia.» |
| … llevando su puerta | **Se puede.** La puerta se desliza 1200 mm; la ventana cabe y no se mueve |
| Baño 1800 mm llevando sus huecos | No: habría que deslizar la ventana de fachada |
| Pasillo 300 mm hacia abajo | No: «El tabique que cierra Pasillo por arriba acabaría en medio de la puerta de fachada que da a Pasillo.» |
| Baño hacia arriba / Dormitorio principal a la derecha | No: habría que mover la fachada |
| Baño 400 mm a la izquierda | No: el armario, que acompaña a su tabique, quedaría encima de la cama (revisión de la distribución) |
| Baño 3700 mm a la izquierda | No: «Desplazar muro» rechaza que el dormitorio desaparezca |

## Hallazgo del producto

**«Desplazar muro» (M08, ya en el editor) y el contrato aceptan un tabique que acaba en medio de una puerta.**
- **Caso:** desplazar el tabique del pasillo 300 mm deja su extremo dentro de la puerta de entrada, en la fachada. `RubikWallMove.plan` lo da por bueno y `FloorPlanCore.validate` estricto también.
- **Laboratorio:** este laboratorio lo rechaza (`wall_meets_opening`), y una prueba fija el comportamiento actual del producto.
- **Propuesta:** llevar la misma comprobación a `wall-move-core.js`. Corregirlo exige la orden del propietario.

## Decisiones pendientes

| Decisión | Opciones |
|---|---|
| D-PSC57-1 · Fachadas | (a) Nunca se mueven al mover una estancia, como hoy en el laboratorio. (b) Permitirlo con confirmación expresa, porque cambia la fachada y puede requerir licencia. |
| D-PSC57-2 · Puertas que se quedan atrás | (a) Rechazar y ofrecer «Llevar sus puertas», como hoy. (b) Llevarlas siempre. |
| D-PSC57-3 · Paso del arrastre | 100 mm, como hoy, o 50 mm. |
| D-PSC57-4 · Hallazgo de M08 | Corregir «Desplazar muro» para que rechace un tabique en medio de un hueco. |
| D-PSC57-5 · Cuándo conectar | Exige la orden del propietario. |

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/room-move-core.js` | `plan(proyecto, estancia, {dx, dy, carryOpenings})`, `reach()` (hasta dónde llega) y `toBatch()` (lote para PSC-41). Puro: no escribe |
| `fixtures/build.cjs` | El piso y los movimientos con su resultado esperado (`piso.json`, `movimientos.json`, `fixtures.js`) |
| `index.html` | Plano con arrastre, flechas, teclado (flechas, Intro y Escape), «Llevar sus puertas», cambios, alcance y casos |
| `tests/core.test.cjs` | 11 pruebas: casos, traslación exacta, muebles, huecos, mensajes, alcance, autoridades del producto, PSC-41 y hallazgo |
| `tests/lab.browser.test.cjs` | Chromium de escritorio y móvil: elegir, flechas, aplicar y deshacer exacto, arrastre real con el puntero, teclado y todos los casos |
| `evidence/` | 10 capturas a 2x, revisadas |

## Reproducir

```bash
node labs/sculpt/psc-57/fixtures/build.cjs
```

```bash
node --test labs/sculpt/psc-57/tests/core.test.cjs
```

```bash
node --test labs/sculpt/psc-57/tests/lab.browser.test.cjs
```

**Prueba de mutaciones:** se rompió a propósito, una a una, cada regla del núcleo y se comprobó que las pruebas lo detectan, sin contar la prueba de aislamiento. Se detectaron **16 de 16**:
- **Entrada y orden de las caras:** entrada sin validar, cara delantera después, muro mal orientado.
- **Fachada y forma:** fachada permitida, forma sin comprobar.
- **Muebles y huecos:**
  - muebles quietos;
  - huecos llevados sin permiso, de fachada o de otra estancia;
  - huecos sin vigilar;
  - tabique en medio de una puerta.
- **Autoridades del producto:** contrato, avisos W2/W3 y revisión de la distribución.
- **Lote y alcance:** lote incompleto, alcance que no se para.

## Límites

- Solo estancias con lados horizontales o verticales y muros rectos. Las oblicuas se rechazan (`oblique_wall`).
- El arrastre va en un solo eje cada vez. Girar o duplicar una estancia, que el donante sí hace, queda fuera.
- La estancia se mueve dentro de su franja: no se suelta encima de otra para fundirla, como hace el donante.
