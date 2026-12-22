# RUBIK · Estado de cierre verificado el 22/12/2026

Rama codex/cierre-01-10-6dd273d. Base 6744d990. Código auditado hasta 66c48883. La Preview #384 sigue en 6dd273d y excluye estos cambios. [Continuar con Claude Code](CLAUDE-CONTINUIDAD.md).

## Qué se puede reutilizar

Esta tabla actualiza los pendientes de los documentos históricos. Las pruebas anteriores se acreditan en sus respectivos informes y no se han vuelto a ejecutar salvo indicación expresa. La aprobación de una tarea no certifica su despliegue.

|Informe|Resultado acreditado|Límite|
|---|---|---|
|[01](CIERRE-01.md) y [02](CIERRE-02.md)|Inventario inicial y recuperación selectiva de ArchLang #380|Usar el nuevo inventario para decidir integraciones|
|[03](CIERRE-03.md)|Carpintería por unidad, longitud y superficie|Confirmación comercial explícita|
|[04](CIERRE-04.md)|Cortes XYZ en los seis sentidos y selección múltiple|Conservar pruebas de regresión|
|[05](CIERRE-05.md) y [12a](CIERRE-12a.md)|Volúmenes por capa, pendientes y curvas, 14 casos Manifold|No extrapolar a sólidos arbitrarios|
|[06](CIERRE-06.md) y [12b](CIERRE-12b.md)|Cinco exportaciones contrastadas con IfcOpenShell|La edición IFC se amplía abajo|
|[07](CIERRE-07.md) y [12](CIERRE-12.md)|Materiales #377 en laboratorio y 30 transiciones de visores en cinco tamaños|Falta decisión visual y validación física|
|[08](CIERRE-08.md) y [09](CIERRE-09.md)|Arranque a 960 px 40/40 y auditoría 80/80|Causa original del arranque sin confirmar|
|[10](CIERRE-10.md) y [11](CIERRE-11.md)|Corte e investigación de CI, ZIP portable y regresiones locales|342/348 en la tanda bloqueante y 14/14 en repetición selectiva. Falta CI completa del mismo SHA|

Home, Diseñar, Analizar, Presupuestar y Entregar están en el historial de #384. Mantener los informes HOME, DIS, ANA, PRE y ENT como referencia. No reabrir por menciones antiguas de pendientes.

## Evidencia nueva

- 90677702. js/plan-intake.js y js/plan-intake-ui.js recuperan perfiles compatibles, curvas cuadráticas, pendientes y huecos. Con WebIFC y el escritor OP-07 activo solo en laboratorio, tools/mod-qa/edit13.cjs verificó tres casos a 1440, 390 y 844 px, 9/9. Incluye editar el control de 1000 a 1100, exportar y reimportar. Regresión IFC de dos plantas y DXF en tres tamaños superada. El estado integrado conserva la protección 1.x. La edición avanzada 2.x aún requiere autorización de publicación y pruebas de compatibilidad. No se garantiza la conversión de cualquier IFC.
- tests/op07-s1-contract.test.cjs registra roofPlane y upperTriangles de 12a conservando la huella previa. Se corrigió el fallo de integridad. 99/99 en op07 sin navegador, plan-intake y mod-wall-layers.
- 66c48883. tools/mod-qa/rooms13.cjs compara relieve y rugosidad con el mismo color de catálogo y cámara. Pizarra, granito, terrazo y mármol en tres tamaños, 12/12 pares generados, 24 capturas. Revisión visual parcial de cuatro propuestas a 390 px. Solo laboratorio mediante interceptación local. El render publicado sigue intacto.

## Consolidación y auditoría

[586 referencias](CIERRE-13.csv) al corte de 6744d990, 577 puntas distintas. 270 nombres alcanzables desde master 74169a16 y otros 7 desde la candidata. 53 coinciden con cabeceras de PR fusionadas cuyo commit de integración está incluido. Otras 256 ramas se agrupan en 168 puntas para revisar. La candidata incluye master y #378, #379 y #381–384. No fusionar por antigüedad ni eliminar ramas por coincidencia de SHA.

[39 PR abiertas](13-PR.csv) contrastadas con el árbol de 66c48883 por ruta y SHA de objeto, 1321 entradas contando solapamientos. En #384 coinciden 356 y han evolucionado 16, sin rutas ausentes. Un cambio de nombre o una reimplementación exige inspección semántica. Los recuentos no certifican equivalencia funcional.

[Inventario Markdown](13-documentos.csv) y [referencias relativas por revisar](13-enlaces.csv). Análisis automático de enlaces locales y términos de estado, revisión específica de maestros, informes y código de cierre. Dos enlaces corregidos. No constituye revisión manual de cada frase, URL externa, ancla ni adjunto. Los recuentos de términos no son incidencias. Drive conserva el parche, registros, capturas, scripts de inventario y diferencias por ruta.
