# Decisiones de Juanma · 14/12/2026 (auditoría UI-UX)

Registro literal de las respuestas de Juanma, propietario de RUBIK SOTA, en la sesión de la auditoría del 14/12. Rama `claude/auditoria-uiux-1214`, PR borrador #378.

| # | Decisión | Alcance | Estado |
|---|---|---|---|
| 1 | **Apruebo el contenido de los 6 formularios del parte.** | Corte 7.1: la primera visita y su parte (`js/parte-ui.js` y `js/parte-core.js`). | Aprobado. Deja de ser contenido inicial pendiente de revisión. |
| 2 | **Apruebo el texto del gancho de marca de la Home.** | Corte 8: el gancho que dice qué marca firma los trabajos. | Aprobado. |
| 3 | **Autorizar por SHA: primero #376 y después #378, recompuesto sobre el nuevo master. Antes hace falta el dictamen de Codex (G7) sobre ese mismo SHA.** | Integración de la auditoría. #376 es la integración de Reformas B1–B8 de Codex, que ya contiene #356–#375 y #296. #378 va encima. | Orden de integración aprobado y **condicionado**. Antes de fusionar hacen falta, por este orden: (a) el dictamen G7 de Codex sobre el SHA exacto de #376; (b) la fusión de #376; (c) recomponer #378 sobre el nuevo master, repetir sus pruebas y obtener el G7 sobre ese SHA. Cada fusión se hace sobre el SHA dictaminado, sin promoción a Production, que exige una decisión aparte. **Nada fusionado a 14/12.** |
| 4 | **Apruebo Blueprint/Despiece premium (aceptación visual).** | Decisión reservada A-05 del Documento Maestro: «Aprobar Blueprint/Despiece premium». | Aceptación visual aprobada. Siguen abiertas las comprobaciones que el Maestro pone aparte, que no son visuales: impresión física A3, retorno y Capas en móvil físico, y rendimiento real. Hay que registrarla también en el Documento Maestro (#339, de Codex). |

## Qué cambia en los informes
- `CORTE-7-1-PARTE-MOVIL-CLAUDE.md`: el límite «falta revisarlo con Juanma» pasa a «aprobado el 14/12».
- `CORTE-8-MARCA-PREDETERMINADA-CLAUDE.md`: el texto del gancho queda aprobado.
- `PROMPT-CONTINUACION-CORTES-7-8.md`: las decisiones pendientes quedan registradas, y la siguiente acción es el G7 de #376.

## Lo que sigue pendiente
- Dictamen G7 de Codex sobre #376, luego sobre #378 recompuesto.
- Pruebas en iPhone/Safari y Android/Chrome físicos (nota de voz, cámara, umbral de luz y Blueprint/Despiece en móvil).
- Persistencia F0.2c/F0.3 (#274, #276–#279), examen de los cinco proyectos sobre un SHA consolidado y decisión de Production.
