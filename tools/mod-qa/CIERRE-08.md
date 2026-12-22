# CIERRE-08 · Arranque a 960 px y persistencia

> **Actualización del 22/12/2026** · Consulta el [estado contrastado con el código](CIERRE-13.md) y las [tareas de continuidad](CLAUDE-CONTINUIDAD.md). Los registros anteriores conservan el estado de su fecha.


40/40 arranques locales con Chromium a 960×600 y dos trabajadores. design-boot.cjs verifica demora, ausencia de montaje, interrupción de pdf-measurements-ui.js con identificación del fichero y recuperación, y arranque normal. 37 pruebas de persistencia y 41 de F0.2c/F0.3. No se reprodujo espontáneamente la interrupción. Su causa original sigue sin confirmarse y no se cambia el orden de scripts.
