# CIERRE-12b · IFC4 para curvas con pendiente y huecos

> **Actualización del 22/12/2026** · Consulta el [estado contrastado con el código](CIERRE-13.md) y las [tareas de continuidad](CLAUDE-CONTINUIDAD.md). Los registros anteriores conservan el estado de su fecha.


La exportación IFC4 usa mallas cerradas por estaciones y vínculos de hueco y relleno. Se conserva el perfil extruido para curvas de altura uniforme. El caso de puerta de 1 × 2 m en 200 mm reduce el volumen de 2,246820 a 1,846820 m³. Ventana de 1 × 1,2 m en curva uniforme, 2,256380 m³. IfcOpenShell 0.9.0.post1 verifica esquema y volúmenes en cinco casos. Se rechaza una ventana que sobrepasa el muro. Regresión inspect.cjs --real-ifc en servidor del checkout con verificación de fuente a 1440, 390 y 844 px. La lectura multinivel de la muestra es independiente de la exportación de curvas. Falta certificar su reconstrucción editable y compatibilidad en otros lectores.
