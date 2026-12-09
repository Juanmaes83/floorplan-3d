# Panel de Presentación 3D · relevo (09/12/2026)

Encargo: rediseñar el panel que aparece en **Presentar mi vivienda → Iniciar presentación** para que el profesional lo
reconozca como la misma plataforma que Blueprint y Despiece, con los controles propios de una presentación al cliente
(Documento Maestro v1.0.30, «Panel de Presentación 3D»). Corrección posterior del propietario: «el menú tapa el lienzo y
la vivienda»; ver §3. **Actualización PB (09/12/2026):** cierre de los dos fallos que Codex reprodujo sobre `97954cea`
y registro en CI de su regresión; ver §8.

| Dato | Valor |
|---|---|
| Repositorio | `Juanmaes83/floorplan-3d` |
| Rama | `claude/compassionate-galileo-mlgigy` |
| Base | `claude/movil-usabilidad-revision` @ `8f1571f035c01519d8864156a2319acc5917ce98` + relevo móvil MV-1…MV-4 (`172c14d2`, ver `docs/qa/relevo-movil-presentacion/HANDOFF.md`) |
| Commits de este corte | `fb807495` (panel) · `40c67fec` (lente) · `c6a01feb` (Escape, notas, servidores de prueba) · `a8734009` (encuadre) · `cfd426c7`…`a1adb9b8` (correcciones del recorrido, §4) · `f5d11a33` (vídeos) · el commit que cierra este documento · **PB (§8):** `cdbc1c82`, `fdba0361`, `7f6d2fb7`, `89487efa`, `4a15c8c6`, `bc503c8a` y el commit que publica §8 |
| SHA candidato y árbol | **PB (§8):** código `89487efa20290135312cd54762c2f78d41c7fc1a` · árbol `45b9a498ab1e8b79a67f3f7c2eac57edec22f9a6` (Preview probada en §8.4). Anterior: código `a1adb9b8` · árbol `845c3459` (§7) |
| Producción | **Pendiente.** Requiere autorización del propietario sobre un SHA exacto. Sin PR productiva, fusión, despliegue, activación ni gasto. |

## 1. Punto de partida comprobado

