# E2 · Planta irregular

Ficha de referencia **independiente** de RUBIK: superficies y perímetros calculados con la fórmula del área de Gauss sobre las coordenadas de la entrada (`scripts/qa/examen-cinco/construir.cjs`). Proyecto **sintético**: no es una vivienda real.

- **Entrada:** [`entradas/E2-planta-irregular.json`](../entradas/E2-planta-irregular.json) · SHA-256 `2c4676cc9a56cef4699479bdcf372ee0f99ca7455603ebc1961869517f3bdcbf`
- **Escala:** estimada · declarada 1:60 (`estimated`, método `template`)
- **Orientación:** norte a 120° en el sentido de las agujas desde arriba del plano
- **Ubicación:** **ausente**
- **Muros:** existentes: 70 (86,85 m de eje) · altura 2,80 y 1,00 m · grosor 240 y 190 y 200 y 455 y 90 y 337 y 100 mm
- **Huecos:** ventanas: 12 · puertas: 6 · sliding-door: 2 · opening: 2 · **mobiliario:** 46 piezas

| Estancia | Forma | Cotas | Superficie m² | Perímetro m | Computa |
|---|---|---|---:|---:|---|
| Dormitorio principal | con lados oblicuos | envolvente 4,13 × 4,75 m | 9,28 | 14,08 | sí |
| Baño principal | con lados oblicuos | envolvente 2,37 × 2,57 m | 3,20 | 7,24 | sí |
| Dormitorio infantil | con lados oblicuos | envolvente 4,08 × 4,30 m | 9,30 | 12,26 | sí |
| Baño de invitados | con lados oblicuos | envolvente 2,54 × 2,24 m | 2,89 | 7,00 | sí |
| Galería de lavado | con lados oblicuos | envolvente 2,56 × 2,25 m | 2,92 | 7,04 | sí |
| Dormitorio juvenil | con lados oblicuos | envolvente 4,80 × 4,36 m | 10,89 | 13,41 | sí |
| Cocina | con lados oblicuos | envolvente 3,27 × 3,49 m | 6,04 | 9,90 | sí |
| Comedor | con lados oblicuos | envolvente 3,46 × 3,60 m | 7,03 | 10,82 | sí |
| Pasillo | con lados oblicuos | envolvente 3,48 × 4,35 m | 5,71 | 11,66 | sí |
| Salón | con lados oblicuos | envolvente 6,70 × 6,15 m | 21,53 | 18,80 | sí |
| Terraza | con lados oblicuos | envolvente 3,14 × 4,09 m | 5,29 | 10,58 | sí |
| Mirador del dormitorio principal | con lados oblicuos | envolvente 1,58 × 1,98 m | 1,41 | 5,30 | no |
| Mirador del dormitorio juvenil | con lados oblicuos | envolvente 1,42 × 1,70 m | 1,17 | 4,67 | no |
| **Superficie útil** | | | **84,09** | | |

## Datos presentes

- Trece estancias: dormitorio principal cóncavo (seis vértices), comedor y pasillo no rectangulares y miradores
- Planta entera girada 30° en el sentido de las agujas: casi todos los muros son oblicuos al plano
- Norte declarado a 120°
- Mobiliario de la vivienda de referencia

## Datos ausentes (deben seguir ausentes)

- Ubicación (latitud, longitud y zona horaria)
- Mediciones de referencia (se vacían al girar)
- Calibración (escala de plantilla 1:60, estimada)

## Resultado esperado

- Las trece superficies coinciden con la ficha con tolerancia de ±0,05 m², pese a los lados oblicuos
- El dormitorio principal conserva su forma cóncava en 2D, 3D y entregables
- Sin ubicación no se inventa una: el estudio solar lo dice y no muestra horas de sol
- Los nombres visibles en ES/EN no contienen chino
