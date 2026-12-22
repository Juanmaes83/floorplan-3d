# CIERRE-11 · Diagnóstico de Actions y pruebas locales

> **Actualización del 22/12/2026** · Consulta el [estado contrastado con el código](CIERRE-13.md) y las [tareas de continuidad](CLAUDE-CONTINUIDAD.md). Los registros anteriores conservan el estado de su fecha.


22/12/2026 · Resultado parcial sobre e590be61 de codex/cierre-01-10-6dd273d. La referencia de #384 sigue en 6dd273d.

## Bloqueo remoto

El repositorio está activo, con permisos administrativos y Actions habilitado (allowed_actions=all). Los tres POST workflow_dispatch de project-first, bpdp-browser y consolidation-regression devuelven 422 «Actions has been disabled for this repository.» El SHA tiene cero ejecuciones. Soporte de GitHub confirmó la recepción del caso privado. Identificadores en el respaldo privado. No se ha modificado la visibilidad ni los permisos.

## Verificación local

- actionlint 1.7.10 sobre 51 YAML finaliza con código 0, sin ShellCheck ni Pyflakes.
- check-browser-test-coverage contabiliza 274 archivos y cero sin clasificar. Contrato de consolidación con 75/75 pruebas correctas.
- En curso Project-First, BPDP y bloque obligatorio de consolidación. La matriz histórica y los demás flujos remotos siguen pendientes.

## Reanudación

Tras la respuesta de soporte, confirmar el SHA remoto de la rama aislada. Lanzar Project-First sobre esa rama y verificar que se crea una ejecución para ese SHA. Relanzar BPDP y consolidación, ejecutar los flujos de PR aplicables y comprobar todos los resultados y artefactos antes de aceptar la candidata. No alterar la rama de #384.

## Segundo registro · Validación de ZIP en Windows

El pase local conjunto inicial registró 321 aciertos y 2 errores. Ambos en B5 por spawnSync python3 ENOENT. En Windows se usa python y en Linux python3, con prioridad para la variable PYTHON. Se conservan el aislamiento -I y las aserciones de nombres, bytes del PDF, contacto y necesidades. El código de producto no cambia.

- Reproducción B5 aislada antes y después en 1440 × 900 y 390 × 844. Pasó de 0/2 a 2/2.
- Repetición completa de los 40 archivos de Project-First con Node --test --test-concurrency=1 y Chromium. 309/309, sin omisiones.
- Los otros 14 casos del pase inicial corresponden a BPDP. Pasaron los 14, incluidos MP4 de Blueprint y Despiece descargados y decodificados. No se repitieron tras el cambio exclusivo de B5.

## Tercer registro · Consolidación obligatoria

Se ejecutaron los 70 archivos del bloque obligatorio en serie. De 348 casos pasaron 342 y fallaron seis por el mismo ENOENT de python3 en story-assist, story-flow, story-layers y story-proposal. Sin omisiones. Se centralizó el intérprete en tests/helpers/python-executable.cjs. Repetición de los cuatro archivos completos y plan-service con 14/14 correctos. Los seis fallos quedaron cubiertos. La segunda ejecución fue selectiva. Se conservaron las referencias visuales originales en Git y las diferencias generadas en el respaldo.

El reintento remoto sobre 5cd33c39 vuelve a recibir HTTP 422. Soporte pendiente. No se acredita CI completa, matriz histórica ni aceptación física.