- Remoto `claude/movil-usabilidad-revision`: HEAD `d1b27fe97b55cdb385efe6e296ba811022e7a530` («Blueprint y Despiece 3D:
  elegir y encuadrar una estancia (#48)», 08/12/2026 23:44 UTC), único avance publicado después de `8f1571f0`.
  Es **otra implementación** de la elección de estancia en Blueprint/Despiece, distinta de MV-1 (`75eac612`, ya en esta
  rama): toca los mismos 9 ficheros (`bpdp/runtime/*`, `tests/bpdp-estancia.test.cjs`, `tests/movil-revision…`,
  `.github/workflows/bpdp-browser.yml`). **No se integra aquí** (fuera del alcance del panel). Pendiente P1 de §6.
- Antes: `172c14d2` (worktree aparte servido con `UX07_ROOT`), mismo proyecto de ejemplo y mismas vistas.

## 2. Qué ve el profesional

**Cabecera** (familia Blueprint/Despiece): `← Volver a editar` · `PRESENTACIÓN 3D` · nombre de la vista · `Capas` ·
`● Vídeo` · `··· Más`. El plano pequeño («Plano ▾») se pliega desde el lienzo.

**Barra inferior:** `‹` · selector con **un solo contador** («Dormitorio principal · 2 de 2 ▾», lista agrupada por
planta en edificios) · `›` · `Preparar esta vista` (abre Render con esa vista, planta y revisión, y vuelve al origen).
Móvil vertical: dos filas (navegación / «Preparar esta vista» a todo el ancho; la planta, bajo la vista en el selector).
Horizontal y escritorio: una fila.

**Vista previa:** avance + «Detener vista previa»; Escape la detiene. **Grabación:** «Grabando vídeo…» con avance en la
barra y en «Vídeo». «Vídeo» abre el selector con «De los dibujos a la maqueta».

**«Más»:** Ajustar vista (Luz, Sombras, Revelar acabados, Recorrer desde entrada) · Imagen y observación (Guardar PNG,
Compartir imagen, Añadir observación) · Material de trabajo (Descargar vistas y proyecto editable (ZIP)) · Asistente.
Hoja inferior en vertical; panel lateral en horizontal y escritorio; se desplaza si no cabe.

## 3. La maqueta no queda bajo los paneles (corrección del propietario)

- **Lente de cámara** (`View3D.setPresentationLens`): al abrir «Más», «Capas» o la lista de vistas, la cámara desplaza y
  escala la imagen (view offset) para que la vivienda quede en el lado libre; al cerrarlos vuelve. No cambia la pose ni
  el proyecto; **la captura PNG no cambia** (la lente se suspende al capturar y en entregables/espejo).
- Con un menú abierto, las notas de la barra se ocultan (salvo un aviso) y la hoja de «Más» baja: más espacio para la
  maqueta en vertical.
- Paneles desplazables sobre WebGL: `clip-path` evita la franja sin pintar de Chromium.
- Prueba: `tests/presentacion-panel.browser.test.cjs` mide cuánto de la maqueta cubre cada panel (≤ 4 %) y su tamaño.

## 4. Fallos encontrados en el recorrido y regresiones → causa → corrección

| Síntoma | Causa | Corrección |
|---|---|---|
| Lente deformaba la vista; luz/contacto fallaban (`aspect`) | `setViewOffset` fija `camera.aspect=fullW/fullH` | se pasa la imagen completa con el aspecto de la cámara (`40c67fec`) |
| Dormitorio en móvil horizontal: vista baja sobre los armarios del cuarto vecino | la banda libre (~3:1) elegía otra cámara; los armarios sin altura guardada no cuentan como obstáculo | la estancia se encuadra en una región de proporción ≤ 1,5:1 centrada en la banda (`a8734009`); mismo ángulo que antes |
| Sección dinámica movía la vista general (§14.38) | la fila de escenas agrandaba la barra y reducía la región | la fila de escenas no cuenta para el encuadre (`a8734009`) |
| Escape durante «Descargar vistas…» no cancelaba | Escape cerraba primero «Más» | con la exportación en curso, Escape cancela (`c6a01feb`) |
| Minimapa tardaba en anunciar «Vista 2» | la primera `.presentation-status` era la línea de exportación | el anunciador vuelve a ser el primero (`c6a01feb`) |
| Escape durante un recorrido solo cerraba «Más»; «Recorrer desde entrada» dejaba «Más» abierto | prioridad de Escape | Escape corta antes el recorrido o la exportación; el recorrido cierra «Más» (`cfd426c7`) |
| Avisos (toast) encima de la cabecera | posición del aviso del editor | en presentación, el aviso sale bajo la cabecera (`571f338b`) |
| Fachada visual bajo el reproductor en 844×390 | la escena se encuadraba sin el reproductor | solo la fachada frontal (pose intermedia) se encuadra en la banda sobre el reproductor; inicio y final siguen siendo las vistas exactas (p = 0 / p = 1) (`0da19ff9`, `85f678ea`) |
| El botón ▶ saltaba 66 px al pulsarlo | el reproductor iba encima de la navegación, que se oculta al reproducir | el reproductor es lo último de la barra inferior (`85f678ea`) |
| Aviso de fallo de una plantilla en curso invisible | se insertaba dentro de «Más» (cerrado) | va a las notas de la barra inferior (`85f678ea`) |
| Al «Recorrer» desde la visita, la cabecera tapaba la barra del paseo | la cabecera y el plano pequeño seguían visibles durante el paseo | mientras se camina, cabecera, barra y plano pequeño se apartan; vuelven al salir (`11c8a716`) |
| Al grabar el vídeo, el diálogo modal tapaba la vivienda (corrección del propietario) | la grabación se mostraba en el diálogo modal centrado | durante la grabación el diálogo pasa a una tarjeta compacta no modal bajo la cabecera, con progreso y «Cancelar»; Escape cancela; al terminar o cancelar vuelve el diálogo con el resultado (`97088143`) |
| Vista previa: el profesional no sabía cómo salir | la barra seguía mostrando ‹ selector › durante la vista previa | la barra muestra «Vista previa · i de n» y «Detener vista previa»; Escape la detiene y el foco vuelve a «Vídeo» (`f7d665b0`, prueba `be613a50`) |
| El botón ▶ bajaba 50 px al llegar a una estancia; en horizontal se movía 109 px de lado | la fila «Explorar desde aquí / Volver a la sección» aparecía bajo el transporte; en horizontal el transporte se recolocaba al ocultar un botón | la fila de llegada va encima del transporte y, en horizontal, los tres botones ocupan huecos fijos (`88827f2e`) |
| `presentation-visit-handover`: la lista de vistas no llegaba a abrirse al terminar una historia | **de la prueba, no del panel:** al terminar la historia el panel vuelve a dibujar la lista; la ayuda leía el botón ya retirado de la página, no lo encontraba dentro del menú y no lo abría (localizado con traza: `where:""`, menú nunca abierto) | la ayuda espera a que el botón esté en la página antes de decidir qué menú abrir (`345b7683`, `2628e618`) |
| El reproductor cambiaba de altura al llegar a una estancia en las historias con visita | la fila de llegada aparecía y desaparecía | en las historias con visita la fila queda reservada (hueco invisible) desde el principio (`51159463`) |
| Móvil vertical: «Escena anterior / siguiente» no cabían y se cortaban | rótulos largos en una rejilla de 390 px | en vertical estrecho son flechas ‹ › con su nombre como título y nombre accesible (`56a0ff70`) |
| Móvil vertical: al terminar la historia, la barra de vistas y el reproductor tapaban la vivienda (corrección del propietario) | se mostraban a la vez la barra de vistas y el cierre de la historia | al terminar, la barra de vistas se aparta hasta «Continuar presentación» (`1f39bacf`) |
| El motivo por el que «Vídeo» no está disponible no se veía ni se podía señalar durante una historia | el aviso es visualmente oculto y no recibía el puntero | el aviso se muestra al enfocarlo (teclado) o al pulsar «Vídeo» bloqueado, y entonces admite el puntero (`6d442abb`, `86fdd334`) |
| Teclado: desde «Capas» el tabulador saltaba a «Más» y dejaba «Vídeo» para después | «Vídeo» se añadía al final de la cabecera y solo el CSS (`order`) lo colocaba en medio | «Vídeo» se inserta antes de «Más» al crearse y al volver del paseo: el orden del teclado es el que se ve (`35942af7`, `d9765253`) |
| Con EN, el panel «Capas» seguía en español | las capas de contexto (`js/territory-placement-ui.js`) no tenían traducción | rótulos, estados y aviso en ES/EN; se vuelven a rotular al cambiar de idioma (`a1adb9b8`) |
| Pruebas de vídeo y de Render con rótulos o posiciones antiguas | esperaban «Preparar entrega», el último botón de la barra o «Detener» en la cabecera | usan «Preparar esta vista», `#presentationNext`, la ayuda del panel para lo que vive en «Más» y «Detener vista previa» en la barra (`72f4a27c`, `6d442abb`, `c2ea20e3`) |
| `presentation-reveal`/`route`/… : el minimapa «tapaba» Volver | sus servidores de prueba servían `.css` como `text/html` y Chromium ignoraba `css/presentation-panel.css` | `text/css` en esos 6 servidores (solo pruebas; en Vercel ya es correcto) |

Probado y **descartado**: usar la altura de catálogo de los muebles en el encuadre del motor (`presentation-core.js`)
rompía 4 de 7 pruebas puras de encuadre; cambio de alcance mayor, queda como P3.

## 5. Pruebas

Código probado: `a1adb9b8` (los commits posteriores solo añaden documentos y evidencias en `docs/`). Ejecución local
09/12/2026, `node --test`, Chromium de Playwright.

| Conjunto | Resultado |
|---|---|
| Pruebas puras (195 ficheros, sin navegador) | **1802 PASS · 0 FAIL · 3 SKIP** (omitidas por la propia prueba) |
| Panel y cabecera: `presentacion-panel` 9, `presentation-focus` 2, `presentation-ux-stability` 8, `tour-video` 6 | PASS |
| Presentación: `presentation` 60, `-visit` 6, `-visit-handover` 3, `-story` 8, `-templates` 19, `-elevation` 10, `-overview` 4, `-framing` 11, `-section` 7, `-axon` 9, `-minimap` 5, `-batch` 9, `-route` 8, `-reveal` 8, `-contact` 5, `-light` 6, `building-presentation` 7 | PASS |
| Render y vídeo: `c2-render-estancia` 8, `c2-render-cruzado` 6, `ferrow-render-capitulos` 1, `presentacion-video-render` 6, `render-ia-codigo` 2, `scene-export` 8, `ferrow-apertura` 3, `ferrow-encuadre-salida` 3 | PASS |
| Móvil, idioma y vecinos: `movil-revision` 13, `no-chinese-display` 7 (ES/EN, sin CJK visible), `professional-workspace` 17, `territory-integration` 3 + 11 puras, `material-detail` 5, `home-catalogo` 4 | PASS |

`tour-video` y la tanda de `presentation`/`movil-revision`/`presentacion-panel` se ejecutaron sobre `d9765253`; el único
cambio de código posterior (`a1adb9b8`, rótulos de «Capas» en EN) se validó con `professional-workspace`,
`territory-integration`, `presentation-ux-stability` y `no-chinese-display`.

Recorrido del encargo cubierto: Vista general → Dormitorio principal → «Preparar esta vista» (Render) → volver a la misma
vista → vista previa → «Detener vista previa» / Escape → grabación con avance (`tour-video`, `presentacion-video-render`,
`c2-render-*`, vídeos de §7); vuelta desde un capítulo (`ferrow-render-capitulos`, `presentation-story`); edificio de
varias plantas y lista agrupada (`building-presentation`); apertura «De los dibujos a la maqueta» (`presentacion-panel`,
`presentacion-video-render`, `ferrow-render-capitulos`, `ferrow-apertura`, `ferrow-encuadre-salida`); toque (móvil emulado) y teclado (`presentation-focus`, `tour-video`); ES y EN.

Emulación Playwright/Chromium (escritorio 1440×900, móvil vertical 390×844 y 360×800, horizontal 844×390; toque
emulado). **Dispositivo físico: NOT_RUN.**

**CI:** los workflows se disparan con `pull_request`; sin PR (no autorizada) no hay ejecución de CI sobre este SHA.

## 6. Pendientes y efecto

- **P1 · Reconciliar `d1b27fe9` con MV-1.** Dos implementaciones de «elegir estancia» en Blueprint/Despiece. Efecto: al
  integrar ambas ramas habrá conflicto en `bpdp/runtime/*`; decide el propietario/Codex cuál se conserva.
- **P2 · Dispositivo físico** (iPhone/Android, vertical y horizontal): NOT_RUN. Efecto: barra de direcciones, zona
  segura y rendimiento de la lente sin verificar en hardware.
- **P3 · Altura de catálogo en el encuadre.** El proyecto de ejemplo no guarda `heightMm` de muebles; el motor de
  encuadre los trata como de 0 m. Efecto: en otras proporciones podría elegirse una vista sobre muebles altos.
- **P4 · CI** sobre el SHA candidato: requiere PR (no autorizada aquí).
- **Producción:** pendiente de autorización sobre SHA exacto.

## 7. Evidencias

- `antes-despues/` — mismo proyecto y vistas (Vista general, Dormitorio principal) en escritorio, vertical y horizontal.
- `despues/` — lista de vistas, «Más» y «Capas» abiertos: la vivienda sigue visible.
- `video/` — recorrido continuo (emulación): `recorrido-vertical-es.mp4` (390×844, toque), `recorrido-horizontal-es.mp4`
  (844×390, toque), `recorrido-escritorio-es.mp4` y `recorrido-escritorio-en.mp4` (1440×900). Vista general → Dormitorio
  principal → «Preparar esta vista» (Render) → volver → «Más» y «Capas» → «Vídeo» → vista previa y «Detener vista previa»
  → grabación «Grabando vídeo…» con avance → cancelar. Los rótulos numerados son de la toma, no del producto.

**Candidata:** código `a1adb9b874f207795f8666b1320e6ef233b24f0e` (árbol `845c345977c2f80ceb4093727ffee3a41b4700bc`).
El SHA y el árbol del commit que publica este documento, con su Preview de Vercel, se comunican en el informe de entrega
(un commit no puede citar su propio SHA). Rama `claude/compassionate-galileo-mlgigy`; base en la cabecera de este
documento; contiene `master@cf214e76` (#344, #345).

## 8. PB · Fallos reproducidos por Codex sobre `97954cea` (09/12/2026)

Punto de partida: `97954cea` (auditado por Codex) y `fdba0361` (último corte auditado del panel). Se conservan todos los
avances posteriores de esta rama. Corte independiente de AE-0 y de los cambios de Entregar.

### 8.1 Causas y correcciones

| Fallo | Síntoma (Codex, reproducido) | Causa | Corrección |
|---|---|---|---|
| **1 · Capas tapa la maqueta desde una estancia** | Móvil vertical, Dormitorio principal: «Capas» cubre el 9,93 % de la maqueta (horizontal 6,73 %; 375×667 25,26 %) | En una estancia la maqueta proyectada es mayor que la pantalla; la lente escalaba con un factor fijo y no comprobaba cuánto quedaba bajo los paneles abiertos. En vertical, «Capas» era un panel flotante sin fondo opaco ni cierre propio | `lensTarget()` (`js/presentation-ui.js`) mide el solape de cada panel abierto con la maqueta y busca el factor de escala que lo deja ≤ 3 % (si no existe, el que lo deja ≤ 1 % alejando la cámara); `updateLens()` repite la medida hasta 2 veces cuando el panel termina de colocarse. En vertical, «Capas» es una hoja inferior opaca sobre la barra (`css/presentation-panel.css`) con **«Ocultar capas»** (44 px) para plegarla de un toque y volver a abrirla desde «Capas» cuando se quiera personalizar (corrección del propietario). Al cerrar, la lente vuelve al encuadre de la vista. |
| **2 · El selector se cierra al terminar la transición inicial** | Abierto mientras la vista inicial se mueve, al terminar queda `open:false`, `aria-expanded=false` y el foco en «Volver a editar» | Al final de la secuencia de inicio, `closeButton.focus()` sin condición; el foco al salir del selector lo cerraba. Además, abierto tan pronto la lista aún no tiene vistas y el foco no entraba en ella | El foco solo va a «Volver a editar» si nadie lo ha tomado (ni menú, ni «Capas», ni foco dentro del panel). `menuFocusPending`: si la lista se abre antes de dibujarse, el foco entra en la vista activa en cuanto se dibuja. |

Commits: `cdbc1c82` (corrección), `fdba0361` (la prueba ya no pisa el nombre del panel), `7f6d2fb7` (foco al dibujarse
la lista), `89487efa` (registro en CI), `4a15c8c6` (`PANEL_BASE` para repetir en una Preview), `bc503c8a` (evidencia).

### 8.2 Regresiones (fallan antes, pasan después)

`tests/presentacion-panel-estancia.browser.test.cjs` (12 casos):

- **Fallo 1** (7): vertical ES/EN, horizontal ES/EN, escritorio ES/EN y 375×667 ES; toque en móvil, teclado en escritorio.
  Para «Capas», «Más» y la lista de vistas mide el solape (≤ 4 %) y el tamaño útil de la maqueta (≥ 20 %) en Vista
  general, Dormitorio principal y **al volver de Render** con «Preparar esta vista»; comprueba que Render abre en la
  estancia elegida (`room:rom_master`), que el foco vuelve al botón y que el encuadre se recupera al cerrar. Después,
  «Ocultar capas» cierra el panel y, con teclado, devuelve el foco a «Capas».
- **Fallo 2** (5): escritorio ES/EN, vertical ES/EN, horizontal EN. Abre el selector mientras la vista inicial se mueve
  (`moving=true`), espera a que termine y 1,2 s más: sigue abierto, `aria-expanded=true` y el foco dentro de la lista;
  elige Dormitorio principal con teclado (↓ + Intro) o toque; vuelve a abrir y cierra a propósito (Escape o el propio
  selector) con el foco en el selector.

| Código | Fallo 1 | Fallo 2 |
|---|---|---|
| `97954cea` (antes; worktree servido con `UX07_ROOT`) | **5 FAIL** · vertical ES/EN 9,93 %, horizontal ES/EN 6,73 %, 375×667 25,26 %; escritorio pasa (1,09 %) | **5 FAIL** · `{"open":false,"expanded":"false","focus":"presentationClose"}` |
| `89487efa` (después, local) | **7 PASS** · máx. en Dormitorio y tras Render: vertical 0,98 %, horizontal 0,82 %, escritorio 0,99 %, 375×667 0,73 %; Vista general 0 % | **5 PASS** |
| Preview de `89487efa` (§8.4) | **7 PASS** (mismos valores) | **5 PASS** |

Nota para la aceptación visual: con un panel abierto en una estancia, la lente puede alejar la cámara para mostrar la
estancia dentro de la vivienda (p. ej. lista de vistas en horizontal: tamaño 0,652), como ya hacía «Más». Decide Juanma.

### 8.3 Registro en CI (punto de Codex)

Codex encontró sobre `fdba0361` que la guarda de cobertura fallaba porque la nueva prueba no estaba en ningún workflow.
`89487efa` la registra en `tests/regression-partitions.json` como shard histórico propio
`presentacion-panel-estancia` con su clasificación (se ejecuta en `.github/workflows/consolidation-regression.yml`,
job `historical`, en `pull_request`; 459 s locales frente al límite de 1100 s × `RENDER_TIME_SCALE`).

```bash
node --test tests/browser-test-coverage.test.cjs
node scripts/qa/check-browser-test-coverage.cjs
node scripts/qa/check-browser-test-coverage.cjs --list presentacion-panel-estancia
```

Resultado: `# pass 1 · # fail 0`; «247 browser test files · 128 in the regression manifest (59 blocking) · 0 uncovered»;
el shard aparece en `--matrix` y `--list` devuelve el fichero.

### 8.4 Pruebas

**Local** (09/12/2026, `node --test`, Chromium de Playwright, emulación; código idéntico a `89487efa` en `js/`, `css/` e
`index.html`):

| Conjunto | Resultado |
|---|---|
| `presentacion-panel-estancia` (nuevo) | 12 PASS · 0 FAIL |
| Panel: `presentacion-panel` 9, `presentation-focus` 2, `presentation-ux-stability` 8 | PASS |
| Móvil: `movil-revision` 13 | PASS |
| Vídeo: `tour-video` 6, `presentacion-video-render` 6, `ferrow-apertura` 3, `ferrow-encuadre-salida` 3 | PASS |
| Render por estancia: `c2-render-estancia` 8 | PASS |
| Presentación: `presentation` 60 | PASS |
| Idioma y vecinos: `no-chinese-display` 7 (ES/EN sin CJK visible), `territory-integration` 3, `professional-workspace` 17 | PASS |
| Pruebas puras (197 ficheros) | 1842 PASS · 0 FAIL · 3 SKIP (omitidas por la propia prueba) |
| Guarda de cobertura | PASS (§8.3) |

```bash
node --test --test-concurrency=1 tests/presentacion-panel-estancia.browser.test.cjs
node --test --test-name-pattern 'Fallo 1' tests/presentacion-panel-estancia.browser.test.cjs
node --test --test-name-pattern 'Fallo 2' tests/presentacion-panel-estancia.browser.test.cjs
```

Antes: el mismo fichero con `UX07_ROOT=<worktree de 97954cea>`.

**Preview** (Vercel, despliegue `dpl_Bha8QtihPuxEz9cC8QuESBkcMj99`, commit `89487efa`, estado READY):
<https://floorplan-3d-a611urgc4-juanma-espinosas-projects.vercel.app/> — 12 PASS · 0 FAIL con

```bash
PANEL_BASE=https://floorplan-3d-a611urgc4-juanma-espinosas-projects.vercel.app/ node --test --test-concurrency=1 tests/presentacion-panel-estancia.browser.test.cjs
```

**CI:** **no ejecutada** sobre estos SHA. La rama no tiene PR (no autorizada) y los workflows se disparan con
`pull_request`; en GitHub solo corrió «Vercel Preview Comments». El registro (§8.3) hace que la regresión corra en
cuanto exista la PR.

**Dispositivo físico:** **NOT_RUN** (iPhone/Android, vertical y horizontal, toque real; teclado físico en escritorio).

### 8.5 Evidencia antes/después

`docs/qa/panel-presentacion/fallos-codex/` (rótulos «ANTES · 97954cea» / «DESPUÉS · 89487efa», mismo proyecto y vista):

- `capas-vertical-antes-despues.jpg` — 390×844, Dormitorio principal, «Capas» abierta: antes tapa la vivienda (9,93 %);
  después hoja inferior opaca con «Ocultar capas» y la vivienda libre.
- `vistas-horizontal-antes-despues.jpg` — 844×390, lista de vistas abierta en Dormitorio principal (6,73 % → 0,82 %).
- `selector-transicion-antes-despues.jpg` — selector abierto durante la transición inicial: antes se cierra y el foco
  salta a «Volver a editar»; después sigue abierto con la vista activa enfocada.

### 8.6 Límites y siguiente acción

- La lente nunca cambia la pose ni el proyecto ni la captura PNG; solo el encuadre en pantalla con un panel abierto.
- Pendientes: CI con PR (P4), dispositivo físico (P2), aceptación visual de Juanma (§8.2, nota), Producción con
  autorización sobre SHA exacto.
- Siguiente: Codex revisa e integra; AE-0…AE-5 (Entregar) continúan en rama separada.
