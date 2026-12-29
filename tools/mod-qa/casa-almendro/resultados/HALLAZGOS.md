# Examen Casa Almendro · Hallazgos

> **Copia del 29/12/2026** desde `claude/examen-casa-almendro` (`158b51f3964016a403fcfbd4ecf2fd76b139009f`). Las capturas, vídeos y datos que cita están solo en esa rama. El examen se hizo sobre `0e99b7ef`; los arreglos están ya en la unión, salvo lo que indica [el handoff](../../HANDOFF-2026-12-29.md).


Ventana 2. Solo se prueba y se anota; no se cambia código de la aplicación.

**Código probado:** commit `0e99b7efced5504949d14df2d37cf949bcddb25f`. Coincide con `274c487b2558034e446f564358eea828f919c0f6`: la unión solo añadió documentación y el instalador de WebKit. En la rama, todo lo que hay fuera de `tools/` y `vercel.json` es igual a 0e99b7ef.

**Cómo se ejecutó:**
- Servidor local, Chromium con SwiftShader (GL por software) y `LANG=C.UTF-8`.
- Guion: `tools/mod-qa/casa-almendro/examen.cjs`.
- Cada hallazgo se repitió una vez a solas antes de apuntarlo.

**Severidad:** P0 bloquea el uso · P1 grave · P2 importante · P3 menor.

## Resumen

| N.º | Severidad | Formato · dispositivo | Hallazgo |
|---|---|---|---|
| H-01 | P2 (provisional) | JSON · ordenador | El paseo con bloqueo del puntero hace crecer la memoria hasta que la página cae. En este contenedor; sin confirmar en un equipo real |
| H-02 | P2 | JSON · ordenador, Android e iPhone | «Ver como cliente» da un motivo falso («abre la vista 3D») en un edificio de 2 plantas |
| H-03 | P3 | JSON · ordenador | El CSV del presupuesto escribe cantidades con ruido de coma flotante (`15,886949999999999`) |
| H-04 | P3 | JSON · ordenador | El nombre de los archivos del presupuesto repite la planta: `…-planta-baja-planta-baja.csv` |
| H-05 | P3 | JSON · ordenador | La llegada del paseo a algunas estancias encara una pared a muy corta distancia |
| H-06 | P3 | JSON · Android | En el móvil, la hoja «Navegación» del 3D tapa la barra de herramientas 3D (Sección, Luz solar, Noche, «Herramientas 3D») |
| H-07 | P3 | JSON · Android e iPhone | En Diseñar, el móvil no muestra ninguna confirmación de guardado («✓ Guardado» se oculta a 760 px o menos) |
| H-08 | P2 | Cualquier entrada · ordenador y móvil | Con una red lenta, la interfaz en español enseña unos segundos 116 caracteres chinos (barra superior, Construir, Inspector…) hasta que termina de cargar |
| H-09 | P2 | JSON · ordenador (ida y vuelta) | Al volver a importar el DXF exportado, el porche y el patio pasan a computar: la superficie útil de la planta baja sube de 120,51 a 148,04 m² |
| H-10 | P3 | JSON · ordenador (ida y vuelta) | Al volver a importar el IFC, las plantas pierden su nombre («Planta baja» → «Cota 0 m») y el proyecto se llama como el archivo |
| H-11 | P2 | JSON · ordenador (Blender) | En el render de Blender, todos los muros con acabado salen blancos: se pierden la fachada azul, el muro curvo del patio y los alicatados |
| H-12 | P3 | Escena para Blender · cualquier dispositivo | La licencia que va dentro del ZIP (`LICENCIA-SCRIPTS.txt`) incluye una sección en chino, también para quien trabaja en español o inglés |
| H-13 | P3 | JSON · ordenador (§6, dos pestañas) | La pestaña que se queda atrás sigue diciendo «✓ Guardado» cuando otra ya ha guardado un cambio del mismo proyecto |
| H-14 | P2 | Muros curvos · Preview y local sin activar (§6) | Un proyecto con muros curvos o inclinados no se puede abrir; el aviso dice «Importación rechazada» y a la vez «puedes abrir y consultar un proyecto que los tenga» |
| H-15 | P2 | Entrada 6 · PDF vectorial · todos los dispositivos, local y Preview | La casa que sale del PDF no es la casa: en la planta baja 51 muros (29), ninguna puerta ni ventana y 3 de 8 estancias |
| H-16 | P3 | Entradas 4, 5, 6, 7 y 9 · Android e iPhone | Tras importar un plano (PDF vectorial, DXF o RoomPlan), se abre encima del plano el panel para calcar una imagen («Añade la imagen · Marca dos puntos · Calibrar»), que no aplica; «Cerrar herramientas» cierra el cajón entero |
| H-17 | P3 | Entradas 4, 5, 7 y 9 · ordenador | Al importar un archivo que no trae estancias (DXF externo, RoomPlan, PDF), el porche y el patio no salen y la terraza sobre el salón computa como superficie útil (planta alta 119,47 m² en lugar de 84,64) |
| H-18 | P2 | Entradas de imagen (10–18) · ordenador | No hay forma en la interfaz de dejar una estancia fuera de la superficie útil: la planta baja calcada a mano da 148,04 m² en lugar de 120,51, porque el porche y el patio cuentan |
| H-19 | P2 (provisional) | Cualquier imagen · iPhone (WebKit emulado) | No entra ninguna imagen: IndexedDB rechaza guardar el archivo como `Blob` y el aviso dice «revisa el espacio disponible», que no es la causa. Sin confirmar en un iPhone real |
| H-20 | P3 | Entradas de imagen · ordenador y, más, Android | Con «Ajuste» activado, el muro curvo calcado por tramos se deforma: cada tramo se redondea a 45° y, en el teléfono, el ajuste a 10 px de pantalla salta a puntos a unos 0,4 m |
| H-22 | P3 | Entrada 19 · foto de móvil girada · todos los dispositivos | La calibración solo escala: con la foto girada 1,6° y el ajuste a 45°/90°, cada muro sale recto y la casa se separa de la foto (ancho 14 780 mm en lugar de 14 600). La app no avisa, aunque ya conoce el giro |
| H-23 | P2 (emulado) | Entrada 19 · iPhone (WebKit emulado) | Un toque en el plano a 10 px de «1:60 · 1:100» dibuja el punto **y** abre el menú de escalas (WebKit lleva el clic al control cercano). El menú tapa el plano y el toque siguiente pulsa «1:60»: cambia el zoom y los muros siguientes caen mal |
| H-24 | P3 | Cualquier entrada · ES | En español, varias superficies salen con punto decimal («Estancia · 10.25 m²»): `toFixed` sin formato del idioma en al menos 15 sitios de 6 módulos |

