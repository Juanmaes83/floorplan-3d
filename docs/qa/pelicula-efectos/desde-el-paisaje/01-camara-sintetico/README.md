# Desde el paisaje · C3.3 · trayectoria de cámara sobre el terreno y cruce por el hueco real (evidencia SINTÉTICA)

- **Estado**: candidata, pendiente de validación. **Desde el paisaje sigue en HOLD** hasta la aceptación visual y la verificación independiente.
- **Rama**: `claude/paisaje-camara`. Base: `fa9b212773b5865d96a2616c7dd67582df1cc60e` (`claude/paisaje-prueba`, la versión que reprodujo Codex).
- **Kit**: `6a3f9017…` → `94141bb6e7f47022722da150f925d8ddec3ee32c92d75bc97f01a0ea25c4f4f8`. El cambio queda dentro de `paisaje()` y `rotulos_paisaje()`, que solo se ejecutan con `effect == "desde-el-paisaje"`; Maqueta abierta y Pieza a pieza no pasan por ese código.
- **Datos**: solo sintéticos. La parcela ficticia está en mar abierto; el terreno es analítico y la ortofoto, dibujada. Licencia CC0 y atribución «Terreno y ortofoto sintéticos · RUBIK (QA, sin lugar real)». Ningún dato de emplazamiento real se publica aquí. La parcela no entra en el ZIP (`rubik-entorno.json › parcel.exported = false`).

