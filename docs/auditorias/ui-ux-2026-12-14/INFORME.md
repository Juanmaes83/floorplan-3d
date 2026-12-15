# Informe de auditoría histórica y rutas compartidas de RUBIK

14/12/2026 · borrador de revisión para Juanma. El histórico de Drive y el código de producto quedan fuera de esta entrega.

## Referencias y alcance

- C‑03 #329, merge f0e065f5, como referencia de Analizar y Presupuestar.
- Maestro #339 en d60e0bf5, matriz v1.12 y Continuidad operativa para identificar capacidades, antecedentes y límites. Las cifras de la matriz antigua no se trasladan como estado del producto actual.
- Master remoto c2022843 y candidata #376 22fc523. La Preview se revisó en Chromium a 1440×900 y 390×844, con un proyecto de 0 estancias y otro de 13 estancias.
- «Observado» significa que se vio el acceso o su condición. «Ejecutado» significa que se comprobó el resultado en una prueba. La disponibilidad de servicios, permisos y publicación real exige evidencia propia.

## Inventario operativo

| Capacidad y origen | Ruta y resultado actual | Clasificación y decisión |
| --- | --- | --- |
| Herramientas por fase · Home y E3 | Home, Mi estudio y Entregar comparten el generador de la banda, con funciones y textos definidos en studio-hero-ui. Presupuestar tiene tarjetas de trabajo propias. | Catálogo de fases y destinos desalineados. Unificar metadatos y destinos antes del diseño visual. |
| Blueprint y Despiece · E3 y BPDP | Home los llama laboratorio; Entregar P8/P9 muestran el requisito de abrir 3D y preparan el visor bajo demanda. | Etiqueta antigua, no ausencia del módulo. Enlazar la banda al destino canónico y conservar el estado 2D/3D. |
| Variantes de distribución · Home y biblioteca | Home Reformas → Alternativas abre Proyectos locales. T2 conserva su comparación. | Ruta vigente de variantes genéricas. Nombrarla como distribución y añadir la entrada específica de Reforma A/B/C. |
| A/B/C y comparación de revisiones · B5/B6 | P5 → Material board → Alternativas de reforma → Comparar revisiones guardadas. Se requieren revisiones capturadas. | Acceso anidado. Exponerlo como tarea profesional, con estado inicial y vinculación a la revisión. |
| Superficies · C‑03/D1 | Analizar → Revisar superficies, Presupuestar → Consultar superficies, Entregar → Ficha de superficies. | Accesible desde las tres áreas. Mantener el generador único y el contexto de medición. |
| Estancias y pavimentos · C‑03 | Analizar → Estancias y pavimentos abre las propiedades; el cuadro de cantidades se abre en Presupuestar. | Dos vistas complementarias. Hacer visible cuál sirve para revisar geometría y cuál para preparar partidas. |
| Calibración · importación F1/F2 | Analizar → Abrir herramientas de calibración. La medición confirmada exige una dimensión conocida. | Acceso vigente; conservar estados al importar y separar escala estimada y confirmada. |
| Comprobaciones de plano · C‑03 | Analizar → Comprobar el plano. Avisa sobre puertas, alturas y emplazamiento según datos. | Acceso y recorrido verificados en escritorio y móvil. Mantenerlo visible. |
| Orientación y sol · C‑03 | Analizar → Configurar orientación, Ver estudio solar, Sol directo por estancia e informe de orientación y emplazamiento. | Cuatro accesos observados. Identificar cuándo falta norte, ubicación o modelo. |
| Territorio · C‑03/C04 | Analizar → Configurar emplazamiento. Parcela, ortofoto, relieve y colocación dependen del proyecto y la sesión. | Acceso observable en el vacío y ejemplo. Preservar origen y estados. |
| Exterior, fachada, petos y cubierta · C‑03 | Analizar → Revisar exterior 3D, Revisar petos y propiedades, Marcar revisión completada. Imagen de fachada en Entregar R1. | El exterior se revisa en Analizar y la imagen se prepara en Entregar. Mantener explícita la diferencia. |
| PDF y OpenTakeoff · #332–#334 | Analizar → Medir sobre plano PDF; origen y desglose en Presupuestar → Abrir presupuesto; desglose en D4. | Cadena existente y acceso anidado. La verificación del PDF impreso figura aparte en pruebas. |
| Cantidades · C‑03/C1 | Presupuestar → Ver cantidades. Superficies, pavimentos, muros, puertas/ventanas, pasos y mobiliario. | Acceso directo. Mantener sus estados y la exportación vigente. |
| Partidas, revisión y fuentes · C‑03/C02 | Presupuestar → Abrir presupuesto y Buscar precios de referencia; presupuesto preparado llega a S1/D4. | Accesos vigentes. BCCA/BC3 local aportado por el profesional, con precio y procedencia por revisar. |
| Plan de obra y evolución · C‑03/P4 | Presupuestar y Entregar ofrecen acceso a plan. P4 consume tareas y revisiones. | Estados vacío, borrador y revisado comprobados. Mantener la diferencia entre previsión y ejecución. |
| Visita e inventario · #363–#365 | Home de Reformas y Analizar → Revisar visita. Entregar ofrece el informe de visita en el catálogo, con el acceso también asociado a D1. | Acceso compartido. Confirmar con claridad estado vacío, evidencias privadas y salida PDF. |
| Solicitud de oferta · Bloque A | Presupuestar añade la acción solo si hay visita guardada. En ambos proyectos nuevos la Preview presenta cinco accesos y la solicitud queda fuera. | Visibilidad condicional. Mostrar la entrada con indicación de crear o revisar visita. Los requisitos del PDF comprobado siguen vigentes. |
| Zonas y acabados · B1/B2 | Nota de visita y P5 → Productos por zona 3D. El selector presenta superficies y elementos del modelo con sus límites. | Anidado. Enlazar desde la tarea de revisar y elegir acabados. |
| Partida y ficha comercial por zona · B3/B4 | Inspector de Productos por zona → Revisar partida y Ficha de fabricante y oferta, con variante real vinculada. | Anidado y condicionado. Dar acceso contextual desde Presupuestar conservando un único presupuesto. |
| Paleta y 360° · P5/B7 | P5 lleva al tablero, paleta y comparación del proyecto; salón de ejemplo independiente. Render también ofrece su propia entrada al comparador compartido. | Capacidad compartida. Distinguir demo, proyecto y vista guardada. |
| R1, P1/P2/P3 y P11/P13 · AE | Preparar imágenes, presentar, visitar, gestos y ejemplo de chalet. P2 y R1 funcionan por intenciones distintas. | Accesos y condiciones presentes. No duplicar comparadores ni confundir ejemplo, ensayo y salida. |
| Documentación de cliente · D1–D5 | Ficha, lámina, dossier, dossier económico y preparación de entregables. D4 requiere presupuesto. | Cinco tarjetas observadas. Priorizar resultado y requisitos frente a códigos. |
| Historia y versiones · P10/T2/S2 | Historia del cambio, comparar distribuciones y observaciones son funciones distintas; B6 compara revisiones A/B/C de reforma. | Mantener entradas diferenciadas por intención y revisión. |
| Entrega de revisión · B8/P7 | Con una familia A/B/C aparece Entregar revisión de reforma. El archivo HTML y retorno por JSON se ejecutaron en escritorio y móvil. | Condicionado. Mostrar el recorrido con estado de preparación visible, diferenciar archivo, enlace y preferencia. |
| Película y Blender · P12/T1 | P12 prepara el efecto o ejemplo. T1 prepara escena cuando hay vista 3D. El MP4 real tiene evidencia de piloto local. | No acreditar generación alojada para clientes. Conservar visible el estado del piloto. |
| Firma, publicación y enlace · P6/P7 | Marca y firma se configuran en Mi estudio. La publicación y su acceso real tienen permisos y comprobaciones propios. | Accesos presentes; fuera de la comprobación de envío real de esta auditoría. |

