# Desde el paisaje · C3.3b · encuadre aéreo sin borde de malla y atribución legible a 720p (sintético)

- **Estado**: candidata única para la verificación de Codex y la aceptación visual de Juanma (plano inicial, acceso y atribución). Desde el paisaje, el render largo y la integración siguen en HOLD.
- **Rama**: `claude/paisaje-encuadre`. Base: `875d568306ac00d3272da72b5ea9152579bf9a73` (C3.3, verificada en Windows; relevo `39f489f5`, «Cámaras publicadas y verificadas en Windows»). Sustituye a la candidata intermedia `d000b7e0` (relevo `a0885ec1`, «C3.3b · Encuadre de Paisaje en verificación»).
- **Alcance**: en `scripts/interop/blender-rodaje.py`, solo `paisaje()` y `rotulos_paisaje()`. Además, el medidor `scripts/qa/pelicula/medir-paisaje.py`, que mide ahora el borde de malla, el giro de la mirada y la silueta exacta del terreno. Pieza a pieza y Maqueta abierta no cambian, y el SHA de Pieza a pieza (`0604df91`) no se mueve.
- **Kit**: `94141bb6…` (875d5683) → **`d486b0565e85533658c54a4dab9f587d99f73969e6973ad3c10c04f824c7d647`**.
- **Medidor**: `c53bbe8de6d87ffa243b5bab956195aeca6ceaca602a2e2dacfb3b738b3da119`.
- **Datos**: todo es sintético, generado con `emplazamiento-sintetico.cjs`:
  - parcela ficticia en mar abierto;
  - terreno analítico y ortofoto dibujada, con licencia CC0;
  - atribución «Terreno y ortofoto sintéticos · RUBIK (QA, sin lugar real)».

  La parcela no entra en el ZIP. Aquí no se publica ningún dato de emplazamiento real.

## Qué se pedía y qué se ha hecho
| Pedido | Causa medida | Corrección |
|---|---|---|
| Reencuadrar el plano aéreo inicial para que no se vea el borde de la malla | Las claves aéreas estaban a 106 m y 55 m del centro, con la cámara a 85 m de altura, fuera de la malla de terreno (parcela de 140 m). En f0–49 no había terreno bajo la cámara, y hasta el 28,7 % del encuadre miraba hacia abajo sin tocar la malla. | (1) Cada clave aérea conserva su acimut. Se elige el cabeceo (30–46°) y la mayor distancia con la que todo el encuadre, con un 3 % de margen, cae sobre la malla. (2) Durante el vuelo, la mirada se inclina hacia abajo lo justo cuando se vería fuera de la malla, con máximo y media móviles de ±12 fotogramas. |
| Revisar f243–246 del llano y f246–249 del montículo, donde la prueba conservadora señalaba un posible borde | La rejilla de rayos de ≈1° (la del kit y la del medidor) pasaba entre filas. Con la **silueta exacta** (bisección por acimut, 0,0005°), en la candidata intermedia la cresta lejana quedaba hasta 0,32° bajo la horizontal en f244–246 del llano y en f247–250 del montículo. Era una franja de vacío de 2–5 px en lo alto del encuadre: la «franja gris» que vio Codex en f248. | El kit y el medidor comprueban la silueta exacta además de la rejilla. Este criterio es monótono con la inclinación y no depende de dónde caigan las filas. **Resultado: 0 fotogramas con vacío visible**, también en el autocontrol del kit. |
| Hacer legible la atribución a 720p | Cuerpo de 0,0135 del ancho (unos 17 px a 1280). El fondo se estimaba por número de caracteres y el texto repetía «Terreno y ortofoto: Terreno y ortofoto…». | Cuerpo de 0,019 (**24 px a 1280**) y lema de 0,024 (31 px). Las líneas se ajustan al 92 % del ancho con la caja de texto de Blender y el fondo se mide sobre el texto compuesto (opacidad 0,88). Las líneas se apilan desde el borde inferior. Con cuatro atribuciones reales largas (prueba en bpy) salen dos líneas que ocupan 0,87 del ancho. |
| Conservar el recorrido de acceso y el cruce por la puerta | — | Las claves de acceso, puerta e interior no cambian. La pendiente de la interpolación se fija en la clave de acceso, así que las **posiciones de f264–599 son idénticas** (0,0000 m). El cruce sigue en **474→475, dentro del hueco real**. |

## Antes / después
Condiciones: los ZIP definitivos de abajo, 600 fotogramas, sin render, y el mismo medidor para las dos columnas.

