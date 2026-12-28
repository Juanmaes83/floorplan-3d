# Arreglos de los hallazgos del examen Casa Almendro

Ventana 2, por encargo del propietario (23/12/2026). Este documento no sustituye a la ventana responsable: es una propuesta en rama aparte para que la ventana 1 la revise y decida si la incorpora.

| | |
|---|---|
| Rama | `claude/examen-arreglos` (despliegues desactivados en `vercel.json`) |
| Base | `0e99b7efced5504949d14df2d37cf949bcddb25f`, el mismo código que se examina |
| Hallazgos | `tools/mod-qa/casa-almendro/resultados/HALLAZGOS.md`, en la rama `claude/examen-casa-almendro` |
| Prueba nueva | `tests/examen-almendro-arreglos.browser.test.cjs` (20 pruebas) |
| Límites | Sin PR, fusión ni despliegue. No se toca `claude/union-piedras-tanda1` ni ninguna rama ajena |

## Qué se arregla

| N.º | Sev. | Archivo | Cambio | Con el código anterior | Con el arreglo |
|---|---|---|---|---|---|
| H-02 | P2 | `js/professional-workspace-ui.js` (ruta `client-view`) | Si la prueba privada está desactivada, el aviso da el motivo que ya explica su tarjeta (`#delivery3dMessage`). El texto anterior queda solo como reserva | «La vista del cliente necesita el 3D del proyecto: abre la vista 3D y vuelve a intentarlo.» (falso en un edificio de 2 plantas) | «Esta prueba privada recorre una sola planta, y este proyecto tiene 2. Para enseñar el edificio completo usa P1 Presentación 3D…» |
| H-03 | P3 | `js/budget-presentation.js` (`toCsv`) | Los números no enteros se escriben con 15 cifras significativas | `15,886949999999999` | `15,88695` |
| H-04 | P3 | `js/budget-ui.js`, `js/economic-dossier-ui.js` | En un edificio, el nombre es edificio + planta una sola vez (`fileBase`). El dossier usa el mismo nombre que Presupuestar | `…-casa-almendro-planta-baja-planta-baja.csv` | `…-casa-almendro-planta-baja.csv` (también `.json` y `.bc3`) |
| H-05 | P3 | `index.html` (`walkToRoom`) | Entre los puntos libres (hasta 16 de la misma espiral) y las esquinas de la estancia, se elige la vista con más recorrido libre a 1,6 m. Cuentan muros y muebles visibles; no cuentan vidrio, líneas ni objetos ocultos. Gana la elección original salvo que otra vea 0,5 m más. Usa su propio raycaster | Vestidor 743 mm, Dormitorio sur 1334 mm y Lavandería 1415 mm libres al llegar | 1638, 2322 y 1980 mm; las otras 13 estancias quedan igual |
| H-06 | P3 | `js/nav3d-ui.js`, `css/nav3d.css` | En el teléfono y la tableta (hasta 1100 px), con «Navegación» abierta la barra de la escena se oculta, por decisión de diseño DIS-07 («reducir competencia de controles»), que se respeta. La hoja dice ahora, arriba y a la vista al abrirla, dónde están esas herramientas y cómo volver a ellas | Con la hoja abierta no se ve ni se puede tocar ningún botón de la barra (0 de 8), y nada dice dónde están | ««Herramientas 3D», Luz solar, Noche, Fachadas y Render… están en la barra de abajo: cierra este panel (✕) para usarlas.» (y en inglés) |
| H-07 | P3 | `css/movil-ux.css` | En el teléfono, el ✓ de guardado de la cabecera solo se oculta cuando la barra inferior muestra el estado («Guardado local», que solo existe con el almacén v2, hoy inactivo) y por debajo de 360 px, donde no cabe | Diseñar no confirma nunca que se ha guardado (la regla lo ocultaba siempre a 760 px o menos, contando con una barra que no aparece) | ✓ a la vista en Diseñar (Pixel 7, iPhone 13, 360 a 412 px), con su nombre accesible «Se guarda solo en este navegador al hacer cada cambio.» |
| H-08 | P2 | `index.html` (estilo de arranque) | La página ya se ocultaba hasta traducirse, con un respaldo de 3 s por si un script falla. Con red lenta, esos 3 s pasaban antes de la traducción y enseñaban el chino. Ahora, hasta `lang-ready`, los textos que esperan traducción (`data-en` y `#fullscreen`) siguen ocultos aunque el respaldo enseñe la página | 116 caracteres chinos a la vista durante unos 3,75 s (un script de los primeros retrasado 8 s) | 0 caracteres chinos durante toda la carga; al terminar, la interfaz en español |
| H-09 | P2 | `js/plan-intake.js` (lectura del DXF de RUBIK) | Al volver a importar un DXF de RUBIK se lee la marca «· No computa» (también «Excluded» y la de chino) que el propio DXF escribe en la capa SURFACES, y esas estancias entran sin computar | Porche y patio cuentan: útil 148,04 m² en la planta baja | Útil 120,51 m², igual que la casa original |
| H-10 | P3 | `js/plan-intake.js` (`ifcExtract`, `ifcLevels`, informe de `ifcToProject`), `js/plan-intake-ui.js` | Al volver a importar el IFC de RUBIK entero, cada planta toma el nombre de su `IfcBuildingStorey`. Un nombre con caracteres CJK no se toma y esa planta sigue llamándose por su cota | «Planta baja» → «Cota 0 m», «Planta alta» → «Cota 3 m» | «Planta baja» y «Planta alta» |
| H-11 | P2 | `js/scene-delivery-core.js` (`roomsDoc`, `rubik-estancias.json` 1.4.0, aditivo), `scripts/interop/blender-scene-render.py` | El ZIP lleva el color del material de acabado de cada muro y el render colorea con él las caras que en el visor eran textura, como ya hacía con los suelos | Todos los muros con acabado salen blancos en Blender (`#ffffff`); la fachada azul del dormitorio se pierde | Fachada azul, muro curvo del patio marrón y alicatados con su color (67 caras en la planta baja) |
| H-13 | P3 | `js/perla-saved.js`, `js/project-library.js` (`activeChangedElsewhere`), `index.html` (evento `storage`), `js/persistence-editor.js`, `css/perla-editor.css` | Cuando otra pestaña guarda el MISMO proyecto, el aviso de la cabecera pasa a «Hay una versión más reciente en otra pestaña» (color de aviso) hasta recargar. Si la otra pestaña solo cambió otro proyecto, no avisa. Un guardado fallido sigue diciendo «Cambios sin guardar»: el error manda sobre el aviso | La pestaña atrasada dice «✓ Guardado» | «Hay una versión más reciente en otra pestaña»; al intentar guardar, «Cambios sin guardar» y el mensaje de siempre |
| H-14 (parcial) | P2 | `index.html` (`FloorPlanImportRefusal`, importación JSON), `js/plan-intake-ui.js` y `js/building-ui.js` (importación ZIP) | Al importar un proyecto con muros curvos o inclinados sin la función activada, el aviso dice lo que pasa. No cambia qué se puede abrir | «Importación rechazada: No se ha guardado: … puedes abrir y consultar un proyecto que los tenga…» | «Este proyecto usa muros curvos o inclinados, que todavía no están activados en RUBIK: por ahora no se puede abrir aquí. No ha cambiado nada de lo que tenías.» |
| H-15 (parcial) | P2 | `js/plan-intake.js` (`pdfVectorExtract`, `polylineQuarterArc`, `pdfToProject`) | Al importar un PDF vectorial, (1) un relleno blanco (el hueco de una ventana, el fondo) ya no cuenta como muro; (2) un trazo discontinuo impreso como relleno (el contorno del porche, la línea de la parcela) tampoco; (3) el arco de una puerta impreso como cadena de curvas cortas, con o sin la hoja delante, se reconoce como puerta | Planta baja: 51 muros, 0 puertas, 0 ventanas, 6 huecos. Planta alta: 46 muros, 0 puertas, 0 ventanas, 6 huecos (la original no tiene ninguno) | Planta baja: 29 muros (como el original), 3 de 4 puertas, las 11 ventanas y correderas, 3 pasos. Planta alta: 28 de 29 muros, 6 de 7 puertas, las 9 ventanas y correderas, 0 huecos |
| H-16 | P3 | `js/tracing-ui.js` (`adoptProject`, «← Cerrar herramientas») | En el teléfono, tras importar un plano sin imagen (DXF, PDF vectorial, RoomPlan) el cajón de calcar ya no se abre solo encima del plano: solo se abre si hay una imagen que calibrar. Las herramientas siguen en «Inspector». «← Cerrar herramientas» vuelve al inspector, como los demás botones «←» del panel, en lugar de cerrar el cajón | El plano importado queda tapado por el cajón; «← Cerrar herramientas» cierra el cajón entero | El plano se ve al importar; «← Cerrar herramientas» deja el inspector abierto en la vista general |
| H-17 | P3 | `index.html` (ficha de la estancia: `roomCountSuggestion` y su botón) | Si una estancia que cuenta en la útil es terraza o balcón (por su tipo o por su nombre) o se llama porche o patio, la ficha lo propone: «Sugerencia: las terrazas, los balcones, los porches y los patios no suelen contar en la superficie útil.» con el botón «No contar en la útil». No cambia nada hasta que la persona lo pulsa; deshacer lo devuelve | El DXF externo deja la «Terraza sobre el salon» contando (planta alta 119,47 m² en lugar de 84,64) y nada lo señala | La ficha de la terraza lo propone; con el botón, la terraza sale de la útil y la casilla de H-18 queda desmarcada |
| H-18 | P2 | `index.html` (ficha de la estancia: `roomPanel`, `bindRoomPanel`) | Casilla «Cuenta en la superficie útil» en «Datos de la estancia», con la ayuda «Desmárcala en porches, patios, terrazas y miradores.» Cambia `countsTowardArea`, el dato que ya usaban la superficie útil, el IFC y las reglas de estancias; pasa por `mutate` (deshacer y guardado) | Una estancia trazada a mano o importada sin ese dato cuenta siempre: la planta baja calcada de una imagen da 148,04 m² útiles y no hay forma de dejar fuera el porche y el patio | El porche y el patio se desmarcan y la útil queda en 120,51 m²; deshacer lo devuelve |
| H-19 | P2 provisional | `js/local-images.js` (`put`, `get`, `decode`), `js/store-v2-migrate.js` (lectura) | Si el navegador no deja guardar un `Blob` en IndexedDB (lo rechaza o aborta la transacción), la imagen se guarda como sus bytes (`{rubikBytes, type}`). Quien lee recibe siempre un `Blob` del mismo tamaño y tipo. Si el error no es de espacio, el aviso ya no culpa al espacio | iPhone (WebKit): ninguna imagen entra («revisa el espacio disponible»); formatos 9 de 13 | iPhone: formatos 13 de 13 y la imagen se calca (entrada 10, 16 de 17) |
| H-20 | P3 | `js/tracing-core.js` (`snap`) | Tres ajustes del calco con «Ajuste»: (1) el punto se engancha al vértice MÁS CERCANO dentro de la tolerancia, no al primero de la lista; (2) el final de un muro no se engancha a su propio inicio; (3) el ángulo se endereza a 45°/90° solo cerca (imán de 5°) | Teléfono: un tramo de 535 mm de la curva empezaba en el vértice anterior (+437 mm) y en el iPhone salía un muro de longitud cero («Longitud inválida»). Android +0,8 % de longitud total | Android 88458 mm (+0,15 %), ordenador 88458 mm, iPhone 88289 mm (−0,04 %): los tres dentro del ±0,5 % |

