# Candidata · arreglos del examen Casa Almendro sobre la unión

Ventana 2, por encargo del propietario (28/12/2026: «Preparar la fusión»). Es una propuesta en rama propia para que la ventana 1 la revise. No fusiona, no despliega y no toca `claude/union-piedras-tanda1`.

| | |
|---|---|
| Rama | `claude/examen-arreglos-sobre-union` |
| Base | `claude/union-piedras-tanda1` en `c553037a88ccb9a452ab57cbefa5e0eaced35d5b` |
| Origen de los arreglos | `claude/examen-arreglos` en `b5030135585a00b7091bbaf52b4e9ee0b514d82d` (base `0e99b7ef`) |
| Hallazgos | `tools/mod-qa/casa-almendro/resultados/HALLAZGOS.md`, rama `claude/examen-casa-almendro` |

## Por qué sobre la unión y no sobre master

- `master` (`74169a16`, 15/12) no contiene la base de los arreglos: `0e99b7ef` tiene 174 commits que no están en master, todos de la unión.
- Fusionar `claude/examen-arreglos` en master metería también esa unión entera, que está pendiente de su propia autorización.
- El camino es: estos arreglos entran en la unión (lo decide la ventana 1) y la unión llega a master cuando se autorice.

## Qué ya tenía la unión

La ventana 1 ya había incorporado parte de los arreglos y había hecho su propia versión de otros. Para comprobarlo se pasaron las 24 pruebas de `claude/examen-arreglos` contra `c553037a`: 10 pasan y 14 fallan. Cada fallo se ha clasificado por su mensaje.

| Hallazgo | En la unión | Qué se hace aquí |
|---|---|---|
| H-02 a H-05, H-09, H-11, H-13, H-14 (aviso), H-18 | mis commits, ya fusionados | nada |
| H-06, H-07 | versión propia (`6740594b`: «Guardado» en el pie y herramientas 3D a mano con «Navegación») | se conserva la de la unión |
| H-08 | versión propia (`b9423a52`) | se conserva |
| H-10, H-12 | versión propia (`dd9e357e`) | se conserva; véase la pregunta sobre H-10 |
| H-15, muros, puertas y ventanas | versión propia (`b00c90d0`, `cc7593bb`, con `cornerDoors`) | se conserva |
| H-16 | versión propia (`cc7593bb`: el panel de calcar solo con imagen) | se conserva |
| H-17 | versión propia, unida a H-18 en un solo control (`a361235b`) | se conserva |
| **H-15, estancias** | **falta**: nombres de varias líneas cortados («Zaguán»), etiqueta en la esquina de la vecina | se trae |
| **H-19** | **falta**: la imagen no entra si el navegador no guarda `Blob` en IndexedDB | se trae |
| **H-20** | **falta**: el ajuste fuerza la curva a 45° y engancha al primer vértice | se trae |
| **H-22** | **falta** (hallazgo nuevo de la entrada 19) | se trae |
| **H-23** | **falta** (hallazgo nuevo de la entrada 19) | se trae |

## Qué se trae y cómo

| Hallazgo | Origen | Archivos | Cómo |
|---|---|---|---|
| H-19 | `c7241b81` | `js/local-images.js`, `js/store-v2-migrate.js` | tal cual |
| H-20 | `c7241b81` | `js/tracing-core.js` (`snap`) | tal cual |
| H-15, estancias | `14ce1ca9` | `js/plan-intake.js` (`stackedName`, `findRooms` con `joinLines`, `tidyOutline`, etiqueta donde se imprime) | con un conflicto, resuelto a favor de la unión (abajo) |
| H-22 | `591afe6c` | `js/tracing-core.js` (`tilt`, `straighten`), `js/tracing-ui.js` | tal cual |
| H-23 | `b5030135` | `js/perla-editor-ui.js` | tal cual |

De `c7241b81` no se traen las partes de H-06, H-07, H-08 y H-16 (`css/`, `index.html`, `js/nav3d-ui.js` y la línea de `js/tracing-ui.js` de «Cerrar herramientas»): la unión tiene las suyas.

**Conflicto en `js/plan-intake.js` (`assemble`).** La unión cierra las puertas junto a un muro perpendicular con `cornerDoors`; mi rama lo hacía con `closeDoorEnds`. Hacer las dos cosas trataría las mismas puertas dos veces. Se conserva `cornerDoors` y no se trae `closeDoorEnds` (ni la opción `doorEnds`); de esa parte solo entra `joinLines`. Con el código resultante, el PDF da los mismos muros, puertas y superficies que la unión (planta alta: 28 muros, las mismas 7 puertas, 119,47 m²) y los nombres completos.

