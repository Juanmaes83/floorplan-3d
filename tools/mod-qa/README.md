# MOD · precisión y navegación

> **Actualización del 29/12/2026** · Punto de entrada vigente: [HANDOFF-2026-12-29](HANDOFF-2026-12-29.md). Los registros de abajo conservan el estado de su fecha.


> **Actualización del 22/12/2026** · Consulta el [estado contrastado con el código](CIERRE-13.md) y las [tareas de continuidad](CLAUDE-CONTINUIDAD.md). Los registros anteriores conservan el estado de su fecha.


Base #378 cebcc2dbfc8e9b47c1fa644469872cabff0481e9. Rama codex/mod-01-04. Primera implementación 228d166e5822532fac0bd641f36d2bab46956be8. PR borrador #381. Juanma conserva la aceptación visual.

## Referencia y diferencias

MOD-00 registró en Chrome autenticado cuatro tramos entre ejes en Modelizer. Las medidas útiles se ensayan aparte. REA CLI 6.8.0 sobre RUBIK local, escenario rea.json con perfil temporal, observó Home → ejemplo → Dibujar muro (ev_7bc2b188b8f07a1370b9a8890846fb0a592335b7a1556322aaa477ad9dcddf2d). Las dos acciones idénticas del hero y pie requieren distinguir la entrada por su descripción accesible. Las demás observaciones proceden de Playwright en Chromium.

| Corte | Antes → candidato | Comprobación y límites |
|---|---|---|
|01|Dos puntos por muro → cadena opcional, referencia lateral, ancho, Tab, perpendicular, tramo numérico y oferta de estancia|wall.cjs comprueba interior 4 × 3 m, 120 mm en ambos sentidos, deshacer y rehacer. Pendiente certificar huecos tras reespesor, encuentros oblicuos y presupuesto tras reapertura.|
|02|Al cambiar de nivel se perdía la selección → memoria de sesión por proyecto, planta y vista sobre el historial existente. Selector móvil junto a pestañas|building.browser cubre tres tamaños. Falta certificar selección múltiple, borradores y fallo de persistencia.|
|03|Solo agregados → Presupuestar → Ver cantidades → Todas las paredes o tramos de una estancia. La selección se hace por ID de muro. El CSV filtrado respeta el subconjunto|eight.cjs importa ocho muros propios, 32,89 m × 3 m. 8 → 5 → 8, 98,67 m², total intacto. Falta agrupación por partida y puente de asignación de catálogo y acabados con confirmación.|
|04|Vista completa → Diseñar → Escena 3D → Sección. X horizontal del plano, Y altura, Z profundidad. Invertir cambia el semiespacio visible. El plano solo se aplica al render interactivo|record.cjs compara píxeles de canvas y estado del proyecto. NAV3D detectó interferencia sobre el minimapa, corregida cerrando sección en paseo. Pendiente certificar impactos ocultos, sombras y todos los modelos externos.|

## Reproducción

Con Playwright y Chromium disponibles y CHROME apuntando al ejecutable para las suites del repositorio, servir la raíz local en 127.0.0.1:8147. Usar proyectos sintéticos. Ejecutar desde la raíz.

~~~sh
rea capture-browser-scenario tools/mod-qa/rea.json --format json
node tools/mod-qa/wall.cjs
node tools/mod-qa/eight.cjs
node tools/mod-qa/record.cjs candidate
node --test --test-concurrency=2 tests/tracing.test.cjs tests/building.test.cjs tests/quantity-core.test.cjs tests/quantity-schedule.test.cjs tests/quantity-schedule.browser.test.cjs tests/building.browser.test.cjs tests/ent-g7-correcciones.browser.test.cjs tests/project-first.browser.test.cjs tests/nav3d.browser.test.cjs
~~~

