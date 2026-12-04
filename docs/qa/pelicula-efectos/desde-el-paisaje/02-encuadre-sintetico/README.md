# Desde el paisaje · C3.3b · encuadre aéreo sin borde de malla y atribución legible a 720p (sintético)

- **Estado**: candidata, en espera de aceptación visual. Desde el paisaje sigue en HOLD. El render largo se hará después de esa aceptación.
- **Rama**: `claude/paisaje-encuadre`. Base: `875d568306ac00d3272da72b5ea9152579bf9a73` (C3.3, verificada en Windows según el relevo `39f489f5`, apartado «Cámaras publicadas y verificadas en Windows»).
- **Alcance**: `paisaje()` y `rotulos_paisaje()` en `scripts/interop/blender-rodaje.py`, más el medidor `scripts/qa/pelicula/medir-paisaje.py` (añade el borde de malla y el giro de la mirada). Pieza a pieza y Maqueta abierta no cambian; el SHA de Pieza a pieza (`0604df91`) no se mueve.
- **Kit**: `94141bb6…` (875d5683) → `KIT_FINAL`.
- **Datos**: todo es sintético, generado con `emplazamiento-sintetico.cjs`:
  - parcela ficticia en mar abierto;
  - terreno analítico y ortofoto dibujada, con licencia CC0;
  - atribución «Terreno y ortofoto sintéticos · RUBIK (QA, sin lugar real)».

  La parcela no entra en el ZIP. Aquí no se publica ningún dato de emplazamiento real.

## Qué pedía el relevo y qué se ha hecho
| Pedido | Causa medida | Corrección |
|---|---|---|
| Reencuadrar el plano aéreo inicial para que no se vea el borde de la malla | Las dos claves aéreas estaban a 106 m y 55 m del centro, con la cámara a 85 m de altura, fuera de la malla de terreno (parcela de 140 m). En los fotogramas 0–49 la cámara no tenía terreno debajo, y hasta el 28,7 % del encuadre miraba hacia abajo sin tocar la malla. El borde se veía durante 231 fotogramas en el llano y 237 en el montículo. | (1) Cada clave aérea conserva su acimut. Se elige el cabeceo (30–46°) y la mayor distancia con la que **todo** el encuadre cae sobre la malla, con un 3 % de margen y rayos rasantes 0,25° más tendidos. (2) Durante el vuelo, si algún rayo del encuadre mira hacia abajo sin tocar la malla, la mirada se inclina hacia abajo lo justo. Esa inclinación se suaviza con un máximo y una media móviles de ±12 fotogramas. |
| Hacer legible la atribución a 720p | Cuerpo de 0,0135 del ancho (unos 17 px a 1280). El fondo se calculaba por número de caracteres y el texto repetía «Terreno y ortofoto: Terreno y ortofoto…». | Cuerpo de 0,019 (**24 px a 1280**), lema de 0,024 (31 px). Las líneas se ajustan al 92 % del ancho con la caja de texto de Blender y el fondo se mide sobre el texto ya compuesto (opacidad 0,88). Las líneas se apilan desde el borde inferior y no se repite «Terreno y ortofoto» si la fuente ya lo dice. Con cuatro atribuciones reales largas (prueba en bpy) el texto ocupa dos líneas y 0,87 del ancho. |
| Conservar el recorrido de acceso y el cruce por la puerta | — | Las claves de acceso, puerta e interior no cambian. En la clave de acceso, la pendiente de la interpolación (PCHIP) se fija a la original, así que las **posiciones** de f264–599 son idénticas (diferencia máxima de 0,0000 m). El cruce sigue en 474→475 dentro del hueco real. |

## Antes / después (mismo ZIP de cada emplazamiento, mismo medidor, 600 fotogramas, sin render)
Kit antes: `94141bb6` (875d5683). Kit después: el de esta rama. Medidor: `scripts/qa/pelicula/medir-paisaje.py` de esta rama, el mismo para las dos columnas.

| Medida | Llano antes → después | Montículo antes → después |
|---|---|---|
| **Fotogramas con borde de malla** (rayo del encuadre hacia abajo sin terreno; rejilla 65 × 37, ≈1°) | **231 → 0** (f0–233) | **237 → 0** (f0–239) |
| Fracción máxima del encuadre fuera de la malla | 28,7 % → 0 % | 28,7 % → 0 % |
| Fotogramas sin terreno bajo la cámara | 50 → 0 | 50 → 0 |
| Fotograma 0: distancia al centro, cabeceo y altura sobre el terreno | 106,2 m, 38,3°, sin terreno debajo → 40,1 m, 43,0°, 35,7 m | igual que el llano |
| **Giro máximo de la mirada** (°/fotograma; guía 1,5) | 0,38 → **1,18** (f244) | 0,47 → **1,10** (f245) |
| Fotogramas por encima de 1,5°/fotograma | 0 → 0 | 0 → 0 |
| Bajo el terreno | 0 → 0 | 0 → 0 |
| Altura mínima sobre la malla fuera de la huella | 1,545 → 1,545 m | 1,41 → 1,41 m |
| Distancia mínima al edificio antes del cruce | 0,444 → 0,444 m | 0,444 → 0,444 m |
| Contactos con el edificio, tramos que atraviesan geometría | 0, 0 → 0, 0 | 0, 0 → 0, 0 |
| **Cruce del plano de la puerta** | 474→475 dentro del hueco (margen lateral 0,445 m, superior 0,553 m), sin cambios | 474→475 dentro del hueco (0,445 m, 0,555 m), sin cambios |
| Entra solo por la puerta | sí → sí | sí → sí |
| **Posición de la cámara en f264–599** (acceso, puerta, interior) | **idéntica** (0,0000 m) | **idéntica** (0,0000 m) |
| Cabeceo en f264–599 | igual desde f271; en f264–270 la mirada va hasta 1,9° más baja | igual desde f275; en f264–274 hasta 3,4° más baja |

