# Auditoría de cuatro referencias externas · 13/12/2026

Encargo del propietario: acceder a los cuatro enlaces, navegarlos, hacer fotos y vídeos y decir si nos interesan, por qué y cómo implementarlos en RUBIK.

**Método.**
- Playwright con Chromium y WebGL por software, en escritorio 1440×900 y móvil 390×844.
- En cada sitio:
  - grabación de vídeo;
  - capturas de inicio, órbita, zoom y cambios de opción;
  - inventario de controles;
  - inventario de peticiones de red: modelos `.glb`, mapas `.hdr` e imágenes.
- `urbanpy` se clonó y se leyó su código.

**Evidencias (en este repositorio).**
- [`evidencias/`](evidencias/), por sitio:
  - capturas JPG de escritorio y móvil;
  - vídeos MP4 de la navegación;
  - inventario de red (`red-*.json`);
  - [ficha de urbanpy](evidencias/urbanpy/ficha.md).
- [`hoja-contacto.jpg`](hoja-contacto.jpg): resumen visual.
- Material de terceros guardado solo como referencia interna de investigación. No se reutiliza en el producto y no se ha copiado código ni recursos de ningún sitio.

**Continuación:** [CORTES-PENDIENTES.md](CORTES-PENDIENTES.md). Cortes RX-1 a RX-4, paso a paso, para que cualquier junior o IA siga desde aquí.

| # | Enlace | Qué es | ¿Nos interesa? | Prioridad |
|---|---|---|---|---|
| 1 | catskills-cabin-in-3d…chatgpt.site | Ficha de alojamiento (imita la interfaz de Airbnb) con «Explore the 3D Experience»: maqueta 3D de la parcela en three.js r180, puntos de interés con tarjeta (foto + texto), entrada a un interior (sauna) y luz día / atardecer / noche. | **Sí, como patrón de presentación al cliente.** | Alta |
| 2 | decordiva.itssudhir.com | Configurador de baño en three.js r185 (Next.js): lista de piezas del modelo, materiales por categoría (madera, papel pintado, mármol, color liso), deshacer/rehacer, restablecer, captura y **enlace que guarda el diseño en la URL**. | **Sí, como patrón de personalización de materiales.** | Alta |
| 3 | tiles.mattrothenberg.com | Configurador de ducha **sin 3D**: fotos fotorrealistas pre-renderizadas para cada combinación (baldosa × metal × luz). La luz se elige con un deslizador entre mañana, tarde y noche. Hay primeros planos de detalle con ficha técnica (medidas, junta, acabado). | **Sí, como salida «foto real» de alto acabado.** | Media-alta |
| 4 | github.com/Juanmaes83/urbanpy (fork de EL-BID/urbanpy) | Biblioteca Python (GPL-3.0): descarga límites y POI de OSM (Nominatim/Overpass), malla hexagonal H3, población HDX, rutas OSRM e isócronas de accesibilidad. | **Sí, pero solo como herramienta de servidor o de análisis, no dentro del producto.** | Media |

## 1 · Cabin 3D: maqueta con puntos de interés y luz

**Lo observado.**
- Al pulsar «Explore the 3D Experience» se abre `scene.html` en un iframe (three r180, `app.js`). Muestra:
  - una vista aérea de la parcela, con casa, terraza, camino y árboles;
  - etiquetas flotantes: Sauna, Hot tub, Front door, Side porch, Rear deck, Driveway y Fire pit;
  - un selector de luz con tres estados: sol, atardecer y luna.
- Al elegir una etiqueta, la cámara viaja a ese punto y aparece una tarjeta con una foto real y una frase («The tub is just past the railing…»).
- Desde la sauna se puede entrar al interior («Enter sauna», «Inside the sauna») y volver con «Back to property».
- De noche se encienden las guirnaldas y las ventanas.

**Por qué nos interesa.** Es lo que queremos que el cliente final viva en Presentación:
- recorrer la parcela entendiendo **dónde está cada cosa**, con la foto real o el render junto al punto 3D;
- ver la vivienda **de día y de noche**.

RUBIK ya tiene casi todas las piezas: `rubik-labels.js` + `label-layout-core.js` (etiquetas), Presentación con paradas por estancia, `plan-sun-drone-core.js` (sol) y «Desde el paisaje» (parcela y entorno). Lo que falta es unirlas así.

