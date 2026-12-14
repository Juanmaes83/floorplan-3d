# Corte 8 · Marca predeterminada en todos los trabajos + gancho en la Home · CERRADO (candidata en Chromium)

Rama `claude/auditoria-uiux-1214` · PR borrador #378.

## Qué hace
- `js/brand-core.js`:
  - la biblioteca guarda `defaultId`; la primera marca guardada pasa a ser la predeterminada;
  - nuevas funciones `saveProfile(..., {useEverywhere})`, `setDefault(storage,id)` y `defaultProfile(storage)`;
  - `delivery()` devuelve `source: 'project' | 'default' | 'none'` y `noBrand`;
  - en `setDelivery`, `profileId:''` explícito es «Sin marca» y se respeta; `'default'` vuelve a la predeterminada; un cambio que solo toca el título no decide la marca.
- `js/brand-ui.js`:
  - insignia «Predeterminada · en todos tus trabajos», botón «Usar en todos mis trabajos» y casilla `#brandEverywhere`;
  - el selector «Firmar con» muestra el nombre sin adornos, con la nota `.brand-sign-note` («Este proyecto va sin marca a propósito.»);
  - emite el evento `floorplan-brand-changed`.
- `js/guide-ui.js`: gancho de la Home `#welcomeBrandHook`, con dos estados (`empty` / `set`).
  - Título: «Personaliza tu trabajo y eleva tu marca profesional ante todos tus clientes».
  - Estado: «Tu marca: Estudio QA · firma todos tus trabajos».
  - Botón: «Configurar mi marca» / «Editar mi marca».
- `css/brand.css`:
  - en móvil, la lista de marcas se parte en dos líneas; antes, «Editar» quedaba cortado («Edi»);
  - botón del gancho con borde vino y foco visible.

## Pruebas
- `tests/auditoria-1214-marca.browser.test.cjs` (shard `marca-predeterminada`): **4/4**. Recorre es/escritorio, en/móvil, es/móvil y en/escritorio:
  - gancho vacío;
  - abrir el gancho: con teclado en escritorio, con toque en móvil;
  - la primera marca queda como predeterminada, con su insignia;
  - el gancho pasa a «configurado»;
  - un proyecto nuevo (el ejemplo) sale firmado sin tocar nada;
  - un cambio de teléfono llega a la siguiente entrega;
  - una segunda marca no cambia la predeterminada;
  - «Sin marca» explícito se respeta y lo dice;
  - «Usar «Estudio Dos» en todos mis trabajos» no pisa el proyecto «Sin marca», y otro proyecto sigue a la nueva;
  - cada botón de la lista cabe en el diálogo;
  - no hay desplazamiento horizontal ni chino visible.
- `tests/brand-core.test.cjs`: 4/4.
- Regresiones en el árbol integrado (cortes 7 y 8 juntos):

| Suite | Resultado |
|---|---|
| brand.browser | 3/3 |
| professional-workspace.browser | 17/17 |
| client-share.browser | 2/2 |
| project-dossier.browser | 3/3 |
| delivery-image.browser | 4/4 |
| story-proposal.browser | 4/4 |
| building-presentation.browser | 7/7 |
| m2-s4.browser | 14/14 |
| catalog-ia.browser | 3/3 |
| no-chinese-display.browser | 7/7 |
| home-ux312 · asesor-home · home-demos | 8/8 · 2/2 · 3/3 |
| project-first.browser | 5/5, tras actualizar una expectativa (abajo) |

**project-first**
- El relevo anterior lo daba como fallo previo. No lo era: sobre master (`c2022843`) pasa 5/5.
- En esta rama fallaba 1/5 porque el corte 4 («Entregar ordenado por tareas») puso a propósito el archivo para el cliente (P7) en primer lugar, y la prueba aún esperaba «Al pulsar: Imágenes…».
- Corregida la expectativa: «Al pulsar: Archivo para tu cliente, imágenes y dossier del proyecto».
- La suite está fuera del manifiesto de regresiones; por eso no lo detectó el CI.

## Capturas (`capturas-corte-8/`, revisadas)
`marca-{home-vacia, dialogo-predeterminada, home-configurada, sin-marca, cambio-predeterminada}-{es,en}-{escritorio,movil}.png` (20).
Revisión: sin chino visible (el selector de idioma muestra los códigos «ES · EN · ZH», por decisión del propietario); una sola acción vino; botones enteros en móvil.

## Estados cubiertos
- Vacío: gancho «Configurar mi marca», sin marcas.
- Parcial: dos marcas, una predeterminada, y un proyecto «Sin marca».
- Listo: la predeterminada firma todos los trabajos y el gancho dice cuál es.

## Límites
- La marca vive en este navegador (como hasta ahora). No viaja con el proyecto exportado.
- Texto del gancho de la Home: **aprobado por Juanma el 14/12/2026** (`DECISIONES-JUANMA-2026-12-14.md`).

## Tabla 1–12

| Punto | Estado tras el corte 8 |
|---|---|
| 1 · Jerarquía vino | Corte 2 (hecho). El gancho de la Home usa botón secundario con borde vino; la acción principal de la Home no cambia |
| 2 · Rutas de la banda | Corte 3 (hecho) |
| 3 · Variantes frente a A/B/C | Cortes 1, 3, 4 y 5 (hecho) |
| 4 · Blueprint/Despiece | Cortes 1 y 4 (hecho) |
| 5 · «Las herramientas de cada fase» | Corte 3 (hecho) |
| 6 · Hero | Corte 2 (hecho) |
| 7 · Visita por estado | Corte 2 (hecho) |
| 8 · Nota de voz | Corte 6 (candidata). Falta la validación en dispositivos físicos |
| 9 · Salto editorial | Registrado en el histórico; no es funcionalidad |
| 10 · P7 y rutas de Entregar | Corte 4 (hecho). P7 sale firmado con la marca predeterminada |
| 11 · Entregar por tareas | Corte 4 (hecho). project-first actualizado a su nuevo orden |
| 12 · Espacio de edición por estancia | Corte 5 (hecho) |