| Medida | Llano antes → después | Montículo antes → después |
|---|---|---|
| **Fotogramas con rayos del encuadre hacia abajo sin malla** (rejilla 65 × 37) | **231 → 0** | **237 → 0** |
| **Fotogramas con vacío bajo el horizonte visible** (silueta exacta) | **239 → 0** | **245 → 0** |
| Fracción máxima del encuadre fuera de la malla | 28,7 % → 0 % | 28,7 % → 0 % |
| Fotogramas sin terreno bajo la cámara | 50 → 0 | 50 → 0 |
| Fotograma 0: distancia al centro, cabeceo y altura sobre el terreno | 106,2 m, 38,3° y sin terreno debajo → **40,1 m, 44,0° y 37,0 m** | igual que el llano |
| **Giro máximo de la mirada** (°/fotograma; guía 1,5) | 0,38 → **1,19** (f245) | 0,47 → **1,09** (f249) |
| Fotogramas por encima de 1,5°/fotograma | 0 → 0 | 0 → 0 |
| Fotogramas bajo el terreno, contactos con el edificio, tramos que atraviesan geometría | 0, 0, 0 → 0, 0, 0 | 0, 0, 0 → 0, 0, 0 |
| Altura mínima sobre la malla fuera de la huella | 1,545 → 1,545 m | 1,41 → 1,41 m |
| Distancia mínima al edificio antes del cruce | 0,444 → 0,444 m | 0,444 → 0,444 m |
| **Cruce del plano de la puerta** | 474→475 dentro del hueco (margen lateral 0,445 m, superior 0,553 m), sin cambios | 474→475 dentro del hueco (0,445 m y 0,555 m), sin cambios |
| Entra solo por la puerta | sí → sí | sí → sí |
| **Posición de la cámara en f264–599** (acceso, puerta, interior) | **idéntica** (0,0000 m) | **idéntica** (0,0000 m) |
| Cabeceo en f264–599 | igual desde f270; en f264–269, hasta 3,7° más bajo | igual desde f274; en f264–273, hasta 6,2° más bajo |

### Por tramo (después)
| Tramo | Borde / vacío visible | Giro máx. (°/fot.), llano / montículo | Altura mín. sobre la malla, llano / montículo |
|---|---|---|---|
| `site` (0–95) | 0 / 0 | 0,27 / 0,27 | 36,6 m / 36,6 m |
| `approach` (96–263) | 0 / 0 | 1,19 / 1,10 | 1,70 m / 1,70 m |
| `access` (264–383) | 0 / 0 | 0,66 / 0,64 | 1,60 m / 1,50 m |
| `door` (384–467) | 0 / 0 | 0,34 / 0,51 | 1,55 m / 1,41 m |
| `inside` (468–599) | 0 / 0 | 0,34 / 0,35 | 1,50 m / 1,415 m |

**Datos**
- [Resumen](resumen-antes-despues.json).
- Mediciones por fotograma: [llano antes](medicion-llano-antes.json), [llano después](medicion-llano-despues.json), [montículo antes](medicion-monticulo-antes.json), [montículo después](medicion-monticulo-despues.json).
- Campos por fotograma: `fueraDeTerreno`, `crestaMinDeg`, `encuadreArribaDeg`, `vacioBajoHorizonteVisible` y `sinMallaMinElevDeg`.
- En los fotogramas marcados por Codex, la cresta queda ahora, como mínimo, a +0,017° sobre la horizontal (f246 del llano) y a +0,026° (f250 del montículo). Por encima de la silueta del terreno solo hay cielo.

### Decisiones declaradas
- **La inclinación de la mirada termina en los primeros fotogramas de `access`.**
  - Es necesaria hasta f245 en el llano y hasta f249 en el montículo.
  - Si se recoge antes de f263, su giro se suma al del aterrizaje y supera 1,5°/fotograma (se midió 1,62–1,69). Por eso termina con su propio suavizado.
  - En f264–269 del llano la mirada va hasta 3,7° más baja, y en f264–273 del montículo hasta 6,2°.
  - Las posiciones del acceso no cambian. El kit lo declara («la inclinación termina en «access»…»).
- **El plano inicial es más cerrado: 40 m del centro en lugar de 106 m.** Con una parcela de 140 m no cabe un plano más abierto sin ver el borde. Uno más amplio pediría exportar un terreno mayor que la parcela, y esa decisión de producto y de datos corresponde a Juanma.
- **El vuelo de `site` es lento.** En f0–95 las dos claves aéreas están a 40 m y 43 m, así que la cámara gira y se acerca poco ([comparación del vuelo](comparacion-vuelo-llano.jpg)). Es un punto de la aceptación visual.