## Reproducción del fallo (mismo resultado que Codex)
[Reproducción de Codex](https://github.com/Juanmaes83/floorplan-3d/blob/e48c605ad580c14283c8f0c93e63074eb30bcff2/docs/qa/mvp-piloto/paisaje-fa9b2127-sintetico-codex.json): 60 fotogramas bajo el terreno, del 278 al 337, con un mínimo de −1,041 m.
Con el kit de `fa9b2127` sobre el ZIP sintético llano, exportado de nuevo desde la interfaz, el medidor da exactamente lo mismo: **60 fotogramas bajo el terreno, f278–337, mínimo −1,041 m** ([medición](medicion-llano-antes.json)).

**Causas**:
1. **Interpolación**: Catmull-Rom toma en la clave de acceso (`acc`, a 1,7 m sobre el suelo) una tangente que apunta a la clave aérea anterior (`far1`, unos 34 m más alta). La curva se hunde entre `acc` y `near` (1,6 m), ambas a la altura de los ojos. Es la hipótesis 2 de Codex y la causa principal.
2. **Rayo vertical**: se lanzaba contra toda la escena (cubierta, rótulos…), no contra la malla de terreno. Es la hipótesis 1 de Codex. En este emplazamiento no cambia el resultado, pero puede dar cotas falsas.
3. **Comprobación interna**: el kit contaba los fotogramas a menos de 0,4 m con ese mismo rayo y lo declaraba, pero no lo corregía.

## Corrección (kit)
- **Altura sobre el terreno**: el rayo vertical va solo contra la malla de terreno (BVH del objeto `site-terrain`).
- **Interpolación**: cúbica monótona por eje (Fritsch–Carlson), sin rebasar las claves vecinas. La tangente es nula en los extremos, así que el arranque y la llegada son suaves.
- **Garantía de altura**: fuera de la huella del edificio (caja + 0,3 m), cada fotograma queda al menos a **1,5 m** sobre la malla de terreno. La elevación necesaria se suaviza con un máximo móvil y una media móvil de ±12 fotogramas: nunca baja del mínimo y no crea quiebros.
- **Holgura al edificio**: la trayectoria se calcula con el desplazamiento lateral del acceso a un lado, al otro y centrado. Se elige la que más se aleja de muros, huecos, techos y suelos antes del tramo `door`.
  - Sin esta elección, la nueva curva rozaba a 0,13 m la esquina del muro `wal_ref-w27`: la entrada está en un rincón.
  - El kit declara la opción elegida y las alternativas: derecha 0,56 m · izquierda 0,11 m · eje 0,56 m.
- **Fuentes declaradas**: se leen del ZIP, en vez del texto fijo «MDT05 y ortofoto PNOA».
- **Rótulo fijo en pantalla**, con la atribución obligatoria:
  - iba a 1 m delante de la cámara y, junto a la entrada en rincón, el muro lateral (a 0,55 m) tapaba parte del texto y de la atribución; ahora va a 0,1 m, con la misma escala en pantalla;
  - decía «entorno real» también con un entorno sintético; ahora dice «sintético» cuando la fuente del ZIP lo es.
  - Los dos fallos venían de antes.

## Medidor (`scripts/qa/pelicula/medir-paisaje.py`)
Mide sin render y por separado cuatro cosas:
1. **Altura sobre la malla de terreno**.
2. **Distancia al edificio** y elemento más cercano.
3. **Huella**: si la cámara está sobre un suelo de estancia, por debajo de la altura de muro.
4. **Cruce de la puerta**, con dos comprobaciones sobre la serie completa:
   - **Plano del hueco**: distancia con signo al plano medio del hueco real (`entrance`: normal `outward`, `widthMm` × `heightMm`). Cada cruce se compara con el rectángulo del hueco y se dan los márgenes lateral y superior.
   - **Tramos entre fotogramas**: cada tramo se lanza como rayo contra la geometría construida; si la corta, la cámara atraviesa un muro, una hoja u otro elemento.

Antes, el cruce solo se buscaba en el cambio de huella, que llega fotogramas después de cruzar el plano. Es el defecto que señaló Codex: «corta: false, t: −4,4».
El rótulo fijo no cuenta como oclusión.

## Antes / después (600 fotogramas, mismo ZIP, mismo medidor, sin render)
Dos emplazamientos exportados por la interfaz real con este kit (ZIP 14/14):
- **llano**: el de Codex;
- **montículo**: una loma de 2,5 m (σ = 2 m) sobre el camino de acceso, a 8,5 m de la puerta. Sirve para comprobar que la garantía de altura actúa.

| Medida | Llano antes | Llano después | Montículo antes | Montículo después |
|---|---|---|---|---|
| Fotogramas bajo el terreno | **60 (f278–337)** | **0** | **42 (f286–327)** | **0** |
| Altura mínima sobre el terreno fuera de la huella | **−1,041 m** | **1,545 m** | **−0,389 m** | **1,41 m** ¹ |
| Fotogramas a menos de 0,4 m del terreno fuera | 72 | 0 | 61 | 0 |
| Contacto con el edificio (< 0,2 m) | 0 | 0 | 0 | 0 |
| Distancia mínima al edificio antes del cruce | 0,445 m | 0,444 m ² | 0,346 m | 0,444 m ² |
| Dentro de la huella antes de cruzar | 0 | 0 | 0 | 0 |
| Tramos que atraviesan geometría | 0 | 0 | 0 | 0 |
| Cruces del plano del hueco | 1, f487→488, dentro | 1, f474→475, dentro | 1, f487→488, dentro | 1, f474→475, dentro |
| Márgenes del cruce: lateral / superior | 0,445 / 0,554 m | 0,445 / 0,553 m | 0,445 / 0,562 m | 0,445 / 0,555 m |
| **Entra solo por la puerta** | sí | **sí** | sí | **sí** |
| Tapado a menos de 1,5 m, máximo | 1,00 (bajo tierra) | 0,625 (jambas, tramo `door`) | 1,00 | 0,667 |

1. En el montículo, el 1,41 m es el umbral de la puerta (f459–463): la cámara va a 1,55 m sobre el suelo de la vivienda y el terreno queda 0,14 m por encima de ese suelo. La garantía de 1,5 m se aplica fuera de la caja de la huella + 0,3 m; ahí el kit declara un mínimo de 1,50 m, con 80 fotogramas elevados hasta 0,18 m.
2. Es la distancia a las jambas al acercarse al hueco: mitad de la anchura, 0,445 m.

- **Cruce acreditado**: en los cuatro casos, la cámara está fuera hasta cruzar el plano del hueco real `opn_door-5` (890 × 2100 mm).
  - Lo cruza una sola vez, por el centro (desviación lateral de 0,000 m), a 1,55 m sobre el umbral.
  - No entra en la huella antes del cruce y ningún tramo atraviesa muros ni hojas.
  - Con el kit anterior el cruce también era correcto: el fallo estaba en el acceso exterior.
- **Continuidad geométrica** ([resumen](resumen-antes-despues.json), por plano):
  - el cambio máximo de velocidad entre fotogramas baja de 0,36 a 0,036 m en `site` y de 0,072 a 0,0056 m en `approach`; antes había quiebros en las claves;
  - en `access` la velocidad máxima baja de 0,258 a 0,089 m por fotograma (de 6,2 a 2,1 m/s): ahora es un paso de visita.
- **Datos**: [llano antes](medicion-llano-antes.json) · [llano después](medicion-llano-despues.json) · [montículo antes](medicion-monticulo-antes.json) · [montículo después](medicion-monticulo-despues.json).

## Comparación visual (640×360, 8 muestras; arriba antes, abajo después; f272–376)
- [Acceso, emplazamiento llano](comparacion-acceso-llano.jpg):
  - antes, de f288 a f336 la pantalla queda gris oscura porque la cámara está bajo la malla de terreno («oscurece el acceso»);
  - después, la cámara camina por fuera con el cielo a la vista y la puerta al fondo.
- [Acceso, emplazamiento con montículo](comparacion-acceso-monticulo.jpg): el mismo fallo antes (f288–320) y el mismo resultado después.
- La fila «antes» muestra el rótulo antiguo («entorno real») porque es el kit de `fa9b2127`.

## Continuidad del tramo corto (render continuo f372–492: access → door → inside, 121 fotogramas)
- [Hoja continua](hoja-despues-372-492-continua.jpg) · [continuidad](continuidad-despues-372-492.json)
  - diferencia media por fotograma (a 160 px): `access` 1,09, `door` 2,23, `inside` 2,54; el máximo es 4,94 (f491), sin picos aislados;
  - la luminancia baja de forma progresiva de 177–180 (fuera) a 131 (paso por la puerta) y sube a 153 dentro; no hay saltos de luz.
- **Rótulo**: completo y legible en todos los fotogramas. Ningún muro lo tapa.

## Limitaciones observadas (no corregidas en este corte)
- **Borde del terreno en el plano inicial** ([f0–95](despues-site-0-95.jpg)):
  - en los primeros 50 fotogramas la cámara está fuera de la malla de terreno (parcela de 140 m) y en las esquinas superiores se ve su borde contra el fondo;
  - ya ocurría antes: las claves aéreas no cambian;
  - la solución pasa por acotar la vista aérea a la extensión del terreno o ampliar el terreno del ZIP; es una decisión de composición pendiente.
- **Composición del acceso en rincón**: en `access` y el inicio de `door` el muro lateral (a 0,55 m) y la fachada ocupan unos dos tercios del encuadre. Es la geometría del modelo con la cámara en el eje de la puerta. Queda a la aceptación visual.
- **Atribución pequeña**: a 640×360 la línea de atribución apenas se lee. Su tamaño no cambia en este corte.
- **Muestras de vista previa**: 640×360 y 8 muestras; no hay MP4. Los renders de más de 20 s esperan a la aceptación.
- **Sin comprobación en Windows**: ni la medición ni el render se han repetido en Windows.

## ZIP de la interfaz con el kit nuevo
| Emplazamiento | ZIP (SHA-256) | Verificación | Desnivel bajo la huella |
|---|---|---|---|
| Llano | `b0c2f98e86c50160a1bb11bafc181e50126128d996aa56e0016f7d6495651622` | **14/14** ([verificación](verificacion-zip-llano.json), [revisión](app-al-exportar-llano.json), [emplazamiento](emplazamiento-llano.json)) | 0 |
| Montículo (`CAMINO=2.5`) | `5d2ba96b86c2cf894dc3ffcc232788caa8463c9d78dc57f7a6bf6325daed1278` | **14/14** ([verificación](verificacion-zip-monticulo.json), [revisión](app-al-exportar-monticulo.json), [emplazamiento](emplazamiento-monticulo.json)) | 0,5 m |

Las dos exportaciones se hicieron por la interfaz, sin red exterior (0 peticiones externas) y sin errores de página.

## Pruebas
| Prueba | Resultado |
|---|---|
| `node --test` (`pelicula-efectos-core`, `pieza-relevo`, `scene-kit-heads`, `scene-delivery-kit`, `scene-delivery`, `scene-site-core`) | **PASS 32/32** |
| `pelicula-efectos-zip.browser` + `pelicula-efectos.browser` (Chromium) | **PASS 5/5** |
| `verificar-zip.py --efecto desde-el-paisaje --kit-esperado …`, en los dos ZIP | **14/14**, código 0 |
| Medición antes/después, 4 × 600 fotogramas | Código 0; resultados en la tabla |
| Renders (bpy 5.2.1, 640×360, 8 muestras) | P1 f372–492 continuo: código 0, 09:00:11–09:15:58Z ([informe](rodaje-report-despues-372-492.json)) · P2/P3 acceso después/antes cada 8: código 0 · P4 `site` cada 19: código 0 · P5/P6 montículo después/antes: código 0 |

Comando de medición (escena preparada con `rubik_blender_prepare.py -- . escena-preparada`):
`blender --background --factory-startup --python medir-paisaje.py -- escena-preparada . <salida vacía> --profile revision --shot pelicula --light dia --tex rodaje-texturas --con-guion --res 640x360 --samples 1 --medir-kit <kit> --medir-salida <json>`

## Siguiente paso
Verificación independiente del SHA por Codex: medición en Windows y revisión de las comparaciones. Después, aceptación visual del acceso y decisión sobre el borde del terreno en el plano inicial. La composición con master/Entregar y el resto de efectos la coordina Codex.
