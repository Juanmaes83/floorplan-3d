# SCULPT · Material board → Render (laboratorio) · relevo

Corte nocturno del 12/12/2026 sobre el Documento Maestro #339. Rama `claude/sculpt-material-render`, base `master` `b7ed3e429cc3d16551cc87f4674e5359617e260b`.

**Objetivo del corte:** que el acabado elegido en el material board llegue al render con sus UV y su mapa, sin perder la escala; y que, al reabrir el GLB, una variante se distinga de otra. Se prueba en el salón del proyecto de ejemplo, comparando roble y nogal con la misma cámara, la misma luz, la misma escala y la misma revisión. Se reutiliza OP‑10 y no se crea otra captura.

## 1. Punto de partida (verificado en `master`)

El dossier SCULPT ya lo señalaba: `js/scene-capture-core.js` (OP‑10 1.0.0) **no exporta UV (TEXCOORD_0) ni imágenes**. Un suelo con mapa sale solo con el color base del material y `rubik_has_map: true`.

En el visor, los suelos de madera son `CanvasTexture` con el tono pintado en la imagen y el material en blanco. En el salón, el color exportado en 1.0.0 es **el mismo en roble y en nogal**: `#ffffff`, que da 232, 231, 229 en el render reabierto. Por eso, con la versión actual, **dos variantes de acabado son indistinguibles al reabrir el GLB**. La prueba de navegador fija este hecho.

## 2. Qué cambia

| Archivo | Cambio |
|---|---|
| `js/scene-capture-core.js` | Transporte **opcional** `1.1.0-lab`. `capture(root, {textures: true})` añade a cada malla con mapa sus UV, ya con la matriz de la textura (repeat, offset, rotation, center) y la v invertida si `flipY`. Añade también `material.map` = {textura, uv, espacio de color, `tileMetres`} y `texturesTransport.textures` (tamaño, wrap, repeat, espacio de color; la imagen nunca se serializa). `toGLTF/toGLB(doc, {textures: true, images})` escribe TEXCOORD_0, PNG incrustado (bufferView), sampler REPEAT, `baseColorTexture` y los extras `rubik_map`, `rubik_map_tile_m` y `scenes[0].extras.rubik_textures`. Nuevos: `tileMetres` (m por repetición en u y en v; no depende de la forma de la estancia) y `describeTextures(glb)` (lector para 1.0.0 y 1.1.0-lab). |
| `index.html` | `View3D.captureScene({textures: true})` pasa la opción a la captura. **Sin la opción, el comportamiento es exactamente el anterior.** |
| `tests/sculpt-material-render.test.mjs` | 10 pruebas unitarias (§3). |
| `tests/sculpt-material-render.browser.test.cjs` | Banco en la app real (§4). |
| `tests/fixtures/sculpt-material/` | Escena sintética y **GLB de la versión anterior** generado con el núcleo 1.0.0 de `master` sin cambios (7 272 bytes, sha256 `f7b85f6c…6689`). |
| `.github/workflows/sculpt-material-render.yml` | Workflow nuevo y propio (no toca ningún job existente): unitarias y banco, con la evidencia como artefacto. |

**Cuándo se omite el mapa.** Nada se inventa: cuando no se puede transportar, se conserva el color y el GLB declara la razón en `rubik_map_omitted`.

| Razón | Cuándo ocurre |
|---|---|
| `sin-uv` | La malla no tiene UV. |
| `sin-imagen` | Falta el PNG, o no es un PNG. |
| `espacio-color` | El mapa no está en sRGB. `baseColorTexture` es sRGB en glTF, así que no se mezcla un mapa lineal. |

## 3. Pruebas unitarias (`node --test tests/sculpt-material-render.test.mjs`) · 10/10

