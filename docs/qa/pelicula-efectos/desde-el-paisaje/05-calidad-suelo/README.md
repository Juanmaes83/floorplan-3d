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
- **Recursos:** 5 texturas CC0 de Poly Haven añadidas a `scripts/interop/rodaje-recursos.json` con uso `ext-*`, huella SHA-256 y dimensiones del autor. `--fetch` las descarga (52,5 MB) **solo** cuando el rodaje usa el suelo PBR de «Desde el paisaje» (§6b, `704b6822`).
- **Pruebas:** `tests/paisaje-suelo.test.cjs` (8 pruebas, sin Blender).
- **Comparativa:** las láminas sintéticas están en `laminas/`, las medidas en `medidas.json` y el banco reproducible en `banco/`.
- **Material real privado:** entregado por el canal privado el 9/12; ver §6.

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

**Estado (9/12): hecho.** Los seis fotogramas se han renderizado y las láminas se han entregado en privado (adjuntos de sesión, 9/12). Medidas y huellas en [`medidas-reales.json`](medidas-reales.json). Aquí no hay imágenes, nombres de calle ni coordenadas.

**Insumos.** Se trabajó sobre una **copia** de los insumos. Sus huellas coinciden con `04-entorno-urbano/reanudacion/SHA256SUMS` de `5ab375ce`: `urbano.zip` `681e71f2…2823c7` y `camara-B.json` `b804a961…085d20`. Los rodajes A y B en curso siguen con sus ZIP originales y su kit (1e0f03c4).

**Método.**
- Kit de `704b6822`, instalado en la copia del ZIP. La escena se preparó con el `rubik_blender_prepare.py` del propio ZIP: 1508 objetos, PASS.
- Perfil `revision`, luz `dia`, guion del ZIP y la cámara de B por fotograma.
- Solo cambia `--suelo modelo` → `--suelo pbr`.
- Cada fotograma se renderizó suelto (`--frames N-N`). Durante cada medida, el rodaje A/B quedó en pausa (SIGSTOP) para que los tiempos no compitan por la CPU. Se reanudó al terminar, con una salvaguarda que lo reanuda a los 30 min pase lo que pase.

**El «antes» es la película B.** El «antes» con el kit nuevo y el fotograma correspondiente del rodaje B en curso, hecho con el kit anterior, difieren en menos del 0,01 % de los píxeles (umbral de 8 niveles): 0,0041 % en f60, 0,0034 % en f200 y 0,009 % en f263. Es solo ruido de muestreo, así que el par compara exactamente lo que el cliente ve hoy con lo que vería con el suelo PBR.

| Plano | Fotograma | Antes · render / fotograma completo | Después · render / fotograma completo | Sobrecoste de render |
|---|---|---|---|---|
| Aéreo | 60 | 14,2 s / 57,0 s | 21,8 s / 66,7 s | +54 % |
| Descenso a la calle | 200 | 13,5 s / 56,1 s | 17,2 s / 58,8 s | +27 % |
| Llegada al acceso | 263 | 16,3 s / 62,2 s | 20,3 s / 66,5 s | +25 % |

El suelo aplicado es el mismo en los tres pares: 3316 tramos de acera de 1,8 m con bordillo de 14 cm en 24 calzadas con tráfico. Los 63 edificios vecinos y las 34 calles son iguales en los dos lados.

**Revisión de las láminas.**

| Criterio | Resultado | Detalle |
|---|---|---|
| Calzada limpia | **Sí, mejora** | Asfalto con fisuras y desgaste, sin terreno que asome. En la llegada (f263), la calzada de maqueta se veía como una franja azulada a ras de suelo; el asfalto y la acera la sustituyen. |
| Acera y bordillo · tramo recto y descenso | **Sí, mejora clara** | En f200 hay bordillo con su cara vista y acera de adoquín, y siguen la curva de la calle. Es el plano donde más se nota. |
| Acera y bordillo · cruce | **No encaja del todo** | La acera se corta en el cruce como paso, pero las esquinas no cierran: quedan huecos con astillas grises en tres esquinas y un solape en una cuarta. Se ve desde el aire (f60). |
| Acera y bordillo · acceso | **No encaja** | La acera pasa por delante de la parcela sin vado ni camino a la puerta. La llegada cruza la ortofoto, no un acceso pavimentado. |
| La vivienda sigue destacando | **Sí, con un matiz** | Sigue en sus colores y los vecinos en gris. El tono crema de la acera se acerca al de la fachada y, desde el aire, le resta algo de protagonismo. |
| Atribuciones legibles | **Sí** | Iguales y legibles en los seis fotogramas. |
| Terreno lejano | Sin cambio | Más allá de la acera, la ortofoto sigue borrosa a ras de suelo. Este corte no lo resuelve. |