### Autocontrol del kit (`declared` del informe, montículo)
> encuadre aéreo sobre la malla de terreno: clave inicial a 40.1 m del centro con cabeceo 44.0° (antes 106.2 m y 38.3°), clave de fin de «site» a 43.4 m del centro con cabeceo 42.0° (antes 55.4 m y 33.7°); mirada inclinada hacia abajo en 216 fotogramas (hasta 15.5°; necesaria en [47, 249]); fotogramas del vuelo que aún ven fuera de la malla: 0 (rejilla con rayos rasantes y silueta exacta del terreno); la inclinación termina en «access» (f264–273, hasta 6.2°), sin cambiar su recorrido

Informes completos: [llano](rodaje-report-medicion-llano-despues.json) · [montículo](rodaje-report-medicion-monticulo-despues.json).

## Muestras sintéticas a 1280 × 720
Perfil `revision` (16 muestras), bpy 5.2.1, kit `d486b056`, escenas preparadas desde los ZIP definitivos.

| Qué | Enlaces |
|---|---|
| **Inicio**, f0–47 continuo (2 s) | [MP4](muestra-inicio-llano-0-47.mp4) · [hoja cada 4](hoja-inicio-llano-0-47.jpg) · [f0 a 1280 × 720](inicio-llano-despues-f0000-1280x720.jpg) · [f0 antes](inicio-llano-antes-f0000-1280x720.jpg) |
| **Acceso**, f264–311 continuo (2 s), con el final de la inclinación | [MP4](muestra-acceso-llano-264-311.mp4) · [hoja cada 4](hoja-acceso-llano-264-311.jpg) · [f300 a 1280 × 720](acceso-llano-despues-f0300-1280x720.jpg) |
| **Fin del vuelo, fotogramas de la revisión de Codex**: llano f232–260, con f243–246 a 1:1 | [MP4](muestra-fin-vuelo-llano-232-260.mp4) · [hoja](hoja-fin-vuelo-llano-232-260.jpg) |
| Lo mismo en el montículo: f236–262, con f246–249 a 1:1 | [MP4](muestra-fin-vuelo-monticulo-236-262.mp4) · [hoja](hoja-fin-vuelo-monticulo-236-262.jpg) |
| Vuelo f0–250, antes/después (llano) | [comparación](comparacion-vuelo-llano.jpg) |
| Montículo, después, f0–480 cada 48 | [hoja](monticulo-despues-0-480.jpg) |
| **Atribución** a 1280 × 720 sin escalar, antes/después | [recorte](rotulo-720p-antes-despues.png) |

Renders (bpy 5.2.1, código 0 en todos):

| Tanda | Fotogramas | Inicio–fin (UTC) | Informe |
|---|---|---|---|
| Inicio del llano, f0–47 | 48 | 12:40:20–12:56:26 | [JSON](rodaje-report-render-inicio-llano-0-47.json) |
| Acceso del llano, f264–311 | 48 | 12:56:26–13:17:45 | [JSON](rodaje-report-render-acceso-llano-264-311.json) |
| Vuelo del llano, f0–250 cada 50 | 6 | 13:17:45–13:20:51 | — |
| Fin del vuelo del llano, f232–260 | 29 | 13:20:51–13:32:55 | — |
| Fin del vuelo del montículo, f236–262 | 27 | 13:32:55–13:44:02 | [JSON](rodaje-report-render-fin-vuelo-monticulo-236-262.json) |
| Montículo, f0–480 cada 48 | 11 | 13:44:02–13:50:24 | — |

**Revisión visual de los fotogramas señalados.**
- En la candidata intermedia, f248 del montículo mostraba la franja gris. Con este kit:
  - en f243–246 del llano y f246–249 del montículo, el borde superior queda sobre el terreno;
  - el cielo entra a partir de f246 en el llano y de f250 en el montículo.
- En f246 del llano aparece en lo alto una línea de cielo de 1–3 px. La silueta exacta la sitúa por encima de la cresta (+0,017°), así que es cielo y no vacío. En movimiento se lee como el horizonte que entra al bajar ([MP4](muestra-fin-vuelo-llano-232-260.mp4)).
- **Acceso**: la puerta es visible en todo f264–311 y el rótulo se lee en todos los fotogramas.
- **Plano inicial**: casa y parcela centradas, sin borde de malla. Cuesta notar el movimiento en f0–150 (ver «Decisiones declaradas»).
- **Idioma**: solo hay rótulos en español.

