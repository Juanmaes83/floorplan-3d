# A0 · Checkpoint de la candidata integrada con master `ba25f6bd` (2026-12-02)

**Responsable:** Claude Code. **PR:** [#335](https://github.com/Juanmaes83/floorplan-3d/pull/335), que sigue en **borrador**. **Rama:** `claude/practical-hypatia-igsc3a`.

**Fuera de este encargo:** fusión, activación y Production. F0 y C‑06 conservan sus propios pasos.

## 1. Identificación

| Dato | Valor |
|---|---|
| Master efectivo | `ba25f6bd40edb322e37a6b8bb334c9cc4d4c4987`: QA · N.12 (#337), sobre NAV-3D (#336) |
| HEAD anterior de A0 | `cc03e260eb79557285249641eb8fec1ba831678e`, árbol `3cfed52ca93cb0f30ae8907ab1d2b8a738afdd05`, base `935189ce39be063b3108b9433678b83bd735c3d5` |
| **HEAD publicado de A0** | **`9f6ce5da7ed55e3e121f02488ff7e646a1c3a8e9`**: fusión sin conflictos con padres `cc03e260` y `ba25f6bd` |
| **Árbol** | **`271a1cb56ad97c9e3380d15d3408955c66136daa`**, idéntico al esperado |
| Base respecto a master | `ba25f6bd` (`merge-base` = master) |
| Publicación | Un único push (`cc03e26..9f6ce5d`), sin forzar |

## 2. Evidencia reutilizada (árbol idéntico)

El árbol coincide con la composición local que verificó Codex (`cc03e260` + árbol conjunto de #337), así que su evidencia se reutiliza sin repetir pruebas. Fuente: [g7-windows-cc03e260](https://github.com/Juanmaes83/floorplan-3d/blob/9923ef7ae837bb774eb56973528a5ba4f06f696c/docs/qa/a0-composicion-6f1794dd/g7-windows-cc03e260/README.md).

- [39/39 en WebKit Windows](https://github.com/Juanmaes83/floorplan-3d/blob/9923ef7ae837bb774eb56973528a5ba4f06f696c/docs/qa/a0-composicion-6f1794dd/g7-windows-cc03e260/composicion-n12-a0-webkit.tap)
- [13/13 de visita en Chromium Windows](https://github.com/Juanmaes83/floorplan-3d/blob/9923ef7ae837bb774eb56973528a5ba4f06f696c/docs/qa/a0-composicion-6f1794dd/g7-windows-cc03e260/composicion-n12-nav3d-chromium.tap)

**Delta:** ninguno. No hay pruebas afectadas que repetir.

## 3. CI sobre `9f6ce5da` [CI]

Intento 1: **34/35 workflows en success**. El restante, «Consolidation regression» (run [46991214584](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46991214584)), quedó **cancelled**: su job `contract` alcanzó `timeout-minutes: 45`. Los demás jobs de ese workflow (guard y los 15 `historical`) quedaron en success.

### contract · causa del corte

| Ejecución | Pruebas | Duración del job | Resultado |
|---|---|---|---|
| A0 `cc03e260` ([job](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46966087935/job/143767291334)) | 266/266 navegador | 42 min 54 s | success |
| A0 `9f6ce5da`, intento 1 ([job](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46991214584/job/143858404848)) | 255 `ok`, **0 `not ok`**, 9 sin ejecutar | 45 min 16 s | **cancelled por timeout** |
| Referencias del mismo día | #337 33:33 · #334 36:50 · #336 37:00 · #333 41:23 | — | success |

- **No es un fallo de prueba.** El job seguía avanzando: la prueba 255 terminó a las 23:49:51 y el corte llegó a las 23:49:58.
- **Runner más lento.** Las mismas pruebas tardaron un **18 % más** que en `cc03e260` (37,2 → 43,9 min de suma de duraciones). Al cortar quedaban ~1,4 min de pruebas, ~1,7 min a ese ritmo.
- **Master no cambia la partición.** La partición `blocking` es la misma en `cc03e260` y `9f6ce5da` (57 archivos), y master `ba25f6bd` no modifica ninguno de esos archivos.
- **A0 sí la amplía, y eso es estructural.** A0 añade dos archivos a la partición (`tests/a0-browser-residuals.browser.test.cjs` y `tests/a0-writer-fence.browser.test.cjs`, vía `tests/regression-partitions.json`): 39 pruebas, de 3,5 a 4,4 min. Con ellos `contract` ronda los 43 min en un runner normal, con **~2 min de margen** sobre su límite de 45. Un runner lento lo supera.

**Actuación.** Se relanzó solo el job cancelado (`rerun-failed-jobs`, intento 2) sobre el mismo commit y árbol. Es un relanzamiento sin nueva publicación, para obtener el veredicto de `contract` sobre `271a1cb5`.

**Corrección estructural pendiente de decisión.** Requiere una segunda publicación y tocar CI compartida, así que no se aplica en este encargo, que pide publicar una sola vez y coordinar la CI con Codex. Hay dos opciones:

1. Subir `timeout-minutes` de `contract` de 45 a 60 en `.github/workflows/consolidation-regression.yml`. No rebaja ninguna aserción.
2. Mover las dos suites A0 a una partición o job propio de `tests/regression-partitions.json`, sin sacarlas del gate.

**Intento 2** ([job](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46991214584/job/143884359208)): **success**. 266/266 pruebas, 0 fallos, 0 canceladas; job de 39 min 36 s (de 23:52:33 a 00:32:09 UTC).

**CI final sobre `9f6ce5da`:**
- **35/35 workflows en success.**
- Check runs: 108 en success y 1 `skipped` (`full-regression`), que se omite por diseño en las PR, igual que en `cc03e260`.
- #335 sigue en borrador, con `mergeable_state: clean`.

### exam-novice · N.12

| Dato | Valor |
|---|---|
| Job | [exam-novice](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46991214703/job/143858406702) (run 46991214703): **success** |
| V5 | 20/20 PASS, con N.12 **PASS** |
| Generación | 229,0 s, resultado `lista`, máximo sin avance 1,8 s |
| Margen | Runner del grupo lento: con la espera fija anterior de 240 s habría quedado a 11 s del corte |
| HTML descargado | `v5-entrega-rubik-sota-evolucion-mi-distribucion-3667adc3.html`, 4 481 752 bytes, SHA-256 `fd9aa9d4126c65e21bae19d44150e94e11e53010a74a8fcda590d68cebe3c05a` |
| Contenido del HTML | Vídeo MP4 incrustado; 0 caracteres CJK en el texto |
| Captura `v5-09-entregado.jpg` | Muestra «Generar de nuevo» y las descargas, sin chino |
| Artefacto | `ft3d-8-e2-qa-4d5fea51…`; el SHA es el commit de prueba de fusión que GitHub genera para la PR |

La captura y el HTML no se versionan en el árbol, siguiendo la política de evidencias multimedia.

### Rojo anterior

El `exam-novice` rojo de `cc03e260` (run 46966087619) correspondía a la composición previa, que aún usaba la espera fija de 240 s: generó la entrega en 240,5 s y se quedó en «Grabando… 100 %». Queda resuelto por #337, sin cambios en A0.

## 4. Estado y siguiente acción

**A0 está listo para el dictamen de Codex y la autorización de Juanma.**

- **Candidata:** `9f6ce5da7ed55e3e121f02488ff7e646a1c3a8e9`, árbol `271a1cb56ad97c9e3380d15d3408955c66136daa`, sobre master `ba25f6bd40edb322e37a6b8bb334c9cc4d4c4987`.
- **CI:** verde completa.
- **Evidencia de Windows:** de Codex, reutilizada sobre el mismo árbol.
- **exam-novice:** N.12 en PASS, con el HTML descargado.
- **contract:** en PASS.

**Aviso para el dictamen.** `contract` tiene un margen de unos 2 min sobre su límite de 45 cuando incluye las suites A0. Un runner lento puede volver a cortarlo sin que falle ninguna prueba. Se propone decidir, antes o después de integrar, una de las dos correcciones estructurales de §3. Esa decisión corresponde al propietario y a Codex, porque toca CI compartida.

**Fuera de este encargo:** fusión, activación y Production. F0 y C‑06 conservan sus propios pasos.

## 5. Límites

- La evidencia de WebKit y Chromium en Windows es de Codex sobre el árbol local idéntico; no se ha repetido en este corte.
- Safari nativo sigue NOT_RUN, según la evidencia de Codex.
- La CI es la de GitHub Actions en Linux.
