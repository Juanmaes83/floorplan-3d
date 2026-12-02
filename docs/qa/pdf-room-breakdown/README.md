# Mediciones PDF por hoja y estancia · Candidata RUBIK

Rama codex/pdf-room-breakdown, sobre b3f68eccf9bc582fe0c053a2edf0cef44267beec, que contiene las marcas de revisión y el anexo selectivo. Reutiliza el flujo de PDF externo de [#332](https://github.com/Juanmaes83/floorplan-3d/pull/332) y el [ensayo del laboratorio](https://github.com/Juanmaes83/floorplan-3d/blob/0ad76ac2254c79c42a5f8acf317748a01b9eb6d0/labs/sculpt/opentakeoff/HOJA-DE-RUTA-LAB.md#cuadro-de-mediciones-por-hoja-y-estancia).

## Uso y reglas

- En **Analizar → Medir sobre plano PDF**, se puede guardar una estancia del plano activo para la medición seleccionada. La asignación queda en el proyecto, ligada al identificador de medición. La opción «Sin estancia asignada» permite quitar el vínculo. Una estancia eliminada se presenta como sin asignar.
- **Presupuestar → Mediciones PDF por hoja y estancia** y **Entregar → Dossier económico** muestran el mismo cuadro. Cada grupo identifica la revisión y hoja que justifican las partidas vigentes. Los subtotales separan m², m y unidades. El cuadro distingue la medición aplicada de la cantidad con merma que calcula Presupuestar. Las partidas de origen geométrico y los trazados aún sin aplicar quedan fuera del cuadro.
- Asociar una estancia no cambia la cantidad aplicada ni el precio. Confirmar una revisión nueva sustituye la referencia anterior de esa partida. La agrupación funciona también con partidas vigentes procedentes de revisiones distintas.
- El cuadro se incluye en el D4 impreso. Los archivos estructurados del presupuesto conservan su formato.

## Evidencia

- El recorrido asigna los 14 m² de R2, hoja 1, al dormitorio principal. La partida de remate procede de R1, hoja 2, y sigue visible como «Sin estancia asignada». La merma de 10 % del remate se conserva tras confirmar el guardado y recargar. Los metros y metros cuadrados tienen totales independientes. La partida de pavimento sigue en 350 € sin IVA.
- Chromium de escritorio y táctil a 390×844, Firefox y WebKit de Playwright en Windows. Las pruebas incluyen las comprobaciones de PDF externo, comparación, aclaraciones y anexo de los cortes anteriores.
- 108/108 unitarias del núcleo y de sus consumidores. 14/14 casos dirigidos de navegador en Chromium 1234.
- El D4 de cliente impreso en Chromium genera un PDF A4 de dos páginas. La segunda incluye ambas referencias, las unidades y la columna con merma. Se abrió y revisó la página.

[Presupuesto](presupuesto-desglosado.png) · [Dossier económico](d4-desglosado.png) · [D4 impreso](d4-desglose-impreso.pdf)

[Chromium](resultado-desktop.json) · [Móvil emulado](resultado-mobile.json) · [Firefox](resultado-firefox.json) · [WebKit](resultado-webkit.json)

## Reproducción y límites

Usar [verify.cjs](../pdf-measurements/verify.cjs) y las variables del [expediente de PDF](../pdf-measurements/README.md). La asignación es explícita y admite una estancia por medición. Un trazado común a varias estancias puede quedar sin asignar o medirse por separado. Quedan la aceptación en móvil físico y la CI sobre la base de integración efectiva.

## Continuidad de las piedras restantes

- **Rodapié neto y juntas.** Presupuestar toma hoy la suma de perímetros de estancia. El motor ya ofrece caras de muro e intervalos asociados. En el modelo de referencia sin editar, 10 de 13 estancias tenían alguna franja de borde sin asociación completa. El siguiente corte debe deducir únicamente el ancho unido de huecos a ras de suelo demostrables, indicar tramos sin resolver y comprobar límites entre acabados, huecos, tabiques cerrados, curvas y plantas. Conservar precios e historial al cambiar la cantidad.
- **Recetas.** Después del cálculo geométrico, verificar unidades, merma y redondeo por envase con materiales representativos y probar el flujo de Mi estudio a las partidas.
- **Búsqueda, citas y símbolos.** Reutilizar la extracción de texto de PDF.js para indexar el expediente por revisión y hoja, abrir la cita exacta y declarar las hojas sin capa de texto. Medir precisión y cobertura del primer símbolo con planos etiquetados, distractores y leyendas antes de aplicar unidades.
- **Capas, unión y rollos.** Las capas requieren PDF reales con grupos de contenido opcional, manteniendo el origen de la medición. La unión requiere registrar y calibrar la imagen compuesta con un punto de control independiente. Los rollos requieren cotejar anchos, márgenes y repeticiones con fichas de materiales y pedidos. El ensayo de laboratorio cubre piezas rectangulares con dirección fija.
