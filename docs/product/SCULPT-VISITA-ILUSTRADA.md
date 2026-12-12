# SCULPT · Del plano a la visita ilustrada

12/12/2026 · Investigación de producto. Propuesta para la cola, sin implementación ni proveedor activado.

[Repositorio revisado](https://github.com/Juanmaes83/agent-skills-AI-/tree/7f865c5719968e3ac0ba05c38861e2fad02070ec) · [Origen](https://github.com/DegeninBtc/agent-skills/tree/7f865c5719968e3ac0ba05c38861e2fad02070ec) · [RUBIK de referencia](https://github.com/Juanmaes83/floorplan-3d/tree/523982e2271bfe07dae2879ae729b0651cd68a1a)

## Decisión

Adoptar el método de planificación y composición. En el SHA revisado hay un README y cuatro guías de texto. No incluye motor, scripts ejecutables, archivos de ejemplo, vídeos, sonidos, modelo entrenado ni licencia explícita. No copiar los textos, marcas o activos. Diseñar recetas originales sobre RUBIK. La variante de lana procede de la referencia aportada por Juanma. No está en el repositorio. Falta ver una pieza original para juzgar continuidad, música y fidelidad visual.

|Guía|Qué enseña|Aplicación en RUBIK|
|---|---|---|
|[Recorrido general](https://github.com/Juanmaes83/agent-skills-AI-/blob/7f865c5719968e3ac0ba05c38861e2fad02070ec/skills/floorplan-3d-walkthrough/SKILL.md)|Auditar puertas y muebles, preparar referencias, generar y prolongar una toma|Usar el plano normalizado y las conexiones existentes. La división en dos fragmentos de 10 s es propia de ese flujo externo. Evitar redibujar el plano o alterar atribuciones.|
|[Mapa preciso](https://github.com/Juanmaes83/agent-skills-AI-/blob/7f865c5719968e3ac0ba05c38861e2fad02070ec/skills/floorplan-precision-minimap-video/SKILL.md)|Componer mapa, rótulo, posición y dirección desde una única línea temporal|Primera prioridad. Compartir datos entre el reproductor y el MP4. Conservar también vídeo limpio. El ejemplo admite montajes de imágenes fijas que deben rotularse como tales.|
|[Dibujo a mano](https://github.com/Juanmaes83/agent-skills-AI-/blob/7f865c5719968e3ac0ba05c38861e2fad02070ec/skills/anime-floorplan-walkthrough/SKILL.md)|Continuidad visual de una planta que se levanta bajo luz cálida|Conectar Dibujo vivo, apertura y puerta de entrada. Primera receta comercial para explicaciones de reforma. Mantener la geometría y comprobar que la puerta permanece en su sitio.|
|[Montaje por piezas](https://github.com/Juanmaes83/agent-skills-AI-/blob/7f865c5719968e3ac0ba05c38861e2fad02070ec/skills/lego-floorplan-stopmotion/SKILL.md)|Ritmo discreto y sonido sincronizado|Usar eventos de aparición de piezas de Despiece/P12. Sonido opcional propio o autorizado. Sin logotipos. No enseñar una secuencia lúdica como planificación de obra.|
|Lino y fieltro|Referencia creativa externa|Interiorismo y promoción. Viabilidad posterior con materiales Blender procedurales. Mostrar como visualización artística, sin sustituir el acabado contractual de Material board.|

## Experiencia y entregables

Presentación 3D → Grabar vídeo → Visita breve. El profesional elige recorrido, duración, estilo, plano de situación y sonido. Ver primero una previa del trayecto con estancias incluidas y omitidas. En Entregar → P12 se recupera la misma configuración para producir el MP4. En P7 se añade el vídeo revisado y, si existe, la comparación de acabados de esa revisión. El original grande queda condicionado al almacenamiento privado. No añadir otro visor ni otro catálogo.

Ejemplo para una inmobiliaria. En 20 s presentar acceso, comedor, salón y terraza si existe conexión. Reservar 0–3 s para planta y volumen, 3–7 para entrada, 7–15 para zona de día, 15–19 para terraza y 19–20 para cierre. En Villa Linde elegir solo una planta y mostrar el alcance en portada. Si se necesitan dormitorios y vestidor, ofrecer ampliar duración o separar zona de noche. Evitar acelerar el paseo o atravesar tabiques. Un cambio discontinuo ha de indicarse como corte y ocultar la flecha durante el salto.

## Contrato de implementación propuesto

1. Reutilizar js/presentation-route.js para itinerario, puertas y alternativas. No ofrecer toma continua si la ruta es aérea, desconocida o interrumpida. Validar trayectorias contra paredes, huecos, mobiliario y radios de paso. Si la planta viene de imagen sin calibración, pedir validación antes de prometer fidelidad.
2. En js/presentation-film.js consumir la pose aplicada en cada fotograma y su planta. Guardar revisión, planta, intervalo de fotogramas, posición, dirección, estancia ocupada, estancia enfocada, tipo de transición y eventos sonoros. 20 s a 30 fps son 600 fotogramas. A 24 fps son 480. Usar la cadencia efectiva y rangos sin solapes.
3. En js/presentation-core.js la flecha se ancla al objetivo de la cámara. En js/presentation-ui.js la estancia activa viene de la parada y se omite la pose durante movimiento. Mantener esa semántica en vistas generales. En primera persona convertir la posición de cámara al plano con el origen y escala vigentes. Determinar en qué polígono se encuentra, con tolerancia en el umbral. Calcular el rumbo a partir de la diferencia entre objetivo y posición. Si faltan datos, omitir posición o dirección. Nunca inventar un cambio de planta.
4. Dibujar minimapa independiente en el fotograma de salida, antes del codificador. Mantener js/tour-recorder.js y las salidas limpias existentes. No grabar el DOM del editor. En P12 admitir composición posterior con el mismo registro temporal para cambiar idioma o marca sin repetir Blender. El panorama 360° fijo solo rota la dirección.
5. Mostrar rótulos del proyecto ya traducidos y superficies verificadas. Plantilla recomendada con plano discreto abajo a la derecha, zona segura de marca y subtítulos, botón para ocultarlo. Evitar solapes con avisos de elementos inferidos y créditos del paisaje.
6. Cierre del laboratorio con vivienda de ejemplo, pasillo con habitación visible antes de cruzar, retorno por la misma puerta, planta girada y edificio de dos plantas. Verificar los fotogramas anterior, de cruce y posterior, cortes y vista general. Sin anticipar el cambio, sin posiciones ficticias, sin saltos de visualización, sin cambios del proyecto. Comparar vídeo limpio y rotulado, medir duración y decodificar MP4 completo. Probar a 390 px, en teléfono real y escritorio, con fondos claros y oscuros y con sonido desactivado. Medir si el cliente identifica su ubicación y comprende cómo se comunican las habitaciones.

Orden recomendado tras los bloqueos del MVP. Primero sincronización sobre una visita existente. Después apertura de papel, montaje por bloques y finalmente materiales textiles. No contratar generación de vídeo para validar la primera fase.
