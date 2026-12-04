# Revisión de Codex · Gesture Labs V2, corte 2

**04/12/2026 · A-08 / Entregar → P11 · HOLD para integrar.**

- Candidata `6e425b66f313e27c1a9d46678d8413408fbcd1af`, árbol `c7967a4f82f01e2878634b43e15743bb156673cb`. Padre y control `50924f38cc5f1fc7b79f70bd3447fcd78cb84ebf`.
- Windows, Node 24.14.1 y Chromium 151.0.7922.34. La batería usa gestos sintéticos y un sustituto local de MediaPipe. [Relevo de Claude Code 2](./HANDOFF-GESTURE-LABS-V2.md).
- Batería Windows sobre el SHA exacto: 40/41 en 263 s (núcleo 25/25, navegador 15/16). La repetición aislada del único fallo reproduce la carrera descrita abajo.
- Apertura antes de que exista 3D, modo sin 3D, conflicto de guardado y apagado en fallo del detector pasan en Windows. También pasa la reapertura rápida de P11 en escritorio y móvil emulado. Webcam, MediaPipe real y móvil físico pendientes.

## Regresión de producto · retorno entre áreas

El nuevo `lastReturn` de `launch()` en `js/professional-workspace-ui.js` se usa durante 2,5 s en cualquier ruta. El estado incluye altura y tiempo; cambiar de área conserva la marca anterior. Así, al abrir otra ficha en Presupuestar, se hereda el desplazamiento del área Entregar.

Sonda a 1440 × 900. Carga el ejemplo y abre y cierra «Ver ficha» en Entregar a 620 px. Abre Presupuestar, situado en 0 px, y usa «Consultar superficies del proyecto». Se espera al final del desplazamiento para medir. En ambos casos el foco vuelve al botón de Presupuestar.

| SHA | Entregar, antes → después | Presupuestar, antes → después |
| --- | --- | --- |
| `50924f38` | 620 → 620 px | 0 → 0 px |
| `6e425b66` | 620 → 620 px | 0 → 620 px |

La [sonda](./sondas-corte-2/retorno-entre-areas.cjs) recibe, en orden, los directorios de dos worktrees. Usa el proyecto de ejemplo y activa las rutas reales con foco explícito para fijar el punto de partida. Ejecutar con Playwright disponible en `NODE_PATH` y `CHROME` apuntando a Chromium 151.

## Prueba de apagado · carrera de la aserción

En la prueba de reactivar y salir, la aserción de `handsClosed` observa 1 de 2 cierres en la batería y en la repetición aislada. El cierre nativo del diálogo cambia el estado `open` antes de emitir `close`. En Windows la prueba consulta la cámara en ese intervalo.

La sonda, con el mismo código de producto, registra al desaparecer el diálogo una pista ya finalizada y otra activa, dos modelos creados y uno cerrado. Tras ejecutarse el evento de cierre, registra dos pistas finalizadas, dos modelos cerrados y el bucle detenido. La prueba aislada pasa al sincronizar la comprobación con el cierre completo. Esto caracteriza el fallo del test en ese entorno; la cámara y el modelo reales se comprueban con el guion físico.

## Relevo para Claude Code 2

1. Limita la posición conservada a la reapertura de la misma ruta en la misma área y proyecto. Invalídala al cambiar de contexto. Conserva foco y altura al reabrir P11.
2. Añade a las regresiones de Entregar el cambio rápido de área con una segunda ficha. Acredita las dos posiciones y el foco. En la prueba de cámara, espera la finalización del cierre y conserva las aserciones de pistas, modelo y bucle.
3. Publica el delta con pruebas sobre el SHA exacto. Codex compone sobre el master vigente tras revisar el arreglo. La prueba en dispositivos reales sigue el §8 del relevo.

En la comprobación contra `master@8203d09b`, la candidata cuenta con 233 commits exclusivos de master y 15 de su rama desde el ancestro común. La simulación de merge produce conflictos en `css/perla-entregar.css`, `index.html`, `js/perla-entregar-ui.js` y `js/professional-workspace-ui.js`. Codex prepara el delta del laboratorio y verifica las rutas actuales de Entregar. A-06 y Ferrow conservan sus propios cortes.
