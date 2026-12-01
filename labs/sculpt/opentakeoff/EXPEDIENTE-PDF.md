# SCULPT · Expediente PDF, revisiones y ajuste vectorial

**Dictamen del corte.** Las tres piedras nuevas están demostradas en el laboratorio de fase 2. La entrega conserva la procedencia de las cantidades al cambiar de hoja o revisión y al reabrir el presupuesto. La integración con Analizar, Presupuestar y D4 queda como siguiente corte de producto.

## Qué se puede comprobar en la interfaz

1. Seleccionar **Expediente de reforma**. El PDF tiene tres páginas y permite alternar planta baja, planta alta y detalle. La planta baja mide a 60 puntos por metro y la alta a 50. Cada hoja pide su propia calibración. El detalle se puede consultar y queda excluido del cómputo y la exportación.
2. Elegir **R1 → A-01 Planta baja**, calibrar, medir y aplicar. Desde **Pavimento** se vuelve al trazado y aparece la revisión. El ajuste a extremos vectoriales usa los trazos del PDF. El ensayo pulsó a dos píxeles de los extremos y comprobó el punto exacto guardado. Se repitió en las dos hojas con anchos de ventana distintos.
3. Cambiar a **R2**. La planta baja nueva requiere su propia medición. Cambia de 11 a 14 m² netos después de medir y aprobar. Tras recargar, volver a **R1** devuelve exactamente el mismo JSON de presupuesto, con **275,00 €** y la huella y número de la hoja de origen. Una huella de R1 presentada para exportar R2 devuelve un rechazo.
4. Seleccionar **R‑90 · Escaneado girado**. El original contiene una sola imagen y declara rotación de 90°. Se calibra y mide manualmente sobre la vista girada, con el ajuste vectorial oculto. El PDF marcado conserva la alineación con el plano y la leyenda se lee en horizontal.

| Medición aplicada | Página fuente | Superficie neta | Presupuesto sin IVA |
|---|---:|---:|---:|
| Planta baja A-01, R1 | 1 de 3 | 11 m² | 275,00 € |
| Planta alta A-02, R1 | 2 de 3 | 14 m² | 350,00 € |
| Planta baja A-01, R2 | 1 de 3 | 14 m² | 350,00 € |
| Escaneado girado R-90, R1 | 1 de 1 | 14 m² | 350,00 € |

Precio sintético de 25 €/m². Los importes son independientes por hoja y revisión. La aplicación conserva el PDF fuente completo. El anexo exporta solo la página medida e indica hoja, revisión y huella.

## Evidencia

- [Recorrido en Chromium](evidence/sheets/expediente.mp4) · [Comprobaciones del navegador](evidence/sheets/comprobaciones-hojas.json) · [Cinco PDF reabiertos y verificados](evidence/sheets/comprobaciones-pdf-hojas.json)
- [Planta baja R1](evidence/sheets/A-01-R1.pdf) · [R1 reabierta después de R2](evidence/sheets/A-01-R1-reabierta.pdf) · [Planta alta R1](evidence/sheets/A-02-R1.pdf) · [Planta baja R2](evidence/sheets/A-01-R2.pdf) · [Escaneado girado](evidence/sheets/R-90-R1.pdf)
- [Regresión compleja 30/30](evidence/sheets/regresion-compleja.json). También pasaron los dos PDF del [recorrido original](CIERRE-CORRECCIONES.md).

## Reproducir

Arranca el laboratorio siguiendo el [README](README.md). Con Chrome y Playwright disponibles ejecuta `node verify_sheets.cjs`. La variable `RUBIK_SCULPT_EVIDENCE` permite fijar un directorio para el vídeo, capturas, JSON y PDFs descargados. Ejecuta `python verify_sheet_pdfs.py <directorio>` para verificar los cinco PDF. Para regenerar solo los nuevos fixtures, usa `python make_fixtures.py --catalogue-only` con Poppler en PATH.

**Límites del corte.** Catálogo de PDFs sintéticos cerrado, asignación de hojas y revisiones predefinida, geometría vectorial limitada a extremos de trazados rectos. Se valida una rotación de 90° mediante metadatos PDF. Quedan fuera la carga libre, la comparación visual automática de revisiones, la agregación de partidas entre hojas, la persistencia del proyecto real y la publicación en Home. Al añadir una revisión se exige volver a medir sus hojas hasta disponer de una comparación que justifique cuáles pueden conservar sus mediciones.
