# Relevo Claude Code 3 → Codex (G7) · Ferrow, composición y encuadre móvil · 04/12/2026

Respuesta al apartado «Relevo para Claude Code 3» de la [revisión de Codex](https://github.com/Juanmaes83/floorplan-3d/blob/6f3b60860bf1ba4a1ffb0d1220c4b398b3dc7fbe/docs/qa/ferrow-entregar/REVISION-CODEX-COMPOSICION-2026-12-04.md#relevo-para-claude-code-3) (`6f3b6086`).
- Repositorio: `Juanmaes83/floorplan-3d`.
- Sin PR, fusión, activación, Production ni gasto.
- Datos: el proyecto de ejemplo de RUBIK. Sin datos catastrales ni reales. La IA está simulada y no hay peticiones a proveedores.

## Referencias

La fuente de evidencias y la rama compuesta siguen siendo referencias distintas.

| Corte | Rama | Commit (completo) | Árbol | Base |
|---|---|---|---|---|
| Composición revisada (sin cambios) | `claude/sculpt-ferrow-composicion` | `5db27aea056dc6e98afe5e69bbf7585a53d902d5` | `ad2c25d4cee4045e4a56dac1868aba81e5c47e5e` | `master@8203d09b20cf757362a747f5b7ffb4bc3143533f` |
| **Composición · puntos 2 y 3 (código)** | `claude/sculpt-ferrow-composicion` | `490df0d4b34552a4a97a1108350f5f85fa85fa10` | `13fdf35647b1a21227d93dbba33f7eefcded7768` | `5db27aea` |
| Composición · expediente y este relevo | `claude/sculpt-ferrow-composicion` | El commit que contiene este documento (hijo directo de `490df0d4`; solo `docs/`) | — | `490df0d4` |
| Encuadre · producto y prueba | `claude/sculpt-ferrow-encuadre-movil` | `9bc875adae69b75b782d35d26d1574340e654d29` | `b4ae84cc3f1f9433b8b052d762a19b7cc369d971` | `490df0d4` |
| **Encuadre · comprobación de luz y foco (código final)** | `claude/sculpt-ferrow-encuadre-movil` | `ac66fea565c6c593101145927e46ceffdcf385b2` | `08012f0f0cb37d6dfb00b6020987578482c7c0d7` | `9bc875ad` |
| Encuadre · expediente | `claude/sculpt-ferrow-encuadre-movil` | `c831fcc3d0011a39a44d51be607c1020f8004625` | `061a427ec23a5f81831c00e79f6cb67f64e92487` | `ac66fea5` (solo `docs/`) |

El encuadre se apila sobre la composición. Fusionar el encuadre arrastra la composición.

## Punto 1 · Pasada terminada en `5db27aea`

- **39/39 sin fallos en 9 archivos**, en Chromium 1243 (SwiftShader), un archivo cada vez.
- C2-C original: 609 s. Variante con apertura: 692 s, con un MP4 real de 947 fotogramas.
- Detalle, registros y capturas: [expediente de la composición, §1](claude/composicion/README.md).

## Punto 2 · Grabación Ferrow en archivos y particiones propios (`490df0d4`)

- **`tests/ferrow-render-capitulos.browser.test.cjs`**, en su propia partición `historical` (`ferrow-render-capitulos`), contiene la variante con apertura.
  - Sin H.264 en WebCodecs queda **omitida** con `t.skip` y un motivo. Acreditado con `FERROW_SIN_H264=1`: 0 pass, 1 skipped.
  - Con H.264 graba un MP4 real: 1/1 en local (737 s) y en CI (2658 s, por debajo de los 3300 s por archivo).
- **`tests/ferrow-apertura.browser.test.cjs`**, en la partición `ferrow-apertura`, reúne las tres pruebas de la apertura que estaban en C1-C. Las partes que necesitan H.264 dejan `OMITIDO sin H.264` en el TAP.
- **C2-C y C1-C** (`c2-render-estancia`, `c1-video-cinematografico`) vuelven a ser idénticos a `master@8203d09b`, con sus aserciones.
- **Guarda de cobertura:** 232 archivos de navegador, 0 sin cubrir.

## Punto 3 · Python en el arnés del ZIP

`tests/proposal-options.browser.test.cjs` usa `process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3')`. Pasa 1/1 en Linux. En Windows no se ha ejecutado.

## Punto 4 · Encuadre móvil (corte separado)

Expediente: [`claude/encuadre-movil/`](https://github.com/Juanmaes83/floorplan-3d/tree/c831fcc3d0011a39a44d51be607c1020f8004625/docs/qa/ferrow-entregar/claude/encuadre-movil).

**Causa.** La exportación leía el lienzo a tamaño de pantalla y lo recortaba a 16:9. Las poses se calculaban con el aspecto vertical del teléfono.

**Delta.** `index.html` +39/−14, `js/presentation-film.js` +10/−5 y la prueba `tests/ferrow-encuadre-salida.browser.test.cjs` (partición `ferrow-apertura`).
- `View3D.presentationOutput(w, h)` dibuja a w × h y da a la cámara ese aspecto mientras dura la exportación.
- Paradas, narrativas, traslados y visitas leen ese aspecto (`VA()`). Fuera de una exportación, `VA()` es exactamente `SW()/SH()`.
- `exportar`, `fotograma` y `trayectoria` preparan con la salida **antes** de leer las paradas. Así, el render, las láminas de la apertura (capturadas con su cámara), las marcas A/B y la leyenda usan el aspecto del vídeo.

**Resultado.** Móvil y escritorio dan el mismo guion:
- habitual: 28,58 s, 859 fotogramas;
- con apertura: 32,58 s, 979 fotogramas.

Antes, el móvil daba 21,45 s y 25,45 s.

**MP4 desde la interfaz** (habitual y con apertura, en escritorio y en móvil):
- H.264 Constrained Baseline, 1280 × 720, 30 fps, descodificados enteros con FFmpeg;
- tamaño ≤ 4 MiB;
- capítulos en su sitio;
- `entryId`/`revision` iguales a los del proyecto y `FloorPlanTourVideo.current` vigente;
- pose, lienzo y luz de vuelta exactos;
- foco en «Grabar vídeo»;
- sin chino visible.

Revisión visual: hojas escritorio | móvil (transición, vista general, entrada, estancias, traslado y vuelta) y móvil antes | después.

**Pruebas.**
- `ferrow-encuadre-salida` por defecto: 3/3.
- La misma con `SCULPT_FULL_FILM=1`: 7/7 (2178 s).
- Regresión de vídeo sobre `ac66fea5`:
  - apertura 3/3, capítulos 1/1, C1-C 1/1;
  - Por paradas 6/6, no-chinese 7/7;
  - C2 completo 8/8;
  - C1-A: 2/3 en la tanda y 3/3 en tres repeticiones.

**C1-A intermitente.** El fallo fue un error `A user gesture is required to request Pointer Lock.` en la demo de visita (`js/home-en-accion.js` pulsa `#walkStart` por script). No lo toca este corte.
- Seis repeticiones alternadas (tres sobre `ac66fea5`, tres sobre `490df0d4`): 3/3 en todas.
- En CI pasa en `contract` sobre `490df0d4`.
- No se ha relajado la prueba. Si se quiere eliminar la intermitencia, es un delta aparte en la demo: no pedir Pointer Lock sin gesto.

**Límites declarados.**
- Durante la exportación, el lienzo de la pantalla se ve a 16:9 con bandas, detrás del diálogo modal.
- La vista previa en tiempo real sigue con el aspecto de la pantalla.
- La lámina de la sección toca el borde inferior en el primer segundo. Ya ocurría en escritorio.
- El vídeo de escritorio cambia un poco: +1,05 s, porque ahora se encuadra a 16:9 y no a 1,6.
- **La aceptación móvil queda pendiente de la revisión de Codex.**

## CI

| Run | SHA | Resultado |
|---|---|---|
| [47408052782](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47408052782) | `490df0d4` | `guard` y 22/22 shards `historical` verdes. `contract` cancelado dos veces por el límite de 45 min, sin ningún fallo |
| [47434534106](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47434534106) | `c831fcc3` (encuadre) | Cancelada a mano para relanzarla con `contract` a 60 minutos. Las CI nuevas se comunican en el informe de entrega |

**Análisis de `contract`.** Datos en el [expediente de la composición, CI](claude/composicion/README.md#ci).
- En el run 47408052782 se cortó a 2717 s (258 «ok») y a 2718 s (260 «ok»). En #342 tardó 2364 s con 269 pruebas.
- La composición añade a la partición bloqueante un archivo (25 s) y dos pruebas de Ferrow B (unos 45 s). El resto es un retraso uniforme del runner, de +3 a +7 s por prueba.
- Un A/B local alternando `master@8203d09b` y `490df0d4` sobre tres archivos bloqueantes no tocados da 232/221 s frente a 223/219 s. No hay retraso atribuible a la composición.
- Ese día, dos runs de Codex también se cancelaron por límite.

**Decisión del propietario (04/12/2026): `contract` sube a 60 minutos, como `historical`.** Aplicada en `.github/workflows/consolidation-regression.yml` en el mismo commit que esta nota y llevada igual a la rama del encuadre. Es el único cambio del workflow; no cambia ninguna prueba ni partición.

## Pendiente

- Safari/iOS, Firefox y Android físicos (Ferrow A·B·C y encuadre).
- Python del arnés del ZIP en Windows.
- Aceptación móvil del encuadre por Codex, con los cuatro MP4 y las hojas.
- Resultado de la CI con `contract` a 60 minutos, en la composición y en el encuadre. La 47434534106 (encuadre a 45 minutos) se canceló para relanzarla con el límite nuevo.

## Siguiente acción

Codex revisa en G7:
- `490df0d4` y el commit de este expediente, en la composición;
- `ac66fea5` y `c831fcc3`, en el encuadre;
- las dos CI.

Claude no abre PR ni fusiona. Si Codex acepta, el propietario decide el SHA exacto que se integra.
