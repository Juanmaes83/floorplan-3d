# AI for Architecture frente a RUBIK

**4 de diciembre de 2026.** Auditoría de la demo de LandSpace Architecture y de su biblioteca gratuita. Contraste de código sobre `master@133c3a092af04a69e9b01a1f54c5224fe3e66707`. El documento recoge ideas para SCULPT y diez prompts de trabajo redactados para RUBIK.

**Actualización con la grabación aportada.** Se revisaron las 14 fichas gratuitas. Dos ejemplos de foto a maqueta comparten un prompt y la ficha de Illustrator tiene dos. La tabla «Decisión por ficha» recoge el contraste con RUBIK.

## Qué ofrecen y cómo lo explican

El vídeo presenta un catálogo para arquitectos, paisajistas y urbanistas. El recorrido comercial empieza por enseñar en segundos qué se obtiene. Después muestra la entrada, la imagen generada y el texto que se usa en el modelo. El catálogo organiza las fichas por tarea y permite comparar con un deslizador; algunas enseñan el mismo caso con Nano Banana y ChatGPT. Las demostraciones interactivas, los tutoriales, las reseñas y las muestras gratuitas conducen a una membresía para el catálogo completo y las descargas de skills. [Vídeo](https://www.youtube.com/watch?v=SYYc3Ukzm7E) · [Biblioteca gratuita](https://aiforarchitecture.app/free/) · [Galería antes/después](https://aiforarchitecture.app/before-after/)

| Momento | Qué muestra | Aplicación en RUBIK |
| --- | --- | --- |
| [0:00](https://www.youtube.com/watch?v=SYYc3Ukzm7E&t=0s) | Arranca con una visita, mapas y resultados visuales. | En el recorrido profesional, poner el resultado delante de la explicación. Priorizar una escena real de RUBIK con revisión identificada. |
| [0:35](https://www.youtube.com/watch?v=SYYc3Ukzm7E&t=35s) · [1:02](https://www.youtube.com/watch?v=SYYc3Ukzm7E&t=62s) | Salta de la portada a las tarjetas, los ejemplos y la elección de una receta. | En Render por estancia, mostrar para qué sirve la receta en la tarjeta de la vista, con un ejemplo de dos imágenes y la edición permitida. |
| [1:20](https://www.youtube.com/watch?v=SYYc3Ukzm7E&t=80s) | Recorre renders, estilos, paso entre dibujos y vistas, materiales, mapas y láminas. | Seleccionar por trabajo del profesional. Aprovechar las entradas existentes de Render, Estudio de imágenes, Materiales, Blueprint y Territorio. |
| [2:05](https://www.youtube.com/watch?v=SYYc3Ukzm7E&t=125s) · [2:16](https://www.youtube.com/watch?v=SYYc3Ukzm7E&t=136s) | Enseña diagramas que se animan, mapas con capas y una visita. | La idea útil del mapa es poder decidir qué capas se ven y obtener un vector editable. La visita, los diagramas y los efectos de película encajan sobre las escenas y el modelo que RUBIK ya tiene. [Demos y explicación](https://aiforarchitecture.app/skills/) |
| [2:33](https://www.youtube.com/watch?v=SYYc3Ukzm7E&t=153s) · [2:56](https://www.youtube.com/watch?v=SYYc3Ukzm7E&t=176s) | Enseña qué se puede probar y después presenta la membresía. | Hacer visible qué salida puede preparar el profesional y cómo se ve en un caso real. Se puede aprender de la demostración sin adoptar su modelo de venta. |

### Alcance de las fuentes

Revisé los capítulos y la descripción oficial de YouTube y las planchas de fotogramas de su reproductor para los 3:37. La transcripción completa no estuvo disponible en la consulta. La página gratuita anuncia 14 ejemplos. La vista pública muestra los ejemplos y pide un correo para desbloquear el texto. En la primera revisión pude leer dos recetas visibles, la de foto a apariencia de maqueta (repetida en dos fichas) y la de mapa circular ilustrado. Para el resto usé los ejemplos y las guías públicas. La grabación aportada después permite evaluar las 14 fichas, con un fragmento de Architecture Concept fuera de cuadro. Los textos de trabajo de abajo son adaptaciones propias. Cada enlace permite consultar la receta de origen en su ficha.

Ejemplos breves del texto visible: «Use a 45-degree top-down perspective» y «Ratio 3:4». El primero fija la lectura del volumen. El segundo define una salida editorial. El propio ejemplo de foto remite a un servicio de imagen a 3D para obtener una malla descargable. La imagen de maqueta, por sí sola, no aporta escala ni geometría verificadas. [Foto a maqueta](https://aiforarchitecture.app/2d-to-3d/photo-to-3d-building-model/) · [Nano Banana Mapping](https://aiforarchitecture.app/diagrams-and-mapping/mapping/)

## Decisión por módulo

| Referencia | Qué aporta respecto a RUBIK | Dónde encaja |
| --- | --- | --- |
| **Fotografía con luz nublada y reestilizado** | La paleta, las condiciones de luz y el aspecto fotográfico se pueden probar con la misma cámara. RUBIK ya tiene seis estilos y comparación desde una vista o estancia vinculada a la revisión. Probar primero luz difusa con acabados existentes, y después recetas para salón y dormitorio con un objetivo explícito por estancia. | **Primera prueba.** Render por estancia, catálogo canónico de estilos y prompt del servidor. [Estilos](https://aiforarchitecture.app/rendering-editing/rendering-style/) · [Guía](https://aiforarchitecture.app/guides/change-rendering-style-with-ai/) · [Catálogo RUBIK](../../js/render-styles.js) · [Render por estancia](../../js/render-flow-ui.js) · [Contrato de render](../../api/render.js) |
| **Foto, boceto y cambio de material** | El formato entrada → resultado ayuda a explicar qué se está transformando. En Estudio de imágenes ya hay seis recetas versionadas, máscara, elementos a preservar, referencias de catálogo y revisión de fidelidad. La mejora es presentar esos controles de forma legible y sumar un caso de zona concreto. | **Primera prueba.** Reutilizar la receta de acabado y la ficha de revisión. La exportación de una vista del modelo y la propuesta sobre foto o boceto tienen entradas y trazabilidad distintas. [Sketch to Image](https://aiforarchitecture.app/rendering/sketch-to-image/) · [Estudio de imágenes](../cat-ia/03-estudio-imagenes-v1.md) · [Motor de recetas](../../js/visual-reform-core.js) |
| **Moodboard de referencia y lámina editorial** | La biblioteca extrae paletas de una imagen y propone composiciones. RUBIK ya tiene un panel de materiales calculado desde el proyecto. Interesa incorporar una propuesta de paleta revisable a partir de una referencia o recomendar la jerarquía de una lámina usando activos existentes. | **Segunda prueba.** Materiales de Entregar y lámina. Cada muestra de inspiración conserva su procedencia y pasa por decisión del profesional antes de vincularla a un material. [Moodboard](https://aiforarchitecture.app/moodboard/image-to-material-moodboard/) · [Láminas](https://aiforarchitecture.app/presentation-boards/presentation-board/) · [Materiales RUBIK](../../js/moodboard-core.js) |
| **Jardín, implantación y mapa** | Cambiar ambiente o vegetación dentro de una zona es útil para chalet y comercio con terraza. La representación cartográfica gana cuando el usuario separa capas y puede editar el resultado. RUBIK ya tiene procedencia y reglas de exportación del emplazamiento. | **Corte posterior de exterior/Territorio.** Las plantas, límites y capas proceden del profesional o de fuentes verificables. Las pruebas usan geometría sintética o autorizada. [Plantación](https://aiforarchitecture.app/landscape-design/planting/) · [Croquis a implantación](https://aiforarchitecture.app/landscape-and-site-plan/sketch-to-urban-plan/) · [Mapa por capas](https://aiforarchitecture.app/skills/) · [Territorio RUBIK](../../js/territory-export-policy.js) |
| **Dibujo vectorial, alzado y maqueta fotográfica** | Los ejemplos son prácticos para ilustrar un render o una fachada sin modelo. RUBIK ya obtiene alzado y sección de su geometría, y Blueprint genera la salida técnica. Una IA puede aportar un tratamiento gráfico o ayudar a revisar un vector, bajo control de escala y puntos de anclaje. | **Laboratorio** para ilustración o exportación gráfica, con SVG por capas como posible salida interoperable. Las cotas y la geometría tienen como autoridad el modelo. [Render a Illustrator](https://aiforarchitecture.app/rendering-to-illustrator/rendering-to-illustration/) · [Alzado a partir de imagen](https://aiforarchitecture.app/3d-to-2d/photo-to-elevation-or-cad/) · [Blueprint RUBIK](../../bpdp/README.md) |
| **Visita, animación de diagramas, concepto y prototipos** | El donante pide una dimensión, revisa el calco y lista sus supuestos. RUBIK ya tiene visita, capítulos, Dibujo vivo, P11 y películas. Vale la pena incorporar el orden de revisión o usar un prompt para preparar el guion a partir de salidas propias. | **Reutilizar la infraestructura existente.** Reservar la exploración de conceptos y Vibe Coding para una maqueta de laboratorio. [Skills](https://aiforarchitecture.app/skills/) · [Concepto](https://aiforarchitecture.app/workflow/architecture-concept/) · [Dibujo vivo RUBIK](../../js/presentation-living-drawing-core.js) · [Cinematográfico](../../js/presentation-film.js) |

## Decisión por ficha

Contraste con el código de RUBIK en `master@133c3a09`. Prioridad **1** significa que merece una prueba con datos de RUBIK. **2** significa que el patrón aporta valor a un entregable existente. **3** significa que su adopción depende de otro corte o de demanda del piloto.

| Ficha | Prioridad | Qué aporta y cómo encaja en RUBIK |
| --- | --- | --- |
| 01 · Diagram → Animation with Claude | **2 · Entregar** | Vale la pena conservar el principio de un solo modelo que se revela por etapas y cada rótulo sincronizado con su cambio. Ferrow y Dibujo vivo ya tienen sus propios recursos, cámara y grabador. El prompt sirve para preparar un guion con áreas, alturas e hitos calculados por RUBIK. Una animación inferida desde un dibujo carece de esas medidas verificadas. [Cinematográfico](../../js/presentation-film.js) · [Dibujo vivo](../../js/presentation-living-drawing-core.js) |
| 02 · Sketch to Image | **1 · Estudio de imágenes** | La receta distingue geometría, cámara, estación, luz y acabado. Es útil para que un profesional explique una idea a partir del boceto de un chalet o una reforma. Con una foto o boceto, salida «Propuesta visual» y revisión de huecos por el profesional. Con una vista calculada por RUBIK, comparar sobre la misma captura. [Estudio de imágenes](../cat-ia/03-estudio-imagenes-v1.md) |
| 03A · Line drawing | **2 · Entregar** | Un dibujo monocromo de la misma vista puede acompañar el render para explicar la estructura sin competir con el fondo. Reutilizar la cámara y la geometría del modelo para los perfiles. Blueprint ya aporta la salida técnica. [Blueprint y Despiece](../../bpdp/README.md) |
| 03B · Editable Illustrator | **3 · Interoperabilidad** | Lo rescatable es el contrato de verificación: contornos cerrados, ventanas seleccionables, capas y correspondencia con la proyección. Si el piloto pide vectores editoriales, el origen sería la geometría conocida de RUBIK, con comprobación topológica. El formato `.ai` solo se justifica con una necesidad concreta y una comprobación de apertura y edición. [Blueprint y Despiece](../../bpdp/README.md) |
| 04 · Photo to 3D Building Model, primera ficha | **3 · Ilustración** | La vista a 45° sobre fondo blanco explica bien una maqueta. Para un proyecto de RUBIK se puede conseguir con su cámara y el modelo ya editable. Desde una sola foto, el resultado sirve como referencia visual de volumen. Volumen oculto, medidas y estructura quedan indeterminados. [Render por estancia](../../js/render-flow-ui.js) |
| 05 · Photo to 3D Building Model, segunda ficha | **3 · Ilustración** | Repite la receta de 04 con otra imagen. Aporta un segundo caso para evaluar consistencia visual. La mención de dos servicios externos solo documenta lo que propone la ficha. |
| 06 · Elevation & CAD Drawings | **2 · Entregar / Blueprint** | Interesa su jerarquía, iluminación neutra y nomenclatura, aplicadas al alzado ortográfico de RUBIK. Una perspectiva sola puede ocultar un hueco, una cota o parte de la fachada. Para una foto externa, la salida tendría valor como alzado ilustrativo identificado como tal. [Blueprint y Despiece](../../bpdp/README.md) |
| 07 · Sketch to Urban Plan | **3 · Parcela / Exterior** | Interesan la lectura cenital y la jerarquía entre edificio, accesos, pavimento y vegetación. La prueba tendría sentido sobre capas existentes y separadas. Aceptación: contorno, posiciones y accesos coinciden con el origen. Las correcciones geométricas propuestas por el prompt quedan como decisiones del profesional. [Política de exportación de territorio](../../js/territory-export-policy.js) |
| 08 · Overcast architectural photography | **1 · Render** | La mejor prueba inicial. Luz difusa, reflejos moderados y color sobrio mejoran la comunicación sin pedir cambios de diseño. Aplicar a la misma cámara en un salón y en la entrada de un local, primero frente a **Natural**. Aceptar si mejora la lectura de materiales, con cámara, huecos, escala y revisión intactos. [Catálogo de estilos](../../js/render-styles.js) · [Contrato de Render](../../api/render.js) |
| 09 · Image to Material Moodboard | **1 · Materiales en Entregar** | Cubre el paso de una referencia del cliente a una paleta comentable. RUBIK ya calcula materiales del proyecto. Probar una paleta de inspiración con zona, procedencia y certeza por muestra, revisada por el profesional antes de vincularla al catálogo. Una foto permite sugerir color y textura. La identificación del material exacto requiere confirmación. [Materiales de RUBIK](../../js/moodboard-core.js) |
| 10 · Nano Banana Mapping | **3 · Territorio** | Útil como tratamiento editorial del emplazamiento, con contraste entre agua, relieve y vegetación. Conviene componer con las capas de RUBIK y preservar escala, atribución y procedencia. Las curvas de nivel o los límites que afecten al proyecto deben proceder de datos comprobados. [Política de exportación de territorio](../../js/territory-export-policy.js) |
| 11 · Planting | **2 · Estudio de imágenes / Exterior** | Es un buen encargo breve y comprobable: tres especies y un lado de la acera. Llevar a un patio de chalet o terraza comercial con una máscara de la zona indicada, vegetación aprobada por el profesional y vía de paso visible. Una selección visual queda pendiente de validación botánica y de contratación. [Motor de recetas y máscara](../../js/visual-reform-core.js) |
| 12 · Presentation Board | **2 · Entregar** | Aprovechar la composición de una lámina que reúne la vista principal, planta, alzado o sección y materiales. La entrega de un local puede combinar esos activos y una explicación de la reforma. Generar la composición con exportaciones de la misma revisión permite comprobar cada pieza y la escala de la documentación. [Blueprint y Despiece](../../bpdp/README.md) |
| 13 · Architecture Concept | **1 · Render exterior** | Buen caso de oficina y comercio en planta baja. Conserva fachada, estructura, escala y cámara y especifica qué cambiar en iluminación y acabado. Adaptar el contexto local y probar variantes sobre la misma captura. La urbanización representada necesita ajustarse a los datos del proyecto o identificarse como propuesta. [Render por estancia](../../js/render-flow-ui.js) · [Contrato de Render](../../api/render.js) |
| 14 · Archivision Studio | **3 · Laboratorio** | Interesa como patrón de selección y revisión de salidas de una misma entrada. RUBIK puede ofrecer los activos que ya genera, bajo una misma revisión, desde Entregar. Producir automáticamente siete diagramas con IA duplica salidas existentes, añade coste y puede introducir incoherencias entre planta, sección y volumen. [Blueprint y Despiece](../../bpdp/README.md) · [Estudio de imágenes](../cat-ia/03-estudio-imagenes-v1.md) |

**Primera prueba propuesta.** Empezaría con 08 frente a **Natural** sobre un salón y una fachada, 13 sobre una oficina o un comercio y 09 sobre una referencia de cliente. La 02 usaría un boceto separado para acreditar el recorrido de propuesta visual. Render de modelo conserva proyecto, planta, vista y revisión. Estudio conserva entrada y zona de edición. En ambos se compara con el original antes de aceptar. Si **Natural** ya da el mismo resultado, basta con mejorar cómo se propone el estilo y se compara la salida.

## Prompts para copiar

Sustituye los campos entre corchetes. Las recetas de imagen requieren una captura o foto de entrada. Las recetas de composición requieren los archivos o datos del profesional. Son textos para un ensayo manual. La integración de producto, si se autoriza, se haría con estilos y recetas de catálogo controlados por RUBIK.

### 1. Render de la misma vista con luz difusa

```text
Edita la Imagen 1, una captura del modelo de RUBIK, como fotografía arquitectónica tomada en un día nublado luminoso. Conserva encuadre, horizonte, perspectiva, volumen, proporciones, huecos, carpinterías, mobiliario y acabados existentes. Aplica una luz difusa, sombras suaves de contacto, balance neutro y reflejos acordes con cada material. Mantén visibles los detalles en ventanas y zonas oscuras. Respeta el formato de la Imagen 1. Devuelve una sola imagen.
```

Uso: Render por estancia, especialmente fachadas y salones con ventanas grandes. Revisión: comparar los bordes de puertas, ventanas, muros y mobiliario con la captura.

### 2. Atmósfera para una estancia o un local

```text
Edita la Imagen 1 de [estancia y uso] para una presentación de [vivienda, oficina o comercio]. Mantén la cámara, la distribución, los materiales y los elementos visibles. Ajusta la iluminación a [luz natural suave, atardecer o iluminación interior cálida]. Ilumina con prioridad [zona de lectura, mesa de trabajo o mostrador] y conserva detalle en las zonas secundarias. Usa sombras y reflejos coherentes con las luminarias y ventanas visibles en la imagen. Devuelve la vista con el mismo formato.
```

Uso: plantilla para presets de dormitorio, salón, despacho y comercio en planta baja. Probar cada ambiente también en una imagen que tenga una zona oscura y una ventana muy luminosa.

### 3. Cambio de un acabado en zona marcada

```text
Edita la Imagen 1 solo dentro de [máscara o zona marcada]. Sustituye el acabado de [suelo, pared o encimera] por el de la Imagen 2. Usa la referencia únicamente para color, textura, brillo y escala aparente. Conserva la dirección de las juntas donde estén visibles, la geometría, los huecos, las instalaciones y el mobiliario. Mantén iguales los píxeles fuera de la zona. La salida representa una propuesta visual de acabado.
```

Uso: Estudio de imágenes, a partir de la receta de acabado de catálogo. Validación con la máscara existente y revisión humana; conservar huella, referencia y decisión.

### 4. Boceto o fotografía a propuesta visual

```text
A partir de la Imagen 1, [boceto o fotografía], prepara una visualización conceptual de [uso y objetivo]. Toma las líneas y bordes visibles como referencia para forma, proporción, huecos y punto de vista. Aplica únicamente [paleta, acabados y ambiente]. Mantén en segundo plano aquello que la entrada no permite leer con claridad. Devuelve una imagen y, aparte, una lista breve de las decisiones que has supuesto.
```

Uso: presupuesto previo o conversación comercial. Cualquier decisión constructiva pasa por una revisión en el modelo y por el profesional.

### 5. Paleta de inspiración a partir de una imagen

```text
Analiza la Imagen 1 y prepara un moodboard de seis muestras como máximo. Prioriza suelo, pared, carpintería, metal, textil y acento cuando sean visibles. Para cada muestra indica nombre descriptivo, color aproximado, textura, zona de la que se deduce y confianza alta, media o baja. Enumera las superficies dudosas en «Por confirmar». Devuelve una paleta visual y una tabla separada. Usa únicamente identificadores de catálogo aportados en [lista del profesional].
```

Uso: propuesta de inspiración para acompañar el panel de materiales calculado desde el proyecto. Los acabados aprobados siguen trazándose al catálogo y revisión de RUBIK.

### 6. Vegetación en patio, jardín o terraza comercial

```text
Edita la Imagen 1 únicamente en los polígonos [zonas permitidas]. Propón [estrato bajo, medio o arbolado ligero] a partir de [lista de especies aprobadas y clima indicado]. Conserva fachada, ventanas, linderos, accesos, rampas, pavimentos y el paso libre marcado. Representa las plantas a escala coherente con la escena y orienta sombras y contacto con el suelo según la luz existente. Entrega la imagen y una relación separada de las especies utilizadas y de los datos por confirmar.
```

Uso: alternativa visual, con selección y colocación editables a cargo del profesional. Antes de entregar, validar accesibilidad, especie y tamaño real.

### 7. Lámina para explicar una propuesta al cliente

```text
Organiza los recursos adjuntos de una única revisión en una lámina [A3 apaisada o pantalla 16:9]. Da protagonismo a [vista principal]. Acompáñala con [planta, sección o alzado] y una franja de [materiales o hitos]. Conserva cada dibujo, sus cotas y su pie de origen. Usa únicamente los títulos, importes y fechas del manifiesto adjunto. Reserva espacio para la ficha de proyecto, revisión y autor. Devuelve un orden de bloques y una propuesta de composición que podamos montar con esos archivos.
```

Uso: preparar una lámina en Entregar con archivos reales de RUBIK. Comprobar las cotas por separado y generar la versión final con datos legibles y seleccionables cuando el formato lo permita.

### 8. Lectura editorial de un mapa por capas

```text
Prepara una lámina de emplazamiento a partir de la base y las capas adjuntas. Trabaja con edificios, espacio verde, agua, movilidad y contornos según disponibilidad. Conserva extensión, norte, escala y geometría de cada capa. Dentro del marco circular, distingue agua, suelo y vegetación mediante una paleta sobria. Conserva una leyenda clara y la atribución de cada fuente. Entrega una propuesta de estilo y, si las fuentes son vectoriales, una organización SVG con un grupo por capa.
```

Uso: ilustración de contexto en Analizar o Entregar, con fuentes verificables. El círculo y los colores son presentación; las referencias espaciales se derivan de los datos.

### 9. Alzado ilustrativo o limpieza de línea

```text
A partir de [alzado de RUBIK o foto frontal], prepara una ilustración de línea sobre fondo liso. Conserva silueta, ejes, huecos, niveles y relación entre elementos visibles. Separa en grupos contorno, huecos y carpinterías, y líneas secundarias. Con un SVG suministrado, reutiliza sus trazados y aplica el tratamiento solo a estilos de línea. Si la fuente es una foto, enumera los puntos sin medida o con perspectiva difícil de resolver. Entrega una imagen o un SVG revisable según el archivo de entrada.
```

Uso: ilustración editorial. Escala y cotas se verifican con Blueprint o el modelo antes de convertir la salida en documento técnico.

### 10. Guion de dibujos a maqueta por etapas

```text
Prepara el guion de una apertura de [duración] usando la planta, el alzado, la sección y la axonometría adjuntas de la misma revisión. Define cuatro momentos: lectura de los dibujos, aparición del volumen, revelado de materiales y enlace con el recorrido. Usa [esquina A y hueco B] como anclajes comunes. Para cada plano devuelve inicio, fin, salida que usa, movimiento, elemento que debe permanecer visible y rótulo breve. Deja pasajes de lectura entre rótulos y sitúa los textos dentro del margen de seguridad 16:9.
```

Uso: preparar el storyboard de una película, que RUBIK o Blender ejecutan con su modelo y cámara. Comparar desktop y móvil, comprobar el retorno de la pose y vincular cada vídeo a su proyecto y revisión.

## Primera validación que justifica implementar

1. **Render por estancia.** Usar una única vista del ejemplo y fijar proyecto, revisión, planta y encuadre. Comparar el estilo actual con luz difusa y una receta de salón. La misma captura sirve como control para cada variante. Aprobar solo si el usuario identifica qué cambió y si cámara, geometría, huecos y acabados conservados coinciden.
2. **Estudio de imágenes.** Elegir una foto sintética y un cambio de acabado con máscara. Mostrar el antes y después en la ficha existente. Pasar la medición de cambios fuera de zona y la revisión de huecos y geometría del motor. El coste y el estado del proveedor se extraen del flujo existente. Una comparación SaaS con imágenes reales necesita autorización propia.
3. **Presentación del valor.** Mostrar la tarjeta como «Vista original → propuesta» con texto breve, icono de copiar cuando corresponda y restricciones concretas. Reusar las tarjetas y el comparador existentes. Probar el acceso en escritorio y móvil antes de ampliar el catálogo.

El estado de implementación de las recetas sigue siendo de propuesta. Este corte verifica fuentes, comportamiento visible y puntos de integración del repositorio.

## De Entregar al cliente · orden 09 → 13 → 02 → 08

Corte de código comprobado en `master@133c3a092af04a69e9b01a1f54c5224fe3e66707`, con Render por estancia integrado por #342. El orden indicado por Juanma para esta propuesta sustituye al orden de la primera prueba sugerida arriba.

### Una preparación y una revisión de lo que se envía

El profesional prepara cada pieza en su herramienta de Entregar y pulsa **Añadir a la entrega** al aprobarla. La selección se ve en **D3 · Dossier del proyecto → Cliente → Revisar el dossier**, con miniatura, título, revisión y acción para quitar. La misma selección alimenta **P7 · Archivo para tu cliente** y su **Publicar enlace para el cliente**. **D5 · Entregables profesionales** conserva la descarga de piezas individuales. El cliente abre una propuesta de solo lectura y puede devolver observaciones sobre lo que vio. El recorrido 3D del cliente conserva su propia entrada y su geometría de entrega.

**En el código actual**, Material board genera su PNG local, Render permite comparar y descargar, y Estudio revisa sus propuestas. `FloorPlanDossier.compose()` compone el documento y P7 reutiliza ese mismo compositor. La sección de imágenes lee `FloorPlanProjectViews.current()`, las capturas del modelo preparadas para esa revisión. El PNG del Material board, una alternativa de Render y la salida de Estudio siguen carriles separados. Por eso el primer corte útil es añadir una selección al compositor existente y sostenerla con el resultado aprobado del primer caso. [Compositor D3](../../js/project-dossier-ui.js) · [Archivo P7](../../js/client-share-ui.js) · [Publicación del enlace](../../js/share-link-ui.js)

### 09 · Moodboard a partir de una referencia

- **Profesional.** Entregar → **P5 · Material board → Crear paleta desde una referencia**. Conserva la lectura de acabados asignados por RUBIK y añade un lugar para la referencia de cliente. La primera versión permite seleccionar muestras de una imagen local, nombrarlas y relacionar una muestra con un producto de catálogo si el profesional lo confirma. Mostrar hasta seis muestras con superficie o uso y una nota breve. Una sugerencia automática puede rellenar el borrador cuando exista autorización de IA. La muestra y su asociación siguen siendo revisables.
- **Cliente.** En D3/P7, debajo de **Imágenes del proyecto**, aparece **Materiales y acabados**. La lámina elegida distingue **Acabados del proyecto** de **Paleta propuesta** si se incluyen ambos. Lee los nombres y puede comentar «Paleta del salón». El profesional puede descargar la misma lámina en PNG desde P5. El cliente recibe la lámina escogida. La imagen de referencia se mantiene en la preparación por defecto.
- **Delta.** `FloorPlanMoodboard.derive()` sigue derivando acabados reales de suelos, paredes y mobiliario. El compositor de P5 amplía la lámina con muestras de inspiración y leyenda. El catálogo conserva la autoridad sobre producto y variante. La aprobación visual de un acabado queda separada de colocarlo en el modelo, medirlo o presupuestarlo. Caso de prueba: salón de un piso con madera, pared neutra y un acento. [Material board](../../js/moodboard-ui.js) · [Materiales del modelo](../../js/moodboard-core.js)

### 13 · Fachada de oficina o comercio

- **Profesional.** Entregar → **Render → Fachada o acceso** como opción de vista. La primera prueba puede empezar en **Visor 3D → Render… → Vista 3D actual**, con el escaparate, fachada o acceso encuadrado. La galería se construye hoy con las paradas de vista general y estancia, además de esa vista libre en contexto 3D. Si hace falta un acceso directo, recuperar los candidatos de fachada que ya deriva RUBIK y dejar que el profesional confirme cuál es la entrada. Comparar **Vista del modelo / Render de fachada** con la misma cámara. Mantener posición, proporciones, huecos, rótulos existentes y acera. Empezar con luz y acabado visual. El contexto ficticio del prompt original queda fuera del encargo.
- **Cliente.** En **Imágenes del proyecto**, una ficha **Fachada y acceso** con la imagen aprobada y el texto que explica qué se quiere mostrar. Puede ir primero en la galería del local. Si el profesional incluye ambas imágenes, **Vista del modelo** y **Render orientativo** llevan sus etiquetas. El cliente puede comentar la fachada concreta.
- **Delta.** Ampliar el modo de escena del prompt cerrado de Render. Hoy el prompt del servidor parte de una vivienda. Conservar su validación por catálogo y sus invariantes de geometría, adaptando el texto al uso profesional. Probar primero un local en planta baja. El mecanismo de añadir funciona también con una captura de fachada del modelo y permite probar el recorrido previo a autorizar un proveedor real. [Render](../../js/render-flow-ui.js) · [Candidatos de fachada](../../js/presentation-elevation-core.js) · [Contrato Render IA](../../api/render.js)

### 02 · Del boceto a la propuesta visual

- **Profesional.** Entregar → **P2 · Imágenes → Estudio de imágenes → Boceto a propuesta visual**. Subir el boceto de una reforma o un chalet. Indicar lo que se conserva, revisar el resultado junto al original y marcar la versión que se quiere enviar. Reusar carga y saneado de la imagen, comparador y ficha de revisión. Usar la máscara cuando el encargo delimita una intervención. Para un boceto completo, añadir una receta que revise silueta, niveles, huecos y encuadre del dibujo. La receta de foto tiene hoy invariantes y zonas que deben seguir aplicándose a sus propios casos.
- **Cliente.** En D3/P7, **Propuesta visual de la reforma** como bloque distinto de las capturas 3D calculadas. El boceto se puede incluir al autorizarlo expresamente. Si cambia el encuadre, mostrarlo como dos imágenes de referencia y propuesta con sus etiquetas. La salida ilustra qué se plantea. El plano acotado y la geometría del proyecto se presentan en sus secciones actuales.
- **Delta.** El Estudio simula hoy el recorrido y la marca de resultado impide que una simulación se exporte como imagen entregable. CAT-04 vincula su ficha como metadatos de referencia. El flujo debe conectar un resultado final revisado con la selección de D3/P7. Se puede validar con una propuesta real de ejemplo ya aprobada. El proveedor del Estudio sigue sujeto al corte de activación y gasto vigente. [Estudio de imágenes](../../js/visual-reform-ui.js) · [Recetas y revisión](../../js/visual-reform-core.js) · [Vínculo CAT-04](../../js/visual-reference-core.js)

### 08 · Luz difusa como variante de la misma vista

- **Profesional.** Entregar → **Render → elegir vista → Imagen con IA → Luz natural**. Comparar la receta actual con un ensayo de **Luz difusa** sobre el mismo salón y, después, sobre la misma fachada de 13. Conservar el contenido de la escena. El prompt original propone personas y cambia el punto de vista de partida. En RUBIK el ensayo conserva la cámara seleccionada y omite incorporar personas.
- **Cliente.** Recibe la imagen elegida bajo la misma estancia o fachada, con una leyenda discreta si importa para decidir. Si la luz es la decisión que se está consultando, las dos alternativas aprobadas se muestran como **Luz natural** y **Luz difusa**, de la misma cámara y revisión.
- **Delta.** Empezar con el catálogo actual, que ya incluye sombras suaves en Luz natural y luz difusa dentro del estilo Nórdico. Si el ensayo aporta una diferencia clara sin modificar materiales, añadir la variante al catálogo canónico y al mismo paso de Render. [Catálogo de estilos actual](../../js/render-styles.js) · [Contrato Render IA](../../api/render.js)

### Primer corte SCULPT y criterio de entrega

1. **09 primero.** Resolver una paleta local y la selección persistente de la pieza aprobada. Preparar una lámina, verla en la revisión de D3, descargar PDF y HTML, abrir el HTML desde un perfil de cliente sin red y devolver un comentario de esa lámina. Probar móvil en 390 px y escritorio. Acreditar P7 Enlace con su flujo de prueba y el límite existente del HTML. La misma pieza y el mismo título deben verse en las tres salidas.
2. **13 después.** Hacer que la captura de fachada y su variante aprobada usen la selección de 09. La misma vista, misma planta y misma revisión son condiciones para mostrar la comparación. Reabrir tras guardar y confirmar que sigue elegida. Probar el cambio de proyecto y plantas homónimas.
3. **02 a continuación.** Incorporar el resultado de boceto con un tipo de origen distinto y la revisión ya existente del Estudio. Probar una propuesta aprobada, una rechazada y una simulada. Solo la primera se puede seleccionar para P7.
4. **08 al final.** Decidir con el resultado de la comparación contra Luz natural. Reutiliza el circuito de 13 y su misma salida.

**Persistencia y montaje.** Adscripción a **IMG-12 / ENT-05, arquitectura C5 y Studio E4** que ya están en el plan. Cada selección conserva el identificador de la entrega en preparación, proyecto, revisión, tipo de origen y huella. Cuando hay vista del modelo conserva también planta, cámara e identidad de vista. Los bytes elegidos pueden reutilizar el almacenamiento local de imágenes de RUBIK con referencia y guardado coherentes, previa prueba de recuperación y de su ciclo de vida. P7 monta una copia con los bytes seleccionados. Si cambia la revisión de proyecto, se pide verificar o sustituir las piezas antes de publicar la nueva entrega. Una entrega ya enviada conserva su contenido y la opción de retirada del enlace existente.

**Montaje para el cliente.** Extender `FloorPlanDossier.contents/compose` y `FloorPlanClientShare.build` en la misma ruta. El comentario se ancla al identificador de la pieza mediante el contrato `kind: 'view'`. Actualmente el constructor enumera las capturas 3D para el selector de observaciones y sus botones, así que hay que alimentarlo con la lista de piezas incluidas y conservar los IDs anteriores. P7 publica un HTML de hasta 4 MB con los recursos embebidos y el vídeo, si se elige, en su archivo propio. Medir peso antes de subir. El PDF puede conservar la resolución de impresión. [Plan maestro C5/E4](../product/PLAN-MAESTRO-RUBIK-SOTA-v1.12.md) · [Matriz de trazabilidad](../product/MATRIZ-TRAZABILIDAD-v1.12.md) · [Almacén local](../../js/local-images.js) · [Observaciones](../../js/review-notes-core.js)

**Comprobación de la base.** En Windows con Chromium 151 pasaron diez pruebas existentes dirigidas: Material board en escritorio y móvil, archivo HTML sin red y devolución de observaciones, D3 en ambos tamaños, Render en móvil y sin 3D, y Estudio en escritorio y móvil. Pasaron 29 pruebas de núcleo sobre materiales, recetas, referencias, estilos, observaciones y contrato de entrega. Es evidencia del recorrido actual. Los flujos propuestos se validarán en su corte.
