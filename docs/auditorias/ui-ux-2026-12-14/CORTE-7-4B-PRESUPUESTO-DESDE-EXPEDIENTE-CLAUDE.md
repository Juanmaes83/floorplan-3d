# Corte 7.4b · Partidas aceptadas del expediente a Presupuestar, con revisión · CANDIDATA (Chromium)

Rama `claude/auditoria-uiux-1214` · PR borrador #378 · Autorización de Juanma del 14/12/2026: «Sí, lleva las partidas aceptadas a Presupuestar con revisión».

Cierra el límite que quedó abierto en los cortes 7.2–7.6. Antes, lo aceptado en el expediente había que pasarlo a mano al presupuesto. Ahora llega a Presupuestar, pero **nada se guarda sin revisión previa**: se ve qué se añade, qué cambia y qué se quita, y solo se guarda al confirmar.

## Recorrido
1. **Desde el expediente** (sección Presupuesto) se pulsa «Llevar a Presupuestar (con revisión)». El expediente se cierra, se abre Presupuestar y el foco va a la revisión.
2. **Desde Presupuestar** se pulsa «Traer partidas del expediente…». Si hay varios expedientes del proyecto, se elige uno. Si no hay ninguno, la revisión lo explica y no cambia nada.
3. **La revisión** marca cada partida con su estado:
   - «Nueva»;
   - «Cambia la cantidad: tu precio se conserva y la revisión se retira»;
   - «Ya está en el presupuesto»;
   - «Ya no está aceptada en el expediente: se quita del presupuesto, con su precio».

   Cada partida se puede dejar fuera («No entra»). Al pie aparece el resumen («Se añaden N · cambian U · se quitan R.») con dos botones: «Añadir al presupuesto» (desactivado si no hay cambios) y «Cancelar» («Sin cambios: el presupuesto sigue igual.»).
4. **En el presupuesto** las partidas aparecen en el capítulo propio «Expediente del parte»:
   - Llegan **sin precio**, sin importe inventado, y **sin revisar**.
   - La cantidad dice su fuente bajo la cifra, por ejemplo: «Expediente · medida real · fuente: plano (superficie de la estancia) · parte de Ana · campo «oficios necesarios»».
   - Si la medida está pendiente, la cantidad queda «no disponible» y la partida no suma.
5. **Al volver a traerlas**, si el expediente ha cambiado:
   - la cantidad nueva conserva tu precio, pero retira la revisión;
   - lo descartado sale del presupuesto;
   - lo nuevo entra.

   Solo se tocan las líneas de ese parte.
6. **Medida en obra sobre la del plano:** una partida medida con la superficie del plano tiene ahora el campo «Medida en obra (m²)» y el botón «Usar medida en obra». Así se puede corregir antes de llevarla al presupuesto. Antes solo se podía corregir una medida pendiente.

## Piezas
- `js/parte-expediente-core.js`, funciones puras:
  - `budgetSnapshot`: solo las aceptadas. Clave `exp:<parte>:<partida>`, neutra de idioma.
  - `budgetLine`: línea de borrador con `quantity` del modelo (`measured`/`unavailable`, `source:{type:'manual',label}`).
  - `budgetDiff` y `budgetMerge`: solo afectan a las líneas de ese parte.
  - `normSnap`: valida lo guardado y rechaza claves o fuentes desconocidas.
  - Guarda `entryId` para no mezclar proyectos.
- `js/parte-expediente-budget.js` (`window.RubikExpedienteBudget`), nuevo:
  - la revisión, sus candidatos (expedientes del proyecto activo) y la etiqueta de fuente en la tabla;
  - guarda la selección en `rubik-budget-expediente-v1` por proyecto.
- `js/budget-ui.js`:
  - las líneas del expediente entran en el borrador por el mismo canal que el catálogo CAT-04 (`extraLines` y `extraChapters`), así que el presupuesto pasa por `FloorPlanBudgetDraft` y sus validaciones como siempre;
  - monta el botón y la revisión, y decora la cantidad con su fuente.
- `js/parte-expediente-ui.js` y `js/parte-ui.js`: botón «Llevar a Presupuestar (con revisión)», medida en obra sobre la del plano y paso del proyecto (`entry`).
- `js/construction-context.js`: el aviso de la tabla «Sin plan de obra: esta partida no está asignada a tareas.» y los demás textos de enlace con el plan salían en español también en inglés. Ahora salen en inglés en EN («No works plan: this item is not assigned to tasks.», «See in the plan»…). El español no cambia.
- CSS:
  - `css/perla-presupuestar.css`: estilos `.budget-exp-*`. En móvil, la etiqueta de fuente hace salto de línea y las columnas de la ficha son `minmax(0,1fr)`. Antes, una etiqueta larga ensanchaba la fila a 610 px en un diálogo de 356 px y recortaba la cantidad, el precio y el aviso del plan.
  - `css/parte.css`: estilos `.exp-to-budget`.
- No toca `js/budget-core.js` ni `js/expediente-core.js`.

## Pruebas
| Suite | Resultado |
|---|---|
| `tests/parte-expediente-core.test.cjs` (incluye expediente → borrador real con `reference-project.js`; diff/merge por parte) | 10/10 |
| `tests/auditoria-1214-expediente-presupuesto.browser.test.cjs` (shard nuevo `expediente-presupuesto`): es-escritorio con teclado y en-móvil táctil | 2/2 |
| `tests/auditoria-1214-expediente.browser.test.cjs` | 4/4 |
| Cobertura del manifiesto (`check-browser-test-coverage.cjs`) | 264 archivos · 142 en el manifiesto · 0 sin cubrir |

