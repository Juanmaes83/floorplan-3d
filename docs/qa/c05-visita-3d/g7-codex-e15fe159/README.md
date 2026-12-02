# C-05 · Revisión independiente del HEAD e15fe159

## Dictamen de Visita 3D

G7 técnico **PASS** para [e15fe159d24da85631b113ec92d0623cde5cbefa](https://github.com/Juanmaes83/floorplan-3d/commit/e15fe159d24da85631b113ec92d0623cde5cbefa), árbol d418f6c7d294a5261af8ed39e19409f3a91651e4, sobre 6f1794dd59d454bc89887b2e14e34d4fc8f232ef. La [PR #331](https://github.com/Juanmaes83/floorplan-3d/pull/331) sigue en borrador. La fusión queda en **HOLD** hasta la prueba física en esta candidata y la autorización del propietario sobre el SHA exacto.

| Comprobación | Resultado |
| --- | --- |
| Windows, Chromium 1234, Playwright 1.62.1, RENDER_TIME_SCALE=3 | **26/26**. Visita táctil 10/10, controles 5/5, contrato de entrega 10/10, caducidad de enlace 1/1. [TAP](windows-c05.tap) |
| Toque inmediato y toque sin clic sintetizado | Abre la visita en una sola entrada y conserva la confirmación de «Empezar». Recupera posición, rumbo e inclinación. |
| Atrás durante la apertura y cambio rápido de decisión | El resultado tardío no pisa la última decisión. La pose queda ligada a la identidad de la entrega. |
| GitHub Actions | [Contract](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46845466082/job/143336497475), [Visita 3D](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46845466082/job/143337430463) y [project-first](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46845465767/job/143336495628) en verde sobre el SHA. GitHub mostraba 98 correctas y 1 omitida al revisar. |
| Móvil físico sobre el HEAD auditado | NOT_RUN. Probar reentrada tras mover e inclinar la cámara, con un solo toque. |
| Preview | [Registro de despliegue de GitHub](https://api.github.com/repos/Juanmaes83/floorplan-3d/deployments/8221109256/statuses) para el SHA final. |

La prueba de caducidad coteja el texto contra la publicación registrada y el plazo real. El cambio está separado del producto. Se conservan como observaciones la barra del editor visible en la tarjeta de entrada y el intermitente anterior de Asesor, ausente en la CI revisada. [Checkpoint de Claude](../CHECKPOINT-REANUDACION.md)

[Visita en móvil emulado](visita-390x844.png) · [Portada al volver con Atrás](atras-portada.png)

## A0 · Contraste dirigido de WebKit

[83e503885e8d66d6ed1400f75e1d7ccbe67be965](https://github.com/Juanmaes83/floorplan-3d/commit/83e503885e8d66d6ed1400f75e1d7ccbe67be965), rama claude/practical-hypatia-igsc3a. **FAIL en el caso dirigido, HOLD para A0**. WebKit 26.6 en Windows a 1440 × 900. Se ejecutó el caso «confirmación tras esperar el lock» sin modificar aserciones.

- [Con el detector](a0-webkit-instrumentado.tap) y [sin el detector](a0-webkit-natural.tap), las aserciones de escritura llegaron a verde y el caso falló al exigir cero errores de página. El aviso fue «ResizeObserver loop completed with undelivered notifications».
- El [registro](a0-webkit-observador.jsonl) recoge el aviso con sync vacío. Esta sonda mide cambios de tamaño dentro de cada devolución. Su resultado no localiza el origen del aviso.
- En una copia de diagnóstico se aplicaron únicamente los dos cambios de index.html del [parche histórico](https://github.com/Juanmaes83/floorplan-3d/commit/7d0810aaf0e7ac91d2e279f7a1844aa997403e3c), que difieren los ajustes del plano y del 3D al siguiente fotograma. El caso dio **2/3**, con el mismo aviso en la tercera pasada. La mitigación no basta para cerrar este HEAD. [Pasada 1](a0-webkit-parche-1.tap) · [Pasada 2](a0-webkit-parche-2.tap) · [Pasada 3](a0-webkit-parche-3.tap)

Las pruebas de A0 no intervienen en el G7 de C‑05. El trabajo de diagnóstico queda fuera de ambas ramas candidatas.
