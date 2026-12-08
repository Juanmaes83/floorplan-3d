# Relevo de revisión móvil y presentación · Claude Code 1 (08/12/2026)

Encargo: «Relevo de revisión móvil y presentación · Claude Code 1», §5 del Documento Maestro (4e564c368d2e0a1e999238915dbb6f2bda9c4123).

| Dato | Valor |
|---|---|
| Repositorio | `Juanmaes83/floorplan-3d` |
| Rama | `claude/compassionate-galileo-mlgigy` |
| Base | `claude/movil-usabilidad-revision` @ `8f1571f035c01519d8864156a2319acc5917ce98` |
| Commits | MV-1 `75eac612c93313c997f83ea45d43739a165acc57` · MV-2 `f7d665b0a0c57144dce39a19bc58626be3d38e89` · MV-3 `da14e2ca7f99e1a715287d15a67c057c933b69d2` · MV-4: el commit que añade este documento |
| Producción | **Pendiente.** Se necesita la autorización del propietario sobre un SHA exacto. No hay PR productiva, fusión, despliegue, activación ni gasto. |

## Recuperación de Claude Code 2 y paisaje urbano

- **Claude Code 2:** el remoto no tiene ningún avance posterior a `8f1571f0` en `claude/movil-usabilidad-revision`, la rama de partida. Este relevo parte de ese punto.
- **Paisaje urbano:**
  - Sigue en su propia rama. Este relevo no lo integra ni lo toca.
  - Los resultados del rodaje de Claude Code 2 **no se pueden recuperar**: no están publicados.
  - El único material disponible es la rama de laboratorio de Codex `codex/sculpt-blosm-entorno-urbano` @ `392cf87`.
  - Antes de repetir el rodaje hay que partir de esa rama y confirmar con su dueño qué resultados son válidos.

## Qué cambia (causa → corrección)

### MV-1 · Blueprint y Despiece por estancia (`75eac612`)

- **Causa:** el selector «Mostrar» no existía en el teléfono, o tapaba el lienzo, y no había vuelta a «Proyecto completo».
- **Corrección:**
  - Se elige una estancia real: piezas, capas, rótulos, cotas y lámina.
  - Se vuelve a «Proyecto completo».
  - En el teléfono, el selector vive en la fila de acciones de la cabecera. En horizontal va en la barra, al final.
- **Prueba:** `tests/bpdp-estancia.browser.test.cjs`.

### MV-2 · Presentación → Vídeo → Render (`f7d665b0`)

- **Causa:**
  - Durante la vista previa, el botón decía «Grabando vídeo…» y no se grababa nada.
  - Render abría con la vista previa aún en marcha.
- **Corrección:**
  - El botón dice «Detener vista previa», con un estado propio («viendo»).
  - «Preparar entrega de esta vista» detiene la vista previa sin reabrir el diálogo y vuelve a la misma parada.
  - La apertura «De los dibujos a la maqueta» se explica con tres fotogramas reales, en ES y EN (`assets/presentation/`, procedencia en `PROCEDENCIA.txt`).
  - En Villa Linde (2 plantas) se explica qué apertura usa el profesional y por qué la maqueta por plantas no aplica al edificio.
- **Prueba:** `tests/presentacion-video-render.browser.test.cjs`.

### MV-3 · Render IA rechaza el código (`da14e2ca`)

- **Causa:** un 401 dejaba el error al pie del diálogo. No decía qué código era ni qué hacer.
- **Corrección:**
  - El campo se llama «Código de Render IA» (RUBIK_RENDER_TOKEN) y explica que no es el código de publicación de enlaces.
  - El error aparece junto al campo, con el código seleccionado y dos salidas: «Probar otro código» y «Conservar la captura sin Render IA».
  - Se conservan la captura, la vista, el estilo y los acabados.
- **Prueba:** `tests/render-ia-codigo.browser.test.cjs`. El proveedor se **simula**, sin gasto.

### MV-4 · Home y catálogo (este commit)

#### Catálogo de Entregar («Ver todos los documentos y entregables»)

- **Causa:** el propietario lo comparó con el índice de la entrega: fichas sin imágenes, con el diseño compacto antiguo («Ver detalles» y botón grande).
- **Corrección:**
  - Ahora usa la **misma ficha PERLA que el índice**:
    - portada real del producto o, si no hay captura fiel, una portada neutra con el formato;
    - título y una línea;
    - estado con color y semáforo en el borde;
    - aviso de código o permiso;
    - una acción con flecha.
  - Dos columnas en el teléfono, igual que el índice.
