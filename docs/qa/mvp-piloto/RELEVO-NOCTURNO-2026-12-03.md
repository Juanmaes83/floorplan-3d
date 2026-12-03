# Relevo nocturno · jueves 3 a viernes 4 de diciembre de 2026

**Objetivo del viernes.** Tener lista para aceptación una sola candidata del piloto profesional con las prestaciones comprobadas. La [cola del Documento Maestro](../../ESTADO-MAESTRO-RUBIK-SOTA.md#orden-de-integraci%C3%B3n-y-cierre-del-mvp) sigue siendo la referencia de alcance.

## Claude Code 2 · Render y preparación del piloto

1. Cierra el relevo de [#342](https://github.com/Juanmaes83/floorplan-3d/pull/342) sobre `7c92b5d161627979c3d33200e5c83676c4ad9c6b`. Codex verificó la composición y C2‑A/C2‑G en Windows con Chromium 1234, 2/2. Mientras corre CI, confirma qué ruta y dispositivo usar en la prueba física de encuadre, descarga y retorno al capítulo. Si hay un rojo real de Render, corrígelo en tu rama, ejecuta la prueba dirigida y comunica el nuevo SHA con su evidencia.
2. Durante las esperas, prepara en una rama propia el examen de cinco proyectos del §10. Reúne casos reutilizables para planta regular, irregular, reforma parcial, varias plantas y datos incompletos. Para cada uno deja entrada, recorrido, entregables esperados, criterio de aceptación y evidencia reproducible. Ejecuta el ensayo que permita `master` y registra el SHA y los límites.
3. Si terminas lo anterior, revisa el expediente A‑05 de Blueprint/Despiece y deja lista la matriz de pruebas de móvil, paneles, retorno, PNG, MP4 y A3. Ejecuta primero lo reproducible. Cualquier defecto se registra con pasos, entorno y resultado. Mantén Render y la preparación del piloto en ramas separadas.

## Claude Code 3 · Rodaje y efectos

1. Cierra «Pieza a pieza» desde el código [`e154bcee`](https://github.com/Juanmaes83/floorplan-3d/commit/e154bceec49b9424a36898b681aef6d8faf4ab57). Exporta un ZIP nuevo, verifica manifiesto y revisión, y publica la muestra de 9 s con informe y fotogramas críticos. Para cada grupo demuestra el orden de último encaje, retirada de la guía y confirmación. Aporta los resultados POSIX y acredita el lanzador Windows. Si careces de Windows, entrega a Codex el ZIP exacto, su huella, el comando y los resultados esperados para montarlo allí.
2. Al publicar la muestra, pasa a comprobaciones cortas de la cámara de Maqueta abierta y de la continuidad terreno–camino–puerta de Desde el paisaje. Usa los ZIP y contratos de A‑06, un render cada vez y un informe breve por efecto. Los renders finales de más de 20 s siguen a la aceptación de las muestras.
3. Conserva el delta del kit aislado. Codex coordina la composición en Entregar con Render.

## Cómo seguir sin esperar

Tras cada corte, publica commit y evidencia en tu rama, registra SHA, prueba, resultado y siguiente acción. Si una tarea depende de CI, dispositivo o aceptación, pasa a la siguiente tarea independiente de tu lista. Si descubres un fallo de integridad, privacidad o gasto, deja el corte en HOLD con reproducción y evidencia. Termina al agotar la cola o los recursos, con un relevo que permita continuar. Usa datos sintéticos y proveedor de IA simulado.

**Codex** revisa y verifica los SHA de integración. **Juanma** conserva las decisiones de fusión, Production, activaciones, migraciones y gasto.
