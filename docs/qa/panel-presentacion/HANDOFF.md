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
| Commits de este corte | `fb807495` (panel) · `40c67fec` (lente) · `c6a01feb` (Escape, notas, servidores de prueba) · `a8734009` (encuadre) · el commit que añade este documento |
| SHA candidato y árbol | ver §7 (se fijan al publicar este documento) |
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
| `presentation-visit-handover` (una vez, bajo carga): la lista de vistas no llegaba a verse | un reencuadre tardío al final de la historia cerró el menú recién abierto; aislado no se reproduce | la ayuda de las pruebas reabre el menú una vez y lo anota en la salida (`345b7683`); seguimiento en P5 |
| `presentation-reveal`/`route`/… : el minimapa «tapaba» Volver | sus servidores de prueba servían `.css` como `text/html` y Chromium ignoraba `css/presentation-panel.css` | `text/css` en esos 6 servidores (solo pruebas; en Vercel ya es correcto) |

Probado y **descartado**: usar la altura de catálogo de los muebles en el encuadre del motor (`presentation-core.js`)
rompía 4 de 7 pruebas puras de encuadre; cambio de alcance mayor, queda como P3.

## 5. Pruebas

RESULTADOS_PRUEBAS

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
- **P5 · Menú de vistas al final de una historia bajo carga.** Una vez, con tres pruebas de navegador en paralelo, el
  menú se cerró justo después de abrirse; no se ha reproducido aislado. Efecto: en un equipo lento, el profesional
  puede tener que pulsar el selector dos veces. Pendiente de confirmar en dispositivo físico.
- **Producción:** pendiente de autorización sobre SHA exacto.

## 7. Evidencias

- `antes-despues/` — mismo proyecto y vistas (Vista general, Dormitorio principal) en escritorio, vertical y horizontal.
- `despues/` — lista de vistas, «Más» y «Capas» abiertos: la vivienda sigue visible.
- `video/` — recorrido continuo por formato (ver §5).

SHA_ARBOL