La prueba de navegador comprueba en ES y EN:
- el estado vacío;
- la revisión con tres nuevas, sin guardar nada antes de confirmar;
- dejar una fuera con la barra espaciadora (el foco se queda en la casilla);
- confirmar y ver el capítulo, sin precio, con la cantidad y su fuente;
- poner 12 €/m², y que «Cancelar» no cambia nada (almacenamiento idéntico);
- cambiar el expediente (descartar el fontanero y medir 6 m² en obra) y volver a traer: una nueva, una cambiada y una quitada, con el precio 12 conservado y la revisión retirada.

Además, la prueba exige:
- controles de 44 px dentro del diálogo;
- ningún elemento de las filas del expediente fuera del diálogo ni recortado;
- ningún desplazamiento horizontal;
- ningún carácter chino visible.

Regresiones (Chromium, sobre el árbol de este corte), todas en verde:

| Suite | Resultado |
|---|---|
| budget-ui | 4/4 |
| m2-s4 (enlaces partida → plan de obra) | 14/14 |
| cat04, cat04-f1f2, cat04-failsafe (mismo canal `extraLines`) | 4/4, 4/4, 2/2 |
| c03-presupuestar-bc3, bc3-comparar-aplicar | 2/2, 2/2 |
| finish-takeoff | 1/1 |
| project-first | 5/5 |
| no-chinese-display | 7/7 |
| auditoria-1214-expediente, auditoria-1214-parte, auditoria-1214-fases | 4/4, 5/5, 10/10 |
| professional-workspace | 17/17 |
| consolidacion-transversal | 3/3 |
| obr02-obr03-plan-preview | 10/10 |
| economic-dossier | 2/2 |
| Unitarias: parte-expediente-core + catalog-budget-core | 19/19 |

## Capturas (`capturas-corte-7/`, revisadas)
`presupuesto-expediente-{1-vacio, 2-revision, 3-en-presupuesto, 4-cambios, 5-actualizado}`, cada una en `es-escritorio` y `en-movil`.

Revisión de las capturas: sin chino visible; en móvil nada se recorta, la etiqueta de fuente salta de línea; una sola acción vino («Añadir al presupuesto»).

## Límites
- Los expedientes viven en este navegador (decisión 1 de 7.2). La revisión solo ve los del proyecto abierto y en este dispositivo.
- El precio no se propone: lo pone el profesional, partida a partida. La tarifa del estudio y el catálogo siguen siendo los caminos para precios guardados.
- Si se cambia el idioma, las etiquetas de fuente ya guardadas siguen en el idioma en que se trajeron hasta que se vuelvan a traer. Son texto del presupuesto, como cualquier etiqueta manual.
- Faltan pruebas en iPhone/Safari y Android/Chrome físicos, como en 7.1.

## Tabla 1–12
| Punto | Estado tras el corte 7.4b |
|---|---|
| 1 · Jerarquía vino | Corte 2 (hecho). En la revisión, una sola acción vino: «Añadir al presupuesto» |
| 2 · Rutas de la banda | Corte 3 (hecho) |
| 3 · Variantes frente a A/B/C | Cortes 1, 3, 4 y 5 (hecho) |
| 4 · Blueprint/Despiece | Cortes 1 y 4 (hecho) |
| 5 · «Las herramientas de cada fase» | Corte 3 (hecho) |
| 6 · Hero | Corte 2 (hecho) |
| 7 · Visita por estado | Corte 2 (hecho). Parte → expediente → presupuesto, con revisión |
| 8 · Nota de voz | Corte 6 (candidata). Falta la validación en dispositivos físicos |
| 9 · Salto editorial | Registrado en el histórico; no es funcionalidad |
| 10 · P7 y rutas de Entregar | Corte 4 (hecho) |
| 11 · Entregar por tareas | Corte 4 (hecho) |
| 12 · Espacio de edición por estancia | Corte 5 (hecho). Las partidas citan la estancia y su superficie, o la medida tomada en obra |

## CI de `c9fd1ad6`: dos fallos heredados de esta rama, corregidos
Los dos ya fallaban en `af1242d2`, antes del 7.4b.
- **`historical (pelicula-efectos)`, 0/4.** La prueba esperaba la ficha de películas (P12) junto a P1. El corte 4 ordenó Entregar por tareas a propósito, y P12 va en «Presentar la propuesta», con P1, detrás del Despiece (P9). Se actualiza la expectativa: mismo grupo que P1, detrás de P9. En local pasa 4/4.
- **`historical (nota-de-voz)`, 8/9, intermitente.** Fallo real de teclado: al pulsar «Grabar voz», el botón se desactivaba mientras esperaba el permiso del micrófono, y Chromium le quitaba el foco. En un equipo lento, el foco acababa en la página.
  - Ahora el botón queda ocupado con `aria-disabled` y sin `disabled`: conserva el foco y pulsarlo otra vez mientras espera no hace nada.
  - La prueba retrasa el permiso 600 ms para que sea determinista. Con el código anterior falla siempre; con el arreglo pasa 9/9.
  - Regresiones: site-visit 23/23 y 16/16, parte 5/5, no-chinese 7/7, pelicula-efectos-zip 1/1, pelicula-generar 5/5.