**Lectura para decidir.** El suelo PBR mejora claramente lo que el cliente ve en el descenso y en la llegada. Desde el aire también mejora, pero las esquinas de los cruces y la falta de acceso a la parcela se notan. Antes de un rodaje completo con `--suelo pbr` conviene corregir tres cosas:
1. Cerrar las esquinas de los cruces con un cuarto de círculo de acera.
2. Abrir un vado y un camino de acceso desde la acera hasta la puerta real (`rubik-estancias.json` › `entrance`).
3. Bajar algo el tono de la acera.

Con la máquina de medida, el sobrecoste del rodaje completo en `revision` ronda el +25–55 % en los planos exteriores; en el interior apenas cambia.

Si se aprueba, la decisión entre las dos opciones siguientes es de **Codex y Juanma**:

- un nuevo render completo con `--suelo pbr`;
- terminar el B en curso como referencia, sin el suelo nuevo.

## 6b. Descarga de los recursos del suelo exterior (hallazgo de Codex, `704b6822`)

- **Solo cuando se usan.** Los cinco recursos `ext-*` (52,5 MB) solo se descargan cuando el rodaje usa el suelo PBR de «Desde el paisaje»: guion `desde-el-paisaje` y `--suelo pbr`, el valor por defecto.
  - Se ahorran la descarga Maqueta abierta, Pieza a pieza, Del plano a la vivienda, los planos sueltos y «Desde el paisaje» con `--suelo modelo`.
  - El informe lo declara: «5 de suelo exterior (ext-*) no descargados».
- **Fallo que apareció en el emplazamiento real, corregido.** Con una carpeta `rodaje-texturas` de un kit anterior, el kit leía primero la copia del manifiesto que guarda esa carpeta, que no tiene los `ext-*`. No los descargaba y caía en silencio al suelo de maqueta.
  - Ahora manda el manifiesto del kit (`manifiesto_recursos`). La copia de la carpeta solo se usa si el kit no trae manifiesto.
- **Prueba:** `tests/paisaje-suelo-descarga.test.cjs`, 6 pruebas, sin Blender ni red. Ejecuta las funciones reales del kit con `urlopen` sustituido y cuenta las URL pedidas. Comprueba:
  - que ninguna URL `ext-*` se pide fuera del suelo PBR de paisaje;
  - que con él se piden todas y verifican su huella;
  - que lo ya verificado no se vuelve a pedir;
  - la prioridad del manifiesto.
- **CI:** `paisaje-suelo` y `paisaje-suelo-descarga` entran en el workflow *Point 8C-D terrain context*, tanto en las rutas como en la ejecución.

## 6c. Segundo corte (9/12): esquinas de los cruces, continuidad hasta la puerta y tono de la acera

Responde a las tres correcciones de la revisión real (§6). Solo cambia `scripts/interop/blender-entorno.py` (y sus pruebas); `blender-rodaje.py`, la cámara y el guion no cambian. `--suelo modelo` («antes») queda exactamente igual.

**1. Esquinas de los cruces cerradas.** Causa encontrada en el código del primer corte: cada acera se cortaba punto a punto donde se acercaba a la otra calzada. En la esquina quedaba un cuadrado sin acera (las «astillas» de terreno) y, a la vez, las dos aceras se pisaban en el cuadrado de 2 × 2 m junto al bordillo (el solape).
- `cruces()` localiza los nudos entre calzadas con acera (vértice compartido o cruce de ejes) y sus brazos.
- En cada esquina, `aceras()` pone un **cuarto de círculo de acera** con bordillo de radio 3 m (`ACERA.radio`), tangente a las dos aceras, que se recortan **exactamente** en las tangencias. El asfalto entre el bordillo curvo y la esquina de las calzadas se rellena.
- En la cara exterior de una unión en ángulo (dos calles que terminan en el nudo), la acera gira alrededor del nudo y la calzada se completa en abanico.
- Si la esquina no cabe en el tramo disponible, el radio baja hasta 2,05 m; si aun así no cabe, la esquina se deja como en el primer corte (declarado en el recuento).
- Lámina en planta, misma geometría pura del rodaje, kit `5e3e1f8c` frente al nuevo: [`laminas-corte2/esquinas-en-planta.png`](laminas-corte2/esquinas-en-planta.png). Cruce, calle en T, unión en ángulo, cruce agudo (40°) y oblicuo (70°): los solapes (rojo) y huecos del primer corte desaparecen.

