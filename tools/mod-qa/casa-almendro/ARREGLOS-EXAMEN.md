# Arreglos de los hallazgos del examen Casa Almendro

Ventana 2, por encargo del propietario (23/12/2026). Este documento no sustituye a la ventana responsable: es una propuesta en rama aparte para que la ventana 1 la revise y decida si la incorpora.

| | |
|---|---|
| Rama | `claude/examen-arreglos` (despliegues desactivados en `vercel.json`) |
| Base | `0e99b7efced5504949d14df2d37cf949bcddb25f`, el mismo código que se examina |
| Hallazgos | `tools/mod-qa/casa-almendro/resultados/HALLAZGOS.md`, en la rama `claude/examen-casa-almendro` |
| Prueba nueva | `tests/examen-almendro-arreglos.browser.test.cjs` |
| Límites | Sin PR, fusión ni despliegue. No se toca `claude/union-piedras-tanda1` ni ninguna rama ajena |

## Qué se arregla

| N.º | Sev. | Archivo | Cambio | Con el código anterior | Con el arreglo |
|---|---|---|---|---|---|
| H-02 | P2 | `js/professional-workspace-ui.js` (ruta `client-view`) | Si la prueba privada está desactivada, el aviso da el motivo que ya explica su tarjeta (`#delivery3dMessage`). El texto anterior queda solo como reserva | «La vista del cliente necesita el 3D del proyecto: abre la vista 3D y vuelve a intentarlo.» (falso en un edificio de 2 plantas) | «Esta prueba privada recorre una sola planta, y este proyecto tiene 2. Para enseñar el edificio completo usa P1 Presentación 3D…» |
| H-03 | P3 | `js/budget-presentation.js` (`toCsv`) | Los números no enteros se escriben con 15 cifras significativas | `15,886949999999999` | `15,88695` |
| H-04 | P3 | `js/budget-ui.js`, `js/economic-dossier-ui.js` | En un edificio, el nombre es edificio + planta una sola vez (`fileBase`). El dossier usa el mismo nombre que Presupuestar | `…-casa-almendro-planta-baja-planta-baja.csv` | `…-casa-almendro-planta-baja.csv` (también `.json` y `.bc3`) |
| H-05 | P3 | `index.html` (`walkToRoom`) | Entre los puntos libres (hasta 16 de la misma espiral) y las esquinas de la estancia, se elige la vista con más recorrido libre a 1,6 m. Cuentan muros y muebles visibles; no cuentan vidrio, líneas ni objetos ocultos. Gana la elección original salvo que otra vea 0,5 m más. Usa su propio raycaster | Vestidor 743 mm, Dormitorio sur 1334 mm y Lavandería 1415 mm libres al llegar | 1638, 2322 y 1980 mm; las otras 13 estancias quedan igual |
| H-09 | P2 | `js/plan-intake.js` (lectura del DXF de RUBIK) | Al volver a importar un DXF de RUBIK se lee la marca «· No computa» (también «Excluded» y la de chino) que el propio DXF escribe en la capa SURFACES, y esas estancias entran sin computar | Porche y patio cuentan: útil 148,04 m² en la planta baja | Útil 120,51 m², igual que la casa original |
| H-11 | P2 | `js/scene-delivery-core.js` (`roomsDoc`, `rubik-estancias.json` 1.4.0, aditivo), `scripts/interop/blender-scene-render.py` | El ZIP lleva el color del material de acabado de cada muro y el render colorea con él las caras que en el visor eran textura, como ya hacía con los suelos | Todos los muros con acabado salen blancos en Blender (`#ffffff`); la fachada azul del dormitorio se pierde | Fachada azul, muro curvo del patio marrón y alicatados con su color (67 caras en la planta baja) |
| H-13 | P3 | `js/perla-saved.js`, `js/project-library.js` (`activeChangedElsewhere`), `index.html` (evento `storage`), `js/persistence-editor.js`, `css/perla-editor.css` | Cuando otra pestaña guarda el MISMO proyecto, el aviso de la cabecera pasa a «Hay una versión más reciente en otra pestaña» (color de aviso) hasta recargar. Si la otra pestaña solo cambió otro proyecto, no avisa. Un guardado fallido sigue diciendo «Cambios sin guardar»: el error manda sobre el aviso | La pestaña atrasada dice «✓ Guardado» | «Hay una versión más reciente en otra pestaña»; al intentar guardar, «Cambios sin guardar» y el mensaje de siempre |

