# Maqueta abierta · C3.2 · ajuste de cámara: giro y oclusión, comparación antes/después con el mismo medidor

- **Estado**: candidata, pendiente de validación y de aceptación visual.
- **Rama**: `claude/maqueta-abierta-camara`. Base: `e91d7edd459c733b0fa1ec1a58c38ca803bd5d4d`, el [expediente previo al ajuste](../01-mediciones-camara/README.md).
- **Alcance**: solo la cámara de Maqueta abierta en `scripts/interop/blender-rodaje.py`. Pieza a pieza y Desde el paisaje no cambian. El SHA de Pieza a pieza (`0604df91`, rama `claude/pieza-a-pieza-relevo`) no se mueve.
- **Kit**: `6a3f9017…` → `ce1efe886c4a508eaa43ca2d22ce0771c16d9ce1c982f9913f2fc204a2b84c70`.

## Causas medidas y corrección
| Defecto (expediente 01) | Causa | Corrección |
|---|---|---|
| **Giro**: −127,9° en `furniture`, hasta 10,02°/fot. en f383 | (1) La orientación «pelicula» forzaba el norte arriba siempre que la mirada bajaba más de unos 48°. Al descender (cabeceo −63°) la imagen rodaba hacia el norte aunque la mirada apenas cambiaba; por eso la velocidad de la mirada declarada (37,9°/s) no lo veía. (2) La órbita acababa en el acimut +2° y la aproximación al salón está en otro (`back`). | En Maqueta abierta el norte arriba se mantiene en la planta y se suelta de forma progresiva durante `floors` (por tiempo, no por cabeceo); después manda la vertical. La órbita llega al acimut de `back` repartiendo el giro entre `floors`, `walls` y `openings` en proporción a su duración. El descenso queda en el mismo plano vertical que la entrada. |
| **Oclusión**: muros del vestíbulo hasta 10,4 % a menos de 1,5 m y 31,2 % a menos de 2,5 m (f443–485) | La aproximación bajaba a la altura de los muros sobre la esquina del salón (`aprox` a 1,7 R + 1,5 m, `umbral` a 0,95 R y h − 0,15 m). | La aproximación entra desde arriba, dentro de la huella del salón: `aprox` a 0,75 R y h + 2,2 m; `umbral` a 0,66 R y h + 0,35 m. Luego desciende sin pasar junto a muros. |
| **El autocontrol del kit no veía el giro** | Solo declaraba la velocidad de la mirada. | Para Maqueta abierta, el kit declara también «imagen · tramo X: giro máximo N°/fotograma» a partir del eje derecho de la cámara. |

**Destino conservado**: las claves de entrada (`eye0`/`tg0`, f587) y final (`eye1`/`tg1`, f719) no cambian. La cámara termina en el «Salón» a 1,4 m. En los tramos `plan` y `living` la posición solo se desvía 9,7 cm y 5,9 cm por la interpolación vecina, y la planta sigue con el norte arriba (giro de imagen 0°).

## Antes / después (720 fotogramas, mismo ZIP y mismo medidor `medir-camara.py`, sin render)
| Plano | Giro máx. antes → después (°/fot.) | Fot. > 1,5°/fot. | Tapado < 1,5 m | Tapado < 2,5 m | Dist. mín. |
|---|---|---|---|---|---|
| plan | 0,00 → 0,00 | 0 → 0 | 0 → 0 % | 0 → 0 % | 31,6 → 31,6 m |
| floors | 0,52 → 1,09 | 0 → 0 | 0 → 0 % | 0 → 0 % | 19,0 → 19,1 m |
| walls | 0,25 → 0,63 | 0 → 0 | 0 → 0 % | 0 → 0 % | 14,0 → 13,7 m |
| openings | 0,25 → 0,60 | 0 → 0 | 0 → 0 % | 0 → 0 % | 13,4 → 12,5 m |
| **furniture** | **10,02 → 0,16** | **18 → 0** | 0 → 0 % | 0 → 1,4 % | 3,1 → 2,4 m |
| **enter** | 0,39 → 0,15 | 0 → 0 | **10,4 → 0 %** | **31,2 → 20,1 %** | **0,83 → 1,63 m** |
| living | 0,44 → 0,44 | 0 → 0 | 0 → 0 % | 16,0 → 16,0 % | 1,7 → 1,7 m |

- **Objetivos del expediente** (relevo `b84f6682`): ningún giro por encima de 1,5°/fotograma (**cumplido**, máximo 1,09 en `floors`) y oclusión a menos de 1,5 m por debajo del 5 % (**cumplido**, 0 % en toda la película).
- **Giro acumulado**: antes se concentraba en el descenso (−127,9° en menos de un segundo). Ahora se reparte en 10 s de órbita: −30,0° en `floors`, −59,7° en `walls` y −35,5° en `openings`. En `furniture` y `enter` queda en +0,2° y 0,0°.
- **Autocontrol del kit**: declara un giro de imagen máximo de 1,09°/fot. en `floors` y 0,16°/fot. en `furniture`, igual que el medidor externo ([informe t1](rodaje-report-despues-t1-paso6.json), apartado `declared`).
- **Datos**: [después, por fotograma](camara-por-fotograma-despues.json) · [después, por plano](resumen-por-plano-despues.json). Para el antes, los mismos ficheros en [01-mediciones-camara](../01-mediciones-camara/).

