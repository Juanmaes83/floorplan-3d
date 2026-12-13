# Cortes pendientes · referencias externas (auditoría 13/12/2026)

**Para quién.** Cualquier persona junior o IA que continúe este trabajo. Cada corte se puede hacer solo, en este orden, sin repetir la auditoría.

**Qué leer antes, y en este orden:**
1. `AGENTS.md`:
   - mandato de publicación;
   - regla de idioma: nunca se muestra texto en chino en ES/EN.
2. [`docs/agents/PROTOCOLO-COORDINACION-MULTIAGENTE.md`](../../agents/PROTOCOLO-COORDINACION-MULTIAGENTE.md), §§2, 3, 4.1–4.3 y 7.
3. [README de esta auditoría](README.md): qué es cada referencia y por qué interesa.
4. Las evidencias de [`evidencias/`](evidencias/).

**Reglas comunes a todos los cortes.**
- **Ramas y alcance.**
  - Una rama propia por corte (`claude/<id>-<tema>` o `codex/<id>-<tema>`), creada desde el `master` vigente.
  - No tocar ramas ajenas. Sin PR productiva, fusión, activación, gasto ni despliegue sin autorización del propietario.
- **Nada copiado de los sitios auditados:**
  - ni código;
  - ni imágenes, textos o marca. El sitio Cabin imita a Airbnb: no usar su marca ni su interfaz.
  - Solo el patrón de interacción.
- **Recursos nuevos:** solo con licencia CC0 o propia, registrada en `docs/licenses/`.
- **Pruebas de navegador** en estas condiciones:
  - escritorio 1440×900, móvil vertical 390×844 y móvil horizontal 844×390;
  - ES y EN, con toque y con teclado;
  - más la guarda `tests/no-chinese-display.browser.test.cjs`.
- **Entrega:** SHA completo, árbol, base, archivos, pruebas, evidencias (antes/después y vídeo), límites y siguiente acción.

**Evidencias por referencia.**
- **Cabin:** [`evidencias/cabin/`](evidencias/cabin/).
  - Escena: `cabin-2_11-orbita.jpg`.
  - Tarjeta de punto de interés y luz de atardecer: `cabin-3_21-luz-2.jpg`.
  - Vídeos `video-cabin-*.mp4`.
- **Decordiva:** [`evidencias/decordiva/`](evidencias/decordiva/).
  - Lista de piezas: `decordiva-2_10-cargado.jpg`.
  - Materiales aplicados: `decordiva-3_31-Back_Wall-cambio.jpg`.
  - Vídeo.
- **Tiles:** [`evidencias/tiles/`](evidencias/tiles/).
  - Combinaciones y luz: `tiles-2_11-*.jpg`.
  - Vídeo.
- **urbanpy:** [`evidencias/urbanpy/ficha.md`](evidencias/urbanpy/ficha.md).
- **Inventario de red:** los `red-*.json` (modelos `.glb`, `.hdr`, imágenes, hosts y errores).

**Enlaces auditados:**
- https://catskills-cabin-in-3d.marvin471512.chatgpt.site/ (la escena 3D está en `scene.html?preview&v=38`).
- https://decordiva.itssudhir.com/?d=eyJ2ZXJzaW9uIjoxLCJ0ZXh0dXJlcyI6eyJjZWlsaW5nIjp7InRleHR1cmVJZCI6ImVkaXRvci13b29kLXdvb2RwYXJxdWV0MTQiLCJjYXRlZ29yeUlkIjoid29vZCJ9fX0
- https://tiles.mattrothenberg.com/#tile=terrazzo&metal=chrome&light=0.00&view=niche
- https://github.com/Juanmaes83/urbanpy

**Herramientas de captura usadas.** Eran locales y no forman parte del producto. Para repetirlas: Playwright + Chromium con `--use-gl=angle --use-angle=swiftshader`, navegar, grabar vídeo (`recordVideo`) y registrar peticiones de red. Hay que permitir los hosts de los sitios en el entorno; Decordiva necesita además `www.gstatic.com`.

---

## RX-1 · Presentación con puntos de interés y luz día / atardecer / noche (referencia: Cabin) · PRIORIDAD 1

**Objetivo.** El cliente recorre la vivienda y la parcela tocando etiquetas 3D. Cada una lleva la cámara a su vista y abre una tarjeta con imagen y texto. Puede cambiar la luz entre mañana, atardecer y noche.

