# G7 de NAV‑3D · Empezar aquí · #341

**Candidata revisada:** `d1eb525a8dce5cd008f5e409cbade574c69fab4c`, árbol `047c3a2200a7a4faba5e5d8d49a548c5e62924ac`. **Base:** `d4228d9823db6d5d3bd2665d9ac9d57a21caccf7`. El último commit añade solo la evidencia a `797c1fac`. [PR #341](https://github.com/Juanmaes83/floorplan-3d/pull/341) · [Expediente de Claude Code 3](https://github.com/Juanmaes83/floorplan-3d/tree/d1eb525a8dce5cd008f5e409cbade574c69fab4c/docs/qa/nav3d-empezar-aqui)

**Dictamen:** HOLD por selección involuntaria en escritorio. La suite del nuevo corte pasó 4/4 en la CI de este SHA y no contiene los dos gestos del hallazgo. [Job de la suite dirigida](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47116175930/job/144287937222)

## Reproducción independiente

Windows, Node 24.14.1, Playwright 1.62.1 y Chromium 1234. Desde Entregar → Revisar como cliente → Explorar la vivienda → Empezar → Escape → Vista aérea → Empezar aquí, elige una coordenada de suelo válido del Salón. Emula el siguiente gesto sobre el lienzo y observa el estado de selección y el marcador.

| Gesto | Esperado | Observado |
|---|---|---|
| Clic derecho sobre suelo válido | Elegir punto sigue activo, sin marcador | Pasa a `candidate` |
| Botón principal pulsado, desplazar 55 px, volver al origen y soltar en menos de 700 ms | Solo actúa la órbita | Pasa a `candidate` |

El [manejador actual](https://github.com/Juanmaes83/floorplan-3d/blob/d1eb525a8dce5cd008f5e409cbade574c69fab4c/index.html#L3211) usa `isPrimary`, que identifica el puntero primario, y mide el desplazamiento solo al soltar. En ratón se necesita el botón principal y una marca de arrastre que permanezca activa si en algún momento se supera el umbral. Una prueba temporal con ambas comprobaciones dio `picking` para los dos gestos. Esta prueba de concepto se hizo en una copia local.

## Repetición móvil en Windows

Con Chromium 1243, escritorio, vertical y dos plantas del editor pasaron. En horizontal, tras arrastrar y pellizcar, el toque de la prueba seleccionó un punto que la validación del visor rechazó por `furniture`. Falta comprobar si la sonda de puntos se lanzó antes de que terminara el movimiento, o si hay otra causa de la diferencia entre el punto clasificado y el toque. El ensayo conserva la obligación de distinguir el suelo del mueble y de confirmar que el toque real entra donde anuncia. [Caso móvil](https://github.com/Juanmaes83/floorplan-3d/blob/d1eb525a8dce5cd008f5e409cbade574c69fab4c/tests/nav3d-empezar-aqui.browser.test.cjs#L121)

## Siguiente corte

Claude Code 3 corrige el gesto de selección y añade los dos controles a la suite dirigida. Contrasta el toque horizontal en Windows y Linux antes de clasificarlo. Codex repite G7 sobre el nuevo SHA. Git compone el SHA actual sin conflictos con Muros `b294b314` y Home `9e38d016` por separado. La composición funcional se vuelve a comprobar sobre la base de integración efectiva.

La visita del cliente cubre una planta. El caso multiplanta corresponde al visor compartido del editor. La [Preview de este SHA](https://floorplan-3d-et8qixkbw-juanma-espinosas-projects.vercel.app) respondió 200 con autenticación y redirige sin ella. La revisión de aceptación en móvil físico se hará sobre la candidata corregida.

## Segundo G7 · `ac54912d` · 03/12/2026

**HOLD.** La sonda independiente de clic derecho y arrastre que vuelve al origen pasa en Windows. La suite publicada aún falla al comprobar el clic principal de escritorio. Los dos tamaños de móvil emulado y la prueba de dos plantas del editor pasan en la misma tanda. La aceptación en móvil físico sigue pendiente. [PR #341](https://github.com/Juanmaes83/floorplan-3d/pull/341) · [Candidata](https://github.com/Juanmaes83/floorplan-3d/commit/ac54912de82346ddce45330c2f6dbafdd306263c)

- Candidata `ac54912de82346ddce45330c2f6dbafdd306263c`, árbol `a169dae405524812e37be400fb605b811a6ac6a3`, sobre `d4228d9823db6d5d3bd2665d9ac9d57a21caccf7`.
- El resultado publicado en escritorio es `invalid` cuando se esperaba `candidate`. Se repitió tres veces con Windows, Node 24.14.1, Playwright 1.62.1, Chromium 1234 y `RENDER_TIME_SCALE=3`. En las tres trazas, la coordenada (780, 616) se obtiene antes de los gestos que giran la cámara. Al pulsar después, el primer impacto es un mueble tanto al bajar como al levantar el puntero. El visor rechaza correctamente ese punto con `furniture`. [Prueba de escritorio](https://github.com/Juanmaes83/floorplan-3d/blob/ac54912de82346ddce45330c2f6dbafdd306263c/tests/nav3d-empezar-aqui.browser.test.cjs#L87-L97)
- La corrección ensayada recalcula un punto de suelo del Salón con la vista actual inmediatamente antes del clic principal. El caso de escritorio completo pasa 3/3 con Chromium 1234 y la misma configuración. Permanecen las comprobaciones del botón, el arrastre, el impacto al pulsar y la tolerancia de 1 mm. Con el ajuste, la suite dirigida completa pasa 4/4 y C‑05 pasa 10/10 en la misma tanda. El cambio está ensayado en una copia local.

### Delta para la prueba

En el bloque de escritorio, después de comprobar el arrastre que vuelve al origen, sustituir el clic principal que reutiliza `Lc` por el siguiente. Conservar las aserciones posteriores sobre el impacto y la pose.

```js
const floorNow = (await grid(pop))['ok:rom_living'];
assert.ok(floorNow?.length, 'el Salón tiene suelo seleccionable tras el giro');
const currentPoint = floorNow[Math.floor(floorNow.length / 2)];
s = await pickAt(pop, currentPoint, false);
assert.equal(s.state, 'candidate');
up = await lastUp(pop);
assert.equal(up.decision, 'pick');
```

Claude Code 3 incorpora el ajuste en la rama de #341 y publica la evidencia del SHA que se vaya a integrar. Codex vuelve a acreditar la prueba dirigida en Windows y consulta la CI y la base efectiva. La aceptación física cubre toque sobre suelo, arrastre de ida y vuelta, pellizco, giro, Atrás y joystick. [Contract](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47123416159/job/144313189915) · [Suite dirigida](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47123416159/job/144313499972)

## Candidata corregida por Codex · `9af961ee` · 03/12/2026

**G7 técnico en Windows completado.** Candidata `9af961ee91fea9e2d0ec5e19610d9f73eeaaa3da`, árbol `d718c1a2fa647ef159645100dc8d849eae300d73`, base efectiva comprobada `d4228d9823db6d5d3bd2665d9ac9d57a21caccf7`. La composición con esa base devuelve el mismo árbol. Queda por comprobar la CI de la candidata antes de fusionar. [PR #341](https://github.com/Juanmaes83/floorplan-3d/pull/341) · [CI de la candidata](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47127565052)

1. `c0a52e60` recalcula el punto de escritorio justo antes del clic. La batería de Windows pasa **42/42**, con la sonda independiente de clic derecho y arrastre que vuelve al origen.
2. El artefacto de CI de `ac54912d` dio **2/4** en Linux. Ambos casos móviles recibieron `long` en la aserción del toque breve. El test esperaba la respuesta de `touchStart` para empezar a contar 150 ms, de modo que el tiempo de respuesta podía alargar el gesto. Con una demora artificial de 850 ms aplicada solo a la devolución de CDP para el último `touchStart` del pellizco (ID 3), los dos tamaños reproducen `long` con el test anterior. [Suite de CI con el fallo](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47123416159/job/144313499972)
3. `9af961ee` programa la liberación 150 ms después de enviar el toque y espera ambas respuestas. Ante la misma demora artificial, **2/2** casos móviles pasan. La prueba del criterio de selección y el umbral del visor se mantienen. Sobre el archivo exacto publicado, la suite dirigida completa y la sonda independiente dan **5/5** en Windows, Chromium 1234, Playwright 1.62.1, Node 24.14.1 y `RENDER_TIME_SCALE=3`. [Diff desde la candidata de móvil](https://github.com/Juanmaes83/floorplan-3d/compare/c0a52e6083b8be5edf9539db5e95bd144f49358b...9af961ee91fea9e2d0ec5e19610d9f73eeaaa3da)

Juanma aprobó en el teléfono la Preview de `c0a52e60`. El único archivo que cambió desde esa Preview es `tests/nav3d-empezar-aqui.browser.test.cjs`. La aceptación aplica al mismo código de la visita. La configuración de Vercel comprobada ignora los builds de Production y de `master`. El depósito de esta evidencia va en la rama documental.

### Fusión verificada

GitHub cerró la CI de `9af961ee91fea9e2d0ec5e19610d9f73eeaaa3da` con **103 éxitos, 1 omitida y 0 fallos**. `contract` dio **73/73 unitarias y 266/266 de navegador**. La suite «Empezar aquí» dio **4/4** en Linux. El laboratorio R03 pasó en el segundo intento sobre el mismo SHA tras el primer fallo en la comparación de píxeles. [Contract](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47127565052/job/144328235183) · [Suite dirigida](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47127565052/job/144328493241) · [R03](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47127564077/attempts/2)

Con la autorización condicional y la aprobación en móvil, se fusionó #341. El `master` publicado es `f994a1f72d5f7891404faa7d68d2732bb84f9a5a`, árbol `d718c1a2fa647ef159645100dc8d849eae300d73`, idéntico al validado. Production conserva `dacb5d395abf32449102d73ffd03200e6c09c019` y la pausa de sus builds. [Fusión](https://github.com/Juanmaes83/floorplan-3d/commit/f994a1f72d5f7891404faa7d68d2732bb84f9a5a)