**Un efecto secundario, corregido aquí.** Con los nombres completos, `exteriors()` decía de la planta alta «Sin crear, porque los muros no lo cierran: «Terraza»», aunque la terraza estaba creada como «Terraza sobre el salón». Comparaba cada línea impresa con el nombre entero. Ahora una línea que empieza el nombre de una estancia es de esa estancia (`js/plan-intake.js`, `exteriors`). El porche y el patio de la planta baja siguen saliendo como «sin crear», que es lo correcto.

## Cambio en una prueba de la unión

En `tests/examen-almendro-arreglos.browser.test.cjs`, la prueba «H-15 · PDF vectorial: muros exactos…» esperaba `«Terraza» cuenta como superficie útil`. Con H-15 estancias el nombre es el completo: ahora espera `«Terraza sobre el salón» cuenta como superficie útil` y, además, que no diga «Sin crear». Es la única aserción de la unión que se toca.

Se añaden las pruebas de lo que se trae: H-15 estancias (2), H-19 (3), H-20 (2), H-22 y H-23. Cada una falla con el código de la unión (comprobado en `c553037a`, arriba) y pasa con este.

## Corrección tras la revisión del PR 385 (28/12)

- **Aviso de H-22:** decía que, con el ajuste a 45°/90° activado, los muros salen rectos y se separan de la imagen. Desde H-20, el imán de ángulo solo actúa a menos de 5°, pero el aviso sale entre 0,25° y 15°, y también con el ajuste apagado: con 10° de giro, esa frase era falsa.
- **Texto nuevo:** «La cota de calibración está girada X° en el plano: la foto no está recta. Enderézala antes de trazar, para que los muros salgan rectos sin separarse de la imagen.» Vale en todos los casos. Hay una versión equivalente en inglés.
- **Prueba:** la de H-22 comprueba ahora el texto nuevo y que no vuelva la frase anterior.
- **Resultado:** 27 de 27 en la prueba del examen y en la guarda de idioma (`no-chinese-display`).

## Revisión de Codex: H-19 y H-23 (28/12)

Codex reprodujo dos fallos en `ca7e504d`. El propietario bloqueó la fusión hasta corregirlos y validarlos. Están corregidos en `c03989c32c61f6572a7f77e9c9e9cab20fcbc59e`.

- **H-19, cuota (`js/local-images.js`).**
  - **Fallo:** con la cuota agotada, Chromium aborta la transacción al confirmar el Blob, sin error de petición. Se tomaba por un fallo del navegador: se reintentaba con los bytes (segunda escritura, abortada igual) y el aviso no hablaba del espacio.
  - **Arreglo:** la cuota se reconoce en el error de la petición, en el aborto de la transacción y en un error síncrono de `put`, y se rechaza una sola vez. Sin espacio: una sola escritura y el aviso «revisa el espacio disponible».
  - **Se conserva:** el camino de bytes de WebKit, para los fallos de IndexedDB que no son la cuota, y la lectura en la migración a v2.
- **H-23, teclado (`js/perla-editor-ui.js`).**
  - **Fallo:** tras arrastrar en el plano (no hay clic que borre la marca), el primer Enter en un botón de fuera se perdía. Lo mismo tras un toque cancelado.
  - **Arreglo:** solo se retiene un clic de puntero (`detail > 0`). El teclado y las ayudas técnicas llegan con `detail 0` y pasan siempre. `pointercancel` y cualquier tecla borran la marca. Se conserva la protección contra el clic desviado de Safari.
- **Pruebas nuevas** en `tests/examen-almendro-arreglos.browser.test.cjs`:
  - H-19 con cuota real: CDP `Storage.overrideQuotaForOrigin` de 64 KB y un Blob de 4 MB, por la API y al subir un plano. Solo en Chromium.
  - H-23 con toques reales, sin `summary.click()`:
    - en Chromium, el clic del toque se desvía al control, como hace WebKit, y el arrastre y el toque cancelado se hacen por CDP;
    - en WebKit, toque real y clic de puntero en el control;
    - las dos comprueban que el toque cae en el plano, para no pasar sin probar nada.
  - El archivo acepta `QA_WEBKIT=<ejecutable>` para correr en WebKit.

