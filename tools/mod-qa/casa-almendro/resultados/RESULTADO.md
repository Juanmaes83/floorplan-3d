# Examen Casa Almendro · Resultado (ventana 2)

> **Copia del 29/12/2026** desde `claude/examen-casa-almendro` (`158b51f3964016a403fcfbd4ecf2fd76b139009f`). Las capturas, vídeos y datos que cita están solo en esa rama. El examen se hizo sobre `0e99b7ef`; los arreglos están ya en la unión, salvo lo que indica [el handoff](../../HANDOFF-2026-12-29.md).


**Estado: entrada 1 (JSON) terminada en ordenador, Android e iPhone, y su vuelta en la Preview (ordenador y Android). Entrada 6 (PDF vectorial): falla (H-15). Entradas 3 (IFC): pasa; 4, 5, 7 y 9: fallan. Imágenes 8 y 10–18: fallan solo por H-18 en ordenador; en Android además por H-20, y en iPhone no entra ninguna imagen (H-19). Entrada 2 (ZIP): igual que la 1 en los tres dispositivos. Las entradas 3 a 9 dan en el teléfono lo mismo que en ordenador.** Este documento se amplía al terminar cada entrada; no se borra lo anterior.

## Qué se probó y con qué

| | |
|---|---|
| Repositorio | Juanmaes83/floorplan-3d |
| Rama de resultados | `claude/examen-casa-almendro` (despliegues desactivados en `vercel.json`) |
| Código de la app probado | `0e99b7efced5504949d14df2d37cf949bcddb25f`. Igual a `274c487b2558034e446f564358eea828f919c0f6`: la unión solo trajo documentación y el instalador de WebKit |
| Servidor | Local (`python3 -m http.server`), no la Preview |
| Navegador del ordenador | Chromium de Playwright, ventana 1152×720 (capturas a 1440×900), GL por software (SwiftShader), `LANG=C.UTF-8` |
| Android | El mismo Chromium emulando un Pixel 7 (412×915, táctil). Capturas reducidas a 540 px de ancho; vídeos de 354×720 |
| iPhone | WebKit 26.6 de Playwright (motor de Safari) emulando un iPhone 15 (393×659, táctil), con WebGL2. No es Safari en un iPhone real. Capturas a 540 px de ancho; vídeos de 428×720 |
| Guion | `tools/mod-qa/casa-almendro/examen.cjs`, que crea un contexto y un vídeo por paso |
| Fecha | 23/12/2026 a 28/12/2026 |

Estados posibles: **pasa · falla · no ejecutado (motivo) · pendiente de permiso**.

## Matriz · entrada 1 (JSON)

| Paso | Ordenador | Android | iPhone |
|---|---|---|---|
| 1 Entrar (botón y arrastrar) | pasa (4/4) | pasa (3/3). Arrastrar el archivo: no aplica en el móvil | pasa (3/3). Arrastrar: no aplica |
| 2 Diseñar 2D (muro, puerta, ventana, mueble, suelo, pared, deshacer/rehacer) | pasa (12/12) | pasa (12/12) | pasa (12/12) |
| 3 Escalera y plantas | pasa (4/4) | pasa (4/4) | pasa (4/4) |
| 4 3D (exterior, interior, sección, sol, noche, maqueta blanca, mobiliario) | pasa (11/11). Techos: no ejecutado (la escena 3D no tiene control de techos; se prueban en §6) | pasa (11/11). Techos: no ejecutado (como en ordenador). Véase H-06 | pasa (11/11). Techos: no ejecutado |
| 5 Paseo por 7 estancias en 2 plantas | **falla** (H-01, en este contenedor). Sin bloqueo del puntero: pasa (12/12) | pasa (11/11). En el móvil no hay bloqueo del puntero: se usa el joystick. En horizontal: pasa (11/11) | pasa (11/11), con el joystick. En horizontal: pasa (11/11) |
| 6 Verificar, materiales, carpintería y lámina | pasa (6/6) | pasa (6/6) | pasa (6/6) |
| 7 Analizar (todas las herramientas) | pasa (16/16) | pasa (16/16) | pasa (16/16) |
| 8 Presupuestar (precios, IVA 10 %, exportar/importar, plan de obra) | pasa (23/23) | pasa (23/23) | pasa (23/23) |
| 9 Entregar (marca, dossier, archivo cliente, DXF, todas las rutas) | **falla** (30/31, H-02) | **falla** (30/31, H-02, el mismo que en ordenador) | **falla** (30/31, H-02) |
| 10 Guardar (recargar, reabrir, JSON y ZIP de ida y vuelta) | pasa (6/6) | **falla** (5/6, H-07: no se ve «Guardado» en Diseñar). Recargar, reabrir, JSON y ZIP: pasan | **falla** (5/6, H-07). Recargar, reabrir, JSON y ZIP: pasan |
| 11 Idioma (EN y ES en las 4 áreas, sin chino) | pasa (9/9) | pasa (9/9) | pasa (9/9) |

## Vuelta en la Preview · entrada 1

La dirección no se publica.
- **Código que sirve:** commit 16ebedba. Comprobado archivo por archivo: los 4 JS que cambian entre 16ebedba y 0e99b7ef coinciden con 16ebedba, y `index.html` solo añade la barra de comentarios de Vercel.
- **Lo que no se cuenta como nuevo:** lo que 0e99b7ef ya corrige (DXF externo y dos avisos de «Verificar»).
- **Pasos que fallaron por la red:** se repitieron a solas con la máquina libre (véase HALLAZGOS, condiciones del entorno). La tabla da el resultado final.

| Paso | Ordenador (Preview) | Android (Preview) |
|---|---|---|
| 1 Entrar | pasa (4/4), repetido a solas | pasa (3/3) |
| 2 Diseñar 2D | pasa (12/12) | pasa (12/12) |
| 3 Escalera y plantas | pasa (4/4) | pasa (4/4) |
| 4 3D | pasa (11/11), repetido a solas. Techos: no ejecutado | pasa (11/11). Techos: no ejecutado |
| 5 Paseo | **falla** (H-01, igual que en local). Sin bloqueo del puntero: pasa (12/12) | pasa (11/11) |
| 6 Verificar, materiales, carpintería, lámina | 4/6: los dos «Verificar» dan los avisos de §11.2 y §11.3 que 0e99b7ef ya corrige. **No es nuevo** | 4/6, lo mismo. Repetido a solas |
| 7 Analizar | pasa (16/16) | pasa (16/16), repetido a solas |
| 8 Presupuestar | pasa (23/23) | pasa (23/23), repetido a solas |
| 9 Entregar | **falla** (30/31, H-02) | **falla** (30/31, H-02). DXF: pasa al repetirlo a solas |
| 10 Guardar | pasa (6/6), repetido a solas | **falla** (5/6, H-07) |
| 11 Idioma | pasa (9/9) | pasa (9/9) |

