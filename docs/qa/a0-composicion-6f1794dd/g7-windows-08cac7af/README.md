# G7 de A0 · candidata 08cac7af · WebKit Windows

- PR [#335](https://github.com/Juanmaes83/floorplan-3d/pull/335), en borrador.
- Candidata `08cac7af4605ea711f8642142f37e5ed774fe275`, árbol `4f9d945975d97fac1bcf98e4fff7da714ee55717`.
- Base `935189ce39be063b3108b9433678b83bd735c3d5`. El árbol de la composición coincide con el de la candidata.
- **Dictamen de integración HOLD.** La CI está en verde y P13 está corregido. El G7 independiente falla su condición de cero avisos de ResizeObserver en escritorio WebKit Windows.

## GitHub y contraste Linux

- [Checks de #335](https://github.com/Juanmaes83/floorplan-3d/pull/335/checks) · 108 correctos y 1 omitido (full-regression). [Contract](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46937841230/job/143664040787) · 73/73 puras y 264/264 de navegador.
- [Presentación](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46937841502/job/143664044961) · 60/60. [Histórica de Presentación](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46937841230/job/143664772251) · PASS. El escenario 3D avisa tras ajustar el lienzo y la proyección, en el fotograma diferido. Presentación reencuadra al recibir el tamaño efectivo, con control del último movimiento. La reproducción independiente en Linux pasó **2/2**, incluida la ida y vuelta 360 × 800 → 844 × 390 → 360 × 800 con descarga PNG y retorno sin modificar el proyecto.
- [UX-08](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46937840533/job/143664038430) · PASS. La prueba principal espera el movimiento y conserva el mínimo de tres lecturas distintas y la igualdad con el núcleo. El contraste Linux pasó las tres variantes de esa prueba y las siete puras. **Coexistencia táctil a 390 × 844** falló en el conjunto local y dio 1/2 en dos repeticiones dirigidas de la candidata frente a 2/2 de la base. El fallo es en el primer paso sin cotas. El recorrido conserva una espera fija de 60 ms desde el envío de CDP. Ese posible origen necesita traza propia. Queda registrado aparte del bloqueo WebKit.

El contraste Linux usó la imagen `rubik-surfaces-qa:node22-pw162` con dos CPU y 1 GiB de memoria compartida, Node 22.13.0, Playwright 1.62.1 y Chromium 1234. P13 usó `RENDER_TIME_SCALE=3`. [TAP de P13 y UX-08](p13-ux08-linux.tap).

## Verificación independiente en WebKit 26.6 Windows

Node 24.14.1, Playwright 1.63.0, perfil persistente temporal por contexto, consulta de vídeo nativa. Se reutilizó el adaptador de limpieza diferida del G7 anterior. Los checkouts de producto y sus pruebas se mantuvieron intactos.

| Comprobación | Resultado |
|---|---|
| Escritorio 1440 × 900, batería natural | **16/18**. El aviso llegó en dos casos F0.2b. Uno protege la escritura de imágenes y la recogida tras un cambio de época. El otro protege confirmación tras el lock, espejo y conflictos. Las aserciones de escritura pasaron antes de fallar las de consola, en las líneas 148 y 183. R1-T05 pasó en ambos orígenes. [TAP](desktop.tap) |
| Móvil emulado 390 × 844 | **18/18**. [TAP](mobile.tap) |
| Residuales con ruta corta y tamaños propios de cada prueba | **18/19**. R1-T04 F0.2b de escritorio volvió a emitir el mismo aviso. [TAP](perfil-corto-r.tap) |
| Arranque bloqueado ES y EN, control de 6 s | **2/2**, 299 y 308 fotogramas, 0 violaciones visibles, revisión e identidad conservadas y reapertura normal después del desbloqueo. [TAP](idioma-6s-timestamp-unico.tap) · [Sonda](six-second-probe.cjs) |
| Repeticiones dirigidas con perfil corto | Los dos casos de escritorio y R1-T05 F0.2b pasaron 3/3 por tanda en cuatro tandas, dos naturales y dos con traza. R1-T04 pasó 3/3 individualmente con traza. Las trazas válidas no capturaron el aviso. La atribución del origen sigue abierta. |

Las rutas largas de perfiles dieron tiempos de espera al arrancar el editor en pruebas secundarias. La repetición de residuales con ruta corta permitió completar los recorridos y confirmó el aviso de R1-T04. El primer control ampliado de seis segundos también agotó la espera en ES. La sonda independiente usaba dos lecturas del reloj para guardar el último fotograma y decidir si debía programar el siguiente. Tras usar el mismo tiempo en ambas comprobaciones, se observaron los seis segundos completos en los dos idiomas. No se modificaron las pruebas del candidato.

## Siguiente corte

Claude conserva las correcciones de P13 y de UX-08. Para el aviso de WebKit, ampliar el análisis a la batería completa de escritorio y a R1-T04 con F0.2b. Las repeticiones aisladas en verde no invalidan los fallos naturales. Capturar la cronología de arranque, cambios de tamaño y escrituras sin filtrar avisos ni alterar los contratos de persistencia. Si la traza altera el momento del fallo, conservar también las pasadas naturales y distinguirlas. Tratar el caso de coexistencia móvil de UX-08 con su evidencia propia.

Codex verifica el nuevo SHA en WebKit Windows y la CI. La fusión y la activación tienen autorizaciones separadas. Safari nativo queda NOT_RUN. F0 y C-06 conservan sus gates.