El argumento base del grabador permite medir el mismo inicio con un servidor sobre #378. Salidas locales en output/mod. 1440 × 900 y táctil emulado 390 × 844 y 844 × 390. Las grabaciones documentan el recorrido de escena y cantidades. Los ensayos de muros son independientes. Revisar además en dispositivo físico. No hay migración de esquema. Para revertir, retirar los commits del corte en orden inverso en una rama de prueba. No revertir #378.

## Correcciones tras la CI de 6d25751

- La barra de precisión cubría el primer punto del ensayo transversal (70 muros en lugar de 71). Se limita su ancho y se agrupan los controles. Se reprodujo el fallo y después pasaron los tres recorridos de consolidacion-transversal.browser.test.cjs sin cambiar sus aserciones.
- En la visita de cliente a 844 × 390 el selector XYZ interfería con Empezar aquí. El control se limita al editor y los campos plegados dejan de ocupar la zona táctil. Ver nav3d-empezar-aqui.browser.test.cjs.
- wall.cjs incluye ida y vuelta a la escena antes de completar la cadena. eight.cjs verifica filtrado por partida (197,34 m² para pintura y 98,67 m² para tabique) y el ID del quinto muro al abrir acabados. Los accesos a catálogo y presupuesto usan los flujos existentes sin insertar partidas automáticamente.
- Las grabaciones originales de 6d25751 son antecedentes. No acreditan la validación visual de estas correcciones ni las pruebas en dispositivos físicos.

## LOOP · 17 diciembre, segunda pasada sobre 421e96d

Ejecutar desde la raíz con servidor en 127.0.0.1:8147 y Playwright en NODE_PATH. Alcance comprobado en Chromium:

- MOD-01 geometry.cjs comprueba en el núcleo una T oblicua, cambio de espesor 120 a 240 mm, 15 m² menos 0,62 m² de hueco. Reimportación y recarga conservan la geometría y el presupuesto. No reproduce el arrastre manual de cada encuentro.
- MOD-02 levels.cjs simula fallo de guardado y comprueba tres muros seleccionados, aislamiento y recuperación por planta a 1440, 390 y 844. La selección es de sesión.
- MOD-03 eight.cjs comprueba acceso confirmado al catálogo, foco de la partida partition-new y regreso a los acabados del muro correcto. No asigna precios ni compra productos.
- MOD-04 record.cjs shadow generó 18 nuevas vistas. Se desactiva la sombra dinámica solo durante el render seccionado. pick.cjs exige la cámara original tras el corte. external.cjs carga el GLB SOLVINDEN y compara los dos sentidos de cada eje. Es una muestra, no certifica el universo de GLB.
- No se ha certificado hardware móvil, despliegue ni asignación comercial completa.

## MOD-03 · Tarifas locales

Presupuestar → Ver cantidades → Pintura o Tabiquería → Revisar partida → Precio de catálogo. Muestra fichas de revestimientos del estudio activo en m² con moneda compatible, precio positivo, fecha y fuente. La tarifa se copia como precio manual de toda la partida, mantiene impuestos y merma, incluye SKU, variante y revisión en la fuente y exige revisión independiente. No vincula automáticamente las futuras revisiones del proveedor. Demolición no tiene familia de servicios equivalente en este catálogo.

eight.cjs prueba en Chromium tres tamaños, descarta una encimera con la misma unidad, cancela, confirma 32 €/m² para 98,67 m² y comprueba la recarga. 67 regresiones del núcleo, catálogo y CAT04 antes del filtro final de familia. Sin ofertas ni compra.

## CI contract 50007208266 · Nuance Live

Dos fallos de simulador. En escritorio se leía la última respuesta inmediatamente al mostrar el rechazo. Ahora se exige la respuesta del call_id exacto antes de validar el error, conservando el control de proyecto intacto. En móvil el inicio agotó 20 s en CI. No se reprodujo en las dos ejecuciones locales de Chromium, una previa y otra posterior al cambio, ambas 3/3. No se amplió el límite de inicio ni se activó un proveedor. Pendiente el resultado de la nueva CI.
