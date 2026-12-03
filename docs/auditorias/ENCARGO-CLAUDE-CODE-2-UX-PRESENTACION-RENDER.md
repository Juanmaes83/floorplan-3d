# Claude Code 2 · Experiencia profesional de Home, Presentación y Entregar

**Producto:** RUBIK SOTA · `Juanmaes83/floorplan-3d`
**Base comprobada:** `d4228d9823db6d5d3bd2665d9ac9d57a21caccf7` en `master`. Confirma la base remota al arrancar.
**Orden:** primero **Home + vídeo y entrega con capítulos**. Después **Render y estilos** en una candidata independiente. Trabaja sobre los módulos vivos y las muestras existentes.
**Coordinación:** Claude Code 1 lleva Muros y geometría en [#338](https://github.com/Juanmaes83/floorplan-3d/pull/338) y, después, la entrada puntual de NAV‑3D. Codex valida la composición y el G7. Juanma autoriza la fusión sobre el SHA exacto.

## Qué queremos conseguir

Queremos que un profesional llegue a RUBIK, se reconozca en su profesión y **vea en pocos pasos lo que puede entregar**. Debe poder abrir un ejemplo, recorrerlo, volver a un momento concreto de su película y abrir una salida de esa misma revisión. Al trabajar con su propio proyecto, debe poder **elegir una vista, presentarla en vídeo o preparar una imagen**, distinguiendo claramente qué sale del modelo, qué pasa por Blender y qué se genera con IA.

3Dream es la referencia de interacción: ejemplo visible, acciones junto al contenido, capítulos bajo el reproductor y una secuencia clara de vista, estilo y resultado. RUBIK conserva Perla y su flujo profesional **Diseñar → Analizar → Presupuestar → Entregar**. El resultado debe enseñar la ventaja propia de RUBIK: la entrega remite al mismo proyecto, su revisión y, cuando corresponda, sus cantidades y precios trazables.

## Qué tienes que leer y mirar primero

1. Lee [AGENTS.md](https://github.com/Juanmaes83/floorplan-3d/blob/d4228d9823db6d5d3bd2665d9ac9d57a21caccf7/AGENTS.md) y el [Documento Maestro v1.0.17, §§5 y 9](https://github.com/Juanmaes83/floorplan-3d/blob/baabf7bc6fcdd3504213bd4f8cab456797097fae/docs/ESTADO-MAESTRO-RUBIK-SOTA.md). Usa el [informe de auditoría](https://github.com/Juanmaes83/floorplan-3d/blob/85b7309b53be8f987ee26d839914c359bc5ea970/docs/auditorias/AUDITORIA-3DREAM-RUBIK-2026-12-03.md) para localizar qué ocurrió en el vídeo y qué se comprobó directamente.
2. **Abre las nueve capturas enlazadas en la tabla antes de diseñar.** Están en la [carpeta de referencias de GitHub](referencias-3dream-claude-code-2/) junto a este encargo. Proceden del vídeo de demostración y del visor público de 3Dream. Usa la columna derecha para llevar cada decisión de interacción a Perla y a los componentes existentes de RUBIK.
3. Revisa solo los consumidores que toque cada corte. Punto de partida verificable en el código: [Home y muestras](https://github.com/Juanmaes83/floorplan-3d/blob/d4228d9823db6d5d3bd2665d9ac9d57a21caccf7/js/home-en-accion.js), [modo de vídeo](https://github.com/Juanmaes83/floorplan-3d/blob/d4228d9823db6d5d3bd2665d9ac9d57a21caccf7/js/tour-video-ui.js#L29), [marcas de película](https://github.com/Juanmaes83/floorplan-3d/blob/d4228d9823db6d5d3bd2665d9ac9d57a21caccf7/js/presentation-film.js#L104), [HTML del cliente](https://github.com/Juanmaes83/floorplan-3d/blob/d4228d9823db6d5d3bd2665d9ac9d57a21caccf7/js/client-share-ui.js#L85) y [publicación de enlaces](https://github.com/Juanmaes83/floorplan-3d/blob/d4228d9823db6d5d3bd2665d9ac9d57a21caccf7/js/share-link-ui.js#L49).

| Captura del paquete | Qué debes observar y traducir a RUBIK |
|---|---|
| [01-reproductor-capitulos.png](referencias-3dream-claude-code-2/01-reproductor-capitulos.png) | El reproductor tiene título, etiquetas con tiempo debajo, capítulo seleccionado y acción para explorar el proyecto. Aplica la jerarquía con Perla. Da zonas distintas al rótulo y al subtítulo si conviven; en esta captura llegan a solaparse. [Galería pública](https://3dream.xyz/#examples) |
| [02-inicio-por-caso.png](referencias-3dream-claude-code-2/02-inicio-por-caso.png) · 0:31 | Primero se entiende qué se quiere diseñar. RUBIK ya tiene seis perfiles y tipos de espacio propios. Reutiliza sus entradas y acerca ejemplos verificables. |
| [03-secuencia-pelicula.jpg](referencias-3dream-claude-code-2/03-secuencia-pelicula.jpg) | Cada tramo tiene un propósito visual. Aérea, maqueta, interior y cierre. Usa apertura, transición y permanencia breve en cada estancia. Las escenas salen de nuestros proyectos, cámaras y guiones. [Ejemplo público](https://3dream.xyz/p/sc_02) |
| [04-vistas-y-estilos.png](referencias-3dream-claude-code-2/04-vistas-y-estilos.png) · 1:30 | Primero la cámara con nombre y miniatura, después el estilo y, al final, la salida. Aplica esa secuencia a las vistas y seis estilos de RUBIK. |
| [05-ajustes-escena.png](referencias-3dream-claude-code-2/05-ajustes-escena.png) · 0:55 y [06-compartir.png](referencias-3dream-claude-code-2/06-compartir.png) · 1:36 | Ajustes avanzados cerca del visor y salidas agrupadas en el punto de entrega. Conecta accesos con las superficies reales de RUBIK. |
| [07-entrada-por-punto.png](referencias-3dream-claude-code-2/07-entrada-por-punto.png), [08-catalogo-exterior.png](referencias-3dream-claude-code-2/08-catalogo-exterior.png) · 1:09 y [09-cubiertas.png](referencias-3dream-claude-code-2/09-cubiertas.png) · 1:21 | Son referencias para la cola coordinada. La captura muestra cómo se elige el punto en vista aérea. Claude Code 1 llevará el punto de entrada en NAV‑3D. Exterior y cubiertas conservan la fase y aceptación que les asigna el Documento Maestro. |

## Corte 1 · Home, vídeo cinematográfico y entrega

### A. Descubrimiento y ejemplo profesional en Home

- Reutiliza **¿En qué trabajas?** y **Descubre RUBIK en acción**. Conserva los seis perfiles: Arquitectura, Inmobiliaria, Promotora, Reformas, Decoración e interiorismo, y Constructora/jefe de obra. **Piso, chalet, oficina y comercio en planta baja** son tipos de proyecto que pueden cruzarse con cada perfil. Mantén independientes esas dos elecciones.
- Entrega **una ficha completa sobre la vivienda de ejemplo**, usando **Reformas → Piso** como primer caso. La historia que enseña es abrir un plano, reconocer el espacio en la visita y revisar una entrega con su medición o presupuesto. Debe permitir **Ver el vídeo**, **Explorar la vivienda** y **Ver la entrega**. Al abrir cada acción debe quedar claro qué se va a ver. Reusa los accesos actuales para probar el ejemplo, abrir un plano propio y crear una copia. Mantén el ejemplo original intacto.
- Comprueba que vídeo, visita y salida identifican el proyecto que enseñan. Si un dossier histórico o una muestra de estilo tiene otra revisión u otro origen, indica ese dato y usa como evidencia del recorrido una salida comprobada. Mantén las etiquetas de muestra, procedencia externa y estimación que ya usa RUBIK.

### B. Vídeo en Presentación

- En **Presentación → Grabar vídeo**, propone **Cinematográfico** cuando el navegador confirme WebCodecs H.264. Conserva la selección explícita del usuario y **Por paradas** como alternativa. Mientras se confirma compatibilidad, la interfaz debe decir qué está comprobando. Una vista previa que todavía está generándose debe dar estado y permitir cancelar con el contrato actual.
- Reutiliza el guion existente. Verifica una apertura, al menos dos estancias y las transiciones previstas, con un encuadre que permita reconocer dónde se está. Aprovecha los cortes ya previstos entre plantas y conserva la opción de movimiento reducido. Usa una muestra corta con movimiento a velocidad real. Indica resolución, duración y fps efectivos en la revisión.
- Incorpora **capítulos interactivos bajo la previa del archivo ya grabado**. Usa las marcas del resultado `{stop, label, atMs}`, normalizadas contra su duración y revisión, para mostrar nombre, tiempo y estado activo. Pulsar debe desplazar el tiempo del mismo vídeo, incluso hacia atrás. Usa control por teclado y tacto y mantén los nombres legibles en ES/EN.
- Diferencia los capítulos de los **rótulos visibles en la imagen**. Un capítulo sirve para saltar y un rótulo orienta al ver el MP4 fuera de RUBIK. En el recorrido cinematográfico, compón rótulos breves de estancia con el guion de la misma toma, en una posición que respete encuadre y controles. La vista previa y la descarga deben seguir usando el mismo archivo. Los capítulos navegables se ofrecen en los reproductores verificados; cualquier metadato embebido o subtitulado tiene aceptación propia.

### C. Destino del vídeo y sus capítulos

- **Presentación:** la previa, la descarga y las marcas pertenecen al mismo resultado, entrada de biblioteca y revisión. Al abrir otro proyecto o cambiar la revisión, invalida esa asociación en las salidas que correspondan.
- **Entregar → Enlace con vídeo:** el flujo publicado B4 ya admite vídeo alojado. Reutiliza sus marcas en el HTML que reproduce ese mismo vídeo, respetando límite de archivo, caducidad, privacidad y permisos de publicación. Para comprobar el flujo usa el entorno local y medios sintéticos. La salida debe seguir funcionando cuando el vídeo carece de marcas.
- **Archivo autónomo para el cliente B1:** conserva su contrato offline en su alcance actual, incluidas las observaciones y su reimportación. **Evolución y N.12** tienen su propio HTML. Conserva sus contratos y sus pruebas. Si se propone llevar capítulos a otra salida, la extensión debe indicar de dónde vendrá el vídeo y cómo se verificará su apertura.

### Aceptación del corte 1

Entrega un recorrido breve, continuo y reproducible desde Home hasta la visita y la entrega. Enseña un MP4 real con dos estancias reconocibles, salta hacia delante y atrás usando los capítulos y abre la salida del cliente que lleve el mismo vídeo. Acredita el modo Cinematográfico cuando está disponible, Por paradas como fallback, cancelar y volver, y un caso de cambio de proyecto o revisión. Comprueba escritorio y móvil emulado, teclado y ES/EN, incluyendo nombres visibles sin chino. Reutiliza las pruebas de Home profesional, tour vídeo, archivo para cliente y publicación. Cubre la regresión nueva con una prueba dirigida cuando las existentes no alcancen el caso.

## Corte 2 · Render, estilos y entrega visual

Aplica el [mandato técnico de entrega por estancia](ENCARGO-CLAUDE-CODE-2-ENTREGABLES-POR-ESTANCIA.md) para conectar Render con la parada de Presentación y el capítulo activo.

Cuando quede entregado el corte 1 para G7, sigue con un corte propio sobre la base efectiva. Da al usuario una secuencia coherente desde **Visor 3D y Entregar → Render**: **elegir vista → ajustar → comparar → descargar**. Reutiliza las capturas de Presentación y los módulos de escena y Render IA. Un acceso desde dos superficies conduce al mismo flujo.

1. **Elegir vista.** Muestra las vistas interiores y exteriores que existan, con su nombre y miniatura. Incluye la vista 3D actual cuando su captura esté disponible. La imagen preparada identifica cámara, proyecto y revisión. Si la revisión cambia, indica cuándo hace falta volver a capturar.
2. **Ajustar.** Separa el acabado del proyecto, el ambiente de la escena y el estilo de la imagen IA. Usa los **seis estilos canónicos de RUBIK** y los controles de iluminación existentes. Una selección de aspecto visual debe respetar el modelo y su historial.
3. **Comparar y entregar.** Mantén accesibles **Captura del modelo**, **Escena para Blender** e **Imagen con IA** según disponibilidad real. La comparación parte de la misma vista. Muestra los píxeles de salida y el estado de reescalado. Prueba **descargar una vista limpia y copiar las instrucciones** como opción local para un proveedor externo, preservando revisión y geometría como referencia. Las pruebas automáticas usan el modo local o simulado. Los permisos, el envío de datos y el coste de un proveedor real mantienen su autorización propia.
4. **Calidad transversal.** La misma referencia de cámara y revisión sirve para Presentación, Blender y películas. Comprueba un interior y un exterior con los materiales y perfiles ya disponibles. La exportación de mapas autorizados, la composición con fotos de muebles y los conectores a proveedores tienen sus propios cortes. Registra el siguiente delta verificable y sus recursos. [Estilos canónicos de RUBIK](https://github.com/Juanmaes83/floorplan-3d/blob/d4228d9823db6d5d3bd2665d9ac9d57a21caccf7/js/render-styles.js) · [Flujo Blender](https://github.com/Juanmaes83/floorplan-3d/blob/d4228d9823db6d5d3bd2665d9ac9d57a21caccf7/docs/integration/M03-BLENDER-PROFESIONAL.md)

**Aceptación del corte 2.** Desde una vista de proyecto, abrir el flujo, elegir imagen o archivo, comprobar la revisión y recuperar la vista original al volver. Abrir la captura y el ZIP reales y verificar los nombres y tamaños informados. La variante IA debe quedar identificada como tal con su origen y permiso. Acreditar el estado de disponibilidad del servicio y la alternativa local sin consumir un proveedor real.

## Cómo trabajar y entregar ambos cortes

- Abre una rama propia y usa el trabajo existente. #338 toca el shell y el modelo. Si un acceso necesita ese mismo archivo, comunícalo y continúa con el bloque independiente. Antes de publicar y entregar el siguiente SHA, confirma cuál es la base en `master`. Reconciliar una vez por corte ahorra builds y revisiones duplicadas.
- Agrupa **una publicación revisable por corte**. Entrega SHA, árbol, base, archivos, decisiones, comandos y resultados, además de capturas a escritorio/móvil y un MP4 o HTML de prueba según el corte. Si aparece un fallo, registra paso, revisión, navegador y si se reproduce en la base. Dedica las pruebas locales al delta y deja la CI normal del SHA para la integración.
- Considera un corte terminado cuando Codex puede reproducirlo desde la interfaz, abrir el entregable y verificar la revisión. Pasa el primer corte a G7 al cerrar su evidencia y continúa con el segundo si mantiene su independencia. Si aparece una dependencia de Muros, entrega el tramo comprobado y sigue con otra parte autorizada de la cola.
- **Resultado de la misión:** dos candidatas con evidencia, cada una lista para dictamen de Codex y decisión de fusión por SHA. La vista aérea por punto, los exteriores, F0 y las activaciones conservan sus responsables. Los renders largos y el examen de cinco proyectos siguen en su orden al final del cierre.
