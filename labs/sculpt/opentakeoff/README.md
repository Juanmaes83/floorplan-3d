# SCULPT · Medición trazable desde PDF

**Actualización.** Los tres fallos de la [segunda tanda](PRUEBAS-COMPLEJAS.md) quedan corregidos en el laboratorio. El [expediente de cierre](CIERRE-CORRECCIONES.md) contiene las comprobaciones y la evidencia del flujo corregido.

La [auditoría comparativa con OpenTakeoff](AUDITORIA-OPEN-TAKEOFF.md) recoge las piedras y su destino en RUBIK. El [expediente multipágina](EXPEDIENTE-PDF.md) demuestra la revisión por hoja, el ajuste vectorial y la medición de un escaneado girado. La [continuidad del laboratorio](HOJA-DE-RUTA-LAB.md) contiene los cortes posteriores y sus pruebas.

**Dictamen del ensayo.** La medición manual y su procedencia dieron lugar a la candidata [#332](https://github.com/Juanmaes83/floorplan-3d/pull/332). El laboratorio corre en local con dos hojas de referencia, un expediente sintético multipágina y un PDF escaneado girado.

## Origen y destino

- [OpenTakeoff a SHA fijo](https://github.com/Kentucky-ai/opentakeoff/tree/38499b2c4a3654e9b4f5d05bc3dd334ab7d7f593), referencia funcional para calibración por hoja, medición, control de solapes y revisión. Se consultó su [mapa de capacidades](https://github.com/Kentucky-ai/opentakeoff/blob/38499b2c4a3654e9b4f5d05bc3dd334ab7d7f593/FEATURES.md), el módulo de [solapes](https://github.com/Kentucky-ai/opentakeoff/blob/38499b2c4a3654e9b4f5d05bc3dd334ab7d7f593/web/src/lib/scopeCollision.js) y la [importación con guarda de escala](https://github.com/Kentucky-ai/opentakeoff/blob/38499b2c4a3654e9b4f5d05bc3dd334ab7d7f593/web/src/lib/importTakeoff.js).
- El laboratorio contiene implementación y fixtures propios. La transferencia de código o recursos de OpenTakeoff queda pendiente de la revisión de [AGPL‑3.0](https://github.com/Kentucky-ai/opentakeoff/blob/38499b2c4a3654e9b4f5d05bc3dd334ab7d7f593/LICENSE), sus dependencias y el [cambio de formato](https://github.com/Kentucky-ai/opentakeoff/blob/main/UPGRADE.md).
- Repositorio de producto `Juanmaes83/floorplan-3d`, base `6f1794dd59d454bc89887b2e14e34d4fc8f232ef`. La demo consume el [motor de presupuesto de esa base](../../../js/budget-core.js) mediante su API pública. El JSON exporta el presupuesto nativo del ensayo, las cantidades calculadas y el informe de procedencia. El recorrido productivo de Analizar, Presupuestar y Entregar es el destino de un corte futuro.

## Piedras y resultado observado

| Piedra | Resultado en el laboratorio | Recomendación |
|---|---|---|
| Calibración por hoja | La primera cota fija la escala; la segunda, en otra dirección, la comprueba. Una hoja sin ambas cotas y una diferencia superior al 2 % bloquearon el pase a presupuesto. | Adaptar al contrato de escala de Analizar. El 2 % es un umbral del ensayo, pendiente de valorar por fuente. |
| Medición manual | Superficie neta con hueco, longitud y recuento en metros y unidades. El informe conserva huella SHA‑256 del PDF, hoja, escala, puntos y revisión. Pulsar la partida resalta su trazado. | Adaptar primero las tres operaciones manuales y la procedencia. |
| Control de dobles mediciones | Un solape dejó intactas las mediciones válidas. El borrador rechazado tuvo que descartarse antes de aprobar el conjunto. | Adaptar el aviso y el rechazo de solapes por alcance. Revisar casos de capas legítimamente superpuestas y tolerancias. |
| Presupuesto y plano marcado | Aprobar y aplicar alimenta partidas con cantidades manuales mediante `FloorPlanBudget`. Aplicar dos veces mantiene el importe. La recarga conserva los resultados por hoja. Los dos PDF marcados descargados se reabrieron y verificaron. | Conectar después a partidas reales de producto, con identidad de revisión, trazabilidad persistente y exportación. |
| IA y área automática | Fuera de la ejecución de este corte. | Evaluarlas después de validar la medición manual. |

| Hoja | Superficie neta | Longitud | Unidades | Subtotal neto |
|---|---:|---:|---:|---:|
| V‑01 vectorial | 11 m² | 4 m | 3 | 352,00 € |
| R‑01 rasterizada | 14 m² | 5 m | 2 | 420,00 € |

Precios sintéticos de 25 €/m², 8 €/m y 15 €/ud. El motor conserva el precio como **sin revisar**. La aprobación del ensayo recae en las mediciones. La aplicación repetida está cubierta en la misma sesión de cada hoja. La escritura concurrente se probó en Chromium local. El traslado de cantidades a un proyecto productivo queda por acreditar.

## Revisión

- [Vídeo continuo de los dos recorridos](evidence/recorrido.mp4), Chromium, 1280 × 864, H.264. Incluye la calibración, los rechazos, la aplicación, la vuelta al trazado y la descarga de ambos PDF.
- Vectorial [captura](evidence/V-01-presupuesto.png), [PDF marcado](evidence/V-01-marcado.pdf), [informe y presupuesto](evidence/V-01-mediciones.json), [solape bloqueado](evidence/V-01-solape.png).
- Rasterizado [captura](evidence/R-01-presupuesto.png), [PDF marcado](evidence/R-01-marcado.pdf), [informe y presupuesto](evidence/R-01-mediciones.json), [solape bloqueado](evidence/R-01-solape.png).
- [Comprobaciones del navegador](evidence/comprobaciones.json) y [verificación de los PDF](evidence/comprobaciones-pdf.json). Se verificó la composición visual con Poppler y la decodificación completa del vídeo con FFmpeg.

## Reproducir

Desde `labs/sculpt/opentakeoff`, con Python 3.11 o posterior:

```text
python -m pip install -r requirements.txt
python lab.py
```

Abre `http://127.0.0.1:8765`. Elige una hoja. Marca primero los extremos de la cota horizontal (4 m o 5 m) y luego la vertical (3 m). Traza el pavimento, añade la deducción por el hueco, mide el borde superior y marca cada círculo con cruz. Aprueba las mediciones, aplícalas y pulsa el concepto **Pavimento** para volver al trazado. Descarga el PDF y el JSON.

Para regenerar los planos y sus imágenes se requiere Poppler (`pdftoppm`) en PATH. Los fixtures ya están incluidos. Para repetir la grabación instala `playwright` en un directorio de dependencias aparte, hazlo disponible mediante `NODE_PATH` y ejecuta `node verify.cjs` con Chrome instalado. `RUBIK_SCULPT_EVIDENCE` permite dirigir la salida a una carpeta vacía y `RUBIK_SCULPT_URL` permite sustituir el puerto del laboratorio. Ejecuta `python verify_pdf.py <carpeta>` para comprobar los entregables. La ejecución local puede producir WEBM, que se convierte a MP4 con FFmpeg.

**Límites.** El prototipo usa una imagen renderizada del PDF con coordenadas de página y un catálogo cerrado de archivos sintéticos. La precisión acreditada corresponde a las cotas y trazados ensayados. El [expediente multipágina](EXPEDIENTE-PDF.md) amplía esa cobertura a dos escalas y un escaneado girado. Quedan por validar la carga de PDF externos, convenciones de dibujo diferentes, móvil físico, control de acceso, edición multiusuario, persistencia de producto y formatos automáticos de OpenTakeoff.
