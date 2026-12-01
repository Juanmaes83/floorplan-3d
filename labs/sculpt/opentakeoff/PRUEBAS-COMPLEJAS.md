# SCULPT · Segunda tanda de medición PDF

Esta página conserva los resultados anteriores a la corrección. Consulta el [cierre de los tres fallos](CIERRE-CORRECCIONES.md) para ver el estado vigente. Para reproducir los resultados históricos, usa el script y la aplicación del commit `544c9846`.

**Dictamen.** El flujo de medición compleja funciona en una sola sesión. **HOLD para integrar en producto** por pérdida de un presupuesto aprobado al guardar desde otra pestaña y por doble cómputo de tramos lineales. También se confirmó un error en el límite de calibración.

Código del laboratorio probado en `897b2dfd31d05ab336c17d6416051399c5e5a5d6`. Se repitió la tanda en Chromium 157.0.8103.80 con dos contextos de navegador limpios por ejecución. El flujo complejo y la prueba de concurrencia se hicieron mediante la interfaz. Los casos geométricos y de calibración usaron el mismo endpoint local que llama la interfaz. El corte de auditoría añade pruebas y evidencias.

## Resultados

**19 PASS, 3 FAIL en dos ejecuciones.** Las comprobaciones con fallo conservan la expectativa y los valores observados en el [resultado completo](evidence/complex/resultado-complejo.json).

| Prioridad | Prueba | Lo observado | Condición de cierre |
|---|---|---|---|
| Crítica para integrar | Dos pestañas de la misma hoja | A aprueba y aplica 8 m², con 200,00 € sin IVA. B, abierta antes, guarda 7 m de longitud desde un estado anterior. Tras recargar A, desaparecen su superficie, su aprobación y su importe. | Conservar el estado confirmado y detectar o resolver el conflicto antes de sobrescribir. Verificar los dos órdenes de guardado y la reapertura. |
| Alta | Dos tramos lineales parcialmente solapados | El evaluador admite 4 m + 4 m aunque cubren solo 5 m únicos. A 8 €/m, 3 m repetidos equivaldrían a 24 € de más en la misma partida. | Mostrar el tramo compartido e impedir que la misma cantidad computable llegue dos veces a la partida. Mantener el cruce en un punto y los tramos consecutivos como casos válidos. |
| Media | Calibración en el límite documentado | Una desviación exacta del 2 % se rechaza. Los casos del 1,67 % y del 2,22 % se aceptan y rechazan respectivamente. La expresión en coma flotante da un valor ligeramente superior a 0,02 en el caso límite. | Comprobar el 2 % inclusive, un valor inmediatamente inferior y otro inmediatamente superior. |

[Antes de guardar desde B](evidence/complex/concurrencia-antes.png) · [A tras recargar](evidence/complex/concurrencia-despues.png)

## Caso complejo aprobado en una sesión

Sobre el PDF vectorial, se trazaron dos zonas sintéticas adyacentes para el ensayo. La primera es una L cóncava de 8 m² con dos deducciones de 0,25 m². La segunda mide 4 m². La polilínea mide 7 m, la diagonal del rectángulo 4 × 3 m mide 5 m y se contaron 3 elementos. Resultado total de **11,50 m², 12 m, 3 ud y 428,50 € sin IVA**. Al recargar se conservaron el importe y las mediciones. Se descargaron el JSON con procedencia y el PDF. El PDF se reabrió, su huella de origen coincide con el informe y la composición se comprobó visualmente.

[Captura del presupuesto](evidence/complex/presupuesto-complejo.png) · [PDF marcado](evidence/complex/plano-complejo-marcado.pdf) · [JSON de medición y presupuesto](evidence/complex/mediciones-complejas.json)

Pasaron además los controles de borde y vértice compartidos, solape de área, polígono autointersectado, deducciones solapadas o fuera del contorno, recuento parcialmente duplicado, cotas paralelas, puntos fuera de hoja, 24 zonas contiguas de 0,1 m² y exportación con mediciones pendientes de revisión.

## Reproducir

Arranca el laboratorio siguiendo el [README](README.md) y ejecuta `node verify_complex.cjs` desde este directorio con Chrome y Playwright disponibles. `RUBIK_SCULPT_URL` permite cambiar el puerto y `RUBIK_SCULPT_EVIDENCE` seleccionar el directorio de resultados. La salida es distinta de cero mientras haya fallos. El JSON y las capturas quedan disponibles para comparar una corrección futura.

**Pendiente de validar.** PDF de varias hojas, rotación, documentos externos con calidad variable, móvil físico y persistencia de producto. El prototipo actual solo abre sus dos fuentes sintéticas. La geometría irregular de esta tanda se trazó sobre la hoja vectorial incluida y la hoja rasterizada conserva la validación del ensayo inicial.
