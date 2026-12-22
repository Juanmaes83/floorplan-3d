# CIERRE-18 · Regresión final conjunta

**Estado: EN CURSO.** Este documento recoge lo ya ejecutado. No acredita todavía la batería completa.

## Alcance
Batería local de 525 archivos de prueba (`tools/mod-qa/bateria-local.sh todo`), sin GitHub Actions, sobre `7d0ae91d658da72c79a5040a8645d0c6e8d7c818`. Cada fallo se compara con `master` antes de decidir si es de la aplicación o de la prueba.

## Avance a las 21:02 UTC del 22/12/2026
364 archivos terminados · 2.788 comprobaciones superadas · 4 archivos con fallo, los cuatro resueltos.

| Archivo | Causa | ¿En `master`? | Solución |
|---|---|---|---|
| `presupuestar-analizar-estados.browser` | **Aplicación.** En Plan de obra, pulsar «Cerrar» mientras se guardaba la revisión dejaba un aviso falso de «cambios sin guardar» | Sí | `js/construction-plan-ui.js`: «Cerrar» espera al guardado. También «1 tareas» → «1 tarea» |
| `k4-room-type.browser` | Prueba: exigía ver contenido de un cajón cerrado, que desde QA-12 es inaccesible a propósito | No | Abre el cajón y exige que se vea |
| `op07-s6-dxf` | Prueba: QA-09 añade al DXF una nota por hueco | No | Quita las notas, vuelve a sellar y exige la **misma** huella de `master`: el dibujo no cambia ni un byte |
| `pdf-measurements.browser` | Prueba: pedía un PDF con la ventana ya imprimiendo | Sí | La prueba cuenta la impresión y genera el PDF ella |

Los 16 archivos que fallaban o agotaban su tiempo en la batería anterior se repiten en esta.

## Corregido durante el examen premium previo
Detalle en [QA-01](QA-01.md), [QA-02/03/04/12](QA-02-03-04-12.md), [QA-05/09](QA-05-09.md), [QA-06/10/11](QA-06-10-11.md), [QA-07](QA-07.md) y [QA-08](QA-08.md).

## Recorrido grabado
`tools/mod-qa/recorrido18.cjs` recorre 72 pasos en escritorio, móvil, móvil horizontal y tableta, con vídeo y capturas. La grabación existente es anterior a las correcciones del examen: se repetirá sobre el código definitivo.

## Falta para cerrar
1. Los 161 archivos restantes de la batería y repetir todo lo afectado por las correcciones.
2. Repetir el recorrido grabado y su revisión visual.
3. Fijar el SHA definitivo.
