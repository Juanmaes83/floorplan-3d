# Corte 2 · Render por estancia · relevo

- **Encargo:** `ENCARGO-CLAUDE-CODE-2-ENTREGABLES-POR-ESTANCIA.md` (`89b521cb`) y su referencia anterior `5bda9361`.
- **Auditoría:** `AUDITORIA-C1-C2-VIDEO-RENDER-2026-12-03.md` (`be6e8820`).
- **Rama:** `claude/c2-render-estilos`. Incluye #340 (`8f1bf1a2`) por fusión; la base de master es `d4228d98`.
- **Estado:** candidata completa, con pruebas y evidencia en [README.md](README.md). Sin PR.

## Bloqueos de la auditoría y su corrección

| Bloqueo | Corrección | Prueba |
|---|---|---|
| **Identidad de la captura en la IA:** tras reencuadrar y volver a capturar, «Después» mostraba el resultado anterior | Cada captura tiene su id (`cap<n>-…`), que forma parte de la clave de la IA (`aiKey`). La comparación filtra por esa clave | C2-A; evidencia `c2-ev-3…5` |
| **Vigencia al enviar:** con el diálogo abierto, un cambio de muro enviaba la imagen anterior | El diálogo recibe `view.isCurrent()` con la identidad congelada: entrada, proyecto, planta, revisión y captura. Se comprueba antes de calcular la clave, antes del `fetch` y al recibir la respuesta. Hay errores `stale` y `stale-reply` | C2-F: cambio de revisión al enviar y en la respuesta, y cambio de proyecto. 0 peticiones al abrir |
| **Una cámara para todas las salidas:** PNG y ZIP derivaban | `presentationRestorePose` anula la inercia de OrbitControls. `goTo` restaura la pose confirmada y la comprueba. Todas las tomas usan `deliveryShot({frame:false})` | C2-A: pose medida en el clic de confirmación = PNG = `RUBIK_camera`. Evidencia: diferencia de 2,4 × 10⁻⁷ m |
| **Retorno en móvil:** la suspensión del visor no se restauraba a tiempo | `state.restoring` cubre el cierre hasta restaurar planta, vista, luz y suspensión. Después vuelve el foco | C2-B (`suspended:true`, foco en la tarjeta de Entregar) |
| **Cambio de proyecto** | Al cerrar se respeta la navegación nueva: ni foco ni vídeo del proyecto anterior. Solo se retiran la luz y el corte de la preparación | C2-F (`rubik:render-flow-restored` con `moved:true`) |
| **Banda del PNG en EN** | `FloorPlanDeliveryImage.content({lang})`. En ES no cambia nada | `delivery-image` 6/6; PNG EN en `archivos/` |
| **Asistente sobre el diálogo** | Render declara `[data-assistant-inline]` y el acceso va en flujo, sin sticky | C2-A y C2-B: ningún botón visible se solapa |
| **Opciones de luz** | Neutra y Cálida, las de la Presentación. «La del visor» solo aparece fuera de la Presentación. Una nota explica el alcance por salida y se avisa si falta el HDR, como en la Presentación | C2-A y C2-B (`#renderFlowLightScope`) |

Correcciones de prueba que pidió la auditoría:
- la clave de idioma real `rubik-sota-floorplan-lang`;
- esperar a que se actualice la etiqueta del capítulo;
- buscar las estancias por planta e ID (`state.cards[].roomId`).

## Siguiente paso

1. Cuando se fusione #340, componer **solo el delta de Render** sobre master. Entregar la PR en borrador con SHA, árbol, base, diff, comandos, resultados y enlaces de CI.
2. Codex repite G7 sobre ese SHA: CI `contract`, `project-first` y el shard `render-estancia`.
3. Cortes posteriores, cada uno con su alcance demostrado: clip independiente, Dibujo vivo, películas Blender, Blueprint, Despiece y Evolución.