No hay P0 ni P1 confirmados.

**Preview (16ebedba), entrada 1:** sin hallazgos nuevos de la app. Se repiten H-01, H-02 y H-07, y los dos avisos de «Verificar» que 0e99b7ef ya corrige (no se cuentan como nuevos). H-08 salió en la Preview y se confirmó en local. Véase RESULTADO.md.

**Arreglos propuestos (rama aparte, sin fusionar):** en `claude/examen-arreglos`, base 0e99b7ef. Último commit `b5030135585a00b7091bbaf52b4e9ee0b514d82d`.

| Hallazgo | Commit | Alcance |
|---|---|---|
| H-02, H-03, H-04, H-05 | `d4d1f378` (código en `912c6eb0`) | completos |
| H-06 | `c7241b81` | una nota en la hoja; la barra sigue oculta por DIS-07 |
| H-07, H-08, H-16, H-19, H-20 | `c7241b81` | completos (H-19 y H-20, solo en emulación) |
| H-09 | `b59f8301` | completo |
| H-10 | `de969285` | nombres de planta del IFC de RUBIK; el nombre del proyecto, no |
| H-11 | `59f1444e` | completo |
| H-13 | `2dd628b0` | completo |
| H-14 | `4b445353` y `123d26d0` | solo el aviso: abrir en modo consulta toca OP-07 y lo decide la ventana 1 |
| H-15 | `123d26d0` y `14ce1ca9` | muros, ventanas, puertas y las estancias que cierran muros; el porche y el patio, no |
| H-17 | `de969285` | propuesta en la ficha; decide la persona |
| H-18 | `6b8474e0` | completo |
| H-22 | `591afe6c` | propuesta «Enderezar la imagen» tras calibrar; sin muros dibujados |
| H-23 | `b5030135` | completo (solo comprobado en emulación) |

- Cada arreglo lleva una prueba en `tests/examen-almendro-arreglos.browser.test.cjs` que falla con el código anterior (24 pruebas).
- Regresiones, una tras cada tanda, solo en Chromium:
  - tras la tanda de c7241b81: 17 archivos, 165 pruebas, 0 fallos;
  - tras H-10 y H-17: 13 archivos, 151 pruebas, 0 fallos;
  - tras el segundo corte de H-15: 21 archivos, 256 pruebas, 0 fallos;
  - tras H-22: 11 archivos, 149 pruebas, 0 fallos;
  - tras H-23: 7 archivos, 129 pruebas, 0 fallos.
- Detalle en `tools/mod-qa/casa-almendro/ARREGLOS-EXAMEN.md` de esa rama.
- El examen sigue probando 0e99b7ef: estos hallazgos siguen abiertos aquí hasta que la ventana 1 decida.
- Sin arreglo, para decidir:
  - H-01: necesita un equipo con GPU;
  - H-12: texto legal;
  - H-14 (resto): OP-07;
  - H-21: observación nueva, sugerencia de tipo;
  - H-24: necesita un formateador de números único (como `nm()` para los nombres), no un parche por pantalla;
  - el IVA por partida: decisión de producto.

## H-01 · El paseo con bloqueo del puntero agota la memoria (P2 provisional)

- **Formato y dispositivo:** entrada 1 (JSON), ordenador. Chromium sin ventana, GL por software (SwiftShader).
- **Pasos:**
  1. Subir `casa-almendro.json`.
  2. Abrir «Escena 3D», pulsar «Paseo» y «Empezar». El navegador concede el bloqueo del puntero.
  3. Ir con «Ir a una estancia» a Cocina y comedor, Salón, Baño de invitados…
- **Esperado:** recorrer las 4 estancias de la planta baja y las 3 de la planta alta, y salir del paseo.
- **Real:**
  - Cocina y Salón funcionan.
  - Después la página cae («Target crashed»): el sistema mata el proceso por falta de memoria a unos 13–14 GB.
  - Reproducido 3 veces a solas, con y sin grabación de vídeo. Las mediciones de memoria de abajo se hicieron con la máquina libre.
- **Diagnóstico medido** (scripts en el registro de la sesión):

  | Prueba | Fotogramas | Memoria |
  |---|---|---|
  | Paseo con bloqueo del puntero | ~1 por segundo | Crece unos 25 MB/s en el proceso de la página y también en el del navegador. Proceso de GPU estable (~365 MB) |
  | Órbita con dibujo continuo (arrastrando el ratón) | 183 en 40 s (~4,5/s) | Plana (~324 MB) |
  | El mismo paseo sin bloqueo del puntero (camino del joystick de la app) | — | Plana (~322 MB) |

  - En el paseo con bloqueo, el montículo de JS (~50–60 MB), las geometrías (1384) y las texturas (16) de three.js no cambian. Ni la consola ni la red muestran ninguna avalancha de mensajes o peticiones.
  - El 91,5 % del tiempo de CPU es nativo, `(program)`, no JS.
  - Por tanto, la memoria la dispara el camino con bloqueo del puntero, no el dibujo de la escena.
  - Con la misma regla, el paso 5 sin bloqueo del puntero pasa 12/12, con las dos plantas (`datos/e1-ordenador/p05-sin-bloqueo.json`).
- **Por qué es provisional:** solo se ha visto en Chromium sin ventana y con GL por software. Antes, el proyecto de ejemplo subió a ~7 GB y luego bajó por la recogida de basura: es memoria recuperable que aquí no se recupera a tiempo.
  - Si se reproduce en un Chrome de escritorio real con GPU, pasa a **P1**, porque impide el paseo en ordenador.
  - Si no se reproduce, queda como limitación del entorno de pruebas.
- **Lo que hace falta:** que alguien con un equipo real abra el paseo de Casa Almendro durante 2–3 minutos y mire la memoria de la pestaña en el Administrador de tareas de Chrome.
- **Capturas y vídeo:** `capturas/e1-ordenador/p05/`, `videos/e1-ordenador/e1-ordenador-p05.mp4`. Variante que pasa: `capturas/e1-ordenador/p05-sin-bloqueo/`, `videos/e1-ordenador/e1-ordenador-p05-sin-bloqueo.mp4`.
- **Archivo de código probable:** `index.html`, `startWalkInput` (~línea 5347, `requestPointerLock`) y el bucle del paseo con bloqueo (`walkCtl`). Es una hipótesis, no está localizado.

