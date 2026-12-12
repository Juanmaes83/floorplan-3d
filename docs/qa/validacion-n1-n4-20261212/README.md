# RUBIK SOTA · Relevo de validación N1 a N4

12 de diciembre de 2026, 11:00 CET. Revisar de nuevo los SHA, las ejecuciones y los PR antes de intervenir. No se ha fusionado, promovido ni activado ningún proveedor. Base observada de los tres borradores en master `b7ed3e429cc3d16551cc87f4674e5359617e260b`.

## Qué queda por hacer

1. [#348](https://github.com/Juanmaes83/floorplan-3d/pull/348) en `37f5707242f92c753ed9872f52368f373b27d89b`. 121 trabajos correctos, uno omitido y Vercel correcto. 16/16 locales. La Preview bma3kyvpu sirve JS y MP4 idénticos al commit. Es una película fija de demostración. El envío P7 está probado con servicios simulados. Por encima de 4 MiB la entrega por enlace sigue pendiente de almacenamiento autorizado.
2. [#349](https://github.com/Juanmaes83/floorplan-3d/pull/349) en `03ec84c219d23296a8a7f452452c2fc70ca386d1`. 121 correctos, uno omitido, render-estancia en curso. [Reintento de material-detail correcto](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48954278786/job/150586092454) tras un 403 al instalar Chromium. Local 5/5 y roble/nogal 1/1. Preview al3skwiif sirve el núcleo exacto. Texturas de color y UV opcionales, no se acredita transporte de normales y rugosidad.
3. [#350](https://github.com/Juanmaes83/floorplan-3d/pull/350) en `d779b9f18ae223cb137519c4ac74c3130b6b0483`. El lab original pasa 5/5 y está excluido de la Preview. Consolidation en curso. [movil-revision](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48956780067/job/150577271168) pasó sus 41 pruebas y falló CreateArtifact tras cinco timeouts. Hay un reintento local condicionado al fin del primer intento. Antes de relanzar comprobar run_attempt, estado y último job, sin duplicar ejecuciones. Examinar cualquier fallo nuevo.
4. [Corrección independiente de Codex](https://github.com/Juanmaes83/floorplan-3d/commit/d6ab5609ffddf09ef0fb79f33b0ce8f2f1265736) sobre #350, árbol `af4f81e603621a34b1e3a35ba3b027ab4091351e`. [CI específica](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48960554339) en verde. El selector daba luz neutra aunque el GLB llevaba rubik_view serializado. Se recuperan exposición, fondo y luces cuando no se pasa vista explícita. Prueba 6 falla antes y pasa después. El selector coincide con vista explícita en 230400/230400 píxeles tras el ajuste. Suite local 6/6. Incluir esta corrección en la futura candidata. No está en el SHA original de Claude.
5. Vista conjunta temporal, sin modificar ramas de Claude. git merge-tree --write-tree de #348 y #349 produjo `ade3dc246387ada86bba4bf0afeab3244c84a0fb`. Superpuestos el laboratorio y su prueba de #350, sin solapes, pasaron 58/58. Con la corrección pasaron 59/59. Son pruebas dirigidas, no la CI completa de una candidata integrada. Repetir con node --test --test-concurrency=1 sobre tests/sculpt-material-render.test.mjs, scene-capture-core.test.mjs, moodboard.test.cjs, pelicula-generar-core.test.cjs, pelicula-generar.browser.test.cjs, material-detail.browser.test.cjs, sculpt-material-render.browser.test.cjs y render-alta-calidad.browser.test.cjs (todos bajo tests/).

## N1 · evidencia privada ya recuperada

Kit `459e6de9f678313ac0d0f0ca8d34e73744aeb8b6`, procedimiento §9 de 05-calidad-suelo. ZIP y cámara originales coinciden con SHA256SUMS. Blender 5.2.1, perfil revision, comprobadas 15/15 huellas de recursos de suelo. comparar.sh devolvió 0, siete renders correctos. Tiempos internos de Blender, en segundos, maqueta frente a PBR para f60, f200 y f263 respectivamente, 3,6 → 4,6, 3,7 → 4,1 y 3,5 → 4,0. Vista del acceso 4,3. No incluyen preparación. El proceso completo tardó unos siete minutos y medio.

Las cuatro esquinas se ven cerradas. Revisar línea oscura junto a una curva en el aéreo, la continuidad visual y los rótulos que cubren el acceso en f263. La senda y el rebaje son propuestas inferidas, sin acreditación topográfica. No repetir el rodaje completo ni publicar material privado. La aceptación visual queda para Juanma y Codex.

## N3 → N4 · pruebas de GPU

Chrome 158, RTX 5070 Ti, WebGL2 sincronizado, vivienda de prueba de 1508 mallas. En una copia temporal de #349, generar los dos GLB con QA_SHOTS apuntando a una carpeta inputs y ejecutar tests/sculpt-material-render.browser.test.cjs. Copiar esa carpeta a una copia aislada de #350 con labs, js y vendor. Desde la raíz de esa copia, con Playwright resoluble por Node y CHROME apuntando a Chrome, ejecutar los scripts serie16.cjs y alta.cjs de esta carpeta en procesos separados. Usar solo datos de prueba. Los scripts verifican la GPU 5070 Ti. No lanzar un servidor en un directorio con datos privados. Las series se añaden a los JSONL del directorio de ejecución. Usar un directorio limpio para no mezclar pasadas. La luz explícita coincide con el GLB. Los registros adjuntos contienen milisegundos. La serie de 128 coincidió con Blender en paralelo.

| Resolución | 16 muestras, segundos roble / nogal | 128 muestras, segundos roble / nogal |
|---|---|---|
| 1280 × 720 | 1,06 / 1,06 | 4,10 / 4,02 |
| 1920 × 1080 | 1,60 / 1,60 | 8,41 / 8,40 |
| 2560 × 1440 | 2,09 / 2,06 | 12,63 / 12,61 |
| 3840 × 2160 | 3,61 / 3,67 | 25,06 / 24,70 |

Última pasada por variante con motor preparado, sin codificación final. Primer arranque de roble en HD a 128 muestras, 21,62 s con carga y PNG. En 4K a 128, 25,36 / 25,02 s incluyendo carga y PNG. El grano en sombras sigue visible. No extrapolar a Blender, películas, móviles ni otras GPU. No habilitar el laboratorio por defecto.