**Notas por hallazgo:**
- **H-03:** quita solo el ruido de coma flotante. No redondea la medición (`16,6812975` se conserva) y el importe no cambia (915,8 € en el ejemplo). Redondear a 2 o 3 decimales habría hecho que «cantidad × precio» del propio CSV dejara de cuadrar con el importe.
- **H-02:** el motivo real ya existía en la tarjeta de la visita (decisión V07 de Juanmaes83/floorplan-3d#324); la ruta de P7 no lo usaba.
- **H-05:** la distancia se midió en planta, independiente de la app (script de diagnóstico de la sesión, con las 16 estancias de las dos plantas). La mampara de la ducha (vidrio) y la baranda baja no tapan la vista a 1,6 m.
- **H-09:** solo afecta a los DXF que lleva el sello de RUBIK. El tipo de cada estancia (cocina, terraza…) sigue sin viajar en el DXF, porque el archivo no lo escribe: tras volver a importar, todas quedan «sin especificar». No se deduce del nombre, porque la regla del núcleo (`roomFamilyFromName`) es solo una sugerencia que una persona debe aceptar. El IFC sí conserva la superficie útil (120,51 y 84,64 m²).
- **H-11:** en el visor, revoco, alicatado o ladrillo son texturas sobre un color blanco. El ZIP no lleva texturas y el GLB guarda ese blanco. El render ya tomaba el color del material del proyecto para los suelos (`textured floors coloured from their project material`), pero no para los muros. Ahora el ZIP añade `walls` a `rubik-estancias.json` (id, color, clave del material y de su familia, solo identificadores ASCII) y el render lo declara en `render-report.json` (`textured walls coloured from their project material (N faces)`). Un ZIP anterior sin `walls` se renderiza como antes. La prueba de contrato `tests/scene-delivery-kit.test.cjs` pasa de exigir la versión 1.3.0 a 1.4.0 y lleva una prueba nueva para los muros.
- **H-13:** la regla para decidir si hay que avisar es la misma que ya usaba la colección para negarse a guardar (`rebase()`): ahora también se puede preguntar sin escribir ni lanzar nada (`activeChangedElsewhere`). La línea de «Cambios sin guardar» en `js/perla-saved.js` llevaba el chino escrito literalmente; se ha pasado a escapes `\u`, con el mismo texto en ejecución.
- **Línea del BC3 en `js/budget-ui.js`:** había que tocarla para el nombre. Su traducción al chino estaba escrita literalmente; se ha pasado a escapes `\u`, con el mismo texto en ejecución, para que las líneas añadidas no lleven caracteres CJK.

## Pruebas

`tests/examen-almendro-arreglos.browser.test.cjs` lleva una prueba por hallazgo con la casa ficticia de dos plantas:

| Prueba | Con el arreglo | Con el código anterior (`QA_ROOT`) |
|---|---|---|
| H-02 · motivo real en «Ver como cliente» | pasa | falla («dice que la prueba privada recorre una sola planta») |
| H-03 · CSV sin ruido | pasa | `QA_ROOT` no le afecta, porque carga el módulo de su propia carpeta. Cargando a mano el módulo anterior con los mismos datos sale `15,886949999999999` |
| H-04 · nombres de CSV, JSON y BC3 | pasa | falla |
| H-05 · ≥ 1,5 m libres al llegar a las 16 estancias | pasa | falla (Lavandería, Vestidor, Dormitorio sur) |
| H-09 · DXF exportado y reimportado: porche y patio sin computar, en es, en y zh | pasa | falla (0 estancias sin computar) |
| H-13 · dos pestañas: la atrasada avisa (es y en) y, si intenta guardar, dice «Cambios sin guardar» | pasa | falla (sigue «✓ Guardado») |

Regresión de los archivos de pruebas que tocan estos módulos (Chromium de Playwright, GL por software, `LANG=C.UTF-8`, uno tras otro con la máquina libre):

**12 archivos, 85 pruebas, 0 fallos** (`CHROME` apuntando al Chromium de Playwright, porque varias pruebas buscan `/usr/bin/chromium`, que este contenedor no tiene):

| Archivo | Pasan | Fallan |
|---|---|---|
| `tests/budget-presentation.test.cjs` | 16 | 0 |
| `tests/economic-dossier.test.cjs` | 19 | 0 |
| `tests/qa07-dinero.test.cjs` | 7 | 0 |
| `tests/budget-ui.browser.test.cjs` | 4 | 0 |
| `tests/economic-dossier.browser.test.cjs` | 2 | 0 |
| `tests/auditoria-1214-entregar.browser.test.cjs` | 10 | 0 |
| `tests/entregar-accesos.browser.test.cjs` | 5 | 0 |
| `tests/walk.browser.test.cjs` | 2 | 0 |
| `tests/nav3d.browser.test.cjs` | 6 | 0 |
| `tests/integration-v1.browser.test.cjs` | 3 | 0 |
| `tests/no-chinese-display.browser.test.cjs` | 7 | 0 |
| `tests/examen-almendro-arreglos.browser.test.cjs` | 4 | 0 |

Tras el arreglo de H-09, los archivos de importación (uno tras otro, mismas condiciones): **7 archivos, 42 pruebas, 0 fallos**.

| Archivo | Pasan | Fallan |
|---|---|---|
| `tests/g02-dxf.test.cjs` | 6 | 0 |
| `tests/op07-s6-dxf.test.cjs` | 2 | 0 |
| `tests/plan-intake.test.cjs` | 15 | 0 |
| `tests/g02-dxf.browser.test.cjs` | 3 | 0 |
| `tests/ifc-roundtrip.browser.test.cjs` | 6 | 0 |
| `tests/psc37-ifc-identidad.browser.test.cjs` | 5 | 0 |
| `tests/examen-almendro-arreglos.browser.test.cjs` | 5 | 0 |

`tests/g02-dxf-cad.py` no se ha ejecutado.

Tras el arreglo de H-11, los archivos de la escena para Blender: **6 archivos, 35 pruebas, 0 fallos** (`scene-delivery` 7, `scene-delivery-kit` 8, `material-tokens` 4, `blender-review-core` 7, `scene-kit-heads` 1, `scene-export.browser` 8). Comprobado además de punta a punta con bpy 5.3.1: ZIP descargado de la app con el arreglo, preparación (PASS, 1458 objetos), render `preview` de 6 vistas con el lanzador del propio ZIP (`renderizar.sh`, 13 min 42 s en CPU) y verificación de reapertura (PASS, 9 comprobaciones). El informe del render declara 67 caras de muro coloreadas.

Tras el arreglo de H-13, los archivos que tocan la colección, la persistencia y el aviso de guardado (uno tras otro, mismas condiciones): **16 archivos, 169 pruebas, 0 fallos**.

| Archivo | Pasan | Fallan |
|---|---|---|
| `tests/library.test.cjs` (con una prueba nueva de `activeChangedElsewhere`) | 9 | 0 |
| `tests/project-identity.test.cjs` | 6 | 0 |
| `tests/variants.test.cjs` | 9 | 0 |
| `tests/persistence.browser.test.cjs` | 21 | 0 |
| `tests/a0-writer-fence.browser.test.cjs` | 18 | 0 |
| `tests/qa08-perdidas.browser.test.cjs` | 6 | 0 |
| `tests/f0-2c-backup.browser.test.cjs` | 6 | 0 |
| `tests/f0-2c-migration.browser.test.cjs` | 11 | 0 |
| `tests/f0-3-actions.browser.test.cjs` | 7 | 0 |
| `tests/perla-done.browser.test.cjs` | 2 | 0 |
| `tests/movil-revision.browser.test.cjs` | 13 | 0 |
| `tests/project-identity.browser.test.cjs` | 5 | 0 |
| `tests/variants.browser.test.cjs` | 4 | 0 |
| `tests/browser.test.cjs` | 39 | 0 |
| `tests/no-chinese-display.browser.test.cjs` | 7 | 0 |
| `tests/examen-almendro-arreglos.browser.test.cjs` | 6 | 0 |

`qa08-perdidas` falló en una primera versión del arreglo, que dejaba el aviso fijo en «versión más reciente» aunque un guardado fallara. Se corrigió para que el error mande, y la prueba nueva lo comprueba.

No se ha ejecutado la batería completa del repositorio ni la CI (GitHub Actions no autorizado). Solo Chromium; Firefox y WebKit no se han probado con estos arreglos.

## Lo que no se arregla aquí

- **H-01 (P2 provisional), memoria en el paseo con bloqueo del puntero:** solo se ha visto en Chromium sin ventana con GL por software. No se toca sin confirmarlo antes en un Chrome real con GPU.
- **H-10 (P3), el IFC reimportado pierde el nombre de las plantas:** el nombre de planta se muestra sin pasar por el embudo de nombres (`js/building-ui.js`). Tomarlo del IFC sin más pondría en pantalla los nombres en chino de un IFC de otra herramienta. Hay que decidir antes cómo se muestran.
- **H-12 (P3), la licencia del ZIP de Blender lleva una sección en chino:** es un texto legal; quitar esa sección o elegirla por idioma lo decide el propietario.
- **Observación del IVA por partida:** es una decisión de producto. Se deja como está.

## Revisión de la ventana 1 (23/12/2026)

**Incorporado:** H-02, H-03, H-04 y H-05, sin la línea de `vercel.json`, que solo servía a la rama de apoyo. H-05 añade unas 35 ms por salto de estancia (de unas 12 a unas 45 ms, medido con GL por software).

**H-01, cerrado como límite del navegador de pruebas; no se cambia la aplicación.** Misma versión, misma casa y puntero capturado:

| Navegador | Movimientos de ratón sin tocar nada | Memoria de la página |
|---|---|---|
| Chromium completo, con ventana, 143 s de paseo continuo | ninguno inventado | 524 → 499 MB |
| Chromium completo, sin ventana, unos 50 s | 1 | 424 → 418 MB |
| `chromium_headless_shell` (el que usa Playwright por defecto), unos 50 s | 18 tras cuatro estancias | 319 → 802 MB |

El navegador reducido emite movimientos de ratón que nadie ha hecho mientras el puntero está capturado; cada uno pide un fotograma y la página no descansa. Para el examen: lanzar Chromium con `executablePath` apuntando al completo y repetir el paso 5. Falta verlo en un ordenador con GPU real. Script: `memoria-paseo.cjs`.

## H-06 y H-07 · móvil (ventana 1, 23/12/2026)

- **H-06 · la hoja «Navegación» quitaba las herramientas 3D.** Una regla ocultaba la barra mientras la hoja estaba abierta. En el teléfono, la barra sube ahora a la parte alta de la maqueta y, con la sección abierta, se coloca debajo de ella. Archivo: `css/movil-ux.css`.
- **H-07 · Diseñar no decía «Guardado» en el teléfono.** El aviso de la cabecera se ocultaba porque el pie ya lo daba, pero el pie solo lo da con la persistencia avanzada, que no está activa. Sin ella, el pie muestra ahora «✓ Guardado» o «Cambios sin guardar». Primero cede sitio la ayuda y después el rótulo de escala; «Legal y uso» se ve siempre. Archivos: `js/perla-saved.js`, `css/movil-ux.css`.
- **Prueba:** `tests/cierre-menores.browser.test.cjs`, en 360×740 y 412×839 (Chromium). Falta repetirlo en iPhone (WebKit) dentro del examen.

## H-08 · chino a la vista con red lenta (ventana 1, 23/12/2026)

- **Causa:** los textos de partida de `index.html` estaban en chino y se traducían al final de la carga. Una protección tapaba la página, pero la enseña a los 3 s para no dejarla en blanco si algo falla.
- **Arreglo:** los 95 textos de partida (78 rótulos y 17 ayudas) y el botón de pantalla completa están ya en español; el chino pasa a `data-zh` y `data-zh-title`. La protección sigue igual y no cambia ningún script.
- **Comprobado:** con la página cargada, los textos en español, inglés y chino son idénticos a los de antes (115 elementos por idioma).
- **Prueba:** `tests/carga-lenta-sin-chino.browser.test.cjs`.
- **Límite:** con red muy lenta, quien use inglés o chino verá español unos segundos.

## Unión y decisiones de la ventana 1 (23/12/2026)

- **H-09, H-11 y H-13:** revisados e incorporados. En el pie del móvil, el aviso «Hay una versión más reciente en otra pestaña» se abrevia para no echar «Legal y uso».
- **H-10, corregido:** el IFC de RUBIK vuelve con el nombre de sus plantas. Si el nombre está en chino, se usa la cota. Los IFC de otros programas siguen usando la cota. El proyecto se llama como el archivo: se deja así, porque el IFC no lleva el nombre del proyecto. Archivos: `js/plan-intake.js`, `js/plan-intake-ui.js`.
- **H-12, corregido:** la regla del propietario ya lo decide. La licencia del ZIP solo lleva la sección en chino si se trabaja en chino; las secciones en español e inglés no cambian. Archivos: `js/scene-delivery-core.js`, `js/scene-export-ui.js`.
- **H-14:** falta incorporar el aviso corregido, que aún no está publicado en `claude/examen-arreglos`. Abrir en modo consulta un proyecto con muros curvos queda pendiente de decisión del propietario, junto con la activación de OP-07.
- **Pruebas:** 12 archivos, 73 pruebas, 0 fallos (Chromium).

