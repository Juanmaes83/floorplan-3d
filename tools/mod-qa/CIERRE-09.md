# CIERRE-09 · Regresión conjunta de las cuatro fases

> **Actualización del 22/12/2026** · Consulta el [estado contrastado con el código](CIERRE-13.md) y las [tareas de continuidad](CLAUDE-CONTINUIDAD.md). Los registros anteriores conservan el estado de su fecha.


22/12/2026 · Rama aislada sobre 6dd273d. Playwright y Chromium locales.

- Ejecutar con Node en modo --test --test-concurrency=2 sobre los diez archivos tests/auditoria-1214-*.browser.test.cjs. Resultado de matrix9.log de 80/80, sin omisiones.
- Recorridos adicionales en tr9 (30 transiciones), ana9 (45 accesos), ent9 (18 recorridos), dis9 (5 tamaños), pre9 y home9 (390, 844 y 1440 px). Verificación de aislamiento de plantas en levels9 y cortes XYZ del modelo externo IKEA en ext9. Son comprobaciones complementarias con posible solapamiento.
- Se añade la prueba de ruido al bloque obligatorio. node scripts/qa/check-browser-test-coverage.cjs contabiliza 274 archivos y cero sin clasificar. Es inventario, no ejecución de los 274.
- Se conserva el final original de la licencia de ArchLang con una regla específica de Git. git diff --check limpio.
- Pendientes Actions y aceptación física. Las pruebas locales no acreditan el comportamiento en un teléfono real.