**Ya existe (no rehacer):**
- Presentación con paradas por estancia (`js/presentation-ui.js`, `js/presentation-film.js`).
- Etiquetas 3D (`js/rubik-labels.js`, `js/label-layout-core.js`).
- Sol (`js/plan-sun-drone-core.js`).
- «Desde el paisaje», para la parcela y el entorno.
- Render por estancia, que da la imagen de cada vista.

**Tareas:**
1. **Inventario.** Leer cómo se crean las paradas y las etiquetas y anotar qué datos tiene cada parada (id, estancia, cámara).
2. **Etiquetas de parada.** Una etiqueta 3D por parada, anclada al centroide de la estancia o al elemento exterior. Debe:
   - no solaparse (`label-layout-core`);
   - ocultarse si queda detrás de la cámara;
   - medir al menos 44 px táctiles.
3. **Viaje y tarjeta.**
   - Al pulsar la etiqueta, la cámara viaja a la parada; reutilizar el movimiento existente.
   - Se abre una tarjeta con la imagen de Render de esa vista (o un hueco si no hay) y una línea de texto editable.
   - Escape o «×» cierran la tarjeta y el foco vuelve a la etiqueta.
4. **Selector de luz** en la cabecera de Presentación, con tres estados: mañana, atardecer y noche.
   - Por la noche: huecos con emisivo cálido y luces puntuales en exteriores marcados.
   - Con `prefers-reduced-motion`, cambio sin animación.
   - El estado no modifica el proyecto: la captura PNG del proyecto no cambia.
5. **Entrar / volver.** Desde una parada exterior («Entrada») se pasa a una interior y se vuelve con «Volver a la parcela».
6. **Pruebas.** Prueba nueva `tests/presentacion-puntos-luz.browser.test.cjs` que cubra:
   - etiquetas visibles y sin solape;
   - viaje a la parada correcta;
   - tarjeta con foco y Escape;
   - los tres estados de luz;
   - proyecto intacto;
   - las condiciones comunes: tres formatos, ES/EN, sin chino visible.
7. **Evidencias.** Capturas antes/después en los tres formatos y vídeo continuo de un recorrido.

**Criterio de cierre.** Las pruebas pasan en la CI (Consolidation verde en su shard) y la revisión visual del propietario.

## RX-2 · Materiales por superficie, historial de diseño y enlace con el diseño (referencia: Decordiva) · PRIORIDAD 2

**Objetivo.** Seleccionar una pared, suelo o techo tocándolo en 3D, elegir su material por categorías, deshacer o rehacer y compartir un enlace que reproduzca exactamente la propuesta.

**Ya existe (no rehacer):**
- Paleta ENT-09 (selección persistente, D3/PDF/HTML/P7).
- `js/material-tokens-core.js`.
- Enlace de cliente: `js/share-link-ui.js`, `js/share-registry-core.js` y `js/share-expiry-core.js` (vigencia).
- Texturas CC0 de F03 (Poly Haven).

**Tareas:**
1. **Identidad de superficie.**
   - Cada malla de pared, suelo y techo lleva `userData.surfaceId` estable: `room:<id>/wall:<n>`, `room:<id>/floor` y `room:<id>/ceiling`.
   - Debe sobrevivir a recargas y a cambios de vista.
2. **Selección por toque.**
   - Raycaster sobre las superficies; resalta la seleccionada.
   - La lista lateral muestra estancia y superficie y se sincroniza en ambos sentidos.
3. **Catálogo por categorías** (madera, cerámica, piedra, pintura) sobre `material-tokens-core`, con miniatura, nombre y acabado. Solo texturas CC0 registradas.
4. **Historial de diseño**, separado del deshacer del plano: pila `{surfaceId, antes, después}` con deshacer, rehacer y restablecer.
5. **Enlace.**
   - `d=` en base64url de `{"v":1,"m":{"<surfaceId>":"<token>"}}`.
   - Se valida (versión, superficies y tokens existentes) y se abre en solo lectura, con «Usar esta propuesta».
   - Respeta la vigencia de `share-expiry-core`.
6. **Rendimiento.**
   - Recursos locales: three r160 de `vendor/`, sin CDN externo.
   - Texturas WebP o KTX2 en dos tamaños, con carga diferida por categoría.
   - Objetivo: menos de 3 s hasta la primera imagen en móvil.