**2. Continuidad hasta la puerta (según el acceso verificable).**
- Datos que sí se pueden verificar: la **puerta** del modelo (`rubik-estancias.json` › `entrance`: centro, normal hacia fuera y ancho) y la **calle de acceso** elegida en RUBIK (`rubik-entorno.json` › `access`: eje y anchura). Es la misma pareja de datos que ya guía la cámara de llegada.
- Dato que **no** existe: el camino real de la parcela. Por eso la senda es **inferida** y se declara así en el rótulo técnico, en el informe y en la propiedad `rubik_inferido` del objeto `RUBIK_senda_acceso`.
- Trazado (`senda_acceso()`): el recorrido más corto en L. Sale de la puerta con un rellano recto y llega a la acera por un tramo perpendicular a la calle, sin pisar el proyecto ni edificios vecinos y con holgura. En una puerta en rincón, el eje se desplaza de lado hasta 0,3 m sin dejar de cubrir la puerta. Si ningún recorrido queda libre, no se inventa senda y se declara.
- En la acera, un **vado**: el bordillo baja a 2 cm a lo ancho de la senda (+0,3 m a cada lado, con 0,9 m de transición) y la pisada sube en rampa hasta la coronación. La cinta de la senda (losetas de la acera, 3 cm sobre el terreno) entra en la acera a su cota, sin escalón.
- Banco sintético: puerta en rincón mirando al oeste, a 0,56 m del ala norte. Senda de **29,1 m × 1,2 m**: 5,7 m de rellano y 23,4 m hasta la acera de la calle de acceso, con el eje desplazado 0,2 m y 0,15 m de holgura al edificio.

**3. Tono de la acera moderado.** Las losetas (`concrete_pavers`) y el bordillo (`concrete_floor_01`) de Poly Haven son crema (color medio lineal 0,138/0,113/0,087). Con el albedo del primer corte quedaban casi como la fachada clara.
- Acera: albedo 0,26 → **0,19** y saturación ×**0,35**.
- Bordillo: albedo 0,36 → **0,27** y saturación ×**0,35**.
- Asfalto y ortofoto sin cambios. El resultado es un gris neutro algo cálido (relación rojo/azul < 1,2) que ya no compite con la fachada.

**Validación con los tres encuadres y la misma cámara (banco sintético).** Las láminas `laminas-corte2/` comparan, con `camara-sintetica.json`, **tres** columnas: maqueta, primer corte y segundo corte.

| Plano | Fotograma | Qué se ve |
|---|---|---|
| Aéreo | 60 | La senda en L sale de la puerta, dobla junto al edificio y llega a la acera de la calle de acceso; acera y bordillo, grises, ya no compiten con la vivienda. Detalle 2×: [`0060-aereo-detalle-tres.png`](laminas-corte2/0060-aereo-detalle-tres.png). |
| Descenso | 200 | Acera y bordillo siguen la curva de la calle con su relieve, ahora en gris en lugar de crema. La geometría de la calle no cambia. |
| Llegada | 263 | Igual que en el primer corte: con esta cámara el suelo cercano queda casi entero bajo los rótulos (§2). Solo asoma el arranque de la senda en el borde inferior. La senda se juzga en f60. |

**Límite del banco sintético.** Sus cuatro calles son paralelas y no se cruzan (la calle de acceso es una vía partida en dos tramos en línea). Por eso **las esquinas no aparecen en sus fotogramas**: se validan con las pruebas de geometría y la lámina en planta.