### Antes y después

| Prueba | `ca7e504d` (antes) | `c03989c3`, Chromium | `c03989c3`, WebKit |
|---|---|---|---|
| H-19 sin espacio | falla («Operación de imágenes cancelada») | pasa | se salta (necesita CDP) |
| H-19 sin Blob (rechazar, abortar) y aviso sin espacio | pasan | pasan | pasan |
| H-23 clic desviado | Chromium pasa; WebKit falla (retenía la activación con `detail 0`) | pasa | pasa |
| H-23 arrastre + Enter y toque cancelado | falla en los dos motores | pasa | pasa |

- **Archivo del examen con el arreglo, en Chromium:** 22 de 22.
- **Archivos que cargan los módulos tocados** (20), con el arreglo: 19 correctos. `browser.test` falló en 1 de 39, la misma prueba que en la batería, y pasa 39 de 39 al repetirlo solo.

## Batería completa (28/12)

- **Ejecución:** los 519 archivos únicos `tests/*.test.cjs`, sobre `ca7e504d` y solo en Chromium. Los 70 primeros, uno tras otro; el resto, en dos mitades en paralelo.
- **Resultado:** 513 archivos correctos y 3886 pruebas aprobadas. Fallaron 6 archivos.
- **Reintentos:** cada archivo que falló se repitió solo, con la máquina libre, con el arreglo (`c03989c3`) y en la base (`c553037a`).

| Archivo | Batería | Arreglo | Base |
|---|---|---|---|
| `assets.browser` | 28/29 | 29/29 | 29/29 |
| `browser` | 38/39 | 39/39 | 39/39 |
| `bpdp-routes.browser` | 0/2 (sin su servidor en el 43987) | 2/2 | 2/2 |
| `c1-video-cinematografico.browser` | 0/1 | 1/1 | 1/1 |
| `ferrow-render-capitulos.browser` | 0/1 | 1/1 | 1/1 |
| `c2-render-estancia.browser` | agotó los 25 min | 8/8 | 8/8 |

- **Conclusión:** ningún fallo es del PR. Fueron la carga de dos mitades en paralelo y, en `bpdp-routes`, la falta de su servidor. Los seis pasan solos, con el arreglo y sin él.
- **CI:** no se ha ejecutado. El repositorio no lanza Actions desde el 18/12; ni `ca7e504d` ni `c03989c3` tienen checks.

## Pregunta para la ventana 1

- **H-10:** con la versión de la unión, una planta del IFC con el nombre en chino se toma tal cual. Mi prueba pedía no tomarlo (y usar el genérico), por la regla del idioma visible. Puede que `nm()` ya lo resuelva al mostrarlo; no se ha comprobado aquí. No se cambia nada.

## Pruebas

Con el código de esta rama (`b7801418`), uno tras otro, solo en Chromium:

- `tests/examen-almendro-arreglos.browser.test.cjs`: 20 de 20. Eran 11 de la unión y se suman 9.
- **Regresión:** 81 archivos, **778 pruebas, 0 fallos**.
  - Son todos los archivos de `tests/` que cargan alguno de los módulos tocados o importan planos (78), más `no-chinese-display`, `ui-language`, `first-paint-language` y `movil-revision`.
  - `bpdp-routes.browser` falló al principio (0/2, `ERR_CONNECTION_REFUSED`), igual en `c553037a`. Necesita un servidor en el puerto 43987, que en la CI se arranca aparte. Con el servidor sirviendo esta rama: 2/2.
- **No ejecutado entonces:**
  - la batería completa (hecha después: véase «Batería completa»);
  - la CI;
  - WebKit (hecho después para H-19 y H-23);
  - la entrada 19 en el teléfono con este código. Se hizo con `claude/examen-arreglos` (véase `RESULTADO.md`).

## Límites

- H-19, H-20 y H-23 solo se han comprobado en emulación (WebKit de Playwright para el iPhone), no en un teléfono físico.
- H-22 solo se propone sin muros dibujados y con un giro entre 0,25° y 15°.
- No es una fusión. Para que llegue a producción:
  1. la ventana 1 decide si lo incorpora a `claude/union-piedras-tanda1`;
  2. la unión se autoriza y se fusiona en `master`;
  3. se despliega, con permiso expreso del propietario.
