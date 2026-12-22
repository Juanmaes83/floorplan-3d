# CIERRE-18 · Regresión final conjunta

**Estado: EN CURSO.** Este documento recoge lo ya ejecutado. No acredita todavía la batería completa.

## Alcance
Batería local de 525 archivos de prueba (`tools/mod-qa/bateria-local.sh todo`), sin GitHub Actions. Cada fallo se compara con `master` antes de decidir si es de la aplicación o de la prueba.

## Pasadas
1. **`7d0ae91d…`**: detenida al 90 % (483 de 525 archivos) para corregir lo encontrado; 475 en verde.
2. **`19d17eff…`**: los 50 archivos pendientes o fallidos. 42 en verde y 8 con fallo: 4 por falta de una dependencia en la máquina de pruebas, 3 corregidos y 1 igual que en `master`.
3. **Definitiva**: los 525 archivos sobre un único commit. En marcha.

## Fallos encontrados

| Archivo | Causa | ¿En `master`? | Solución |
|---|---|---|---|
| `presupuestar-analizar-estados.browser` | **Aplicación.** En Plan de obra, pulsar «Cerrar» mientras se guardaba la revisión dejaba un aviso falso de «cambios sin guardar» | Sí | `js/construction-plan-ui.js`: «Cerrar» espera al guardado. También «1 tareas» → «1 tarea» |
| `k4-room-type.browser` | Prueba: exigía ver contenido de un cajón cerrado, que desde QA-12 es inaccesible a propósito | No | Abre el cajón y exige que se vea |
| `op07-s6-dxf` | Prueba: QA-09 añade al DXF una nota por hueco | No | Quita las notas, vuelve a sellar y exige la **misma** huella de `master`: el dibujo no cambia ni un byte |
| `pdf-measurements.browser` | Prueba: pedía un PDF con la ventana ya imprimiendo | Sí | La prueba cuenta la impresión y genera el PDF ella |
| `wall-structure.browser` | **Aplicación, grave en móvil.** Al tocar un muro con «Modificar muros», el mismo toque confirmaba «Marcar retirada» sin que se viera la revisión (DIS-01 a 12) | No | `index.html`: la revisión se abre al terminar el toque |
| `presentation.browser` (cámara) | **Aplicación.** Girar el móvil dentro de Presentación perdía la vista 3D previa al salir | No | `index.html`: se devuelve la vista de la persona |
| `professional-workspace.browser` (exterior) | **Aplicación.** «Revisar exterior 3D» dejó de explicar por qué no hay cubierta (ANA-13) | No | `js/professional-workspace-ui.js`: vuelve el aviso |
| `ux07-integration-audit.browser` | **Aplicación, menor.** Con una distribución dañada, el comparador decía que «ya no está» | No | `comparar/comparar.js`: dice que está dañada y que no se ha modificado nada |
| `presentation.browser` (proyecto vacío, 4 tamaños) | Prueba: esperaba el proyecto vacío que el propietario pidió eliminar al cancelar | No | Crea el vacío a propósito |
| `professional-workspace.browser` (móvil), `ux03-wall-faces.browser` | Prueba: leía un cajón cerrado | No | Abre el cajón y exige que se vea |
| `rubik-mcp` (4 archivos) | Entorno: faltaba `npm ci` en `tools/rubik-mcp` | — | Instalada en la máquina de pruebas: 13 de 13 |
| `r03-clearance-in-rubik.browser` | Límite de 50 ms con la máquina cargada; pasa en la segunda pasada. Código sin cambios desde `master` | Pasa con margen escaso | Ninguna: no se relaja el límite |
| `visual-studio.browser` | La prueba exige 0,0 % de cambios fuera de la zona y mide 0,1 %; la tolerancia de la aplicación es 1 % | **Sí, igual** | **Sin resolver.** Código sin cambios desde `master`; no se relaja la exigencia |



## Corregido durante el examen premium previo
Detalle en [QA-01](QA-01.md), [QA-02/03/04/12](QA-02-03-04-12.md), [QA-05/09](QA-05-09.md), [QA-06/10/11](QA-06-10-11.md), [QA-07](QA-07.md) y [QA-08](QA-08.md).

## Recorrido grabado
`tools/mod-qa/recorrido18.cjs` recorre 72 pasos en escritorio, móvil, móvil horizontal y tableta, con vídeo y capturas. La grabación existente es anterior a las correcciones del examen: se repetirá sobre el código definitivo.

## Falta para cerrar
1. La pasada definitiva sobre un único commit.
2. Repetir el recorrido grabado y su revisión visual.
3. Fijar el SHA definitivo.