1. Sin la opción, captura y GLB **byte a byte iguales** a la fijación 1.0.0 (sha256 `f7b85f6ca4773f1e4c010a3fc7dd0fb077801dd2e03a14a534519c775eac6689`).
2. La versión anterior sigue legible: misma geometría que la actual, sin UV ni mapas.
3. UV y mapa llegan al GLB:
   - TEXCOORD_0 con un valor por vértice;
   - PNG incrustado (firma `89504e47`);
   - sRGB;
   - sampler REPEAT;
   - 4 m de suelo equivalen a 6,67 tableros de 0,6 m.
4. Roble frente a nogal: misma geometría, UV, cámara y escala; solo cambia la imagen. Salida determinista.
5. Regresión, el mapa desaparece: queda `sin-imagen`, se conserva el color y las UV viajan igual.
6. Regresión, cambia la escala: `rubik_map_tile_m` pasa de [0,6, 0,6] a [0,9, 0,9].
7. Regresión, mapa lineal: queda `espacio-color` y no se escribe `baseColorTexture`.
8. Malla con mapa pero sin UV: queda `sin-uv` y no se inventan coordenadas.
9. `tileMetres`: el tablón de 1,8 × 0,36 m da lo mismo en un triángulo alargado que en uno girado.
10. **ZIP de la versión anterior.** Se empaqueta con `FloorPlanPackage.zip` y se vuelve a abrir. El GLB sale intacto, con el mismo sha256. `describeTextures` lo describe como `version-anterior`: sin transporte, sin UV, solo color. La variante nueva declara transporte, mapa, imagen y repetición.

Junto con `tests/scene-capture-core.test.mjs` (OP‑10) y `tests/moodboard.test.cjs`: 31/31.

## 4. Banco en la app real (`tests/sculpt-material-render.browser.test.cjs`) · 1/1

Chromium, escritorio 1440 × 900, proyecto de ejemplo, salón `rom_living` (21,5 m², baldosa 800 de partida).

1. Se selecciona el salón y se aplica el acabado con **la acción real del panel de la estancia** (`[data-mat]`), primero roble (`mat_wood`) y después nogal (`mat_walnut`).
2. Para cada variante:
   - se captura con OP‑10: `View3D.captureScene({textures: true})`, que incluye la espera de escena estable y la comprobación de no mutación;
   - se codifica la imagen del visor en PNG y se escribe el GLB;
   - se deshace con Ctrl+Z antes de la siguiente variante.
3. Comprobaciones entre variantes:
   - misma cámara (1e‑6) y misma luz;
   - mismas estadísticas, geometría y UV del salón;
   - tablón de **1,8 × 0,36 m** en las dos (`rubik_map_tile_m`);
   - imagen sRGB de 1024 × 205 con wrap repeat;
   - **mapas distintos**: sha256 `b4c2f642…` (roble) frente a `5f927ef6…` (nogal).
4. Por defecto (sin la opción), la exportación del producto sigue sin UV ni imágenes, y en ella **roble y nogal tienen el mismo color**. Ese es el problema que resuelve este corte.
5. **Reabrir y renderizar.** Cada GLB se vuelve a abrir con `GLTFLoader` (three 0.160.0 incluido en el repo). Se renderiza con la cámara y la luz declaradas en la captura, a 800 × 647 con ACES y la exposición del visor. Se mide el suelo del salón con una máscara de la misma cámara:

| | Píxeles del salón | Luminancia media | RGB medio | Desviación con mapa | Desviación sin mapa |
|---|---|---|---|---|---|
| Roble | 22 567 | **204,3** | 221, 203, 171 | 7,79 | 0,10 |
| Nogal | 22 567 | **148,2** | 189, 141, 97 | 7,79 | 0,11 |

   - Con el mapa, el suelo tiene veta y juntas: la desviación es 75 veces la del mismo suelo sin mapa. Eso prueba que **la imagen y las UV llegan al render**.
   - Mismo encuadre en las dos variantes, y el roble sale 56 niveles más claro que el nogal.
   - La imagen del visor y el render reabierto muestran el mismo tablón escalonado ([comparación](capturas/roble-visor-vs-reabierto.png)).
