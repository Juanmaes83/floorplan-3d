# Sondas del corte 2 · contraste con la sonda de Codex

La [sonda de Codex](https://github.com/Juanmaes83/floorplan-3d/blob/aacb15e31a9be816e1b34293def1bbc6caf07618/docs/qa/gesture-labs/v2/sonda-camera-error.cjs)
combinaba dos casos: el conflicto de guardado y el fallo del detector. Con la corrección, una revisión no confirmada impide
activar la cámara, así que la sonda original ya no llega a la parte de la cámara. Se separa en dos, sin cambiar lo que mide:

- `sonda-A-camara.cjs`: guardado real (contando las llamadas a `requireSaved`) y detector que rechaza cada envío. Espera
  **un** rechazo (antes esperaba tres: la cámara ahora se apaga al primero).
- `sonda-B-conflicto.cjs`: `requireSaved` rechaza con un conflicto; comprueba el rótulo, el aviso y la cámara desactivada.

Uso, con la raíz absoluta del checkout: `node sonda-A-camara.cjs <raíz>` y `node sonda-B-conflicto.cjs <raíz>`.
Las salidas de la candidata están en `sonda-A.out.json` y `sonda-B.out.json`.
