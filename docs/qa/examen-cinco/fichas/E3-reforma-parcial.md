# E3 · Reforma parcial

Ficha de referencia **independiente** de RUBIK: superficies y perímetros calculados con la fórmula del área de Gauss sobre las coordenadas de la entrada (`scripts/qa/examen-cinco/construir.cjs`). Proyecto **sintético**: no es una vivienda real.

- **Entrada:** [`entradas/E3-reforma-parcial.json`](../entradas/E3-reforma-parcial.json) · SHA-256 `1eb65e51e5bc177b85bf40aaa51b299b68709bcf95832f6fcf458e6b02e29610`
- **Escala:** estimada · declarada 1:50 (`estimated`, método `declared-ratio`)
- **Orientación:** norte a 0° en el sentido de las agujas desde arriba del plano
- **Ubicación:** 40.4168, -3.7038 · Europe/Madrid · user-entered (inventada)
- **Muros:** existentes: 11 (42,94 m de eje) · derribados: 1 (5,24 m de eje) · nuevos (estado del dibujo): 1 (4,00 m de eje) · altura 2,70 m · grosor 240 y 100 mm
- **Huecos:** puertas: 4 · ventanas: 3 · **mobiliario:** 0 piezas

| Estancia | Forma | Cotas | Superficie m² | Perímetro m | Computa |
|---|---|---|---:|---:|---|
| Salón | rectangular | 5,00 × 4,00 m | 20,00 | 18,00 | sí |
| Dormitorio | rectangular | 2,40 × 4,00 m | 9,60 | 12,80 | sí |
| Cocina | rectangular | 5,00 × 2,60 m | 13,00 | 15,20 | sí |
| Baño | rectangular | 3,50 × 2,60 m | 9,10 | 12,20 | sí |
| Vestidor | rectangular | 1,00 × 4,00 m | 4,00 | 10,00 | sí |
| **Superficie útil** | | | **55,70** | | |

## Datos presentes

- Piso de E1 con todos los muros existentes
- Un muro derribado (Salón–Cocina, 5,24 m) y su puerta retirada
- Un tabique nuevo de 100 mm que crea un vestidor, con su puerta de 700 mm
- Norte y ubicación de E1

## Datos ausentes (deben seguir ausentes)

- Presupuesto con precios propios (se usan los de la base)
- Fecha de obra

## Resultado esperado

- El muro derribado no se levanta en 3D ni bloquea el paso, y figura como demolición
- El tabique nuevo figura como obra nueva y el vestidor suma 4,00 m²
- Dormitorio 9,60 m² y vestidor 4,00 m²: la suma (13,60) más 0,10 m × 4,00 m del tabique (0,40 m²) explica los 14,00 m² del dormitorio original
- Las cantidades de demolición y de tabique nuevo coinciden con la ficha