## Resultado y orden de decisión

1. Cerrar primero las discrepancias de descubribilidad probadas: destinos de Blueprint/Despiece, variantes frente a A/B/C y solicitud de oferta. Revisar además B8 sin revisiones y los saltos a B3/B4.
2. Mantener las rutas de Analizar y Presupuestar que sobreviven a C‑03. El diff de código desde la fusión de C‑03 no muestra archivos de aplicación eliminados en js, css o index.html. El contraste de identificadores tampoco encontró bajas entre las 11 rutas del núcleo C‑03 de Analizar y las 3 del núcleo de Presupuestar. Este recuento cubre las funciones principales de ese archivo. La evidencia de cada comportamiento se indica por separado.
3. Tras aprobar el mapa de entradas, llevar a revisión jerarquía vino, Hero, banda compartida y catálogo de Entregar por intención. La grabación física móvil y el servicio real Blender conservan sus propios cierres.
4. Antes de implementar, confirmar en la revisión los pendientes de impresión física/entorno, paso por 3D para P8/P9, datos comerciales/territoriales reales y entregas externas. Los estados de preparación se conservarán cuando falten datos o permisos.

## Evidencia del corte

- 9/9 pruebas históricas de C‑03 y §5.3 ejecutadas localmente sobre 22fc523.
- 28/29 en la ampliación Home, Entregar, espacio profesional, cantidades y PDF. La primera pasada PDF llegó al paso de impresión y Chromium devolvió Page is already being printed.
- 5/5 AE de Entregar contra la Preview de la candidata, más el inventario de cuatro sesiones en preview-rutas.json. Son comprobaciones automáticas con Chromium y móvil emulado.
- 4/4 en la repetición de visita, B2 y entrega B8. Los resultados privados reales y la grabación en dispositivo físico quedan fuera de la evidencia de este corte.
- No se ha ejecutado cada documento, vídeo o servicio del catálogo en todas las combinaciones posibles. El inventario indica dónde la evidencia es de ruta o de código y dónde la prueba produjo un resultado.

