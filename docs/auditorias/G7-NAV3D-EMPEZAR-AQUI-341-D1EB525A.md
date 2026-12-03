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
