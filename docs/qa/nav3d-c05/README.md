# NAV-3D Waypoint sobre C-05

Base de producto `935189ce39be063b3108b9433678b83bd735c3d5`. El origen de Waypoint es [`a1a50b77`](https://github.com/Juanmaes83/floorplan-3d/tree/a1a50b77dc4c0a6de27ad998debf9d1f5d6bc67e). El [handoff original](../../nav3d/NAV-3D-WAYPOINT-UX-MOVIL.md) conserva la evidencia de aquel árbol.

La composición conserva la entrada táctil, el joystick y la restauración de cámara de C-05. El minimapa NAV-3D sirve al paseo del editor y a la visita del cliente. El selector distingue **Marcar destino**, para seguir una ruta calculada desde la posición actual, de **Ir directamente**, que es un salto de cámara. El punto de entrada se toma de la geometría del plano. Una ruta a otra planta se declara inaccesible a pie cuando el paseo carece de conexión vertical.

En la visita, Atrás cierra el selector y devuelve el foco. El siguiente Atrás vuelve a la portada. La pose pertenece a la revisión entregada. Al salir se retiran la ruta y el marcador de la escena. El cliente conserva una salida y el escritorio conserva los controles de C-05.

## Validación local

Chromium 153 (compilación 1243), Playwright 1.63.0 y Node 24.14.1 en Windows. El caso P1 usa un recibidor y un estudio con puerta interior y entrada real. Los pasos se confirman por el movimiento observado. Los casos con el piso amueblado y el edificio multiplanta conservan su prueba por separado. La visita móvil emulada comprueba el selector, la guía activa, la continuidad de la cámara y el joystick en vertical y horizontal.

```powershell
node --test --test-concurrency=1 tests/nav3d-waypoint.test.cjs tests/nav3d-core.test.cjs tests/presentation-route.test.cjs tests/c05-visita-movil.browser.test.cjs tests/visita-3d-controles.browser.test.cjs tests/ent01-preview.browser.test.cjs tests/nav3d-waypoint.browser.test.cjs tests/nav3d.browser.test.cjs tests/walk-controls.browser.test.cjs tests/presentation-route.browser.test.cjs
node scripts/qa/check-browser-test-coverage.cjs
```

| Batería | Resultado |
| --- | --- |
| Núcleos de Waypoint, NAV-3D y rutas de Presentación | 25/25 |
| Waypoint, C-05, controles §5.1, visita del cliente, NAV-3D y rutas de Presentación | 41/41 |
| Guarda de cobertura de navegador | 211 archivos, 0 sin cobertura declarada |
| `walk-controls` con `THREE_LOCAL_DIR` apuntando a `vendor/three` por ruta absoluta | 1/8 en el entorno local; contraste con `master` indicado abajo |

El [registro TAP](regresion.tap) corresponde a la primera tanda: 66 PASS, 0 FAIL y 8 SKIP de `walk-controls` por la variable `THREE_LOCAL_DIR` sin configurar. En la tanda adicional con esa variable activa, los siete rojos encontraron la tarjeta de inicio oculta. La suite no cambia en este corte. Los mismos siete fallos se reproducen sobre `master` `935189ce` con las mismas aserciones: tiempo agotado en las dos pruebas de puerta y tarjeta oculta en los cinco casos de panel e instrucciones. Su causa local sigue sin determinarse.

La suite de Waypoint declara su shard de regresión. Su resultado debe comprobarse en la CI de la candidata, junto con `contract` y `visita-3d`.

[Ruta activa en vertical](ruta-390x844.png) · [Ruta activa en horizontal](ruta-844x390.png) · [Selector en horizontal](destinos-844x390.png)

## Pendiente antes de integrar

- **Móvil físico · NOT_RUN.** Abrir Entregar → Revisar como cliente → Explorar la vivienda → Empezar. Elegir un destino y marcarlo. Seguir la ruta con el joystick y girar la pantalla con la ruta activa. Abrir la lista y pulsar Atrás. Pulsar Atrás de nuevo y volver a entrar en la visita. Comprobar la pose, la misma revisión y la limpieza del destino. Confirmar que «Ir directamente» se distingue del recorrido a pie.
- **A0.** La comprobación de composición de Git con el HEAD de #335 `08cac7af` devuelve un árbol sin conflictos. Reconfirmar la composición con el `master` de la integración. Si A0 ya está integrado, repetir el recorrido afectado por los cambios compartidos en `index.html`.
