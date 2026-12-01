# C-03 · §5.3 Presupuestar y Analizar compuesto sobre master (BC3 y C-02b integrados)

**Rama:** `claude/integracion-c03`. **Base:** master `a6c9e0e127736e429568d5c9d974a1cd45dbb74c` (C-02 BC3 y C-02b integrados).

**Fuente:** `claude/ux-presupuestar-analizar@32de044c`, aprobada por el propietario el 27/11 (Preview de `852e0f44`). Se conserva tal cual:
- `js/perla-presupuestar-ui.js`, `js/perla-semaforo.js`, `js/plan-analysis-ui.js`, `js/construction-plan-ui.js`, `js/construction-context.js` y `js/professional-workspace-ui.js`;
- sus pruebas y su evidencia (README de la carpeta superior y `corte2/`).

**Composición:**
- **Único conflicto:** aditivo, en `css/perla-presupuestar.css`. Se conservan la regla `.budget-scope` de master y las de §5.3 (anchura de Analizar y miniatura de la ficha).
- **`js/professional-workspace-ui.js`** se fusiona de forma automática y coherente. Conserva las rutas P8, P9 y P10 de master; añade «huecos de paso» en cantidades y la revisión del exterior.
- **Integrar master `a6c9e0e1`** (C-02b) en la rama no cambia el árbol de producto (`5f5d0737`). La regresión de abajo vale para la composición sobre ese master.

## Aceptación: §5.3 con los precios BC3 guardados (`tests/c03-presupuestar-bc3.browser.test.cjs`, nueva y bloqueante)

Recorrido de persona en el proyecto de ejemplo. Se repite sin sesión de persistencia, como la Preview y Production, y con sesión:
1. Aplica ROBLE (Zona B) desde el BC3 sintético.
2. Plan vacío: «Falta Plan de obra».
3. Plan guardado sin tareas: «Borrador · 0 tareas», con la acción «Añadir primera tarea», y nunca «Listo».
4. Una tarea: «1 tarea … borrador».
5. Revisado: «revisado (declarado)» y «Listo».
6. «Ver cantidades», con el plano de la ficha.
7. Paso a Analizar, con su esquema exterior, y vuelta a Presupuestar, donde el plan sigue revisado.
8. Recarga normal, sin guardar a mano.

En cada paso y tras recargar se conservan:
- **42,75 €/m², 1.461,66 € sin IVA, Zona B y «sin revisar»**;
- **su entrada de historial**;
- el estado del plan.

Sin desplazamiento horizontal y sin texto en chino. **2/2 PASS.**

**Capturas:** `c03-<modo>-1-presupuestar-revisado.png`, `-2-cantidades.png`, `-3-analizar.png` y `-4-tras-recargar.png`. También las de `presupuestar-analizar-estados` a 1440 y 390 px: `e1-parcial-*`, `e2-completado-*` y `e3-analizar-imagenes-*`.

## Regresión local sobre la composición (Chromium sin GPU): 214/217

**Pasan las 36 suites siguientes:**

| Grupo | Suites y resultado |
|---|---|
| §5.3 | `presupuestar-analizar-corte2` 2/2, `-estados` 2/2, `-estandar` 3/3 |
| Espacio profesional y perla | `professional-workspace` 17/17; perla ×4: 8/8 |
| Exámenes y M2 | `qa-m2-examen` 20/20, `qa-m2-hallazgos-v4` 2/2, `qa-m2-novato` 2/2, `m2-s4` 14/14 |
| Obra y exportación | obr02/03 ×3: 24/24, `m13` 2/2 |
| UX07 | ux07 ×6: 27/27 |
| Bienvenida | welcome ×3: 18/18 |
| Texto en chino | `no-chinese-display` 7/7 |
| BC3 | `bc3-comparar-aplicar` 2/2, `bc3-revision-humana` 2/2 |
| C-02 | `c02-bc3-recarga` 4/4, `c02-identidad-ejemplo` 2/2, `c02-asistente-presupuesto` 2/2 |
| Presupuesto y cabecera | `budget-ui` 4/4, `cabecera-proyectos` 2/2, `h02-cabecera-economica` 2/2 |
| Asistente y persistencia | `e2-comparativas` 14/14, `persistence` 21/21 |

Además, la prueba nueva `c03-presupuestar-bc3` pasa 2/2.

**Rojos locales de bpdp, clasificados:**
- **`bpdp-routes` 0/2:** `ERR_CONNECTION_REFUSED` en `127.0.0.1:43987`. La suite necesita el servidor que levanta su flujo de CI (`bpdp-browser.yml`: `python3 -m http.server 43987`). **Falla igual en master `a6c9e0e1`** en este entorno, así que es del entorno.
- **`bpdp-candidate` 11/12:** el caso del vídeo real de Blueprint agota sus 25 min con el render en CPU. La propia prueba avisa de que en GitHub tarda unos 15 min.

En la CI de #327, con el mismo producto que master, `suites (routes)` y `suites (candidate)` pasan. La PR de C-03 ejecuta ese flujo porque toca `js/**` y `css/**`, y su resultado es el que decide.

## CI

Pasan a la partición **bloqueante**:
- `presupuestar-analizar-corte2`, `-estados` y `-estandar`;
- `c03-presupuestar-bc3`;
- `tour-recorder`. Es el contrato corregido en C-02b; hasta ahora la CI solo comprobaba su sintaxis.

La guarda informa de 0 pruebas sin cubrir.
