# A0 · composición sobre master (preparación, no integración)

> **Estado vigente (03/12/2026):** composición sobre master `935189ce` (#334) con A0, el arranque bloqueado en el idioma elegido y, tras la CI de #335, la corrección de P13 (captura PNG tras girar) y la prueba de UX-08 sincronizada. Ver [CI de #335](#ci-de-335-sobre-cfa8ff24-p13-y-ux-08-03122026), [2.º G7 de Codex](#2º-g7-de-codex-sobre-a3a6af47-r1-t05-en-webkit-windows-y-arranque-bloqueado-03122026) y [Corte WebKit](#corte-webkit-sobre-master-f8f799d4-03122026). Dictamen: **HOLD** hasta la CI de este SHA y el G7 dirigido de Codex en WebKit Windows. Las secciones sobre `6f1794dd` se conservan como historia.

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

## 2.º G7 de Codex sobre `a3a6af47`: R1-T05 en WebKit Windows y arranque bloqueado (03/12/2026)

**Partida:** [dictamen de Codex](https://github.com/Juanmaes83/floorplan-3d/blob/5e43075fc49297524879610ec27abcc169bc3c1d/docs/qa/a0-composicion-6f1794dd/g7-windows/README.md) sobre WebKit 26.6 en Windows:
- el caso original pasa 5/5;
- la batería de escritorio queda en 15/16: R1-T05 con F0.2b falla por el aviso de ResizeObserver en la pestaña original;
- en el arranque bloqueado, el editor sin traducir (22 nodos con caracteres chinos) aparece detrás del modal al vencer el temporizador de 3 s, y con EN guardado el diálogo sale en español.

**Master efectivo:** al preparar este corte, master había avanzado de `f8f799d4` a `935189ce39be063b3108b9433678b83bd735c3d5` (#334, rodapié neto, juntas, recetas y cortes de rollo, de Codex).
- Se compone con un *merge* de master en esta rama, sin reescribir historia y sin conflictos. Coinciden tres archivos (`index.html`, `js/professional-workspace-ui.js` y `tests/regression-partitions.json`), en zonas distintas.
- Todo lo de este corte se ha vuelto a ejecutar sobre esa composición.

Este corte se limita a A0 y al arranque bloqueado de R1-T05. #334 es de Codex; F0, C-06 y cualquier activación conservan sus gates.

### 1 · Aviso de ResizeObserver en R1-T05 (F0.2b, 1440×900): sin reproducir en Linux; traza lista para Windows

- **En Linux no se reproduce:** R1-T05 con F0.2b pasa en WebKit 26.5, Chromium y Firefox, sin aviso, también en las baterías completas de este corte.
- **Traza ligera** ([`herramientas/ro-traza-ligera-preload.cjs`](herramientas/ro-traza-ligera-preload.cjs)), por página:
  - cada aviso con su momento, el foco, el estado de `#a0Banner`, la geometría de cabecera, plano, `.app`, `body`, `#a0Banner` y `#persistenceDialog`, y las clases de `body`;
  - cada entrega de cada observador del producto;
  - cada cambio de tamaño de esos elementos, medido con un observador pasivo;
  - los cambios de estado del aviso.

  Con `RO_TRAZA_MUTACIONES=1` añade, a cada entrega, las mutaciones hechas **dentro de la devolución y en las microtareas encadenadas** tras ella, incluidos los `MutationObserver` del producto. Ese caso no lo veía la sonda anterior; por ejemplo, la cadena `fabTop`/`dockFit` de `app-shell.js`, que reescribe estilos de `<html>`.
- **Con esa traza, R1-T05 con F0.2b en Linux** (WebKit y Chromium): 15–16 entregas en la pestaña original, **0 con escrituras** (ni en microtareas) y 0 avisos.
- **Qué queda por confirmar:** el origen del aviso en WebKit 26.6 Windows. Ningún observador del producto escribe dentro de su entrega en los recorridos cubiertos, así que puede deberse a un cambio de maquetación entre entregas que solo ocurre en ese motor y ese equipo. La primera ejecución natural con la traza lo dirá. No se ha cambiado código por una hipótesis no acreditada.

**Para Codex, en Windows** (WebKit 26.6, perfil persistente por contexto):
```powershell
$env:PW_BROWSER='webkit'; $env:WEBKIT_PERSISTENT_CONTEXTS='1'; $env:A0_VIEWPORT='1440x900'
$sel=(Resolve-Path 'docs/qa/a0-composicion-6f1794dd/herramientas/browser-select-preload.cjs').Path
$traza=(Resolve-Path 'docs/qa/a0-composicion-6f1794dd/herramientas/ro-traza-ligera-preload.cjs').Path
# Batería natural con la traza ligera (sin mutaciones), una salida por pasada: repetir hasta capturar el aviso.
$env:RO_TRAZA_OUTPUT='r1t05-traza-1.jsonl'; node --require $sel --require $traza --test --test-concurrency=1 tests/a0-writer-fence.browser.test.cjs
# Si se captura, la misma con mutaciones (más pesada) para nombrar la escritura:
$env:RO_TRAZA_MUTACIONES='1'; $env:RO_TRAZA_OUTPUT='r1t05-mutaciones-1.jsonl'; node --require $sel --require $traza --test --test-concurrency=1 --test-name-pattern="R1-T05" tests/a0-writer-fence.browser.test.cjs
```

**Lectura de la traza:**
- buscar en `errors` el momento del aviso;
- mirar las `deliveries` y la `geometry` de los milisegundos previos: qué elemento cambió de tamaño y qué observador lo recibió;
- con mutaciones, `writes` nombra quién escribió dentro de la entrega.

### 2 · Arranque bloqueado: pantalla en el idioma elegido, sin el editor a la vista (corregido)

- **Causa:** cuando F0.2b no puede abrir la autoridad (época mayor o ilegible, u otro fallo), el editor no arranca. Su interfaz sigue en el documento sin traducir, y el temporizador de `index.html` (`lang-ready`) muestra la página a los 3 s. El diálogo de `js/persistence-editor.js` y los textos de A0 de `js/schema-epoch.js` estaban solo en español.
- **Corrección:**
  - En `js/persistence-editor.js`, `blockedScreen()`:
    - al fallar el arranque, retira de la vista el editor y todo lo demás del documento, excepto el diálogo;
    - después marca la página como lista y con el idioma elegido, así que el temporizador ya no destapa nada;
    - el diálogo se muestra en ese idioma, con lo ocurrido, el estado de los datos y qué hacer;
    - sin sesión, no ofrece «Exportar copia de emergencia»: no hay nada de esa pestaña que exportar y lo guardado sigue intacto.
  - En `js/schema-epoch.js`, mensajes y aviso de A0 en ES, EN y ZH, con el mismo criterio de idioma que el editor (`LANG`; si no, el idioma guardado; si no, ES). El aviso se repinta si se cambia de idioma con él a la vista. El texto en español no cambia.
- **Prueba nueva** (`tests/a0-writer-fence.browser.test.cjs`, «Arranque bloqueado · F0.2b · ES/EN»). Con ES y con EN guardado, tras el cambio de época, la pestaña que se abre:
  - en **ningún fotograma de los primeros 6 s** (más allá de los 3 s del temporizador) muestra el editor ni texto chino; lo mide un muestreador en cada fotograma;
  - tiene el documento y el diálogo en ese idioma;
  - no tiene sesión de escritura;
  - IndexedDB conserva identidad, revisión y datos válidos.

  Retirado el marcador, el **arranque normal** vuelve a abrir el mismo proyecto en ese idioma.
  - Con el producto de `a3a6af47`: **0/2**. Desde el temporizador se ven el editor y el texto chino (`appVisible: true`, `cjk: 4`), y el idioma EN no se respeta.
  - Con la corrección: 2/2.

### Resultados de este corte (Linux · Playwright 1.62.1)

Sobre la composición con master `935189ce`. WebKit, con los dos controles de entorno declarados.

| Suite | WebKit 26.5 | Chromium 151 | Firefox 153 |
|---|---|---|---|
| `a0-writer-fence` 1440×900 (18: R1-T01…T05, caso original, bytes y recogida, exportar y recargar, Evolución, arranque bloqueado ES y EN) | **18/18** | 18/18 | 18/18 |
| `a0-writer-fence` 390×844 | **18/18** | 18/18 | 18/18 |
| `a0-browser-residuals` | **19/19** | 19/19 | 19/19 (3D NOT_RUN en 4 casos: sin WebGL) |

Regresión en Chromium, todo en verde ([`resultados-g7b/regresion-chromium.txt`](resultados-g7b/regresion-chromium.txt)):
- `persistence` 21/21, `project-identity` 6/6, `building` 14/14;
- idioma: `first-paint-language` 1/1, `language-home-navigation` 7/7, `language-build-furnish-properties` 41/41, `no-chinese-display` 7/7;
- `browser` 39/39, `guide` 15/15, `cabecera-proyectos` 2/2, `premium-shell` 5/5;
- #334, por los archivos comunes: `finish-takeoff` y `roll-plan`, de navegador 1/1 y 1/1 y unitarias 5/5 y 3/3.

Las trazas de R1-T05 (`traza-r1t05-f02b-*-linux.jsonl`) y el contraste de la prueba nueva sobre `a3a6af47` (`arranque-bloqueado-a3a6af47.tap`, 0/2) se tomaron antes de componer #334. #334 solo añade los scripts de acabados y una tarjeta del área profesional; no toca los observadores ni el arranque bloqueado. La batería completa se ha repetido después de componerlo.

TAP del gate en [`resultados-g7b/`](resultados-g7b/). La evidencia del corte anterior (`resultados-f8f799d4/`) sigue valiendo para lo que no cambia: la corrección de los observadores y el encuadre.

### Dictamen: **HOLD** para el nuevo G7 de Codex

En WebKit 26.6 sobre Windows falta comprobar:
1. R1-T05 y la batería de escritorio con la traza ligera: o pasa sin el aviso, o la traza nombra su origen;
2. el arranque bloqueado en ES y EN (la prueba nueva, o `g7-windows/arranque-idioma.cjs`): sin texto chino y con el diálogo en el idioma guardado;
3. la batería de 390×844 y los residuales.

La fusión requiere la autorización de Juanma sobre el SHA final. F0, C-06 y cualquier activación conservan sus gates.

## CI de #335 sobre `cfa8ff24`: P13 y UX-08 (03/12/2026)

**Partida:** [seguimiento de Codex](https://github.com/Juanmaes83/floorplan-3d/blob/8812874ae0846484377f722bdfed51719fbe650d/docs/qa/a0-composicion-6f1794dd/g7-windows-cfa8ff24/SEGUIMIENTO-CI.md). La CI de #335 cerró con 105 comprobaciones correctas, 3 fallidas y 1 omitida; `contract` pasó 73/73 puras y 264/264 de navegador. Los tres rojos son dos problemas:
- R2 P13 en dos jobs: `presentation-regressions` y `historical (presentation-d)`;
- UX-08 a 820 × 1180 táctil.

HEAD y base comprobados antes de editar: `cfa8ff24` sobre master `935189ce` (sin cambios).

**Entorno:** el de la CI. Linux, Node 22.13.0, Playwright 1.62.1, Chromium 1234 y `RENDER_TIME_SCALE=3` en Presentación.

### 1 · P13: «Guardar PNG» deshabilitado tras girar de 360 × 800 a 844 × 390 (regresión de A0, corregida)

- **Reproducción:** el caso exacto falla en la candidata en la línea 85, con 90 s de espera y el botón deshabilitado ([`p13-antes-cfa8ff24.tap`](resultados-ci335/p13-antes-cfa8ff24.tap)).
- **Diagnóstico.** A los 15 s del giro, todas las condiciones de la captura se cumplen:
  - escenario, lienzo y cámara a 844 × 390;
  - sin movimiento, WebGL disponible;
  - sin luz, recorrido ni texturas pendientes.

  Lo que falla es que nadie vuelve a calcular el botón.
- **Causa.** Desde A0, el escenario 3D aplica su tamaño en el fotograma siguiente a la entrega del `ResizeObserver`, nunca dentro de ella. Presentación, al recibir el `resize` de la ventana:
  - reencuadraba la vista;
  - recalculaba la captura en el fotograma siguiente.

  Los dos pasos ocurrían antes de que el lienzo y la cámara tuvieran el tamaño nuevo, y después no había ningún aviso: el botón se quedaba deshabilitado, y la vista podía quedar encuadrada con el aspecto anterior.
- **Corrección:**
  - `index.html`: el ajuste del escenario, tras aplicar el tamaño al lienzo, a la capa de etiquetas y a la proyección de la cámara, emite `floorplan-3d-stage-fit`. Lo hace en el mismo fotograma diferido, fuera del callback del `ResizeObserver`.
  - `js/presentation-ui.js`:
    - al cambiar el tamaño, la presentación queda «en movimiento», con la captura deshabilitada;
    - el reencuadre y el recálculo esperan a que el lienzo y la cámara tengan el tamaño efectivo (`stageSettled()`, la misma comprobación que ya usaba la captura) o al aviso `floorplan-3d-stage-fit`;
    - un giro posterior sustituye al anterior (`movement`), así que prevalece el último tamaño;
    - cualquier ajuste del escenario con la presentación abierta vuelve a calcular la captura.
  - Sin esperas fijas ni plazos ampliados.
- **Prueba nueva:** «R2 P13 capture follows the effective size after turning 360x800 → 844x390 → 360x800».
  - Recorrido:
    1. gira a 844 × 390;
    2. en cuanto el lienzo aplica ese tamaño, sin esperar a la captura, vuelve a 360 × 800.
  - Un muestreo por fotograma, por `resize` y por ajuste del escenario exige:
    - captura deshabilitada mientras el lienzo o la cámara no coinciden con el escenario, y mientras se reencuadra;
    - al quedar estable, 360 × 800, captura habilitada y PNG válido del tamaño que anuncia el botón;
    - al salir, el proyecto intacto.

| Caso | `cfa8ff24` | Con la corrección |
|---|---|---|
| P13 360 × 800 → 844 × 390 (caso exacto, línea 85) | **falla** (90 s, botón deshabilitado) | 2/2, unos 29 s |
| Giro de ida y vuelta 360 × 800 → 844 × 390 → 360 × 800 | **falla** (botón deshabilitado tras la vuelta) | 3/3 |

### 2 · UX-08 a 820 × 1180 táctil: la lectura se adelantaba al evento (prueba sincronizada; sin defecto funcional)

- **Traza** ([`herramientas/ux08-traza-arrastre.cjs`](herramientas/ux08-traza-arrastre.cjs)). Repite los cuatro pasos de la prueba y registra, con el mismo reloj:
  - cuándo Node envía cada `touchMove` y cuándo responde CDP;
  - cuándo llegan `touchmove` y `pointermove` a la página;
  - la posición del mueble tras procesarlos;
  - cada cambio de las cifras dibujadas;
  - cada lectura.

  Con `UX08_CPU_THROTTLE=8` (el renderizador ocho veces más lento, como un runner cargado), el paso 2 se ve así:
  - CDP confirma el envío a los 11 ms;
  - el `pointermove` llega a la página a los 230 ms;
  - la prueba lee a los 84 ms, todavía con la posición del paso 1.

  Salen exactamente las parejas de la CI: `{"top":0,"right":950,"bottom":1370,"left":920}` dos veces y `{"top":150,"right":720,"bottom":1220,"left":1150}` dos veces ([`ux08-traza-th8.json`](resultados-ci335/ux08-traza-th8.json)). Sin ralentizar, las cuatro lecturas son distintas ([`ux08-traza-th1.json`](resultados-ci335/ux08-traza-th1.json)).
- **No hay cotas congeladas para la persona:**
  - el editor mueve el mueble y dibuja las cotas en el mismo `pointermove` (`index.html`, manejador del plano);
  - en todas las lecturas, también en las repetidas, la cifra dibujada es la del núcleo;
  - en cuanto llega el evento, la cota cambia.

  Por eso no hay corte funcional aparte.
- **Corrección de la prueba** (`tests/ux08-live-dimensions.browser.test.cjs`, commit propio). Cada paso espera a que la página reciba el `pointermove` del punto enviado; la espera de 60 ms se conserva. Se mantienen la exigencia de al menos tres lecturas distintas y la igualdad de cada cota visible con el núcleo.
- **Sigue detectando cotas congeladas:** con [`herramientas/ux08-congelar-preload.cjs`](herramientas/ux08-congelar-preload.cjs), que repite el primer dibujo durante el arrastre, la prueba corregida falla en las tres variantes («la cifra es la del núcleo»: 950 frente a 1030).

| Caso (Chromium 1234) | Prueba original | Prueba sincronizada |
|---|---|---|
| 820 × 1180 táctil, renderizador 8× más lento ([`ux08/`](resultados-ci335/ux08/)) ([`herramientas/cpu-throttle-preload.cjs`](herramientas/cpu-throttle-preload.cjs)) | **1 de 3 falla**, con las cifras exactas de la CI | 5/5 |
| 820 × 1180 táctil, sin ralentizar, con 1, 2 y 4 CPU ([`ux08/original-sin-carga-*`](resultados-ci335/ux08/)) | 12/12 (no se reproduce) | — |
| Las tres variantes, coexistencia y núcleo puro | — | 12/12 |
| Control negativo: cotas congeladas | — | **0/3**, falla como debe |

### Validación de este corte (Linux · Node 22.13.0 · Playwright 1.62.1 · Chromium 1234)

**Presentación**, con `RENDER_TIME_SCALE=3` ([`resultados-ci335/presentacion/`](resultados-ci335/presentacion/)). Son las suites del job `presentation-regressions` y las que cambian el tamaño durante la presentación, en dos tandas paralelas:

| Suite | Resultado |
|---|---|
| `presentation` (partición `presentation-d`; P13 en los cuatro tamaños y la prueba nueva) | 58/60, con P13 y la prueba nueva en verde. Ver abajo los otros dos casos |
| `presentation-framing` 11/11 · `-batch` 9/9 · `-minimap` 5/5 · `-story` 8/8 · `-overview` 4/4 · `-visit` 6/6 | verde |
| `presentation-ux-stability` 8/8 · `-reveal` 8/8 · `-route` 8/8 · `-section` 7/7 · `-axon` 9/9 · `-elevation` 10/10 | verde |
| `presentation-light` 6/6 · `-contact` 5/5 · `material-detail` 5/5 · `building-presentation` 7/7 · `brand` 3/3 · `delivery-image` 4/4 | verde |

Los dos casos rojos de `presentation` no se deben a este cambio:
- **«3D camera, focus and editor state return after Escape and browser Back»:** falló con las dos tandas en paralelo; aislado pasa 2/2 con la corrección y 2/2 sin ella. Fue la carga.
- **«R2 P16 long HTML-like room name… 1440x900»:** falla aquí también **sin la corrección**, 2/2: el botón de la parada mide 70,5 px y sobresale 12 px de la tarjeta. En la CI de `cfa8ff24` pasó, así que es propio del entorno local, probablemente las fuentes. La CI de este SHA lo decide.

**A0**, gate en tres navegadores con este cambio ([`resultados-ci335/a0-gate/`](resultados-ci335/a0-gate/); WebKit con los dos controles de entorno declarados):

| Suite | WebKit 26.5 | Chromium 151 | Firefox 153 |
|---|---|---|---|
| `a0-writer-fence` 1440 × 900: escritor obsoleto, reapertura R1-T05, arranque bloqueado ES y EN… | 18/18 | 18/18 | 18/18 |
| `a0-writer-fence` 390 × 844 | 18/18 | 18/18 | 18/18 |
| `a0-browser-residuals`: aviso de ResizeObserver, escrituras dentro de la entrega, encuadre | 19/19 | 19/19 | 19/19 (3D sin probar en 4 casos: sin WebGL) |

Ningún TAP del gate contiene el aviso «ResizeObserver loop…».

### Para Codex

**Comandos de comprobación en Windows** (PowerShell):
```powershell
$env:RENDER_TIME_SCALE='3'; node --test --test-concurrency=1 --test-name-pattern="R2 P13 .*360x800" tests/presentation.browser.test.cjs
node --test --test-concurrency=1 tests/ux08-live-dimensions.browser.test.cjs tests/ux08-coexistence.browser.test.cjs
# UX-08 bajo carga (renderizador 8× más lento) y control negativo (debe fallar):
$env:CPU_THROTTLE='8'; node --require ./docs/qa/a0-composicion-6f1794dd/herramientas/cpu-throttle-preload.cjs --test --test-concurrency=1 --test-name-pattern="820x1180" tests/ux08-live-dimensions.browser.test.cjs; Remove-Item Env:CPU_THROTTLE
node --require ./docs/qa/a0-composicion-6f1794dd/herramientas/ux08-congelar-preload.cjs --test --test-concurrency=1 tests/ux08-live-dimensions.browser.test.cjs
```

**Traza de UX-08:**
```powershell
$env:UX08_CPU_THROTTLE='8'; node docs/qa/a0-composicion-6f1794dd/herramientas/ux08-traza-arrastre.cjs 820x1180 ux08-traza.json
```

El G7 dirigido de A0 en WebKit Windows sigue los comandos de la sección del 2.º G7.

### Dictamen: **HOLD** para el G7 de Codex y la CI de este SHA

- **P13:** corregido en el producto, con prueba de ida y vuelta.
- **UX-08:** la prueba ya espera a la posición efectiva; no hay defecto funcional.
- **A0:** sin cambios en la puerta de escritores.
- **Falta:**
  1. la CI de #335 sobre este SHA;
  2. el G7 dirigido de Codex en WebKit Windows;
  3. la autorización de Juanma sobre el SHA final.

F0, C-06 y cualquier activación conservan sus gates.

## Límites y siguiente acción

- **Pendiente:**
  - la CI completa de esta composición;
  - el gate WebKit;
  - la decisión del propietario sobre cómo integrar: rebase de #310 o PR nueva desde esta composición. Ninguna de las dos se ha abierto.
- **Gates que se mantienen:** F0 (#274–#279) conserva su propia autorización. Los siete días de observación de F0.2c cuentan desde la activación de A0. C-06 sigue condicionado al cierre de A0.
- **Rollback:** como en #310, es seguro mientras la época no haya subido.