**H-08** (chino a la vista con red lenta) salió en esta vuelta y se reprodujo en local de forma determinista.

## Comprobaciones del apartado 11 de EXAMEN.md

Todas con el commit 0e99b7ef.

- **Verificar, planta alta:** ya no dice «Sin puerta de entrada». **Pasa.**
- **Contorno de estancia lejos de los muros:** en la planta baja solo salen Porche y Patio del almendro, como se espera; las estancias en L ya no aparecen. **Pasa.**
- **DXF externo (29 muros por planta, 18 y 16 huecos, 14 estancias cerradas):** corresponde a la entrada 5. No ejecutado todavía.

## Datos que salieron

- **Importación:** el aviso dice «Edificio «Casa Almendro» importado con 2 planta(s).» Recuento:

  | Estancias | Puertas | Ventanas | Pasos | Muebles | Muros | Superficie útil |
  |---|---|---|---|---|---|---|
  | 16 | 14 | 17 | 3 | 73 | 58 | 120,51 y 84,64 m² |

  Coincide con `casa-almendro.json`, también al arrastrar el archivo en una pestaña nueva.
- **Diseñar:**
  - Se desplaza 100 mm el tabique `wal_almendro-baja-5` con «Ver efecto → Aplicar».
  - Una puerta pasa a 900 mm, con apertura al otro lado; una ventana, a 1200 mm de alto.
  - Se añade una butaca y se gira 90°, se quita un mueble, y se cambian el suelo de la cocina y el acabado de una pared.
  - Deshacer devuelve el modelo idéntico al original y rehacer vuelve a aplicar los 8 cambios.
- **Escalera:** se ve en 2D en las dos plantas («Sube» / «baja»). En 3D tiene 17 peldaños, de y = −3 a 0, con 2 huecos de forjado.
- **Verificar, materiales y carpintería:**
  - Lista de materiales con 8 estancias y su CSV.
  - Cuadro de carpintería: 18 marcas fijadas, y las 18 salen como etiquetas en la lámina SVG.
- **Presupuesto (precios de la plataforma y, donde no había, los de `datos-ficticios.json`; IVA 10 %):**

  | | Planta baja | Planta alta |
  |---|---|---|
  | Partidas | 69 | 68 |
  | Precios ficticios puestos | 14 | 13 |
  | Total con IVA | **30.252,18 €** | **26.322,15 €** |

  - El total cuadra al céntimo con un recálculo independiente con la regla de la plataforma (IVA por partida; véase la observación en HALLAZGOS).
  - La suma de las filas del CSV coincide con la pantalla.
  - El JSON exportado y vuelto a importar deja las partidas y precios iguales.
- **Plan de obra:** se crea con una tarea con fechas puestas a mano y se exporta en JSON y en XML de Microsoft Project; los dos llevan la tarea y su fecha. «Ver evolución» abre la Evolución 4D.
- **Entregar:**
  - La marca ficticia «Taller Almendro» sale en el dossier económico impreso y en el archivo HTML para el cliente, que se abre sin conexión.
  - DXF con las capas WALLS_NEW, DOORS, WINDOWS, ROOMS, SURFACES, DIMENSIONS y LEGEND.
  - «Publicar enlace para el cliente» se detiene en el código de publicación; no se publica nada.
- **Archivos técnicos, ida y vuelta (§5, ordenador)** con `tools/mod-qa/casa-almendro/ida-vuelta.cjs`; datos en `datos/ida-vuelta/`, capturas en `capturas/ida-vuelta/`:

  | Archivo | Exportar | Volver a importar en un editor limpio | Estado |
  |---|---|---|---|
  | IFC del edificio (`RUBIK-muros.ifc`, en `entregables/ida-vuelta/`) | 2 plantas, 16 espacios, 58 muros, 14 puertas, 17 ventanas; sin chino | «Importar todas las cotas»: 2 plantas con los mismos muros, puertas, ventanas, pasos y estancias. Superficie útil 120,51 y 84,64 m², igual que el original. Los muebles no viajan (el botón lo avisa). Las plantas vuelven como «Cota 0 m» y «Cota 3 m» (H-10) | **pasa** |
  | DXF de la planta baja | 9 capas; sin chino | Mismos muros (29), puertas (6), ventanas (9), pasos (3) y estancias (8). Pero el porche y el patio pasan a computar: útil **148,04 m²** en vez de 120,51 (H-09). Con el arreglo de `claude/examen-arreglos`: 120,51 m² | **falla** (H-09) |

- **Guardar:**
  - El proyecto se conserva al recargar y al cerrar la pestaña y volver a abrir.
  - JSON (143.710 B) y ZIP del edificio (144.098 B) de ida y vuelta, con el mismo recuento.

## Entrada 2 · proyecto ZIP, los 11 pasos (ordenador, local)

Guion: `examen.cjs 2 ordenador todos`, el mismo de la entrada 1 abriendo `casa-almendro.zip`. Datos en `datos/e2-ordenador/`, seis capturas de muestra en `capturas/e2-ordenador/`. Los vídeos de paso no se han subido: son como los de la entrada 1.

| Paso | Resultado | Estado |
|---|---|---|
| 1 Entrar | 4/4, «Proyecto ZIP importado», 2 plantas, 120,51 m² útiles en la baja | pasa |
| 2 Diseñar 2D · 3 Escalera y plantas | 12/12 · 4/4 | pasa |
| 4 3D | 11/11. Techos: no ejecutado (como en la entrada 1) | pasa |
| 5 Paseo | **falla** con bloqueo del puntero (2/11, «Target crashed», H-01, repetido solo y con la máquina libre). Sin bloqueo: pasa (12/12) | falla (H-01) |
| 6 Verificar · 7 Analizar · 8 Presupuestar | 6/6 · 16/16 · 23/23 | pasa |
| 9 Entregar | **falla** 30/31: «Ver como cliente» da el motivo falso (H-02) | falla (H-02) |
| 10 Guardar · 11 Idioma | 6/6 · 9/9 | pasa |

- El ZIP abre la misma casa que el JSON y se comporta igual en los 11 pasos. Los dos fallos son los de la entrada 1 y tienen las mismas causas.
- **Android e iPhone** (`datos/e2-android/`, `datos/e2-iphone/`): igual que la entrada 1 en el teléfono. Pasa todo salvo «Ver como cliente» (H-02) y la confirmación de guardado a la vista en Diseñar (H-07). El paseo, con el joystick, pasa en los dos (11/11).
- En la Preview (ordenador y Android): igual que la entrada 1 allí (véase la sección de la Preview).

## Vuelta en la Preview · entrada 2, formatos e imágenes (27 y 28/12)

La dirección no se publica. La Preview sigue sirviendo el mismo código que en la entrada 1: su `js/plan-intake.js` es el de 28bcc8ac e `index.html` no es el de 0e99b7ef. `js/local-images.js` y `js/tracing-ui.js` sí coinciden con 0e99b7ef, así que las imágenes se pueden comparar. Datos en `datos/preview-e2-*`, `datos/formatos-preview/` y `datos/imagenes/e<N>-preview/`.

