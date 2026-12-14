# Relevo · auditoría UI-UX 14/12/2026 · cortes 4 a 7

Rama: `claude/auditoria-uiux-1214` · PR borrador #378 (base `master`, apilada sobre #376).
Cortes cerrados: 1, 2, 3 y 3b (informes `CORTE-1…`, `CORTE-2-PERLA-HERO-CLAUDE.md`, `CORTE-3-FASES-CLAUDE.md`).
Decisiones del corte 7 ya tomadas por Juanma: `CORTE-7-EXPEDIENTE-PARTE-BRIEF.md`.

## Estado del corte 4 (Entregar ordenado por tareas, puntos 10 y 11) · EN CURSO, SIN VALIDAR
Aplicado en este commit (WIP):
- `js/professional-workspace-ui.js`: `INDICE` por tareas. Claves internas conservadas.
  - documentation = «Documentar el estado actual» (D1, D2, D3, S1, D4)
  - experience = «Presentar la propuesta»
  - coordination = «Comparar y pedir una decisión» (B6, P10, S2)
  - nuevo grupo `final` = «Preparar la entrega final» (P7, D5)
  - tools sin cambios
  - filtros: Todo / Estado actual / Propuesta / Decisión / Entrega final / Herramientas
  - nueva ficha B6 «Alternativas de reforma A/B/C», con rutas `renovation-alternatives` y `renovation-compare`
- `js/perla-entregar-ui.js`:
  - subtítulos «Recibe: …»
  - botón `.perla-group-next` «Siguiente: <ficha> · código»: lleva el foco a la ficha, no ejecuta
  - `REF`, `OUT` y `MULTI` para B6
- `css/perla-entregar.css`: estilos del botón «Siguiente».
- Pruebas ajustadas a los nombres nuevos:
  - `tests/professional-workspace.browser.test.cjs`, línea ~80 (regiones)
  - `tests/bpdp-routes.browser.test.cjs`, línea 44 (filtro «Estado actual»)

Pendiente del corte 4:
1. Ejecutar professional-workspace, bpdp-routes y entregar-accesos, y corregir lo que falle. Después, las regresiones:
   - perla-semaforo, home-catalogo, bpdp-candidate, scene-export
   - auditoria-1214-rutas, auditoria-1214-perla, auditoria-1214-fases
   - anchored-comments, fot01-casos, gesture-lab, movil-revision, site-visit
   - no-chinese-display
   - toda prueba que use `.professional-delivery-group`, `data-group` o los títulos antiguos (`grep -rn "Seguimiento\|Para tu cliente\|data-group" tests`)
2. Sonda ruta a ruta: `node docs/auditorias/ui-ux-2026-12-14/sondas-corte-4/rutas-entregar.cjs $PWD ejemplo` y luego `vacio`. Cada ruta debe abrir un diálogo, descargar algo o mostrar estado, sin errores de página.
3. Nueva prueba `tests/auditoria-1214-entregar.browser.test.cjs`, registrada en `tests/regression-partitions.json` (shard `entregar-accesos` + classification); después `node scripts/qa/check-browser-test-coverage.cjs`. Debe cubrir:
   - orden y títulos de los grupos, en ES y EN
   - subtítulos «Recibe:»
   - «Siguiente» enfoca la ficha sin abrir ningún diálogo
   - filtro «Decisión»
   - B6 vacío y con opciones (usar «Crear opciones A, B y C» del material board)
   - P7 distingue HTML descargado, vista del cliente y enlace publicado
   - estados: proyecto vacío, borrador y revisión lista
4. Capturas antes/después en escritorio y móvil, ES y EN, revisadas sin chino. Informe `CORTE-4-ENTREGAR-TAREAS-CLAUDE.md` con tabla 1–12. Commit, push y comentario en #378.

## Corte 5 (punto 12) · espacio visual de edición de estancias
Base: `js/site-visit-notes.js` `products()` (~l.349, lienzo axonométrico `.sv-axon`, inspector `.sv-inspector`) y `css/site-visit.css` (~l.109–140). Requisitos:
- lienzo central, muestras e inspector a mano
- planta y 3D, vista general y detalle
- selección visible de suelo, pared, tira, mueble y huecos; si la geometría es parcial, indicar qué se puede seleccionar y qué falta
- desde la selección: acabado, propuesta de color, ficha y procedencia
- Estado actual / A / B / C y guardar revisión, con cámara y luz comparables
- en móvil el lienzo es prioritario y el inspector no pierde la selección
- validar baño, salón, dormitorio, pasillo, terraza y una planta incompleta, y recorrer las 13 estancias del ejemplo
- conservar las entradas a paleta, 360° del proyecto, 360° de ejemplo, Render IA y Antes/Después

## Corte 6 (punto 8) · nota de voz
- Flujo: Grabar → Parar → Escuchar → Repetir, Guardar o Compartir, con estado, tiempo y confirmación al guardar.
- Si se deniega el permiso o falla el micrófono, se conservan las fotos y el formulario.
- Diagnóstico por tipo de error: permiso, dispositivo, formato o grabación.
- El cierre exige iPhone/Safari y Android/Chrome físicos. Sin dispositivo, se deja la candidata lista y la prueba pendiente documentada.

## Corte 7 · expediente / parte / brief
Construir según `CORTE-7-EXPEDIENTE-PARTE-BRIEF.md`, después de los cortes 4 a 6.

## Comando de pruebas
Dependencias locales: playwright 1.62 en `NODE_PATH`, Chromium; en la nube, `/opt/pw-browsers`.
`THREE_LOCAL_DIR=$PWD/vendor/three CHROME=<chromium> node --test --test-concurrency=1 <archivo>`. Capturas con `QA_SHOTS=<dir>`.

## Reglas
- Español siempre.
- Nunca mostrar chino en ES/EN, ni en capturas ni en evidencias. Guarda: `tests/no-chinese-display.browser.test.cjs`.
- Sin fusión, promoción, activación, gasto ni contacto con clientes. Solo PR borrador.
- No borrar ramas. No tocar ramas ajenas.
- Solo `gh api` REST (sin GraphQL).
- Cada corte se publica con SHA, árbol, capturas y tabla 1–12.
- Decisiones abiertas para Juanma: en `CORTE-2…` y `CORTE-3…`.

## Primer resultado de pruebas sobre b08cbe96
professional-workspace + bpdp-routes + entregar-accesos: 22 pasan, 2 fallan, los dos de `tests/bpdp-routes.browser.test.cjs`:
- «Home y Entregar · dos demos, dos visores y cuatro salidas del catálogo real»
- «Entregar · edificio de dos plantas con escalera y cierre reversible»

Primera tarea: ejecutar ese archivo solo, leer el AssertionError y ajustarlo al índice por tareas. Probable causa: el orden o la agrupación de las fichas, por ejemplo S1 ahora en `documentation` y P7/D5 en `final`.

## Sonda ruta a ruta sobre b08cbe96 (Chromium local, 1440×900)
- Modo ejemplo: 32 rutas. Modo vacío: 31 rutas.
- Ninguna produjo errores de página ni excepciones al pulsar.
- Dos rutas no muestran un resultado que la sonda detecte (ni diálogo, ni descarga, ni aviso, ni estado, ni cambio de área):
  - `images` (P2)
  - `studio-profile`
- Revisarlas a mano. Puede que abran un panel lateral que la sonda no reconoce, o puede faltar una respuesta visible.
- Los registros JSONL no se suben: contienen textos internos con caracteres CJK.