**Notas por hallazgo:**
- **H-03:** quita solo el ruido de coma flotante. No redondea la medición (`16,6812975` se conserva) y el importe no cambia (915,8 € en el ejemplo). Redondear a 2 o 3 decimales habría hecho que «cantidad × precio» del propio CSV dejara de cuadrar con el importe.
- **H-02:** el motivo real ya existía en la tarjeta de la visita (decisión V07 de Juanmaes83/floorplan-3d#324); la ruta de P7 no lo usaba.
- **H-05:** la distancia se midió en planta, independiente de la app (script de diagnóstico de la sesión, con las 16 estancias de las dos plantas). La mampara de la ducha (vidrio) y la baranda baja no tapan la vista a 1,6 m.
- **H-06:** el examen proponía tres salidas (subir la barra sobre la hoja, meter las herramientas en la hoja o plegar la hoja al tocar la barra). Subir la hoja se probó y funciona, pero deshace a la vez la decisión DIS-07 del propietario (`tools/mod-qa/DIS-01-12.md`, «reducir competencia de controles con navegación abierta», que oculta la barra a propósito en `css/perla-editor.css`). Por eso se ha hecho lo que el hallazgo admitía como mínimo: que la hoja diga cómo llegar. Si el propietario prefiere ver la barra con la hoja abierta, es una línea de CSS (la hoja empieza a 68 px del borde inferior) y quitar la regla de DIS-07. «Sección» no se nombra en la nota porque no está en esa barra: sigue a la vista arriba a la derecha.
- **H-07:** el comentario de la regla decía que el teléfono ya mostraba el estado en la barra inferior. Esa barra (`#persistenceOpen`) solo se rellena con el almacén v2 (`js/persistence-editor.js`, `attachStatus`), que hoy está inactivo, así que no había ninguna confirmación. El ✓ ocupa 28 px: en 360 px el nombre del proyecto queda en «C..»; por debajo de 360 px el ▾ del proyecto se cortaba contra la lupa y allí sigue oculto (límite: un teléfono de 320 px sigue sin confirmación). El menú del proyecto conserva el nombre completo.
- **H-08:** la guarda `tests/no-chinese-display.browser.test.cjs` no lo veía porque mira la interfaz ya cargada. Si el script principal fallara antes de traducir, la página se vería con esos botones en blanco, sin chino; los `title` (al pasar el ratón) sí podrían salir en chino en ese caso de fallo, que no es el de la red lenta. No se ha tocado el texto de los 79 elementos del HTML.
- **H-09:** solo afecta a los DXF que lleva el sello de RUBIK. El tipo de cada estancia (cocina, terraza…) sigue sin viajar en el DXF, porque el archivo no lo escribe: tras volver a importar, todas quedan «sin especificar». No se deduce del nombre, porque la regla del núcleo (`roomFamilyFromName`) es solo una sugerencia que una persona debe aceptar. El IFC sí conserva la superficie útil (120,51 y 84,64 m²).
- **H-10:** solo el IFC que escribe RUBIK lleva la relación muro → planta que el lector usa (`own`); un IFC de otra herramienta sigue agrupando por cotas y nombrándolas por la cota. El nombre del proyecto no viaja: el exportador (`js/ifc-export.js`) no recibe el nombre del edificio y escribe `RUBIK` como nombre de `IfcProject` e `IfcBuilding` (es la marca con que el lector reconoce sus propios archivos); el proyecto se sigue llamando como el archivo. Cambiarlo toca la marca y la identidad del IFC (PSC-37). El filtro CJK existe porque el nombre de planta se muestra sin pasar por el embudo en una docena de sitios (`building-ui`, `building-core`, presentación, dossier, hoja de superficies…); pasar todos por el embudo sería el arreglo completo, en código de otros módulos.
- **H-11:** en el visor, revoco, alicatado o ladrillo son texturas sobre un color blanco. El ZIP no lleva texturas y el GLB guarda ese blanco. El render ya tomaba el color del material del proyecto para los suelos (`textured floors coloured from their project material`), pero no para los muros. Ahora el ZIP añade `walls` a `rubik-estancias.json` (id, color, clave del material y de su familia, solo identificadores ASCII) y el render lo declara en `render-report.json` (`textured walls coloured from their project material (N faces)`). Un ZIP anterior sin `walls` se renderiza como antes. La prueba de contrato `tests/scene-delivery-kit.test.cjs` pasa de exigir la versión 1.3.0 a 1.4.0 y lleva una prueba nueva para los muros.
- **H-13:** la regla para decidir si hay que avisar es la misma que ya usaba la colección para negarse a guardar (`rebase()`): ahora también se puede preguntar sin escribir ni lanzar nada (`activeChangedElsewhere`). La línea de «Cambios sin guardar» en `js/perla-saved.js` llevaba el chino escrito literalmente; se ha pasado a escapes `\u`, con el mismo texto en ejecución.
- **H-14:** solo se corrige el aviso. Abrir un proyecto 2.x en modo consulta, sin guardarlo en la colección, toca el contrato S7/S8 de escritores protegidos (OP-07); lo decide la ventana 1 o el propietario. Con un ZIP, en la primera versión del arreglo el aviso contradictorio se veía mientras se borraban las imágenes temporales; con la máquina cargada (el archivo de pruebas entero) la prueba lo leía y fallaba. Ahora `js/building-ui.js` (`importZip`) pone el aviso verdadero en el mismo paso, antes de esperar a ese borrado, igual que con JSON, y la prueba anota todos los textos que pasan por el aviso y falla si alguno dice «consultar» (con el `importZip` anterior falla; con el nuevo pasa). La línea del `catch` de la importación JSON llevaba el chino escrito literalmente; se ha pasado a escapes `\u`, con el mismo texto en ejecución.
- **H-15:** la causa era doble. Los muros del dibujo son rellenos negros y las ventanas son un relleno blanco encima (para tapar el muro); el lector no miraba el color y convertía cada hueco blanco en un muro más. Los contornos discontinuos (porche, parcela) llegan como un único relleno con cientos de trocitos y también se leían como muro. Además, Chromium escribe el arco de la puerta como 16 curvas cortas seguidas de la hoja, y el lector solo reconocía un arco hecho de una curva. El arreglo es general (cualquier PDF): blanco = no muro, por el color de relleno vigente (RGB, gris o CMYK, también tras `save`/`restore`); relleno de ≥ 8 trocitos de ≤ 6 vértices = discontinua; arco = puntos a la misma distancia de la bisagra (± 4 %) que barren 90° ± 17°. **Queda sin arreglar:** las estancias (planta baja 3 de 8, planta alta 6 de 8), porque el lector solo crea una estancia donde los muros cierran un recinto, y el porche, el patio y los espacios abiertos entre sí no lo cierran; una puerta por planta (la de 820 mm junto a un tramo de muro de menos de 1,5 veces su grosor, que el lector descarta; bajar ese límite colocaba una puerta de 1000 mm en el sitio equivocado, así que no se ha tocado). Las correderas del dibujo (dos líneas paralelas, como una ventana) entran como ventanas: el PDF no dice cuál es cuál. El diálogo «PDF con dibujo vectorial» cuenta ahora menos trazos (planta baja 864 en lugar de 912) porque ya no cuenta las discontinuas.
- **H-16:** solo cambia cuándo se abre el cajón solo y adónde vuelve «←»: el panel de calcar sigue en el inspector con las mismas acciones. Con una imagen (la entrada 10) el cajón se sigue abriendo para calibrar.
- **H-17:** no se decide por la persona (regla del núcleo: una sugerencia de tipo solo se aplica si una persona la acepta). Solo aparece si la estancia tiene nombre o tipo: tras un DXF externo con textos, sí («Terraza sobre el salon»); tras un PDF o un RoomPlan sin nombre, cuando la persona la nombra. El porche y el patio que no salen al importar (no hay recinto cerrado) siguen sin salir: véase H-15. Para «Terraza sobre el salon», la sugerencia de tipo que ya existía propone «Salón», porque la regla de nombres toma la primera palabra que encaja (véase la observación H-21); la propuesta de H-17 pregunta solo por terraza y balcón (`among`), así que no la sigue.
- **H-18:** el esquema ya describía el dato («false para miradores, huecos técnicos, etc.») y todo el cálculo lo respeta; solo faltaba poder cambiarlo. No se deduce del tipo de estancia (Terraza, Porche): sería decidir por la persona (véase H-17). La línea de la ficha llevaba el chino escrito literalmente («Tipo de estancia», «Nombre»); se ha pasado a escapes `\u`, con el mismo texto en ejecución.
- **H-19:** los datos ya guardados no cambian. Solo se usa la forma `{rubikBytes, type}` cuando el `Blob` falla, así que en Chromium, Firefox y Safari de escritorio el almacén sigue guardando `Blob`. Leen el almacén `get` (siempre devuelve `Blob`) y, directamente, la migración a v2 (`js/store-v2-migrate.js`, que ahora también lo convierte). Esa migración, inactiva hoy (no la carga `index.html`), escribe de vuelta `Blob` sin el mismo plan B: si se activa, habrá que repetirlo allí. **No confirmado en un iPhone real**, solo en el WebKit de Playwright.
- **H-20:** con la casa entera calcada en el teléfono, la diferencia que quedaba no era del ángulo, sino del enganche a vértices: la tolerancia es de 10 px de pantalla (en el teléfono, unos 450 mm) y el lector tomaba el primer vértice de la lista dentro de ella. El ángulo sigue enderezándose cerca de 45°/90° (un tramo casi recto de 2,3° se endereza, por eso `arco-8` sale 94–136 mm más largo). En el iPhone emulado queda 1 fila sin pasar (superficie de una estancia, 3,78 %): las estancias se calcan sin ajuste y el WebKit de Playwright entrega los toques en píxeles enteros (comprobado con una sonda). Para confirmarlo, el mismo calco en Android con los toques redondeados a píxel entero falla esa fila (2,37 %) y sin redondear pasa. No es la app.
- **Línea del BC3 en `js/budget-ui.js`:** había que tocarla para el nombre. Su traducción al chino estaba escrita literalmente; se ha pasado a escapes `\u`, con el mismo texto en ejecución, para que las líneas añadidas no lleven caracteres CJK.

## Pruebas

`tests/examen-almendro-arreglos.browser.test.cjs` lleva una prueba por hallazgo con la casa ficticia de dos plantas:

| Prueba | Con el arreglo | Con el código anterior (`QA_ROOT`) |
|---|---|---|
| H-02 · motivo real en «Ver como cliente» | pasa | falla («dice que la prueba privada recorre una sola planta») |
| H-03 · CSV sin ruido | pasa | `QA_ROOT` no le afecta, porque carga el módulo de su propia carpeta. Cargando a mano el módulo anterior con los mismos datos sale `15,886949999999999` |
| H-04 · nombres de CSV, JSON y BC3 | pasa | falla |
| H-05 · ≥ 1,5 m libres al llegar a las 16 estancias | pasa | falla (Lavandería, Vestidor, Dormitorio sur) |
| H-06 · móvil, «Navegación» abierta: la hoja dice dónde están las herramientas de la escena (es y en) | pasa | falla (no hay nota) |
| H-07 · móvil: Diseñar muestra el ✓ de guardado, con su nombre y sin pisar nada | pasa | falla (oculto) |
| H-08 · red lenta (un script retrasado 8 s): ningún carácter chino en toda la carga | pasa | falla (116 caracteres durante ~3,75 s) |
| H-10 · IFC exportado y vuelto a importar entero: «Planta baja» y «Planta alta»; un nombre con chino no se toma | pasa | falla («Cota 0 m», «Cota 3 m») |
| H-09 · DXF exportado y reimportado: porche y patio sin computar, en es, en y zh | pasa | falla (0 estancias sin computar) |
| H-13 · dos pestañas: la atrasada avisa (es y en) y, si intenta guardar, dice «Cambios sin guardar» | pasa | falla (sigue «✓ Guardado») |
| H-14 · proyecto con muros curvos sin activar, por JSON y por ZIP (es y en): el aviso dice que no se puede abrir y no cambia nada | pasa | falla («… puedes abrir y consultar…») |
| H-15 · PDF vectorial de las dos plantas: mismos muros, todas las ventanas y correderas y todas las puertas menos una por planta | pasa | falla (51 muros en lugar de 29) |
| H-16 · móvil: el DXF importado se ve sin cajón encima; «← Cerrar herramientas» vuelve al inspector | pasa | falla (el cajón tapa el plano) |
| H-17 · DXF externo: la ficha de la terraza propone dejarla fuera; con el botón sale de la útil, deshacer la devuelve, un dormitorio no recibe la propuesta | pasa | falla (no hay propuesta) |
| H-18 · la casilla de la ficha deja fuera o dentro de la útil una estancia (porche y salón), con deshacer, y en inglés | pasa | falla (no existe la casilla) |
| H-19 · el navegador no guarda `Blob` en IndexedDB (lo rechaza, o aborta): la imagen entra, se lee como `Blob` igual y sigue tras recargar (2 pruebas) | pasa | falla («Blob en IndexedDB no admitido» / «revisa el espacio disponible») |
| H-19 · si no es por espacio, el aviso no culpa al espacio | pasa | falla |
| H-20 · imán de ángulo de 5° con los tramos de la curva de la casa | pasa | falla (`arco-1` movido 110 mm) |
| H-20 · vértice más cercano, no el primero, y el final no se engancha a su inicio | pasa | falla |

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

Tras el arreglo de H-14, los archivos de importación y de la activación de los muros curvos (uno tras otro, mismas condiciones): **14 archivos, 127 pruebas, 0 fallos** (`op07-s8-activation` 7, `op07-s8-codex-probes` 7, `op07-s8-activation.browser` 4, `op07-s8b-intent.browser` 4, `upload.browser` 22, `building.browser` 3, `g02-dxf.browser` 3, `ifc-roundtrip.browser` 6, `multiformat-guide.browser` 9, `guide.browser` 5, `photo-project.browser` 4, `browser` 39, `no-chinese-display.browser` 7, `examen-almendro-arreglos.browser` 7).

Tras H-15 y el ajuste de H-14 con ZIP (uno tras otro, mismas condiciones): `plan-intake` 15, `al04-plan-rules-rooms` 23, `al05-plan-rules-circulation` 20, `g02-dxf` 6, `op07-s6-dxf` 2, `upload.browser` 22, `multiformat-guide.browser` 9, `g02-dxf.browser` 3, `photo-project.browser` 4, `no-chinese-display.browser` 7, `building` 14, `building-project-1-6` 1, `building.browser` 3, `ast01-levels-card.browser` 4, `op07-s8-activation.browser` 4, `op07-s8b-intent.browser` 4, `op07-s8-activation` 7, `op07-s8-codex-probes` 7 y `examen-almendro-arreglos.browser` 8: **19 archivos, 163 pruebas, 0 fallos**. En una primera pasada `examen-almendro-arreglos` dio 7 de 8: la prueba de H-14 leyó el aviso contradictorio que se veía un instante con ZIP (ver la nota de H-14); se arregló y el archivo entero pasa 8 de 8.

Tras H-18 (uno tras otro, mismas condiciones): `k4-room-type.browser` 3, `ux03-wall-faces` 1, `browser` 39, `no-chinese-display.browser` 7, `examen-almendro-arreglos.browser` 9, `r02a-activation` 3, `r02a-ceiling-bridge` 6 y `r03-cabinet-audit` 6: **8 archivos, 74 pruebas, 0 fallos**.

Tras H-06, H-07, H-08, H-16, H-19 y H-20 (uno tras otro, mismas condiciones), con el código final del lote: `examen-almendro-arreglos.browser` 18, `examen-almendro-correcciones` 6, `tracing` 21, `no-chinese-display.browser` 7, `first-paint-language.browser` 2, `ui-language.browser` 3, `language-home-navigation.browser` 7, `nav3d.browser` 6, `nav3d-waypoint.browser` 9, `movil-revision.browser` 13, `perla-done.browser` 2, `premium-shell.browser` 5, `panel-pattern.browser` 12, `building.browser` 3, `integration-v1.browser` 3, `opening-contextual.browser` 9 y `browser` 39: **17 archivos, 165 pruebas, 0 fallos**. Antes, los que leen o escriben el almacén de imágenes (H-19): `a0-writer-fence` 18, `building` 3, `ent-g7-correcciones` 6, `expediente` 4, `f0-2c-backup` 6, `f0-2c-core` 11, `f0-2c-migration` 11, `f0-3-actions` 7, `f0-3-status-ui` 6, `gov08-view-isolation` 8, `multiformat-guide` 9, `opening-contextual` 9, `p0-mue01-gc` 6, `persistence` 21, `photo-project` 4, `presentation-batch` 9, `room-layout` 5 y `variants` 4 (todos `.browser`): **18 archivos, 147 pruebas, 0 fallos**; esa tanda corrió con H-19 ya terminado y el resto del lote todavía escribiéndose.

Comprobado además en la app con el calco real de la entrada 10 (la casa entera a toques, `imagenes.cjs` de la rama del examen): ordenador 16 de 16, Android 16 de 16 e iPhone (WebKit) 16 de 17; antes, 15, 14 y ninguna imagen. La fila que queda en el iPhone es la de la nota de H-20.

Tras H-10 y H-17 (uno tras otro, mismas condiciones): `examen-almendro-arreglos.browser` 20, `plan-intake` 15, `g02-dxf` 6, `op07-s6-dxf` 2, `ifc-roundtrip.browser` 6, `psc37-ifc-identidad.browser` 5, `building` 14, `building.browser` 3, `upload.browser` 22, `multiformat-guide.browser` 9, `k4-room-type.browser` 3, `no-chinese-display.browser` 7 y `browser` 39: **13 archivos, 151 pruebas, 0 fallos**.

No se ha ejecutado la batería completa del repositorio ni la CI (GitHub Actions no autorizado). Solo Chromium; Firefox y WebKit no se han probado con estos arreglos.

## Lo que no se arregla aquí

- **H-01 (P2 provisional), memoria en el paseo con bloqueo del puntero:** solo se ha visto en Chromium sin ventana con GL por software. No se toca sin confirmarlo antes en un Chrome real con GPU.
- **H-12 (P3), la licencia del ZIP de Blender lleva una sección en chino:** es un texto legal; quitar esa sección o elegirla por idioma lo decide el propietario.
- **H-14 (resto):** abrir en modo consulta un proyecto con muros curvos toca OP-07, que no se activa en código. Lo decide el propietario.
- **H-15 (resto):** las estancias del PDF vectorial necesitan leer los textos de las estancias del dibujo (véase más abajo, si se ha hecho).
- **Observación H-21 (P3, nueva), sugerencia de tipo «Salón» para «Terraza sobre el salon»:** `roomFamilyFromName` (`js/project-core.js`) toma la primera palabra que encaja, en un orden documentado («Cocina-comedor» → comedor). Cambiar ese orden afecta a las reglas del plano (`plan-rules-*.js`) y a la Presentación; además «Salón con terraza» pediría lo contrario. Es una sugerencia que la persona tiene que aceptar. No se toca.
- **Observación del IVA por partida:** es una decisión de producto. Se deja como está.