**Comprobación pendiente en el emplazamiento real.** Esta sesión no tiene `urbano.zip` ni `camara-B.json`. Repetir los tres pares reales (f60, f200, f263, `--camara camara-B.json`) con el kit de este corte corresponde a la cuenta que los tiene, con el mismo procedimiento de §6 y §9. Hay que mirar:
1. que se cierran las tres esquinas con huecos y la del solape de f60;
2. que la senda y el vado llegan a la puerta real, y que el trazado inferido es razonable frente a la ortofoto;
3. el tono de la acera frente a la fachada;
4. el coste de render frente a `medidas-reales.json`.

**Coste de render (banco sintético, perfil `revision`, misma máquina que §4).**

| Plano | Fotograma | Antes (maqueta) | Corte 1 | Corte 2 | Sobrecoste del corte 2 sobre maqueta |
|---|---|---|---|---|---|
| Aéreo | 60 | 20,5 s | 31,7 s | 31,6 s | +54 % |
| Descenso | 200 | 15,6 s | 22,1 s | 21,1 s | +35 % |
| Llegada | 263 | 24,4 s | 29,3 s | 27,1 s | +11 % |

Las esquinas, la senda y el vado añaden geometría mínima (menos de mil caras) y la desaturación es un nodo más: el coste por fotograma no cambia frente al primer corte (las diferencias están dentro del ruido de medida). El «antes» es idéntico al del primer corte: 0 % de píxeles con más de 8 niveles de diferencia. Tiempos y huellas en [`medidas-corte2.json`](medidas-corte2.json).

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
  - ~~CI de `704b6822`~~ → **hecho**: *Point 8C-D terrain context* en verde sobre `21ce6c7b`, que solo añade documentación sobre `704b6822` ([run 48353969410](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48353969410)). Incluye `paisaje-suelo` y `paisaje-suelo-descarga`: 14/14.

**Añadido el 9/12, segundo corte (§6c):**
- `node --test tests/paisaje-esquinas.test.cjs`: 10/10. Cubre:
  - cruce, calle en T, unión en ángulo, cruce agudo y oblicuo: esquinas y giros esperados, ningún punto bajo dos pisadas, cada banda de acera es una sola cadena y el asfalto de la esquina queda a la cota de la calzada;
  - vado: bordillo a 2 cm, transición y coronación detrás;
  - senda en L desde una puerta en rincón, sin pisar el edificio, y sin senda cuando no hay recorrido libre;
  - cinta de la senda sobre el terreno, hacia arriba y entrando a la cota de la acera;
  - tono de acera y bordillo.
- `paisaje-suelo` sigue 8/8 (extrae también `cruces`). Regresión del kit y del entorno con los tres archivos `paisaje-*`: **80/80**.
- Renders reales con bpy 5.2.1 en el banco sintético: 6 fotogramas (f60, f200 y f263, antes y después), todos con `rc=0`.
- El workflow *Point 8C-D terrain context* incluye ya `paisaje-esquinas`.
- **NOT_RUN:** los pares del emplazamiento real con este kit (§6c, comprobación pendiente).

**Añadido el 9/12 (`704b6822`):**
- `node --test tests/paisaje-suelo-descarga.test.cjs`: 6/6.
- Regresión del kit y del entorno, junto con `paisaje-suelo` y `paisaje-suelo-descarga`: **70/70**.
- Pares del emplazamiento real: 6 fotogramas, todos con `rc=0` (§6).

## 8. Límites y puntos de contacto

- Las aceras son **orientativas**: OSM rara vez trae su anchura real. Se ponen 1,8 m en las calzadas con tráfico y nunca dentro de edificios ni del proyecto. Si en el emplazamiento real la ortofoto muestra otra cosa (aparcamiento en batería, calle sin acera), se verá en el par privado. La opción `--suelo modelo` sigue disponible.
- La senda de acceso es **inferida** (no hay dato del camino real): forma de L, losetas de la acera y 1,2 m de ancho. Si la parcela real tiene otro acceso (rampa de garaje, escalera, cancela), la senda no lo sabe. Sin recorrido libre no se pone.
- La grava y el césped se deciden por el color de la ortofoto. Una cubierta verde o una piscina reciben grano de césped u hormigón. Es un efecto leve, porque el cociente de luminancia no cambia el color.
- El reparto `clase_suelo` en Python es la referencia del material de nodos. Si se cambian los umbrales, hay que cambiarlos en los dos sitios (`detalle_terreno`).
- **Contacto con la cuenta A/B y con Codex.** El segundo corte (§6c) solo toca `blender-entorno.py`, sus pruebas y el workflow 8C-D; la cuenta A/B conserva su rodaje y su kit. El primer corte toca `blender-entorno.py`, `blender-rodaje.py` (`suelo_cercano`, `es_sintetico` y la llamada a `EN.importar`) y `rodaje-recursos.json`. La rama `claude/paisaje-entorno-urbano` no ha tocado esos archivos desde la base, así que la integración es directa.