### Por tramo (después)
| Tramo | Borde de malla | Giro máx. (°/fot.) llano / montículo | Altura mín. sobre la malla |
|---|---|---|---|
| `site` (0–95) | 0 / 0 | 0,22 / 0,22 | 35,7 m |
| `approach` (96–263) | 0 / 0 | 1,18 / 1,11 | 1,70 m |
| `access` (264–383) | 0 / 0 | 0,57 / 0,55 | 1,60 / 1,50 m |
| `door` (384–467) | 0 / 0 | 0,34 / 0,51 | 1,55 / 1,41 m |
| `inside` (468–599) | 0 / 0 | 0,34 / 0,35 | 1,50 / 1,415 m |

Datos: [resumen](resumen-antes-despues.json) · mediciones por fotograma: [llano antes](medicion-llano-antes.json), [llano después](medicion-llano-despues.json), [montículo antes](medicion-monticulo-antes.json), [montículo después](medicion-monticulo-despues.json).

### Decisión declarada: la inclinación acaba en los primeros fotogramas de `access`
- La inclinación de la mirada es necesaria hasta f246 en el llano y hasta f250 en el montículo. Al aterrizar a la altura de los ojos (f263), el cabeceo natural también cambia deprisa.
- En la primera versión la inclinación se recogía antes de f263 y los dos giros se sumaban: 1,62°/fotograma en el llano y 1,69 en el montículo, por encima de la guía de 1,5.
- Ahora la inclinación termina con su propio suavizado, unos 24 fotogramas después del último que la necesita. El giro máximo baja a 1,18 y 1,10.
- **Coste**: en los primeros 7 fotogramas de `access` en el llano (f264–270) y en los primeros 11 en el montículo (f264–274), la mirada va hasta 1,9° y 3,4° más baja. Las posiciones no cambian.
- El kit lo declara en su informe («la inclinación termina en «access»…»).

### Autocontrol del kit
El kit declara en `declared` las dos claves nuevas, los fotogramas inclinados y una comprobación conservadora sobre las poses finales que añade rayos rasantes 0,25° más tendidos:

> encuadre aéreo sobre la malla de terreno: clave inicial a 40.1 m del centro con cabeceo 43.0° (antes 106.2 m y 38.3°), clave de fin de «site» a 44.7 m con 45.0° (antes 55.4 m y 33.7°); mirada inclinada hacia abajo en 192 fotogramas (hasta 13.5°; necesaria en [59, 250]); fotogramas del vuelo que aún ven fuera de la malla: 4 (246–249, prueba conservadora con rayos rasantes); la inclinación termina en «access» (f264–274, hasta 3.4°), sin cambiar su recorrido

Los 4 fotogramas «conservadores» (243–246 en el llano y 246–249 en el montículo) solo aparecen con esos rayos rasantes, que miran a la cresta del terreno en el horizonte. El medidor externo, que usa los rayos reales del encuadre, da 0. [Informe del llano](rodaje-report-medicion-llano-despues.json) · [informe del montículo](rodaje-report-medicion-monticulo-despues.json).

MUESTRAS

## ZIP de la interfaz con el kit nuevo
Los dos emplazamientos se han exportado por la interfaz real con `emplazamiento-sintetico.cjs` (ejemplo → proyecto propio → contexto → Entregar › Vídeo › Desde el paisaje › Revisión › Escena para Blender), desde esta rama.

| Emplazamiento | ZIP (SHA-256) | `verificar-zip.py --efecto desde-el-paisaje --kit-esperado scripts/interop/blender-rodaje.py` | Desnivel en la huella |
|---|---|---|---|
| Llano (`CAMINO=0`) | `ZIP_LLANO` | **14/14** ([verificación](verificacion-zip-llano.json), [revisión](app-al-exportar-llano.json), [emplazamiento](emplazamiento-llano.json)) | 0 |
| Montículo (`CAMINO=2.5`) | `ZIP_MONTI` | **14/14** ([verificación](verificacion-zip-monticulo.json), [revisión](app-al-exportar-monticulo.json), [emplazamiento](emplazamiento-monticulo.json)) | 0,5 m |

PRUEBAS

## Límites
- Solo hay emplazamientos sintéticos. Con un emplazamiento real el algoritmo se adapta a la malla que traiga el ZIP: si la malla es más amplia, las claves se acercan menos. Esto no se ha medido aquí porque los datos reales no se publican. La verificación en Windows con el ZIP de Codex sigue pendiente.
- El plano inicial está ahora a 40 m del centro, y no a 106 m: la parcela de 140 m no da para un plano más abierto sin ver su borde. Para un plano más amplio haría falta un terreno exportado mayor que la parcela, una decisión de producto y de datos que no se toma aquí.
- La entrada en rincón (el encuadre estrecho de la puerta) no se ha tocado: el relevo lo deja para la aceptación visual.
- No hay render largo. Las muestras son cortas, a 1280 × 720 y 16 muestras (perfil `revision`).

## Siguiente paso
1. Aceptación visual del inicio, del acceso y del rótulo.
2. Verificación independiente del SHA por Codex en Windows: medición con `medir-paisaje.py` y ZIP 14/14.
3. Después de la aceptación, render largo. La composición con master/Entregar la coordina Codex.
