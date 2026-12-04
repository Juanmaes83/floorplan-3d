# Gesture Labs V2 · Presentación con gestos desde Entregar → P11 · HANDOFF

> **Estado:** candidata de laboratorio para la revisión física de Juanma y Codex. **No es una función publicada.** Solo se carga
> con `?gesture-lab=1`; sin ese parámetro RUBIK no cambia. No autoriza PR productiva, merge, activación ni despliegue.

- **Encargo:** [ENCARGO-GESTURE-LABS-V2.md @ claude/gesture-labs@6a5190d9](https://github.com/Juanmaes83/floorplan-3d/blob/6a5190d96b144562ff0bb0668fbf08315e093b83/docs/qa/gesture-labs/v2/ENCARGO-GESTURE-LABS-V2.md), en especial «Contrato resumido» e «Inventario de reutilización».
- **Rama:** `claude/gesture-labs-v2`.
- **Base:** la candidata del laboratorio en la que Juanma probó la cámara: `claude/gesture-labs` @ `92ffb5f130035228d38f5de9ace57b0c699e93f6`.
  - `6a5190d9` solo añade el documento del encargo sobre ella; el código del producto es idéntico.
  - Ninguna otra rama contiene `gesture-lab/`.
  - La base va 233 commits por detrás de `master` (`8203d09b`). No se ha fusionado: la integración es de Codex.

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
  - error.
- **Una promesa tardía no la reactiva.** Cada activación tiene su testigo (token):
  - el permiso y el modelo de manos que llegan tarde se descartan y se registran como `camera-abort`;
  - los resultados tardíos de `hands.onResults` se ignoran.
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
| `gesture-lab/gesture-core.js` | Mantiene V1 y añade `V2`: `classify` con espejo y dos manos, `detector`, `experience` (las cuatro escenas y el modo giro), `syntheticHand` (mano sintética descrita como la ve la persona) y `PARAMS`. |
| `gesture-lab/gesture-ui.js` | Reescrito para V2:<br>• Focus Experience y escenas;<br>• encuadres de RUBIK (ajustados en pantallas estrechas) y paso continuo con la interpolación de `camTween`;<br>• giro con `orbitBy`;<br>• cámara P0;<br>• teclado y «Controles»;<br>• restauración del contexto e historial;<br>• espera a que termine la salida si se reabre enseguida;<br>• espera a la preparación 3D antes de restaurar.<br>Se conservan el acceso P1, la ficha de Home y el lanzador. |
| `gesture-lab/gesture.css` | Estilos V2: pantalla completa, controles mínimos, móvil vertical y horizontal, áreas seguras y «movimiento reducido». |
| `tests/gesture-core-v2.test.cjs` | Nuevo: 13 pruebas del núcleo V2. |
| `tests/gesture-lab.browser.test.cjs` | Sustituye la prueba V1: 10 pruebas de navegador. Se conservan, como regresión, las comprobaciones de cámara de V1. |

`index.html` y `js/professional-workspace-ui.js` no cambian: la ruta P11 existente ya llama a
`RubikGestureLab.open({origin:'P11'})`.

**Fuera de este corte:**
- El «antes y después» de V1 sale del recorrido; el encargo pide una sola revisión.
- #324 y el resto de módulos no se tocan.

## 6 · Pruebas y evidencias

**Comandos**
- `node --test tests/gesture-core-v2.test.cjs tests/gesture-core.test.cjs`
- `GL_REC=<dir> GL_SHOTS=<dir> node --test --test-concurrency=1 tests/gesture-lab.browser.test.cjs`

**Entorno:** Chromium 153 (Playwright) sin interfaz, SwiftShader, Node 22, en el contenedor, sin cámara física.

**Resultado (04/12/2026):** núcleo 24/24 PASS (13 de V2 y 11 de V1) · navegador 10/10 PASS (345 s, grabando vídeo y capturas).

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

**Evidencias** (en esta carpeta):
- `video/gl2-recorrido-gestos-escritorio.mp4`: recorrido continuo desde P11 hasta la vuelta a Entregar, en 1440×900, con
  gestos simulados.
- `video/gl2-recorrido-gestos-movil.mp4`: el mismo recorrido en 390×844.
- `evidencia/gl2-*.png`: capturas de cada escena en las tres dimensiones de pantalla y del regreso a Entregar. Están revisadas
  sin chino visible.

## 7 · Límites

- **NOT_RUN aquí:**
  - la cámara física, porque no hay webcam en el contenedor;
  - MediaPipe Hands real (en las pruebas se sustituye localmente);
  - iluminación, distancia y fondos reales;
  - dispositivos físicos.
- Los gestos son **sintéticos**, con un reloj virtual de 33 ms: validan la lógica, no la clasificación con manos reales.
- Los umbrales son iniciales; habrá que ajustarlos con la revisión física.
- Los textos de la presentación están en español (como en V1). En EN no aparece chino, pero el texto no está traducido.
- Si se reabre la presentación mientras termina la salida anterior (menos de unos 2 s), la apertura espera. En ese caso
  concreto, Entregar no recibe su aviso de cierre para recolocar el foco.
- La base va por detrás de `master`.

## 8 · Revisión física · pasos para Juanma y Codex

**Preparación**
- Abre la rama servida por HTTPS (la cámara lo exige) con `?gesture-lab=1`.
- Usa el proyecto de ejemplo, buena luz y la mano a 40–80 cm de la cámara.
- Escritorio con webcam, y móvil (cámara frontal) en vertical y en horizontal.

**Pasos**
1. **Entregar → P11 → «Preparar la presentación».** Anota la tarjeta P11 y su altura en pantalla.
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
14. **Anota por caso:**
    - dispositivo, navegador y versión, orientación, luz y mano;
    - aciertos y fallos (disparos involuntarios u órdenes perdidas);
    - si el giro se siente suave;
    - una captura o un vídeo de cualquier fallo, revisado sin chino visible.

**Criterio:** el GO/NO-GO es del propietario y de Codex. Este laboratorio no se activa en producción.