| Prueba | Ordenador (Preview) | Android (Preview) |
|---|---|---|
| Entrada 2, pasos 1–3 y 7 | pasa (4/4, 12/12, 4/4, 16/16) | pasa (3/3, 12/12, 4/4, 16/16) |
| Entrada 2, paso 4 (3D) | pasa (11/11), repetido a solas. Techos: no ejecutado | pasa (11/11). Techos: no ejecutado |
| Entrada 2, paso 5 (paseo) | **falla** con bloqueo del puntero (6/11): tras 4 estancias de la planta baja la página deja de responder al subir de planta. Es compatible con H-01, pero aquí no se midió la memoria. Sin bloqueo: pasa (12/12) | pasa (11/11), con el joystick |
| Entrada 2, paso 6 | 4/6: los dos «Verificar» dan los avisos que 0e99b7ef ya corrige. **No es nuevo** | 4/6, lo mismo |
| Entrada 2, paso 8 | pasa (23/23), repetido a solas | pasa (23/23) |
| Entrada 2, paso 9 | **falla** (30/31, H-02) | **falla** (30/31, H-02) |
| Entrada 2, pasos 10–11 | pasa (6/6, 9/9) | **falla** (5/6, H-07); idioma pasa (9/9) |
| Formatos | **pasa** 13/13 | **pasa** 13/13 |
| Imágenes 8 y 10–18 | **falla** 15/16 cada una, solo por H-18, como en local. Útil sin porche ni patio: 120,51 m² (8: 120,40; 13: 120,44) | **falla** 14/16 cada una, por H-18 y H-20, como en Android local |

- **Por qué fallaba la carga de la Preview** (antes, «no ejecutado» en formatos):
  - Con una sonda aparte se ve que, en la primera carga, la Preview contesta **403** a decenas de archivos CSS y JS (45 en la primera prueba), y la app arranca incompleta. De ahí los errores «… is not defined» o «requiere …».
  - Al volver a cargar contesta todo y la página queda lista en unos 4 s.
  - No es la app: es el servidor o la protección de la Preview ante cargas seguidas desde este contenedor.
  - Lo que falló por esto se repitió después de una carga de calentamiento: imágenes 11 y 14 (ordenador) y 17 (Android), y pasos 4, 5 y 8 de la entrada 2.
- **iPhone (WebKit emulado) contra la Preview, 28/12:** cada prueba dos veces, con el mismo resultado.
  - Imagen 10: 1/2. La app carga entera (sin errores de página), pero la imagen no entra y se queda el proyecto de ejemplo (`datos/imagenes/e10-iphone-preview/`).
  - Formatos: 9/13. Los mismos cuatro que en local (.jpeg, .jfif, .tiff, .heif) dicen «No se pudo guardar o leer la imagen: revisa el espacio disponible.» (`datos/formatos-iphone-preview/`).
  - Es H-19, igual que en local; el arreglo de H-19 no está en la Preview.
- La Preview intenta además cargar la barra de Vercel (`vercel.live`), que la red de esta sesión no permite. No es parte de la app.

## Entrada 6 · PDF vectorial con escala (ordenador, Android e iPhone; local y Preview)

Guion: `pdf-vectorial.cjs`. Sube `planos/planta-baja.pdf` por «Subir un plano», elige «Importar muros con medidas», añade `planos/planta-alta.pdf` como segunda planta por «Construir › Plantas… › Crear edificio con planta desde imagen o PDF…» y compara con `casa-almendro.json`. Después sube `planos/no-valido-danado.pdf`. Datos en `datos/e6/`, capturas en `capturas/e6/`.

| Comprobación | Original | Local 0e99b7ef (ordenador, Android e iPhone: igual) | Preview (ordenador) | Con el arreglo H-15 (`claude/examen-arreglos`, ordenador e iPhone) |
|---|---|---|---|---|
| Se reconoce como PDF vectorial con escala 1:100 | | pasa | pasa | pasa |
| Planta baja: muros | 29 | **51** | **33** | 29 |
| Planta baja: ventanas y correderas | 9 + 2 | **0** | **12** | 11 (las correderas entran como ventanas) |
| Planta baja: puertas | 4 | **0** | **0** | **3** |
| Planta baja: pasos sin puerta | 3 | **6** | **12** | 3 |
| Planta baja: estancias | 8 | **3** (Cocina, Lavandería, Baño) | **3** | **3** |
| Planta alta: entra como segunda planta | | pasa | pasa | pasa |
| Planta alta: muros | 29 | **46** | **26** | **28** |
| Planta alta: ventanas y correderas | 8 + 1 | **0** | **12** | 9 |
| Planta alta: puertas | 7 | **0** | **0** | **6** |
| Planta alta: pasos sin puerta | 0 | **6** | **14** | 0 |
| Planta alta: estancias | 8 | **6** | **6** | **6** |
| PDF dañado: aviso claro («No se pudo abrir el PDF. Puede estar protegido con contraseña o dañado.») y nada cambia | | pasa | pasa | pasa |
| Sin chino visible · sin errores de página | | pasa | pasa | pasa |
| **Total** | | **falla** 7/17 (H-15) | **falla** 7/17 (H-15) | **falla** 12/17 (H-15 parcial) |

- La Preview no sirve el mismo lector de PDF que 0e99b7ef: su `js/plan-intake.js` es el de `28bcc8ac` (sin la lectura de muros por rectángulos ni los huecos anchos con ventana). Por eso da otras cifras, igual de malas. La Preview se repitió: la primera repetición no llegó a cargar (fallaron scripts por la red); la segunda dio exactamente lo mismo.
- Los pasos 2 a 11 de la matriz no se han ejecutado con esta entrada: la casa que sale no es la casa (faltan puertas y 5 de 8 estancias en la planta baja), así que el resto del recorrido no compararía nada. Estado: **no ejecutado (la entrada no reproduce la casa: H-15)**.
- En el teléfono, al terminar la importación se abre encima del plano el panel «Plano propio · trazado manual», con los pasos para calibrar una imagen que este PDF no necesita (H-16).

## Entradas 3, 4, 5, 7 y 9 · importación de las dos plantas (ordenador; local y Preview)

Guion: `entradas.cjs <3|4|5|7|9>`. Carga la planta baja por «Subir un plano» y la alta como segunda planta por «Construir › Plantas…» (el IFC trae las dos con «Importar todas las cotas»; el PDF de dos páginas se usa página 1 y página 2). Compara cada planta con `casa-almendro.json` y lee la superficie útil en el inspector. Datos en `datos/entradas/`, capturas en `capturas/entradas/`.

Las correderas: los DXF y PDF externos del material (`planos.cjs`) las dibujan en la capa de ventanas, igual que una ventana, y RoomPlan las da como puertas. En esas entradas se comparan juntas («ventanas + correderas» o «puertas + correderas») y se dice; no es un fallo de la app.

