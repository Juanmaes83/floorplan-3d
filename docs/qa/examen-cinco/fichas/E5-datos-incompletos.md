# E5 · Datos incompletos

Ficha de referencia **independiente** de RUBIK: superficies y perímetros calculados con la fórmula del área de Gauss sobre las coordenadas de la entrada (`scripts/qa/examen-cinco/construir.cjs`). Proyecto **sintético**: no es una vivienda real.

- **Entrada:** [`entradas/E5-datos-incompletos.json`](../entradas/E5-datos-incompletos.json) · SHA-256 `1dac2c62e1af32a08db2016b0ef086f33f9ee2d3ad85a1872190ec259f682f24`
- **Escala:** pendiente de calibrar (`pending`, método `none`)
- **Orientación:** **ausente**
- **Ubicación:** **ausente**
- **Muros:** nuevos (estado del dibujo): 7 (26,88 m de eje) · altura 2,80 m · grosor 240 mm
- **Huecos:** ninguno · **mobiliario:** 0 piezas

| Estancia | Forma | Cotas | Superficie m² | Perímetro m | Computa |
|---|---|---|---:|---:|---|
| Estancia principal | rectangular | 4,20 × 3,60 m | 15,12 | 15,60 | sí |
| Habitación | rectangular | 3,00 × 3,60 m | 10,80 | 13,20 | sí |
| **Superficie útil** | | | **25,92** | | |

## Datos presentes

- Dos estancias rectangulares con cotas
- Muros con altura y grosor por defecto

## Datos ausentes (deben seguir ausentes)

- Escala (pendiente de calibrar)
- Norte
- Ubicación
- Puertas y ventanas
- Mobiliario
- Estructura de los muros

## Resultado esperado

- Las superficies coinciden con la ficha, pero se rotulan como orientativas y pendientes de calibrar
- No aparece norte, ubicación, horas de sol ni dirección inventados
- Los entregables declaran que las medidas son orientativas
- Los avisos indican qué falta, sin bloquear el guardado
