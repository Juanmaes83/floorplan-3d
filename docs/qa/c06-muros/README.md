# C-06 · Cierre de Muros y geometría

**Rama:** `claude/c06-muros-geometria`. **Base:** master `d4228d9823db6d5d3bd2665d9ac9d57a21caccf7` (árbol `271a1cb5`), con A0 integrado por #335.

**Meta.** Un profesional entra en **Diseñar**, selecciona un muro y abre **Forma del muro**. Allí lo curva con el asa y comprueba sus cotas y su forma en 2D y 3D. Después guarda y reabre el proyecto sin perder la edición. El recorrido funciona también con Enderezar, Deshacer y Rehacer.

## Qué se recupera y de dónde

- **Referencia aprobada.** Rama `claude/muros-forma-descubrible` en `94f5b981`, que es la composición histórica `eb5723d4` más §7.1:
  - `8537ccca`: Recto/Curvo, asa, vista previa y Enderezar. Aprobado el 26/11 en la Preview aislada `cf91b655`.
  - `d70c1592`: cotas visibles en mm enteros, sin redondear la geometría. Aprobado el 26/11 en la Preview `d4e2a733`.
  - `94f5b981`: registro de esa segunda aprobación.
- **Delta propio de OP-07 y §7.1:** `git diff 9fa66ff5..94f5b981`. `9fa66ff5` es la composición master `dacb5d39` + A0 antigua `7d07c34e`. Así se trae Muros y **no** la A0 antigua, que en master ya está sustituida por #335.
  - Contenido: el núcleo geométrico (`js/wall-geometry-core.js`, `js/project-core.js`), las cantidades, el 3D y las uniones (`index.html`), la puerta de guardado protegido (`js/persistence-editor.js`, `js/persistence-store.js`), el contrato 2.0 (`docs/contracts/`) y las suites `tests/op07-*`.
- **No se trae `.github/workflows/a0-cross-browser.yml`**, que era de la A0 antigua. El ensayo de fusión de la rama entera daba 6 conflictos; con solo el delta propio de OP-07 quedan 4.

## Composición sobre master

| Conflicto | Resolución |
|---|---|
| `js/persistence-editor.js` | Se conserva el arranque bloqueado de A0 (idioma de la interfaz y pantalla de bloqueo). Se añade la puerta de OP-07: `noteEdit`, `gate` y la fachada protegida `guarded()`, envuelta por `guardStorage` de la A0 vigente. |
| `index.html` (`applyExtension`) | Se conservan `requireSave` y `requireCurrentLibrary` de master y se anota la intención del paso de OP-07 (`stepIntent`). |
| `css/perla-editor.css` | Se conservan las reglas de master (§9, C-02) y se añaden las de §7.1 (Forma del muro). |
| `tests/a0-browser-residuals.browser.test.cjs` | Versión de master íntegra: es prueba de la A0 vigente. |

Además, sin conflicto:

- **Capturas regeneradas.** `docs/qa/artifacts/multilevel/*` venía con capturas que las pruebas regeneraban en la rama histórica. Se restauran las de master.
- **Activación.** `OP07_RELEASE` sigue en `'integrated'` (contrato S8). La lectura compatible y la edición quedan separadas: la edición solo se activa en un origen de prueba o con un cambio de código autorizado.

## Defecto corregido en la composición

**La barra de selección quedaba bajo los controles del plano en el teléfono.** El asa se ve en la captura `capturas/c06-390x844-2-curvado.png`.

- **Paso:** 390×844, con un muro al pie del plano (fachada del salón), curvarlo con el asa.
- **Esperado:** la barra de selección se aparta del asa y sus botones siguen visibles.
- **Observado:** `fabAvoid()` subía la barra a `top:16px`, debajo de la fila de herramientas del plano (Cotas, Estancias, Muebles…) y del botón del norte, que tapaban «Propiedades» y «Listo».
- **¿En master?** No aplica: master no tiene asa. En la rama aprobada sí ocurría, porque la fila ya existía en `dacb5d39`, pero ninguna prueba lo ejercitaba (en S10 el muro queda en el centro).
- **Corrección:** al apartarse, la barra baja justo debajo del control flotante con el que se cruza. La interacción aprobada no cambia. La prueba C-06 comprueba que no hay solape y que los botones de la barra se alcanzan.

## Pruebas

Locales, sobre esta rama y una suite cada vez.

