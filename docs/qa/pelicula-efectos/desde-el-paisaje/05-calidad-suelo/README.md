# «Desde el paisaje» · corte de calidad del suelo cercano (antes/después)

**Estado:** propuesta para que la validen Codex y Juanma antes de cualquier render completo. No hay PR, fusión, activación ni despliegue.
**Rama:** `claude/paisaje-calidad` · **Base:** `e5165cbaf1edaa01d1f995ae6218699c9d887345` (árbol `8246672729a8aec0f04dd8089db00a1c5d95278c`), la candidata del kit corregido de Paisaje urbano.
**Código y evidencias:** `3bb7d41ee904da23845b65733289e8bc56bb2069` (árbol `60df09e3763c0943eda1afc082580095373d116f`) · Preview `https://floorplan-3d-ev7vj3q3p-juanma-espinosas-projects.vercel.app` (`dpl_H9mtxeWTDaS3S4VaaJDLrAkoiLcA`; el ZIP de «Escena para Blender» que descarga lleva este kit).

## 1. Qué se pidió y qué se entrega

Se pidió que la llegada resulte convincente desde el aire y a la altura de los ojos, con prioridad para el suelo cercano: asfalto, acera, bordillos, césped y grava. También había que ajustar la luz y el contraste para que el proyecto se lea con claridad y los vecinos sigan como contexto de maqueta. Se conservan:

- la calle y el acceso;
- la distinción entre proyecto y contexto;
- las atribuciones.

Primero se entrega una comparativa antes/después de tres fotogramas equivalentes con la misma cámara en cada par.

Se entrega lo siguiente:

- **Kit** (`scripts/interop/blender-entorno.py` y `blender-rodaje.py`):
  - nueva opción `--suelo pbr|modelo`. `pbr` es el valor por defecto; `modelo` es exactamente el suelo de antes y sirve de escena «antes».
  - aceras con bordillo;
  - materiales PBR del suelo;
  - detalle sobre la ortofoto;
  - corrección del rótulo «entorno real» en los emplazamientos de prueba.
- **Recursos:** 5 texturas CC0 de Poly Haven añadidas a `scripts/interop/rodaje-recursos.json` con uso `ext-*`, huella SHA-256 y dimensiones del autor. `--fetch` las descarga con el resto (52,5 MB más).
- **Pruebas:** `tests/paisaje-suelo.test.cjs` (8 pruebas, sin Blender).
- **Comparativa:** las láminas sintéticas están en `laminas/`, las medidas en `medidas.json` y el banco reproducible en `banco/`.
- **Material real privado:** queda pendiente; ver §6.

## 2. Comparativa antes/después (emplazamiento SINTÉTICO, misma cámara)

Las láminas de GitHub se han hecho **solo con el banco sintético** (`banco/banco-sintetico.cjs`):

- el emplazamiento y el `.osm` de las pruebas de Paisaje urbano;
- una ortofoto pintada con semilla fija.

No contienen datos de ningún lugar real. Las imágenes del emplazamiento real van solo por el canal privado (§6).

En cada par, la cámara es la misma, fotograma a fotograma: `banco/camara-sintetica.json`, sha256 `66707c3f…`, que el kit reproduce con `--camara`. Lo demás también es igual:

- guion `pelicula` de 600 fotogramas a 24 fps;
- luz `dia` y cielo HDRI;
- perfil `revision` (1280 × 720, 16 muestras).

Solo cambia `--suelo modelo` → `--suelo pbr`.

| Plano | Fotograma | Lámina | Detalle 2× del suelo |
|---|---|---|---|
| Aéreo | 60 | [`laminas/0060-aereo-antes-despues.png`](laminas/0060-aereo-antes-despues.png) | [`laminas/0060-aereo-detalle-2x.png`](laminas/0060-aereo-detalle-2x.png) |
| Descenso, a la altura de la calle | 200 | [`laminas/0200-descenso-antes-despues.png`](laminas/0200-descenso-antes-despues.png) | [`laminas/0200-descenso-detalle-2x.png`](laminas/0200-descenso-detalle-2x.png) |
| Llegada: fin del acercamiento, ojos a 9 m de la puerta | 263 | [`laminas/0263-llegada-antes-despues.png`](laminas/0263-llegada-antes-despues.png) | — (en el sintético, el suelo de este encuadre queda bajo los rótulos) |

