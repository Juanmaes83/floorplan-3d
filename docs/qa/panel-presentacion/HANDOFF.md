# Panel de Presentación 3D · relevo (09/12/2026)

Encargo: rediseñar el panel que aparece en **Presentar mi vivienda → Iniciar presentación** para que el profesional lo
reconozca como la misma plataforma que Blueprint y Despiece, con los controles propios de una presentación al cliente
(Documento Maestro v1.0.30, «Panel de Presentación 3D»). Corrección posterior del propietario: «el menú tapa el lienzo y
la vivienda»; ver §3.

| Dato | Valor |
|---|---|
| Repositorio | `Juanmaes83/floorplan-3d` |
| Rama | `claude/compassionate-galileo-mlgigy` |
| Base | `claude/movil-usabilidad-revision` @ `8f1571f035c01519d8864156a2319acc5917ce98` + relevo móvil MV-1…MV-4 (`172c14d2`, ver `docs/qa/relevo-movil-presentacion/HANDOFF.md`) |
| Commits de este corte | `fb807495` (panel) · `40c67fec` (lente) · `c6a01feb` (Escape, notas, servidores de prueba) · `a8734009` (encuadre) · `cfd426c7`…`a1adb9b8` (correcciones del recorrido, §4) · `f5d11a33` (vídeos) · el commit que cierra este documento |
| SHA candidato y árbol | código `a1adb9b8` · árbol `845c3459` (§7); commit del documento y Preview en el informe de entrega |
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
