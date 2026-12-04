# Ferrow · composición con master (#342) · relevo Codex 3, puntos 1–3

Rama `claude/sculpt-ferrow-composicion`.
- **Código:** `490df0d4b34552a4a97a1108350f5f85fa85fa10`, árbol `13fdf35647b1a21227d93dbba33f7eefcded7768`.
- **Base:** `5db27aea056dc6e98afe5e69bbf7585a53d902d5`, la composición revisada por Codex (Ferrow A·B·C con `master@8203d09b20cf757362a747f5b7ffb4bc3143533f`).
- **Este expediente:** solo añade documentos y registros; no cambia el código.

Datos: el proyecto de ejemplo de RUBIK (Dormitorio principal y Salón). La IA está simulada y no se hace ninguna petición externa. No hay datos catastrales ni reales.

## 1 · Pasada terminada en `5db27aea` ([`pruebas-5db27aea/`](pruebas-5db27aea/))

Chromium 1243 (Playwright, SwiftShader) y Node 22.23.5, sin `RENDER_TIME_SCALE`. Pruebas ejecutadas una tras otra, nunca en paralelo.

| Prueba | Resultado | Tiempo |
|---|---|---|
| `tests/c2-render-estancia.browser.test.cjs` con `--test-name-pattern="C2-C"` ([registro](pruebas-5db27aea/c2-render-estancia-C2-C.txt)) | **2/2**, código 0 | 609 s (C2-C original) + 692 s (variante con apertura) |
| `tests/presentation-maqueta-core.test.cjs` | 6/6 | 0 s |
| `tests/tour-video.browser.test.cjs` (Por paradas) | 6/6 | 462 s |
| `tests/c1-home-video-capitulos.browser.test.cjs` | 3/3 | 47 s |
| `tests/story-proposal.browser.test.cjs` | 4/4 | 16 s |
| `tests/proposal-options.browser.test.cjs` | 1/1 | 25 s |
| `tests/ft3d-8-delivery.browser.test.cjs` | 6/6 | 427 s |
| `tests/c1-video-cinematografico.browser.test.cjs` | 4/4 | 816 s |
| `tests/no-chinese-display.browser.test.cjs` | 7/7 | 37 s |

En total, **39/39 sin fallos** (9 archivos) ([resumen](pruebas-5db27aea/resumen.txt)). La variante con apertura grabó un MP4 real de 947 fotogramas a 30 fps (31 567 ms, 3 584 099 bytes) y comprobó lo siguiente:
- El capítulo de 0:00 es `{stop:'apertura', label:'De los dibujos a la maqueta', atMs:0}`.
- 0:00 + 1,2 s abre Render en «Vista general».
- Dormitorio principal y Salón, a +0,4 s de su marca, abren **su** estancia (`selected.label` y `stopId` del capítulo).
- Tras cada Render, el reproductor vuelve al mismo segundo (±0,05 s) con el foco en «Preparar entrega».
- Un solo diálogo abierto.
- Sin chino visible, sin errores de página ni de consola y sin peticiones externas.

Una primera tanda de la regresión no llegó a abrir Chromium: el script no exportaba `CHROME`. No fue un fallo del producto. Se repitió completa y es la que figura arriba.

Capturas de la variante: [0:00 → Render](capitulos-1-apertura-render.png) · [Dormitorio principal](capitulos-3-dormitorio-render.png) · [Salón](capitulos-4-salon-render.png) · [vuelta al reproductor](capitulos-vuelta-reproductor.png).

## 2 · Grabación Ferrow en archivos y particiones propios (`490df0d4`)

| Archivo | Partición (`historical`) | Contenido |
|---|---|---|
| `tests/ferrow-render-capitulos.browser.test.cjs` | `ferrow-render-capitulos` | La variante con apertura que antes estaba en C2-C. Si el navegador no ofrece H.264 en WebCodecs (`capabilities().h264`), queda **omitida** (`t.skip`). Con H.264, comprueba además que la aplicación lo ofrece (`FloorPlanPresentationFilm.disponible()`). Incluye la misma traza de diagnóstico que C2 (`qa-results/historical/c2-diagnostico-ferrow-capitulos.json`) |
| `tests/ferrow-apertura.browser.test.cjs` | `ferrow-apertura` | Las tres pruebas de la apertura que estaban en C1-C: opción y motivo, registro A/B, etapas, cancelar, movimiento reducido, sin H.264 y edificio. Las partes que necesitan H.264 dejan `OMITIDO sin H.264` en el TAP |

