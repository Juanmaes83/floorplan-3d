# Corte 7.1 · Parte móvil de la primera visita · CERRADO (candidata en Chromium)

Rama `claude/auditoria-uiux-1214` · PR borrador #378 · Fuente: `CORTE-7-EXPEDIENTE-PARTE-BRIEF.md`.

## Qué hace
- `js/parte-core.js` (`RubikParteCore`):
  - límites del vídeo (30–60 s) y umbrales de luz (oscuro < 40, aviso < 55);
  - 6 perfiles con formulario inicial: reformas, interiorismo, arquitectura, inmobiliaria, promotora y construcción;
  - lista de comprobación y normalización.
- `js/parte-ui.js` (`RubikParte.open/store/exportFile`): diálogo `#parteDialog` en cinco pasos.
  - Pasos: dónde y qué → evidencias → formulario → vista previa → lista y envío.
  - Captura en RUBIK: foto y vídeo con vista en vivo y medidor de luz; contador y parada automática a los 60 s; audio con `RubikVoiceRecorder` (corte 6).
  - Carrete con el mismo control de luz y duración.
  - Borrador en IndexedDB `rubik-partes`, que sobrevive a recargar.
  - Envío con el menú del sistema o descarga de `RUBIK-parte-AAAA-MM-DD.html`, página autónoma con CSP.
  - Desde el paso 5 se abre el expediente (cortes 7.2 a 7.6).
- Entradas: Home («Parte de visita desde el móvil», con el perfil de la profesión elegida) y Visita de obra («Parte de la primera visita»).

## Defectos corregidos al cerrar
| # | Defecto | Causa | Corrección |
|---|---|---|---|
| 1 | Pie del diálogo recortado en móvil: 25 px de alto con botones de 44 px; «Guardado en este navegador» encima de los botones | La regla global móvil `footer{height:24px}` de `index.html` alcanzaba al `<footer>` del diálogo; el acceso al Asistente (`position:sticky`) tapaba el pie | `css/parte.css`: `.parte-dialog .parte-foot{height:auto;…}` y `.parte-dialog>rubik-assistant-access{position:static}` |
| 2 | Campos del formulario montados unos sobre otros en móvil | `.sv-field{min-height:0}` en un cuerpo de alto fijo encogía las filas de la rejilla | `.sv .parte-body{grid-auto-rows:max-content}` |
| 3 | Cabecera de la vista previa cortada en móvil | La regla global móvil de `header` (una línea, 58 px, desplazamiento horizontal) alcanzaba la cabecera del documento | `.parte-preview .parte-doc-head{display:block;height:auto;…}` |
| 4 | La vista previa decía «Parte de: QA», que se leía como el título | Etiqueta ambigua | «Hecho por» / «Report by» |
| 5 | Tocar un número de paso justo después de escribir en un campo de texto no hacía nada | El «change» del campo, al perder el foco, repintaba la barra de pasos y retiraba el botón tocado. Lo encontró la prueba de 7.3 | `paintNav()` crea los botones una vez y los actualiza en su sitio |

La prueba falla sin las correcciones 1 y 2: primero en «botón entero en el pie» y después en la comprobación de solapes.

## Pruebas
- `tests/auditoria-1214-parte.browser.test.cjs` (shard `parte-movil`): **5/5**. Nueva comprobación `footWhole(page)` antes de cada captura:
  - el pie cabe en el diálogo;
  - cada botón visible del pie está dentro del pie, mide 44 px o más y no lo tapa el aviso de guardado ni el acceso al Asistente;
  - los bloques del cuerpo no se solapan y cada campo contiene su control;
  - la cabecera de la vista previa no desborda.
- `tests/parte-core.test.cjs`: **4/4**.
- Regresiones en este árbol:

| Suite | Resultado |
|---|---|
| site-visit.browser | 23/23 |
| site-visit | 16/16 |
| auditoria-1214-voz.browser | 9/9 |
| no-chinese-display.browser | 7/7 |
| auditoria-1214-estancias.browser | 11/11 |
| home-ux312.browser | 8/8 |
| asesor-home.browser | 2/2 |
| home-demos.browser | 3/3 |
| auditoria-1214-expediente.browser (cortes 7.2–7.6, entra por el parte) | 4/4 |

## Capturas (`capturas-corte-7/`, revisadas)
`parte-1-donde`, `parte-2-foto`, `parte-2-foto-oscura`, `parte-3-formulario`, `parte-4-vista-previa`, `parte-5-falta`, `parte-5-enviado` en `es-movil` y `en-escritorio`; además `parte-camara-sin-permiso-en-movil` y `parte-video-{contador,oscuro,listo}-es-escritorio`.
Revisión: sin chino visible; una sola acción vino por pantalla; el pie y sus botones se ven enteros en 390×844.

## Estados cubiertos
- Vacío: paso 5 con lo que falta en rojo y «Enviar parte» desactivado, con el motivo.
- Parcial: borrador recuperado; foto oscura rechazada con el motivo; vídeo con contador antes de 30 s.
- Listo: todo en verde, parte enviado y descargado.
- Teclado en escritorio; toque en móvil; ES y EN.

## Límites
- Cámara y micrófono reales: probados solo con dispositivos simulados de Chromium. Falta iPhone/Safari y Android/Chrome físicos, y calibrar el umbral de luz con ellos.
- El contenido de los seis formularios: **aprobado por Juanma el 14/12/2026** (`DECISIONES-JUANMA-2026-12-14.md`).
- En el selector de fecha nativo el formato depende del navegador.

## Tabla 1–12

| Punto | Estado tras el corte 7.1 |
|---|---|
| 1 · Jerarquía vino | Corte 2 (hecho). En el parte, una sola acción vino por paso |
| 2 · Rutas de la banda | Corte 3 (hecho) |
| 3 · Variantes frente a A/B/C | Cortes 1, 3, 4 y 5 (hecho) |
| 4 · Blueprint/Despiece | Cortes 1 y 4 (hecho) |
| 5 · «Las herramientas de cada fase» | Corte 3 (hecho) |
| 6 · Hero | Corte 2 (hecho) |
| 7 · Visita por estado | Corte 2 (hecho). La Visita de obra ofrece ahora el «Parte de la primera visita» |
| 8 · Nota de voz | Corte 6 (candidata). El parte la reutiliza para el audio. Falta la validación en dispositivos físicos |
| 9 · Salto editorial | Registrado en el histórico; no es funcionalidad |
| 10 · P7 y rutas de Entregar | Corte 4 (hecho) |
| 11 · Entregar por tareas | Corte 4 (hecho) |
| 12 · Espacio de edición por estancia | Corte 5 (hecho). El parte puede vincularse a una estancia del plano |

## Siguiente
Cortes 7.2 a 7.6 (`CORTE-7-2-A-7-6-EXPEDIENTE-CLAUDE.md`).
