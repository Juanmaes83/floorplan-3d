# Auditoría UI-UX 14/12/2026 · Corte 6 · Nota de voz (punto 8) (Claude Code)

Rama `claude/auditoria-uiux-1214` · PR borrador #378 · base `900a6d32e749e7e7962efdb887130d092f5af883` (corte 5 cerrado).

## Punto de partida

La nota de visita (`js/site-visit-notes.js`, `create()`) grababa con `MediaRecorder` en un único botón «Grabar voz / Detener». Problemas:
- Mientras grababa solo decía «Grabando voz…», sin tiempo.
- Al parar aparecía el reproductor nativo y «Quitar audio». No había Escuchar, Repetir, Guardar ni Compartir propios.
- Cualquier fallo daba el mismo mensaje («No se pudo grabar. Adjunta un audio o escribe.»). No distinguía permiso, dispositivo, formato o grabación.
- La ficha de inventario con fotos solo permitía **adjuntar** un archivo de audio; no se podía grabar.
- Al guardar la nota no se confirmaba nada: la pantalla volvía al resumen.
- La página que recibe el cliente (P7) mostraba el campo de audio nativo del navegador («Choose File / No file chosen» en el idioma del sistema). Venía apuntado desde el corte 2.

## Cambios

| Archivo | Cambio |
|---|---|
| `js/voice-note-recorder.js` (nuevo) | Componente único `RubikVoiceRecorder.mount()` para la nota y la ficha. **Flujo Grabar → Parar → Escuchar/Pausar → Repetir, Guardar o Compartir**, con «Quitar audio». **Estado y tiempo a la vista**: «Grabando voz… 0:07» con punto rojo, «Grabación lista · 0:12 · escúchala antes de guardar»; `role=status`, `aria-live=polite`. **Diagnóstico por tipo**: permiso, dispositivo (no está, desconectado, en uso, se corta), formato (sin `MediaRecorder` o formato no reproducible) y grabación (vacía, interrumpida o de más de 10 MB). Cada mensaje dice qué hacer y termina con «El texto, las fotos y el resto del formulario se conservan.». **Compartir** usa el menú del sistema con el archivo y, si no existe, lo descarga con un nombre claro (`RUBIK-nota-de-voz.webm`). Libera el micrófono al parar, al fallar y al cerrar. Formatos preferidos: webm/opus, webm, mp4 y ogg. |
| `js/site-visit-notes.js` | La nota usa el componente. Se mantienen `#svRecord`, «Adjuntar audio», la validación de archivos (límite y WAV PCM) y «Grabación no disponible» si el navegador no graba. Mientras graba, «Guardar nota» y «Adjuntar audio» quedan bloqueados. El audio adjuntado entra en el mismo flujo (Escuchar, Repetir, Compartir). |
| `js/site-visit-ui.js` | **Confirmación al guardar**: «Nota guardada en este navegador · con nota de voz». **Ficha con fotos**: la celda «Nota de voz» graba aquí mismo con el mismo componente y conserva «Adjuntar audio». Si el micrófono falla, la foto, las medidas y el comentario siguen intactos y «Guardar y revisar» sigue activo. El grabador se libera al cambiar de pantalla y al cerrar. |
| `js/renovation-client-ui.js` | Página del cliente (P7): el campo de audio nativo queda oculto. Lo presentan «Elegir audio», «Ningún audio elegido» o «nombre · KB», y «Quitar audio», en el idioma de RUBIK. La etiqueta sigue ligada al campo. |
| `css/site-visit.css` | Estilos del grabador. La celda de voz ocupa toda la fila de la bandeja de evidencias. El botón «Guardar» del grabador es neutro: la acción principal vino sigue siendo la del pie, y solo hay una por pantalla. Respeta `prefers-reduced-motion`. |
| `index.html` | Carga `js/voice-note-recorder.js` antes de las notas. |

El modelo, el presupuesto, el PDF, el paquete `.rubikvisit` y el formato de las notas no cambian: el audio sigue en `files.audio`.

## Pruebas

Nueva: `tests/auditoria-1214-voz.browser.test.cjs`, 9 casos, en el shard nuevo `nota-de-voz`. `check-browser-test-coverage`: 260 archivos, 0 sin cubrir.

El micrófono es sintético: un oscilador de Web Audio, sin voces reales. Sus modos simulan cada error del navegador.