**Cómo implementarlo (sin copiar su código):**
1. **Puntos de interés del proyecto.**
   - Reutilizar las paradas de Presentación como etiquetas 3D ancladas al centroide de cada estancia o elemento exterior (acceso, terraza, piscina).
   - Al pulsar una etiqueta, la cámara viaja a esa parada (ya existe) y se abre una tarjeta: imagen de Render de esa vista o foto subida, más una línea de texto.
2. **Selector de luz de tres estados.** Llevar `plan-sun-drone-core.js` a la cabecera de Presentación con tres estados:
   - mañana, atardecer y noche;
   - de noche: luces interiores emisivas en los huecos y luces puntuales en exteriores marcados;
   - estado en la URL de presentación y en `prefers-reduced-motion`, sin animación.
3. **Entrar / volver.** Una parada exterior («Entrada») lleva a la interior («Salón») con una transición, y se vuelve a la vista de parcela con «Volver a la parcela». Es el mismo mecanismo que las paradas.
4. **Pruebas.**
   - Etiquetas visibles y sin solaparse (lógica existente de `label-layout-core`).
   - Tarjeta con foco y Escape.
   - Luz persistente y captura PNG sin cambios de proyecto.

**Aviso.** El sitio imita la marca y la interfaz de Airbnb. Usamos solo el **patrón de interacción**, nunca su imagen, sus textos ni sus fotos.

## 2 · Decordiva: configurador de materiales por pieza

**Lo observado.**
- El modelo `assets.glb` lleva piezas con nombre: Ceiling, Back Wall, Left Floor, Door, Towels… Aparecen en una lista lateral («Tap or choose below to customize»).
- Se carga además un mapa de entorno `default1.hdr`.
- Se puede tocar la pieza en 3D o en la lista. Al elegirla, se abren pestañas por categoría (Wood, Wallpaper, Marble, SolidColor) con fichas de miniatura, nombre y acabado («Square Parquet 21 · Parquet wood finish»).
- La barra vertical ofrece deshacer, rehacer, restablecer, copiar enlace, recentrar la cámara y descargar captura.
- **El diseño se guarda en la URL** como JSON en base64: `?d={"version":1,"textures":{"wall_back":{"textureId":"editor-wood-squareparquet23","categoryId":"wood"}}}`. Así un enlace reproduce exactamente la propuesta.
- La carga es pesada: se queda en el 85 % hasta que llega el decodificador de `www.gstatic.com` (Draco/Basis). En móvil tarda.

**Por qué nos interesa.** Es el flujo «elegir acabado por superficie → verlo en 3D → compartirlo» que RUBIK ofrece con la Paleta (ENT-09), el `material-tokens-core.js` y el enlace de cliente (`share-link-ui.js`). Aporta tres ideas concretas que no tenemos completas:
1. **Seleccionar tocando la superficie en 3D** (pared, suelo, techo de una estancia) y que la lista lateral se sincronice.
2. **Deshacer/rehacer de diseño** separado del deshacer del plano.
3. **Estado de diseño versionado y compacto en el enlace** (`version` + mapa superficie → material), que permite comparar variantes sin guardar en servidor.

**Cómo implementarlo:**
1. **Superficies con identidad.**
   - Cada pared, suelo y techo del 3D lleva un identificador estable (`room:<id>/wall:<n>`, `room:<id>/floor`, `room:<id>/ceiling`), como `userData` de su malla.
   - Una pulsación sobre la malla (raycaster) la selecciona; la lista lateral muestra la estancia y la superficie.
2. **Catálogo por categorías** (madera, cerámica, piedra, pintura) sobre `material-tokens-core.js`, con miniatura, nombre y acabado. Las texturas son CC0, por ejemplo Poly Haven, que ya usamos en F03.
3. **Historial de diseño** independiente: una pila de cambios `{superficie, antes, después}` con deshacer, rehacer y restablecer.
4. **Enlace.** `d=` en base64url de `{v:1, m:{superficie: token}}`, validado y con versión. Se abre en solo lectura con «Usar esta propuesta». Es compatible con la vigencia de enlaces de `share-expiry-core.js`.
5. **Rendimiento.**
   - Mantener three r160 local (sin CDN de Google).
   - Texturas KTX2 o WebP con varios tamaños, y carga diferida por categoría.
   - Objetivo: menos de 3 s hasta la primera imagen en móvil.

## 3 · Tiles: fotos pre-renderizadas por combinación

