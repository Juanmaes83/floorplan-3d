# E1 · Planta regular

Ficha de referencia **independiente** de RUBIK: superficies y perímetros calculados con la fórmula del área de Gauss sobre las coordenadas de la entrada (`scripts/qa/examen-cinco/construir.cjs`). Proyecto **sintético**: no es una vivienda real.

- **Entrada:** [`entradas/E1-planta-regular.json`](../entradas/E1-planta-regular.json) · SHA-256 `860abc1241313d3f2599eca7982ff37a9f46af011614e3456e030cb704770fc9`
- **Escala:** estimada · declarada 1:50 (`estimated`, método `declared-ratio`)
- **Orientación:** norte a 0° en el sentido de las agujas desde arriba del plano
- **Ubicación:** 40.4168, -3.7038 · Europe/Madrid · user-entered (inventada)
- **Muros:** nuevos (estado del dibujo): 12 (48,18 m de eje) · altura 2,70 m · grosor 240 mm
- **Huecos:** puertas: 4 · ventanas: 3 · **mobiliario:** 0 piezas

| Estancia | Forma | Cotas | Superficie m² | Perímetro m | Computa |
|---|---|---|---:|---:|---|
| Salón | rectangular | 5,00 × 4,00 m | 20,00 | 18,00 | sí |
| Dormitorio | rectangular | 3,50 × 4,00 m | 14,00 | 15,00 | sí |
| Cocina | rectangular | 5,00 × 2,60 m | 13,00 | 15,20 | sí |
| Baño | rectangular | 3,50 × 2,60 m | 9,10 | 12,20 | sí |
| **Superficie útil** | | | **56,10** | | |

## Datos presentes

- Cuatro estancias rectangulares con cotas
- Siete huecos (cuatro puertas y tres ventanas)
- Norte (0°, arriba en el plano)
- Ubicación a nivel de ciudad, introducida por la persona (inventada)
- Altura de muros 2,70 m y grosor 240 mm
- Escala declarada 1:50, sin calibrar

## Datos ausentes (deben seguir ausentes)

- Imagen o plano de origen
- Calibración confirmada
- Mobiliario
- Estructura de los muros (desconocida)
- Parcela, ortofoto y terreno

## Resultado esperado

- Las cuatro superficies coinciden con la ficha con tolerancia de ±0,01 m²
- Las medidas se rotulan como orientativas (escala estimada)
- El estudio solar usa el norte declarado y la ubicación introducida
- 3D, Presentación y entregables muestran las cuatro estancias con sus nombres