| Entrada | Local 0e99b7ef | Preview | Con `claude/examen-arreglos` | Qué falla |
|---|---|---|---|---|
| 3 · IFC, «Importar todas las cotas» | **pasa** 18/18: mismos muros, puertas, correderas, ventanas, pasos y estancias; útil 120,51 y 84,64 m² | **pasa** 18/18 (la primera vez la Preview no cargó; repetida) | | Las plantas se llaman «Cota 0 m» y «Cota 3 m» (H-10, ya anotado) |
| 4 · DXF de RUBIK + `planta-alta.dxf` | **falla** 16/18 | **falla** 12/18 | **falla** 17/18 | Baja: útil 148,04 (H-09; con el arreglo, 120,51). Alta (DXF externo): la terraza computa, 119,47 m² (H-17). En la Preview, la planta alta sale con 64 muros y 1 estancia (Preview anterior a 0e99b7ef) |
| 5 · DXF externo, dos plantas | **falla** 14/17 | **falla** 7/17 | | Baja: faltan porche y patio (6 de 8) y la útil es 120,78 (0,27 m² más). Alta: la terraza computa, 119,47 m² (H-17). En la Preview: 65 muros, 0 ventanas, 1 estancia por planta |
| 7 · PDF de dos páginas | **falla** 5/17 | **falla** 5/17 | **falla** 10/17 | H-15, igual que la entrada 6: 51 y 46 muros, 0 puertas, 0 ventanas. Con el arreglo: muros, ventanas y pasos bien, 3 de 4 y 6 de 7 puertas; estancias 3 y 6 de 8 |
| 9 · RoomPlan, dos plantas | **falla** 14/17 | **falla** 10/17 | | Muros, huecos y pasos bien. Faltan porche y patio (6 de 8, «Estancia 1…6»: el archivo no trae nombres). Útil 124,94 y 124,03 m²: la terraza computa (H-17) y los muros de RoomPlan no traen grosor, así que las estancias salen algo mayores |

- **La Preview no es 0e99b7ef en el lector de planos:** su `js/plan-intake.js` es el de `28bcc8ac`, anterior al «DXF externo completo» de 0e99b7ef. Por eso el DXF externo y el RoomPlan dan allí otras cifras, mucho peores. `js/project-core.js`, `js/building-ui.js` y `js/tracing-ui.js` sí coinciden; `index.html` no. Para la ventana 1: antes de dar por buena la Preview, comprobar qué commit sirve.
- Entrada 7, local: en la primera de cuatro ejecuciones la planta baja contó 29 muros en vez de 51 (el resto igual). Repetida dos veces sola: 51 las dos. No se ha podido reproducir; queda anotado.
- Los pasos 2 a 11 de la matriz no se han ejecutado con estas entradas. En 4, 5, 7 y 9 la casa que sale no es la casa. En la 3 sí lo es, pero el guion de 11 pasos (`examen.cjs`) busca las plantas por los identificadores del JSON, que el IFC no conserva: **no ejecutado (motivo: guion por adaptar)**.

### Las mismas entradas en el teléfono (Android e iPhone, local)

`DISPOSITIVO=android|iphone entradas.cjs <N>`: la segunda planta se añade desde «Construir» y la superficie útil se lee abriendo «Inspector», como en el teléfono. Datos en `datos/entradas/e<N>-android/` y `e<N>-iphone/`.

| Entrada | Android | iPhone |
|---|---|---|
| 3 IFC | **pasa** 18/18 | **pasa** 18/18 |
| 4 DXF de RUBIK | falla 16/18 (H-09 y H-17), igual que en ordenador | falla 16/18, igual |
| 5 DXF externo | falla 14/17, igual que en ordenador | falla 14/17, igual |
| 7 PDF de dos páginas | falla 5/17 (H-15), igual que en ordenador | falla 5/17, igual |
| 9 RoomPlan | falla 14/17, igual que en ordenador | falla 14/17, igual |

- Los datos de cada planta (muros, huecos, estancias y útil) son los mismos que en ordenador, cifra a cifra: el teléfono no cambia nada al importar.
- Corrección del guion: en el teléfono, después de importar, el cajón se abre con las herramientas de calcar (H-16). «Cerrar herramientas» cierra el cajón entero, y la primera vuelta leía la útil con el cajón cerrado («null»). El guion vuelve a abrir «Inspector», como haría una persona, y se repitieron las cuatro entradas.

## Formatos: rechazos, extensiones con otro nombre y USDZ (ordenador, local)

Guion: `formatos.cjs`. Cada archivo se sube con la casa abierta. Datos en `datos/formatos/`, capturas en `capturas/formatos/`.

| Archivo | Qué hace la app | Estado |
|---|---|---|
| `no-valido-autocad.dwg` | «DWG (AutoCAD 2018 o posterior): este formato cerrado no se puede abrir en el navegador. En AutoCAD usa «Guardar como › DXF» (o el conversor gratuito ODA File Converter) y sube el DXF…». La casa abierta no cambia | **pasa** |
| `no-valido-danado.pdf` | «No se pudo abrir el PDF. Puede estar protegido con contraseña o dañado.» La casa no cambia | **pasa** |
| `.jpeg` y `.jfif` (copias del JPG), `.tiff` (copia del TIF), `.heif` (copia del HEIC) | Entran como imagen para calibrar: «Plano cargado como nuevo proyecto. Calibra con una cota conocida antes de trazar.» (TIFF y HEIF dicen además que se han convertido) | **pasa** |
| USDZ cualquiera | El selector lo ofrece. Aviso: «USDZ de RoomPlan no se importa directamente. Exporta el escaneo como JSON (CapturedRoom) desde la app y súbelo.» La casa no cambia. La respuesta es clara | **pasa** |

- Total 13/13, sin chino y sin errores de página. En la Preview: **pasa** 13/13 (27/12).
- **Android:** 13/13, pasa. **iPhone:** **falla** 9/13: los cuatro archivos de imagen (.jpeg, .jfif, .tiff, .heif) dan «No se pudo guardar o leer la imagen: revisa el espacio disponible». No es la extensión: con este WebKit ninguna imagen entra, tampoco `planta-baja.png` ni `.jpg` (H-19). Los rechazos (DWG, PDF dañado) y el USDZ pasan.

## Entradas de imagen 8 y 10–18 · calibrar y calcar la planta baja (ordenador, local)

Guion: `imagenes.cjs <8|10…18>`. Sube `planos/planta-baja.<ext>` (el PDF con «Usar como imagen»); «Calibrar» con la cota de 14600 mm; «Segunda cota» con la de 12000 mm; «Confirmar escala»; después «Muro» (los 29, cada uno con su grosor), «Puerta» y «Ventana» (un toque en el centro de cada hueco) y «Estancia» (los vértices de las 8). Por último, en la ficha del porche y del patio, se quitan de la superficie útil. Los toques salen de las medidas del original pasadas a la imagen: es una persona muy precisa, y no se corrige nada después. Datos en `datos/imagenes/`, capturas en `capturas/imagenes/`.

