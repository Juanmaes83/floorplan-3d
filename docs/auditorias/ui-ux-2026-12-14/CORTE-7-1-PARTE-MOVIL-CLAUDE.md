# Corte 7.1 · Parte móvil de la primera visita · EN CURSO (no cerrado)

Rama `claude/auditoria-uiux-1214` · PR borrador #378 · Fuente: `CORTE-7-EXPEDIENTE-PARTE-BRIEF.md`.

## Hecho
- `js/parte-core.js` (`RubikParteCore`):
  - límites del vídeo (30–60 s) y umbrales de luz (oscuro < 40, aviso < 55);
  - 6 perfiles con formulario inicial: reformas, interiorismo, arquitectura, inmobiliaria, promotora y construcción;
  - lista de comprobación y normalización.
- `js/parte-ui.js` (`RubikParte.open/store/exportFile`): diálogo `#parteDialog` en cinco pasos.
  - Pasos: dónde y qué → evidencias → formulario → vista previa → lista y envío.
  - Captura en RUBIK: foto y vídeo con vista en vivo y medidor de luz; contador y parada automática a los 60 s; audio con `RubikVoiceRecorder` (corte 6).
  - Carrete con el mismo control de luz y duración.
  - Borrador en IndexedDB `rubik-partes`, que sobrevive a recargar; se guarda al instante al añadir o quitar evidencias.
  - El envío usa el menú del sistema y, si no lo hay, descarga `RUBIK-parte-AAAA-MM-DD.html`, una página autónoma con CSP.
- `css/parte.css`.
- Entradas al parte:
  - Home: «Parte de visita desde el móvil», en la fila de propósito, con el perfil de la profesión elegida.
  - Visita de obra: tarjeta «Parte de la primera visita».
- Pruebas:
  - `tests/parte-core.test.cjs`: 4/4.
  - `tests/auditoria-1214-parte.browser.test.cjs`: 5/5, en el shard `parte-movil`.
- Capturas en `capturas-corte-7/` (18).

## Pendiente para cerrar 7.1
1. **Defecto visible en móvil (390×844).** El pie del diálogo (`.parte-foot`) queda recortado: mide 25 px y los botones 44 px. Además, «Guardado en este navegador» se monta sobre los botones; se ve en las capturas `parte-1/2-*-es-movil`.
   - Medido con `/tmp/.../c7/probe.cjs`: el diálogo ocupa 844 px. Sus hijos son cabecera 63, pasos 70, cuerpo 619, pie 25 y `rubik-assistant-access` 57. El acceso al Asistente se añade como último hijo del diálogo, con `position:sticky`.
   - El pie tiene `flex:0 0 auto` y aun así su altura calculada es 25 px. Hay que revisar la regla móvil de `.parte-foot` (`position:sticky`) y `css/site-visit.css` (l. 60–80), y considerar `data-assistant-inline` o `.parte-dialog>rubik-assistant-access{position:static}`.
   - Añadir a la prueba una aserción de que el pie y sus botones se ven enteros dentro del diálogo, en móvil.
2. Volver a sacar las capturas (`QA_SHOTS=…/capturas-corte-7`) y revisarlas: sin chino y una sola acción vino.
3. Regresiones: site-visit, voz, no-chinese-display, guía/Home y estancias.
4. Revisar con Juanma el contenido de los formularios por perfil: es contenido inicial.
5. Calibrar el umbral de luz y probar cámara real en iPhone/Safari y Android/Chrome físicos.
6. Subcortes 7.2–7.6 sin empezar: expediente y semáforo, convertir en propuesta, enlaces de presupuesto, validación del cliente y calendario .ics.
