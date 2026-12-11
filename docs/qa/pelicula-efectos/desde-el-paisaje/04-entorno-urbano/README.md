# Desde el paisaje · calles y edificios vecinos (entorno urbano)

Rama `claude/paisaje-entorno-urbano`, base `master@cf214e767c268ed4220c2d8c86024a5e6c165dfe` (incluye 09 Paleta y 13 Fachada). SHA de código `e5165cba`; candidata y CI en § «Candidata para revisión».

**Qué resuelve.** «Desde el paisaje» (Entregar › P12) mostraba la vivienda sobre el terreno y la ortofoto de su parcela. El cliente veía la casa, pero no reconocía la calle ni por dónde se llega. Ahora el profesional añade desde la plataforma, sin herramientas externas, la calle de acceso, los edificios vecinos y una ortofoto y un terreno de mayor radio. El ZIP lo lleva y el rodaje de Blender lo monta.

## Recorrido del profesional (sin Claude Code)

1. **Analizar › Contexto territorial.** Parcela (Catastro), ortofoto (PNOA) y terreno (MDT05), como hasta ahora. Coloca la vivienda tocando la parcela y guarda.
2. **«Calles y edificios vecinos».** Elige el radio (150 m por defecto) y pulsa «Cargar». Si OpenStreetMap no responde, la pantalla lo dice y ofrece «Usar archivo OSM…» con un `.osm` exportado de openstreetmap.org (Exportar). Un archivo no válido se rechaza con un mensaje claro.
3. **Calle de acceso.** RUBIK propone las calles con nombre más cercanas, ordenadas por distancia. «Llegar desde el otro extremo» invierte el sentido. La vista cenital muestra ortofoto, edificios (rojo), calles (amarillo), recorrido de llegada (verde) y parcela (blanco).
4. **Entregar › P12 › Desde el paisaje.** La casilla «Incluir la calle de acceso y los edificios vecinos» resume la llegada y el número de edificios. Desmarcada, el ZIP es el de siempre (fondo actual).
5. **Escena para Blender.** Al preparar el ZIP se declaran el entorno, las fuentes y las licencias. «Render y entrega sin código» con `RENDERIZAR-windows.bat` / `renderizar.sh`, como en el resto de películas.

Capturas del fixture sintético (escritorio y móvil, ES y EN): [1440 ES](capturas/1440-es-entorno.png) · [1440 EN](capturas/1440-en-entorno.png) · [390 ES](capturas/390-es-entorno.png) · [390 EN](capturas/390-en-entorno.png)

## Datos y licencias

- **OpenStreetMap (ODbL).** Se atribuye en pantalla, en el ZIP y en el rótulo de la película. Los volúmenes son orientativos. Las alturas salen de la etiqueta `height`, de `building:levels` o se estiman por tipo, y cada caso se declara con su recuento.
- **Persistencia mínima.** El proyecto solo guarda metadatos pequeños en `extensions['x-urban-context']` (radio, calle y sentido elegidos). Los datos pesados son de sesión. Tras recargar, P12 pide volver a cargar el entorno y la casilla queda desactivada hasta entonces.
- **Sin referencia catastral.** El manifiesto del sitio pasa a `1.1.0` con el bloque `urban` solo cuando se incluye, y nunca lleva la referencia. Sin entorno urbano, el manifiesto no cambia.
- **Revisión intacta.** La revisión de las piezas (`versionCode` de `FloorPlanGuide.revision`) no incluye `site` ni `extensions`. La prueba de navegador crea piezas reales de Paleta 09 y Fachada 13 (aprobada) y comprueba que siguen en estado `ok` tras guardar el entorno y tras recargar.
- **Historia del cambio (P10): hallazgo y corrección.** La huella de P10 era el SHA-256 del proyecto guardado completo, con su `updatedAt`. Cualquier guardado, también el del entorno, dejaba la historia **obsoleta**; se reprodujo en el navegador (historia guardada → entorno guardado → recarga → `OBSOLETE`). Ahora las historias nuevas usan `revision-v2`: la misma huella, sin la marca de guardado y sin las extensiones que se declaran `revisionNeutral` (el entorno urbano lo hace). Si el entorno creó `extensions`, al quitarlo el proyecto vuelve a ser idéntico. Las historias guardadas antes conservan su método y se evalúan como siempre. Un cambio real (nombre, muros, estancias…) sigue dejándolas obsoletas.

## Medidas del recorrido real

