# A-08 · Gesture Labs V2 compuesto para revisión física

**04/12/2026 · Repositorio Juanmaes83/floorplan-3d.** Código revisado `f89a5a51db4bb2e29bba0f80e1b8e670ef0045f7`, árbol `5cd4aecaf0ce65d2c0bb826d7a3a16cee33cf04f`. Base `master@8203d09b20cf757362a747f5b7ffb4bc3143533f`. Fuente `claude/gesture-labs-v2@fb84b2ffcbfe18b2562565163a45842fac644b81`, árbol `3f50aef08c6aa4cbaf7d79dbb1c8605913598321`. [Handoff de Claude Code 2](https://github.com/Juanmaes83/floorplan-3d/blob/fb84b2ffcbfe18b2562565163a45842fac644b81/docs/qa/gesture-labs/v2/HANDOFF-GESTURE-LABS-V2.md).

## Composición

Se trasladó el laboratorio, P11, el giro del visor y el retorno por ruta, visita y proyecto sobre el `master` verificado. La composición conserva la ficha P10 y el catálogo, la navegación NAV‑3D y Render por estancia de #342. La cámara y el modelo se preparan cuando se solicita la cámara en P11; el laboratorio se carga con el parámetro exacto `?gesture-lab=1`. El caso de navegador se incorpora al manifiesto como partición `gesture-labs-v2`.

En Windows se reprodujo el caso pendiente de la barra nativa. Se abre «Ver ficha» en Entregar a 620 px, se cierra, se arrastra la barra y se reabre la misma ficha dentro de 2,5 s. Se espera a que se estabilicen el arrastre y el redibujado antes de medir.

| Código | Antes | Tras arrastrar | Al cerrar |
| --- | ---: | ---: | ---: |
| `fb84b2ff` | 620 px | 852 px | 620 px |
| `f89a5a51` (tres arrastres) | 620 px | 862 / 862 / 859 px | 862 / 862 / 859 px |

Si P11 se reabre mientras termina el cierre, se conserva su posición de origen aunque Entregar todavía se esté repintando. Cuando el cierre se ha completado y el área admite la altura original, la siguiente apertura usa la altura que muestra el navegador. La ruta se toma del propio botón para que la identidad del retorno sea estable con toque o ratón.

## Verificación

Windows, Node 24.14.1 y Chromium 151.0.7922.34. En las pruebas de gestos se usa entrada sintética y un sustituto local de MediaPipe.

- Fuente `fb84b2ff`: 4/4 dirigidas al cambio de área en escritorio y móvil, la liberación tras reactivar cámara y la recuperación tras el fallo del detector.
- Composición: batería de Gesture Labs V2 **43/43** (25 de núcleo y 18 de navegador en una ejecución; código de salida 0). La reapertura rápida pasa en escritorio y móvil emulado.
- Composición: 13/13 regresiones dirigidas (8 del espacio profesional a 1440 y 390, 4 comprobaciones de idioma y C2-B, Render por estancia en móvil EN con PNG y retorno).
- Activación: 3/3. Sin parámetro y con `?gesture-lab=10`, cero solicitudes del laboratorio y sin ficha P11. Con `?gesture-lab=1`, aparece P11 y la cámara sigue apagada. P10 y Render están presentes en los tres casos.
- `node scripts/qa/check-browser-test-coverage.cjs`: 230 archivos de navegador, 0 sin cubrir.

## Revisión física y CI

La revisión física se hace sobre una vista HTTPS de esta composición, con `?gesture-lab=1`. Desde Entregar → P11 → Preparar la presentación, seguir el [guion §8](https://github.com/Juanmaes83/floorplan-3d/blob/fb84b2ffcbfe18b2562565163a45842fac644b81/docs/qa/gesture-labs/v2/HANDOFF-GESTURE-LABS-V2.md#8--revisi%C3%B3n-f%C3%ADsica--pasos-para-juanma-y-codex) con webcam y cámara frontal del móvil en vertical y horizontal. Comprobar la respuesta con ambas manos, el cierre real de cámara y el retorno a P11. En Windows, repetir también el arrastre de la barra y el cambio rápido de área. La cámara física, MediaPipe real, móvil físico y el cierre de CI quedan pendientes.
