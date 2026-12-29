# RUBIK · Plan de cierre aprobado el 17 de diciembre de 2026

> **Actualización del 29/12/2026** · Punto de entrada vigente: [HANDOFF-2026-12-29](HANDOFF-2026-12-29.md). Los registros de abajo conservan el estado de su fecha.


> **Actualización del 22/12/2026** · Consulta el [estado contrastado con el código](CIERRE-13.md) y las [tareas de continuidad](CLAUDE-CONTINUIDAD.md). Los registros anteriores conservan el estado de su fecha.


> **23/12/2026 · Piedras de Pascal.** Integración en rama aparte `claude/integracion-piedras`, con la candidata intacta: [registro por piedra](PIEDRAS-INTEGRACION.md).

> **22/12/2026 · [CIERRE-01 a 10](CIERRE-10.md)**. Rama codex/cierre-01-10-6dd273d. Regresión local 80/80 (995c24c7). La Preview de #384 sigue en 6dd273d. Pendientes Actions, revisión de diferencias y aceptación física de la versión elegida antes de integrar. Los registros siguientes son históricos.

Base 746f65e8454987e25033a3c662da616922009950 en codex/mod-06-08, candidata acumulada de #383. [Historial previo](CONTINUIDAD-MOD.md). Referencias de producto [auditoría](../../docs/auditorias/ui-ux-2026-12-14/INFORME.md) y [G7](../../docs/auditorias/ui-ux-2026-12-14/G7-RECOMPOSICION-378.md).

El orden es vinculante. Se distingue prueba local, integración y aceptación física. Registrar por avance el caso, fallo, ajuste, repetición, resultado, limitaciones, commit y respaldo. SCULPT y REA para contrastar la referencia con RUBIK, LOOP para reproducir y corregir, Playwright y Chromium para comprobar, grabar e inspeccionar. Datos sintéticos. Sin consultas de CI ni Vercel hasta el final. No fusionar, activar servicios ni publicar producción.

| Fase | Entrega y criterio para pasar | Situación inicial |
|---|---|---|
| 1 · Editor | MOD-01 trazado manual y numérico, encuentros y huecos. MOD-02 mantener selección y borradores al cambiar de planta sin contaminar otra. MOD-03 filtrar, medir y exportar el subconjunto correcto. MOD-04 secciones X/Y/Z e inversas, selección y recuperación. Probar ratón, táctil, geometría irregular, recarga y errores de persistencia. | En curso |
| 2 · Experiencia visual | MOD-05 comparar revisiones con cámara común, materiales y mobiliario. Completar tablero, alternativas A/B/C, referencia, 360°, volver y seleccionar en cada estancia con inspector. Contrastar todas las salidas con la revisión guardada. | Órbitas por planta validadas en revisiones generales nuevas |
| 3 · Comercial | MOD-06 acciones por contexto y selección múltiple. Trazar elemento, producto, unidad, proveedor, tarifa, partida, coste y oferta sin duplicidades. | Parcial |
| 4 · Construcción | MOD-07 capas 3D, uniones, radios, huecos, cortes, despiece y costes. Comparar mediciones contra casos calculados independientemente. | Unión OBJ y presupuesto en m³ validados para los casos descritos |
| 5 · Intercambio | MOD-08 edificio IFC multinivel, propiedades y exportación. Comprobar ida y vuelta CAD/BIM con lector independiente. | IFC4 validado para el subconjunto descrito |
| 6 · Integración | Revisar #379 por separado. Conciliar #378 y la cadena #381–383 sin pérdidas. Verificar los doce puntos, B1–B8 y los recorridos de Diseñar, Analizar, Presupuestar y Entregar en proyecto vacío y amueblado. Actualizar Maestro. Integración en rama separada. | Parcial |
| 7 · Validación y publicación | Revisar Actions sobre SHA final y resolver Vercel con Juanma. Preview, aceptación visual, cámara, voz y permisos en iPhone y Android reales. Copia final y autorización independiente para producción. | En curso · aceptación física y revisión de la candidata móvil pendientes |

## Evidencias de la fase 1

Los controles anteriores se conservan en [README](README.md). Ni la emulación ni una imagen aislada certifican un dispositivo físico o todos los proyectos.

