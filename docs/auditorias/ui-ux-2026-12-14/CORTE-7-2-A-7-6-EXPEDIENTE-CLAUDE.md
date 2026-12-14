# Cortes 7.2 a 7.6 · Expediente del parte · CANDIDATA (Chromium)

Rama `claude/auditoria-uiux-1214` · PR borrador #378 · Fuente: `CORTE-7-EXPEDIENTE-PARTE-BRIEF.md` y las decisiones de Juanma del 14/12/2026.

El expediente se abre desde el paso 5 del parte: «Expediente: quién sigue, validación y calendario». Es una sola pantalla con todo lo que pasa desde el primer contacto hasta la entrega. **No cambia el plano ni el presupuesto:** propone, y el profesional decide.

## Piezas
- `js/parte-expediente-core.js` (`window.RubikParteExpediente`). Lógica pura, sin DOM, probada con `node:test`.
- `js/parte-expediente-ui.js` (`window.RubikParteExpedienteUI.open({parte})`). Diálogo `#expedienteDialog`, guardado en este navegador por parte (`localStorage`, `rubik-parte-expediente-v1:<id>`).
- `css/parte.css`: estilos `.exp-*`.
- `js/parte-ui.js`: botón `#parteExpediente` en el paso 5.
- No toca `js/expediente-core.js` (`FloorPlanExpediente`, persistencia F0.2): son módulos distintos.

## Qué resuelve cada subcorte
**7.2 · Expediente, cadena y semáforo.**
- Pasos: parte → un paso por oficio, en el orden marcado en el parte (fontanero → albañil → pintor) → «Convertir el parte en propuesta» → «Presupuesto con origen» → «Validación del cliente» → «Entrega».
- Cada paso lleva responsable, estado (sin hacer · en curso · hecho), quién lo hizo y cuándo.
- Semáforo con color, icono y texto: «0 % hecho · ◐ En curso: 1 · ○ Sin hacer: 7».
- «Le toca a», lo primero que se lee. Ejemplo: «Le toca al pintor (trabajo del pintor): Pepe terminó el 12/01.».
- «Marcar hecho» exige quién; si falta, se explica y no se marca.
- Traspaso por archivo (decisión 1): «Guardar y enviar al siguiente» descarga `RUBIK-expediente-AAAA-MM-DD.json`, sin binarios. «Abrir expediente recibido» lo carga y rechaza el de otro parte.
- Una sola acción vino: «Marcar hecho» del paso al que le toca.

**7.3 · Del parte al proyecto: «Convertir el parte en propuesta».**
- El parte sugiere:
  - la estancia vinculada del plano, o el «dónde» si no hay estancia;
  - una partida por oficio, por ejemplo fontanero «Localizar y reparar la fuga», albañil «Reparar el soporte dañado» y pintor «Sanear y pintar con pintura antihumedad» cuando la avería es humedad;
  - en los demás perfiles, una partida desde «qué pasa».
- Cada sugerencia dice su origen («Origen: parte de QA · campo «oficios necesarios»») y cita la solución propuesta en el oficio siguiente.
- «Aceptar» o «Descartar» cada una, con el nombre de quien decide; el botón pasa a pasado («Aceptada») y la propuesta pasa a «en curso».
- El nombre de la estancia pasa por `FloorPlanDisplayName`: los nombres guardados en chino salen traducidos («Baño de invitados» / «Guest Bath»).
- Volver a sugerir (por ejemplo, tras vincular otra estancia) no pisa lo decidido.

**7.4 · «Presupuesto con origen»: cada cifra con su fuente.**
- Cada partida y estancia dice si su medida es real o está pendiente, y de dónde sale:
  - «2,89 m² · medida real · fuente: plano (superficie de la estancia)»: la superficie sale del polígono de la estancia en el plano, solo lectura;
  - «1 ud · medida real · fuente: en obra, QA»: medida tomada en obra, con quién la tomó; cero no vale;
  - «Medida pendiente (ud)».
- La lista del presupuesto con origen muestra solo lo aceptado, con «1 con medida real · 1 pendiente de medir» y su estado listo en verde.
- **Sin importes inventados:** los precios se ponen en Presupuestar, partida a partida.
- Un archivo no puede falsear la fuente: una fuente desconocida vuelve a «pendiente».

