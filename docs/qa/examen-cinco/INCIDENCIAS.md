# Incidencias del ensayo

> **Actualización 5/12/2026 · ensayo de aceptación sobre `d7eb1889` (#345).** EX-02 queda cerrada como límite de entorno: Chromium usa `download` cuando la locale del proceso es POSIX. Con `C.utf8` conserva el nombre acentuado y E4 da 27/27 en Linux, como los 27/27 de Codex en Chrome Windows. EX-01 y EX-03 se reproducen igual y vienen de master. Detalle en [`../aceptacion-piloto/345-d7eb1889/INCIDENCIAS.md`](../aceptacion-piloto/345-d7eb1889/INCIDENCIAS.md).

**Ensayo sobre `0cb5c683bf2e3f8ca587f22ab688a5159b9d1756`.** Entorno: Chromium 153.0.8010.12 (Playwright, SwiftShader) en Linux, Node 22.23.5.

- **Severidad:** bloqueante, alta, media o baja.
- **Clasificación:** defecto, entrada, límite de entorno o expectativa incorrecta.
- **Estado:** abierta, a confirmar o cerrada.

Las correcciones del propio arnés están en el [README](README.md#resultado-del-ensayo-sobre-0cb5c683) y no figuran aquí.

## Resumen

| ID | Caso · paso | Resumen | Severidad | Clasificación | Estado |
|---|---|---|---|---|---|
| [EX-01](#ex-01) | E3 · 3 (y E2) | Estancia válida sin `labelAt`: sin rótulo ni superficie en 2D | Baja | Defecto de tolerancia (a decidir) / entrada | Abierta |
| [EX-02](#ex-02) | E4 · 7 | La descarga JSON del edificio llega sin nombre ni extensión (`download`) | — | **Límite de entorno** (locale POSIX), ver [aceptación sobre `d7eb1889`](../aceptacion-piloto/345-d7eb1889/INCIDENCIAS.md#ex-02) | **Cerrada** |
| [EX-03](#ex-03) | E1–E5 · 3 y 5 | En ES, los rótulos 2D y 3D usan punto decimal y los paneles coma | Baja | Defecto de presentación | Abierta |

## EX-01

| Campo | Valor |
|---|---|
| Caso y paso | E3 · paso 3 (rótulos 2D). También E2: dormitorio principal cóncavo, en la entrada que produce `tests/helpers/irregular-home.cjs` |
| SHA y navegador | `0cb5c683` · Chromium 153.0.8010.12 |
| Esperado | Cada estancia que computa lleva su nombre y su superficie en el plano 2D: Dormitorio 9,60 m², Vestidor 4,00 m² |
| Real | «no rotulada». El plano dibuja las dos estancias sin nombre ni superficie. Analizar sí las suma: 55,70 m² |
| Ubicación | `index.html`, `renderLabels()`: `geometry.rooms.filter(r => r.at)`; `js/project-core.js`: `at` sale de `room.labelAt`, que en el esquema es opcional |
| Causa | La entrada no traía `labelAt`, que es opcional en `FloorPlanProjectV1`. RUBIK lo crea al dibujar (`tracing-core`, `plan-intake`), pero no lo calcula al importar |
| Impacto | Un archivo válido creado fuera de RUBIK (otra herramienta o una edición a mano) muestra estancias «mudas» en 2D, mientras Analizar y 3D sí las nombran. La veracidad se mantiene; la legibilidad no |
| Evidencia | [Antes](incidencias/EX-01/E3-antes-sin-labelAt.png) · [con `labelAt`](incidencias/EX-01/E3-con-labelAt.png) · [comprobaciones](incidencias/EX-01/E3-antes-comprobaciones.json) |
| Clasificación | **A decidir con Codex.** Si RUBIK debe aceptar cualquier JSON válido, es un defecto de tolerancia y la corrección mínima es calcular un punto interior al importar. Si no, es una entrada incompleta. El ensayo ya usa entradas con `labelAt`, como las que crea RUBIK |
| Estado | Abierta. No bloquea el examen |

## EX-02

| Campo | Valor |
|---|---|
| Caso y paso | E4 · paso 7 (**Proyecto → Descargar JSON** con un edificio de dos plantas) |
| SHA y navegador | `0cb5c683` · Chromium 153.0.8010.12 (headless de Playwright) |
| Esperado | Un archivo `*.json` con el nombre del edificio |
| Real | El navegador entrega `download`, sin extensión. El contenido es correcto: el edificio completo, igual a la entrada salvo dónde guarda las imágenes ([archivo](https://github.com/Juanmaes83/floorplan-3d/blob/082f736f44e030bff704aff61a61d653e848636b/docs/qa/examen-cinco/ensayo/0cb5c683/E4/download)) |
| Ubicación | `js/building-ui.js`: `fileName(b.name, 'json')` conserva las letras acentuadas (`\p{L}`) y produce `Casa-sintética-de-dos-plantas.json`. Los demás nombres de descarga de RUBIK ya son ASCII (`rubik-sota-casa-sintetica-…`) |
| Causa observada | Con una reproducción mínima ([script](incidencias/EX-02/reproducir-nombre-descarga.cjs) · [salida](incidencias/EX-02/salida-chromium.txt)), este Chromium descarta el atributo `download` si contiene caracteres no ASCII: «Casa-sintetica.json» llega intacto, pero «Casa-sintética.json» y «Salón.json» llegan como `download`. El enlace sí recibe el nombre correcto |
| Impacto | Si ocurre en un navegador real, quien exporta un edificio con nombre acentuado (lo habitual en español) recibe un archivo sin extensión que el sistema no sabe abrir. No afecta a los proyectos de una sola planta, cuyo nombre es ASCII |
| Evidencia | [comprobaciones de E4](https://github.com/Juanmaes83/floorplan-3d/blob/082f736f44e030bff704aff61a61d653e848636b/docs/qa/examen-cinco/ensayo/0cb5c683/E4/comprobaciones.json) · [vídeo](https://github.com/Juanmaes83/floorplan-3d/blob/082f736f44e030bff704aff61a61d653e848636b/docs/qa/examen-cinco/ensayo/0cb5c683/E4/E4-recorrido.webm) |
| Clasificación | **A confirmar.** Repetir en Chrome o Edge de escritorio en Windows (y en Safari) con un edificio llamado «Casa sintética». Si se reproduce, es un defecto y la corrección mínima es transliterar como el resto de nombres. Si no, es un límite del entorno headless |
| Estado | A confirmar |

## EX-03

| Campo | Valor |
|---|---|
| Caso y paso | Todos · paso 3 (2D) y paso 5 (3D) en ES |
| SHA y navegador | `0cb5c683` · Chromium 153.0.8010.12 |
| Esperado | En español, el mismo separador decimal en todo lo visible: 20,00 m² |
| Real | Rótulo 2D «20.00 m²» y rótulo 3D «9.3m²», frente a «9,28 m²» y «56,10 m²» en paneles, Analizar y el archivo del cliente |
| Ubicación | `index.html`, `renderLabels()`: `fmt(area(...))`. Rótulos 3D de estancia |
| Causa | Los rótulos del dibujo formatean con punto; los paneles usan el formato local |
| Impacto | Cosmético; las cifras coinciden. Una persona puede dudar si 20.00 y 20,00 son la misma medida en una entrega impresa o en una captura |
| Evidencia | [E1 2D](https://github.com/Juanmaes83/floorplan-3d/blob/082f736f44e030bff704aff61a61d653e848636b/docs/qa/examen-cinco/ensayo/0cb5c683/E1/01-importado-2d.png) · [E2 3D](https://github.com/Juanmaes83/floorplan-3d/blob/082f736f44e030bff704aff61a61d653e848636b/docs/qa/examen-cinco/ensayo/0cb5c683/E2/03-3d.png) |
| Clasificación | Defecto de presentación |
| Estado | Abierta. No bloquea el examen |
