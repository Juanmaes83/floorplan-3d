# Gesture Labs V2 · Presentación con gestos desde Entregar → P11 · HANDOFF

> **Estado:** candidata de laboratorio para la revisión física de Juanma y Codex. **No es una función publicada.** Solo se carga
> con `?gesture-lab=1`; sin ese parámetro RUBIK no cambia. No autoriza PR productiva, merge, activación ni despliegue.

- **Encargo:** [ENCARGO-GESTURE-LABS-V2.md @ claude/gesture-labs@6a5190d9](https://github.com/Juanmaes83/floorplan-3d/blob/6a5190d96b144562ff0bb0668fbf08315e093b83/docs/qa/gesture-labs/v2/ENCARGO-GESTURE-LABS-V2.md), en especial «Contrato resumido» e «Inventario de reutilización».
- **Rama:** `claude/gesture-labs-v2`.
- **Base:** la candidata del laboratorio en la que Juanma probó la cámara: `claude/gesture-labs` @ `92ffb5f130035228d38f5de9ace57b0c699e93f6`.
  - `6a5190d9` solo añade el documento del encargo sobre ella; el código del producto es idéntico.
  - Ninguna otra rama contiene `gesture-lab/`.
  - La base va 233 commits por detrás de `master` (`8203d09b`). No se ha fusionado: la integración es de Codex.

## 0 · Corte 2 · relevo de Codex (04/12/2026)

Responde al [«Relevo para Claude Code 2»](https://github.com/Juanmaes83/floorplan-3d/blob/aacb15e31a9be816e1b34293def1bbc6caf07618/docs/qa/gesture-labs/v2/REVISION-CODEX-WINDOWS.md#relevo-para-claude-code-2) de la auditoría de Codex en Windows (`aacb15e3`).
Parte de `50924f38` (corte 1) y conserva las cuatro escenas y el inicio voluntario de la cámara.

| Hallazgo de Codex | Corrección | Prueba |
|---|---|---|
| Con el detector fallando, la cámara seguía `on`, con pista `live` y modelo abierto (catch vacío del bucle). | Al primer fallo de `hands.send` la cámara se **apaga**: pistas, `srcObject`, modelo (`hands.close`) y bucle; estado `error` con aviso ES/EN; siguen teclado y «Controles». Igual si la pista de vídeo termina (cámara desconectada). Un fallo **tardío** de una activación anterior (testigo distinto) no toca la cámara reactivada. | navegador 6 · sonda A |
| Abrir antes de que cargue el visor 3D dejaba el editor en 2D y la preparación fallaba («cámara de presentación todavía no está lista»). | La preparación **espera** a que exista `window.View3D` y distingue `waiting` → `ready` · `failed` (sin WebGL, visor que no llega en 45 s, vista 3D que no abre, contexto perdido). Al pasar a la escena 03 mientras carga: «Preparando la vista 3D…». Sin 3D: la planta sigue, «Siguiente» se desactiva, se explica y se vuelve a Entregar. | navegador 7 |
| La revisión se rotulaba «guardada» sin consultar la persistencia (`load()` clonaba `app.project`). | Al abrir se pide `FloorPlanApp.persistence.requireSaved()`. Hasta que confirma: sin plano, sin órdenes, sin cámara ni 3D. Si no confirma (conflicto, cambios sin confirmar, otra pestaña): aviso con el motivo, «Reintentar» y «Volver a Entregar». La línea superior muestra el número de revisión confirmado («Revisión guardada n.º N»). | navegador 1, 8 · sonda B |
| Reapertura rápida: Entregar no recolocaba foco ni desplazamiento. | `open()` devuelve una promesa que se cumple cuando el diálogo está abierto (también si esperó a que terminase la salida anterior): `launch()` de Entregar la espera y registra su retorno. Además, al reabrir mientras Entregar aún se recoloca, `launch()` tomaba la posición **intermedia** (medido: 2187 → 1641 en escritorio, 3463 → 2370 en móvil); ahora, durante ~2,5 s tras una vuelta, usa el destino de esa vuelta, salvo que la persona haya desplazado la página (rueda, arrastre o teclas de desplazamiento). Afecta a toda ruta de Entregar, solo en ese caso. | navegador 9 (escritorio y móvil) · regresión de Entregar |
| La ficha P11 prometía «Antes y después». | Texto ES/EN unificado con el recorrido: revisión guardada, cuatro escenas, controles siempre disponibles, cámara opcional, qué pasa sin revisión o sin 3D. | navegador 8 · sonda B |
| La aserción de giro exigía acabar a > 0,05 rad del inicio, dependiente de cuánto se compensan los dos giros. | Se valida cada sentido por separado; el giro a la izquierda es más corto, de modo que el **neto** es inequívoco (> 0,3 rad, del lado derecho) y la pose final debe coincidir con la suma de los giros aplicados (`spinAngle`, ±0,03 rad). Un reinicio al encuadre inicial daría ~0 y falla. | navegador 1 |

Además, a partir del prompt de cierre del propietario:
- **Cerrar durante la carga del 3D:** la preparación se abandona y, cuando el visor llega, el editor sigue en 2D (navegador 7).
- **Fallo de cámara durante el giro:** el giro se detiene al instante y la orientación se conserva (navegador 6).
- **Movimiento reducido:** transiciones CSS a 0 s, encuadres sin animación y giro a la mitad de velocidad (navegador 10).
- **Vuelta con el editor en 3D:** misma vista y misma pose del visor (navegador 10).
- **Panel «Controles» en móvil:** antes tapaba la instrucción y los avisos (también en el corte 1); ahora suben por encima del
  panel y la nota de cámara se oculta mientras está abierto. Los avisos que no son confirmaciones se muestran en gris, no en
  verde.

También: el teclado se escucha en el documento mientras la presentación está abierta (si el control pulsado se desactiva, el foco
ya no deja de recibir teclas) y un control con foco que se desactiva cede el foco al otro control del panel. Si la presentación
se abre antes del visor, la suspensión se restaura con la regla de la app (Entregar visible = visor suspendido).

Decisiones de Codex que se mantienen: el ajuste de encuadre en vertical queda dentro del laboratorio y el Asistente queda fuera
de esta pantalla completa.

## 0.1 · Corte 2.1 · revisión G7 de Codex (04/12/2026)

Responde al [«Relevo para Claude Code 2»](https://github.com/Juanmaes83/floorplan-3d/blob/a6cf23127538289175e2ec337a7abe3d1e021fb9/docs/qa/gesture-labs/v2/REVISION-CODEX-CORTE-2.md#relevo-para-claude-code-2) de la revisión de Codex en Windows (`a6cf2312`).
Parte de `6e425b66` (corte 2) y solo cambia `launch()` de Entregar y las pruebas.

| Hallazgo de Codex | Corrección | Prueba |
|---|---|---|
| **Retorno entre áreas.** La vuelta guardada para la reapertura rápida (`lastReturn`) valía 2,5 s para cualquier ruta y área. Presupuestar volvía a 620 px, la altura de Entregar, en lugar de a 0. | La vuelta guarda su contexto: ruta, área, **visita** al área, `app.entryId` y `app.project.id`. `launch()` solo la reutiliza si los cinco coinciden, dentro de 2,5 s y sin que la persona haya desplazado la página. Cambiar de área o salir del espacio de trabajo la invalida (`leaveContext()` en `open()` y `finish()`) y **detiene** la restauración en curso, que antes podía seguir empujando el desplazamiento en la nueva área. Si al cerrar una ficha el contexto ya es otro, vuelve el foco y no se restaura una altura ajena. | navegador 11 · sonda de Codex |
| **Carrera en la prueba de cámara.** `open` desaparece antes de que se ejecute el cierre, y leer la cámara en ese hueco daba `handsClosed` 1 de 2. | La prueba espera al cierre **completo**: sin `open`, con un registro `exit` posterior a la última apertura y la restauración terminada (`closed()`). Conserva las comprobaciones de pistas `ended`, modelo cerrado (`handsClosed` 2, `hands.close()` 2, modelo `none`) y bucle detenido, y añade que no queda flujo retenido. La misma espera se aplica a «salir mientras carga el modelo» y a la prueba de idioma. | navegador 5 |

Se conserva el retorno rápido de P11: la prueba 9 comprueba ahora además que, al reabrir durante la restauración, P11 sigue a
la altura **original** y no a la intermedia.

## 1 · Qué ve el profesional

**Entregar → P11 «Presentación con gestos» → «Preparar la presentación».** Se abre a pantalla completa, siempre sobre el
proyecto y la **revisión guardada activa**. Es la misma revisión en las cuatro escenas, y la línea superior lo dice.

| # | Escena | Qué se ve | Cómo se pasa |
|---|---|---|---|
| 01 | Plano enrollado | el plano real (`planSvg`) enrollado | mano abierta · → · «Siguiente» |
| 02 | Planta desplegada | se despliega con el `.gl-roll` de V1; muestra estancias, muros, huecos y mobiliario, sin capas encima | índice a la derecha · → |
| 03 | Del plano al 3D | fundido de la planta y paso continuo de la vista cenital a la axonometría (ver nota) | índice a la derecha · → |
| 04 | Maqueta | la misma vivienda en 3D; la mano abierta activa el giro | ver los gestos más abajo |

Nota sobre la escena 03: el paso usa los encuadres de RUBIK, `topWhole` → `isoWhole`. Se capturan al preparar con `#vTop` y
`#vIso`, y el paso se hace con la misma interpolación esférica alrededor del centro de la vivienda que `camTween`, mediante
`View3D.presentationRestorePose`. Dura 1,2 s.

**Pantallas estrechas:** RUBIK solo aleja el encuadre en vertical cuando hay plantas apiladas, así que en un móvil vertical la
vivienda quedaba cortada. Aquí la cámara se aleja sobre el mismo eje, con la misma dirección y el mismo centro:
`k = min(3, max(1, 1,3 / aspecto))`.
- En escritorio y en horizontal, k = 1, es decir, el encuadre de RUBIK sin cambios.
- En 390×844, k ≈ 2,8.
- **Para Codex:** valorar si este ajuste debe pasar a `isoWhole` en el producto.

**Focus Experience:**
- El editor queda oculto (`visibility:hidden`) e inerte, porque el diálogo es modal. Solo queda a la vista el lienzo 3D.
- Encima de la vivienda solo hay:
  - arriba a la izquierda, «← Volver a Entregar»;
  - arriba a la derecha, el punto de cámara, su estado y «Activar cámara» / «Apagar cámara»;
  - abajo, cuatro puntos, una instrucción breve y una confirmación temporal («✓ …», 2,2 s);
  - el panel «Controles», solo a demanda.
- El acceso del Asistente, que `assistant-ui.js` añade a todo diálogo modal, se oculta en la presentación y vuelve al salir.
  **Decisión para Codex**: el encargo §2 no lo incluye entre lo que queda a la vista.

**Al volver**, por cualquier salida:
- se restauran la vista del editor (2D o 3D), la pose de la cámara 3D, la suspensión del visor y la entrada activa;
- Entregar recupera el desplazamiento y el foco en «Preparar la presentación», mediante su propio `launch()`;
- «Atrás» del navegador cierra la presentación y deja a la persona en Entregar. La presentación usa una entrada propia en el
  historial, con la misma URL.

## 2 · Gestos y equivalencias

| Gesto | En navegación | En la maqueta (modo giro) | Teclado | Controles |
|---|---|---|---|---|
| Mano abierta | 01: despliega · 04: activa el giro · 02 y 03: no avanza (lo explica) | ya activo | A · Intro | ✋ Mano abierta |
| Puño | **nunca avanza** | detiene, fija la orientación y vuelve a navegación | P · Espacio | ✊ Puño · detener |
| Índice a la derecha | avanza una escena | gira a la derecha | → | Siguiente → / Girar a la derecha ⟳ |
| Índice a la izquierda | retrocede una escena | gira a la izquierda | ← | ← Anterior / ⟲ Girar a la izquierda |

- Las direcciones son las que percibe la persona: la vista de la cámara es un espejo. Valen las dos manos.
- **El índice hacia arriba es la zona neutra:** sirve para rearmar sin dar ninguna orden.
- Esc vuelve a Entregar.

**Giro:**
- `View3D.orbitBy(−dir·ω·dt)` en cada fotograma. El tiempo es real, así que la velocidad no depende de los fps.
- ω = 0,6 rad/s (0,3 con «movimiento reducido»), con arranque y parada suaves (τ = 0,3 s).
- Gira alrededor de `orbit.target`, que es el centro de la vivienda (`wholeFrame`). La distancia y la altura de la cámara no
  cambian, así que la escala es la misma.
- Al detenerse, la orientación se queda donde está y no vuelve al encuadre inicial.
- Si se pierde la mano, el giro se detiene **al instante**.

## 3 · Filtrado (umbrales iniciales, documentados, no declarados óptimos)

Están en `RubikGestureCore.V2.PARAMS` (`gesture-lab/gesture-core.js`).

**Clasificación**
- `extTip 1,08` y `extScale 1,16`: un dedo cuenta como extendido si su punta está más lejos del centro de la palma que su
  articulación, por ese factor, y además a más de 1,16 × (muñeca → nudillo medio).
- Cuatro dedos extendidos = mano abierta. Ninguno = puño. Solo el índice = señalar.

**Dirección del índice**
- Entra en «derecha» o «izquierda» si se aparta ≤ 35° de la horizontal (`pointEnterDeg`).
- Se mantiene hasta ≤ 50° (`pointKeepDeg`). Esa diferencia es la histéresis.
- Por encima de esos ángulos queda la zona neutra.

**Estabilización temporal**
- Una orden exige el mismo gesto durante ≥ 5 fotogramas **y** ≥ 220 ms (`confirmFrames`, `confirmMs`).
- Un gesto sostenido produce **una sola** orden.
- Para repetir hay que pasar por la zona neutra o por otro gesto (rearme).

**Movimiento rápido**
- Si la palma va a más de 1,1 anchos de imagen por segundo (`maxSpeed`), se reinicia el candidato.
- Durante los 180 ms siguientes no se confirma nada (`settleMs`).

**Confianza**
- Con un score del detector < 0,6 (`minScore`), el fotograma no cuenta.

**Pérdida de mano**
- En el primer fotograma sin mano se cancela lo que estaba en curso y se detiene el giro.
- A los 150 ms (`lostMs`) el estado pasa a «Mano perdida».
- **Al volver la mano, el último gesto queda bloqueado:** no se repite la última orden. Otro gesto, o pasar por la zona neutra,
  sí vale.

**Transiciones**
- Durante una transición no se acepta ni se acumula ninguna orden; se registra `transition`.
- El gesto que siguió estable debe rearmarse.

## 4 · Cámara (P0)

- **Nunca se activa sola.** Solo con «Activar cámara».
- **Se apaga con:**
  - Volver;
  - «Apagar cámara»;
  - Escape;
  - «Atrás» del navegador;
  - `pagehide` (abandono de la página);
  - pestaña oculta, también **mientras se pide permiso o se carga el modelo**;
  - error al activarla;
  - **fallo del detector** (`hands.send` rechaza): estado `error` y aviso; el recorrido sigue con teclado y «Controles»;
  - **pista terminada** (cámara desconectada): igual.
- **Una promesa tardía no la reactiva.** Cada activación tiene su testigo (token):
  - el permiso y el modelo de manos que llegan tarde se descartan y se registran como `camera-abort`;
  - los resultados tardíos de `hands.onResults` se ignoran;
  - el fallo tardío del detector de una activación anterior se registra (`detector-error`, `stale: true`) y no apaga la actual.
- **Al apagar se liberan:**
  - las pistas, con `stop()`;
  - `srcObject`, a `null`;
  - el bucle;
  - los callbacks;
  - el modelo, con `hands.close()`.
- Cada activación crea un modelo nuevo, y cada modelo se cierra.
- No se graba, guarda ni transmite imagen.
- El modelo (MediaPipe Hands 0.4.1675469240) solo se descarga del CDN al activar la cámara.

## 5 · Cambios

| Archivo | Cambio |
|---|---|
| Corte 2 · `gesture-lab/gesture-core.js` | `experience.goTo(escena)`: vuelve a una escena sin transición (planta, cuando no hay 3D). |
| Corte 2 · `gesture-lab/gesture-ui.js` | Revisión confirmada con `requireSaved` y aviso de bloqueo; espera y estados del 3D; cámara apagada ante fallo del detector o pista terminada; `open()` como promesa; teclado en el documento; textos nuevos ES/EN. |
| Corte 2 · `gesture-lab/gesture.css` | Aviso de revisión no confirmada; estado `error` de la cámara; controles desactivados. |
| Corte 2 · `js/professional-workspace-ui.js` | Texto ES/EN de la ficha P11 (sin «Antes y después»); `launch()`/`restoreScroll()`: posición de retorno correcta en la reapertura inmediata. |
| Corte 2 · pruebas | Núcleo +1 (`goTo`); navegador +5 (detector y sesión antigua; 3D tardío y sin 3D; revisión no confirmada; reapertura rápida ×2) y la aserción de giro neto. |
| `gesture-lab/gesture-core.js` | Mantiene V1 y añade `V2`: `classify` con espejo y dos manos, `detector`, `experience` (las cuatro escenas y el modo giro), `syntheticHand` (mano sintética descrita como la ve la persona) y `PARAMS`. |
| `gesture-lab/gesture-ui.js` | Reescrito para V2:<br>• Focus Experience y escenas;<br>• encuadres de RUBIK (ajustados en pantallas estrechas) y paso continuo con la interpolación de `camTween`;<br>• giro con `orbitBy`;<br>• cámara P0;<br>• teclado y «Controles»;<br>• restauración del contexto e historial;<br>• espera a que termine la salida si se reabre enseguida;<br>• espera a la preparación 3D antes de restaurar.<br>Se conservan el acceso P1, la ficha de Home y el lanzador. |
| `gesture-lab/gesture.css` | Estilos V2: pantalla completa, controles mínimos, móvil vertical y horizontal, áreas seguras y «movimiento reducido». |
| `tests/gesture-core-v2.test.cjs` | Nuevo: 13 pruebas del núcleo V2. |
| `tests/gesture-lab.browser.test.cjs` | Sustituye la prueba V1: 10 pruebas de navegador. Se conservan, como regresión, las comprobaciones de cámara de V1. |

`index.html` no cambia. En el corte 1 `js/professional-workspace-ui.js` tampoco cambiaba (la ruta P11 ya llamaba a
`RubikGestureLab.open({origin:'P11'})`); en el corte 2 cambian el texto de la ficha P11 y la posición de retorno de `launch()` en la reapertura inmediata.

**Fuera de este corte:**
- El «antes y después» de V1 sale del recorrido; el encargo pide una sola revisión.
- #324 y el resto de módulos no se tocan.

## 6 · Pruebas y evidencias

**Comandos**
- `node --test tests/gesture-core-v2.test.cjs tests/gesture-core.test.cjs`
- `GL_REC=<dir> GL_SHOTS=<dir> node --test --test-concurrency=1 tests/gesture-lab.browser.test.cjs`

**Entorno:** Chromium 153 (Playwright) sin interfaz, SwiftShader, Node 22, en el contenedor, sin cámara física.

**Resultado del corte 1 (`50924f38`):** núcleo 24/24 · navegador 10/10 en el contenedor; en Windows (Codex) 7/10 de navegador.

**Resultado del corte 2 (04/12/2026, contenedor):** 41/41 PASS en una sola ejecución del comando de la batería, grabando
vídeo y capturas (523 s): núcleo 25/25 (14 de V2 y 11 de V1) y navegador 16/16 (§6.1). Todo con gestos **simulados** y un
sustituto local de MediaPipe; nada con cámara ni MediaPipe reales.

**Resultado del corte 2.1 (04/12/2026, contenedor):** 43/43 PASS en una sola ejecución de
`node --test --test-concurrency=1 tests/gesture-core-v2.test.cjs tests/gesture-core.test.cjs tests/gesture-lab.browser.test.cjs`
(464 s, sin grabar): núcleo 25/25 y navegador 18/18 (§6.2). Salida en `sondas-corte-2-1/bateria-corte-2-1.tap.txt`. Los
vídeos y las capturas del corte 2 siguen siendo válidos: el corte 2.1 no cambia la presentación.

**Núcleo**
- Cuatro gestos con las dos manos.
- Espejo.
- Una orden por gesto sostenido; un gesto breve no da orden.
- Rearme; cambio de mano sin duplicar.
- Pérdida de mano y la mano que vuelve sin repetir.
- Un fotograma sin mano cancela.
- Movimiento rápido, histéresis a 45° y baja confianza.
- Máquina de escenas y modo giro; nada se acumula en transición.

**Navegador**

1. Gestos simulados, en 1440×900, 390×844 y 844×390:
   - recorrido Entregar → P11 → 01 → 04 → vuelta;
   - mano derecha e izquierda;
   - mano abierta sostenida 3 s = una orden;
   - la mano abierta en una escena intermedia y un barrido rápido no avanzan;
   - nada se acumula en la transición;
   - encuadre axonométrico de RUBIK con centro en la vivienda (k = 1 en escritorio y en horizontal; k > 2 en vertical);
   - el puño nunca avanza;
   - giro a la derecha y a la izquierda, en sentidos opuestos, con la misma distancia, altura y centro;
   - al perder la mano el giro se detiene al instante, y al volver no se repite;
   - el puño fija la orientación y no la devuelve al inicio;
   - el proyecto no cambia (hash);
   - la vuelta recupera el foco, el desplazamiento, la vista y la suspensión;
   - las pistas quedan `ended`;
   - sin errores de página;
   - sin chino visible.
2. Teclado en escritorio: el recorrido completo, el giro y el regreso a la escena 01; Escape devuelve el foco a P11; no se usa
   la cámara.
3. Toque en 390×844 y 844×390 («Controles»):
   - los botones quedan dentro de la pantalla;
   - las cuatro escenas;
   - girar y detener;
   - Volver.
4. Cámara P0:
   - «Apagar» sin salir;
   - Escape;
   - «Atrás» del navegador;
   - `pagehide`;
   - pestaña oculta durante el permiso;
   - salir durante el permiso;
   - reabrir mientras termina la salida anterior.
5. Modelo de manos (sustituto local):
   - los gestos llegan por el bucle real de la cámara;
   - la mano que vuelve no repite;
   - «Apagar» llama a `hands.close()`;
   - un resultado tardío no da órdenes;
   - reactivar crea un modelo nuevo y salir lo cierra.
6. Salir mientras carga el modelo: el modelo no se instancia. Con permiso denegado, el recorrido sigue sin cámara.
7. Sin texto chino visible en la presentación, en ES y en EN.

### 6.1 · Pruebas añadidas en el corte 2

6. Detector y sesión antigua: fallo de `hands.send` → cámara `error`, pista `ended`, modelo cerrado, bucle parado y un solo
   envío; siguen teclado y «Controles»; activación colgada + reactivación + fallo tardío → la reactivada sigue; pista
   terminada → apagada; fallo durante el giro → giro detenido y orientación conservada.
7. 3D: apertura con el visor retenido (estado `waiting`/`viewer`, «Preparando la vista 3D…», llega a la axonometría sin
   `3d-error` y vuelve); salida mientras el visor carga (el editor sigue en 2D, nada de la sesión cerrada después); equipo sin
   WebGL en 390×844 (`failed`/`webgl`, «Siguiente» desactivado, orden `no-3d`, instrucción visible sobre «Controles», vuelta).
8. Revisión: ficha P11 sin «Antes y después»; `requireSaved` rechaza → aviso con el motivo, sin plano, sin órdenes, sin cámara
   ni 3D; «Reintentar» con la autoridad real → empieza; «Volver a Entregar» desde el aviso.
9. Reapertura rápida en 1280×800 y 390×844: se reabre durante la restauración (`open-deferred`), la salida anterior no cierra
   la nueva y la vuelta recupera foco y desplazamiento.
10. Movimiento reducido y vuelta con el editor en 3D (vista y pose).

Cambios en pruebas existentes: la revisión confirmada (llamada a `requireSaved` y «Revisión guardada n.º N») se comprueba en
cada apertura desde P11; el giro espera por ángulo aplicado y no por tiempo; neto inequívoco tras el puño; la instrucción no
queda tapada por «Controles» en las pruebas de toque.

**Regresión fuera del laboratorio** (Chromium 153, `CHROME=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`):
`tests/professional-workspace.browser.test.cjs` 17/17 · `tests/no-chinese-display.browser.test.cjs` 7/7 ·
`tests/bpdp-routes.browser.test.cjs` 2/2 (con `python3 -m http.server 43987`, como su workflow).

**Sondas:** `sondas-corte-2/` (A: cámara con el detector fallando; B: conflicto de guardado), con sus salidas.

**Evidencias** (en esta carpeta):
- `video/gl2-recorrido-gestos-escritorio.mp4` (61 s, regrabado en el corte 2): recorrido continuo desde P11 hasta la vuelta a Entregar, en 1440×900, con
  gestos simulados.
- `video/gl2-recorrido-gestos-movil.mp4` (42 s, regrabado en el corte 2): el mismo recorrido en 390×844.
- Corte 2: `evidencia/gl2-revision-no-confirmada.png`, `gl2-3d-preparando.png`, `gl2-sin-3d-planta-390.png`,
  `gl2-camara-detector-error.png`; los vídeos y las demás capturas se regeneran sobre el código del corte 2.
- `evidencia/gl2-*.png`: capturas de cada escena en las tres dimensiones de pantalla y del regreso a Entregar. Están revisadas
  sin chino visible.

### 6.2 · Pruebas del corte 2.1

11. Entregar → Presupuestar, en 1440×900 y 390×844, con los tiempos medidos dentro de la página (no dependen de la máquina):
    - Entregar «Ver ficha» a 620 px; al cerrar vuelve a 620 px con el foco en la ruta;
    - antes de 2,3 s, Presupuestar «Consultar superficies del proyecto» desde 0 px: vuelve a **0 px** con el foco en esa ruta;
    - vuelta rápida a Entregar y la misma ficha abierta desde arriba: vuelve a 0 px, sin heredar la visita anterior;
    - en la misma visita, reabrir la misma ficha durante la restauración conserva su posición.
    Con el `launch()` de `6e425b66`, falla en las dos dimensiones de pantalla.

Cambios en pruebas existentes:
- **5 · Modelo de manos:** espera al cierre completo (`closed()`) y comprueba pistas, modelo y bucle.
- **6 · Salir mientras carga el modelo:** espera también al cierre completo.
- **7 · Idioma:** espera también al cierre completo.
- **9 · Reapertura rápida:** comprueba la altura **original** de P11 al reabrir.
- **1 · Gestos:** la orden durante la transición se envía en una sola tarea, sin ceder el hilo. Antes dependía de los fps: en
  una ejecución del contenedor, con SwiftShader cargado, la transición (≈2 s de reloj real) terminó antes del gesto contrario,
  y la prueba de escritorio falló («transition» esperado, orden aceptada). Ahora exige derecha aceptada e izquierda
  rechazada por `transition`.

**Regresión fuera del laboratorio, corte 2.1** (con el mismo entorno que en el corte 2):
- `tests/professional-workspace.browser.test.cjs`: 17/17;
- `tests/no-chinese-display.browser.test.cjs`: 7/7;
- `tests/bpdp-routes.browser.test.cjs`: 2/2.

**Sonda de Codex** `retorno-entre-areas.cjs` (`a6cf2312`), en `sondas-corte-2-1/`: con `6e425b66`, Presupuestar 0 → 620;
con el corte 2.1, 0 → 0.

## 7 · Límites

- **NOT_RUN aquí:**
  - la cámara física, porque no hay webcam en el contenedor;
  - MediaPipe Hands real (en las pruebas se sustituye localmente);
  - iluminación, distancia y fondos reales;
  - dispositivos físicos.
- Los gestos son **sintéticos**, con un reloj virtual de 33 ms: validan la lógica, no la clasificación con manos reales.
- Los umbrales son iniciales; habrá que ajustarlos con la revisión física.
- Los textos heredados de la presentación están en español (como en V1); los nuevos del corte 2 (revisión, 3D, fallo de
  cámara) y la ficha P11 están en ES/EN. En EN no aparece chino, pero la presentación no está traducida del todo.
- **Fallo del detector:** la cámara se apaga al **primer** rechazo de `hands.send` (criterio conservador de privacidad). Si
  en la revisión física aparecen fallos transitorios del modelo real, Codex puede decidir tolerar N fallos seguidos.
- **Revisión fuera del origen de prueba:** fuera de `f0-2b.localhost` la autoridad de guardado de RUBIK responde «guardado» sin
  número de revisión (modo heredado); la línea superior dice «Revisión guardada» sin número. La confirmación es la que da
  `requireSaved`; la presentación no inventa otra.
- **Reapertura rápida:** la apertura espera a que termine la salida anterior (hasta ~2 s); ahora Entregar sí recupera foco y
  desplazamiento (acreditado en escritorio y móvil vertical). Desde el corte 2.1, la posición recuperada solo vale para la misma
  ruta, la misma visita al área y el mismo proyecto. Si la persona desplaza la página con la barra de desplazamiento (sin rueda,
  arrastre ni teclas) y reabre en menos de 2,5 s, vuelve a la posición anterior; el caso queda para la revisión física.
- La base va por detrás de `master`; la integración (conflictos en `index.html`, `js/professional-workspace-ui.js`,
  `js/perla-entregar-ui.js` y `css/perla-entregar.css`, y la entrada de CI de `gesture-lab.browser.test.cjs`) es de Codex.

## 8 · Revisión física · pasos para Juanma y Codex

**Preparación**
- Abre la rama servida por HTTPS (la cámara lo exige) con `?gesture-lab=1`.
- Usa el proyecto de ejemplo, buena luz y la mano a 40–80 cm de la cámara.
- Escritorio con webcam, y móvil (cámara frontal) en vertical y en horizontal.

**Pasos**
0. **Ficha P11:** el texto habla de una revisión guardada, de las cuatro escenas y de controles siempre disponibles; **no**
   menciona «Antes y después» (también al desplegar su detalle, en ES y en EN).
1. **Entregar → P11 → «Preparar la presentación».** Anota la tarjeta P11 y su altura en pantalla.
   - La línea superior dice «Revisión guardada» (con «n.º N» en el origen de prueba) y la fecha.
   - Comprueba que la cámara **no** se enciende: no hay indicador del navegador.
   - Comprueba que solo se ven la vivienda y lo mínimo encima.
2. Pulsa «Activar cámara» y concede el permiso. El punto se pone verde.
3. **Mano abierta** sostenida 3 s: el plano se despliega **una vez** y no salta escenas. Repite con la otra mano.
4. En la planta:
   - **mano abierta**: no avanza y aparece el aviso;
   - **puño**: no avanza.
5. **Índice a la derecha**, desde tu punto de vista: la vista pasa de la planta al 3D de forma continua, sin saltos ni cortes.
   - Mientras se mueve, señala a la izquierda: no debe hacer nada después.
6. Índice arriba (neutro) y luego **índice a la derecha**: maqueta.
7. **Mano abierta**: modo giro.
   - **Índice a la derecha**: la maqueta gira hacia tu derecha, suave y sin cambiar de tamaño, alrededor de la vivienda.
   - **Índice a la izquierda**: gira al otro lado.
8. Durante el giro:
   - **saca la mano del encuadre**: se detiene al instante;
   - **vuelve señalando lo mismo**: **no** reanuda;
   - pasa por neutro y señala: sí gira.
9. **Puño**: se detiene y la maqueta se queda en esa orientación. No vuelve al inicio.
10. Navega con el índice a la izquierda hasta el plano enrollado. Comprueba que un movimiento rápido con la mano no da órdenes.
11. Cada una de estas salidas, en una pasada distinta, debe apagar la cámara: el indicador del navegador se apaga.
    - «← Volver a Entregar»;
    - «Apagar cámara»;
    - Escape;
    - el gesto o botón «Atrás».
    - Al volver, comprueba que estás en Entregar, a la misma altura, con el foco en «Preparar la presentación», y que la vista
      del editor es la de antes.
12. **Pestaña oculta:**
    - con la cámara activa, cambia de pestaña o bloquea el móvil: el indicador se apaga;
    - repite justo después de pulsar «Activar cámara», con el permiso aún pendiente.
13. Sin cámara, haz el recorrido con «Controles» (toque) y con el teclado (→ ← A P Esc).
    - Con «Controles», pulsa «Siguiente» hasta la maqueta: al desactivarse, el teclado sigue funcionando.
14. **Corte 2 · casos nuevos** (todos PENDIENTES de revisión física):
    - **Cámara desconectada:** con la cámara activa, desconecta la webcam USB (o revoca el permiso desde el candado del
      navegador). Esperado: «La cámara se ha desconectado», el indicador del navegador se apaga y siguen «Controles» y teclado.
      Vuelve a activar la cámara: funciona.
    - **Fallo del detector:** no se puede forzar con la cámara real; queda acreditado con el sustituto y la sonda A. Si durante
      la revisión el modelo real falla, anota el mensaje: debe ser «El reconocimiento de manos ha fallado · cámara apagada».
    - **Revisión en conflicto:** abre RUBIK en dos pestañas del origen de prueba, cambia y guarda en la segunda; en la primera,
      Entregar → P11. Esperado: «No se puede presentar todavía» con el motivo, sin plano ni cámara; «Volver a Entregar»
      devuelve a la ficha. Recarga y «Reintentar»: empieza el recorrido.
    - **3D que carga tarde:** en DevTools, red «Slow 4G» y caché desactivada; recarga y abre P11 **enseguida**. Despliega el plano
      y pulsa →: «Preparando la vista 3D…» y, al cargar, el paso continuo a la axonometría. Ningún aviso de error.
    - **Equipo sin 3D** (opcional, escritorio): Chrome con `--disable-webgl`. Esperado: en la planta, «La vista 3D no está
      disponible en este equipo», «Siguiente» desactivado, ← enrolla y «Volver» regresa a Entregar con el editor en 2D.
    - **Reapertura rápida:** «← Volver a Entregar» e, inmediatamente, «Preparar la presentación». Esperado: se abre tras un
      momento y sigue abierta; al volver, misma altura y foco en «Preparar la presentación».
    - **Corte 2.1 · cambio rápido de área:** en Entregar, baja hasta «Ver ficha», ábrela y ciérrala. Pasa enseguida a
      Presupuestar (en menos de 2 s), abre «Consultar superficies del proyecto» desde arriba y ciérrala. Esperado:
      Presupuestar sigue arriba, no a la altura de Entregar, y el foco está en «Consultar superficies del proyecto». Vuelve a
      Entregar: empieza arriba, como cualquier entrada al área.
15. **Anota por caso:**
    - dispositivo, navegador y versión, orientación, luz y mano;
    - aciertos y fallos (disparos involuntarios u órdenes perdidas);
    - si el giro se siente suave;
    - una captura o un vídeo de cualquier fallo, revisado sin chino visible.

**Criterio:** el GO/NO-GO es del propietario y de Codex. Este laboratorio no se activa en producción.