**Lo observado.**
- No hay canvas. Cada combinación es una imagen: `img/wide_<baldosa>_<metal>_<day|golden|night>.jpg`, con 4 baldosas × 3 metales × 3 luces.
- La URL guarda el estado: `#tile=ochre&metal=brass&light=1.00`.
- El deslizador de luz funde las tres fotos según su valor (0 a 2), y el cambio se ve sin saltos.
- Hay tres primeros planos de detalle (hornacina, grifería y desagüe), cada uno con ficha técnica: medidas, junta y acabado.

**Por qué nos interesa.** Muestra la calidad que espera el cliente en el momento de decidir: **fotos, no un 3D en tiempo real**, con cambio instantáneo y datos técnicos al lado. En RUBIK ya generamos renders (Render por estancia, Blender/Cycles en OP-10). Este patrón convierte esos renders en un **comparador de opciones listo para enviar**.

**Cómo implementarlo:**
1. **Matriz de variantes por vista.** En Render, para una vista elegida, generar las combinaciones de 2–3 ejes (material principal × acabado metálico × luz) con el kit Blender existente. El nombre del archivo sigue los ejes y va en el ZIP de entrega.
2. **Visor «Opciones»** dentro del enlace de cliente.
   - Muestra la imagen de la combinación.
   - El eje de luz es continuo y funde dos imágenes en un `<canvas>` o con `opacity`.
   - La combinación va en el hash.
   - Al lado, ficha técnica desde `material-tokens-core` (formato, acabado, junta) y precio si existe.
3. **Detalles.** 2–3 primeros planos por vista, con su ficha.
4. **Coste.** El número de renders crece multiplicando las opciones de cada eje; hay que limitarlo a unas 36 imágenes por vista y avisar antes de lanzar Blender. Es una acción con gasto y necesita autorización del propietario.

## 4 · urbanpy: datos urbanos y accesibilidad

**Lo leído.**
- Es una bifurcación de EL-BID/urbanpy (último commit `ddd0360b`, 23/05/2026), con licencia **GNU GPL-3.0**.
- Sus módulos:
  - `download`: Nominatim, Overpass (POI), grafo OSMnx y población HDX/Meta;
  - `geom`: hexágonos H3, cruce con población y estadísticas de calles;
  - `routing`: matrices de tiempo con OSRM (Docker) o Google;
  - `accessibility` y `plotting`: isócronas y mapas Plotly.

**Por qué nos interesa.** «Desde el paisaje» y el entorno urbano (8C-D) ya colocan la parcela en su contexto. urbanpy aporta el **dato de ubicación** que el cliente valora: a cuántos minutos andando están el colegio, el supermercado o la parada; densidad de población; isócronas de 5, 10 y 15 minutos. Encaja como un capítulo «Entorno y servicios» en la entrega.

**Cómo implementarlo (respetando la licencia):**
1. **No incorporar su código al navegador ni al repositorio de RUBIK.** Es GPL-3.0: obligaría a publicar RUBIK bajo GPL.
2. **Opción A, recomendada.** Un servicio aparte, en el laboratorio o en un contenedor:
   - usa urbanpy tal cual (proceso propio, GPL respetada);
   - recibe coordenadas de la parcela y devuelve un JSON con POI por categoría, tiempos a pie y en coche, y el polígono GeoJSON de las isócronas;
   - RUBIK solo consume ese JSON y lo dibuja (capas de entorno y tarjeta «Servicios cercanos»).
3. **Opción B.** Reimplementar en JS lo mínimo (consulta Overpass de POI + distancia en línea recta o por OSRM público) sin usar su código.
4. **Datos.** OSM es ODbL y exige atribución visible; HDX depende del conjunto de datos. Las coordenadas de clientes reales son privadas: el servicio no debe registrarlas.
5. **Coste y despliegue.** OSRM con Docker necesita servidor. Requiere decisión del propietario sobre gasto y despliegue.

## Orden recomendado

1. **Cabin → Presentación con puntos de interés y luz día/noche.** Es el mayor impacto visual y aprovecha módulos existentes: etiquetas, paradas y sol. Sin coste externo.
2. **Decordiva → selección de superficie en 3D, historial de diseño y enlace con el diseño en la URL.** Amplía la Paleta (ENT-09) y el enlace de cliente.
3. **Tiles → visor «Opciones» con matriz de renders.** Depende del gasto de renderizado; requiere autorización.
4. **urbanpy → servicio aparte «Entorno y servicios».** Depende del despliegue y de la licencia; requiere decisión.

Cada punto debe ir en su propio corte y rama, con pruebas de navegador (ES/EN, sin texto chino visible, escritorio y móvil, toque y teclado), evidencias y relevo, según el protocolo. Este documento no autoriza implementación, gasto ni despliegue.