| Entrada | Calibración y segunda cota | Muros · puertas · ventanas · estancias | Superficie de cada estancia | Útil sin porche ni patio | Porche y patio fuera de la útil | Total |
|---|---|---|---|---|---|---|
| 10 PNG, 11 JPG, 12 WebP, 14 TIFF, 15 BMP, 16 GIF, 17 AVIF, 18 HEIC | 12000 frente a 12000 mm (0,0 %) | 29 · 6 · 9 · 8, como el original | iguales (0,00 %) | 120,51 m² | **falla** (H-18): la ficha no tiene cómo; útil 148,04 m² | 15/16 cada una |
| 13 SVG (lo rasteriza a 4000 × 3659 px) | 11993 frente a 12000 mm (−0,06 %) | 29 · 6 · 9 · 8 | dentro de ±1 % | 120,44 m² | **falla** (H-18) | 15/16 |
| 8 PDF como imagen | 11989 frente a 12000 mm (−0,09 %) | 29 · 6 · 9 · 8 | dentro de ±1 % | 120,40 m² | **falla** (H-18) | 15/16 |
| 10 PNG con `claude/examen-arreglos` | 0,0 % | 29 · 6 · 9 · 8 | iguales | 120,51 m² | **pasa**: dos casillas, útil 120,51 m² | **16/16** |
| 10 PNG con `claude/examen-arreglos` c7241b81 (H-18, H-19 y H-20), ordenador | 0,0 % | 29 · 6 · 9 · 8 | iguales | 120,51 m² | **pasa** | **16/16**; muros 88 458 mm |
| ídem, Android | 0,0 % | 29 · 6 · 9 · 8 | iguales | 120,51 m² | **pasa** | **16/16**; muros 88 458 mm (+0,15 %) |
| ídem, iPhone (emulado, WebKit) | 0,0 % | 29 · 6 · 9 · 8 | **falla**: una estancia a 3,78 % | 120,51 m² | **pasa** | **16/17** (fila nueva: cotas a la vista tras alejar el plano); muros 88 289 mm (−0,04 %) |

- Estado de cada entrada: **falla** solo por H-18. Todo lo demás pasa: la escala se calibra y se comprueba con la segunda cota, y lo calcado reproduce la casa. Ancho total: 14600 mm. Muros: 88,58 m de longitud total frente a 88,32 (+0,3 %: al unir muros, los extremos se prolongan hasta el eje del otro).
- Las correderas se trazan con «Puerta»: la herramienta de calcar no tiene corredera ni hueco de paso. Los 3 pasos sin puerta no se trazan.
- Las estancias se llaman «Estancia»: no se han renombrado.
- **No ejecutado:** «al menos un mueble por estancia» (el guion no amuebla). La entrada 19 tiene su propia sección.
- **Android** (`DISPOSITIVO=android`, toques de pantalla táctil, el cajón se abre para elegir la herramienta y se cierra para tocar el plano). Las diez entradas dan **14/16**. Calibración exacta; muros, puertas, ventanas, estancias y superficie de cada estancia como en ordenador; útil sin porche ni patio 120,51 m² (8 y 13: 120,40 y 120,44). Fallan H-18 y, solo en el teléfono, la longitud total de muros: +0,8 % (89 043 mm frente a 88 323), por el muro curvo del patio deformado por el ajuste (H-20). Sin ajuste, la longitud es exacta (`datos/imagenes/e10-android-sin-ajuste/`, 15/16).
- **iPhone:** **falla** en las diez entradas: la imagen no llega a entrar («No se pudo guardar o leer la imagen: revisa el espacio disponible»). Es H-19, y no se puede calibrar ni calcar (`datos/imagenes/e<N>-iphone/`, captura `capturas/imagenes/e10-iphone/99-interrumpido.jpg`).
- En la Preview (ordenador): 15/16 cada una, solo por H-18, como en local (véase la sección de la Preview).
- **Con los arreglos de c7241b81** (`datos/imagenes/e10-arreglos-final/`, `e10-android-arreglos-final/`, `e10-iphone-arreglos/`): la imagen entra en el iPhone (H-19) y el muro curvo del patio ya no se deforma con «Ajuste» (H-20).
  - En el teléfono, el guion aleja el plano hasta que la hoja no tapa los puntos de la calibración (fila «Cotas a la vista tras alejar el plano»), como haría una persona.
  - La fila que falla en el iPhone es la superficie de una estancia (3,78 %). WebKit entrega los toques en píxeles enteros. Con `REDONDEAR=1`, Android redondea igual y falla la misma fila (2,37 %, `e10-android-arreglos-redondeo/`); sin redondeo, pasa. Es la precisión del toque emulado, no del cálculo. No comprobado en un teléfono real.
  - Solo la entrada 10: las demás imágenes no se han repetido con los arreglos.

## Entrada 19 · foto de móvil girada y torcida (ordenador, Android e iPhone; local)

Guion: `imagenes.cjs 19`, el mismo recorrido que las entradas 10–18. Datos en `datos/imagenes/e19*/`.

**Cómo se sacan los toques.** La foto (`planos/foto-movil-girada.jpg`) tiene orientación EXIF 6. La app la guarda sin girar (1978 × 2124 px) y la gira 90° al colocarla: es correcto. Los puntos de la casa se pasan a la foto con una homografía, calculada con los extremos de las cuatro marcas de cota medidos en la foto. Se ha comprobado en 10 puntos independientes: el error es de unos 1 px (unos 10 mm). En la foto, la cota de 14600 mm mide −1,63°.

Tres maneras de hacerlo:

- **tal cual:** se calibra sin tocar el giro;
- **«Giro»:** la persona escribe el ángulo (91,6°) antes de calibrar (`ENDEREZAR=1`);
- **botón:** tras calibrar, la persona pulsa «Enderezar la imagen», que solo existe con H-22 (`ENDEREZAR=boton`).

| Código · dispositivo · manera | Resultado | Lo que falla |
|---|---|---|
| examen (0e99b7ef) · ordenador · tal cual | 14/16 | ancho 14 774 mm (H-22); porche y patio (H-18) |
| examen · ordenador · «Giro» | 15/17 | longitud de muros 88 831 mm, +0,58 % (el arco, H-20); H-18 |
| examen · Android · tal cual | 13/16 | longitud 89 219 mm (H-20); ancho 14 796 mm (H-22); H-18 |
| examen · Android · «Giro» | 15/17 | longitud 89 289 mm (H-20); H-18 |
| examen · iPhone | 1/2 | la imagen no entra (H-19) |
| arreglos · ordenador · tal cual | 15/16 | ancho 14 780 mm (H-22) |
| arreglos · ordenador · «Giro» | **17/17** | — |
| arreglos · ordenador · botón | **17/17** | — (ancho 14 611 mm) |
| arreglos · Android · «Giro» | **17/17** | — |
| arreglos · Android · botón | **17/17** | — |
| arreglos · Android · «Giro», toques en px enteros (`REDONDEAR=1`) | 16/17 | superficie de una estancia, 3,08 % |
| arreglos · Android · botón, toques en px enteros | 16/17 | superficie de una estancia, 1,59 % |
| arreglos (b5030135) · iPhone · «Giro» | 15/17 | superficie de las estancias (peor 20,92 %; útil 130,71 m²) |
| arreglos (b5030135) · iPhone · botón | 7/8 | «Zaguán y escalera» rechazada («el contorno se cruzaría consigo mismo»); el guion se interrumpe al buscarla |