### Repetición de impresión PDF

El reintento aislado con Chromium headless instalado y ruta de ejecutable explícita pasó 1/1. Incluyó impresión del desglose D4 y descarga del plano marcado. El primer fallo de protocolo se mantiene en el registro, junto con un intento intermedio que carecía del ejecutable por defecto. Evidencia en prueba-pdf-headless.txt.

### Blueprint y Despiece en la Preview

Cuatro aperturas verificadas, ambos visores a 1440 y 390 px. En 2D las fichas P8 y P9 muestran «Abrir la vista 3D». Tras usar esa acción aparecen «Abrir Blueprint» y «Abrir Despiece» y se abre el visor con el proyecto activo. Evidencia en preview-visores-final.json. El requisito contextual funciona y debe mantenerse al corregir la entrada desactualizada de la banda de fases.

## Primer corte aprobado

La banda de fases lleva Blueprint y Despiece a P8 y P9, con el requisito 3D gestionado en su ficha. El recorrido Reformas abre directamente A/B/C en Material board y conserva la comparación de distribuciones como acción propia. Presupuestar ofrece Solicitar oferta desde el inicio y la visita guía la creación del inventario cuando está vacío.

El primer ajuste visual aplica el vino de Perla a la acción principal de bienvenida, la visita y las demostraciones. Las tarjetas del Hero usan el mismo color al pasar el cursor, recibir foco o pulsar. La regresión dirigida pasó 5/5, con Home y solicitud de oferta en escritorio y móvil emulado y la prueba de selección B2 que distingue el marcador de superficie de los marcadores de mobiliario. La sincronización del informe con Drive queda pendiente por respuesta 404 del conector.

Presupuestar abre el selector existente de partidas y fichas por zona. P7 muestra el acceso a la entrega de reforma desde el inicio. Si faltan revisiones, ofrece preparar alternativas en Material board y deshabilita el selector y la importación. Las pruebas de B8 y de solicitud de oferta pasaron en escritorio y móvil emulado.
