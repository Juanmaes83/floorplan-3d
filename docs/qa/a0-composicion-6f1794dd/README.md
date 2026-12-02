# A0 · composición sobre master (preparación, no integración)

> **Estado vigente (03/12/2026):** composición sobre master `f8f799d4` con la corrección del aviso de WebKit. Ver [Corte WebKit sobre master `f8f799d4`](#corte-webkit-sobre-master-f8f799d4-03122026). Dictamen: **HOLD** hasta el contraste de Codex en WebKit 26.6 sobre Windows. Las secciones siguientes, sobre `6f1794dd`, se conservan como historia.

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

## Corte WebKit sobre master `f8f799d4` (03/12/2026)

**Encargo:** solo el bloqueo de A0 en WebKit. Separado de #334 (Codex), de master y de Production. F0 y C-06 conservan sus gates.

### Composición

- **Base:** master `f8f799d4c56fa3d695e540940dd942191396fcbf` (C-05, PDF externo e inspección PDF integrados).
  - Se compone con un *merge* de master en esta rama, sin reescribir historia.
  - Árbol de la composición: `7ff0c4237f815bb60ff937374c9cc5ecb2d4ee8a`, el mismo que comprobó Codex.
- **Delta de A0:** en los 13 archivos, las líneas añadidas y quitadas son idénticas a las de `83e50388`.
- **Commit de este corte, sobre la composición:**
  - corrección en `index.html`;
  - pruebas en `tests/a0-browser-residuals.browser.test.cjs` y `tests/a0-writer-fence.browser.test.cjs`;
  - herramientas y este informe.

### WebKit en Linux: dos problemas del entorno, aislados y con control declarado

| Problema | Aislamiento | Control (solo pruebas, opcional) |
|---|---|---|
| WebKit 26.5 se caía al cargar el editor (`Page crashed`), también en master | Búsqueda binaria de recursos: sin `js/tour-video-ui.js`, el editor carga. En una página vacía, **`VideoEncoder.isConfigSupported` derriba el proceso** con cualquier códec (`avc1`, `vp8`). El editor lo consulta al arrancar para saber si puede grabar vídeo | `WEBKIT_VIDEOENCODER_UNSUPPORTED=1`: esa consulta responde `{supported:false}`, como un WebKit sin el códec |
| En un contexto efímero, IndexedDB rechaza guardar Blob/File («No se pudo guardar o leer la imagen»), igual en master. Codex lo vio también en Windows | R1-T02 y «escritura de bytes y recogida» fallaban 4/14 solo en WebKit efímero | `WEBKIT_PERSISTENT_CONTEXTS=1`: un perfil persistente temporal por contexto, como en la batería de Codex en Windows |

Los dos están en [`herramientas/browser-select-preload.cjs`](herramientas/browser-select-preload.cjs). No tocan el producto ni las pruebas.

### Causa del aviso y corrección

- **Traza de Codex** (WebKit 26.6, Windows, 1440×900, F0.2b): el callback del observador de `svg#plan` escribe `viewBox`, `#ratio`, `#sbText` y la opacidad de un grupo. Después, el plano pasa de 884×758 a 884×743 y WebKit emite «ResizeObserver loop completed with undelivered notifications».
- **Inventario determinista, independiente del motor.** La regresión nueva registra **toda** mutación del DOM hecha dentro de la entrega de cada observador del producto, en 2D y 3D, al cargar y al redimensionar, en origen normal y F0.2b, a 1440×900 y 390×844. Sobre la composición **falla 4/4** y nombra exactamente dos escritores:
  - el observador del plano (`index.html`): `plan@viewBox`, `#ratio`, `#sbText` y `g@opacity`, las mismas escrituras de la traza de Codex;
  - el observador del escenario 3D (`renderer.setSize`).

  Ningún otro observador escribe dentro de su entrega:
  - el de PERLA sobre el plano solo lee y difiere su trabajo con `setTimeout`;
  - el de la cabecera y el del área profesional ya los difiere A0.
- **Corrección mínima en el origen** (la parte aplicable de `7d0810aa`): esos dos callbacks solo programan su trabajo para el siguiente fotograma. Allí miden y escriben una vez, con la misma lógica de encuadre. La regresión pasa **4/4** y no queda ningún escritor dentro de una entrega.
- **Por qué esto y no solo la traza:**
  - escribir en el DOM dentro de la entrega es lo que permite que un elemento observado cambie de tamaño en la misma entrega, que es la condición del aviso;
  - en Linux, el aviso no aparece ni sin la corrección: el caso exacto pasa 5/5 en la composición sin corregir y 5/5 en `83e50388`, con WebKit 26.5;
  - la reproducción natural sigue siendo de WebKit 26.6 en Windows.
- **Encuadre del plano conservado** (prueba nueva, 1440×900 y 390×844, con y sin la corrección: 2/2):
  - al arrancar, el plano queda encajado (el mismo `viewBox` que da `fitView`);
  - al encoger, PERLA vuelve a encajarlo;
  - al crecer, se conservan el centro y la escala.
- **Hallazgo durante el corte, sin cambiar** (decisión de producto): con F0.2b, una pestaña de la versión anterior que se abre con una época mayor **no arranca el editor**. Muestra «No se ha abierto el editor» y el aviso de A0, que es lo previsto: falla cerrada, R1-D10. Pero detrás del diálogo queda **texto en chino visible**, el HTML por defecto, porque la aplicación no llega a traducir la página. Incumple la regla del idioma visible en ese estado. La propuesta es traducir la página o mostrar solo el diálogo cuando falle el arranque, en un corte aparte.

### Reapertura (R1-T05, nueva)

1. Se guarda un cambio válido.
2. Otra pestaña anuncia la época 2.
3. La pestaña desactualizada cambia el proyecto sin poder guardarlo.
4. Se reabre el editor en una pestaña nueva del mismo navegador.

| Origen | Comprobación |
|---|---|
| Normal (autoridad `localStorage`) | Se abre el **mismo proyecto** (entrada de la biblioteca e id) con los **últimos datos válidos**, no el cambio bloqueado; muestra el aviso y no escribe |
| F0.2b (autoridad IndexedDB) | El editor no arranca y lo explica (falla cerrada); lo guardado en la autoridad conserva la identidad y los últimos datos válidos; nada se escribe |

### Gate

Playwright 1.62.1 · Linux 6.18 · node 22.23. WebKit, con los dos controles de entorno; Chromium y Firefox, sin ellos.

| Suite | WebKit 26.5 | Chromium 151.0.7922.34 | Firefox 153.0 |
|---|---|---|---|
| `a0-writer-fence` 1440×900 (R1-T01 `onversionchange`, R1-T02/T02b época mayor e ilegible, R1-T03 F0.2b, R1-T04 escritor válido, R1-T05 reapertura, época durante esperas, lock y espejo, exportar y recargar, Evolución; origen normal y F0.2b) | **16/16** | 16/16 | 16/16 |
| `a0-writer-fence` 390×844 | **16/16** | 16/16 | 16/16 |
| `a0-browser-residuals` (fixture, `ResizeObserver` en R1-T02/T02b/T04, escrituras dentro de la entrega en 2D y 3D, encuadre) | **19/19** | 19/19 | 19/19 (3D NOT_RUN en 4 casos: este Firefox sin interfaz no ofrece WebGL; la parte 2D se comprueba) |

TAP en [`resultados-f8f799d4/`](resultados-f8f799d4/).

**Verificación adicional** (mismo entorno):
- **Caso exacto** «confirmación tras esperar el lock», WebKit 26.5, 1440×900: **5/5** en la candidata, sin aviso.
- **Sonda de cronología** ([`herramientas/ro-timeline-preload.cjs`](herramientas/ro-timeline-preload.cjs)) en ese caso:

  | | Entregas | Con escrituras dentro de la entrega | Avisos |
  |---|---|---|---|
  | Sin corregir | 17 | **3**, todas de `svg#plan`: `viewBox`, `#ratio`, `#sbText` y `g@opacity` | 0 |
  | Candidata | 17 | **0** | 0 |

- **Regresión en Chromium** de las suites que tocan el plano, el 3D y la persistencia:
  - `browser` 39/39, `guide` 15/15, `cabecera-proyectos` 2/2;
  - `walk-controls` 8/8, `c05-visita-movil` 10/10, `visita-3d-controles` 5/5, `nav3d` 6/6;
  - `persistence` 21/21, `project-identity` 6/6, `building` 14/14.

### Para Codex: contraste en WebKit 26.6 sobre Windows (decide el gate)

Con el HEAD de esta rama y su perfil persistente por contexto (o `WEBKIT_PERSISTENT_CONTEXTS=1`). En Windows no hace falta el control de `VideoEncoder`.

```bash
# 1 · El caso que fallaba, natural (sin sonda), al menos 5 pasadas: ninguna con el aviso.
PW_BROWSER=webkit A0_VIEWPORT=1440x900 WEBKIT_PERSISTENT_CONTEXTS=1 node --require docs/qa/a0-composicion-6f1794dd/herramientas/browser-select-preload.cjs --test --test-concurrency=1 --test-name-pattern="confirmación tras esperar el lock" tests/a0-writer-fence.browser.test.cjs
```
```bash
# 2 · La misma pasada con la sonda: la candidata no debe tener escrituras dentro de la entrega.
PW_BROWSER=webkit A0_VIEWPORT=1440x900 WEBKIT_PERSISTENT_CONTEXTS=1 RO_TIMELINE_OUTPUT=ro-candidata.jsonl node --require docs/qa/a0-composicion-6f1794dd/herramientas/browser-select-preload.cjs --require docs/qa/a0-composicion-6f1794dd/herramientas/ro-timeline-preload.cjs --test --test-concurrency=1 --test-name-pattern="confirmación tras esperar el lock" tests/a0-writer-fence.browser.test.cjs
```
```bash
# 3 · El gate completo en WebKit, a 1440×900 y 390×844, más los residuales.
for v in 1440x900 390x844; do PW_BROWSER=webkit A0_VIEWPORT=$v WEBKIT_PERSISTENT_CONTEXTS=1 node --require docs/qa/a0-composicion-6f1794dd/herramientas/browser-select-preload.cjs --test --test-concurrency=1 tests/a0-writer-fence.browser.test.cjs; done
```
```bash
PW_BROWSER=webkit WEBKIT_PERSISTENT_CONTEXTS=1 node --require docs/qa/a0-composicion-6f1794dd/herramientas/browser-select-preload.cjs --test --test-concurrency=1 tests/a0-browser-residuals.browser.test.cjs
```

**Control.** Para ver la diferencia en el mismo equipo, ejecutar el paso 1 con `index.html` de `f4879018`, la composición sin la corrección. Es donde Codex vio el aviso en 2 de 3 pasadas sobre `83e50388`.

### Dictamen: **HOLD**

- **Acreditado en este corte** (Linux; WebKit con controles de entorno declarados):
  - el defecto (escrituras del DOM dentro de la entrega del observador del plano y del escenario 3D) y su corrección, de forma determinista e independiente del motor;
  - el encuadre del plano, conservado;
  - el gate completo de A0 en WebKit, Chromium y Firefox, a 1440×900 y 390×844, en el origen normal y con F0.2b, incluida la reapertura;
  - sin regresiones en las suites del plano, el 3D y la persistencia.
- **Falta para GO:** el aviso solo se reproduce de forma natural en WebKit 26.6 sobre Windows. Mientras Codex no ejecute ahí los pasos 1 a 3 con este SHA y salgan en verde sin el aviso, el gate de WebKit sigue sin cerrar. Es la evidencia que piden A-03 y la auditoría P0-1.
- **Qué permite retomar F0 y C-06:**
  1. el contraste de Codex en Windows en verde sobre este SHA;
  2. su G7;
  3. la autorización expresa del propietario sobre el SHA exacto.

  F0.2c y C-06 conservan sus gates: los siete días de observación de F0.2c cuentan desde la activación de A0.

## Límites y siguiente acción

- **Pendiente:**
  - la CI completa de esta composición;
  - el gate WebKit;
  - la decisión del propietario sobre cómo integrar: rebase de #310 o PR nueva desde esta composición. Ninguna de las dos se ha abierto.
- **Gates que se mantienen:** F0 (#274–#279) conserva su propia autorización. Los siete días de observación de F0.2c cuentan desde la activación de A0. C-06 sigue condicionado al cierre de A0.
- **Rollback:** como en #310, es seguro mientras la época no haya subido.