## ZIP de la interfaz con el kit definitivo
Los dos ZIP se exportaron desde esta rama por la interfaz real, con `emplazamiento-sintetico.cjs`: ejemplo → proyecto propio → contexto → Entregar › Vídeo › Desde el paisaje › Revisión › Escena para Blender. Los dos llevan dentro el kit `d486b056`.

| Emplazamiento | ZIP (SHA-256, bytes) | `verificar-zip.py --efecto desde-el-paisaje --kit-esperado scripts/interop/blender-rodaje.py` | Desnivel en la huella |
|---|---|---|---|
| Llano (`CAMINO=0`) | `da6c49309bfb026c8e69af47330e359136c6255c47fc7b02fcc083e928ebbcdb`, 14 407 715 | **14/14**, código 0, `kitSha256` = kit de la rama ([verificación](verificacion-zip-llano.json), [revisión](app-al-exportar-llano.json), [emplazamiento](emplazamiento-llano.json)) | 0 |
| Montículo (`CAMINO=2.5`) | `adf8458d0ea2b81d80cb7fc71e9980ab9ab8cedfcaf903d1ffdabdf504028ffa`, 14 407 816 | **14/14**, código 0, `kitSha256` = kit de la rama ([verificación](verificacion-zip-monticulo.json), [revisión](app-al-exportar-monticulo.json), [emplazamiento](emplazamiento-monticulo.json)) | 0,5 m |

- **Huella**: `scene.glb`, `rubik-estancias.json`, `rubik-materiales.json`, la ortofoto y los scripts auxiliares son idénticos byte a byte en las tres exportaciones de cada emplazamiento (kits `245b1faf`, `1f3c86f1` y `d486b056`).
- **Diferencias entre exportaciones**: solo el kit, `retrievedAt`, `updatedAt` y `revision.entryId`.
- **Series de cámara**: con el kit `1f3c86f1`, la medida sobre su ZIP coincide con la de `245b1faf`. Con el kit `d486b056`, la medida sobre su ZIP coincide con la medida previa sobre la escena anterior. Diferencia 0 en ambos casos.

## Pruebas
| Prueba | Resultado |
|---|---|
| `node --test` (`pelicula-efectos-core`, `pieza-relevo`, `scene-kit-heads`, `scene-delivery-kit`, `scene-delivery`, `scene-site-core`) | **PASS 32/32** (código 0) |
| `pelicula-efectos-zip.browser` + `pelicula-efectos.browser` (Chromium) | **PASS 5/5** (código 0) |
| `verificar-zip.py`, los dos ZIP | **14/14**, código 0 |
| Mediciones, 4 × 600 fotogramas | Código 0 |
| Idioma visible y rutas | Ni las imágenes ni los JSON de esta carpeta contienen caracteres CJK ni rutas locales (comprobación automática y revisión de las imágenes) |

Comando de medición. Antes hay que preparar la escena con `rubik_blender_prepare.py -- . escena-preparada` y copiar las `rodaje-texturas`:
```
blender --background --factory-startup --python medir-paisaje.py -- escena-preparada . <salida vacía> --profile revision --shot pelicula --light dia --tex rodaje-texturas --con-guion --res 640x360 --samples 1 --medir-kit <kit> --medir-salida <json>
```

## Límites
- Solo se han usado emplazamientos sintéticos. Con un emplazamiento real, el kit se adapta a la malla del ZIP: si es más amplia, las claves se acercan menos. Aquí no se mide porque los datos reales no se publican; queda para la verificación de Codex en Windows.
- El encuadre estrecho de la puerta (entrada en rincón) no se ha tocado, como indica el relevo.
- Las muestras son cortas, a 1280 × 720 y 16 muestras. No hay render largo.
- La comparación «antes» del vuelo reutiliza fotogramas renderizados con el kit `94141bb6` sobre el ZIP anterior, cuya escena es idéntica byte a byte (`scene.glb`, entorno y materiales).

## Siguiente paso
1. Codex verifica esta candidata en Windows: los dos ZIP 14/14 con el kit `d486b056` y las mediciones con `medir-paisaje.py`.
2. Juanma acepta visualmente el plano inicial (más cerrado), el acceso y la atribución.
3. Después vienen el render largo y la integración. La composición con master/Entregar la coordina Codex.
