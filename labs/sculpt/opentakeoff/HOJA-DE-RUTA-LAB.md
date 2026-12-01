# OpenTakeoff · Continuidad del laboratorio SCULPT

Base del laboratorio `da84baeff8fd59ee29ece760171c33c99292f202`. Implementación propia de RUBIK. La [auditoría del donante](AUDITORIA-OPEN-TAKEOFF.md) conserva la procedencia y el alcance de cada piedra.

| Orden | Capacidad | Estado y destino |
|---|---|---|
| 1 | Hojas, escala, revisión, ajuste a extremos y escaneado girado | Demostrado en el [expediente multipágina](EXPEDIENTE-PDF.md). Incorporado a la candidata productiva [#332](https://github.com/Juanmaes83/floorplan-3d/pull/332), con presupuesto y D4. La galería de hojas con asociación explícita a planta queda como mejora de interfaz. |
| 2 | Comparar revisiones y marcar mediciones afectadas | Ensayo reproducido. Destino **Analizar → Medir sobre plano PDF → Hojas → Comparar revisiones**. La alerta de Presupuestar debe conservar la cantidad y el precio aplicados hasta una confirmación profesional. |
| 3 | Notas, cotas y aclaraciones | Siguiente ensayo. Destino **Analizar**, con anexo técnico seleccionado en **D4**. |
| 4 | Rodapié neto, juntas y recetas | **Presupuestar → Pavimentos y rodapiés**, midiendo huecos y juntas verificables. Recetas reutilizables en **Mi estudio**. |
| 5 | Búsqueda, citas de acabados, símbolos | **Hojas → Buscar en el plano** y **Recuento → Buscar símbolos similares**, con confirmación profesional. |
| 6 | Desglose, capas, unión y rollos | Desglose por hoja y estancia en Presupuestar y D4, capas y unión en Hojas, despiece de rollo junto a Pavimentos. Dependen de corpus y contratos específicos. |

## Comparación de revisiones

El ensayo coteja las imágenes de dos revisiones de la misma hoja. El profesional confirma la alineación. Las diferencias de tinta se muestran por separado y se cruzan con la geometría del trazado aplicado. El informe conserva las huellas SHA‑256 del PDF y de cada imagen procesada, los parámetros y el resultado por medición.

- **A‑01 R1 → R2.** Se amplía la zona de pavimento. El trazado aplicado de 11 m² se señala para revisión. El remate de 3 m se mantiene con el estado «Sin cambio detectado en el trazado». El presupuesto previo suma 299 € sin IVA y su JSON vuelve a salir idéntico. El PDF marcado de R1 sigue disponible.
- **A‑02 R1 → R2.** Cambia el rótulo de revisión, con dibujo de planta idéntico. Las marcas quedan en la banda superior.
- **Rechazos comprobados.** Otra hoja, misma revisión, alineación sin confirmar, huella de origen incorrecta y hoja excluida.
- **Límite.** El detector señala cambios visibles en el render y proximidad al trazado. El significado de cada cambio, las cotas nuevas, el registro geométrico automático y la aceptación del nuevo importe requieren trabajo profesional. La prueba usa documentos sintéticos del catálogo. La comprobación de móvil corresponde a emulación de layout.

[Captura](evidence/revision-compare/comparar-A-01.png) · [Vídeo](evidence/revision-compare/recorrido.mp4) · [Informe de comparación](evidence/revision-compare/comparacion-A-01.json) · [Resultado de QA](evidence/revision-compare/resultado.json)

Repite con `node verify_revision_compare.cjs` y el servidor local de `lab.py`.