## 9. Publicación y reanudación

- **Repositorio:** `Juanmaes83/floorplan-3d` · **Rama:** `claude/paisaje-calidad`.
- **Código y evidencias:** `3bb7d41ee904da23845b65733289e8bc56bb2069` (árbol `60df09e3763c0943eda1afc082580095373d116f`), sobre la base `e5165cba…`. Este relevo se publica en el commit siguiente, que solo cambia este README.
- **Preview del commit de código:** `https://floorplan-3d-ev7vj3q3p-juanma-espinosas-projects.vercel.app`.
- **Reanudar desde otra sesión:**
  1. Clonar la rama.
  2. Ejecutar `node docs/qa/pelicula-efectos/desde-el-paisaje/05-calidad-suelo/banco/banco-sintetico.cjs /tmp/zip` (Playwright y Chromium). Genera `sintetico-urbano.zip`.
  3. Descomprimirlo y preparar con `blender -b --factory-startup --python rubik_blender_prepare.py -- . escena-preparada`.
  4. Copiar `banco/camara-sintetica.json` y lanzar `banco/comparar.sh`.
- **Ajuste de descarga y pares reales:** `704b6822247b4d7c87fb88c78cf57fa07011d040` (código y pruebas). Las medidas y este relevo van en el commit siguiente, que solo añade documentación (`medidas-reales.json` y este README).
- **Reanudar los pares reales desde otra sesión:**
  1. Recibir del canal privado `urbano.zip` y `camara-B.json` y comprobarlos con `sha256sum -c` contra `04-entorno-urbano/reanudacion/SHA256SUMS`.
  2. Descomprimir una copia del ZIP.
  3. Instalar el kit de la rama: copiar `scripts/interop/blender-rodaje.py`, `blender-entorno.py` y `rodaje-recursos.json` como `rubik_blender_rodaje.py`, `rubik_blender_entorno.py` y `rubik_rodaje_recursos.json`.
  4. Preparar con `rubik_blender_prepare.py -- . escena-preparada`.
  5. Ejecutar `CAMARA=camara-B.json PROF=revision FR="60 200 263" bash comparar.sh`. La primera ejecución lleva `--fetch`.
  6. Las huellas de los seis fotogramas están en `medidas-reales.json`.
- **Segundo corte (§6c):** `be442d9c54daa95f5cb4a75969d688de6f4280cd` (árbol `56f57694e32dac772f1c47123189c5aaed4e35bc`), sobre `5e3e1f8c`. Código, pruebas, láminas del banco sintético y medidas. Este relevo va en el commit siguiente, que solo cambia este README.
  - Preview del commit: `https://floorplan-3d-b5e9z4fym-juanma-espinosas-projects.vercel.app` (Vercel READY, construida desde `be442d9c`).
  - CI: *Point 8C-D terrain context* en verde sobre `be442d9c` ([run 48373497379](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48373497379)), con `paisaje-esquinas`.
- **Reanudar el segundo corte en el emplazamiento real (pendiente):** mismos pasos que los pares reales de arriba, instalando el kit de `be442d9c`. Revisar los cuatro puntos de §6c y añadir las medidas a `medidas-reales.json`. Las láminas siguen siendo privadas.
- **Siguiente acción:**
  1. La cuenta que tiene `urbano.zip` y `camara-B.json` repite f60, f200 y f263 con el kit de `be442d9c` y los entrega en privado.
  2. Codex y Juanma revisan esos pares. La decisión de un rodaje completo con `--suelo pbr` es suya.
  3. La película desde RUBIK sigue en cola hasta que Codex fije el SHA y el árbol de la base integrada.
