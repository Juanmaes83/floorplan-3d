# Checkpoint de reanudación · C-05 tras la 2.ª revisión de Codex · 02/12/2026

Estado contrastado en GitHub al empezar este corte:
- master `6f1794dd59d454bc89887b2e14e34d4fc8f232ef` (C-01, C-02, C-02b, C-03 y C-04 integrados);
- #331 en borrador, HEAD `befac45b50071f12d870db36f3a005af2fe649dd`, árbol `c6f72fd1cb7a2678d65389bf9f15e945aed4b8ae`;
- A0 compuesto en `claude/practical-hypatia-igsc3a` @ `ce0cc8cf6eb11c72a08abac80dbdf9c32ff1d4ec`;
- Documento Maestro de referencia: v1.0.7 (#326, `3c993069`).

## Historia de #331 (SHA → qué cambió)

| SHA | Qué | CI |
|---|---|---|
| `f6a2a4d9` | Estabiliza la prueba de foco de la cabecera. La autorización previa del propietario cubre **solo** este SHA | `contract` 227/227; Visita 3D 4/4 y 5/5 |
| `befac45b` | G7 de Codex: Atrás durante la apertura, última decisión del usuario, inclinación al retomar e identidad de la entrega | `contract` 226/227 en el [intento 1](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46778535861) (intermitente en `asesor-rubik-live`) y **227/227** en el [intento 2](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46778535861/job/143127607439); Visita 3D [8/8 y 5/5](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46778535861/job/143110517236); `project-first` en rojo por `share-link`, que depende de la fecha |
| este corte (dos commits) | (1) `share-link`: la caducidad se comprueba por su valor. (2) C-05: un toque abre la visita aunque el navegador no sintetice el `click` | se informa en #331 tras la subida |

El SHA de esta subida se informa en #331 y en la entrega. Este archivo viaja dentro de ese commit y no puede contener su propio hash.

## C-05 · 2.ª revisión de Codex

**Reentrada táctil inmediata en Chromium 1234 sobre Windows.** Codex observó 7/8: el toque inmediato tras Atrás llega a `#deliveryWalk` (`touchstart` y `touchend`) pero sin `click`. La portada se queda abierta y `#walkStart` sigue oculto.
- **En Linux no se reproduce de forma natural.** En 6 de 6 toques llega el `click`, incluso a 0 ms del deslizamiento.
- **Descartado en la página:**
  - fling: la escena tiene `touch-action: none` y el deslizamiento no produce `pointercancel`;
  - un `preventDefault` táctil: no hay oyentes `touchstart`/`touchend` que cancelen.
- **La causa exacta de que falte el `click` está en el propio navegador** (síntesis del toque) y no puede confirmarse desde Linux.
- **Corrección** (`js/delivery-client.js`): la portada ya no depende del `click` sintetizado.
  - Con el dedo, «Explorar la vivienda» y «Ver la presentación» se activan al levantarlo, si el toque empezó y terminó en el botón.
  - Un gesto que el navegador convierte en desplazamiento llega como `pointercancel` y no hace nada.
  - El `click` posterior a ese toque se ignora, así que un toque es una sola entrada; `visit()` además solo actúa con la portada a la vista.
  - Teclado y ratón siguen por `click`.
  - Sin clic fantasma: si el botón ya se activó con el dedo, su `touchend` cancela el gesto. Sin eso, el `click` del mismo toque caía sobre la tarjeta de entrada y empezaba el recorrido sin «Empezar». Lo detectaron los casos 4 y 7 de la suite.
- **Prueba nueva:** fija en Linux la condición de Windows. Un oyente cancela el `touchend`, que es lo que impide sintetizar el `click`; el toque sigue siendo uno solo, real e inmediato.
  - Con `befac45b` **falla**: la portada se queda, como en Windows.
  - Con la corrección **pasa**: un toque, una entrada, la reentrada tras mirar hacia abajo recupera posición, rumbo e inclinación, y hay una sola salida y un solo plano.
  - Otra prueba: Enter abre la visita una sola vez.
  - Se conserva el caso «reentrada inmediata con el dedo» tal cual: primer toque inmediato, sin pausas, segundos toques ni clics forzados.
- **Pendiente:** el contraste en Windows (Chromium 1234, Playwright 1.62.1, `RENDER_TIME_SCALE=3`) de `tests/c05-visita-movil.browser.test.cjs` completo. El verde de Linux no cierra por sí solo el hallazgo.

**CI separada del cambio de producto:**
- `project-first` · `share-link`: commit aparte en esta misma subida, para no gastar otro ciclo de CI.
  - Acepta día y mes de una o dos cifras.
  - Comprueba que la fecha mostrada es la caducidad real de la publicación y que cae a `ttlDays` días.
  - Reproducido el rojo en master `6f1794dd`; verde en local con la corrección.
- `asesor-rubik-live` (intento 1 de `befac45b`): **intermitente observado, causa sin confirmar**. Hipótesis: la prueba lee la última respuesta antes de que llegue al simulador. 12/12 en local (`befac45b` y master); verde en el intento 2. No se cambia en este corte.
- Barra «Explorar: Vista aérea · Recorrer · Exterior» (`#modes3d`) visible con la tarjeta de entrada: ya estaba en `f6a2a4d9`. **Mejora visual anotada**, sin cambio en este corte.

## A0 · caso pendiente de WebKit (rama propia, separada de #331)

- **Codex (Windows, WebKit 26.6, perfil persistente por contexto):**
  - puerta de escritores: 14/14 a 390×844 y 13/14 a 1440×900;
  - residuales: 13/13.
  - Pendiente: «F0.2b activo: confirmación tras esperar el lock, espejo tras la barrera y conflictos leen la época dentro de su escritura». Las escrituras pasaron, pero la aserción final encontró «ResizeObserver loop completed with undelivered notifications».
- **Aquí:** ese caso, instrumentado con un detector de devoluciones de `ResizeObserver` que cambian en la misma entrega el tamaño de cualquier elemento observado por cualquier observador, da **0 cambios y 0 errores** en Chromium 1234 y en Firefox 153 a 1440×900.
  - El bucle es propio de cómo WebKit entrega las observaciones en ese escenario.
  - No afecta al contrato de escritura: lo que verifican las escrituras pasó en WebKit. La aserción de cero errores se mantiene.
- **WebKit aquí:** WebKit 26.5 en Linux se cae al cargar el editor, también en master y también con perfil persistente. No sirve para aislar el observador.
- **Para Codex** (comando y detector en `docs/qa/a0-composicion-6f1794dd/` de `claude/practical-hypatia-igsc3a`): ejecutar ese caso en WebKit 26.6 sobre Windows con `ro-instrument-preload.cjs`. Su salida nombra el observador, el momento y los elementos que cambian de tamaño.

## Delta preparado para el Documento Maestro (#326)

> C-05 · Visita 3D del cliente · #331 borrador. G7 sobre `f6a2a4d9` en HOLD (cuatro hallazgos): corregidos en `befac45b` (CI `contract` 227/227 y Visita 3D en verde). La 2.ª revisión de Codex (reentrada táctil sin `click` en Chromium sobre Windows) se corrige en el SHA siguiente, con prueba que fija esa condición. `project-first` (`share-link` según la fecha) se corrige en un commit aparte. Pendiente: contraste en Windows, nuevo G7 de Codex y autorización expresa del propietario. Móvil físico NOT_RUN. **No integrado.**

Solo se marcará «integrado» cuando pueda verificarse en master.

## Gates y frentes protegidos

- **Producción:** builds automáticos en pausa. No se fusiona, no se despliega a Production y no se activa nada.
- **A0, F0 y C-06** conservan sus gates propios. Los siete días de F0.2c cuentan desde la activación de A0, y C-06 depende de A0.
- **#332 PDF externo:** es de Codex, fuera de C-05 y de A0.
- **Pendientes con sus propios gates:** NAV-3D (destinos Waypoint y rutas), Blueprint 3D y Despiece premium, Blender, Gesture Labs V2, y GLB, importación e IA.
- **Orden del MVP:** los renders largos (más de 20 s por efecto) van al final, y el examen de los cinco proyectos es la última acción de aceptación.

## Reanudar

1. Contrastar en GitHub master, #331 y `claude/practical-hypatia-igsc3a`.
2. C-05:
   - leer la CI del SHA publicado (`contract`, el shard `historical (visita-3d)` y `project-first`);
   - pedir a Codex el contraste en Windows de `c05-visita-movil`;
   - entregar a Juanma la Preview con acceso compartido.
3. A0: pedir a Codex la ejecución instrumentada en WebKit 26.6 sobre Windows, con el comando del expediente de A0.