Recorrido real del producto en Chromium 1440×900 sobre la parcela que eligió el propietario. Este repositorio es público, así que aquí no figuran la referencia, el nombre de las calles ni imágenes del emplazamiento real; ese material se entrega aparte. [Medidas](medidas-flujo.json)

| Paso | Resultado |
|---|---|
| Parcela · ortofoto · terreno | 32 ms (caché) · 448 ms · 579 ms |
| OpenStreetMap en línea | En esta primera pasada local, el script de recorrido bloqueaba Overpass a propósito: aviso a los 1,2 s y camino del archivo. Con Overpass abierto, ver «Recorrido en la Preview exacta». |
| Archivo `.osm` (1,7 MB) | Cargado en 726 ms; preparación 615 ms |
| Entorno | 65 edificios (5 por plantas, 60 estimados), 36 calles (26 con nombre), 174 fuera de radio, 1 retirado de la parcela |
| Acceso | Calle residencial a 14,2 m de la parcela, recorrido de llegada de 70 m |
| ZIP con entorno urbano | 15.541.276 B, preparado en 4,6 s |
| ZIP fondo actual | 14.934.205 B, preparado en 3,4 s (+607 KB con entorno) |
| Errores de página | 0 |

## Recorrido en la Preview exacta (Vercel)

Recorrido completo sobre la Preview de la rama, desplegada con el código de `85dfb8de3377788b3166997a88df54bb02cb0b18` (`dpl_6xFZiJ6zS7QpipDYexG62ktfRDfS`).
- El `index.html` servido solo difiere del commit en el script de comentarios de Vercel; los `js/` servidos son idénticos.
- Mismo emplazamiento real, Chromium 1440×900, sin servidor local.
- Se descargan los dos paquetes con el botón real «Descargar ZIP».

| Paso | Resultado |
|---|---|
| Parcela · ortofoto · terreno | 26 ms · 381 ms · 623 ms |
| OpenStreetMap en línea | Error a los 8,5 s, con el aviso correcto («Puedes usar un archivo .osm…»). Causa externa, diagnosticada en la tabla siguiente. |
| Archivo `.osm` (1,7 MB) | Cargado en 739 ms; preparación 637 ms. Mismos recuentos y acceso que en local. |
| P12 | Casilla `ready`; la confirmación indica la llegada y los edificios vecinos. Sin entorno: «fondo de siempre». |
| ZIP con entorno urbano | 15.541.276 B, preparado en 6,1 s. Descarga real idéntica al preparado: sha256 `c56bf5fa…59b6bd4` |
| ZIP fondo actual | 14.934.205 B, preparado en 3,3 s. Descarga real idéntica: sha256 `00973c67…fd20e9` |
| Errores de página | 0 |

**OpenStreetMap en línea · diagnóstico.** Se reprodujo fuera del navegador con la misma consulta que genera `osm-urban-provider.js`:

| Servidor | Respuesta | Comportamiento del producto |
|---|---|---|
| `overpass-api.de` | Corta la conexión TLS desde este contenedor (`/api/status` también). | Lo pasa al siguiente servidor. |
| `overpass.kumi.systems` | HTTP 200, `text/html`, con la página «OSM3S Response» y `runtime error: open64 … /opt/osm/db//osm3s_osm_base`: su base de datos no está disponible. | Lo rechaza, porque no es JSON. |

El producto actúa como debe: no acepta una página de error como datos y ofrece el archivo. Es un fallo de los servidores públicos, no del código; queda como verificación G7 con red abierta.

**De P12 al rodaje.** Desde el ZIP descargado de la Preview, sin tocar nada, se ejecutó la preparación del kit (`PASS`: 1508 objetos, 1508 mallas esperadas). Después se rodó el fotograma 300 con la cámara del rodaje B.

| Comparación con el mismo fotograma del rodaje B | Resultado |
|---|---|
| Tamaño | 1280×720 |
| Diferencia media | 0,057/255 |
| Píxeles con diferencia > 8 | 0,011 % (ruido del muestreo) |

El ZIP de la Preview y el ZIP rodado tienen la misma escena, texturas, ortofoto, terreno y kit. Solo difieren en la identificación de la captura, las fechas de obtención y el texto de privacidad del manifiesto.

**Segunda pasada, con el kit corregido.** Se repitió el recorrido sobre la Preview de `1e0f03c40de437818a03ae93f9975eae2fe5467e` (`dpl_CzVtRRgpJaXv1oX21R264ynpddmg`); el `blender-entorno.py` servido coincide byte a byte con el commit.

