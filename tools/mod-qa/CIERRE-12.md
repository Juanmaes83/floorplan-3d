# CIERRE-12 · Validación de visores y comparación de materiales

> **Actualización del 22/12/2026** · Consulta el [estado contrastado con el código](CIERRE-13.md) y las [tareas de continuidad](CLAUDE-CONTINUIDAD.md). Los registros anteriores conservan el estado de su fecha.


22/12/2026 · Rama codex/cierre-01-10-6dd273d. Base 9664224d. La Preview #384 permanece en 6dd273d. No contiene los avances posteriores.

## Resultados

- [Geometría](CIERRE-12a.md) · 0ffbf952. 14 comparaciones de volumen y 8 pruebas de capas.
- [Interoperabilidad](CIERRE-12b.md) · 9f760195. Cinco casos IFC4 con IfcOpenShell. DXF e IFC de dos plantas en tres perfiles. Pendiente reconstrucción nativa editable de curvas desde IFC y validación en otros lectores.
- Materiales · 11 pruebas de Node y Chromium en el laboratorio. tools/mod-qa/rooms12.cjs intercepta el módulo de renderizado solo en Playwright. Compara la misma habitación del ejemplo y la misma cámara tras terminar la transición a 3D en 1440 × 900, 390 × 844 y 844 × 390. En el dormitorio a 390 px la pizarra experimental pierde dibujo. Mantener el catálogo por defecto. Comparación en estancia de los otros tres materiales pendiente.
- Visores · mobile-viewers.cjs registró 10 aperturas, 8 cambios de controles y 8 giros. transversal.cjs completó 30 transiciones en cinco tamaños, incluidos 320 × 568 y 667 × 375. No se conectó un teléfono físico.

## Aceptación pendiente

Aplicar el [protocolo físico](TRANSVERSAL-VISORES.md) a la Preview preservada y repetir en la candidata final. Registrar por separado SHA, dispositivo, sistema, navegador, orientación, resultado y evidencia. Verificar también micrófono con permiso y rechazo, reproducción y descarga de archivos.

| Dispositivo | Preview 6dd273d | Candidata final |
|---|---|---|
| Safari iOS | Sin evidencia recibida | Pendiente |
| Chrome Android | Sin evidencia recibida | Pendiente |

Sigue pendiente la CI remota de [CIERRE-11](CIERRE-11.md). Sin integración, cambio de visibilidad ni promoción.
