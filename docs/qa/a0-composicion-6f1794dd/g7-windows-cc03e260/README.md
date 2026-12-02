# A0 · Verificación independiente en WebKit 26.6 para Windows

Candidata de [#335](https://github.com/Juanmaes83/floorplan-3d/pull/335) `cc03e260eb79557285249641eb8fec1ba831678e`, árbol `3cfed52ca93cb0f30ae8907ab1d2b8a738afdd05`, sobre `935189ce39be063b3108b9433678b83bd735c3d5`. El [expediente de Claude](../README.md) conserva el diagnóstico de Linux y los casos de reproducción.

## Resultado sobre la candidata

| Comprobación | Resultado |
| --- | --- |
| Escritores, 1440 × 900, tres ejecuciones naturales | **18/18** en [primera](escritura-desktop-1.tap), [segunda](escritura-desktop-2.tap) y [tercera](escritura-desktop-3.tap). Cero avisos de ResizeObserver. |
| Residuales, tres ejecuciones completas | **21/21** en [primera](residuales-1.tap), [segunda](residuales-2.tap) y [tercera](residuales-3.tap). Cero avisos. |
| Escritores, 390 × 844 emulado | **[18/18](escritura-movil.tap)**. Cero avisos. |
| Escritores F0.2b, hojas del cuerpo retrasadas 1,5 s | **[2/2](escritura-css-tarde.tap)**. Cero avisos. |
| Control con observador de PERLA de `08cac7af` y la prueba nueva | **[0/2, fallo esperado](control-observador-antiguo.tap)**. Reaparece el aviso tanto en el origen normal como en F0.2b. |

El gate acredita que una pestaña obsoleta no sobrescribe la última revisión válida y que R1-T05 recupera la identidad y los datos. El arranque bloqueado muestra el diálogo en ES y EN con el editor fuera de la vista. Las aserciones originales se ejecutaron con Node 24.14.1, Playwright 1.63.0 y un perfil persistente temporal por contexto, usando el selector versionado con `PW_BROWSER=webkit` y `WEBKIT_PERSISTENT_CONTEXTS=1`. La consulta de vídeo se ejecutó de forma nativa. El único cambio para el control negativo fue restaurar temporalmente `js/perla-editor-ui.js` desde `08cac7af` en la copia aislada y recuperar después el archivo de la candidata.

**Gate específico de WebKit Windows PASS.** La corrección elimina el aviso en el caso provocado y el control confirma el efecto de la lectura de maquetación del observador antiguo. Safari nativo queda NOT_RUN.

## Integración

La CI de `cc03e260` en #335 conserva el fallo anterior de N.12 en `exam-novice`. [Log](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46966087619/job/143767291139) · [Corrección N.12 en #337](https://github.com/Juanmaes83/floorplan-3d/pull/337).

`master` ya incluye NAV-3D en `0c676936`. Comprobé también la composición local de `cc03e260` con el árbol conjunto de la PR #337 (`d2315074`, incluye NAV-3D y N.12). El árbol de la composición es `271a1cb56ad97c9e3380d15d3408955c66136daa`, con **[39/39 en WebKit Windows](composicion-n12-a0-webkit.tap)** y **[13/13 de visita en Chromium Windows](composicion-n12-nav3d-chromium.tap)**. Esta evidencia acredita el árbol local de la composición.

El estado de integración de #335 sigue en HOLD hasta tener un SHA definitivo compuesto sobre la base efectiva, con su CI y autorización. F0, C-06 y la activación de A0 conservan sus propios pasos.
