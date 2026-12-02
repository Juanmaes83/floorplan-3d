# Comparar revisiones de PDF · Candidata RUBIK

Rama de producto `codex/pdf-revision-compare`. Base exacta `b5a04a3b61b318e7f935afbabcd56452f4fca239` de la [PR #332](https://github.com/Juanmaes83/floorplan-3d/pull/332). Sigue al [ensayo de laboratorio](https://github.com/Juanmaes83/floorplan-3d/blob/0ad76ac2254c79c42a5f8acf317748a01b9eb6d0/labs/sculpt/opentakeoff/HOJA-DE-RUTA-LAB.md#comparaci%C3%B3n-de-revisiones). La operación se ejecuta en el navegador con PDF.js y el guardado del proyecto de RUBIK.

## Recorrido

1. En **Analizar → Medir sobre plano PDF**, adjuntar dos revisiones y aplicar a presupuesto una medición de la hoja anterior.
2. En **Comparar revisiones**, seleccionar la hoja de cada archivo y comprobar que presentan la misma planta alineada. Los controles de ampliación permiten examinar ambas hojas. La revisión de destino debe ser posterior.
3. Detectar cambios. Rosa marca tinta retirada y verde, añadida. El resultado señala las mediciones aplicadas cuyo trazado toca un cambio visible. Guardar la comparación para conservar el aviso al volver a **Presupuestar**.
4. La partida mantiene su cantidad, precio, revisión económica y enlace a la hoja que justificó el importe. Cuando se confirma una medición nueva para esa partida, el aviso de la medición anterior deja de mostrarse. El informe de comparación guardado conserva las dos huellas, la página de cada origen y los identificadores de medición afectados.

[Comparación en escritorio](comparacion-escritorio.png) · [Móvil emulado](comparacion-movil-emulado.png) · [Aviso al recargar](aviso-tras-recargar.png)

## Pruebas y estado

- **A‑01**. R1 de 11 m² a 25 €/m² sigue en 275 € sin IVA tras detectar, guardar y recargar. El aviso apunta a R2, hoja 1. La aplicación explícita del nuevo trazado lleva la partida a 14 m² y 350 € sin IVA, conserva el precio, deja su revisión pendiente y retira el aviso anterior. D4 abre R2, hoja 1.
- **A‑02**. Un cambio en el rótulo deja sin aviso la longitud aplicada en la zona de planta.
- Misma revisión y hojas con diferente encuadre o rotación bloquean la comparación. Se prueba el guardado por separado del cálculo y se conserva la protección anterior frente a pestañas obsoletas.
- **105/105** unitarias del núcleo y de sus consumidores, y **12/12** de navegador en el recorrido CI, Presupuesto e idioma (Chromium 1234). El recorrido ampliado pasó con sesión F0.2b en [Chromium de escritorio](resultado-desktop.json), [Chromium táctil 390×844](resultado-mobile.json), [Firefox](resultado-firefox.json) y [WebKit](resultado-webkit.json), en Windows. Reproducir con el [verificador existente](../pdf-measurements/verify.cjs) y las variables del [expediente de PDF](../pdf-measurements/README.md).
- **#332**. El reintento de [UX‑08](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46768571781) pasó sobre el mismo SHA. Cinco repeticiones dirigidas en Windows pasaron en master `6f1794dd` y cinco en la candidata. La PR tiene 97 checks correctos y uno omitido, y mantiene su proceso de revisión separado.

## Límites de aceptación

La comparación detecta diferencias de tinta visible. El profesional confirma la correspondencia y la alineación. Las diferencias de encuadre, unidad PDF o rotación se muestran como incompatibles. Los cambios de dibujo requieren que el profesional vuelva a calibrar y medir cuando corresponda. En escaneados con pequeñas diferencias de registro el detector puede señalar ruido. El resultado «Sin cambio detectado» describe lo observado, sin certificar la equivalencia geométrica.

Los PDF de prueba son expedientes sintéticos adjuntados desde disco. Quedan la aceptación con expedientes de obra representativos, el contraste en móvil físico y la CI de esta candidata tras integrar la #332. Las notas y aclaraciones con anexo y el desglose por hojas continúan como corte propio.
