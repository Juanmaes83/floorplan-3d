# Generar y entregar la película desde RUBIK · primer corte

**Encargo:** [Documento Maestro #339 §5 «Generar y entregar la película desde RUBIK»](https://github.com/Juanmaes83/floorplan-3d/blob/48308d25e1b44987ccf7e17304483efdf89dafed/docs/ESTADO-MAESTRO-RUBIK-SOTA.md#generar-y-entregar-la-película-desde-rubik). Responsable: Claude Code 1. Rama propia `claude/pelicula-desde-rubik`.
**Base:** master `b7ed3e429cc3d16551cc87f4674e5359617e260b` (árbol `68db5e2f31afa6f0b2c3e57619fcb907332d8ed5`), que ya incluye Entregar AE y Paisaje urbano (#346, G7 de Codex) y «Del plano a la vivienda» (#347).
**Estado:** candidato para revisión. No hay fusión, activación, gasto ni servicio nuevo.

> **Proveedor simulado.** No existe todavía un servicio de rodaje ni almacén para películas grandes, y activarlos requiere la autorización de gasto del propietario. Este corte entrega el recorrido completo con un **proveedor simulado** que devuelve siempre el mismo MP4 de prueba (2560 × 1440, H.264 High, 25 s, 24 fps). Ese MP4 se hizo a partir del ejemplo sintético «Ver del mapa al 3D» y lleva grabada la franja «PROVEEDOR SIMULADO · no es el render». **La película no es el render del proyecto.** Lo demás es código de producto: estados, procedencia, recuperación, lectura del MP4 real, descarga y publicación en P7.

## 1. Qué puede hacer ahora el profesional

Ruta: **Entregar → Películas del proyecto (P12) → Elegir efecto → Desde el paisaje**.

| Paso | Qué ve y qué hace | Dónde está |
|---|---|---|
| Elegir efecto | Lo de siempre: requisitos, entorno urbano opcional, vista previa ligera y estimación. Con proveedor, la acción principal es **Generar película**. **Preparar el render en Blender…** pasa a acción técnica y sigue funcionando igual. | `js/pelicula-efectos-ui.js` (dos llamadas opcionales) |
| Generar película | El trabajo guarda proyecto, entrada, revisión (huella), efecto, perfil y entorno. Estado **Se prepara** (en cola → rodando con % → comprobando el archivo), barra de progreso, **Seguir trabajando** y **Cancelar rodaje**. | `js/pelicula-generar-ui.js` |
| Seguir trabajando, recargar o cambiar de proyecto | El rodaje sigue en el servicio. RUBIK vuelve a consultarlo al recargar. Si se abre otro proyecto, la película termina **en el proyecto que la pidió** y no aparece en el otro. Abierta desde otro proyecto, avisa de que es de otro proyecto o revisión y no se puede añadir a esa entrega. | `recover`, sondeo de todos los trabajos |
| Listo | RUBIK descarga el archivo y **lee su cabecera real** (`ftyp`/`moov`): códec, perfil, tamaño, duración, fps e índice delante. Solo da la película por lista si cumple el objetivo. Si no, el estado es **Requiere** y nombra qué falla (por ejemplo, «resolución 1280 × 720 (se pide 2560 × 1440)»). | `inspectMp4`, `validateOutput` |
| Ver película | Reproductor, ficha «MP4 · H.264 High · 2560 × 1440 · 25 s · 24 fps · 1,8 MB», **Descargar MP4** (el original íntegro, mismo SHA-256) y **Añadir a la entrega del cliente**. | |
| P7 · Entrega al cliente | Si pesa 4 MiB o menos, **Publicar enlace para el cliente** la incluye en lugar del vídeo del recorrido: primero la película y después la página, con caducidad y código de publicación como hoy. El cliente la abre sin cuenta de Vercel. Si pesa más, P12 y P7 dicen que «requiere la subida directa al almacén (pendiente de autorización)», y se publica sin película. | `js/share-link-ui.js` |
| Interrumpido | Motivo en palabras («El servicio de rodaje ya no reconoce este trabajo.», «Cancelaste el rodaje.», etc.) y **Volver a generar**. | `REASONS` |
| Ficha P12 en Entregar | Estado de la última película del proyecto abierto y **Ver película**. El panel PERLA de P12 lo refleja. | `mountCard` |

**Sin proveedor (hoy en Production), P12 queda exactamente igual:** no aparece «Generar película», no hay aviso y Blender sigue siendo la acción principal. Lo comprueba la primera prueba de `tests/pelicula-generar.browser.test.cjs`.

### Cómo activar el proveedor simulado en una Preview

Añade `?pelicula-proveedor=simulado` a la URL de la Preview del SHA, por ejemplo `https://<preview>/?pelicula-proveedor=simulado`. El rodaje simulado dura 15 s. El aviso amarillo «Proveedor simulado…» se ve en la ficha del efecto y en la película. En los orígenes de prueba (127.0.0.1 y localhost), las pruebas lo activan con `globalThis.RUBIK_PELICULA_PROVEEDOR`.

## 2. Archivos

| Archivo | Qué es |
|---|---|
| `js/pelicula-generar-core.js` | Núcleo puro (UMD): `TARGET`, `createJob`, `advance`, `settle`, `interrupt`, `recover`, `inspectMp4`, `validateOutput`, `deliveryCheck`, `isCurrent`, `fingerprint`, persistencia (`rubik-sota-peliculas-v1`, 24 trabajos como máximo). |
| `js/pelicula-proveedor-simulado.js` | Proveedor simulado. Contrato del proveedor: `{ id, simulated, submit(job) → {state, remoteId}, status(remoteId) → {state, progress, output}, cancel(remoteId) }`. |
| `js/pelicula-generar-ui.js` | Interfaz de P12 (acciones, vista de la película, ficha, sondeo, descarga, entrega). |
| `js/pelicula-efectos-ui.js` | Dos llamadas opcionales (`mountActions`, `mountCard`). |
| `js/share-link-ui.js` | P7 acepta la película añadida (≤ 4 MiB) y explica el límite. El vídeo del recorrido sigue igual cuando no hay película añadida. |
| `css/pelicula-efectos.css` | Aviso, estado y barra. |
| `assets/pelicula/simulado/desde-el-paisaje-simulado-2560x1440.mp4` | MP4 del proveedor simulado (1,8 MB). Derivado del ejemplo sintético ya publicado; sin lugar real. |
| `tests/pelicula-generar-core.test.cjs` | 11 pruebas de núcleo con los MP4 reales del repositorio. |
| `tests/pelicula-generar.browser.test.cjs` | 5 pruebas de navegador. Van en el grupo `pelicula-efectos` (historical) de `tests/regression-partitions.json`. |

## 3. Pruebas

Locales, Chromium de CI (Playwright 1.62.1):

- `tests/pelicula-generar-core.test.cjs`: **11/11**.
- `tests/pelicula-generar.browser.test.cjs`: **5/5**.
  1. Sin proveedor, P12 queda igual.
  2. Recorrido completo en escritorio y ES:
     - generar, seguir trabajando y **recargar a mitad**;
     - listo, con el panel P12 al día;
     - reproducir a 2560 × 1440 y 25 s;
     - descargar, con SHA-256 igual al original y cabecera válida;
     - añadir a la entrega;
     - publicar en P7 con las funciones reales `api/share.js` y `api/view.js` sobre un almacén Blob ficticio: se suben `mp4` y después `html`, y la película se sube entera;
     - abrir el enlace del cliente.
  3. Cambio de proyecto durante el rodaje (Villa Linde), película de **4,8 MB** (más de 4 MiB), P7 que avisa y publica sin película, interrupción por servicio que pierde el trabajo, volver a generar y cancelar.
  4. Móvil vertical 390 × 844 en ES.
  5. Móvil vertical 390 × 844 en EN, sin desbordes y sin texto en chino.
- Regresiones: ver §6.

Las capturas están en [`capturas/`](capturas/).

## 4. Propuesta técnica para el servicio real (requiere autorización del propietario)

**Rodaje en segundo plano.** El kit de Blender ya existe y está probado: `scripts/interop/blender-rodaje.py` y `blender-entorno.py`, el ZIP de «Escena para Blender» y el perfil `entrega1440` (2560 × 1440, 32 muestras). Falta ejecutarlo fuera del equipo del profesional.

- **Coste medido en CPU** ([corte del suelo PBR, §4](https://github.com/Juanmaes83/floorplan-3d/blob/459e6de9f678313ac0d0f0ca8d34e73744aeb8b6/docs/qa/pelicula-efectos/desde-el-paisaje/05-calidad-suelo/README.md)): unos 147 s por fotograma en el descenso con suelo PBR, es decir, **unas 25 h** para 600 fotogramas. En CPU no sirve como servicio.
- **Propuesta:** un trabajador con GPU (Blender headless con Cycles en OptiX o CUDA) en un proveedor de cómputo por horas. Funcionamiento:
  1. RUBIK sube el ZIP preparado (el mismo que hoy se descarga).
  2. El trabajador rueda la muestra y después la película, y codifica H.264 con `ffmpeg -movflags +faststart`.
  3. El trabajador deja el MP4 en el almacén y responde a `status(remoteId)`.

  El contrato del proveedor de este corte es el que tendría que cumplir. Antes de comprometer precio hay que medir un fotograma `entrega1440` en la GPU elegida. Cada película cuesta las horas de GPU que dure su render.
- **Almacén y P7 por encima de 4 MiB.** Hoy `api/share.js` recibe el archivo a través de una función de Vercel, cuyo cuerpo está limitado a unos 4,5 MB. Para las películas:
  - una función nueva emitiría un permiso de **subida directa del navegador a Vercel Blob** (subida de cliente), con el mismo código de publicación (`RUBIK_SHARE_TOKEN`), la misma caducidad (7, 30 o 90 días) y un tipo `video/mp4` con límite propio, por ejemplo 200 MB;
  - el resto del flujo P7 (registro, retirada y caducidad) no cambia.

  Coste: almacenamiento y transferencia de Blob según la tarifa vigente de la cuenta. No está en este corte.
- **Privacidad.** La película es privada hasta que el profesional publica el enlace. La lista de trabajos solo guarda la huella de la revisión (FNV de 64 bits), no el proyecto. El ZIP que se enviaría al trabajador contiene la escena, no el proyecto editable. El emplazamiento real y sus imágenes siguen las reglas de atribución y privacidad de «Desde el paisaje».
- **Límites conocidos.** Si el profesional borra el almacenamiento del navegador, la lista de películas se pierde. Con un servicio real, haría falta un índice en el servidor por cuenta. La ficha muestra la última película del proyecto; el historial completo queda para otro corte.

## 5. Probado · publicado · pendiente · bloqueado

| | |
|---|---|
| **Probado** (local) | Todo lo de §3 con el proveedor simulado. |
| **Publicado** | Esta rama, su SHA y la Preview (ver el relevo en la PR). |
| **Pendiente** | Que Codex repita el recorrido en la Preview del SHA con `?pelicula-proveedor=simulado`. Que Juanma valide la experiencia en un móvil físico. Comprobación completa en EN fuera de P12. |
| **Bloqueado (autorización y gasto)** | Rodaje real en GPU, subida directa por encima de 4 MiB y vídeo real de «Desde el paisaje» a 2560 × 1440 generado desde RUBIK. Los tiempos medidos de generación real dependen del servicio que se elija. |

## 6. Regresiones

Ejecutadas en local (Chromium 1243, Node 22) sobre el árbol de este commit, una suite cada vez:

| Suite | Resultado | Tiempo |
|---|---|---|
| `node --test tests/pelicula-generar-core.test.cjs tests/pelicula-efectos-core.test.cjs` | 18/18 | < 1 s |
| `tests/pelicula-generar.browser.test.cjs` (nueva) | 5/5 | 62 s |
| `tests/pelicula-efectos.browser.test.cjs` (P12 previo) | 4/4 | 54 s |
| `tests/pelicula-efectos-zip.browser.test.cjs` (ZIP para Blender) | 1/1 | 84 s |
| `tests/share-link.browser.test.cjs` (P7, enlace del cliente) | 1/1 | 54 s |
| `tests/no-chinese-display.browser.test.cjs` (guarda permanente, ES y EN) | 7/7 | 100 s |
| `tests/entregar-accesos.browser.test.cjs` (fichas PERLA de Entregar) | 5/5 | 67 s |
| `tests/browser-test-coverage.test.cjs` (partición de la suite nueva) | 1/1 | < 1 s |

La CI del SHA publicado se consulta en la PR. Las capturas de §3 se regeneran con `QA_SHOTS=<carpeta> node --test tests/pelicula-generar.browser.test.cjs`.

### Capturas

| | |
|---|---|
| [01 · Efecto y «Generar película»](capturas/01-efecto-generar-escritorio-es.png) | [02 · Se prepara (en segundo plano)](capturas/02-se-prepara-escritorio-es.png) |
| [03 · Listo · película comprobada](capturas/03-listo-escritorio-es.png) | [03a · Ficha P12 con la película lista](capturas/03a-ficha-p12-listo-escritorio-es.png) |
| [04 · Añadida a la entrega](capturas/04-en-la-entrega-escritorio-es.png) | [05 · Más de 4 MiB: P7 avisa y publica sin película](capturas/05-mas-de-4-mib-escritorio-es.png) |
| [06 · Interrumpido: el servicio perdió el trabajo](capturas/06-interrumpido-escritorio-es.png) | [07 · Móvil 390 × 844 · ES](capturas/07-efecto-movil-es.png) · [EN](capturas/07-efecto-movil-en.png) |
| [08 · Listo en móvil · ES](capturas/08-listo-movil-es.png) · [EN](capturas/08-listo-movil-en.png) | |

Revisadas una a una: ningún texto en chino visible (el selector `ES · EN · ZH` es la decisión del propietario). El botón flotante «Asistente» tapa el pie de los diálogos en escritorio; es un comportamiento previo del producto, fuera de este corte.
