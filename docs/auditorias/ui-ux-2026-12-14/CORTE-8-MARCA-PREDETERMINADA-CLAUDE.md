# Corte 8 · Marca predeterminada en todos los trabajos + gancho en la Home · EN CURSO (no cerrado)

## Hecho
- `js/brand-core.js`:
  - `defaultId` guardado en la biblioteca; la primera marca guardada pasa a ser la predeterminada;
  - `saveProfile(..., {useEverywhere})`, `setDefault(storage,id)` y `defaultProfile(storage)`;
  - `delivery()` devuelve `source: 'project' | 'default' | 'none'` y `noBrand`;
  - en `setDelivery`, `profileId:''` explícito es «Sin marca» y se respeta; `'default'` vuelve a la predeterminada; un cambio que solo toca el título no decide la marca.
- `js/brand-ui.js`:
  - insignia «Predeterminada · en todos tus trabajos», botón «Usar en todos mis trabajos» y casilla `#brandEverywhere`;
  - el selector «Firmar con» muestra el nombre sin adornos y una nota `.brand-sign-note`;
  - emite el evento `floorplan-brand-changed`; los textos en inglés pasan por `EN_ERR`.
- `js/guide-ui.js`: sección `#welcomeBrandHook`.
  - Título: «Personaliza tu trabajo y eleva tu marca profesional ante todos tus clientes».
  - Estado `#welcomeBrandHookState` y botón `#welcomeBrandHookOpen` («Configurar mi marca» / «Editar mi marca»), que se repinta con el evento.
- `css/brand.css`: estilos.
- Pruebas:
  - `tests/brand-core.test.cjs` (actualizada con un caso del corte 8): pasa con brand-core, parte-core y construction-delivery-core, 24/24 entre las tres.
  - En el worktree previo pasaron también: brand 3/3, professional-workspace 17/17 (tras dejar las opciones con el nombre sin adornos), client-share 2/2, surface-sheet 6/6, delivery-image 4/4, proposal-options 1/1, building-presentation 7/7, story-proposal 4/4, story-assist 1/1 y e2-comparativas 14/14.
  - project-dossier 2/3: el fallo es «Page is already being printed» (impresión simultánea); hay que repetirla.
  - project-first falla 4/5 también SIN el corte 8: es un fallo previo, fuera del manifiesto.

## Pendiente para cerrar 8
1. Prueba de navegador `tests/auditoria-1214-marca.browser.test.cjs` (registrar el shard `marca-predeterminada` y su clasificación). Debe cubrir:
   - la primera marca pasa a ser la predeterminada;
   - un proyecto nuevo sale firmado sin tocar nada;
   - un cambio de teléfono llega a la siguiente entrega;
   - «Sin marca» explícito se respeta;
   - «Usar en todos mis trabajos»;
   - el gancho de la Home en ES/EN y sus dos estados;
   - teclado;
   - sin chino visible.
2. Regresiones sobre el árbol integrado (cortes 7 y 8 juntos):
   - brand, professional-workspace, client-share, project-dossier, delivery-image, story-proposal, building-presentation, m2-s4, catalog-ia y no-chinese-display;
   - la Home: home-ux312, asesor-home y home-demos.
3. Capturas de la Home y de Mi estudio en ES/EN × escritorio/móvil, revisadas, en `capturas-corte-8/`.
4. Informe con la tabla 1–12, comentario en #378 y comprobación de la vista previa de Vercel.