| Paso | Resultado |
|---|---|
| Parcela · ortofoto · terreno | 16 ms · 314 ms · 567 ms |
| OpenStreetMap en línea | Mismo error externo, a los 4,2 s |
| Archivo `.osm` | Cargado en 634 ms |
| ZIP con entorno | 15.541.966 B en 4,2 s; descarga idéntica, sha256 `681e71f2…2823c7` |
| ZIP fondo actual | 14.934.895 B en 2,3 s; descarga idéntica, sha256 `93822c35…f3e70` |
| Errores de página | 0 |

Los dos rodajes A/B se hicieron con **estos dos ZIP descargados de la Preview**, sin modificarlos.

## Rodajes A/B

**Terminados el 9/12.** Los dos rodajes se hicieron con los ZIP descargados de la Preview del kit corregido (1e0f03c4), con el mismo perfil y la misma cámara.
- **A · entorno actual:** `actual.zip`, sin entorno urbano.
- **B · entorno urbano:** `urbano.zip`, con calle y edificios vecinos.
- **Perfil común:** `--profile revision --shot pelicula --light dia --tex rodaje-texturas --con-guion`.
- **Cámara:** B la guardó (`camara-B.json`, sha256 `b804a961…085d20`) y A la reprodujo fotograma a fotograma. El informe de A lo declara: «cámara REPRODUCIDA … sha256 b804a9617065…».

Insumos, tramos sin pérdida y comando de reanudación: [punto de reanudación](reanudacion/README.md).

| Salida | Fotogramas | Duración | Resolución · cadencia | Códec | Peso (B) | sha256 | Decodificación |
|---|---|---|---|---|---|---|---|
| `A-entorno-actual.mp4` | 600 | 25,000 s | 1280 × 720 · 24 fps | H.264 High, yuv420p | 6 854 209 | `2723210ee4779527522d6c7f86e0f7d580f42cddb9a25ab46d090d0553eb3f79` | entera, `ffmpeg -f null`, rc 0 |
| `B-entorno-urbano.mp4` | 600 | 25,000 s | 1280 × 720 · 24 fps | H.264 High, yuv420p | 8 757 030 | `8b6c0ac66b5bc17bd9645f413b6572f562e256e79b9283511043bbc81ad6eb4f` | entera, rc 0 |
| `comparativa-A-B.mp4` (A a la izquierda, B a la derecha) | 600 | 25,000 s | 1920 × 540 · 24 fps | H.264 | 7 015 380 | `d5d8df6fce67c3a0c66be19bba34281b4a814512ced77764df6d55bdb368414b` | entera, rc 0 |

Los fotogramas se cuentan con `ffprobe -count_frames`. Rodaje en CPU (4 vCPU Xeon a 2,1 GHz, bpy 5.2.1): **B en 16 098 s y A en 13 407 s**.

**Dossier 2560 × 1440** (perfil `entrega1440`, 32 muestras, misma cámara):

| Imagen | Tiempo | sha256 |
|---|---|---|
| B · f60 aéreo | 144 s | `0b87bcc0b357d05adc8c413325a15dfd33269ef6a67355693deb0a48f32e44e9` |
| B · f200 descenso | 137 s | `5917324ecc89a45735da67a0092a9569209439fdc3c9142b2353340a18274f52` |
| A · f60 aéreo | 188 s | `1c5cb561f7da8529715ec15a46f3b85bf4f28e434452866963059b61be5b6fbf` |
| A · f200 descenso | 232 s | `16d82cf4739610a4b43385aee7b7fec8178dcac7b679059fe35cbee449f04f2f` |

**Láminas A|B con fotogramas equivalentes:**

| Lámina | sha256 |
|---|---|
| f60 aéreo | `6c3c10a8…f0` |
| f140 aéreo | `0e848516…aa` |
| f200 descenso | `bf1e2eaf…d5` |
| f263 llegada | `7b8a46ee…a5` |
| f300 acceso | `7cfbb022…f0` |
| f450 interior | `7e7c19f0…28` |

Todas las salidas, imágenes y vídeos del emplazamiento real se entregaron **solo por el canal privado** (adjuntos de sesión a Juanma, 9/12). Las huellas completas están en `reanudacion/SHA256SUMS` y en el `SHA256SUMS` privado que acompaña a las salidas.

