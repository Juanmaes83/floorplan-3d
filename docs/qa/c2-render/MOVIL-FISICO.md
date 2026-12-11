# Render por estancia · ruta de móvil físico

**Estado: NOT_RUN.** En este entorno no hay teléfono físico. La ruta queda preparada para que Codex o Juanma la ejecuten sobre la Preview del SHA de la PR #342. Las mismas acciones están automatizadas en Chromium emulado: C2-B (390 EN táctil) y C2-C (capítulo del reproductor). Ese resultado no sustituye a la prueba física.

| Dato | Valor |
|---|---|
| PR | [#342](https://github.com/Juanmaes83/floorplan-3d/pull/342), rama `claude/c2-render-por-estancia` |
| SHA de la Preview | `7c92b5d161627979c3d33200e5c83676c4ad9c6b` |
| Preview (acceso autenticado de Vercel) | <https://floorplan-3d-hyjzck087-juanma-espinosas-projects.vercel.app> |
| Datos | Vivienda de ejemplo («Probar el ejemplo»). Sin datos reales. **No confirmar el envío de Imagen con IA:** la Preview puede tener un proveedor real configurado y la prueba física no autoriza gasto. La IA se acredita con el proveedor simulado en C2-A, C2-F y C2-G |

Si la PR cambia de SHA, se usa la Preview de ese SHA: el comentario de Vercel en la PR enlaza la última.

## Pasos (vertical primero; repetir en horizontal)

1. Abrir la Preview en el teléfono, elegir **ES** y pulsar **Probar la vivienda de ejemplo** (o **Probar el ejemplo**).
2. **Entregar → Preparar presentación**. Marcar solo *Dormitorio principal* y *Salón* y pulsar **Iniciar presentación**.
3. En la barra de la Presentación, pulsar **Grabar vídeo**. Elegir **Cinematográfico** y **Grabar recorrido**. Esperar a que aparezca el reproductor; en un móvil puede tardar varios minutos.
4. Pulsar el capítulo **Dormitorio principal**. El vídeo salta al inicio del capítulo y el botón cambia a **Preparar entrega de esta estancia**. Dejar avanzar el vídeo unos segundos y **anotar el segundo exacto** en pausa.
5. Pulsar **Preparar entrega de esta estancia**. Se abre Render con *Dormitorio principal* elegida y visible en la fila de tarjetas.
6. **Revisar el encuadre.** La previa grande es la referencia de la salida. Ajustar con el gesto o los controles de encuadre y comprobar que la previa refleja el cambio.
7. **Capturar** y pulsar **Descargar PNG de entrega** y **Descargar vista limpia**. Abrir los dos en la galería del teléfono: la vista limpia debe coincidir con la previa del paso 6.
8. Elegir la salida **Escena para Blender** y pulsar **Descargar ZIP**. Comprobar que el teléfono lo guarda con el nombre que muestra Render y que la etiqueta dice «Estancia · Dormitorio principal».
9. Elegir la salida **Imagen con IA** y abrir su diálogo **sin enviar nada**. Comprobar que abrir no pide nada y que la imagen de partida es la misma vista limpia. Cerrar el diálogo sin marcar la casilla ni confirmar.
10. **Volver** (cerrar Render). Debe volver al reproductor en el mismo segundo anotado en el paso 4, con el foco en **Preparar entrega de esta estancia** y la Presentación aún activa.
11. **Control de vigencia.** Salir del reproductor y de la Presentación, mover un mueble del Dormitorio principal en el editor y volver a **Entregar → Render**. La tarjeta capturada antes debe decir «Cambió la revisión: vuelve a capturar» y no debe ofrecer las descargas anteriores. Capturar de nuevo y descargar: el archivo nuevo sale con la revisión nueva. La carrera durante la espera (cambio de revisión, proyecto o diálogo mientras se compone) no se reproduce a mano de forma fiable; la cubre C2-G.

## Qué anotar por dispositivo

| Campo | Ejemplo |
|---|---|
| Teléfono, sistema y navegador con versión | Pixel 7 · Android 15 · Chrome 1xx |
| Orientación | vertical / horizontal |
| Paso 3: ¿hay grabación cinematográfica? | Si no la hay, anotar el aviso y repetir desde el paso 2 con **Por paradas** o con la Presentación: en ese caso el paso 10 vuelve a la Presentación |
| Paso 4: segundo anotado · paso 10: segundo al volver | 12,4 s · 12,4 s |
| Pasos 7 y 8: archivos recibidos, tamaño y si abren | PNG 1600 × 900 abre; ZIP 2,1 MB |
| Paso 11: ¿descarga bloqueada con el aviso? | sí / no |
| Solapes, texto cortado, foco perdido o desplazamiento inesperado | capturas |
| Resultado | PASS / FAIL / NOT_RUN y motivo |

Safari en iOS sin H.264 en `MediaRecorder` enseña el botón de grabación deshabilitado con su motivo; la prueba sigue desde la Presentación (paso 2, **Preparar entrega de esta vista**). Así se cubre en WebKit emulado en X3.
