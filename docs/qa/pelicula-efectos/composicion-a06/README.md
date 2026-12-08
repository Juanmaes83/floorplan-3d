# A-06 · composición del kit de los tres efectos

**4 de diciembre de 2026.** Juanma confirmó en la conversación que los tres MP4 finales están hechos, revisados y aprobados. Se conserva esa aceptación visual. La composición parte de `master@8203d09b20cf757362a747f5b7ffb4bc3143533f`. El commit de producto es `4a4fbd98481eabe2d904367aa75592c099895efa`, árbol `47c8bb43d832b42bcc5a117c5cd8b4a99dc77667`.

## Cámara y encaje en Blender

Medición de la cámara sobre las escenas de los ZIP exportados por RUBIK, en Windows con Blender 5.2.1, sin repetir el render largo. Se comparó la serie completa de cámara, giro y oclusión.

| Efecto | Fotogramas | Resultado |
|---|---:|---|
| Maqueta abierta | 720 | Coincide con la serie aprobada de `9ded0228`. Giro máximo 1,09° por fotograma y oclusión a 1,5 m de 0 %. La composición anterior `d189d768` daba 10,02° y 10,4 %. |
| Desde el paisaje | 600 | Serie, encaje y declaración del kit idénticos a `d189d768`, el kit del rodaje largo aprobado. |
| Pieza a pieza | 576 | Serie, encaje y declaración del kit idénticos a `d189d768` sobre el ZIP de la candidata `0604df91`. |

Los ZIP de comparación proceden de [Maqueta abierta](https://github.com/Juanmaes83/floorplan-3d/blob/9ded022862c25c8505179f464ff5b8641a9cdb80/docs/qa/pelicula-efectos/maqueta-abierta/02-ajuste-camara/README.md), [Pieza a pieza](https://github.com/Juanmaes83/floorplan-3d/blob/0604df9112a0be7d76781cd01aa8103088ab2bd4/docs/qa/pelicula-efectos/pasos/16-lanzador-windows-codigo/README.md) y el [render largo de Paisaje](../desde-el-paisaje/03-render-largo-y-composicion/README.md). La medición usa `scripts/qa/pelicula/medir-camara.py` y la comparación de las series JSON. La revisión de vídeo por el propietario se registra aparte de la medición del kit. Las huellas de los MP4 finales de Maqueta y Pieza no se consignan aquí porque sus expedientes finales no estaban enlazados en las ramas revisadas.

## Home y Entregar

El [contract de la composición anterior](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47370641788/job/145172293661) detectó la ficha de Home sin portada publicada y un desplazamiento de 184 px al regresar de Presupuestar a Entregar en móvil. El catálogo aún cambia de altura al reabrir la ficha. La nueva composición alinea la acción tras ese cambio y renderiza P12 dentro del catálogo. La entrada de producto está en Entregar. Home incorpora la ficha promocional cuando tenga un vídeo y una portada publicados.

- La repetición en Chromium 151, Windows, pasó **7/7**, incluida la guarda de Home y el retorno en escritorio y táctil emulado. También se recorrieron los tres efectos en ES y EN desde Entregar.
- Las pruebas de núcleo y exportación con el kit compuesto pasaron **64/64** antes del ajuste de Home y retorno. La última repetición de exportación se registra en la CI de esta rama. La guarda de cobertura da cero pruebas de navegador sin cubrir.

La CI y la autorización de integración corresponden al nuevo SHA. El material final y sus enlaces de revisión siguen el alcance de publicación acordado con su propietario.
