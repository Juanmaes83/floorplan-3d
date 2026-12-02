# A0 · composición sobre master `6f1794dd` (preparación, no integración)

**Qué es:** la puerta de escritores de A0 (#310) recompuesta sobre el master vigente `6f1794dd59d454bc89887b2e14e34d4fc8f232ef`, con sus pruebas ejecutadas en Chromium, Firefox y WebKit. **No** es una PR productiva ni una integración. #310 (`claude/a0-writer-fence-4cd3884` @ `2c7e7739`) se conserva como referencia y no se ha tocado. A0, F0 y su activación conservan sus autorizaciones propias.

## Composición

- **Base:** master `6f1794dd`. La base de #310 (`4cd3884`) es antepasada suya. **Nada de A0 está en master**: no existe `js/schema-epoch.js` ni `writersSeen`.
- **Commits:** los 6 de #310, reproducidos con `cherry-pick -x`. 13 archivos, +536/−23, el mismo delta que #310:
  - en 10 archivos, el parche es idéntico;
  - en `evolucion/index.html` y `js/app-shell.js`, las líneas añadidas y quitadas son idénticas y solo cambia el contexto que las rodea en master.
- **Único conflicto:** `js/professional-workspace-ui.js`. Se conservan las líneas de master (título de «Mi estudio» y anclaje PERLA bajo la cabecera). De A0 se aplica solo su cambio en ese archivo: lo que escribe el `ResizeObserver` pasa al fotograma siguiente, en vez de escribirse dentro de su entrega.
- **Commit añadido:** reconciliación de `tests/a0-browser-residuals.browser.test.cjs` con master.
  - Desde UX-312 PERLA (#322, `9239055`), la barra de áreas va integrada en la cabecera y el área se ancla bajo la cabecera.
  - La prueba medía `#professionalNav`, que ya no tiene caja, y esperaba `0px`. Fallaba 12/13 en Chromium sin ningún error de `ResizeObserver` ([`resultados/residuals-chromium-antes-de-reconciliar.tap`](resultados/residuals-chromium-antes-de-reconciliar.tap)).
  - Ahora mide la misma ancla que el producto, y la aserción de convergencia se mantiene.

## Resultados (Playwright 1.62.1, headless; una suite cada vez)

Criterio: P0-1 de la [auditoría del 22/11](../../integration/AUDITORIA-ESTADO-REAL-CONTINUIDAD-2026-11-22.md), es decir, 2 pestañas, 1440×900 y 390×844, origen normal y F0.2b.

| Suite | Chromium 1234 | Firefox 153 | WebKit 26.5 |
|---|---|---|---|
| `a0-writer-fence` 1440×900 (R1-T01…T04, T02b, época durante esperas, lock, espejo, exportar/recargar, Evolución; normal y F0.2b) | **14/14** | **14/14** | NOT_RUN (ver abajo) |
| `a0-writer-fence` 390×844 | **14/14** | **14/14** | NOT_RUN |
| `a0-browser-residuals` (fixture de maquetación; `ResizeObserver` en R1-T02/T02b/T04 × normal/F0.2b × 1440/390) | **13/13** | **13/13** | NOT_RUN |

TAP de cada fila en [`resultados/`](resultados/).

- **Cómo se eligió el motor:** el kit de A0 (`tests/r02a/editor-kit.cjs`) lanza solo Chromium.
  - Para Firefox y WebKit se usa [`herramientas/browser-select-preload.cjs`](herramientas/browser-select-preload.cjs) (`node --require`), que no toca las pruebas. `PW_BROWSER` elige el motor y `A0_VIEWPORT` fuerza el tamaño, porque la puerta de escritores abre el editor a 1440×900.
  - Ejemplo:
    ```bash
    PW_BROWSER=firefox A0_VIEWPORT=390x844 node --require docs/qa/a0-composicion-6f1794dd/herramientas/browser-select-preload.cjs --test --test-concurrency=1 tests/a0-writer-fence.browser.test.cjs
    ```
- **WebKit, NOT_RUN por el entorno, no por A0:** en este contenedor, WebKit 26.5 se cae al cargar el editor (`page.goto: Page crashed`).
  - Ocurre **igual en master `6f1794dd` sin A0**, y una página mínima carga bien.
  - WebGL y BroadcastChannel funcionan en una página suelta.
  - Reproducción: [`herramientas/probe-webkit.cjs`](herramientas/probe-webkit.cjs) `<raíz del repositorio>`.
  - El gate de concurrencia WebKit de #310 (dos pestañas, conmutación de época, `onversionchange`, F0.2b activo, 1440×900 y 390×844) **sigue abierto**. Debe ejecutarse en la batería de Codex, sobre un WebKit que cargue el editor, sin relajar aserciones ni filtrar errores.

## WebKit · caso pendiente a 1440×900 (02/12/2026)

**Resultado de Codex** (Windows, WebKit 26.6, con un perfil temporal persistente distinto para cada contexto; con un contexto efímero, IndexedDB rechazó guardar Blob/File igual en master y en A0):
- puerta de escritores: 14/14 a 390×844 y **13/14** a 1440×900;
- residuales: 13/13.
- El único caso pendiente es «A0 · F0.2b activo: confirmación tras esperar el lock, espejo tras la barrera y conflictos leen la época dentro de su escritura». Las comprobaciones de escritura pasaron, y la aserción final encontró «ResizeObserver loop completed with undelivered notifications».

**Aislamiento hecho aquí:**
- [`herramientas/ro-instrument-preload.cjs`](herramientas/ro-instrument-preload.cjs) envuelve `ResizeObserver` en cada contexto. Registra toda devolución de llamada que cambie, dentro de la misma entrega, el tamaño de **cualquier** elemento observado por **cualquier** observador: su código (inicio), el momento (ms desde la carga) y los tamaños antes y después. También registra los errores de `ResizeObserver` que llegan a la ventana.
- En ese caso, a 1440×900: **Chromium 1234, 0 cambios y 0 errores; Firefox 153, 0 cambios y 0 errores** ([`webkit-ro/`](webkit-ro/)).
- Por tanto, ninguna devolución de la página cambia tamaños observados durante su entrega en esos motores. El bucle es propio de cómo WebKit entrega las observaciones en ese escenario.
- **No afecta al contrato de escritura:** las escrituras, la época, el lock y el espejo pasaron también en WebKit. La aserción de cero errores se mantiene: el caso sigue abierto hasta que pase sin filtrar el error.
- **WebKit aquí:** 26.5 en Linux se cae al cargar el editor, en master y en A0, con contexto efímero y con perfil persistente ([`herramientas/probe-webkit-persistent.cjs`](herramientas/probe-webkit-persistent.cjs)). No permite identificar el observador.

**Para Codex, en Windows** (WebKit 26.6 y el mismo perfil persistente por contexto de su batería):
```bash
PW_BROWSER=webkit A0_VIEWPORT=1440x900 RO_OUT=ro-webkit.jsonl node --require docs/qa/a0-composicion-6f1794dd/herramientas/browser-select-preload.cjs --require docs/qa/a0-composicion-6f1794dd/herramientas/ro-instrument-preload.cjs --test --test-concurrency=1 --test-name-pattern="confirmación tras esperar el lock" tests/a0-writer-fence.browser.test.cjs
```
- `ro-webkit.jsonl` dará una línea por página. Cada una lleva `sync` (devoluciones que cambian tamaños observados, con su código, momento y elementos) y `errors` (los errores de `ResizeObserver`, con su momento).
- Cruzar el momento del error con el `sync` más cercano identifica el observador.
- Si `sync` sale vacío y `errors` no, el bucle no lo causa ninguna devolución de la página. Será un cambio de maquetación entre entregas, por ejemplo por el banner de A0 o por un diálogo de conflicto; el momento del error dice cuál.

## Límites y siguiente acción

- **Pendiente:**
  - la CI completa de esta composición;
  - el gate WebKit;
  - la decisión del propietario sobre cómo integrar: rebase de #310 o PR nueva desde esta composición. Ninguna de las dos se ha abierto.
- **Gates que se mantienen:** F0 (#274–#279) conserva su propia autorización. Los siete días de observación de F0.2c cuentan desde la activación de A0. C-06 sigue condicionado al cierre de A0.
- **Rollback:** como en #310, es seguro mientras la época no haya subido.
