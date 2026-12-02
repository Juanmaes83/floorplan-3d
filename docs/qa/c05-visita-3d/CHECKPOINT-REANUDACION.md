# Checkpoint de reanudación · C-05 tras el G7 · 02/12/2026 (noche)

Estado contrastado en GitHub al empezar: master `6f1794dd59d454bc89887b2e14e34d4fc8f232ef` (C-01, C-02, C-02b, C-03 y C-04 integrados). #331 en borrador, HEAD auditado `f6a2a4d92a36c45b0be830f46bd0823226270e6e`, árbol `c2326dfd1b98f702c014d8b93381d69d86a75510`. No había procesos activos de C-05 (los activos eran de #332, de Codex). El Documento Maestro de referencia es v1.0.7 (#326, `3c993069`).

## C-05 · estado efectivo

- **No integrado.** Borrador en #331. Este corte corrige los cuatro hallazgos del G7 de Codex sobre `f6a2a4d9`; el detalle está en el [expediente](README.md#g7-de-codex-sobre-f6a2a4d9-cuatro-hallazgos-y-su-corrección).
- **Publicación:** una sola subida a `claude/c05-visita-3d` sobre `f6a2a4d9`. El SHA y el árbol se informan en #331 y en la entrega; este archivo viaja dentro de ese commit y no puede contener su propio hash.
- **Corrección de foco de la cabecera (`f6a2a4d9`):** se conserva sin cambios.
- **Pruebas locales** (Chromium 1234, Playwright 1.62.1, `RENDER_TIME_SCALE=3`):
  - casos G7: 0/4 con `f6a2a4d9`, 4/4 con la corrección;
  - `c05-visita-movil` 8/8 y `visita-3d-controles` 5/5;
  - regresión dirigida de 3 suites unitarias y 11 de navegador, en verde;
  - contrato de identidad: 9/10 con el núcleo de `f6a2a4d9`, 10/10 con la corrección.
- **Pendiente:**
  - la CI de #331 sobre el SHA publicado: `contract`, y `c05-visita-movil` y `visita-3d-controles` por separado en el shard `historical (visita-3d)`;
  - el nuevo G7 de Codex;
  - una nueva autorización expresa del propietario, porque la anterior cubre solo `f6a2a4d9`;
  - la revisión en el móvil físico (NOT_RUN), con la lista del expediente.
- **Observación previa, no corregida:** `#modes3d` visible con la tarjeta de entrada. Decisión del propietario: corregirla aparte o aceptarla.
- **Producción:** builds automáticos pausados. Este corte no despliega, no fusiona y no activa nada.

## Delta preparado para el Documento Maestro (#326)

Fila C-05, para cuando el propietario lo decida:

> C-05 · Visita 3D del cliente · #331 borrador. Tras el G7 sobre `f6a2a4d9` (HOLD por cuatro hallazgos: reentrada inmediata, Atrás durante la apertura, inclinación al retomar, identidad de la entrega), el corte corrige transiciones, encuadre e identidad en un único SHA con pruebas dirigidas que fallan en `f6a2a4d9` y pasan con la corrección. Pendiente: CI de ese SHA, nuevo G7 de Codex y autorización expresa del propietario. Móvil físico NOT_RUN. **No integrado.**

Solo se marcará «integrado» cuando pueda verificarse en master.

## A0 · preparación mientras corre la CI de C-05 (en lectura y en local)

- **#310:** `claude/a0-writer-fence-4cd3884` @ `2c7e77392a6137be2d1efb5674fd774385942e85`, sobre master `4cd3884f`. GitHub la marca con conflicto. **Nada de A0 está en master**: no existe `js/schema-epoch.js` ni `writersSeen`.
- **Deriva de master desde `4cd3884` en los archivos de A0:**
  - `tests/regression-partitions.json`: 25 commits;
  - `js/professional-workspace-ui.js`: 14;
  - `index.html`: 5;
  - `evolucion/index.html`: 2;
  - `js/app-shell.js`: 1.

  El núcleo de persistencia (`persistence-store.js`, `persistence-editor.js` y `local-images.js`) no ha cambiado en master.
- **Composición local** sobre `6f1794dd` (worktree propio, rama local `a0-sobre-6f1794dd-local`):
  - los 6 commits de #310 con `cherry-pick -x`; 13 archivos, +536/−23, igual que #310;
  - un único conflicto, en `js/professional-workspace-ui.js`: se conservan las líneas de master (título de «Mi estudio» y anclaje PERLA bajo la cabecera) y se aplica solo el cambio de A0, que lleva al fotograma siguiente lo que escribe el `ResizeObserver`;
  - el resto del delta es idéntico línea a línea al de #310.
- **Navegadores disponibles en este entorno** (Playwright 1.62.1): Chromium 1234, Firefox 153 y WebKit 26.5, este último tras instalar sus dependencias del sistema en el contenedor.
  - El kit de A0 (`tests/r02a/editor-kit.cjs`) lanza solo Chromium. Para las otras dos se usa una precarga de la sesión que elige el motor (`PW_BROWSER`) y fuerza el tamaño (`A0_VIEWPORT`) sin tocar las pruebas.
  - Criterio: P0-1 de la auditoría del 22/11, es decir, 2 pestañas, 1440×900 y 390×844, origen normal y F0.2b.
- **Siguiente acción exacta para A0:**
  1. Ejecutar la puerta de escritores en Chromium, Firefox y WebKit, a 1440×900 y 390×844, más los residuales por motor.
  2. Registrar los resultados.
  3. Publicar la composición y la evidencia en una rama propia autorizada, sin tocar #310.
  4. Si un motor falla, dejar la reproducción para Codex.
- **Gates que se mantienen:** F0 conserva su propia autorización. Los siete días de observación de F0.2c cuentan desde la activación de A0. C-06 sigue condicionado al cierre de A0.

## Frentes protegidos (sin cambios en este corte)

- **#332 PDF externo** (Codex, `codex/pdf-measurements-product`): fuera de C-05 y de A0. Codex lleva `contract` y el contraste de UX-08.
- **Pendientes que siguen con sus propios gates en el Documento Maestro:**
  - NAV-3D: destinos Waypoint y rutas desde la posición actual (fase 2);
  - Blueprint 3D y Despiece premium;
  - Blender y películas;
  - Gesture Labs V2;
  - GLB privados, importación avanzada e IA real.
- **Orden del MVP:** los renders largos (más de 20 s por efecto) van al final, y el examen de los cinco proyectos sobre una sola candidata es la última acción de aceptación.

## Reanudar

1. Leer este checkpoint y el expediente. Contrastar master, #331, #310 y #332 en GitHub.
2. C-05: leer la CI del SHA publicado (`contract` y el shard `historical (visita-3d)`) y entregar el resultado por hallazgo. No fusionar.
3. A0: si la composición local no está publicada, rehacerla sobre el master vigente (los 6 commits de #310 con `cherry-pick -x`; conflicto en `js/professional-workspace-ui.js` resuelto como arriba) y ejecutar la batería de los tres navegadores.
