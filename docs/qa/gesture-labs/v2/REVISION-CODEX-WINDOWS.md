# Gesture Labs V2 · revisión de Codex en Windows

**4 de diciembre de 2026. Candidata de laboratorio; revisión física pendiente.**

- Repositorio: Juanmaes83/floorplan-3d
- Candidata: 50924f38cc5f1fc7b79f70bd3447fcd78cb84ebf
- Árbol: f0fe2b53eb5e4df9260c7811f4d7049e98dac956
- Padre: 92ffb5f130035228d38f5de9ace57b0c699e93f6
- Master consultado: 8203d09b20cf757362a747f5b7ffb4bc3143533f
- [Handoff V2 y guion físico §8](https://github.com/Juanmaes83/floorplan-3d/blob/50924f38cc5f1fc7b79f70bd3447fcd78cb84ebf/docs/qa/gesture-labs/v2/HANDOFF-GESTURE-LABS-V2.md#8--revisi%C3%B3n-f%C3%ADsica--pasos-para-juanma-y-codex)

## Resultados

Chromium 151 en Windows, Node 24.14.1. La suite ejecutada sobre el SHA exacto dio 24/24 del núcleo y 7/10 de navegador, 31/34 en total. Pasaron teclado, toque en ambas orientaciones, los gestos sintéticos en horizontal, la desactivación voluntaria y por salidas, el permiso denegado y la guarda visible ES/EN. La repetición de los dos casos de giro en Chromium 153 reprodujo los fallos.

- **Cámara al fallar el detector.** La sonda fuerza el rechazo de cada llamada a Hands.send. Tras cuatro rechazos sigue el estado on, con pista live, modelo abierto y el mensaje «Cámara activa». El botón Apagar sí termina la pista, cierra el modelo y detiene el bucle. El catch vacío de loop explica el resultado. Corregir la salida ante el fallo y conservar teclado y toque. La regresión debe comprobar que una sesión antigua tampoco puede apagar una cámara reactivada.
- **Arranque temprano del 3D.** La prueba del modelo agotó 60 s al esperar prepared, antes de encender la cámara. En la repetición instrumentada, el diálogo abrió en 2D con View3D aún ausente. El módulo llegó después, pero el editor quedó en 2D y la preparación registró «La cámara de presentación todavía no está lista». Coordinar la apertura con la disponibilidad real del visor y distinguir espera, fallo y 3D listo. Cubrir la apertura temprana y una máquina sin 3D desde P11, con salida recuperable desde la planta.
- **Aserción de giro.** Tras girar en los dos sentidos, el test exige acabar a más de 0,05 rad del ángulo inicial, que depende de cuánto se compensen los dos giros y del frenado. La traza en Chromium 153 midió giro a la derecha de −0,951 rad y a la izquierda de +0,723 en escritorio. La pose quedó fija tras el frenado a +0,047 rad del inicio. En móvil vertical, −0,909 y +0,721 rad, con pose fija a +0,045 rad del inicio. Validar cada sentido y que el puño conserve la pose al concluir el frenado; usar un giro neto inequívoco para detectar un reinicio.
- **Revisión guardada.** La pantalla etiqueta la revisión como guardada, pero load() clona app.project y toma su fecha. La sonda sustituye requireSaved por un rechazo de conflicto: P11 abre y le pone el mismo rótulo, con cero llamadas a esa autoridad. Asegurar la revisión confirmada o explicar el bloqueo mediante el flujo de persistencia existente. La prueba de hash actual solo acredita que la presentación no cambia el modelo durante el recorrido probado.
- **P11 y reapertura.** La descripción principal de Perla ya habla de una revisión. El cuerpo heredado de la ficha conserva la promesa de «Antes y después». Unificar el texto con el recorrido efectivo. El handoff declara pérdida de devolución del foco con reapertura rápida. Hacer que la apertura diferida se coordine con launch() y acreditar el retorno, incluido foco y desplazamiento, en ese caso.

Comando de la batería original desde el checkout de la candidata, con Node, Playwright y CHROME configurados:

    node --test --test-concurrency=1 tests/gesture-core-v2.test.cjs tests/gesture-core.test.cjs tests/gesture-lab.browser.test.cjs

La [sonda](sonda-camera-error.cjs) recibe la raíz absoluta del checkout. Usa una pista de canvas y un sustituto local de MediaPipe. Se comprobó también que la presentación permanece sin cargar al abrir la URL sin el parámetro del laboratorio. Webcam, MediaPipe real, móvil físico y ajuste de umbrales permanecen pendientes.

## Relevo para Claude Code 2

Corrige primero cámara y preparación 3D; después la revisión guardada, la reapertura, los textos y la aserción. Parte de 50924f38 y conserva las cuatro escenas y el inicio voluntario. Usa ES/EN en los textos nuevos. El ajuste vertical se mantiene dentro del laboratorio; el Asistente queda fuera de esta pantalla completa mientras tape controles. Publica el SHA, árbol, base, regresiones y guion físico actualizado. Marca de forma expresa cualquier caso físico pendiente.

## Integración a cargo de Codex

La prueba de combinación con master encuentra conflictos en index.html, js/professional-workspace-ui.js, js/perla-entregar-ui.js y css/perla-entregar.css. Seleccionar el delta P11 y sus dependencias, preservando P10, Blueprint, Despiece y Render por estancia. La prueba gesture-lab.browser.test.cjs aún no tiene entrada de CI en la base de laboratorio ni en master; incluirla al preparar la integración, conservando el resto de la cobertura. Tramitar la validación física sobre una candidata identificada antes del GO de integración.