**Cómo leerlas.**

- **Descenso (f200).** Es donde más se nota. Antes había una cinta gris uniforme sobre un césped emborronado. Ahora:
  - asfalto con fisuras y desgaste;
  - bordillo con su cara vista;
  - acera de adoquín;
  - césped con grano a escala real.
- **Aéreo (f60).** Se leen las aceras a los dos lados de la calzada. La repetición del asfalto queda rota por una segunda muestra girada. El césped conserva el color de la ortofoto.
- **Llegada (f263).** El suelo del sintético es césped: gana grano, sin cambiar de tono. En el emplazamiento real, aquí entran la calle y el acceso.

## 3. Qué aportan los materiales y la luz

- **Asfalto** (`asphalt_02`, Rob Tuytel, 3 m):
  - albedo medio fijado en 0,085 (asfalto gastado);
  - manchas de desgaste de unos 7 m;
  - dos muestras (sin giro y con giro de 52°) fundidas por ruido, para que la repetición no se lea desde el aire.
- **Aceras con bordillo**, a los dos lados de las calzadas con tráfico (`primary`, `secondary`, `tertiary`, `unclassified` y `residential`). Se excluyen autovías, servicio y sendas.
  - Medidas: pisada de 1,8 m, bordillo de 15 cm y coronación 14 cm sobre la calzada, siempre al menos 3 cm sobre el terreno.
  - Se interrumpen en los cruces (funcionan como paso), dentro de los edificios vecinos y en la huella del proyecto.
  - Siguen continuas donde OSM parte una calle en dos vías.
  - Materiales: pisada de adoquín (`concrete_pavers`, Amal Kumar, 1,92 m, albedo 0,26) y bordillo de hormigón (`concrete_floor_01`, Rob Tuytel, 2 m, albedo 0,36, proyección en caja).
- **Sendas** (`footway`, `path`, etc.): el mismo adoquín.
- **Terreno**: la ortofoto sigue mandando en el color.
  - Recibe grano y relieve a escala real como **cociente de luminancia**, así que no cambia ni el tono ni el color medio.
  - Césped (`leafy_grass`, Charlotte Baglioni) donde la ortofoto es verde.
  - Grava (`gravel_floor_02`, Jenelle van Heerden y Dimitrios Savva) donde es cálida.
  - Hormigón donde es gris.
  - El reparto es el de `clase_suelo` y está probado.
- **Relieve sin UV**: la normal de cada textura se suma a la normal sombreada solo en las caras que miran hacia arriba. Así se conserva el sombreado de las laderas y no actúa en las caras verticales.
- **Luz y contraste**:
  - la ortofoto se modera (saturación 0,88 y valor 0,93) para que la vivienda, clara, destaque sobre el suelo;
  - los vecinos siguen en gris de maqueta y el proyecto en sus colores, así que la distinción entre proyecto y contexto se mantiene;
  - no se toca el sol capturado, el HDRI ni la exposición. Esos tres cambiarían también el interior y la puerta, que ya están validados.
- **Sin cambios**:
  - calle, acceso, trayectoria de la cámara y puerta;
  - atribuciones: ortofoto, terreno y «© colaboradores de OpenStreetMap (ODbL)»;
  - rótulos.
- **Corrección de rótulo** (`es_sintetico`): un emplazamiento de banco de pruebas («Synthetic …», `fixture-*`) se rotulaba «entorno real». Ahora se rotula «entorno sintético». Las fuentes reales (PNOA, MDT05, IGN o CNIG) siguen como «real».

## 4. Coste de render por perfil