| Suite | Chromium | Firefox 153 | WebKit 26.5 |
|---|---|---|---|
| Unitarias (las 1714 de `tests/*.test.cjs`, incluidas las 13 de OP-07) | 1714/1714 (3 omitidas) | n/a | n/a |
| `c06-muros-recorrido` · recorrido 1440×900 y 390×844 | **2/2** | hasta el 3D (sin WebGL) | CI |
| `c06-muros-recorrido` · pestaña obsoleta (normal y F0.2b) | **2/2** | **2/2** | CI |
| `c06-muros-recorrido` · 1.x sin elevar versión | **1/1** | **1/1** | CI |
| `c06-muros-recorrido` · integrado sin activación | **1/1** | **1/1** | CI |
| S10 Forma del muro descubrible (§7.1) | 2/2 | — | — |
| S11 Cotas del muro curvo (§7.1) | 2/2 | — | — |
| S5b Asa y barra de selección | 8/8 | 11/11 (S5b+S7+S9) | CI |
| S5 Edición | 1/1 | — | — |
| S9 Ciclos de guardado (normal y F0.2b) | 2/2 | incluida arriba | CI |
| S7 Guardado protegido en F0.2b | 1/1 | incluida arriba | CI |
| S8 Activación | 4/4 | — | — |
| S8b Intención de cada edición | 4/4 | — | — |
| S4 3D, S4b uniones | 3/3, 1/1 | — | — |
| A0 `a0-writer-fence` | 18/18 | 18/18 | CI |
| A0 `a0-browser-residuals` | 21/21 | 21/21 | CI |
| `no-chinese-display` | 7/7 | — | — |
| Suites de master que usan la barra de selección (11 ficheros) | 100/100 (una repetición, ver nota) | — | — |

- **Repetición tras disco lleno.** «Estados con datos de RUBIK» de `language-build-furnish-properties` se cayó con «Page crashed» mientras el disco del contenedor estaba lleno. Repetida con espacio libre: 1/1.
- **CI.** WebKit y Firefox (escritorio y móvil para A0; escritorio para Muros) corren en `c06-muros-cross-browser.yml`. Las suites de navegador de OP-07 van en los shards `muros-edicion` y `muros-3d-guardado` de `consolidation-regression.yml`. No están en la partición bloqueante porque `contract` ronda 42 de sus 45 min.
- **Guardas de CI en local.** El inventario da 45 workflows y ningún propietario sin resolver. `prove-workflows` confirma que los 44 workflows existentes no cambian. La guarda de cobertura no deja ninguna suite de navegador sin ejecutar.

## Recorrido de revisión

1. Diff de la candidata frente a master: `git diff d4228d98..<SHA>`. Para ver solo lo añadido sobre el delta aprobado, compararlo con `git diff 9fa66ff5..94f5b981`.
2. Prueba de aceptación `tests/c06-muros-recorrido.browser.test.cjs`, a 1440×900 y 390×844:
   1. Diseñar: elegir el muro más largo de una estancia y añadirle una ventana desde la estancia (tocar el muro y pulsar «Aplicar»).
   2. Tocar el muro en su tramo libre para seleccionarlo y abrir **Forma del muro**: aparece Recto / Curvo.
   3. Pulsar **Curvo**: aparecen el asa, «Arrastra para curvar» y la vista previa. No se escribe nada.
   4. Empezar a arrastrar y pulsar Escape: el muro queda como estaba y no hay paso de historial.
   5. Arrastrar el asa: el muro queda curvo en un solo paso. La ventana sigue en su muro, el proyecto es válido, las cotas están en mm enteros, crecen la longitud y la superficie neta, y el hueco sigue contado.
   6. Ver en 3D (el muro en varias piezas) y volver.
   7. **Enderezar**: recto, con las cantidades de antes. Deshacer deja el muro curvo, Rehacer recto, y Deshacer de nuevo curvo.
   8. Guardar, reabrir y comprobar la misma forma.
3. Capturas en [`capturas/`](capturas/), sin texto en chino.
4. **Preview humana.** La Preview de la candidata lleva OP-07 en estado *integrated*: no muestra «Forma del muro», tal como exige el contrato. Probar la edición a mano requiere una Preview aislada con `OP07_RELEASE='active'`, como la de `claude/preview-muros-op07-activo` (`d4e2a733`), y un proyecto de ejemplo que se pueda modificar sin riesgo. Esa activación tiene su propia autorización y esta entrega no la crea.

## Límites

- **WebKit en este contenedor: NOT_RUN en local.** WebKit 26.5 aborta al cargar el editor (`GStreamer:ERROR … gst_register_core_elements`): el GStreamer del sistema (Ubuntu 24.04) no casa con el de esta compilación. Pasa igual en master. WebKit corre en CI, en el workflow `c06-muros-cross-browser.yml` (runner Ubuntu 26.04).
- **Firefox sin pantalla, sin WebGL en este contenedor.** También en master. La vista 3D del recorrido se comprueba en Chromium. En Firefox se comprueban el guardado, la reapertura, la pestaña obsoleta, el 1.x, el estado integrado y el asa (S5b).
- **Activación en Production y observación de F0.2c:** fuera de este corte.