1–4. **Nota de visita** en ES escritorio, EN móvil, ES móvil y EN escritorio:
- `NotAllowedError` → permiso. `NotFoundError` y `NotReadableError` → dispositivo. `MediaRecorder` que rechaza → formato. Grabación sin datos → grabación. Pista que se corta → dispositivo.
- En cada error: el texto y la zona siguen, «Guardar nota» está activo y el micrófono queda libre.
- Grabar: estado «Grabando voz… 0:01» y «Parar»; «Guardar nota» y «Adjuntar audio» bloqueados.
- Parar: «Grabación lista · 0:0x · escúchala antes de guardar» y los botones Grabar voz, Escuchar, Repetir, Guardar, Compartir y Quitar audio. Hay una sola acción vino visible.
- Escuchar ↔ Pausar. Repetir vuelve a grabar.
- Compartir descarga `RUBIK-nota-de-voz.*` (o `RUBIK-voice-note.*`) y lo dice.
- Guardar desde el grabador confirma «Nota guardada en este navegador · con nota de voz». Quedan el texto y el audio.
- Sin chino y sin desbordamiento.

5. **Teclado:** Intro graba y Espacio para, con el foco en «Grabar voz». Tab recorre Escuchar → Repetir → Guardar, e Intro guarda.

6. **Cerrar mientras graba** libera el micrófono y no guarda nada.

7–8. **Ficha con fotos** (ES móvil, EN escritorio):
- Con permiso denegado, dispositivo ocupado y formato no admitido, la foto, el comentario y «Guardar y revisar» siguen intactos.
- La voz grabada se guarda con la ficha, junto a la foto.

9. **Navegador sin grabación** (ES y EN): «Grabar voz» oculto, el aviso y «Adjuntar audio» activo.

`tests/moodboard.browser.test.cjs`: la página del cliente muestra «Ningún audio elegido» y «Elegir audio» antes de elegir, y «voz-qa.wav · 1 KB» y «Quitar audio» después.

Regresiones (Chromium local; `CHROME=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`, `THREE_LOCAL_DIR=vendor/three`):

| Suite | Resultado |
|---|---|
| auditoria-1214-voz (nueva) | 9/9 |
| site-visit (incluye la prueba de micrófono denegado, detenido y liberado al salir) | 23/23 |
| site-visit.test (unitarias) | 16/16 |
| moodboard (incluye la página del cliente) | 13/13 |
| auditoria-1214-estancias (corte 5) | 11/11 |
| no-chinese-display (guarda ES/EN, sin excepciones) | 7/7 |

## Capturas

En `capturas-corte-6/`, revisadas sin chino visible, con una sola acción vino por pantalla:
- `voz-grabando-*`, `voz-lista-*`, `voz-guardada-*`: grabando, lista para escuchar y guardada con confirmación, en ES/EN y escritorio/móvil.
- `voz-error-permiso-*`, `voz-error-dispositivo-*`: los mensajes por tipo.
- `voz-ficha-error-*`, `voz-ficha-lista-*`: la ficha con la foto conservada tras el error y con la voz lista.
- `voz-sin-grabacion-es-movil`: navegador sin grabación.

## Pendiente: dispositivos físicos

El cierre del punto 8 exige iPhone/Safari y Android/Chrome físicos, con Codex y Juanma. Sin esos dispositivos, la candidata queda lista y la prueba manual pendiente:
1. **iPhone/Safari:**
   - primer permiso del micrófono y permiso denegado en Ajustes;
   - grabación en `audio/mp4`;
   - Escuchar tras parar;
   - Compartir con el menú del sistema (AirDrop, WhatsApp);
   - bloqueo de pantalla durante la grabación.
2. **Android/Chrome:**
   - permiso de la app y del sitio;
   - grabación webm/opus;
   - micrófono en uso por otra app (llamada);
   - Compartir con el menú del sistema.
3. En ambos:
   - ficha con foto y fallo de micrófono;
   - cerrar a media grabación;
   - página del cliente al elegir un audio.

## Tabla 1–12

| Punto | Estado tras el corte 6 |
|---|---|
| 1 · Jerarquía vino | Corte 2 (hecho). En este corte, una sola acción vino por pantalla también con el grabador |
| 2 · Rutas de la banda | Corte 3 (hecho) |
| 3 · Variantes frente a A/B/C | Cortes 1, 3, 4 y 5 (hecho) |
| 4 · Blueprint/Despiece | Cortes 1 y 4 (hecho) |
| 5 · «Las herramientas de cada fase» | Corte 3 (hecho) |
| 6 · Hero | Corte 2 (hecho) |
| 7 · Visita por estado | Corte 2 (hecho) |
| 8 · Nota de voz | **Corte 6: candidata hecha y probada en Chromium (escritorio y móvil emulado). Falta la validación en iPhone/Safari y Android/Chrome físicos** |
| 9 · Salto editorial | Registrado en el histórico; no es funcionalidad |
| 10 · P7 y rutas de Entregar | Corte 4 (hecho). En este corte, el campo de audio de la página del cliente ya no muestra texto nativo |
| 11 · Entregar por tareas | Corte 4 (hecho) |
| 12 · Espacio de edición por estancia | Corte 5 (hecho) |

## Siguiente

Corte 7.1: el parte móvil de la primera visita, según `CORTE-7-EXPEDIENTE-PARTE-BRIEF.md`. Reutiliza este grabador para el audio.
