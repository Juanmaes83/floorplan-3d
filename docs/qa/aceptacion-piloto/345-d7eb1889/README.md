# Ensayo de aceptación del piloto · #345 en `d7eb1889`

Qué puede hacer hoy el profesional, qué recibe su cliente y qué impide completar cada recorrido, medido sobre un único SHA.

- **No es una candidata ni cambia #345.** Esta rama de QA (`claude/qa-aceptacion-piloto-345`) añade evidencia, arnés y, en un commit aparte, una corrección para que Codex decida si la incorpora.
- Sin PR, fusión, activación, Production ni gasto. Datos sintéticos: las cinco entradas del examen, el proyecto de ejemplo de RUBIK y Villa Linde de ejemplo.

## SHA probado

| Qué | Valor |
|---|---|
| SHA probado | `d7eb18893d2283f8a2c44ff4d5f3b5b5c583f403`, cabeza de [#345](https://github.com/Juanmaes83/floorplan-3d/pull/345) (`codex/ferrow-entregar-integracion`), «Evitar que el cierre de Blender cancele una nueva exportación por estancia» |
| Árbol | `d45944fce032aa5c60b477bc14fc5d17d5de9918` |
| Base | `master@133c3a092af04a69e9b01a1f54c5224fe3e66707` |
| Preview | [floorplan-3d-q0eb0nyu8](https://floorplan-3d-q0eb0nyu8-juanma-espinosas-projects.vercel.app/), con estado Vercel `success` sobre este SHA. Comprobé que sirve `js/scene-export-ui.js` con `cancelSelection` |
| Arnés y fichas | `docs/qa/examen-cinco/` y `scripts/qa/examen-cinco/`, traídos sin cambios de `claude/qa-examen-cinco-proyectos@082f736f`. `construir.cjs --check`: «entradas y fichas al día» |
| Entorno | Linux, Chromium 153.0.8010.12 de Playwright (`chromium-1243`, SwiftShader, con H.264) y Node 22.23.5. Locale POSIX salvo donde se dice `C.utf8` |

Todo lo de este documento se midió con el código de producto de `d7eb1889`, salvo la carpeta [`con-ap01-bce1b1f8/`](con-ap01-bce1b1f8/resumen.txt).

| Commit de esta rama | Contenido |
|---|---|
| `0b0fc2a69fbe37ef3d0581246dd70506d9a1184b` (árbol `4d671cd9`) | Evidencia y arnés: solo `docs/` y `scripts/qa/`, sobre `d7eb1889`. El producto es idéntico a `d7eb1889` |
| `bce1b1f8a892cbe41e4fce316167c8dec9e39ba8` (árbol `58e1e58f`) | **Corrección de [AP-01](INCIDENCIAS.md#ap-01)** con su regresión: `js/pelicula-efectos-core.js`, `js/pelicula-efectos-ui.js` y dos pruebas. Separado para que Codex decida si lo incorpora |
| Commits posteriores | Solo `docs/`: esta actualización y el CI |

## Dictamen por recorrido

| Recorrido | Dictamen | Base |
|---|---|---|
| **E1 · planta regular** (inmobiliaria y decoración) | **Aprobado** en lo automatizado | 26/26 y 26/26 |
| **E2 · planta irregular girada** (arquitectura) | **Aprobado** en lo automatizado | 36/36 |
| **E3 · reforma parcial** (reformas) | **Aprobado** en lo automatizado | 28/28 |
| **E4 · dos plantas** (promotora) | **Aprobado** en lo automatizado. El único FAIL es [EX-02](INCIDENCIAS.md#ex-02), que es de entorno | 26/27 con locale POSIX; **27/27 con `C.utf8`**; 27/27 de Codex en Chrome Windows |
| **E5 · datos incompletos** (constructora) | **Aprobado** en lo automatizado | 25/25 |
| **Entregar → P11** Gesture Labs | **Aprobado** | sonda 24/24 × 2; prueba P11 desde la URL normal en verde |
| **Entregar → P12** «Del mapa al 3D» y ZIP | **Aprobado con una incidencia baja** ([AP-01](INCIDENCIAS.md#ap-01), corregida aparte) | sonda; `pelicula-efectos` 4/4; `pelicula-efectos-zip` 1/1 |
| **Entregar → P13** Villa Linde | **Aprobado** | sonda; `pelicula-efectos` 4/4 |
| **Entregar → T1** «Cerrar» tras descargar | **Aprobado**, incluida la corrección de `d7eb1889` | sonda; `scene-export` 8/8; `pelicula-efectos-zip` 1/1, con la regresión del cierre tardío que añadió `d7eb1889` |
| **Ferrow** apertura, Render ↔ capítulos, extras, hitos | **Aprobado** | `ferrow-apertura` 3/3 · `ferrow-render-capitulos` 1/1 · `proposal-options` 1/1 · `story-proposal` 4/4 · `ft3d-8-delivery` 6/6; los 4 MP4 aprobados, intactos y decodificados enteros |

«En lo automatizado» significa los pasos A de [`RECORRIDOS.md`](../../examen-cinco/RECORRIDOS.md) (1–10). Los pasos M por caso (11–17: deshacer/rehacer, Presentar en móvil, Render y vídeo con los proyectos E1–E5, cronograma, EN y vídeo narrado único) **no se ejecutaron sobre las cinco entradas** y constan como NOT_RUN. Render, vídeo y Presentar sí se probaron con el proyecto de ejemplo; se indica en cada fila.

## Matriz E1–E5 · profesional, cliente y bloqueos

| Caso · perfil | Qué puede hacer hoy el profesional | Qué recibe su cliente | Qué impide completar el recorrido |
|---|---|---|---|
| **E1** · inmobiliaria y decoración | Importar el JSON con el selector real; leer las 4 superficies en 2D como en la ficha; Analizar: 56,10 m², «Medidas orientativas», norte 0° y horas de sol; 3D con «Ir a» en las 4 estancias; reabrir idéntico; descargar el proyecto idéntico y trazable; BC3 legible (11 conceptos) | HTML sin conexión, abierto en un perfil móvil limpio: «Examen E1 · Piso regular» y 56,10 m², 0 peticiones, 0 errores, sin proyecto editable dentro y sin chino | **Nada bloquea.** EX-03 (punto decimal en rótulos 2D) y AP-02 (nombre genérico del JSON), cosméticos |
| **E2** · arquitectura | Igual, con 11 estancias que computan (±0,05 m²) y el dormitorio cóncavo; 84,09 m²; norte 120° **sin** horas de sol (no hay ubicación); BC3 con 15 conceptos | HTML sin conexión: nombre, 84,09 m², sin coordenadas inventadas | **Nada bloquea** |
| **E3** · reformas | Dormitorio 9,60 m² y vestidor 4,00 m²; 55,70 m²; BC3 con 12 conceptos **e incluye la demolición** | HTML sin conexión con 55,70 m² | **Nada bloquea.** Un JSON externo sin `labelAt` se vería sin rótulos ([EX-01](INCIDENCIAS.md#ex-01)); las entradas creadas por RUBIK sí los llevan |
| **E4** · promotora | Importar el ZIP de edificio (2 plantas); cada planta con sus estancias; 27,36 m² del edificio; reabrir en la misma planta; descargar el edificio igual a la entrada; BC3 de la **planta activa** (10 conceptos) | HTML sin conexión: «Casa sintética de dos plantas», 27,36 m², sin coordenadas | **Nada bloquea en un equipo con locale UTF‑8** (Windows, macOS, Linux de escritorio). Con locale POSIX el JSON llega como `download` ([EX-02](INCIDENCIAS.md#ex-02)). El BC3 es de una planta: hay que exportar una por planta |
| **E5** · constructora | Estancia principal y Habitación como en la ficha; 25,92 m²; escala pendiente → «orientativas»; sin norte, ubicación ni sol; reabrir y descargar idénticos; BC3 con 8 conceptos | HTML sin conexión que declara medidas orientativas, sin norte ni coordenadas | **Nada bloquea** |

### Entregar → Índice de la entrega

| Ficha | Qué hace hoy el profesional | Qué recibe el cliente | Qué lo impide |
|---|---|---|---|
| **P11** Presentación con gestos | Desde la URL normal (raíz, sin `?…`), Entregar → P11 abre Gesture Labs, que se carga bajo demanda, con la revisión guardada confirmada y **sin pedir la cámara** (0 llamadas a `getUserMedia`). «Volver a Entregar» devuelve el foco a P11 | La presentación en directo, en el equipo del profesional | Nada. La cámara es voluntaria y necesita HTTPS y permiso; en un dispositivo físico está NOT_RUN |
| **P12** Películas del proyecto | «Ver del mapa al 3D» reproduce el MP4 de ejemplo (25 s, 1280 × 720, H.264, decodificado entero con ffmpeg). «Preparar con mi proyecto» abre Desde el paisaje con el proyecto activo y explica lo que falta. Con Maqueta abierta, el ZIP para Blender **del proyecto activo** lleva el guion elegido y el GLB | El MP4 que el profesional renderice en Blender | Desde el paisaje exige emplazamiento (catastro, terreno y ortofoto reales): **NOT_RUN** aquí, por la política de no llamar a proveedores. El render en Blender también está NOT_RUN aquí (no hay Blender). AP-01: el motivo salía como «parcel» |
| **P13** Villa Linde | «Abrir copia del chalet» abre una **copia** de dos plantas en Entregar y conserva el proyecto anterior en la biblioteca | — (es un ejemplo) | Nada |
| **T1** Escena para Blender | «Preparar escena…» → ZIP con `scene.glb`, manifiesto, LEEME, scripts y lanzadores, abierto y listado. «Cerrar» tras descargar **devuelve el foco a la ficha T1**: en escritorio, a «Preparar escena…» del panel; en móvil, al selector de la ficha. No queda ninguna preparación pendiente. No hereda la película consumida en P12 | — (herramienta de trabajo) | Nada. El render con Blender está NOT_RUN aquí |

Capturas, listados de ZIP, vídeo y JSON de la sonda: [`indice-entregar/`](indice-entregar/). Sonda: [`scripts/qa/aceptacion-piloto/indice-entregar.cjs`](../../../../scripts/qa/aceptacion-piloto/indice-entregar.cjs).

## Ferrow

| Qué se pidió | Cómo se comprobó sobre `d7eb1889` | Resultado |
|---|---|---|
| **Apertura** «De los dibujos a la maqueta» | `ferrow-apertura` | **3/3** |
| **Retorno desde Render al mismo capítulo** | `ferrow-render-capitulos`. Graba el MP4 real con apertura (11,7 min en SwiftShader). «Dormitorio principal» y «Salón» abren Render de su estancia; al volver, el vídeo está en el mismo segundo (±0,05 s) y el foco en «Preparar entrega de esta vista» | **1/1** |
| **Extras con imagen y total** | `proposal-options`. El cliente activa y desactiva opciones; la imagen cambia a la de la opción, o se explica cuando no hay vista preparada; las partidas y el total con IVA se recalculan en cada paso; la vista previa es igual al ZIP sin red. Más `story-proposal` | **1/1** · **4/4** |
| **Hitos con vídeo y sin vídeo** | `ft3d-8-delivery`. Con vídeo, `#hitos[data-sync=video]` salta al momento de cada hito en el documento descargado y en el publicado simulado. Sin vídeo (390 × 844), `data-sync=none`, sin botones de salto y con la nota «Cronología del plan…» | **6/6** |
| **MP4 aprobados reutilizados** | Los cuatro de `docs/qa/ferrow-entregar/claude/cierre/mp4/` son idénticos en este árbol a `4e44dd93` (`git diff` vacío). ffprobe y ffmpeg los decodifican enteros ([salida](ferrow/mp4-ffprobe.txt)) | H.264 1280 × 720 30 fps: apertura 979 + 979 fotogramas; habitual 859 + 859; **0 errores** |

Los MP4 de Ferrow no se volvieron a rodar: se reutilizan los aprobados, como pide el encargo. La prueba de capítulos graba su propio vídeo de control en el navegador.


## Archivos abiertos

| Archivo | Cómo se abrió | Resultado |
|---|---|---|
| 5 + 1 JSON de proyecto descargados (E1, E1-interior, E2, E3, E5) | Comparados byte a byte con lo que había en pantalla y, en geometría, escala y emplazamiento, con la entrada | Idénticos ([comprobaciones por caso](../../examen-cinco/ensayo/d7eb1889/resultados.json)). Los archivos no se publican porque el modelo guardado conserva nombres de material en chino; quedan su tamaño y su huella en [`descargas-proyecto.txt`](../../examen-cinco/ensayo/d7eb1889/descargas-proyecto.txt) |
| JSON del edificio E4 | Comparado con `building.json` de la entrada | Igual, salvo dónde guarda el navegador las imágenes |
| 6 HTML para el cliente | En un contexto móvil limpio (390 × 844, táctil), por `file://` y sin red | 0 peticiones, 0 errores, nombre y superficie de la ficha, sin proyecto editable ni chino |
| 6 BC3 | Leídos con el códec FIEBDC-3 de RUBIK (`js/fiebdc3-codec.js`) | 8–15 conceptos; E3 incluye la demolición |
| ZIP de P12 y ZIP de T1 (escritorio y móvil) | Descomprimidos en Node; `manifest.json` y `rubik-pelicula-guion.json` leídos | GLB, manifiesto, scripts y lanzadores presentes; guion de Maqueta abierta · revisión en P12, ninguno en T1 ([listados](indice-entregar/)) |
| `desde-el-paisaje.mp4` (P12) | ffprobe y ffmpeg, decodificación completa; reproducido en el navegador | H.264 1280 × 720 · 24 fps · 600 fotogramas · 25 s · 0 errores; en el navegador avanza a 2,4 s en 2,5 s |
| 4 MP4 aprobados de Ferrow | ffprobe y ffmpeg, decodificación completa; idénticos a `4e44dd93` | Ver [Ferrow](#ferrow) |

## Navegadores y entornos

| Entorno | Estado |
|---|---|
| Chromium de Playwright en Linux (escritorio 1440 × 900 y móvil emulado 390 × 844) | **Ejecutado** |
| Chromium en Linux **con interfaz** (Xvfb) | Ejecutado solo para EX-02 |
| Chrome 158 en Windows | **No ejecutado aquí.** Se conserva el 27/27 de E4 de Codex sobre `082f736f` |
| Edge 158 en Windows | **No ejecutado aquí.** Se conserva la reproducción mínima de Codex: nombres acentuados intactos |
| WebKit de Playwright | **NOT_RUN.** No está instalado en este contenedor y no se reinstala Playwright. WebKit no equivale a Safari |
| Safari en macOS e iOS físicos | **NOT_RUN** |
| Firefox | **NOT_RUN** (no está instalado) |
| Android físico, y la Preview en un móvil físico | **NOT_RUN** |
| Blender (render de P12, T1 y Ferrow) | **NOT_RUN** (no hay Blender en el contenedor) |
| Proveedores reales (catastro, terreno, ortofoto, IA) | **NOT_RUN** por política: publicación simulada, sin llamadas reales |

## Incidencias

Detalle en [`INCIDENCIAS.md`](INCIDENCIAS.md).

- **AP-01, nueva y de #345.** En P12, las claves internas del emplazamiento («parcel») se mostraban tal cual. Está corregida, con su regresión, en un commit separado.
- **EX-02.** Cerrada como límite de entorno: la locale POSIX del contenedor.
- **EX-01 y EX-03.** Siguen abiertas, vienen de master y no bloquean.
- **AP-02.** Mejora: el nombre del JSON de una planta es genérico.

## Pruebas del repositorio sobre `d7eb1889`

Ejecución local, un archivo cada vez: Chromium 1243 y Node 22.23.5, sobre `d7eb1889`. [Resumen](pruebas/resumen.txt) y TAP de cada archivo en [`pruebas/`](pruebas/).

| Recorrido | Prueba | Resultado |
|---|---|---|
| T1 · «Cerrar» tras descargar (y C5 de la escena) | `scene-export` | **8/8** |
| P12 y P13 · Home y Entregar, ES/EN × escritorio/móvil | `pelicula-efectos` | **4/4** |
| P12 · ZIP de la revisión, incluido el cierre tardío de Blender (regresión de `d7eb1889`) | `pelicula-efectos-zip` | **1/1** |
| P11 · Gesture Labs | `gesture-lab` | **18/19 en la cola, 1/1 al repetir aislado.** La prueba de movimiento reducido agotó 60 s esperando a que el 3D se asentara mientras corrían a la vez el ensayo E1–E5 y la sonda. Aislada pasa ([salida](pruebas/gesture-lab-reducido-aislado.txt)), y `gesture-labs-v2` está en verde en el CI de este SHA |
| Entregar · jerarquía y navegación | `professional-workspace` | **17/17** |
| Ferrow | `ferrow-apertura` · `ferrow-render-capitulos` · `proposal-options` · `story-proposal` · `ft3d-8-delivery` | **3/3 · 1/1 · 1/1 · 4/4 · 6/6** |
| Render por estancia (C2-A…F) | `c2-render-estancia` | **8/8** |
| Idioma visible ES/EN | `no-chinese-display` | **7/7** |

**CI de #345 sobre `d7eb1889` (de Codex):** 36 workflows en verde. Las 123 comprobaciones dan 122 en verde y 1 omitida (`full-regression`). [Consolidation regression 47508910231](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47508910231) en verde.

**CI de esta rama sobre `8f16f4c9`** ([Consolidation regression 47515477246](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47515477246)), con la evidencia y el commit de AP-01 encima de `d7eb1889`:

| Intento | Resultado |
|---|---|
| 1 | **25 de 26 trabajos en verde**: `guard` y los 24 shards `historical`, incluidos `pelicula-efectos`, `ferrow-apertura`, `ferrow-render-capitulos`, `render-estancia` y `gesture-labs-v2`. `contract` se **canceló al agotar `timeout-minutes: 45`** (11:38:19 → 12:23:37), con 322 `ok` y **ningún `not ok`**. Iba en el subtest 248 del segundo bloque ([extracto](ci/contract-47515477246-intento1.txt)) |
| 2 (reintento solo de `contract`) | **Verde en 38 min 15 s**: 73/73 y 271/271, 0 fallos ([extracto](ci/contract-47515477246-intento2.txt)). Run completo: **success** |

La cancelación fue por la variación de duración del runner, no por un fallo. Sobre `d7eb1889`, el `contract` de Codex pasó en 41 min 50 s. El límite de 45 minutos se queda corto, pero cambiarlo es infraestructura de Codex, así que aquí no se toca.

## Cómo reproducir

```bash
git checkout claude/qa-aceptacion-piloto-345   # evidencia sobre d7eb1889
CHROME=/ruta/a/chrome node scripts/qa/examen-cinco/construir.cjs --check
CHROME=/ruta/a/chrome EXAMEN_OUT=/tmp/ensayo node --test --test-concurrency=1 scripts/qa/examen-cinco/ensayo.cjs
LANG=C.utf8 LC_ALL=C.utf8 CHROME=/ruta/a/chrome EXAMEN_CASOS=E4 EXAMEN_OUT=/tmp/e4 node --test scripts/qa/examen-cinco/ensayo.cjs
CHROME=/ruta/a/chrome node scripts/qa/aceptacion-piloto/indice-entregar.cjs /tmp/indice escritorio   # y «movil»
CHROME=/ruta/a/chrome node scripts/qa/aceptacion-piloto/ex01-ex03.cjs /tmp/ex
```

Las pruebas del navegador escriben en `qa-results/`. Esa carpeta se restaura después y no se publica.

## Siguiente acción

1. **Codex** decide si incorpora a #345 el commit de AP-01, [`bce1b1f8`](https://github.com/Juanmaes83/floorplan-3d/commit/bce1b1f8a892cbe41e4fce316167c8dec9e39ba8) (árbol `58e1e58f`). Es independiente de la evidencia y se aplica sobre `d7eb1889` sin conflictos. Verificación en [`con-ap01-bce1b1f8/`](con-ap01-bce1b1f8/resumen.txt). Toca cuatro archivos: `js/pelicula-efectos-core.js`, `js/pelicula-efectos-ui.js` y sus dos pruebas.
2. Cuando Ferrow y 09/13 compartan el árbol definitivo, Codex repite las comprobaciones afectadas: este ensayo, la sonda del índice y las pruebas de la tabla.
3. Quedan pendientes los pasos M del examen con las cinco entradas y los navegadores NOT_RUN: Safari/iOS, Android, Firefox, Windows sobre el árbol definitivo, y Blender.