- **H-22, hallazgo nuevo:** la calibración no corrige el giro. Con el ajuste a 45°/90°, la casa sale recta y se separa de la foto (+174 mm de ancho). Se arregla en `591afe6c` con la propuesta «Enderezar la imagen».
- **H-23, hallazgo nuevo (iPhone emulado):** con «Giro», el recorrido se interrumpía en el muro 14. El toque del muro 11, en la cota inferior y a unos 7 px de «1:60 · 1:100», abría además el menú de escalas; el menú tapaba el plano y el toque siguiente pulsaba «1:60». Se arregla en `b5030135`. Antes de ese arreglo: 6/7. Con «botón» y antes de H-23: 17/18, pero esos datos se han sustituido por los de la vuelta posterior.
- **Las filas de superficie en el iPhone:**
  - WebKit entrega los toques en píxeles enteros, y en el teléfono, con la casa entera a la vista, un píxel son unos 80 mm. Android con los toques redondeados falla la misma fila, aunque con menos error. Sin redondear, pasa.
  - Es compatible con la precisión del toque emulado; en el iPhone no se ha demostrado del todo. Una persona acercaría el plano para marcar los vértices; el guion no lo hace.
  - Sin comprobar en un iPhone físico.
- La foto torcida no se corrige en perspectiva. Esta es casi afín: la segunda cota da +0,1–0,2 %.

## Montajes de 3 a 5 minutos

Guion: `montaje.cjs <ordenador|movil>`. Se montan con los vídeos de cada paso de la entrada 1, que ya llevan el rótulo de entrada y paso. Portada de 3 s; los pasos largos van acelerados y lo dice una marca arriba a la derecha (×1,5 a ×5); el paseo por las dos plantas va entero y a velocidad real. Sin sonido.

| Vídeo | Formato | Duración | Tamaño | Qué lleva | Estado |
|---|---|---|---|---|---|
| `videos/casa-almendro-en-ordenador.mp4` | 1152 × 720 | 4:54 | 14,0 MB | Entrar, Diseñar 2D, escalera y plantas, 3D, paseo por 7 estancias en 2 plantas (sin bloqueo del puntero: con bloqueo, H-01), Verificar, Analizar, Presupuestar, Entregar, Guardar e Idioma | **pasa** |
| `videos/casa-almendro-en-movil.mp4` | 354 × 720 (Pixel 7, vertical) | 4:55 | 6,5 MB | Lo mismo en Android, con el paseo por el joystick | **pasa** |

- Revisados con hojas de fotogramas cada 20 s y la portada: sin texto chino, sin datos privados, sin la dirección de la Preview (son vídeos de la vuelta local).
- En el vertical, el rótulo de los vídeos de cada paso queda cortado por la derecha («… · andro…»): viene de los vídeos de paso, que tienen 354 px de ancho.

## Pruebas puntuales de §6 (ordenador y Android)

Guiones: `techos.cjs` (ordenador, 1440 × 900) y `una-vez.cjs` (`conexion` y `pestanas` en ordenador; `atras` en Pixel 7). Datos en `datos/techos/` y `datos/una-vez/`; capturas en `capturas/techos/` y `capturas/una-vez/`.

| Prueba | Qué se hizo | Resultado | Estado |
|---|---|---|---|
| Techos (R02-A) | En el salón, que ya traía lámpara, riel y aire acondicionado, se añade otro de cada, se deshace y rehace, se mueve cada uno, se cuenta en la escena 3D, se quitan los nuevos y se vuelve a EN | 19/19. Referencia 2700 mm a la vista y sin tocar; sin confirmar no se guarda; los 3 nuevos aparecen en 3D y desaparecen al quitarlos; la casa vuelve a su estado | **pasa** |
| Sin conexión | Con la casa abierta se corta la red: quitar un mueble, deshacer, rehacer, guardar; después se recarga sin red y, con la red de vuelta, otra vez | El editor sigue funcionando y guarda en el navegador (44 → 43 muebles, «✓ Guardado»). Recargar sin red da el error del navegador (no hay service worker: la app no está pensada para abrirse sin red). Con la red, el cambio sigue ahí | **pasa** (observación: no abre sin red) |
| Dos pestañas | B abre el mismo proyecto; A quita un mueble y guarda; B intenta editar | Sin pérdida de datos: B no sobrescribe y lo explica («No se pudo guardar: otra pestaña de RUBIK ha cambiado este proyecto…»). Pero hasta entonces B sigue diciendo «✓ Guardado» con 44 muebles (H-13). Repetida a solas: igual | **pasa** con H-13 |
| Muros curvos e inclinados · Preview (función sin activar) | Subir `casa-almendro-curva.json` (por «Subir un plano» y por «Importar JSON»), verlo, medirlo, exportarlo y comprobar el aviso | **No se abre.** Se rechaza al importar y el aviso se contradice: «Importación rechazada… puedes abrir y consultar un proyecto que los tenga». Lo guardado no cambia. Ver, medir y exportar: no ejecutado (no se abre). Repetido a solas en la Preview y en local: igual (H-14) | **falla** (H-14) |
| Muros curvos e inclinados · local, con la función activada por la prueba | Abrir, 2D, 3D, medir; curvar un muro (flecha 400 mm), inclinar otro (2000 mm al final) y dividir un tercero desde «Forma del muro»; deshacer y rehacer; guardar, recargar, presupuestar y exportar DXF; EN | 16/16. La fachada curva se dibuja en 13 tramos y está en 3D; la útil pasa de 124,42 a 124,40 m² al curvar; todo sigue tras recargar; presupuesto con 69 partidas; el DXF lleva el curvo (4 arcos, polilíneas de hasta 35 vértices) y no lleva chino. La activación solo existe en la página de la prueba, no en el código | **pasa** |
| Dirección, Catastro y terreno · edificio público en pendiente | Buscar su referencia en Catastro; parcela, ortofoto PNOA, relieve MDT05, edificios vecinos, colocación de la casa y sol | **No ejecutado:** el servicio de Catastro no responde desde este equipo (respuestas vacías en `ovc.catastro.meh.es`, sin respuesta en `www.catastro.hacienda.gob.es`; en el navegador, `net::ERR_FAILED`). Sin referencia ni parcela no se puede seguir: ortofoto, terreno y colocación dicen «Añade primero una parcela territorial». El IGN (ortofoto) y la IDEE (terreno) sí responden. Probado tres veces a lo largo de la tarde, y una cuarta el 28/12: `ovc.catastro.meh.es` cierra la conexión tras el TLS sin responder (curl 52, «Empty reply from server»), y `www.catastro.hacienda.gob.es` la corta (curl 35, «Connection reset by peer») | no ejecutado (Catastro no responde) |
| Dirección, Catastro y terreno · dirección ficticia (Preview y local) | La casa trae su ubicación ficticia; Sol el 21 de junio a las 12:00; Emplazamiento por referencia; idioma | Sol: azimut 110,3°, elevación 56,4° con la ubicación de la casa. La app no busca por dirección: la parcela se elige por referencia catastral o con el GML de la Sede. Con Catastro caído, el aviso es claro: «No se ha podido consultar el Catastro ahora. Tu parcela guardada no cambia; inténtalo más tarde o abre el GML descargado de la Sede Electrónica del Catastro.» Sin chino en EN | **pasa** |
| Atrás en Android | Diseñar → Analizar → Entregar, y atrás dos veces; con «Legal y uso» abierto, atrás | Atrás recorre las áreas sin salir de la app; con el diálogo abierto, lo cierra y se queda en Entregar; el proyecto sigue intacto | **pasa** |