## H-02 · «Ver como cliente» da un motivo falso en un edificio de varias plantas (P2)

- **Formato y dispositivo:** entrada 1 (JSON), ordenador.
- **Pasos:** subir `casa-almendro.json` → Entregar → tarjeta P7 «Entrega al cliente» → «Ver como cliente →».
- **Esperado:** que se abra la vista del cliente o, si no se puede, que diga el motivo real y qué hacer.
- **Real:**
  - Sale el aviso «La vista del cliente necesita el 3D del proyecto: abre la vista 3D y vuelve a intentarlo.»
  - Seguí la instrucción (abrir 3D y volver a 2D; y también con el 3D activo) y el aviso se repite igual. El usuario da vueltas sin salida.
- **Causa leída en el código:**
  - `js/delivery-preview-ui.js:13` desactiva a propósito la visita privada en edificios de más de una planta (decisión V07 de Juanmaes83/floorplan-3d#324). Su propia tarjeta explica ese límite y ofrece «Abrir P1 Presentación 3D».
  - La ruta `client-view` (`js/professional-workspace-ui.js:464`) solo comprueba que el botón `#delivery3dPreview` esté activo y siempre da el motivo del 3D.
- **Repetición a solas:** sí, tres variantes (sin 3D, tras abrir el 3D y con el 3D activo). El resultado es idéntico.
- **Captura:** `capturas/e1-ordenador/p09/25.jpg`.
- **Archivo de código probable:** `js/professional-workspace-ui.js:464`.

## H-03 · Cantidades con ruido de coma flotante en el CSV del presupuesto (P3)

- **Formato y dispositivo:** entrada 1, ordenador. Las dos plantas.
- **Pasos:** Presupuestar → Editar partidas → «Descargar presupuesto (CSV)».
- **Esperado:** cantidades legibles, por ejemplo `15,887`.
- **Real:** 19 filas por planta con 9 o más decimales, por ejemplo `15,886949999999999` y `95,46399999999997`. Los importes sí salen bien: la suma de `subtotal_gross_eur` coincide al céntimo con el total de pantalla en las dos plantas.
- **Archivos:** `entregables/e1-ordenador/rubik-sota-presupuesto-casa-almendro-planta-*.csv`.
- **Archivo de código probable:** `js/budget-presentation.js` (`toCsv`).

## H-04 · El nombre de los archivos del presupuesto repite la planta (P3)

- **Pasos:** como en H-03, con CSV, JSON o BC3.
- **Real:** `rubik-sota-presupuesto-casa-almendro-planta-baja-planta-baja.csv`. El nombre del proyecto ya incluye «planta baja» y se le añade otra vez el ámbito.
- **Archivo de código probable:** `js/budget-ui.js:335–345`.

## H-05 · La llegada del paseo encara una pared a corta distancia (P3)

- **Pasos:** paseo → «Ir a una estancia» → Dormitorio sur o Dormitorio principal (planta alta).
- **Esperado:** una vista que deje ver la estancia.
- **Real:** la cámara llega mirando una pared o un mueble a muy poca distancia. En Dormitorio sur solo se ven pared y suelo.
- **Capturas:** `capturas/e1-ordenador/p05-sin-bloqueo/09.jpg` y `11.jpg`.
- **Archivo de código probable:** `index.html`, `walkToRoom` (~línea 5429).
- **En el móvil se nota más:** con la pantalla en vertical el campo de visión es estrecho, y 1,8 m libres ante una pared ya la llenan (iPhone, Baño principal: `capturas/e1-iphone/p05/09.jpg`).
- **Medida (las 16 estancias, distancia libre al frente a 1,6 m):** Vestidor 743 mm (armario), Dormitorio sur 1334 mm (armario), Lavandería 1415 mm. Con el arreglo: 1638, 2322 y 1980 mm.

---

## H-06 · En el móvil, la hoja «Navegación» tapa la barra de herramientas 3D (P3)

- **Dispositivo:** Android (Pixel 7, 412 × 915).
- **Pasos:** 3D → abrir «Navegación» (necesario para Exterior, Interior, plantas, Maqueta blanca o Mobiliario) → intentar usar Sección, Luz solar, Noche o el selector «Herramientas 3D».
- **Esperado:** las herramientas de la escena siguen al alcance, o la hoja dice cómo llegar a ellas.
- **Real:** la hoja ocupa la mitad inferior de la pantalla, justo donde está la barra de herramientas 3D (`.perla-canvas-top`, a unos 710 px de altura). Hay que cerrar la hoja con «×» para llegar a la barra, y volver a abrirla para cambiar de modo. Funciona, pero obliga a ir y volver.
- **Capturas:** `capturas/e1-android/p04/04.jpg` (hoja abierta; la barra no se ve).
- **Archivos de código probables:** `js/nav3d-ui.js` (panel `#nav3d`) y `js/perla-editor-ui.js` (barra `.perla-canvas-top` y selector `#design3dJump`).
- **No arreglado:** cómo convivir hoja y barra es una decisión de diseño (subir la barra sobre la hoja, meter las herramientas en la hoja o plegar la hoja al tocar la barra).

---
- **Arreglo (rama `claude/examen-arreglos`, c7241b81):** la barra sigue oculta con «Navegación» abierta, por la decisión de diseño DIS-07 («reducir competencia de controles»), que se respeta; la hoja dice arriba, a la vista al abrirla: «“Herramientas 3D”, Luz solar, Noche, Fachadas y Render… están en la barra de abajo: cierra este panel (✕) para usarlas.» (y en inglés). Con el código anterior, 0 de 8 botones de la barra se pueden tocar y nada lo explica. Si se quiere la barra visible con la hoja abierta, es una decisión de diseño.

## H-07 · En Diseñar, el móvil no confirma que se ha guardado (P3)

- **Dispositivo:** Android (Pixel 7, 412 × 915). Repetido dos veces, una de ellas a solas.
- **Pasos:** cargar la casa → quedarse en Diseñar → buscar la confirmación de guardado.
- **Esperado:** como en el ordenador, «✓ Guardado» a la vista mientras se edita.
- **Real:** no hay ninguna. La regla CSS `(max-width: 760px) body.perla .perla-left #perlaSaved` la oculta. El menú del proyecto solo explica qué significa «Guardado local», sin decir si está guardado. En Analizar, Presupuestar y Entregar sí aparece «✓ Guardado» en la cabecera.
- **Lo que sí funciona:** guardar. Recargar la página y cerrar y reabrir la pestaña conservan la casa (paso 10, 5 de 6).
- **Capturas:** `capturas/e1-android/p10/02.jpg` (Diseñar sin confirmación) y `capturas/e1-android/p11/03.jpg` («✓ Saved» en Analizar).
- **Archivos de código probables:** `css/movil-ux.css:75` (la regla que lo oculta) y `js/persistence-editor.js` (`#persistenceStatus`, que en esta vuelta tampoco tiene texto en ningún dispositivo).
- **No arreglado:** dónde poner la confirmación en una barra tan estrecha es una decisión de diseño.

---
- **Arreglo (rama `claude/examen-arreglos`, c7241b81):** el ✓ de guardado de la cabecera solo se oculta cuando la barra inferior muestra el estado («Guardado local», que solo existe con el almacén v2, hoy inactivo) y por debajo de 360 px, donde no cabe. Resultado: ✓ a la vista en Diseñar (Pixel 7, iPhone 13, 360 a 412 px). A 360 px, el nombre del proyecto se acorta a «C..».

## H-08 · Con una red lenta, se ve texto chino mientras carga (P2)

- **Por qué P2:** la regla permanente del propietario dice que en español o inglés **nunca** se muestra chino, y una conexión lenta de móvil es un uso normal. No bloquea el uso: el texto se traduce solo cuando termina la carga.
- **Cómo salió:** en la vuelta en la Preview, una carga lenta del paso 10 dejó chino a la vista (el guion lo detectó en el texto visible). Las capturas con chino no se publican.
- **Reproducción determinista (local):** `tools/mod-qa/casa-almendro/repro-h08-chino-red-lenta.cjs` retrasa 8 s `js/project-schema.js`, uno de los primeros scripts. Durante 3,5 s se ven 116 caracteres chinos en `uploadPlanBtn`, `roomPlanJoinQuick`, `uploadPlanHelp`, `tgLib`, `tgPanel`, `exportJsonQuick`, «2D Plan», «3D Scene», «Select», «Measure», «Demolish», `fit`… Repetido 3 veces, siempre igual.
- **Lo que no lo provoca:** si un script falla del todo (bloqueado), no queda chino a la vista (probados 4 archivos). El problema es el tiempo que pasa hasta traducir.
- **Causa:** el HTML estático de `index.html` trae 79 textos en chino como valor por defecto (con `data-en` / `data-es`). Los traduce `applyStaticLang()` (`index.html:1341`), que está en el script principal, después de más de 200 scripts externos. Hasta entonces el navegador ya ha pintado la barra con el chino.
- **Arreglos posibles (decide la ventana 1):** que el HTML estático lleve el texto en español y el chino pase a `data-zh`; o aplicar la traducción con un script pequeño justo después de la barra; u ocultar esos textos hasta traducirlos. El primero no depende del orden de carga, pero toca 79 textos de un archivo que comparten varios agentes. No se ha arreglado aquí por eso.
- **La guarda `tests/no-chinese-display.browser.test.cjs` no lo ve:** mira la interfaz ya cargada.
- **Arreglo (rama `claude/examen-arreglos`, c7241b81):** hasta `lang-ready`, los textos que esperan traducción (`data-en` y `#fullscreen`) siguen ocultos aunque el respaldo de 3 s enseñe la página. Con el script retrasado 8 s: 0 caracteres chinos durante toda la carga (antes, 116 durante unos 3,75 s).

## H-09 · El DXF reimportado cuenta el porche y el patio como superficie útil (P2)

- **Por qué P2:** cambia la superficie útil (+27,53 m², un 23 %), que alimenta mediciones, presupuesto y dossier. El usuario no recibe ningún aviso.
- **Reproducción:** exportar el DXF de la planta baja en Entregar y abrirlo en un editor limpio (`tools/mod-qa/casa-almendro/ida-vuelta.cjs`). Las 8 estancias vuelven con su nombre, pero todas computan; útil 148,04 m² frente a 120,51 m². Datos: `datos/ida-vuelta/resultado.json`.
- **Causa:** el propio DXF ya dice qué no computa: en la capa SURFACES escribe «17.45 m² · No computa» (`js/dxf-export.js:135`). El lector del DXF de RUBIK (`js/plan-intake.js`, capa ROOMS) solo lee el nombre y no mira esa marca, y `buildProject` pone entonces `countsTowardArea:true`.
- **Arreglo (rama `claude/examen-arreglos`, b59f8301):** el lector toma la marca de SURFACES dentro de cada estancia («No computa», «Excluded» o la de chino). Con el arreglo: 120,51 m² (`datos/ida-vuelta/resultado-con-arreglo.json`, `capturas/ida-vuelta/dxf-reimportado-con-arreglo.jpg`). La prueba nueva falla con el código anterior.
- **Lo que sigue sin viajar:** el tipo de estancia (cocina, terraza…), porque el DXF no lo escribe; tras reimportar, todas quedan «sin especificar». Deducirlo del nombre iría contra la regla del núcleo (`roomFamilyFromName` es una sugerencia que acepta una persona). Si se quiere, el exportador podría escribir el tipo; lo decide la ventana 1.

## H-10 · El IFC reimportado pierde el nombre de las plantas (P3)

- **Qué pasa:** el IFC exportado lleva «Planta baja» y «Planta alta» en `IfcBuildingStorey`. Al volver a importarlo, las plantas se llaman «Cota 0 m» y «Cota 3 m», y el proyecto «RUBIK-muros», el nombre del archivo. La geometría y la superficie útil vuelven iguales.
- **Causa:** el importador nombra cada planta por su cota (`js/plan-intake-ui.js:389`); `ifcLevels` no recoge el nombre del `IfcBuildingStorey`.
- **Por qué no se arregla en la rama aparte:** el nombre de la planta se muestra sin pasar por el embudo de nombres (`js/building-ui.js`, líneas 86 a 91). Un IFC de otra herramienta con plantas en chino pondría chino en pantalla, contra la regla del propietario. Hay que decidir antes cómo se muestran los nombres de planta importados (decide la ventana 1).
- **Arreglo (rama `claude/examen-arreglos`, de969285):** al volver a importar el IFC de RUBIK entero, cada planta toma el nombre de su `IfcBuildingStorey` («Planta baja», «Planta alta»); un nombre con caracteres chinos no se toma y esa planta sigue llamándose por su cota. **Límites:** un IFC de otra herramienta sigue nombrando por cotas; el nombre del proyecto sigue saliendo del archivo, porque el exportador escribe `RUBIK` en `IfcProject` e `IfcBuilding` (es la marca con que el lector reconoce sus archivos) y cambiarlo toca la identidad del IFC (PSC-37).

## H-11 · En Blender, los muros con acabado salen blancos (P2)

- **Por qué P2:** el render es una entrega para el cliente y el color de la fachada es una decisión de proyecto. Sin aviso al usuario: el LEEME del ZIP dice que «las superficies con textura llegan con su color».
- **Reproducción:** Entregar › Escena para Blender › «Preparar escena…» y descargar; importar y renderizar con `bpy` 5.3.1 (RESULTADO, apartado Blender). Comparar `blender/antes/exterior.jpg` con `blender/exterior-en-rubik.jpg`, y `blender/antes/rom_almendro-baja-invitados.jpg` con `blender/referencia-rubik.jpg`.
- **Causa:** en el visor, revoco, alicatado o ladrillo son texturas sobre un color base blanco. El ZIP no lleva texturas (`js/scene-capture-core.js`, `material()`) y el GLB guarda ese blanco (`rubik:surface:#ffffff`). El render ya sustituía el color de los suelos texturizados por el de su material del proyecto (`scripts/interop/blender-scene-render.py`, «textured floors coloured from their project material»), pero no hacía lo mismo con los muros, y `rubik-estancias.json` no llevaba el color de los muros.
- **Arreglo (rama `claude/examen-arreglos`, 59f1444e):** `rubik-estancias.json` 1.4.0 (aditivo) añade `walls` con el color del material de cada muro, y el render colorea con él las caras que eran textura y lo declara. Probado de punta a punta (ZIP de la app, preparación, 6 vistas y reapertura): `blender/con-arreglo/`.

## H-12 · La licencia del ZIP de Blender lleva texto en chino (P3)

- **Qué pasa:** `LICENCIA-SCRIPTS.txt`, dentro del ZIP de la escena, tiene tres secciones: ES, EN y ZH. Quien descarga en español o inglés recibe un entregable con texto en chino, y la regla del propietario dice que nunca se muestra chino en ES o EN, tampoco en entregables.
- **Causa:** el archivo es fijo (`scripts/interop/blender-kit/LICENCIA-SCRIPTS.txt`) y se copia tal cual, sea cual sea el idioma.
- **Por qué no se arregla en la rama aparte:** es un texto legal. Quitar la sección o elegirla por idioma lo decide el propietario.

## H-13 · Con dos pestañas, la que queda atrás sigue diciendo «✓ Guardado» (P3)

- **Qué pasa:** con la casa abierta en las pestañas A y B, A quita un mueble y guarda. B sigue mostrando 44 muebles y «✓ Guardado». Solo al editar en B aparece «No se pudo guardar: otra pestaña de RUBIK ha cambiado este proyecto. Descarga una copia (JSON) y recarga la página.» Repetida a solas: igual.
- **Por qué P3:** no se pierde nada, porque la colección se niega a sobrescribir (`js/project-library.js`, `rebase()`). Pero quien trabaja en B cree que lo que ve es lo último y puede seguir trabajando sobre una copia vieja.
- **Causa:** el aviso de la cabecera (`js/perla-saved.js`) solo conoce «guardado» y «error», y nada le avisa cuando otra pestaña escribe.
- **Arreglo (rama `claude/examen-arreglos`, 2dd628b0):** cuando otra pestaña guarda el MISMO proyecto (evento `storage` y la misma regla que ya usaba `rebase()`), el aviso pasa a «Hay una versión más reciente en otra pestaña», en color de aviso, hasta recargar. Si la otra pestaña solo cambia otro proyecto, no avisa, porque esta puede seguir. Prueba en el navegador con dos pestañas (falla con el código del examen) y prueba unitaria de la regla.

## H-14 · Sin activar los muros curvos, un proyecto que los tiene no se abre, y el aviso dice que sí (P2)

- **Qué pasa:** en la Preview (y en local, en el estado por defecto) se sube `casa-almendro-curva.json` por «Subir un plano» o por «Importar JSON». El archivo se rechaza y aparece: «Importación rechazada: No se ha guardado: Los muros curvos e inclinados todavía no están activados en RUBIK: puedes abrir y consultar un proyecto que los tenga, pero no crearlos ni guardar cambios en él…». Lo guardado no cambia. Repetido a solas en la Preview, con la máquina libre: igual. Con un ZIP de edificio, lo mismo.
- **Por qué P2:** §6 del examen pide que el archivo se abra, se vea en 2D y 3D, se mida y se exporte, avisando de que no se puede editar. No se puede hacer nada de eso, y el aviso afirma lo contrario de lo que acaba de pasar. No hay pérdida de datos.
- **Causa:** el contrato de activación (`js/project-core.js`, OP-07 S8) separa «lectura compatible» de «edición». Pero abrir un archivo es importarlo a la colección del navegador, y la puerta de escritura (`js/persistence-editor.js`, `guarded`) se niega a guardar un proyecto 2.x sin activación. No hay forma de abrir un 2.x sin guardarlo. La lectura compatible solo vale para un 2.x que ya estaba guardado de cuando la función estaba activa. El aviso es el de una edición (`ACTIVATION_PENDING`), no el de una importación.
- **Con la función activada en la página de la prueba (solo en local):** el mismo archivo se abre y todo funciona (16/16, véase RESULTADO).
- **Arreglo parcial (rama `claude/examen-arreglos`, 4b445353; con ZIP completado en 123d26d0):** al importar, el aviso dice la verdad: «Este proyecto usa muros curvos o inclinados, que todavía no están activados en RUBIK: por ahora no se puede abrir aquí. No ha cambiado nada de lo que tenías.» (también en inglés y chino). Vale para JSON y para ZIP.
- **Lo que queda para decidir (ventana 1 o el propietario):** abrir un 2.x en modo consulta, sin guardarlo en la colección, toca el contrato S7/S8 de escritores protegidos. No se cambia en la rama aparte.

## H-15 · El PDF vectorial no reproduce la casa (P2)

- **Qué pasa:** `planos/planta-baja.pdf` (dibujo vectorial, escala 1:100 detectada) da «51 muros, 0 puertas, 0 ventanas, 6 huecos y 3 estancias»; la planta alta, 46 muros, 0 puertas, 0 ventanas, 6 huecos y 6 estancias. La casa tiene 29 + 29 muros, 4 + 7 puertas, 11 + 9 ventanas y correderas, 3 + 0 pasos y 8 + 8 estancias. Igual en ordenador, Android e iPhone (el resultado lo decide el lector, no el navegador). En la Preview, otras cifras igual de malas (33 muros, 0 puertas, 12 ventanas, 12 huecos en la planta baja), porque sirve un `js/plan-intake.js` anterior (`28bcc8ac`).
- **Por qué P2:** es una de las entradas del examen y el resultado no sirve sin rehacer la casa a mano. El aviso sí pide revisar el resultado y no se pierde nada de lo que había.
- **Causa (comprobada con el propio PDF y el lector de la app):**
  1. Las ventanas del dibujo son un relleno blanco encima del muro negro. El lector (`pdfVectorExtract`) no mira el color y cuenta cada relleno blanco como un muro más.
  2. Los contornos discontinuos (porche, parcela) llegan como un solo relleno con cientos de trocitos, y también se leen como muro.
  3. La hoja y el arco de cada puerta llegan como 16 curvas cortas seguidas, y el lector solo reconoce un arco hecho de una sola curva.
- **Arreglo parcial (rama `claude/examen-arreglos`, 123d26d0):** blanco no es muro (color de relleno RGB, gris o CMYK), discontinua no es muro y arco en cadena es puerta. Resultado: planta baja 29 muros, 11 ventanas y correderas, 3 de 4 puertas y 3 pasos; planta alta 28 de 29 muros, 9 ventanas y correderas, 6 de 7 puertas. Prueba nueva que falla con el código anterior (51 muros) y pasa con el arreglo; regresión: 19 archivos, 163 pruebas, 0 fallos.
- **Lo que queda sin arreglar:**
  - Estancias: 3 de 8 y 6 de 8. El lector solo crea una estancia donde los muros cierran un recinto; el porche, el patio y los espacios abiertos entre sí no lo cierran. Hace falta otra regla (por ejemplo, cerrar por las etiquetas o por los pasos), y eso es una decisión de diseño.
  - Una puerta por planta (junto a un tramo de muro muy corto que el lector descarta). Probé a bajar ese límite y colocaba una puerta de 1000 mm donde no era: no se ha tocado.
  - Las correderas entran como ventanas, porque el dibujo las pinta igual.
- **Segundo corte (rama `claude/examen-arreglos`, 14ce1ca9):** las estancias. Una puerta pegada a un muro perpendicular cierra su tramo si hay un arco de puerta en el hueco; una estancia que el validador rechazaba por un pico de 5 mm se limpia y se valida otra vez; el nombre impreso en dos líneas se lee entero y la etiqueta va donde el plano lo imprime. Resultado: planta baja 6 estancias (todas las que cierran muros), 4 de 4 puertas y 120,78 m² útiles frente a 120,51 (+0,22 %); planta alta 8 de 8 estancias y 7 de 7 puertas. **Límites:** el porche y el patio no salen (ni en el original los cierran muros); la puerta cerrada mide 875 mm en lugar de 820; la terraza cuenta en la útil de la planta alta (119,47 m² frente a 84,64) y su ficha propone sacarla (H-17).

## H-16 · En el móvil, tras importar un plano sin imagen se abre encima el panel de calcar (P3)

- **Ampliado (27/12):** también sale tras importar los DXF (entradas 4 y 5), el PDF de dos páginas (7) y RoomPlan (9), en Android e iPhone. Además, «Cerrar herramientas» cierra el cajón entero: para ver la superficie útil hay que volver a tocar «Inspector».

- **Qué pasa:** en Android y en iPhone, al terminar «Importar muros con medidas» se abre el cajón «Plano propio · trazado manual» sobre el plano recién importado, con «1. Añade la imagen · 2. Marca dos puntos · 3. Indica la distancia…». El PDF vectorial ya trae la escala y no hay imagen que calibrar. En el ordenador sale el mismo panel a la derecha, sin tapar el plano.
- **Causa:** `adoptProject` (`js/tracing-ui.js`) muestra el panel de calcar en toda importación que no sea un proyecto RUBIK («para poder seguir calcando escaneos») y, en el móvil, abre el cajón (`drawer('panel',true)`).
- **No se arregla en la rama aparte:** decidir si el panel debe abrirse tras un PDF vectorial, un DXF o un IFC sin imagen cambia también esos flujos. Propuesta: en el móvil, no abrir el cajón cuando la importación no trae imagen.
- **Arreglo (rama `claude/examen-arreglos`, c7241b81):** tras importar un plano sin imagen, el cajón de calcar ya no se abre solo encima del plano (solo si hay una imagen que calibrar), y «← Cerrar herramientas» vuelve al inspector en lugar de cerrar el cajón entero.

## H-17 · Sin estancias en el archivo, el porche y el patio no salen y la terraza computa (P3)

- **Qué pasa:** con el DXF externo, el RoomPlan y el PDF vectorial, la app deduce las estancias de los muros. En la planta baja salen 6 de 8: faltan el porche y el patio. En la planta alta salen las 8, pero «Terraza sobre el salón» (34,83 m²) computa: superficie útil 119,47 m² en lugar de 84,64.
- **Por qué P3:** el proyecto se puede corregir a mano (crear el porche y el patio, marcar la terraza como no computable), y el aviso de importación pide revisar. Pero la superficie útil, que va al dossier y al presupuesto, sale mal sin que nada lo señale.
- **Causa:**
  1. El porche y el patio no están cerrados por muros (un lado abierto o una línea discontinua). La regla (`findRooms`) solo crea estancias en recintos cerrados.
  2. Un DXF externo y RoomPlan no dicen qué estancia computa. El nombre «Terraza…» va en el DXF, pero la app no deduce el tipo del nombre: es la decisión que ya se tomó en H-09 (`roomFamilyFromName` es solo una sugerencia que una persona debe aceptar).
- **Lo que no se puede pedir al archivo:** RoomPlan no trae nombres («Estancia 1…6») ni el grosor de los muros (por eso sus estancias salen algo mayores: 124,94 m² en la planta baja). Las correderas van en la capa de ventanas del DXF y del PDF y como puertas en RoomPlan.
- **No se arregla en la rama aparte, para decidir (ventana 1):** proponer como sugerencia, tras importar, «¿Marcar "Terraza sobre el salón" como no computable?» cuando el nombre lo sugiere, y avisar de etiquetas de estancia que no han quedado dentro de ninguna («Porche», «Patio del almendro»).
- **Arreglo (rama `claude/examen-arreglos`, de969285):** si una estancia que cuenta es terraza o balcón (por tipo o nombre) o se llama porche o patio, su ficha propone «No contar en la útil», con la frase «Sugerencia: las terrazas, los balcones, los porches y los patios no suelen contar en la superficie útil.». No cambia nada hasta que la persona lo pulsa, y deshacer lo devuelve. El porche y el patio que no se importan (no los cierran muros) siguen sin salir. **Observación nueva H-21 (P3, no se toca):** para «Terraza sobre el salon», la sugerencia de tipo que ya existía propone «Salón», porque la regla de nombres toma la primera palabra que encaja; cambiar su orden afecta a las reglas del plano.

## H-18 · No se puede dejar una estancia fuera de la superficie útil (P2)

- **Qué pasa:** al calcar la planta baja sobre la imagen salen los 29 muros, las 6 puertas, las 9 ventanas y las 8 estancias con su superficie exacta. Pero el porche y el patio cuentan como superficie útil (148,04 m² en lugar de 120,51) y la ficha de la estancia no ofrece nada para cambiarlo: solo tipo y nombre. Pasa con toda estancia trazada a mano o importada sin ese dato.
- **Por qué P2:** la superficie útil va al dossier, al informe y al presupuesto, y la persona no puede corregirla.
- **Causa:** el dato existe (`countsTowardArea`, «false para miradores, huecos técnicos, etc.» en el esquema) y la superficie útil, el IFC y las reglas de estancias lo respetan, pero ningún control de la interfaz lo cambia. Solo llega con los datos (JSON, ZIP, IFC y DXF de RUBIK).
- **Arreglo (rama `claude/examen-arreglos`, 6b8474e0):** casilla «Cuenta en la superficie útil» en «Datos de la estancia», con la ayuda «Desmárcala en porches, patios, terrazas y miradores.» Pasa por el deshacer y el guardado de siempre. Prueba nueva que falla sin el arreglo; regresión: 8 archivos, 74 pruebas, 0 fallos.

## H-19 · En el iPhone emulado no entra ninguna imagen, y el aviso culpa al espacio (P2 provisional)

- **Dónde:** subir cualquier imagen de plano (PNG, JPG, .jpeg, .jfif, .tiff, .heif) en el WebKit de Playwright emulando el iPhone 15. Formatos 9/13 (`datos/formatos-iphone/`, captura `capturas/formatos-iphone/03-jpeg.jpg`).
- **Qué se ve:** «No se pudo guardar o leer la imagen: revisa el espacio disponible.» El proyecto no cambia.
- **Causa comprobada aquí (sonda aparte):** en este WebKit, `IndexedDB.put(new Blob(…))` falla, y la transacción no da ningún error (`tx.error` vacío). `put(ArrayBuffer)` funciona. `js/local-images.js` guarda los bytes como `Blob` (`api.put`), y en `transact()` cualquier fallo de la transacción se presenta como falta de espacio.
- **Alcance sin confirmar:** el contexto de Playwright es efímero, como la navegación privada de Safari. Un iPhone real en navegación normal probablemente no se ve afectado. Hay que probarlo en un iPhone real, en Safari normal y en privado.
- **Por qué no se arregla en la rama aparte:** guardar `ArrayBuffer` + tipo en lugar de `Blob` cambia el formato del almacén `rubik-sota-images-v1`. Ese almacén también lo leen la migración a v2 (`js/store-v2-migrate.js`, que distingue `Blob` en su huella), el expediente y el empaquetado ZIP: es una decisión de persistencia para la ventana 1. Mientras tanto, el aviso podría dejar de culpar al espacio cuando la causa no es la cuota.
- **Repetición:** se repitió a solas con la máquina libre (sonda con PNG, JPG y .jpeg): el mismo aviso las tres veces.
- **Arreglo (rama `claude/examen-arreglos`, c7241b81):** si el navegador no deja guardar un `Blob` en IndexedDB, la imagen se guarda como sus bytes y se lee como un `Blob` igual; si el error no es de espacio, el aviso ya no culpa al espacio. Resultado en el iPhone emulado: formatos 13 de 13 y la imagen se calca (entrada 10, 16 de 17). No comprobado en un iPhone real.

## H-20 · Con «Ajuste», el muro curvo calcado por tramos se deforma (P3)

- **Dónde:** entradas de imagen, al trazar el muro curvo del patio tramo a tramo con «Ajuste» activado. En ordenador, la longitud total de muros sale un +0,3 % (dentro del margen). En Android sale un +0,8 % (fuera del ±0,5 %), y en la captura (`capturas/imagenes/e10-android/03-muros.jpg`) se ve el muro en zigzag.
- **Causa (código):** `js/tracing-ui.js:259`, la tolerancia del ajuste es `10/view.s`: 10 px de pantalla, que en el teléfono con el plano entero son unos 0,4 m. Además, `js/tracing-core.js:90` (`snap`) redondea la dirección de cada tramo nuevo a múltiplos de 45°.
- **Comprobación:** la misma vuelta en Android sin «Ajuste» da 88 323 mm, exacto (`datos/imagenes/e10-android-sin-ajuste/`).
- **Para decidir (ventana 1):** el ajuste a 45° es una ayuda deliberada. Las opciones son avisar de que hay que quitarlo para curvas, no redondear el ángulo cuando el tramo es corto, o dar una tolerancia en mm. No se arregla en la rama aparte: no hay una única corrección evidente.
- **Arreglo (rama `claude/examen-arreglos`, c7241b81):** el punto se engancha al vértice más cercano dentro de la tolerancia (no al primero), el final de un muro no se engancha a su propio inicio y el ángulo se endereza a 45°/90° solo cerca (imán de 5°). Entrada 10 con los arreglos: ordenador 16/16 y 88458 mm, Android 16/16 y 88458 mm (+0,15 %), iPhone 16/17 y 88289 mm (−0,04 %). La fila que falla en el iPhone (superficie de una estancia, 3,78 %) sale igual en Android si los toques se redondean a píxeles enteros (2,37 %), como hace WebKit: es la precisión del toque emulado, no del cálculo. No comprobado en un teléfono real (`datos/imagenes/e10-*-arreglos*`).

## H-22 · Con una foto girada, la casa calcada se separa de la foto (P3)

- **Dónde:** entrada 19 (`planos/foto-movil-girada.jpg`, orientación EXIF 6, la casa girada 1,63° en la foto). Ordenador con el código del examen: ancho 14 774 mm (±50 mm: falla). Android: 14 796 mm.
- **Causa (código):** `calibrate` fija `mmPerPixel` y no toca el giro de la imagen. El ajuste a 45°/90° endereza cada muro respecto al plano, no respecto a la imagen. Así que, cuanto más lejos del primer punto, más se separa (hasta unos 180 mm).
- **Lo que puede hacer la persona hoy:** escribir el ángulo en «Giro» antes de calibrar. Con el código del examen, así la entrada da 15/17 (falla H-20 en el arco y H-18).
- **Arreglo (rama `claude/examen-arreglos`, 591afe6c):** tras calibrar, si la cota se aparta del eje entre 0,25° y 15° y aún no hay muros, el panel lo explica y ofrece «Enderezar la imagen». La calibración y la segunda cota siguen valiendo; deshacer lo devuelve. No corrige la perspectiva: esta foto es casi afín (la segunda cota da +0,2 %).

## H-23 · En el iPhone, un toque en el plano junto a la barra de zoom abre el menú de escalas (P2 provisional)

- **Dónde:** entrada 19 en el iPhone emulado, con «Giro». La cota inferior de la casa (muro 11, y = 12 000) queda a unos 7 px de «1:60 · 1:100». El recorrido se interrumpía en el muro 14: el menú abierto tapaba el plano, el toque pulsaba «1:60» y los toques siguientes caían en la cabecera (idioma, 3D).
- **Comprobación aislada (WebKit, iPhone 15 emulado):**
  - a 3–6 px del control, sobre la propia barra, el menú se abre, y es lo esperado;
  - a 10 px, el plano recibe el toque **y** el menú se abre;
  - a 16 px o más, no se abre.
  - Es el ajuste del toque de WebKit (lleva el clic al control más cercano).
- **Arreglo (rama `claude/examen-arreglos`, b5030135):**
  - un clic cuyo toque empezó en el plano no se entrega fuera de él;
  - el toque sigue dibujando, y la barra y el ratón no cambian;
  - con el arreglo, la entrada 19 llega al final en el iPhone.
  - Sin confirmar en un iPhone físico.

## H-24 · En español, algunas superficies salen con punto decimal (P3)

- **Dónde:** la ficha de una estancia en el móvil dice «Estancia · 10.25 m²», mientras que el resto de la ficha escribe «10,25».
- **Causa (código):** `toFixed(…)` seguido de «m²», sin formato del idioma, en al menos 15 sitios. Están en `index.html`, `js/presentation-ui.js`, `js/room-layout-ui.js`, `js/room-layout.js`, `js/dxf-export.js` y `js/smart-furnishing-ui.js`; el DXF puede llevar punto a propósito.
- **No se arregla en la rama aparte:** hace falta un formateador único y decidir dónde se queda el punto (archivos para otras herramientas).

## Observaciones (no son fallos)

- **IVA redondeado por partida:**
  - La plataforma redondea al céntimo el neto, el IVA y el bruto de cada partida, y después suma (`js/budget-core.js:334–337`). El total de pantalla cuadra exactamente con esa regla en las dos plantas.
  - En la planta alta da 26.322,15 €; aplicar el 10 % sobre la base total daría 26.322,06 € (9 céntimos menos). En la planta baja, las dos formas dan 30.252,18 €.
  - Es una decisión de producto que conviene confirmar con quien vaya a emitir el presupuesto.
- **Cotas exteriores:** la importación del JSON muestra 14.850 × 12.250 mm; los 14.600 × 12.000 del examen son a ejes de muro.
- **Nombre del proyecto activo:** tras importar, la tarjeta de bienvenida y la cabecera dicen «Casa Almendro · planta baja»: es el nombre de la planta activa, no el del edificio.
- **«Abrir copia del chalet» (Villa Linde):** sustituye la casa activa sin preguntar. La casa queda guardada y es una copia de ejemplo, por diseño. El guion lo hace al final para no contaminar el resto.
- **Sin conexión no se abre:** con la casa ya abierta, todo sigue funcionando y se guarda; pero recargar sin red da el error del navegador porque no hay service worker. Es coherente con una app web sin modo sin conexión; si se quiere, sería una mejora, no un arreglo.
- **Riel de cortina en mitad de la estancia:** el editor de techos acepta un riel lejos de cualquier ventana y lo deja «Revisable». No es un fallo (queda para revisar), pero un aviso de «sin ventana cerca» ayudaría.
- **Dossier económico:** «Imprimir / Guardar PDF» está desactivado hasta preparar el presupuesto, y el diálogo lo explica. Es correcto.

## Condiciones del entorno (resueltas; no son fallos de la app)

- **Explicado (27/12) · la Preview no terminaba de cargar:** en la primera carga contesta 403 a decenas de archivos CSS y JS, y la app arranca incompleta. Al volver a cargar contesta todo. Es el servidor o su protección, no la app. Las pruebas que fallaron por esto se repitieron tras una carga de calentamiento.
- **Sin resolver · la Preview sirve un lector de planos anterior a 0e99b7ef** (`js/plan-intake.js` de `28bcc8ac`). Con ella, el DXF externo sale con 65 muros y 1 estancia por planta, y el PDF y RoomPlan con otras cifras. No se anota como hallazgo de 0e99b7ef, pero la Preview no sirve para aprobar estas entradas hasta que sirva el commit examinado.

- **Nombres de descarga:**
  - Sin `LANG`, el Chromium de este contenedor guarda como `download` todo archivo cuyo nombre lleve «·» (lo vi con el DXF `Casa Almendro · planta baja - Planta baja.dxf`).
  - Con `LANG=C.UTF-8` se guarda con su nombre, y WebKit lo conserva siempre.
  - Todas las vueltas publicadas se hicieron con `LANG=C.UTF-8`.
- **Red de esta sesión hacia la Preview:**
  - En la primera vuelta, 6 cargas de página fallaron con `net::ERR_TUNNEL_CONNECTION_FAILED`: el proxy de la sesión no abrió la conexión. Fue mientras el paseo con bloqueo (H-01) agotaba la memoria de la máquina.
  - Repetidos a solas, con la máquina libre, todos esos pasos pasan, y 6 cargas seguidas tardan de 3 a 4 s sin fallos.
  - `vercel.live` (la barra de comentarios que Vercel añade a las Preview) responde 403 porque la red de la sesión no lo permite. No afecta a la app.
- **Indicio no confirmado (no se cuenta como hallazgo):** al arrastrar en órbita, el contador de oyentes de eventos subió de 1525 a 1775 en 40 s. No he comprobado si vuelve a bajar.