**Revisión.**

| Criterio | Resultado |
|---|---|
| Vista aérea (f0–95) | B sitúa la vivienda en su manzana: calle, cruce y vecinos en gris de maqueta. En A, con la misma cámara, la parcela aparece como una placa aislada sobre fondo oscuro. Es la diferencia que aporta el entorno urbano. |
| La vivienda se distingue de los vecinos | Sí. La vivienda va en sus colores claros y los vecinos en gris uniforme, también en el dossier a 2560 × 1440. |
| Descenso y llegada desde la calle (f96–383) | Sí en B: se sigue la calle hasta la vivienda y el rótulo «Llegada por <CALLE>» identifica el acceso. A no tiene calle. |
| Calzada limpia | Sin terreno que asome en ningún plano. **Límite:** a ras de suelo, en la llegada (≈ f250–300), la calzada de maqueta se ve como una franja azulada. El suelo PBR de `claude/paisaje-calidad` (pares reales del 9/12) la sustituye por asfalto y acera. |
| Atribuciones legibles | Sí, en los dos vídeos y en el dossier. B añade «© colaboradores de OpenStreetMap (ODbL)». |
| Puerta e interior (f384–599) | Iguales en A y B. El entorno no cambia el interior. |

## Blosm 2.9.0 frente al importador de RUBIK

Blosm se instaló en un perfil aislado de Blender 5.2 e importó el mismo `.osm` del recorrido real en el modo 3D simple. Blosm es GPL-3.0, así que RUBIK no lo empaqueta ni lo redistribuye.

| Aspecto | Blosm 2.9.0 | RUBIK (esta rama) |
|---|---|---|
| Quién lo usa | El profesional instala Blender y el complemento, y configura capas | Desde la plataforma, en Analizar y Entregar |
| Tiempo de importación | 0,12–0,24 s | 0,6 s de preparación en el navegador |
| Alcance | Todo el archivo: 180 edificios en una malla, sin radio | 65 edificios en 150 m alrededor de la parcela |
| Parcela propia | Conserva el edificio que ocupa la parcela (choca con la vivienda) | Lo retira y lo declara |
| Marco | Mercator transversal con origen en el centro del archivo; la parcela no cae en el origen | Mismo marco que la vivienda, el terreno y la ortofoto |
| Terreno y ortofoto | No, sin red ni credenciales propias | MDT05 y PNOA ampliados y alineados |
| Calle de acceso | No | Elegida por el profesional, con sentido y recorrido |
| Materiales | Pared y cubierta lisas | Cubiertas con la ortofoto y volúmenes integrados en el rodaje |

**Conclusión.** Blosm es una buena herramienta de escritorio para un artista en Blender, pero no cumple el requisito del encargo: que el profesional lo haga desde RUBIK sin instalar nada. Se adopta el importador propio y Blosm queda como referencia de calidad. Las cifras proceden de [`blosm-3Dsimple.json`](blosm-3Dsimple.json).

## Encaje con el resto de entregables

| Entregable | ¿Lee el entorno urbano? | Efecto | Evidencia |
|---|---|---|---|
| P12 Desde el paisaje | Sí, con la casilla | Llegada y vecinos en el ZIP y el rodaje | `paisaje-urbano.browser` 4/4 |
| 13 Fachada (piezas `facade`) | No | Fachada aprobada en `ok` tras guardar el entorno y recargar | `paisaje-urbano.browser` 4/4 |
| 09 Paleta (piezas `palette`) | No | Paleta en `ok` tras guardar el entorno y recargar | `paisaje-urbano.browser` 4/4 |
| P10 Historia del cambio | No (lo ignora por `revisionNeutral`) | Sigue vigente tras guardar el entorno y recargar; un cambio real la deja obsoleta | `story-layers.browser` 5/5 · `story-layers-core` |
| P4 Evolución de obra (hitos) | No | Sin cambios | Consumidores: solo P12 y Escena |
| P3 Visita 3D · P11 Presentación | No | Sin cambios | Ídem |
| Render por estancia | No | Su manifiesto no lleva `urban` | `zip(false)` sin `urban` ni versión |

Los únicos consumidores de `x-urban-context` son `pelicula-efectos-ui.js`, `scene-export-ui.js`, `scene-delivery-core.js`, `scene-site-core.js` y el propio módulo de territorio.

## Correcciones hechas durante la prueba

