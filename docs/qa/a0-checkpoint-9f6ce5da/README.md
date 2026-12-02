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

RESULTADO_CI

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

ESTADO_FINAL

## 5. Límites

- La evidencia de WebKit y Chromium en Windows es de Codex sobre el árbol local idéntico; no se ha repetido en este corte.
- Safari nativo sigue NOT_RUN, según la evidencia de Codex.
- La CI es la de GitHub Actions en Linux.
