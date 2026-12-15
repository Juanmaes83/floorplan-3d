# Relevo SCULPT de Reformas · 14 de diciembre de 2026

Las ramas forman una cadena de candidatas de revisión. Cualquier integración debe verificar sus SHA exactos, la última CI y el alcance de cada prueba. Las capturas son de demostración. La prueba A en obra real continúa aplazada.

| Corte | Evidencia y alcance entregado | Pendiente |
| --- | --- | --- |
| B1 · Superficies y zonas | [#366](https://github.com/Juanmaes83/floorplan-3d/pull/366), f6033e44. 49 controles correctos y 1 omitido. | Probar una visita real cuando haya datos autorizados. |
| B2 · Material board | [#368](https://github.com/Juanmaes83/floorplan-3d/pull/368), 34e2a66. 74 controles correctos y 1 omitido, 4/4 en Preview. Selección de zona, planta, axonometría, texturas, catálogo y color local. | Validación de acabados por el estudio en un proyecto real. |
| B3 · Partidas y cobertura | [#369](https://github.com/Juanmaes83/floorplan-3d/pull/369), e15559d. 48 controles correctos y 1 omitido tras [relanzar el trabajo de instalación](https://github.com/Juanmaes83/floorplan-3d/actions/runs/49183846370). Preview 4/4. | Las zonas con alcance sin documentar conservan precio pendiente. |
| B4 · Fichas y ofertas | [#370](https://github.com/Juanmaes83/floorplan-3d/pull/370), 99b6ddf. 48 controles correctos y 1 omitido, 4/4 en Preview. Adjuntos privados, plantilla CSV/XLSX y sugerencias de PDF con texto. | PDF escaneado, hojas fuera de plantilla y ofertas no documentadas se revisan de forma manual. |
| B5 · Opciones y revisión | [#371](https://github.com/Juanmaes83/floorplan-3d/pull/371), 578e5d6. 74 controles correctos y 1 omitido. Borradores, visita enlazada y revisión congelada. | La visita se copia solo sobre una opción vacía y con la misma revisión. Validar con la documentación de un estudio. |
| B6 · Comparación | [#372](https://github.com/Juanmaes83/floorplan-3d/pull/372), 307d529. 44 controles correctos y 1 omitido. Plantas con escala común, mediciones de zona y diferencia económica de pavimentos donde hay partidas equivalentes. | Partidas específicas para otras superficies y vistas de render equivalentes. |
| B7 · Salidas | [#373](https://github.com/Juanmaes83/floorplan-3d/pull/373), 2e60257. 43 controles correctos y 1 omitido. Accesos vinculados a revisión para 360°, antes/después en planta, preparación de Render IA y selector P12. | Generación real de MP4 en el servicio de Blender y validación de salidas con un proyecto real. |
| B8 · Entrega y respuesta | [#374](https://github.com/Juanmaes83/floorplan-3d/pull/374), 14c60bf. 74 controles correctos y 1 omitido. Preview 4/4. HTML sin conexión y respuesta por JSON con texto o audio elegido. | Entrega real con un estudio. La publicación alojada sigue su flujo de autorización y coste independiente. |
| B9 · Evaluación | [#375](https://github.com/Juanmaes83/floorplan-3d/pull/375). [Evaluación](B9-EVALUACION.md) sobre cuándo vale la pena estudiar un proveedor. | Candidatos concretos y autorización futura si el flujo local deja un cuello de botella. |

La prueba profesional recomendada recorre una estancia de principio a fin. Debe conservar la revisión, las cotas comprobadas y la procedencia de precios y ofertas. En ausencia de fuentes, el proyecto conserva sus campos pendientes. Una preferencia y la autorización de compra permanecen separadas.

## Regresión de la candidata #376 · 15/12/2026

Codex revisó `481bfc54` sobre `master@c2022843`. En [Entregar](https://github.com/Juanmaes83/floorplan-3d/actions/runs/49274495916/job/151601504408), P7 ofrece cuatro rutas. La prueba histórica ahora exige también la entrega de revisión de reforma en español e inglés. El acceso existente y las otras tres rutas se conservan.

En [R03](https://github.com/Juanmaes83/floorplan-3d/actions/runs/49274495896/job/151600979875), la prueba obtenía la misma imagen antes y después de ocultar las puertas pese a que las mallas ya habían cambiado. La comprobación espera una imagen inicial dibujada y después una diferencia RGB media superior a 4 en el lienzo real. Se conservan las comprobaciones de hojas en 3D y de sus arcos de apertura en planta.

Se reproducen con `node --test --test-concurrency=1 tests/entregar-accesos.browser.test.cjs tests/r03-editor.browser.test.cjs`. La CI de la [candidata #376](https://github.com/Juanmaes83/floorplan-3d/pull/376/checks) acredita el estado de cada SHA. El cambio está en las pruebas y no requiere configurar el producto ni activar un proveedor.

La [prueba de movimiento reducido de Gesture Labs](https://github.com/Juanmaes83/floorplan-3d/actions/runs/49492515399/job/152362628970) agotó el tiempo al intentar entrar en 3D. Ahora el ensayo retiene el módulo, comprueba que todavía falta y espera a que el visor esté disponible antes de pedir la vista 3D. Las comprobaciones de transición y recuperación de la pose siguen en el mismo recorrido.

## Líneas paralelas

- [Blender #362](https://github.com/Juanmaes83/floorplan-3d/pull/362). Piloto de escritorio en bucle local. CI 39 correctas y 1 omitida sobre a0ad244. Se volvió a comprobar el render y la descarga exacta de un MP4 1440p en vivienda de demostración. El paso a servicio para profesionales requiere identidad, almacenamiento persistente, derechos de acceso, presupuesto operativo y un proyecto autorizado.
- [FastNoise #367](https://github.com/Juanmaes83/floorplan-3d/pull/367). Laboratorio aislado contra los mapas del catálogo. La rugosidad genera la mayor diferencia visual en el banco. La mejora comercial requiere muestras físicas y tiempos de GPU móvil. Mantener el recurso original y evaluar cada consumidor por separado.
