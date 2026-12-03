# Maqueta abierta · C3.2 · mediciones de giro y oclusión de la cámara (antes de cualquier ajuste)

- **Estado**: en curso, pendiente de validación. Es solo medición: la cámara **no** se ha tocado. El ajuste irá en una rama propia (`claude/maqueta-abierta-camara`), con el destino en el Salón y sin mover el SHA de «Pieza a pieza».
- **Rama**: `claude/maqueta-abierta-prueba`. Base de las herramientas: `580a7189` (herramientas por efecto).
- **Herramientas**: `scripts/qa/pelicula/hoja-camino.sh`, `medir-camara.py` y `resumen-camara.py`, de esta rama.

## ZIP medido
| Campo | Valor |
|---|---|
| Origen | Interfaz › Entregar › Vídeo › Maqueta abierta, proyecto de ejemplo `prj_reference-home` (revisión `2026-09-30T00:00:00Z`, entrada `prj_5e13bfb13b674c929b9435bae61e8236`); [revisión abierta](app-al-exportar.json) |
| ZIP | `rubik-escena-blender-prj_reference-home.zip`, SHA-256 `4b85e3f6cee8883e457022e4ab9d7ad81dbec739ffb4d91183db541003ad93ee`, 14 130 518 bytes |
| `manifest.json` | `d0464327bd6a0f426370cf26240d60fd2352bfdf1215c862f9d903d5bd87a757` |
| `rubik-pelicula-guion.json` | `e8674785e0c75b5255ae0f2ab1806b496bdb3af1161e452ed911d67c0e643fac` (efecto `maqueta-abierta`, 720 fotogramas a 24 fps) |
| Kit `rubik_blender_rodaje.py` | `6a3f9017dd280ccb49ca91ddc93ad2d2608152d51394a49c20e9fc7620519ab8`, el mismo de «Pieza a pieza» |
| Verificación | `verificar-zip.py --efecto maqueta-abierta`: **14/14**, código 0 ([JSON](verificacion-zip.json)) |
| Destino | Estancia final «Salón» (`rom_living`, 21,5 m²), declarada por el kit: «descenso dentro de ella y giro lento a 1,4 m» |

## Tandas (bpy 5.2.1, perfil `revision`, 640×360, 8 muestras, luz `dia`)
| Tanda | Fotogramas | Código | Hora (UTC) | Hoja | Continuidad | Informe |
|---|---|---|---|---|---|---|
| t1 · película entera, cada 6 | 0–719 (120) | 0 | 22:48:58–22:59:19 | [JPG](hoja-t1-paso6.jpg) | [JSON](continuidad-t1-paso6.json) | [JSON](rodaje-report-t1-paso6.json) |
| t2 · entrada continua | 408–587 (180) | 0 | 22:59:19–23:18:28 | [JPG](hoja-t2-entrada.jpg) | [JSON](continuidad-t2-entrada.json) | [JSON](rodaje-report-t2-entrada.json) |
| t3 · descenso continuo | 360–407 (48) | 0 | 23:39:38–23:44:27 | [JPG](hoja-t3-descenso.jpg) | [JSON](continuidad-t3-descenso.json) | [JSON](rodaje-report-t3-descenso.json) |
| Medición de cámara, sin render | 0–719 (720) | 0 | 23:50:01–23:52:35 | — | [por fotograma](camara-por-fotograma.json) | [por plano](resumen-por-plano.json) |

- El contenedor se reinició a las 23:22Z, durante una tanda interna de otro efecto. Ninguna tanda de Maqueta abierta quedó cortada: t1 y t2 habían terminado y t3 empezó después.

## Cómo se mide
- **Medidor**: `medir-camara.py` ejecuta el kit del ZIP con sus mismos argumentos y solo sustituye el render. En cada fotograma registra:
  - posición, rumbo, cabeceo y focal de la cámara;
  - una rejilla de 16×9 rayos por el encuadre.
- **Giro de la imagen**: es el rumbo del eje derecho de la cámara proyectado en planta, es decir, la rotación que se ve en pantalla.
  - El rumbo de la mirada no sirve con la cámara cenital.
  - Una primera pasada lo usaba y daba «giros» de 78° en el plano `plan`, con cabeceo −89,97°, que no existen; el plano `plan` real tiene 0°.
- **Oclusión**: fracción de los 144 rayos que chocan a menos de 0,8, 1,5 o 2,5 m, con el rol del objeto que tapa.
- **Umbrales de lectura**, orientativos (describen, no aprueban):
  - giro de más de 1,5° por fotograma, es decir 36°/s;
  - tapado de más del 20 % del encuadre.

