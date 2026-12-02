# Rodapié neto, juntas y recetas · Candidata RUBIK

Rama codex/finish-takeoff sobre b5a04a3b61b318e7f935afbabcd56452f4fca239 ([#332](https://github.com/Juanmaes83/floorplan-3d/pull/332)), que aporta el guardado con revisión y comprobación de la biblioteca actual. El cálculo usa la geometría y autoridades de RUBIK. Continúa el [ensayo SCULPT](https://github.com/Juanmaes83/floorplan-3d/blob/0ad76ac2254c79c42a5f8acf317748a01b9eb6d0/labs/sculpt/opentakeoff/HOJA-DE-RUTA-LAB.md#rodapi%C3%A9s-juntas-y-recetas).

## Recorrido

1. **Presupuestar → Abrir presupuesto → Mediciones de acabados**. Revisar perímetro bruto, descuentos, bordes sin resolver y alcance por estancia. Se restan las uniones de huecos a ras de suelo y encuentros abiertos acreditados. Se cuentan juntas entre materiales distintos en pasos con las dos caras asociadas o en bordes compartidos sin muro en pie.
2. **Aplicar rodapié neto** sustituye la cantidad de la partida existente. Conserva su precio, fuente, merma e IVA. La revisión de precio se invalida si cambia la cantidad. **Aplicar juntas** incorpora una partida propia. Las dos decisiones tienen vuelta atrás. Si la geometría deja de sostener una cantidad aplicada, conserva la partida y el precio con la cantidad pendiente. Una medición PDF que ya justifica la partida conserva su prioridad.
3. **Mi estudio → Recetas de consumos**. Guardar nombre, unidad, consumo por m², merma y contenido por envase. Desde **Mediciones de acabados**, elegir la receta y un material del proyecto. Revisar superficie, consumo, merma, envases y compra efectiva. Aplicar la compra al presupuesto como unidades de envase. El precio se introduce por envase.
4. La aplicación guarda la receta vigente en el proyecto. Editar el catálogo de Mi estudio no cambia presupuestos aplicados. Reaplicar al mismo material y formato conserva el precio. Cambiar unidad o capacidad de envase produce una partida con precio pendiente. El redondeo de compra se hace después de aplicar la merma de la receta, y la partida de envases entra con merma de presupuesto de 0 %.

## Comprobaciones

- Modelo de referencia abierto en RUBIK. Presupuesto conserva su perímetro bruto y bloquea la adopción de neto y juntas cuando quedan bordes sin verificar.
- Proyecto RUBIK sintético importado. Dos estancias, dos acabados, una ventana alta, un paso exterior y un umbral interior. **26,40 m brutos − 3,30 m = 23,10 m netos** y **1,20 m de junta**. Un hueco interior solapado, el tabique cerrado, el encuentro sin tabique, el mismo acabado y el solape entre estancias se contrastan en unitarias.
- **10,64 m²** de baldosa, **4,5 kg/m²** y **10 %** de merma. **47,88 kg** base, **52,668 kg** requeridos y **tres sacos de 25 kg**, 75 kg comprados. A 16 € por saco, la partida da **48 € sin IVA**. Al recargar se conservan cantidades, precio y procedencia. El D4 de cliente muestra el envase y su informe JSON conserva receta y cálculo.
- **138/138 unitarias** de acabados y sus consumidores. **19/19** pruebas de navegador sobre Chromium 1234, incluyendo BC3, D4 y PDF externo. El recorrido dirigido pasó en Chromium escritorio y táctil a 390×844, Firefox y WebKit de Playwright en Windows, con sesión F0.2b. El recorrido está registrado en el shard de CI de acabados.

[Referencia con bordes pendientes](referencia-incompleta.png) · [Cálculo y receta](acabados-y-receta.png) · [Móvil emulado](receta-movil-emulado.png) · [Compra en Presupuestar](compra-en-presupuesto.png)

[Chromium](resultado-desktop.json) · [Táctil](resultado-mobile.json) · [Firefox](resultado-firefox.json) · [WebKit](resultado-webkit.json)

## Reproducción y aceptación

Ejecutar node --test tests/finish-takeoff.test.cjs tests/finish-takeoff.browser.test.cjs. El recorrido acepta CHROME, FINISH_BROWSER=firefox o webkit, FINISH_MOBILE=1 para Chromium táctil y FINISH_EVIDENCE para guardar las capturas.

El cálculo usa el modelo de muros rectos y polígonos nativos del proyecto o planta activa. En geometrías donde la asociación del borde sea ambigua o incompleta, RUBIK muestra el subtotal verificado y conserva la decisión económica. Las recetas se guardan en este navegador. Quedan la aceptación en un móvil físico y la CI sobre la base de integración efectiva. Esta candidata se publica separada de las ampliaciones de revisión y desglose de PDF.