7. **Pruebas.** Prueba nueva `tests/materiales-superficie.browser.test.cjs` que cubra:
   - selección por toque y por lista;
   - aplicar un material, deshacer y rehacer;
   - que el enlace reproduce el diseño;
   - que un enlace con versión desconocida se rechaza con mensaje claro;
   - las condiciones comunes.

## RX-3 · Visor «Opciones» con renders por combinación (referencia: Tiles) · PRIORIDAD 3 · REQUIERE AUTORIZACIÓN DE GASTO

**Objetivo.** El cliente compara opciones con fotos realistas: material × acabado metálico × luz. El cambio es instantáneo y la ficha técnica está al lado.

**Ya existe:**
- Render por estancia.
- Kit Blender/Cycles de OP-10 (preparar, renderizar, verificar, empaquetar).
- Enlace de cliente.

**Tareas:**
1. **Matriz.**
   - Para una vista, definir hasta 3 ejes. Ejemplo: 4 materiales × 3 metales × 3 luces = 36 imágenes.
   - Mostrar el número y el tiempo estimado **antes** de lanzar Blender, y pedir confirmación.
2. **Nombres.** `<vista>_<material>_<metal>_<day|golden|night>.jpg` dentro del ZIP de entrega, con un `manifest.json` de los ejes.
3. **Visor.**
   - Muestra la imagen de la combinación.
   - El eje de luz es continuo y funde dos imágenes.
   - El estado va en el hash (`#m=…&k=…&l=1.00`).
   - Ficha técnica desde `material-tokens-core`: formato, acabado, junta y precio si existe.
4. **Detalles.** De 2 a 3 primeros planos por vista, cada uno con su ficha.
5. **Pruebas.** Prueba de navegador del visor con imágenes de prueba generadas, sin Blender en la CI, y prueba pura del manifiesto.

## RX-4 · «Entorno y servicios» con datos urbanos (referencia: urbanpy) · PRIORIDAD 4 · REQUIERE DECISIÓN DE DESPLIEGUE

**Objetivo.** En «Desde el paisaje» y en la entrega, mostrar qué hay cerca de la parcela: colegios, comercio y transporte, con tiempos a pie o en coche e isócronas de 5, 10 y 15 minutos.

**Restricción de licencia.**
- urbanpy es **GPL-3.0**: su código no entra en RUBIK.
- Hay dos opciones:
  - **A. Servicio aparte (recomendada).** Repositorio o laboratorio propio que use urbanpy y devuelva JSON. Requiere autorización de despliegue y gasto, porque OSRM con Docker necesita servidor.
  - **B. Reimplementación mínima propia en JS.** Consulta Overpass de POI y distancia en línea recta u OSRM público, sin copiar urbanpy.

**Tareas:**
1. **Contrato JSON** `docs/contracts/entorno-servicios.v1.md`:
   - entrada: coordenadas y radio;
   - salida: POI por categoría (nombre, tipo, distancia, minutos) e isócronas GeoJSON;
   - atribución.
2. Prototipo de la opción elegida, fuera de RUBIK si es A.
3. **Consumo en RUBIK.**
   - Capa de entorno, que reutiliza las capas de contexto existentes.
   - Tarjeta «Servicios cercanos».
   - Atribución visible «© OpenStreetMap contributors» (ODbL).
4. **Privacidad.** Las coordenadas de clientes reales no se registran ni se suben a GitHub; en las pruebas solo hay ubicaciones ficticias.
5. **Pruebas.** Prueba pura del contrato y prueba de navegador con respuesta simulada.

---

## Otros pendientes vivos (no son de esta auditoría)

- **G7 · Regresiones de Presentación.**
  - Rama `claude/g7-presentacion-regresiones`, último SHA `8178ecbc4fd8388a8a968deef558bc1ce5a7bde5`.
  - Ver [su README](https://github.com/Juanmaes83/floorplan-3d/blob/claude/g7-presentacion-regresiones/docs/qa/g7-presentacion-regresiones/README.md).
  - En local pasan las cinco suites afectadas.
  - En la CI, Consolidation [48516015886](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48516015886) terminó como correcta, pero el job histórico `movil-revision` falló. Hay que leer su TAP, corregir si procede y actualizar el README.
  - Codex incorpora el parche; Codex y Juanma deciden la fusión.
- **PR-MP4.** Generar y entregar la película desde RUBIK (`claude/pelicula-desde-rubik`). Sigue en cola.