- **Huella aproximada.** Con la clasificación de fachadas incompleta, la colocación usa el contorno exterior de los muros y lo avisa en pantalla en vez de bloquear.
- **Idioma.** En EN, la atribución OSM y la distancia de acceso aparecían en español (el respaldo de `t()` trataba la cadena vacía como ausente); corregido.
- **Decimales.** La longitud en P12 usaba punto en ES; ahora usa coma.
- **Vista previa.** El recorte sigue la proporción del panel y llena el recuadro (`slice`): sin bandas oscuras.
- **Rodaje: proyecto y entorno.** En los primeros 407 fotogramas del rodaje B aparecieron dos defectos; el rodaje se detuvo, se corrigió el kit (`blender-entorno.py`) y se rodó de nuevo desde cero.
  - Los vecinos tenían el mismo blanco cálido que la vivienda y desde el aire no se distinguía cuál era el proyecto. Ahora van en gris de maqueta: el contexto en gris y el proyecto en su color.
  - El terreno atravesaba la cinta de la calzada y dejaba manchas de ortofoto sobre el asfalto. Ahora la cinta se remuestrea cada metro y cada sección queda por encima de cinco muestras a lo ancho.
- **Salida de P12 → Escena para Blender.**
  - Fallo: 8C-D falló una vez en `44d36a23` ([run 48305762326](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48305762326)): el diálogo de exportación no se abrió. «Descargar el paquete para Blender» pulsaba el botón de la tarjeta T1, que Entregar monta en un fotograma posterior; si aún no existía, el clic no hacía nada.
  - Reproducción: con la tarjeta retirada justo antes del clic falla igual (diálogo cerrado, elección guardada).
  - Corrección: la salida abre la exportación con su API (`RubikSceneExport.open`) y solo usa el botón si la API falta.
  - Regresión nueva en `paisaje-urbano.browser.test.cjs`: falla con el código anterior y pasa con el nuevo. Si vuelve a agotarse la espera, la prueba informa del estado.
  - No cambia el contenido del ZIP: los paquetes de los rodajes siguen siendo válidos.
- **Sentido de llegada.** «Llegar desde el otro extremo» muestra su estado pulsado (`aria-pressed`) de forma visible también en móvil.

## Pruebas

- **Unitarias:** `urban-context-core`, `osm-urban-provider`, `territory-runtime-urban`, `scene-site-core`, `story-layers-core` y la suite completa (1861: 1858 superadas, 3 omitidas, 0 fallos).
- **P10:** `story-layers.browser` 5/5 (incluida la nueva: entorno guardado + recarga → vigente; historia heredada → se evalúa con su huella) · `story-flow` y `story-proposal` 6/6.
- **Navegador:** `paisaje-urbano.browser.test.cjs`, 4/4 en {1440×900, 390×844} × {ES, EN}. Cubre datos ausentes, OSM en línea caído, archivo no válido, archivo válido, calle sin nombre legible (nombre CJK oculto), sentido de llegada, cerrar y reabrir, ZIP con y sin entorno, quitar y volver a cargar, recarga de la página, cambio de proyecto, revisión intacta, sin desbordes en móvil, sin chino visible y sin peticiones externas salvo Overpass.
- **Regresión local:** territorio 3/3, terreno 2/2, parcela 6/6, ortofoto 2/2, espacio profesional 17/17, exportación de escena 8/8, m2-s4 14/14, película 4/4, ZIP de película 1/1, guarda de idioma 7/7, navegación de la guía 14/14.
- **CI:** `point-8c-d-terrain` incorpora las pruebas nuevas; la guarda de cobertura registra 0 archivos sin cubrir.

## Límites

- **Carga en línea de OpenStreetMap con datos reales: no verificada.**
  - Desde el contenedor, `overpass-api.de` corta la conexión y `overpass.kumi.systems` devuelve su propia página de error (ver «Recorrido en la Preview exacta»).
  - El camino en línea está cubierto con respuestas simuladas (pruebas unitarias y de navegador).
  - La carga real se hizo con archivo.
  - Verificación G7: un navegador con red abierta debe completar la carga en línea.
- Las alturas sin etiqueta son estimaciones por tipo, declaradas. Los volúmenes son orientativos y blancos a la altura de los ojos; la ortofoto ampliada pierde nitidez en primer plano.
- Precisión de colocación limitada por la huella aproximada cuando faltan fachadas clasificadas.

## Candidata para revisión (9/12)