### 17/12 · MOD-01 y 02, dos borradores en la misma sesión

[Plan inicial en Drive](https://drive.google.com/file/d/1-fY7Sx1pFxjLJZKbuz7cSZJVAYSiann7/view). Sobre b99c318, la prueba draft.cjs espera a que el cajón de herramientas deje libre el punto real del lienzo. Con dos trazados simultáneos, el segundo panel plegado ocultaba el primero en los cinco tamaños. Se conserva el estado de Precisión por borrador y se redibuja la previsualización numérica al volver. Al iniciar otro trazo se vacían longitud y ángulo anterior. La barra horizontal se ajusta a la altura disponible.

Repetición local en Chromium con MOD_URL=http://127.0.0.1:8197/. Con ratón a 1440 y eventos táctiles a 390, 844, 768 y 960 se trazó el primer muro a mano y se completó el segundo a 37°, 2,30 m y 150 mm, con el otro borrador intacto. Los cambios de nivel invocan el controlador del editor. No se guarda el trazo incompleto tras cerrar la sesión. REA completó ejemplo, dibujar y terminar (ev_f9d9f4050a1996da564c7910acb44c3862beb97386a77c29f14fcb11d98e7dde). wall, geometry, levels y pick pasaron. T oblicua con 15 m² brutos y 14,38 m² netos después de recargar. Pasaron 80 pruebas de trazado, edificio, cantidades, 3D y barrera de guardado OP-07.

### 17/12 · MOD-03 y 04, subconjuntos y sección compleja

[Borradores, registros y vídeos](https://drive.google.com/file/d/1FR4tZpF4LC97q5Xq3UhB3wavQ8T8TUpZ/view). eight.cjs verificó los cinco ID exportados en CSV antes de volver a ocho, sin cambiar el total, a 1440, 390, 844, 768 y 960. pick.cjs confirmó que el muro oculto ya no se selecciona y recupera la cámara al cerrar.

El importador ordinario rechazó el guardado de OP-07, como exige su protección. El ensayo explícito node tools/mod-qa/record.cjs labCurve usa MOD_URL=http://127.0.0.1:8197/ y el estado de prueba en contexto efímero. Repetir con MOD_TABLET=1. Se comprobó la carga de la curva con altura final de 2400 mm, ventana y puerta, diferencia de píxeles por inversión y proyecto intacto. Se revisaron las 30 vistas X/Y/Z en cinco tamaños. En horizontal la escena sigue pequeña. Solo se acreditan como curvas las salidas labCurve, no las del intento inicial. No se activa escritura OP-07 en producto.

Fase 1 con matriz local superada para estos casos. Se mantienen pendientes la aceptación física y la integración final. Los desarrollos de capas y edición avanzada siguen en fase 4.

## Fase 2 · MOD-05 en curso

[Cortes XYZ y CSV de fase 1](https://drive.google.com/file/d/1iLyDqAf9rbeOFQRrCFnbnB2eGQcttfD3/view). Sobre abc06c9 el comparador representaba el mobiliario sin GLB por extrusiones. Ahora reutiliza el generador del editor con objetos de la revisión, mantiene escala en milímetros, orientación y elevación, y conserva la caché compartida de materiales. Se distingue cada GLB, mueble generado y volumen de sustitución. history.cjs con y sin --shared en cinco tamaños, diez recorridos completos incluida restauración. En el caso de referencia A y B tienen 44 y 45 muebles generados, más un GLB cada una. No acredita todos los modelos externos, iluminación equivalente ni acabados de pared. Pendientes tablero y selección por zonas.

### Fase 2 · Referencia y vista previa del tablero

[Comparación con muebles y GLB](https://drive.google.com/file/d/1lgDO6g-FNz2ZTmQ4dYJmbYEJUMYDUxP1/view). Antes de ajustar la paleta pasaron las 15 pruebas de moodboard, incluidas alternativas y 360°. La vista previa se desplazaba antes de conocer su tamaño. Se espera a la imagen, se comprueba que sigue siendo la seleccionada y se encaja al 68 % de la altura de pantalla. Si faltan datos se enfoca el control correspondiente. La primera verificación de visibilidad completa falló a 844 × 390. Tras el ajuste, node tools/mod-qa/board-focus.cjs pasó a 390, 844, 768, 960 y 1440. Incluye selector de archivo, imagen sintética, nombre vacío, vista completa y disponibilidad de añadir a la entrega. No se envió nada. Próximo trabajo de fase 2: comprobar selección y retorno por estancia, materiales externos y las salidas de cada alternativa. CI y Vercel reservados.

### Fase 2 · Regreso a Productos por zona

[Respaldo del tablero](https://drive.google.com/file/d/19js7E7CHd7R8G7Wlj1Xx1Zk_A-EdQKxj/view). Base aacc131. Las 11 pruebas existentes pasaban, pero volver al tablero y reabrir el visor del baño restablecía el suelo y la vista general en los cinco tamaños. Se conserva la selección, giro, planta, paredes y detalle durante el retorno en la misma entrada y proyecto. El ensayo espera el tablero abierto y comprueba la identidad de la zona y el polígono seleccionado tras volver. Resultado 16/16 en tests/auditoria-1214-estancias.browser.test.cjs. Incluye las 13 estancias del ejemplo ES y EN, geometría incompleta, teclado y opciones A/B/C. Solo se muestran como asignables las geometrías respaldadas por el modelo. El color de prueba sigue siendo temporal.

### Fase 2 · Materiales en revisión 3D

[Retorno por estancia](https://drive.google.com/file/d/165h03XsfnjBaS5P1wJxUKvmZ3ZPhpmVI/view). El comparador usa SurfaceRenderer independiente por revisión, solo para referencias del catálogo. Respeta la repetición métrica de los mapas de suelo y alzado de pared recta. Espera la verificación y libera recursos al cerrar. Un servidor local sin MIME WebP activó la advertencia y el color de respaldo. Se declaró image/webp en el servidor de laboratorio sin omitir controles de integridad. history.cjs --surfaces exige dos mapas verificados por revisión y un GLB. Pasó en cinco tamaños. --shared también pasó en los cinco. Sin certificar UV de curvas ni equivalencia fotométrica. Las salidas de alternativas y 360° se cubren con los ensayos del tablero, sin envío. Pendientes las pruebas con proyectos externos y validación visual física de la fase 7.

## Fase 3 · Selección y alcance del precio

[Texturas de fase 2](https://drive.google.com/file/d/12ChFlf87hsSERajSqTJzNJlw4EVLP5Dk/view). En e7c3ce9, Medir este muro añadía el muro a los dos ya marcados y devolvía tres filas. El asistente ahora mide uno de forma temporal sin borrar el grupo y ofrece medir los marcados por separado. Acceso directo al acabado de muro o suelo según la selección. Los filtros de partida indican que el precio afecta a la partida completa, y no se abre desde una lista vacía. Sin asignación ni compra automática.

Pruebas de inspect y eight en cinco tamaños. Se preservan dos IDs originales y las cantidades del grupo, el destino de acabados, CSV, cancelación, aplicación y recarga del precio. 48 regresiones de cantidades y superficies superadas. REA ev_819bb5c5265d63ef4e4f321f573695050af86aa42e7da5dd0cdb06de95128bc8 en puerto 8202. Alcance comercial parcial, tarifas comprobadas para revestimientos compatibles. Pendientes otras familias, ofertas y actualización controlada de precios.

### Fase 3 · Tarifas de pavimento
El presupuesto admite precios verificados de pavimentos por m² en cada partida de suelo. Se exige confirmación y revisión de la partida completa, incluida la mano de obra. No implica pedido ni oferta. Sigue pendiente la trazabilidad hasta oferta y proveedor para todas las familias.
Playwright floor-price.cjs con MOD_TABLET=0 y 1. Antes faltaba el selector. Después se comprueban filtro por familia, cancelación, aplicación a una sola partida y persistencia tras recargar en cinco tamaños emulados.

### Fase 4 · Volumen por radio
El inspector y su JSON usan la superficie neta a mitad de cada capa del muro curvo facetado. Contraste independiente por área de polígonos × altura y conservación del volumen en muro con pendiente y hueco. Seis pruebas de mod-wall-layers y cinco perfiles de inspect.cjs en Chromium. El navegador cubre la regresión del inspector e intercambio básico. Los radios se validaron en laboratorio con Node. Quedan encuentros, sólidos 3D y costes. No cambia la activación de curvas.

### Fase 2 · Comparación de muros curvos desde 597b07d
En laboratorio local se importa la muestra v2 con puerta, ventana, curvatura y pendiente. El comparador usa normales y coordenadas continuas de pieceMesh escaladas a metros para el material verificado. El ejemplo sin migrar no conservaba la curva del ensayo. La prueba exige múltiples facetas texturizadas por revisión. history.cjs --surfaces --curve pasó en cinco perfiles Chromium. Inspección visual del par a 1440. OP-07 sigue sin activarse en producción. Queda el contraste independiente de todas las salidas A/B/C.

### Fase 2 · Descargas A/B/C
abc-output.cjs reproduce dos vistas previas tras dos aperturas simultáneas. Se descarta el resultado anterior y se vincula la descarga a la imagen y nombre de esa apertura. Cinco perfiles Chromium verifican A, B, C y regreso a A con 20 descargas idénticas a sus previsualizaciones. Esto no acredita vídeo, HTML ni PDF de revisiones históricas.

### Fase 3 · Solicitud por partida y control de vigencia
Presupuesto → Precio de catálogo permite descargar un TXT local con proveedor escrito por el profesional, catálogo, revisión, referencia y cantidad previa a merma para pavimento, pintura o tabique compatible. Requiere precio revisado y coincidencia única por etiqueta, importe y fecha. No exporta precios internos ni envía pedidos. El proveedor es texto libre. No acredita relación comercial ni sustituye un registro de ofertas recibidas.
En floor-price.cjs pasan cinco perfiles con tarifa sintética, bloqueo antes de revisar, rechazo al cambiar revisión y conservación de datos. En 390 px se detectó solapamiento con subtotal y se corrigió la distribución. Se comprueba intersección en cinco perfiles. Regresión eight.cjs 5/5. REA registra acceso al asistente, Playwright cubre la solicitud. Pendiente identificación estructurada de proveedor, consolidación sin duplicados y contraste con ofertas reales.

### Fase 2 · Entregar revisión desde 739ba92
La entrega permite elegir una revisión de alternativa para HTML interactivo o PDF del tablero y una segunda para un vídeo WebM de dos tableros. La película 3D del editor sigue reservada al estado activo. No hay conversión silenciosa de un proyecto actual en revisión histórica.
archive.cjs con MOD_TABLET 0 y 1 guardó dos estados distintos de A en cinco perfiles Chromium. Comprobó identidad y PNG exacto de diez HTML, bloqueo de comparación consigo misma y descarga de diez PDF y cinco vídeos. check-archive.py decodificó con PyMuPDF y FFmpeg y comparó el contenido de cada PDF con el HTML y los fotogramas de 0,8 y 3,6 segundos con ambos PDF. Los diez fotogramas coinciden mejor con su revisión que con la opuesta. Pendiente comprobar dispositivos físicos y películas 3D históricas.

### Fase 3 · Proveedores y ofertas desde e67c38f
Presupuesto → Proveedores y ofertas. Código único, empresa y correo por estudio, entrada y proyecto local. Se agrupan partidas completas, se recupera la referencia de catálogo si coincide sin ambigüedad, se descargan solicitudes sin tarifa privada y se introducen precios unitarios netos recibidos. El comparador agrupa por moneda y líneas idénticas, ordena por importe, muestra diferencias y separa mediciones anteriores. No se envían solicitudes ni se modifica el presupuesto. El guardado depende de los datos locales de este navegador.
quotes.cjs en cinco tamaños validó dos proveedores, deduplicación, cantidades, alcance diferente, descarga, persistencia y diferencia de 45,10 EUR. Una ejecución intermedia no mostró la bienvenida a 960 px. La serie posterior pasó completa. floor-price.cjs verifica también la referencia en la solicitud agrupada y el bloqueo de la individual si cambia el catálogo. Se usaron datos sintéticos. No se compara automáticamente plazo, fiscalidad o exclusiones ni se importa una oferta de terceros.

### Fase 4 · Despiece del muro en el inspector
Por capa y tramo del perfil se generan ocho vértices 3D por pieza en mm, Z vertical. El JSON añade cellsMmZUp. Sección y vista oblicua reversible en el inspector. Se conserva la activación del editor. No se resuelven encuentros entre muros, costes ni unión booleana de sólidos. Las caras internas se conservan.
Siete pruebas de mod-wall-layers con puerta de 900 × 2000, volumen, rechazo de hueco inválido y regresión de radios. inspect.cjs pasó en cinco perfiles con muro macizo y después en cinco con ventana. Se comprueba cambio de cara y persistencia de capas. La ventana ocupa el tramo completo en esta muestra.

### Fase 5 · Lectura independiente y dos plantas
bim-fixture.py con IfcOpenShell 0.9.0.post1 generó y reabrió IFC4 con dos IfcBuildingStorey y cinco muros por planta a 0 y 3000 mm. inspect.cjs --real-ifc en cinco perfiles ejercitó cancelar y elegir la planta superior sin simular el parser. Se corrigió el informe que mostraba 2.9999999999999996 m. La planta alta importa cinco muros y ningún hueco de la inferior. check-dxf.py con ezdxf 1.4.5 abrió diez DXF, comprobó mm, cinco huellas y dos estancias cerradas y los símbolos de puertas y ventana en el ejemplo procedente de IFC. Sin errores de auditoría DXF. Las dependencias se instalaron en output/bimlibs fuera del producto. Sigue pendiente adoptar simultáneamente las plantas, preservar propiedades y exportar IFC.

### Fase 3 · Recuperación ante ofertas dañadas
El módulo rechaza datos de proveedor incompletos, líneas duplicadas, importes inválidos e identificadores repetidos. Ante un archivo ilegible se conserva el contenido y se mantiene el presupuesto accesible. quotes.cjs inyectó datos corruptos en almacenamiento sintético y comparó tanto el original como el presupuesto en cinco perfiles. El fallo intermitente al mostrar la bienvenida a 960 px volvió a aparecer en un intento previo y queda en observación.

### Fase 6 · Integración y trazabilidad
[Informe de integración local y matriz de los doce puntos](INTEGRACION-FASE6.md). [Respaldo de integridad de ofertas](https://drive.google.com/file/d/1xV5LejF3Pvmp0nIg5aOjHGmp6REbKcs3/view). Persistencia de #379 evaluada en árbol virtual, sin fusionar. 82/85 inicial y 4/4 en repetición dirigida de fallos y control. Fase 7 aplazada.

### Fase 2 · Película 3D histórica desde 2a4a4a4
Entregar una opción → Película 3D de la revisión. Recorrido orbital del modelo guardado completo de una planta, con materiales y muebles del renderizador de comparación. No sustituye a la película de efectos ni reconstruye interiores a partir de un tablero. Exige vista general, WebGL y WebM. Duración según rendimiento. Los modelos sin recurso disponible se representan por volumen y se avisa al descargar.
archive.cjs --movie en cinco perfiles seleccionó una revisión distinta del proyecto activo y comprobó su identificador de descarga y la inmutabilidad del activo. check-orbit.py decodificó cinco vídeos 1280 × 720, 144 fotogramas cada uno y tres vistas distintas por vídeo. Inspección visual del escritorio. history.cjs --surfaces --curve pasó en cinco perfiles.

### Fase 3 · Condiciones de las ofertas
En cada oferta se declaran impuesto porcentual, días naturales desde pedido y exclusiones o su ausencia. Se conserva la lectura de ofertas antiguas sin condiciones. Solo se calculan diferencias si todas las ofertas del grupo tienen condiciones completas y las mismas exclusiones literales. Totales redondeados a céntimos por línea y después impuesto sobre la suma. No determina el tipo fiscal ni adjudica.
quotes.cjs pasó en cinco perfiles con importes brutos de 527,37 y 529,03 EUR, diferencia de 1,66 EUR y 15 días. Al excluir transporte en una sola oferta se bloquea la comparación. Se mantuvieron las pruebas de archivo dañado y duplicados.

### Fase 4 · Encuentros y tarifas de capa
Unión volumétrica por partición en prismas convexos sin solapes. La intersección se asigna al primer muro según el orden del proyecto y se recorta en los siguientes respetando los huecos. El JSON del inspector incluye prismas resultantes y coste neto por capa. El visor sigue mostrando las piezas del muro aislado. La tarifa manual en EUR/m³ se guarda con la capa en el proyecto, sin escribir partidas. La estimación no aplica merma ni impuestos. Si hay pendiente o geometría no resoluble se conserva la estimación anterior sin corrección de encuentros. No se genera una malla soldada.
Ocho pruebas de capas, incluidas intersección en cruz y puerta en el encuentro. A 100 EUR/m³ el segundo muro pasa de 114 a 118 EUR por capa al liberar el paso. inspect.cjs --real-ifc en cinco perfiles comprueba conservación de la tarifa al recargar.

## Fase 5 · Intercambio IFC4 · 18 diciembre

Importación completa en una operación con alturas relativas y desplazamientos XY. Se mantienen los identificadores, nombres y valores simples de propiedades de los muros fuente en x-rubik-ifc por cota, hasta 128 valores por elemento. No se asignan automáticamente a ejes reconstruidos ni se reexportan como propiedades originales. Las cotas son bandas estimadas de arranque. Exportación desde el asistente de plantas, muros rectos activos, vacíos y referencias de puertas y ventanas. Se rechazan curvas y desniveles. Quedan fuera otros objetos, acabados y georreferenciación.

LOOP con bim-fixture.py, inspect.cjs --real-ifc y check-ifc.py. Cancelación, planta individual y edificio completo en 1440, 390, 844, 768 y 960. IfcOpenShell validó el esquema de los cinco archivos, dos niveles a 0 y 3000 mm, diez muros con geometría y tres vacíos. Pendiente ampliar el corpus externo y probar en dispositivo.

## Fases 5 y 6 · Segundo ciclo de integración

La rama codex/integracion-fase6-9054e52 reúne #379 y #383. [Regresión, incidencias y límites](INTEGRACION-FASE6.md). La exportación ahora añade los valores simples de procedencia como texto cuando el muro tiene una identificación única. Se comprobó el desplazamiento de la segunda planta y la recuperación de EI60 en cinco archivos. El arranque del laboratorio pasó 40/40 con servidor persistente. Quedan la validación física y el cierre remoto.

## Fase 2 · Edificio en película histórica · 18/12

La revisión general conserva las plantas en IndexedDB. Un único grabador recorre en orden las órbitas de cada planta, rotuladas y con sus créditos. Las revisiones antiguas solo contienen la planta guardada. No se mezclan plantas actuales para reconstruirlas. Alcance de la cámara orbital, sin paseo interior.

archive.cjs --movie --building y check-orbit.py --building en 1440, 390, 844, 768 y 960. Dos plantas con mobiliario diferente, proyecto activo modificado, 288 fotogramas por archivo, variación dentro de cada órbita y cambio de rótulo. El tiempo de captura varía. El muestreo se hace por fotograma y su marca temporal.

## Fase 4 · Sólido y presupuesto · 18/12

La acción Unir muros de la planta del inspector usa Manifold 4.0.0 local (npm manifold-3d, licencia Apache-2.0 incluida). OBJ en mm, Z arriba. Une las envolventes activas con huecos y conserva las piezas independientes de despiece. Tope de 10 000 celdas. La geometría curva sigue la discretización del proyecto.

Las capas con tarifa generan al abrir Presupuestar partidas de volumen estimado m³. Las demás capas del mismo muro quedan pendientes de precio. Se descuenta del tabique genérico la cara de muros nuevos sustituidos. Se mantiene la edición manual y la revisión se invalida al variar la tarifa automática o la cantidad. El cálculo económico se limita a encuentros de altura uniforme. Las pendientes se pueden unir en OBJ.

inspect.cjs --solid y check-solid.py en cinco tamaños. 1022 triángulos con aristas orientadas emparejadas y volumen firmado 44,6372742 m³ coincidente con prismas dentro de 0,00001 m³. Tarifa de 125 €/m³ sobre 0,25668 m³ y segunda capa sin precio. 56 casos de núcleo de presupuesto, borrador, capas y BC3.

## Fase 5 · Tipos de propiedades IFC · 18/12

La importación conserva grupos, propiedades complejas anidadas, listas y enumeraciones de valores, junto con etiquetas, textos, identificadores, booleanos, enteros, reales, razones y medidas SI de longitud, superficie y volumen. La exportación declara mm, m² y m³. Se mantiene la procedencia separada en Rubik_SourceIFC. Las unidades no reconocidas se indican como texto y las referencias sin correspondencia única quedan en el inventario local. Se acota la lectura a cuatro niveles de anidación, 128 nodos por conjunto y 64 valores por lista. No cubre tablas, referencias externas, definiciones de enumeración ni IFC completo.

LOOP en cinco tamaños. Se generó un edificio con IfcOpenShell, se importó y exportó en Chromium y se validaron en IfcOpenShell el esquema, los diez muros, huecos, cota, desplazamiento y los tipos y valores EI60, 4, verdadero, 125,5 mm, [1,5 y 2,5] y A. Se mantienen los límites geométricos de la exportación descritos arriba.

## Borrador compartido y verificación independiente

El cálculo de capas se carga también en Node para que al reconstruir el presupuesto fuera de la interfaz se apliquen las mismas partidas. El nuevo caso de budget-draft.test.cjs comprueba que un tabique nuevo completamente sustituido no se factura dos veces, actualiza tarifa de 125 a 150, mantiene una edición manual de 120 y conserva m3 al exportar BC3.

union-check.cjs compara la unión WASM con seis volúmenes analíticos. Cruce en ambos órdenes 4,68 m³, cruce con puerta 4,36 m³, muro con puerta y demolición excluida 2 m³, pendiente 2 m³ y duplicado coincidente 2,4 m³. También rechaza la planta vacía.

## Fase 7 · PR #384 · 18/12/2026

El commit vacío 06939f7 comparte árbol d2b45fc00912bb02bef74061e10c29bc2610286c con 980fc8b. GitHub inició 35 flujos. El trabajo assistant-ai-v2 154982019681 falló en el paso de tocar la primera sugerencia. El exportador IFC se había insertado como primer botón. Se sitúa después de las consultas y se distingue cada sugerencia de las acciones en la prueba y la grabación. Playwright local 10/10 y record-assistant con veredicto ok sobre el cambio antes del commit. La nueva revisión vuelve a ejecutar los flujos de la PR. No se computan trabajos cancelados de revisiones anteriores como éxitos.

## Fase 7 · Validación móvil · 20/12/2026

La revisión 4662f94 pasó 35 flujos de Actions. Vercel confirmó que la pausa del proyecto había bloqueado la compilación. Tras reactivarlo el propietario, la Preview 3aqG9bZMQWJm5HE7BZRG5L3F3RhB quedó READY. La PR #384 sigue en borrador. El resultado de Actions se comprueba por commit.

En 844 × 390 la regla de acciones ocultaba las sugerencias del asistente. Ahora la lista permite desplazamiento táctil y se muestra la respuesta antes de la ayuda. En 390 × 844 se reserva el ancho de Sección. En horizontal la ayuda queda entre los controles superiores. La cámara táctil de entrada ajusta la envolvente de la planta, con margen para los controles. El giro reajusta solo una cámara inicial intacta. Las vistas de edificio, paseo y cámaras manuales no se sustituyen.

Reproducir con MOD_URL apuntando a la Preview, QA_PROJECT al JSON sintético y MOBILE_EVIDENCE a una carpeta de salida terminada en /. Ejecutar node tools/mod-qa/mobile-preview.cjs con Playwright y Chromium. Validar visualmente las capturas de inicio, pregunta y respuesta, ayuda, encuadre y rotación. La matriz comprueba el recorrido con la vivienda de prueba de 13 estancias y 46 objetos. Los resultados remotos se adjuntan a la PR para conservar el SHA desplegado.

### Pendientes para la aceptación

1. Revisar Home en escritorio y en teléfonos reales, acciones de entrada, foco, vuelta y navegación por fases. Recorrer la matriz de doce puntos y B1–B8 con proyecto vacío e importado.
2. En iOS y Android probar giro, teclado, cámara, permisos denegados, grabación, escucha, compartir, descargas y reapertura. Verificar los resultados de negocio además del acceso a cada módulo.
3. Completar o delimitar la cobertura comercial por familia desde catálogo a proveedor y oferta. Las pruebas de comparación son locales y sintéticas. Mantener explícitos los límites de geometría, costes en pendientes y tipos IFC del plan.
4. Confirmar Actions y Preview de la última revisión. Aceptación del propietario antes de fusionar o promover. Conservar copia final y revisar visibilidad del repositorio con el propietario.
Fase 7 · [HOME-01 a HOME-08, pruebas y límites](HOME-01-08.md). Resultado de la candidata en PR #384.

- 21/12/2026 · [Diseñar DIS-01 a DIS-12](DIS-01-12.md) · validación y evidencias en PR #384. Pendientes CI y móvil físico.
- 21/12/2026 · [Seguimiento DIS y auditoría ANA-01 a ANA-15](ANALIZAR-auditoria.md) · corrección de persistencia F0.2b y 31/31 locales.
- 21/12/2026 · [Cambios ANA](ANA-01-15.md) y [auditoría PRE](PRESUPUESTAR-auditoria.md). Evidencias en PR #384.
- 21/12/2026 · [PRE-01 a PRE-10 y ANA-13](PRE-01-10.md) y [auditoría Entregar](ENTREGAR-auditoria.md).
- [Entregar ENT-01 a ENT-06](ENT-01-06.md) · 99 accesos, 18 recorridos, salidas y retorno.
- [Auditoría transversal y prueba física de visores](TRANSVERSAL-VISORES.md) · Actions 422 pendiente de GitHub.
- 22/12/2026 · [CIERRE-11](CIERRE-11.md). Diagnóstico 422 escalado a GitHub. Corregidas pruebas ZIP locales. Sigue pendiente la CI remota.
- 22/12/2026 · [CIERRE-12](CIERRE-12.md). Avances en curvas, IFC y pruebas de materiales. Aceptación física pendiente.
- 22/12/2026 · [CIERRE-14](CIERRE-14.md). Actions sigue en 422, bloqueo externo. [CIERRE-15](CIERRE-15.md). 256 puntas contrastadas, sin mejoras de producto que recuperar, 133/133.
- 22/12/2026 · [CIERRE-16](CIERRE-16.md). IFC reversible sin diferencias en la vivienda completa, estancias exportadas y pérdidas explicadas.
- 22/12/2026 · [CIERRE-17](CIERRE-17.md). Aprobado y aplicado: terrazo sustituido y granito pulido añadido. Mármol y pizarra sin cambios.
- 22/12/2026 · [SUP-01 a 03](SUP-01-03.md) corregidas. [QA-13](QA-13.md): propuesta de CI local-first, pendiente de aprobación. En cola: examen premium QA-01 a QA-12 tras CIERRE-18.
- 23/12/2026 · Examen premium QA-01 a QA-12 corregido por bloques. [CIERRE-18](CIERRE-18.md) cerrado en local sobre `ceb450de`. [CIERRE-19](CIERRE-19.md): candidata, integración y retirada preparadas; pendiente de Preview, teléfonos y aprobación.

## En cola, después de CIERRE-18 y CIERRE-19
- **Piedras de Pascal (PSC).** Relevo: `docs/product/PROMPT-ESTADO-PIEDRAS-PASCAL.md` en la rama `claude/sculpt-psc50-seguridad` (`6a8f7e676ddf87b6dbe39cdafe5932c4d99a7225`). Hoy son laboratorios aislados.
  - **Decisión del propietario (22/12/2026):** al terminar las tareas de cierre, intentar integrar las piedras con metodología SCULPT y REA. Se hará en una rama propia, aparte de la candidata, piedra a piedra y con pruebas. Fusión, despliegue y cambios de contrato siguen necesitando su aprobación.
  1. Contrastar con la candidata sus hallazgos, hechos sobre `master`: GUID del IFC, giro de puertas al importar, material del peto, pintura en fachadas, huecos solapados, muebles al partir una estancia y seguridad (PSC-50).
  2. Lo que quede de su lista: PSC-57, 58 y 63, y los datos de prueba de PSC-36 y PSC-78. Otra sesión publica en esa pila: confirmar antes quién la continúa.
