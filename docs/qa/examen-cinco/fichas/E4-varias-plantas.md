# E4 · Varias plantas

Ficha de referencia **independiente** de RUBIK: superficies y perímetros calculados con la fórmula del área de Gauss sobre las coordenadas de la entrada (`scripts/qa/examen-cinco/construir.cjs`). Proyecto **sintético**: no es una vivienda real.

- **Entrada:** [`entradas/E4-varias-plantas.zip`](../entradas/E4-varias-plantas.zip) · SHA-256 `d86eda0f5c2305f3263803a39b70ae09d1c71ab5136b5bccf0aa93b491ef26bc`
- **Escala:** por planta, ver abajo
- **Orientación:** **ausente**
- **Ubicación:** **ausente**
- **Muros, huecos y mobiliario por planta:**
  - Planta baja: nuevos (estado del dibujo): 7 (22,88 m de eje) · altura 2,80 m · grosor 240 mm · puertas: 1 · **mobiliario:** 1 piezas
  - Planta primera: nuevos (estado del dibujo): 4 (14,56 m de eje) · altura 2,80 m · grosor 240 mm · ventanas: 1 · **mobiliario:** 1 piezas
- **Escalera:** 14 contrahuellas · ancho 900 mm · recorrido 2400 mm
- **Origen:** `tests/fixtures/building-fixture.cjs` (edificio sintético de las pruebas multiplanta)

**Planta baja** · cota 0,00 m · desplazada 0,00 m · escala confirmada

**Planta primera** · cota 3,10 m · desplazada 2,60 m · escala estimada 1:100


| Estancia | Forma | Cotas | Superficie m² | Perímetro m | Computa |
|---|---|---|---:|---:|---|
| Cocina | rectangular | 4,00 × 2,40 m | 9,60 | 12,80 | sí |
| Estar | rectangular | 3,00 × 2,40 m | 7,20 | 10,80 | sí |
| **Superficie útil** | | | **16,80** | | |


| Estancia | Forma | Cotas | Superficie m² | Perímetro m | Computa |
|---|---|---|---:|---:|---|
| Dormitorio | rectangular | 4,40 × 2,40 m | 10,56 | 13,60 | sí |
| **Superficie útil** | | | **10,56** | | |

**Superficie útil del edificio: 27,36 m²**

## Datos presentes

- Dos plantas: baja con Cocina y Estar, primera con Dormitorio
- Escala confirmada en la planta baja y estimada (1:100) en la primera
- Planta primera a +3,10 m, forjado de 0,30 m y desplazada 2,60 m
- Escalera recta de 14 contrahuellas desde Estar
- Una puerta en baja y una ventana en primera; sofá y cama

## Datos ausentes (deben seguir ausentes)

- Norte y ubicación
- Cubierta

## Resultado esperado

- Cada planta muestra sus estancias y superficies, y la planta activa se conserva al guardar y reabrir
- La escalera conecta las dos plantas en 3D
- Los entregables por planta nombran la planta correcta
- La escala confirmada y la estimada se rotulan de forma distinta