| Dato | Valor |
|---|---|
| Repositorio · rama | `Juanmaes83/floorplan-3d` · `claude/paisaje-entorno-urbano` |
| Base | `master@cf214e767c268ed4220c2d8c86024a5e6c165dfe` |
| **SHA de código** | `e5165cbaf1edaa01d1f995ae6218699c9d887345` (árbol `8246672729a8aec0f04dd8089db00a1c5d95278c`). Lo que va después solo cambia `docs/`: `git diff --name-only e5165cba HEAD` no lista nada fuera de `docs/`. |
| Preview del SHA de código | `https://floorplan-3d-mayujz164-juanma-espinosas-projects.vercel.app` (`dpl_3cVjNNLJvnL2KZM5xnyDP4svnD4k`, READY) |
| Expediente y su Preview | `a7416472073ec121f8c905888d391d8b36eba2ff` (árbol `318c051287c1ee08db7c29731ea241589dd0589f`) → `https://floorplan-3d-gj7a5su46-juanma-espinosas-projects.vercel.app` (`dpl_BZZJPDkfydamk1JEd3YgbmRkMmp6`, READY). El SHA final es el commit siguiente, que solo anota esta fila; su Preview figura en el informe de publicación. |
| No hay | PR, fusión, activación, despliegue ni Producción, que sigue congelada en #324. |

**CI sobre el código de la candidata.**

- **Point 8C-D terrain context:** en verde.
  - Sobre e5165cba: [run 48309145595](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48309145595).
  - Sobre `eee27e90`, mismo código: [run 48377221926](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48377221926).
- **Consolidation regression:** **pendiente por tiempo, sin fallos.** El job `contract` agota su límite de 45 min.
  - Sobre e5165cba, [run 48309150994](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48309150994), dos intentos: 323 `ok`, 0 `not ok`.
  - Sobre `eee27e90`, [run 48377227599](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48377227599): 332 `ok`, 0 `not ok`.
  - Los otros 25 jobs, en verde.
  - En 44d36a23 terminó en verde en 41 min 49 s ([run 48305767137](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48305767137)).
  - Diagnóstico y propuesta (partir el job o subir el límite): [relevo a Codex](../../../../integration/relevo-codex-p12-y-48-2026-12-09.md), §3.

**OSM.**

| Ruta | Estado |
|---|---|
| Con archivo `.osm` | **Funciona con datos reales**: 634 ms, 65 edificios y 36 calles, y el acceso a unos 70 m. Es el origen de `urbano.zip` y del rodaje B. |
| Carga en línea (Overpass) | **No verificada**, por causas externas (§ «Recorrido en la Preview exacta»). Desde el contenedor, overpass-api.de corta la conexión TLS y overpass.kumi.systems devuelve HTML con un error de su base de datos. El producto rechaza las dos respuestas y ofrece el archivo. Queda para G7 con red abierta (punto 2 de abajo). |

**Pendiente para la revisión.**
- Consolidation completo dentro de su límite.
- Carga en línea de OSM.
- G7 en Windows (abajo).
- Decidir si compensa un rodaje completo con el suelo PBR de `claude/paisaje-calidad`. Los pares reales f60, f200 y f263 de esa rama se entregaron en privado el 9/12.

## Relevo G7 para Codex (Windows)

El contrato del acceso «Elegir efecto» de P12 (ruta, estado y salida) y los resultados de #48 están en [el relevo a Codex del 09/12](../../../../integration/relevo-codex-p12-y-48-2026-12-09.md).

1. Sobre el SHA de cierre: `node --test tests/urban-context-core.test.cjs tests/osm-urban-provider.test.cjs tests/territory-runtime-urban.test.cjs tests/scene-site-core.test.cjs` y `node --test tests/paisaje-urbano.browser.test.cjs` (Chromium local).
2. Con red abierta: Analizar › Contexto territorial › «Cargar» contra Overpass en un emplazamiento sintético o autorizado; anotar tiempo, recuentos y que la atribución aparezca en ES y EN.
3. Entregar › P12 › Desde el paisaje: ZIP con y sin entorno de la misma revisión; `RENDERIZAR-windows.bat` con `--shot pelicula`; comprobar que el rótulo incluye «© colaboradores de OpenStreetMap (ODbL)».
4. Publicar el resultado en `g7-windows/` junto a este expediente, sin referencia catastral, sin nombres de calle e imágenes reales solo con permiso.