## Comparación visual (arriba antes, abajo después; 640×360, 8 muestras, mismos fotogramas)
- [Descenso, f360–396](comparacion-g.jpg):
  - antes, la planta da media vuelta;
  - después, la cámara llega ya orientada y baja sin girar.
- [Entrada, f420–480](comparacion-e.jpg):
  - antes, coronaciones y planos ciegos del vestíbulo tapan hasta un tercio de la imagen;
  - después, la cámara está sobre el salón y desciende hacia el sofá.
- [Planos, f0, 120, 240, 312, 600 y 714](comparacion-p.jpg):
  - planta, órbita y final;
  - la planta inicial y el final en el salón son iguales;
  - la órbita mira ahora desde el lado de la entrada al salón.
- **Hojas**: [después, película entera cada 6](hoja-despues-t1-paso6.jpg) · [después, f360–587 continua](hoja-despues-360-587.jpg) · [antes, f360–587 continua](hoja-antes-360-587.jpg).
- **Continuidad de la ventana continua f360–587** (diferencia media por fotograma a 160 px):

  | Plano | Antes | Después |
  |---|---|---|
  | `furniture` | media 10,8, máximo 24,0 (f385) | media 9,5, máximo 12,0 (f367) |
  | `enter` | media 2,7, máximo 7,3 | media 2,7, máximo 8,3 |

  La luminancia sigue estable: de 186 a 204 en `enter`. [Antes](continuidad-antes-360-587.json) · [después](continuidad-despues-360-587.json).
- **Observación visual**:
  - en f384–414, durante el descenso, la coronación de un muro y el canto de una puerta abierta quedan en el borde inferior del encuadre; están a más de 1,5 m (tapado a menos de 1,5 m: 0 %);
  - el final (f660–714) mantiene la pared lisa del fondo que ya señalaba el expediente 01; no se ha tocado porque el destino se conserva.
- **Idioma visible**: en fotogramas y hojas solo hay rótulos en español. Ningún JSON de esta carpeta contiene caracteres CJK (comprobación automática).

## Pieza a pieza no cambia
- [Invariancia](pieza-a-pieza-invariancia.json): la escena del ZIP de Pieza a pieza del paso 15, medida con el kit `6a3f9017` y con `ce1efe88`, da exactamente la misma serie de cámara en sus 576 fotogramas, el mismo `declared` y el mismo `encaje`.
- El cambio está condicionado a `effect == "maqueta-abierta"`: la orientación por tiempo, las claves de la órbita y el autocontrol de imagen.

## ZIP de la interfaz con el kit nuevo
- Exportado con `EFECTO=maqueta-abierta node scripts/qa/pelicula/exportar-zip.cjs`, desde esta rama.
  - ZIP: SHA-256 `fdf93009680f094ff607136c66c1edb9b47af26885199eadbf54b2ed71574a1f`, 14 132 759 bytes.
  - `rubik_blender_rodaje.py` del ZIP: `ce1efe88…`.
- `verificar-zip.py --efecto maqueta-abierta --kit-esperado scripts/interop/blender-rodaje.py`: **14/14**, código 0 ([JSON](verificacion-zip.json), [revisión](app-al-exportar.json)).
- `scene.glb`, `rubik-estancias.json` y `rubik-materiales.json` son idénticos byte a byte a los del ZIP medido en el expediente 01. En el guion solo cambia `revision.entryId`, porque es otra sesión del navegador. Por eso las medidas sobre su escena preparada valen para este ZIP.

## Pruebas
| Prueba | Resultado |
|---|---|
| `node --test` (`pelicula-efectos-core`, `pieza-relevo`, `scene-kit-heads`, `scene-delivery-kit`, `scene-delivery`) | **PASS 24/24** |
| Medición antes/después (720 fotogramas) | Giro máx. 1,09°/fot.; tapado a menos de 1,5 m: 0 % |
| Invariancia de Pieza a pieza (576 fotogramas) | Idéntica |
| ZIP de la interfaz | 14/14 |
| Renders del después (bpy 5.2.1, 640×360, 8 muestras) | t1 cada 6 (120 fotogramas): código 0, 07:41:31–07:53:46Z · f360–587 continua (228 fotogramas): código 0, 07:53:46–08:24:32Z |

## Límites y siguiente paso
- Las muestras están a 640×360 y 8 muestras; no hay MP4. Los renders de más de 20 s esperan a la aceptación.
- La comparación es de cámara: materiales, luz y rótulos no cambian.
- Siguiente paso: aceptación visual de la comparación y verificación independiente del SHA por Codex. La composición con el resto de efectos la coordina Codex.