**7.5 · Validación del cliente (decisión 3).**
- «Conforme» o «Pido cambios», con nombre y fecha, sobre la versión exacta del parte (huella del contenido, visible).
- Si el parte cambia, la validación caduca y se pide repetirla.
- «Pido cambios» exige escribirlos y deja el paso en naranja.

**7.6 · Calendario y línea de tiempo (decisión 4).**
- Fecha prevista por paso.
- `RUBIK-expediente-AAAA-MM-DD.ics` (RFC 5545: un evento de día completo por paso con fecha, CRLF y texto escapado). Sin fechas, el botón espera y dice por qué.
- Línea de tiempo para el cliente, ordenada por fecha.

## Pruebas
| Suite | Resultado |
|---|---|
| `tests/parte-expediente-core.test.cjs` (cadena, semáforo, validación, .ics, archivo, propuestas, decisiones, medidas, fuentes) | 8/8 |
| `tests/auditoria-1214-expediente.browser.test.cjs` (shard `expediente-parte`): 7.2/7.5/7.6 en es-móvil y en-escritorio; 7.3/7.4 en es-escritorio y en-móvil | 4/4 |
| `tests/auditoria-1214-parte.browser.test.cjs` | 5/5 |
| `tests/no-chinese-display.browser.test.cjs` | 7/7 |

La prueba de navegador comprueba en cada estado:
- no hay desplazamiento horizontal;
- el pie y los botones de propuesta miden 44 px y caben en el diálogo;
- hay una sola acción vino;
- no hay chino visible.

Estados cubiertos:
- vacío: sin decidir, presupuesto vacío con su explicación, calendario esperando fechas;
- parcial: una partida medida y otra pendiente, validación «pido cambios»;
- listo: todo medido, conforme.

Teclado en escritorio: tras repintar, el foco se queda en el botón pulsado. Toque en móvil.

## Capturas (`capturas-corte-7/`, revisadas)
- `expediente-1-inicio`, `expediente-2-le-toca-al-pintor`, `expediente-3-validado`: `es-movil` y `en-escritorio`.
- `expediente-4-propuesta`, `expediente-5-presupuesto-parcial`, `expediente-6-presupuesto-listo`: `es-escritorio` y `en-movil`.

Revisión: sin chino visible; una sola acción vino; botones enteros. El selector de fecha nativo muestra el formato del navegador (mm/dd/aaaa en el navegador de pruebas).

## Límites y siguiente paso
- **Llevar lo aceptado a Presupuestar** queda como paso aparte, a mano. El modelo de presupuesto (`js/budget-core.js`) está versionado y validado, y meterle partidas desde fuera de su editor podría romper el proyecto madre.
  - Propuesta: un botón en Presupuestar, «Traer partidas del expediente», que cree cada línea con `manualQuantity({value, unit, status, label})` y la fuente en la etiqueta, con revisión antes de guardar. Necesita el visto bueno de Juanma.
- La superficie de la estancia es la de su planta. Para pintar paredes hay que medir en obra; la medida en obra sustituye a la del plano y dice quién la tomó.
- Varios operarios a la vez: por archivo (decisión 1). Supabase, en una fase autorizada aparte.
- Faltan pruebas en dispositivos físicos, como en 7.1.

## Tabla 1–12

| Punto | Estado tras los cortes 7.2–7.6 |
|---|---|
| 1 · Jerarquía vino | Corte 2 (hecho). En el expediente, una sola acción vino: la del paso al que le toca |
| 2 · Rutas de la banda | Corte 3 (hecho) |
| 3 · Variantes frente a A/B/C | Cortes 1, 3, 4 y 5 (hecho) |
| 4 · Blueprint/Despiece | Cortes 1 y 4 (hecho) |
| 5 · «Las herramientas de cada fase» | Corte 3 (hecho) |
| 6 · Hero | Corte 2 (hecho) |
| 7 · Visita por estado | Corte 2 (hecho). Del parte de la visita sale el expediente con semáforo |
| 8 · Nota de voz | Corte 6 (candidata). Falta la validación en dispositivos físicos |
| 9 · Salto editorial | Registrado en el histórico; no es funcionalidad |
| 10 · P7 y rutas de Entregar | Corte 4 (hecho) |
| 11 · Entregar por tareas | Corte 4 (hecho) |
| 12 · Espacio de edición por estancia | Corte 5 (hecho). Las propuestas del parte citan la estancia y su superficie |
