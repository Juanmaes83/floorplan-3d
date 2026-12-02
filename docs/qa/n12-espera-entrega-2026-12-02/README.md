# N.12 · Espera de la entrega guiada por el progreso real (2026-12-02)

**Responsable:** Claude Code · **Rama:** `claude/beautiful-ptolemy-c1cvz0` · **Base:** master `935189c` (#334) · **Alcance:** solo la prueba `tests/qa-m2-novato.browser.test.cjs` (job `exam-novice` de `.github/workflows/ft3d-8-e2-integration.yml`). No toca el producto, el arnés, el workflow ni ningún archivo de A0 (#335). Sin PR, fusión ni despliegue: pendiente de autorización del propietario.

## 1. Problema

Tras pulsar «Generar vídeo y presentación», V5 esperaba la señal real de «listo» (`#docDownload` visible y habilitado o «Generar de nuevo») con un **tope fijo de 240 s**. Después aseveraba N.12 «La presentación queda lista para descargar».

La generación codifica el vídeo por fotogramas (WebCodecs H.264, 1280×720 a 25 fps, `evolucion/delivery-ui.js`) y depende de la CPU del runner. [CI] La métrica `novato-generar-entrega` de 43 ejecuciones (`ft3d-8-e2-qa-*`, del 25/11 al 02/12, [distribucion-ci-antes.csv](distribucion-ci-antes.csv)) da:

| n | mín. | p50 | p90 | máx. | N.12 FAIL |
|---|---|---|---|---|---|
| 43 | 113,2 s | 176,3 s | 230,0 s | 240,5 s | 1 |

Las ejecuciones se agrupan por tipo de runner en torno a ~115–140 s, ~170–176 s y ~213–235 s. La ejecución más lenta que pasó tardó 235,1 s, apenas un 2 % por debajo del tope. El único FAIL es #335 `cc03e260` (run 46966087619): 240,5 s, con la captura en «Grabando… 100 %». Fue un corte por reloj de una generación sana, no un defecto del producto.

## 2. Decisión

| Opción | Decisión | Motivo |
|---|---|---|
| Rebajar el coste de la generación en la configuración de prueba | **Descartada** | El contrato de producto ([ft3d-8-entrega-video-enlace](../../product/ft3d-8-entrega-video-enlace-2026-11-05.md)) fija 1280×720 a 25 fps y comprueba la duración declarada. Exigiría un interruptor de prueba en `delivery-ui.js`, y V5 dejaría de ejercer la entrega real. |
| Solo subir el tope fijo | Insuficiente | Un atasco o un error seguirían costando el tope completo y sin diagnóstico. |
| **Espera guiada por el progreso, con techo derivado de la distribución** | **Adoptada** | Mantiene la señal real y la aserción, y distingue lento de atascado y de fallido. |

## 3. Cambio (commit `64ca568f8b8670cfe2a9fe4f6ebf2741b7c64293`)

La espera sigue terminando **solo** con la misma señal real de «listo», y **N.12 no cambia**: `#docDownload` tiene que estar visible. Cada 500 ms la prueba lee el estado que la app ya expone (`window.__ft3dDelivery.state`):

- **fase:** `preparando` → `grabando` (con `recording.progress`) → `video` → `presentacion`;
- **progreso:** % de fotogramas;
- **error:** `lastError`, comparado con el que había antes del clic.

La espera termina en uno de cuatro resultados:

| Resultado | Condición | Efecto |
|---|---|---|
| `lista` | Señal real de «listo» | N.12 se evalúa (PASS si la presentación es descargable) |
| `error` | La app informa de un error nuevo | Termina en el acto; N.12 FAIL con el mensaje de la app |
| `atascada` | Fase y progreso sin cambiar durante `GEN_STALL_MS` = 60 s | N.12 FAIL con la fase y el % donde se detuvo |
| `limite` | Más de `GEN_LIMIT_MS` = 480 s aunque avance | N.12 FAIL |

**Cómo se fijaron los parámetros:**
- **480 s** es unas 2 veces la ejecución más lenta observada en CI (240,5 s) y en local con 1 CPU (~242 s, medido por el propietario).
- **60 s** es unas 19 veces la mayor pausa de progreso medida (3,2 s, en local con carga). Las fases posteriores a la codificación (comprobación del archivo ≤ 19 s, hash, manifiesto y documento) caben de sobra.
- **Holgura de tiempos:** en el peor caso, V5 dura ~315 s + 240 s, por debajo de su `timeout` de 900 s. El job dura ~15 de sus 45 min.

La métrica `novato-generar-entrega` conserva su nombre y su valor (ms hasta el final de la espera) y añade `resultado`, `fase`, `progreso`, `maxSinAvanceMs`, `limiteMs` y `atascoMs`. N.12 registra lo observado, y una nota del escenario lo resume.

## 4. Evidencia antes / después

| Entorno | Código | Generación | Resultado | Máx. sin avance | V5 | Archivo |
|---|---|---|---|---|---|---|
| [CI] run 46966087619, antes | #335 `cc03e260` | 240,5 s | tope fijo | — | **N.12 FAIL** | [json](resultados/ci-46966087619-antes-fallo-cc03e260.json) |
| [CI] run [46979181892](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46979181892), después | `64ca568f` | 175,2 s | `lista` | 1,2 s | **20/20 PASS**; los 5 jobs del workflow en verde | [json](resultados/ci-46979181892-despues.json) |
| [E] local, 4 CPU | `64ca568f` | 143,6 s | `lista` | 1,1 s | 20/20 PASS | [json](resultados/local-4cpu.json) |
| [E] local, 1 CPU (`taskset -c 0`) | `64ca568f` | 179,9 s | `lista` | 1,6 s | 20/20 PASS | [json](resultados/local-1cpu.json) |
| [E] local, 1 CPU compartida con un bucle ocupado | `64ca568f` | **357,3 s** | `lista` | 3,2 s | **20/20 PASS** (con el tope de 240 s habría fallado) | [json](resultados/local-1cpu-con-carga.json) |
| [E] local, atasco inyectado (`flush()` no resuelve) | `64ca568f` | 207,8 s | `atascada` en `grabando` 99,7 % («Grabando… 100 %») | 60,5 s | N.12 FAIL, detectado a los 60 s y no a los 480 s | [json](resultados/local-fallo-atasco.json) |
| [E] local, error inyectado (`flush()` rechaza) | `64ca568f` | 140,0 s | `error`: «Fallo inyectado en el codificador (QA)» | 1,1 s | N.12 FAIL en el acto | [json](resultados/local-fallo-error.json) |

**Notas sobre la evidencia:**
- En los dos casos inyectados, N.13 y N.14 también fallan en cascada, como corresponde: no hubo entrega.
- La inyección está en [herramientas/fallo-codificador-preload.cjs](herramientas/fallo-codificador-preload.cjs). Se carga con `node --require` y `QA_FALLO=atasco|error`, y solo existe en la prueba: no forma parte del producto ni del CI.
- La captura `v5-09-entregado.jpg` del run 46979181892 (artefacto `ft3d-8-e2-qa-64ca568f…`) muestra «Generar de nuevo» y las descargas, sin texto en chino. No se versiona en el árbol, siguiendo la política de evidencias multimedia.
- No se encontraron caracteres CJK en ningún JSON publicado.

**Entorno local:** Chromium 158.0.8127.36 (`/opt/pw-browsers/chromium`), 4 CPU, Node `node --test`, `QA_OUT` en un directorio temporal.

## 5. Límites

- La evidencia CI «después» es **una sola ejecución**, lanzada con `workflow_dispatch` sobre la rama propia, en un runner del grupo de ~175 s. El caso de más de 240 s está demostrado en local con carga, no en un runner de GitHub.
- En el entorno local, 1 CPU tardó ~180 s, no los ~242 s que midió el propietario. Por eso el caso de más de 240 s se reprodujo añadiendo carga.
- `codigoSha` en los resultados es el valor fijo por defecto del arnés (`QA_CODE_SHA`), no el SHA ejecutado. Las ejecuciones se identifican por run_id y head SHA (ya ocurría antes; no se toca el arnés).
- Una generación que avance de verdad pero tarde más de 480 s seguirá fallando por `limite`. Es intencionado: sería una regresión de rendimiento de más del doble.

## 6. Siguiente acción

El propietario decide si autoriza una PR de este commit a master.

La PR #335 (A0) no se modifica. Si se integra antes, su exam-novice podrá repetirse con esta prueba una vez fusionada, o bien la prueba puede incorporarse a su base cuando se autorice.