- La captura del diálogo «Legal y uso» no se publica: muestra datos de contacto del titular.
- La recarga sin red no tiene captura: la página de error del navegador sale en blanco en modo sin ventana. El error queda en `datos/una-vez/conexion.json`.
- Muros curvos: guion `curvas.cjs` (`integrado` o `activo`; el modo activo se niega a ejecutarse fuera de 127.0.0.1). Datos en `datos/curvas/`, capturas en `capturas/curvas/` y el DXF en `entregables/curvas/`.
- Emplazamiento: guion `emplazamiento.cjs`. La referencia del edificio público entraría por la variable `RC` y nunca se escribe en resultados ni capturas (el campo se tapa antes de cada captura). Datos en `datos/emplazamiento/`, capturas en `capturas/emplazamiento/`.
- **Pendiente de §6:** el tramo del edificio público, que necesita que Catastro responda. Hay que repetirlo desde un equipo con acceso a Catastro: `RC=<referencia> URL_=<Preview> node tools/mod-qa/casa-almendro/emplazamiento.cjs`.

## Hallazgos

Véase `HALLAZGOS.md`. No hay P0 ni P1 confirmados.

- **H-01 · P2 provisional:** el paseo con bloqueo del puntero agota la memoria en este contenedor. Hay que confirmarlo en un equipo real; si se reproduce, sería P1.
- **H-02 · P2:** «Ver como cliente» da un motivo falso en un edificio de 2 plantas.
- **H-03 a H-05 · P3:** CSV con ruido de coma flotante, nombre de archivo con la planta repetida y llegada del paseo frente a una pared.
- **H-06 · P3 (Android):** la hoja «Navegación» del 3D tapa la barra de herramientas 3D; hay que cerrarla para usar Sección, Luz solar o Noche.
- **H-07 · P3 (Android):** en Diseñar no se ve ninguna confirmación de guardado: en pantallas de 760 px o menos se oculta «✓ Guardado». El guardado sí funciona: recargar y reabrir conservan la casa.
- **H-08 · P2:** con una red lenta, la interfaz en español enseña unos segundos texto chino mientras carga. Se reproduce con `tools/mod-qa/casa-almendro/repro-h08-chino-red-lenta.cjs`.
- **H-09 a H-12:** DXF reimportado (P2), nombres de planta en IFC (P3), muros blancos en Blender (P2) y licencia con chino en el ZIP (P3).
- **H-14 · P2:** con la función de muros curvos sin activar (la Preview y Production), un proyecto que los tiene no se puede abrir, y el aviso dice que sí se puede «abrir y consultar».
- **H-15 · P2:** el PDF vectorial de la casa no la reproduce: muros de más, ninguna puerta ni ventana y 3 de 8 estancias en la planta baja.
- **H-19 · P2 (provisional, iPhone emulado):** en el WebKit de este contenedor no entra ninguna imagen: el almacén rechaza el archivo y el aviso culpa al espacio. Sin confirmar en un iPhone real.
- **H-20 · P3:** con «Ajuste» activado, el muro curvo calcado tramo a tramo se deforma (ángulos a 45° y, en el teléfono, saltos de unos 0,4 m).
- **H-18 · P2:** no hay forma en la interfaz de dejar una estancia fuera de la superficie útil; lo calcado de una imagen cuenta el porche y el patio. Arreglado en `claude/examen-arreglos` (6b8474e0).
- **H-17 · P3:** al importar sin estancias (DXF externo, RoomPlan, PDF), las estancias abiertas (porche, patio) no se crean y la terraza cerrada computa como superficie útil.
- **H-16 · P3 (móvil):** tras importar un PDF vectorial, el panel de calcar una imagen se abre encima del plano.
- **H-13 · P3:** con dos pestañas, la que queda atrás sigue diciendo «✓ Guardado». No hay pérdida de datos: al editar se niega a guardar y lo explica.
- **H-22 · P3 (entrada 19):** la calibración no corrige el giro de una foto: con el ajuste a 45°/90°, la casa sale recta y se separa de la foto. Arreglado en `claude/examen-arreglos` (591afe6c) con la propuesta «Enderezar la imagen».
- **H-23 · P2 provisional (iPhone emulado, entrada 19):** un toque en el plano junto a «1:60 · 1:100» abre además el menú de escalas, que tapa el plano. Arreglado en `claude/examen-arreglos` (b5030135).
- **H-24 · P3:** en español, algunas superficies salen con punto decimal («10.25 m²»). Sin arreglar: necesita un formateador único.
- **Arreglos:** H-02 a H-05 están corregidos en la rama aparte `claude/examen-arreglos` (commit `d4d1f378`), pendientes de decisión de la ventana 1. El examen sigue probando 0e99b7ef. También en esa rama: H-09 (`b59f8301`), H-11 (`59f1444e`), H-13 (`2dd628b0`) el aviso de H-14 (`4b445353`, completado en `123d26d0`) y H-15 en parte (`123d26d0`: muros, ventanas y casi todas las puertas; las estancias, no).

## Entregables

- **Capturas (`capturas/e1-ordenador/pNN/`):**
  - 137 capturas en JPEG, una por comprobación.
  - En cada una se comprobó automáticamente que no hay chino en el texto visible, ni desbordamientos, ni errores de página.
  - A mano revisé las de los fallos y una muestra de 3D, paseo y Entregar.