6. **El proyecto conserva su huella.** Tras las dos variantes:
   - el JSON del proyecto vuelve byte a byte a la revisión de partida (sha256 `89c46e59…ce103f`);
   - la pila de deshacer queda como al empezar;
   - ninguna clave de almacenamiento cambia.

   La primera edición guarda el ejemplo en la biblioteca local; es un comportamiento previo del producto. La copia guardada tiene la misma huella. Además: 0 errores de página y 0 peticiones externas.

### Capturas

| | |
|---|---|
| [Renders reabiertos · roble (izq.) y nogal (dcha.)](capturas/lado-a-lado.png) | [Visor · roble](capturas/visor-roble.png) · [Visor · nogal](capturas/visor-nogal.png) |
| [Render reabierto · roble](capturas/render-reabierto-roble.png) | [Render reabierto · nogal](capturas/render-reabierto-nogal.png) |

[`capturas/informe.json`](capturas/informe.json) contiene la revisión, la cámara, la luz, el sha256 de cada GLB y de cada mapa, y las medidas. Los GLB (13,7 MB cada uno, con el mobiliario del ejemplo) no se versionan: se regeneran con `QA_SHOTS=<carpeta> node --test tests/sculpt-material-render.browser.test.cjs`, y la CI los sube como artefacto junto con las capturas.

## 5. Regresiones

Ejecutadas en local (Chromium 1243, Node 22) sobre el árbol de este commit, una suite cada vez:

| Suite | Resultado | Tiempo |
|---|---|---|
| `node --test tests/sculpt-material-render.test.mjs tests/scene-capture-core.test.mjs tests/moodboard.test.cjs tests/browser-test-coverage.test.cjs` | 32/32 | < 2 s |
| `tests/sculpt-material-render.browser.test.cjs` (nueva) | 1/1 | 26 s |
| `tests/scene-export.browser.test.cjs` (OP-10 de principio a fin, robustez y determinismo) | 8/8 | 194 s |
| `tests/moodboard.browser.test.cjs` (material board) | 2/2 | 10 s |
| `tests/capture-3d.browser.test.cjs` (capturas 3D sin tocar la vista) | 3/3 | 70 s |
| `tests/no-chinese-display.browser.test.cjs` (guarda permanente, ES y EN) | 7/7 | 97 s |
| `scripts/ci/prove-workflows.py` (no cambia ningún job existente; el workflow es nuevo) | 47 contratos sin cambios | |

En la PR también se dispara el workflow existente `op10-blender-scene.yml`, porque cambian `index.html` y el núcleo.

## 6. Probado · publicado · pendiente · bloqueado

| | |
|---|---|
| **Probado** (local) | §3 y §4, más las regresiones de §5. |
| **Publicado** | Esta rama, su SHA y la PR en borrador (ver el relevo en la PR). |
| **Pendiente** | (a) Llevar el transporte al ZIP «Escena para Blender» de Entregar: el kit de Blender (`rubik_blender_rodaje.py`) importa glTF con texturas sin cambios, pero hay que validar el render en Blender con `bpy`, y este contenedor no tiene Blender. (b) Un botón «Comparar acabados» en el material board: este corte deja el motor y la prueba, no la interfaz. (c) Mapas PBR (normal y rugosidad) cuando el visor los tenga: hoy solo hay color. |
| **Bloqueado** | Nada en este corte. El render de Blender con las dos variantes depende de tener Blender (CI bajo demanda de OP‑10 o un equipo con Blender). |

**Primer paso para Codex:** ejecutar `node --test tests/sculpt-material-render.test.mjs tests/scene-capture-core.test.mjs`, y después revisar en la PR los checks «SCULPT material render» y «OP-10 Blender scene». Este último confirma que la exportación por defecto no cambia.