- `tests/c2-render-estancia.browser.test.cjs` y `tests/c1-video-cinematografico.browser.test.cjs` vuelven a ser **idénticos a `master@8203d09b`**: C2-C y C1-C originales, con sus aserciones.
- La guarda de cobertura da 232 archivos de navegador, 118 en el manifiesto y **0 sin cubrir**. `tests/browser-test-coverage.test.cjs` pasa 1/1.

Ejecución local sobre `490df0d4` ([`pruebas-490df0d4/`](pruebas-490df0d4/)):

| Prueba | Resultado | Tiempo |
|---|---|---|
| `tests/ferrow-apertura.browser.test.cjs` | 3/3 | 206 s |
| `tests/ferrow-render-capitulos.browser.test.cjs` | **1/1 con MP4 real** | 737 s |
| La misma con `FERROW_SIN_H264=1` (retira WebCodecs con `NO_H264` del kit de C2) | **0 pass · 1 skipped** («`# SKIP OMITIDO: este navegador no ofrece H.264 en WebCodecs…`») | 2 s |

### CI

`Consolidation regression` por `workflow_dispatch` sobre `490df0d4`, sin PR: [run 47408052782](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47408052782). Trabajos por intento en [`ci-47408052782/`](ci-47408052782/).

- **`guard` y los 22 shards `historical`: verdes.**
  - `ferrow-render-capitulos`: 2658 s, por debajo de los 3300 s por archivo.
  - `ferrow-apertura`: 710 s.
  - `render-estancia` (C2-C original): 2392 s.
  - `video-cine`: 1136 s.
- **`contract` (partición bloqueante): cancelado dos veces** por su límite de 45 minutos (2717 s y 2718 s), **sin ningún fallo**. Llegó a 258 y 260 «ok», respectivamente ([TAP del intento 1](ci-47408052782/contract-intento-1-tap.txt) · [intento 2](ci-47408052782/contract-intento-2-tap.txt)).
  - En #342 el mismo trabajo tardó 2364 s con 269 pruebas.
  - La composición añade a la partición bloqueante un archivo (`tests/proposal-options.browser.test.cjs`, 25 s en local) y dos pruebas de Ferrow B (unos 45 s en CI).
  - El resto del retraso se reparte: +3 a +7 s en muchas pruebas que la composición no toca.
  - Ese mismo día, dos ejecuciones de Codex en `codex/consolidacion-documental-mvp-20261203` también se cancelaron por límite (2718 s y 1807 s).
- **A/B local** ([`ab-local/`](ci-47408052782/ab-local/)). Se ejecutaron tres archivos bloqueantes que la composición no toca (`a0-browser-residuals`, `consolidacion-transversal` y `language-home-navigation`), alternando `master@8203d09b` y `490df0d4`, dos veces cada uno:
  - `master@8203d09b`: 232 s y 221 s.
  - `490df0d4`: 223 s y 219 s.
  - **No hay retraso atribuible a la composición.** La variación es del runner.
- No se ha cambiado el límite ni ninguna prueba. La decisión (subir `contract` a 60 minutos como `historical`, o partir la partición bloqueante) queda para el propietario o Codex. Más detalles en el [relevo](../../RELEVO-CLAUDE-3-2026-12-04.md).

## 3 · Python en el arnés del ZIP

`tests/proposal-options.browser.test.cjs` extrae el ZIP con `process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3')`, igual que `tests/browser.test.cjs`. Pasa 1/1 en local (Linux, `python3`). En Windows no se ha probado en esta sesión.

## Límites

- Probado en Chromium (Playwright, SwiftShader), escritorio 1440 y móvil emulado 390 × 844.
- Quedan pendientes Safari/iOS, Firefox y Android físicos.
- El recorte del vídeo cinematográfico en móvil **no** cambia en esta rama. Se corrige en el corte separado `claude/sculpt-ferrow-encuadre-movil`: código en `ac66fea5`, expediente en `c831fcc3` ([expediente](https://github.com/Juanmaes83/floorplan-3d/tree/c831fcc3d0011a39a44d51be607c1020f8004625/docs/qa/ferrow-entregar/claude/encuadre-movil)).
