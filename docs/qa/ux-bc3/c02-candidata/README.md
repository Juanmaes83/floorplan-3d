# C-02 · Candidata conjunta de #327: BC3, Asistente e identidad del ejemplo

**Decisión del propietario (01/12/2026).** Se incorpora a #327 la corrección de identidad de `90a72617`. El historial tras recargar forma parte de la aceptación de C-02. La fusión queda pendiente del G7 de Codex y de la autorización del propietario sobre el SHA final.

**Límite.** La corrección estabiliza la entrada para los cambios que se hagan a partir de ahora. Los historiales que ya quedaron huérfanos con identidades aleatorias anteriores quedan fuera de esta entrega.

## Recorrido BC3 con recarga normal

Prueba `tests/c02-bc3-recarga.browser.test.cjs`, bloqueante, con Playwright y Chromium:
- **Orígenes:** el proyecto de ejemplo recién abierto y una copia.
- **Modos:** sin sesión de persistencia, como la Preview y Production (`127.0.0.1`), y con sesión (`f0-2b.localhost`).
- **Recarga:** el usuario **no guarda a mano**. Se recarga tras 1 s, el tiempo del autoguardado de la sesión.

| Tras recargar | Ejemplo sin sesión | Copia sin sesión | Ejemplo con sesión | Copia con sesión |
|---|---|---|---|---|
| Mismo proyecto y misma entrada de biblioteca | PASS | PASS | PASS | PASS |
| Precio 42,75 €/m² | PASS | PASS | PASS | PASS |
| Importe 1.461,66 € sin IVA | PASS | PASS | PASS | PASS |
| Fuente Zona B, referencia ROBLE | PASS | PASS | PASS | PASS |
| Estado «sin revisar» | PASS | PASS | PASS | PASS |
| La misma entrada en «Historial de cambios de precio (1)» | PASS | PASS | PASS | PASS |
| **Sin la corrección de identidad** (`ae462f43`) | **FAIL** | PASS | PASS | PASS |

**Evidencia por recorrido:**
- vídeo: `<origen>-<modo>-recorrido.webm`;
- capturas tras recargar: `…-1-presupuesto-tras-recargar.png` y `…-2-historial-tras-recargar.png`.

## Se mantiene lo ya acreditado

| Criterio | Prueba | Evidencia |
|---|---|---|
| Cancelar deja intactos el presupuesto, el historial, la búsqueda y la referencia | `bc3-revision-humana` 2/2 (1440 y 390 px) | `r2-desglose-*.png` |
| ROBLE-UD queda bloqueada, con su explicación | `bc3-revision-humana` 2/2 | `r3-roble-ud-*.png` |
| ROBLE de Zona B aplica 42,75 €/m² y 1.461,66 € sin IVA, y lo confirmado es lo guardado | `bc3-comparar-aplicar` 2/2, `bc3-revision-humana` | `2-antes-de-confirmar.png`, `3-guardado.png`, `r4-…` |
| El Asistente en Presupuesto, a 1440 y 390 px, va en su propia fila a la derecha, su zona pulsable es el botón, abre el panel y no tapa ninguna casilla «Revisado» | `c02-asistente-presupuesto` 2/2 | `c02-asistente-presupuesto-1440.png`, `c02-asistente-presupuesto-390.png` |
| El Asistente está presente en toda la plataforma | `e2-comparativas` 14/14 | |

## Batería local sobre la candidata (Chromium, sin GPU)

**Navegador: 82/82.**

| Prueba | Resultado |
|---|---|
| `c02-bc3-recarga` | 4/4 |
| `c02-identidad-ejemplo` | 2/2 |
| `c02-asistente-presupuesto` | 2/2 |
| `bc3-revision-humana` | 2/2 |
| `bc3-comparar-aplicar` | 2/2 |
| `e2-comparativas` | 14/14 |
| `budget-ui` | 4/4 |
| `perla-dialog-assistant` | 2/2 |
| `cabecera-proyectos` | 2/2 |
| `h02-cabecera-economica` | 2/2 |
| `ux07-ent04-budget` | 3/3 |
| `persistence` | 21/21 |
| `project-identity` | 5/5 |
| `project-first` | 5/5 |
| `variants` | 4/4 |
| `no-chinese-display` | 7/7 |

**Unitarias: 64/64.** `library` 7/7, `bc3-budget` 3/3, `budget-core` 41/41, `construction-record-core` 7/7 y `project-identity` 6/6.

En la regresión de la propuesta se ejecutaron además otras 28 suites de navegador. Su único rojo es heredado y depende del entorno: R2 P16 a 1440 px, que también falla en master. Detalle en [`../../c02-identidad-ejemplo/README.md`](../../c02-identidad-ejemplo/README.md).

**CI:** las pruebas `c02-bc3-recarga`, `c02-identidad-ejemplo` y `c02-asistente-presupuesto` están en la partición **bloqueante** (`tests/regression-partitions.json`). La guarda informa de 0 pruebas sin cubrir. El resultado de la CI sobre el SHA final se registra en la PR y en el Documento Maestro.

**Observación fuera de alcance.** Viene de master y no la introduce este cambio: la tabla del presupuesto escribe el subtotal sin separador de miles («1461,66 €»), mientras que el diálogo de BC3 escribe «1.461,66 €».