- **Vídeos (`videos/e1-ordenador/`):** 12 MP4 a 720p, uno por paso más la variante sin bloqueo; 14 MB en total.
- **Entregables descargados (`entregables/e1-ordenador/`):**
  - presupuestos CSV, JSON y BC3 de las dos plantas;
  - plan de obra en JSON y MSPDI;
  - cuadro de carpintería, lista de materiales y lámina SVG;
  - DXF;
  - archivo HTML para el cliente;
  - proyecto en JSON y ZIP.
- **Datos por paso (`datos/e1-ordenador/pNN.json`):** cada comprobación con su estado, dato, tiempo y captura.
- **Android (`capturas/e1-android/`, `videos/e1-android/`, `datos/e1-android/`):**
  - 132 capturas en JPEG y 11 MP4 (5,3 MB).
  - Comprobación automática de chino, desbordamientos y errores de página en cada captura; revisadas a mano las de los fallos, el 3D y el idioma.
  - Los archivos descargados en Android son los mismos que en ordenador y no se han copiado otra vez.
- **iPhone (`capturas/e1-iphone/`, `videos/e1-iphone/`, `datos/e1-iphone/`):** 132 capturas en JPEG y 11 MP4 (7,4 MB), con las mismas comprobaciones y revisión a mano. Las descargas tampoco se han copiado otra vez.
- **Preview (`capturas/preview-e1-*`, `videos/preview-e1-*`, `datos/preview-e1-*`):**
  - 267 capturas en JPEG y 23 MP4.
  - Solo se copian las capturas de las comprobaciones finales, revisadas sin chino. Las de cargas fallidas por la red se quedan fuera.
  - Revisado que la dirección no aparece en los datos ni en el diálogo «Enlace para el cliente».
  - No se copian las descargas de la Preview.
- **Escaneos antes de publicar:** sin chino y sin datos privados en los archivos de texto ni dentro del ZIP.

## Límites de esta vuelta

- Es un navegador sin ventana y con GL por software: el 3D va a 0,5–5 fotogramas por segundo y la memoria del paseo no es representativa de un equipo con GPU (H-01).
- **Paso 9:** las rutas de Entregar se abren y se comprueba lo que hacen. Los archivos principales se abrieron y se revisó su contenido: dossier, HTML del cliente, DXF, presupuestos, plan de obra, lámina, carpintería y materiales. Las imágenes y presentaciones que genera cada ruta no se revisaron una por una.
- **Android:** los pasos 2, 4 y 10 fallaban al principio por el guion, no por la app. En el móvil el inspector y la paleta son cajones que quedan fuera de la pantalla y la hoja «Navegación» tapa la barra 3D; el guion no los abría como haría una persona. Corregido el guion y repetidos los pasos; el detalle está en el historial de la rama.
- **Blender (§5), planta baja, ordenador:** escena descargada desde Entregar › T1 «Preparar escena…» (`tools/mod-qa/casa-almendro/escena-blender.cjs`); ZIP de 13 MB con 1458 mallas. Con `bpy` 5.3.1 instalado con pip:

  | Paso | Resultado | Estado |
  |---|---|---|
  | Importar con `scripts/interop/blender-scene-import.py` (idéntico a `rubik_blender_prepare.py` del ZIP) | PASS: 1458 objetos de 1458, cámara RUBIK, 3,6 s | **pasa** |
  | Render `preview` con `blender-scene-render.py` (640×400, CPU): vista del visor, axonometría y 4 interiores elegidos solos (salón, cocina, zaguán con la escalera, dormitorio de invitados) | 6 vistas en 12 min, también con el lanzador del propio ZIP (`renderizar.sh`) | **pasa** |
  | Exterior: escena preparada con el 3D en «Exterior» | 1 vista, 1,5 s | **pasa** |
  | Reabrir la escena en un proceso nuevo | PASS, 9 comprobaciones | **pasa** |
  | Colores: ¿es esta casa? | Muebles, suelos y vidrio, sí. **Todos los muros con acabado salen blancos**: se pierden la fachada azul, el muro curvo del patio y los alicatados (H-11) | **falla** (H-11) |

  Imágenes en `blender/antes/` (código examinado) y `blender/con-arreglo/` (rama `claude/examen-arreglos`, 59f1444e: 67 caras de muro con su color), con `blender/referencia-rubik.jpg` y `blender/exterior-en-rubik.jpg` para comparar. Informes en `datos/blender/`. En `entregables/blender/`: el GLB, el LEEME, el manifiesto y el archivo de estancias. El ZIP entero no se publica porque su licencia lleva una sección en chino (H-12).
  - Observación: la axonometría de una escena preparada en «Exterior» sale con la cubierta derivada puesta; la útil es la de la escena normal.
  - El `blender` del lanzador se sustituyó por un adaptador que llama a `bpy` como módulo, porque aquí no hay Blender instalado; los scripts son los del ZIP, sin tocar. Un Blender real (5.2.1 LTS, el probado por el kit) no se ha usado.
- Hallazgos nuevos de la ida y vuelta y de Blender: **H-09** y **H-11** (P2, arreglados en rama aparte), **H-10** y **H-12** (P3, para decidir).
- **Observación del móvil en horizontal (no es fallo):** el paseo funciona en los dos teléfonos, pero la escena se queda en unos 235 px de alto y la barra inferior (Construir, Inspector, Asistente) y el texto de ayuda tapan parte de ella (`capturas/e1-android/p05-horizontal/04.jpg`). En horizontal, Android sí muestra «✓ Guardado» (863 px de ancho), lo que confirma que H-07 depende del ancho.
- **Observación de idioma:** en una captura en inglés aún se ve el aviso «Edificio … importado con 2 planta(s)» en español. Se emitió al importar, antes de cambiar a inglés, y no vuelve a salir; no se cuenta como fallo.
- **iPhone:** es WebKit en Linux emulando el iPhone, no Safari en un iPhone real; lo que dependa del propio sistema (teclado, gestos del sistema, cámara o micrófono) no queda probado.
- Pendiente de esta entrada: nada.
- Pendiente del examen:
  - De §6, el tramo del edificio público con Catastro (no responde desde aquí; cuatro intentos, el último el 28/12).
  - En la Preview: hechas todas las entradas de la 1 a la 18 en ordenador y en Android. En el iPhone (emulado), solo la imagen 10 y los formatos: los dos fallan por H-19, como en local.
  - Los pasos 2 a 11 con las entradas 3 a 19: no ejecutado, porque el guion de los 11 pasos parte de un proyecto completo (JSON o ZIP), y lo importado de las demás entradas no lo es (le faltan muebles, materiales y la escalera). La entrada 2 sí los tiene, en los tres dispositivos.
  - Las imágenes en el iPhone, después de decidir H-19 o en un iPhone real.
  - Amueblar lo calcado. La entrada 19 está hecha con el guion; en el iPhone, la superficie depende del toque emulado.
  - Formatos en la Preview: hechos el 27/12 (13/13). La carga fallaba porque la Preview contesta 403 a parte de los archivos en la primera carga; véase la sección de la Preview.