Máquina de medida: 4 vCPU Intel Xeon a 2,1 GHz, sin GPU, bpy 5.2.1 con Cycles CPU y OIDN.

- **Render:** segundos de Cycles por fotograma, con la escena ya cargada. Es lo que cuesta cada fotograma de una película.
- **Pared:** un fotograma suelto completo, con carga, materiales y entorno.

| Perfil | Fotograma | Antes (render / pared) | Después (render / pared) | Sobrecoste de render |
|---|---|---|---|---|
| `revision` 1280×720 · 16 muestras | 60 aéreo | 20,5 s / 72 s | 31,7 s / 89 s | +55 % |
| `revision` | 200 descenso | 16,4 s / 69 s | 22,1 s / 73 s | +35 % |
| `revision` | 263 llegada | 26,9 s / 83 s | 29,3 s / 85 s | +9 % |
| `entrega1440` 2560×1440 · 32 muestras | 200 descenso | 106,0 s / 165 s | 147,1 s / 198 s | +39 % |
| `entrega4k` 3840×2160 · 24 muestras | 200 descenso | 192,2 s / 246 s | 231,9 s / 286 s | +21 % |

**Película completa de 600 fotogramas** en esta máquina. Es una estimación lineal sobre la media medida; en el emplazamiento real cambia con la densidad del entorno:

| Perfil | Antes | Después |
|---|---|---|
| `revision` | ≈ 3,5 h | ≈ 4,6 h |
| `entrega1440` | ≈ 18 h | ≈ 25 h |
| `entrega4k` | ≈ 32 h | ≈ 39 h |

El sobrecoste se concentra en los planos con mucho suelo a la vista (aéreo y descenso). En la llegada y en el interior es pequeño. En una GPU o en una máquina de 16 o más núcleos, los tiempos se dividen en proporción.

## 5. Uso

```bash
# en la carpeta del ZIP ya preparada; la primera vez, con --fetch (descarga y verifica los recursos)
blender -b --factory-startup --python rubik_blender_rodaje.py -- escena-preparada . salida --profile revision --shot pelicula \
  --light dia --tex rodaje-texturas --fetch --con-guion [--suelo pbr|modelo] [--camara camara.json] [--frames a-b]
```

Comportamiento:

- Si falta alguno de los cinco recursos `ext-*` o su huella no coincide, el kit **no se para**: usa el suelo de maqueta y lo declara en `rodaje-report.json`.
- El informe declara el suelo aplicado: número de tramos de acera, calzadas y tono.

Comparativa con la misma cámara (`banco/comparar.sh`) y láminas (`banco/componer.py`):

```bash
CAMARA=camara.json PROF=revision FR="60 200 263" bash comparar.sh
python componer.py . laminas revision
```

## 6. Emplazamiento real: canal privado

Los tres pares del emplazamiento real se hacen con los mismos fotogramas (60, 200 y 263) y con la cámara del rodaje B (`--camara camara-B.json`). Se entregan **solo** a Juanma y a Codex por el canal privado (adjuntos de sesión) y **nunca** se publican en GitHub.

Hace falta lo siguiente. Lo tiene la cuenta del relevo A/B; ver `04-entorno-urbano/reanudacion/README.md`.

| Archivo | Huella |
|---|---|
| `urbano.zip` | sha256 `681e71f2…` |
| `camara-B.json` | `b804a961…` |
| `actual.zip` | opcional, `93822c35…` |

**Estado (9/12):** pendiente de recibir esos archivos. La otra cuenta sigue con el rodaje B (tramo 137–326; siguiente fotograma 327 según `f7df29db`) y no ha tocado el kit desde la base. Ese rodaje usa el suelo de maqueta.

Si se aprueba este corte, la decisión entre las dos opciones siguientes es de **Codex y Juanma**:

- un nuevo render completo con `--suelo pbr`;
- terminar el B en curso como referencia, sin el suelo nuevo.

## 7. Pruebas

Todas se ejecutaron en local sobre el árbol del commit de código:

- `node --test tests/paisaje-suelo.test.cjs`: 8/8. Cubre:
  - acera a los dos lados, con alturas y orientación de las caras;
  - corte en los cruces;
  - continuidad en una calle partida en dos vías;
  - exclusión de edificios vecinos y de la huella del proyecto;
  - ladera y borde de la malla;
  - reparto césped, grava y hormigón;
  - detección sintético/real;
  - manifiesto CC0 con huellas.
- Regresión del kit y del entorno, 64/64:
  - `pelicula-efectos-core`, `pieza-relevo`, `scene-delivery-kit` y `scene-delivery`;
  - `scene-kit-heads`, `blender-review-core` y `scene-site-core`;
  - `urban-context-core`, `osm-urban-provider` y `territory-runtime-urban`.
- Renders reales con bpy 5.2.1: 13 fotogramas (§4), todos con `rc=0`. La integridad del proyecto es la misma antes y después, según `rodaje-report.json`:
  - 1508 objetos comprobados;
  - solo cambian las 29 separaciones de contacto declaradas (+0,5 mm);
  - en el fotograma final (599), las posiciones y dimensiones coinciden con la escena de entrada.
- **NOT_RUN:**
  - CI de GitHub Actions de esta rama;
  - pruebas de navegador (`paisaje-urbano.browser`, `pelicula-efectos-zip.browser`): no cambia código de la aplicación, solo el kit que viaja en el ZIP;
  - render en Windows;
  - pares del emplazamiento real (pendiente de archivos).

## 8. Límites y puntos de contacto

- Las aceras son **orientativas**: OSM rara vez trae su anchura real. Se ponen 1,8 m en las calzadas con tráfico y nunca dentro de edificios ni del proyecto. Si en el emplazamiento real la ortofoto muestra otra cosa (aparcamiento en batería, calle sin acera), se verá en el par privado. La opción `--suelo modelo` sigue disponible.
- La grava y el césped se deciden por el color de la ortofoto. Una cubierta verde o una piscina reciben grano de césped u hormigón. Es un efecto leve, porque el cociente de luminancia no cambia el color.
- El reparto `clase_suelo` en Python es la referencia del material de nodos. Si se cambian los umbrales, hay que cambiarlos en los dos sitios (`detalle_terreno`).
- **Contacto con la cuenta A/B y con Codex.** Este corte toca `blender-entorno.py`, `blender-rodaje.py` (`suelo_cercano`, `es_sintetico` y la llamada a `EN.importar`) y `rodaje-recursos.json`. La rama `claude/paisaje-entorno-urbano` no ha tocado esos archivos desde la base, así que la integración es directa.

## 9. Publicación y reanudación

- **Repositorio:** `Juanmaes83/floorplan-3d` · **Rama:** `claude/paisaje-calidad`.
- **Código y evidencias:** `3bb7d41ee904da23845b65733289e8bc56bb2069` (árbol `60df09e3763c0943eda1afc082580095373d116f`), sobre la base `e5165cba…`. Este relevo se publica en el commit siguiente, que solo cambia este README.
- **Preview del commit de código:** `https://floorplan-3d-ev7vj3q3p-juanma-espinosas-projects.vercel.app`.
- **Reanudar desde otra sesión:**
  1. Clonar la rama.
  2. Ejecutar `node docs/qa/pelicula-efectos/desde-el-paisaje/05-calidad-suelo/banco/banco-sintetico.cjs /tmp/zip` (Playwright y Chromium). Genera `sintetico-urbano.zip`.
  3. Descomprimirlo y preparar con `blender -b --factory-startup --python rubik_blender_prepare.py -- . escena-preparada`.
  4. Copiar `banco/camara-sintetica.json` y lanzar `banco/comparar.sh`.
- **Siguiente acción:**
  1. Codex y Juanma validan las láminas.
  2. Con los archivos privados (§6), se renderizan y se entregan en privado los tres pares reales.
  3. Después, Codex y Juanma deciden el render completo.