- **Causa:** al recorrer el catálogo se perdían la búsqueda, los filtros y «Cerrar».
- **Corrección:**
  - Una barra fija contiene la búsqueda, los filtros por tipo, «Cerrar catálogo» y el número de resultados.
  - Al buscar o filtrar desde abajo, el primer resultado queda bajo la barra.
  - La búsqueda sobrevive a los repintados de estado.
  - «Cerrar» devuelve el foco al botón que abrió el catálogo.
- **Causa:** Render IA y el enlace no avisaban del código o del permiso antes de entrar.
- **Corrección:** cada ficha muestra el aviso, y su acción lo lee con `aria-describedby`.

#### Home

- **Causa:** cada fase y cada resultado tenían la acción principal como texto suelto.
- **Corrección:** ahora es un botón con borde y flecha (mismo identificador y destino).
- P7 avisa del permiso y del código del enlace antes de entrar.
- **Fallo encontrado y corregido:** ese aviso ensanchaba la ficha a 390 px. Lo detectó `home-ux312` y ahora lo comprueba también la prueba nueva.
- **Prueba:** `tests/home-catalogo.browser.test.cjs`.
  - Combinaciones: ES y EN; escritorio con teclado y móvil con toque.
  - Comprueba también que el Asistente no tapa ninguna acción, que no hay desbordes ni texto chino, y que las imágenes son reales y se decodifican.

## Pruebas (locales, Chromium headless)

| Prueba | Resultado |
|---|---|
| `home-catalogo` (nueva) | 4/4 |
| `presentacion-video-render` (nueva) | 6/6 |
| `render-ia-codigo` (nueva) | 2/2 |
| `bpdp-estancia` (nueva, MV-1) | verde en su commit |
| `tour-video` | 6/6 |
| `ferrow-apertura` | 3/3 |
| `ai-render` | 1/1 |
| `c2-render-estancia` | 8/8 |
| `home-ux312` | 8/8 (falló 7/8 antes de corregir el desborde de P7) |
| `perla-semaforo` · `perla-done` · `perla-return` | 2/2 · 2/2 · 2/2 |
| `no-chinese-display` | 7/7 |
| `language-home-navigation` | 7/7 |
| Cobertura del manifiesto (`scripts/qa/check-browser-test-coverage.cjs`) | 245 archivos, 0 sin cubrir |

Las cuatro pruebas nuevas van en el shard `movil-revision` de `tests/regression-partitions.json`. El CI del commit de cabeza y la Preview se comunican junto al SHA final.

## Antes / después

- `antes-despues/`: capturas de antes (`75eac612`, idéntico a `8f1571f0` en estas pantallas) frente a después.
  - catálogo en móvil y en escritorio;
  - fases de la Home en escritorio y en móvil;
  - vista previa de la presentación en escritorio y en móvil;
  - Render abierto desde la vista previa.
- `despues/`: capturas del después.
  - búsqueda del catálogo (ES y EN) y filtro «Imágenes»;
  - Villa Linde (ES y EN, escritorio y móvil);
  - código de Render IA rechazado (escritorio y móvil) y éxito simulado;
  - Blueprint y Despiece con la Cocina, y la vuelta a «Proyecto completo».

Ninguna captura muestra texto chino.

## Límites y NOT_RUN

- **NOT_RUN · teléfono físico:** todo el móvil se ha validado con emulación de Playwright (390×844, toque). Hay que repetir el recorrido en un iPhone o Android real.
- **NOT_RUN · proveedor real de Render IA:** generar una imagen real requiere autorización de gasto. Aquí el éxito y el 401 son simulados.
- **Sin H.264:** el MP4 de la apertura queda OMITIDO en navegadores sin H.264. Las pruebas lo anotan.
- **Textos de pie en EN que no son de este relevo:** «Guardado local» sigue en español en la interfaz inglesa. No es texto chino y queda fuera de este corte.

## Siguiente acción (Codex)

1. Repetir el recorrido en la Preview de este SHA:
   1. Home: fases y «Qué recibe tu cliente».
   2. Ejemplo → Entregar → «Ver todos los documentos y entregables»: buscar, filtrar, recorrer y cerrar.
   3. Presentación: vista previa → «Detener vista previa» → «Preparar entrega de esta vista».
   4. Render IA con un código erróneo.
   5. Villa Linde y Blueprint/Despiece por estancia.
2. Auditar la integración y el CI del commit de cabeza.
3. Pedir al propietario la autorización de producción sobre ese SHA exacto.