## Resultados por plano
| Plano | Fotogramas | Giro máx. (°/fot.) | Giro acumulado | Fot. > 1,5°/fot. | Cabeceo | Tapado < 1,5 m | Tapado < 2,5 m | Dist. mín. |
|---|---|---|---|---|---|---|---|---|
| plan | 0–59 | 0,00 | 0° | 0 | −90° a −88,7° | 0 % | 0 % | 31,6 m |
| floors | 60–119 | 0,52 | −7,3° | 0 | −89,8° a −60° | 0 % | 0 % | 19,0 m |
| walls | 120–239 | 0,25 | −1,0° | 0 | −59,8° a −50° | 0 % | 0 % | 14,0 m |
| openings | 240–311 | 0,25 | +10,4° | 0 | −49,9° a −45,3° | 0 % | 0 % | 13,4 m |
| **furniture** | 312–407 | **10,02** (f383) | **−127,9°** | **18** (374–391) | −63,6° a −34,2° | 0 % | 0 % | 3,1 m |
| **enter** | 408–587 | 0,39 | +0,4° | 0 | −33,6° a −4,0° | 10,4 % (f457, muro) | **31,2 %** (f478) | 0,83 m |
| living | 588–719 | 0,44 | −30,3° | 0 | −4,0° a −2,7° | 0 % | 16,0 % | 1,7 m |

### 1. Giro: el defecto está en el descenso del plano `furniture`
- La imagen gira **−127,9°** entre f312 y f407. El giro se concentra en f374–391, con un máximo de **10,0° por fotograma (240°/s) en f383**.
- Los mayores saltos entre fotogramas seguidos de la tanda continua t3 coinciden: 23,0–24,0 en f382–386 ([continuidad](continuidad-t3-descenso.json)).
- Se ve en [muestra-giro-360-396.jpg](muestra-giro-360-396.jpg), con los fotogramas 360, 372, 378, 384, 390 y 396: la planta da media vuelta en menos de un segundo.
- El resto de la película gira con suavidad: máximo 0,52°/fot. y nada por encima de 1,5°/fot.
- **El autocontrol del kit no lo detecta.** El kit declara la «velocidad de la mirada» por tramo, y para `furniture` da 37,9°/s. Esa medida es el ángulo entre direcciones de mirada; en vista casi cenital la mirada cambia poco mientras la imagen rota sobre sí misma.
- **Causa probable**, por lectura del código y sin comprobar todavía con un cambio:
  - La clave de cámara al final de `openings` es una órbita con acimut +2°. La del final de `furniture` es `aprox`, detrás del Salón según la dirección `back`; el rumbo de la imagen pasa de +1,9° a −125,9°.
  - El Catmull-Rom recorre esa diferencia en un solo tramo, con la cámara alta y cerca de la vertical del objetivo, donde un desplazamiento pequeño produce un gran cambio de rumbo.
  - Código en `scripts/interop/blender-rodaje.py`: claves `K` de Maqueta abierta y orientación «pelicula» con `hint`.

### 2. Oclusión: muros a 0,9–2,5 m en la aproximación, nada a menos de 0,8 m
- Ningún fotograma tiene geometría a menos de 0,8 m. La distancia mínima es 0,83 m.
- Entre f443 y f453, y entre f473 y f485, los muros del vestíbulo ocupan del 20 % al 31 % del encuadre a menos de 2,5 m, y hasta el 10,4 % a menos de 1,5 m (rol `wall`).
- Es el «muro rozando la cámara» que se ve en [muestra-entrada-420-470.jpg](muestra-entrada-420-470.jpg), con los fotogramas 420, 440, 450, 456, 460 y 470: coronaciones y planos ciegos tapan hasta un tercio de la imagen.
- La luminancia de la tanda continua t2 es estable, de 183 a 198. No hay saltos de luz: lo que hay es cambio de encuadre, con una diferencia media de 2,7 entre fotogramas y un máximo de 7,3 en f459.

### 3. Destino
- La película termina dentro del Salón, a 1,4 m, con giro lento: −30,3° en 5,5 s y 0,44°/fot. como máximo ([muestra-planos.jpg](muestra-planos.jpg)).
- **Encuadre final**: en f660–714 la pared lisa del fondo ocupa cerca de la mitad del encuadre y el sofá queda cortado a la derecha ([hoja t1](hoja-t1-paso6.jpg)). Es una observación visual, no una medida; se revisará con el ajuste.
- La planta del principio rotula las estancias en español; no aparece ningún texto en chino en fotogramas, hojas ni JSON. Comprobado:
  - automáticamente, en todos los JSON de esta carpeta, sin ningún carácter CJK;
  - a ojo, en las tres muestras y en la hoja t1.

## Qué corregirá el ajuste (en su rama, con estas mismas medidas como criterio)
- **Giro**: repartir el cambio de acimut, de unos 128°, entre `walls`, `openings` y `furniture`, o elegir órbitas que ya miren desde el lado de `back`. Objetivo: ningún fotograma por encima de 1,5°/fot., medido con este medidor.
- **Oclusión**: aproximación al Salón sin muros a menos de 1,5 m que ocupen más del 5 % del encuadre. Destino sin cambios: Salón a 1,4 m.
- **Autocontrol del kit**: declarar también el giro de la imagen, no solo la velocidad de la mirada. Es un cambio del kit compartido, así que va en la rama del efecto, nunca en la de «Pieza a pieza».

## Límites
- Las muestras están a 640×360 y 8 muestras: sirven para ver la cámara, no la calidad de imagen.
- La rejilla de 16×9 rayos es una estimación de la oclusión; no sustituye a mirar los fotogramas.
- Los umbrales de 1,5°/fot. y del 20 % son orientativos y los decide el propietario.
- No hay vídeo montado: los renders de más de 20 s esperan a la aceptación.
