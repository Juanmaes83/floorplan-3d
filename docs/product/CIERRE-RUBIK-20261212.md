# RUBIK · Matriz de cierre · 12/12/2026

[Documento Maestro](../ESTADO-MAESTRO-RUBIK-SOTA.md) · [Inventario y pruebas de origen](MATRIZ-TRAZABILIDAD-v1.12.md)

## Orden de trabajo

P0 bloquea una publicación o el uso con datos reales. P1 completa una decisión de compra o de diseño. P2 requiere validar demanda o hardware. P3 queda en investigación. Control significa conservar una prueba de regresión. Las prioridades son propuestas.

La revisión de diciembre prevalece sobre la columna histórica. Las filas heredadas documentan el alcance acreditado en su momento y el último trabajo identificado. Sin prueba reciente se debe contrastar cada fila con el Maestro y repetir su criterio sobre la candidata antes de declararla comercial. No reimplementar por un estado antiguo. La ubicación propuesta puede diferir del acceso vigente.

## Revisión de diciembre y decisiones SCULPT

|Prioridad y módulo|Alcance y evidencia|Profesional y beneficio del cliente|Acceso y resultado|Dependencia y prueba pendiente|
|---|---|---|---|---|
|P0 · Integración|#351 en master 609bf03d. #354 une #352 y #353. Previews distintas del producto público|Estudio y cliente identifican la versión entregada|Revisión → informe de aceptación|Contrastar los trabajos individuales, el árbol y el retorno. Autorizaciones separadas para fusionar y promover|
|P1 · Paisaje N1|#352 corrige cruces y rótulos. Evidencia privada f60 y f263|Arquitecto explica la llegada sin ocultar el portal|Entregar → P12 → Desde el paisaje → MP4|Comprobar f239/240 y acceso frente a ortofoto. Marcar senda inferida y conservar créditos. No repetir 600 imágenes para probar un rótulo|
|P1 · PAN-02|[Rama b4fd56b](https://github.com/Juanmaes83/floorplan-3d/tree/b4fd56b257d89b818d76c59b13f3de28e9731786/docs/qa/sculpt-estancia-360) fuera de #354. Par WebGL de estancia del modelo. HTML descargado en Preview desde ambas entradas|Interiorista compara dos suelos con su cliente en el mismo salón|Material board y Render → comparar → HTML local|Ensayar móvil físico, sala estrecha, techos y texturas propias. Verificar costura y escala. Aceptar solo diferencias de acabado y reflejos atribuibles|
|P1 · CAT-01/03|#349 transporta texturas opcionales al GLB. El selector de la rama usa materiales del visor|Decorador mantiene la referencia del proveedor|Ficha → Material board → A/B → especificación|Resolver SKU, unidad, orientación, licencia y falta de mapa. Reabrir ZIP y comprobar escala y referencia sin sustituir el producto|
|P1 · PAN-01 y VID-01|#353 admite pares propios 2:1, muestra y giro WebCodecs. Un giro desde una posición fija no recorre habitaciones|Comercial enseña el acabado elegido|Comparar → Vídeo y entrega → giro MP4|Validar el archivo de la estancia abierta a 2560 × 1440, decodificación completa y alternativa HTML si falta códec|
|P0 · Película P12|#348 simula el proveedor. En #353 Blender local solo admite dos GLB autorizados. No ofrecer como servicio general|Arquitecto entrega una película sin instalar Blender|P12 → Elegir efecto → Generar película → Revisar → MP4. ZIP en Herramientas|Aislar cada trabajo, validar entradas, límites y permisos. Probar dos proyectos inéditos y paisaje, cancelar, recuperar tras cierre, evitar gasto duplicado y comprobar vídeo real|
|P0 · ENT-02 y GOV-08|P7 actual y descarga local con huella son circuitos distintos. Pendiente el original grande alojado|Estudio controla acceso y cliente obtiene el original|Entregar → añadir original → enlace privado|Autorizar almacenamiento, caducidad y costes. Probar archivo mayor de 4 MiB, SHA idéntico, acceso ajeno denegado y revocación. Una copia ya descargada queda fuera del enlace|
|P0 · ENT-05|#353 permite compartir o copiar una respuesta. Falta registro persistente|Cliente comunica su opción al interiorista|Comparación móvil → enviar elección → revisión del profesional|Vincular proyecto, revisión, habitación, referencia A/B y entrega. Rechazar respuesta obsoleta. Solo confirmar cambia el proyecto y deshacer lo restaura|
|P2 · Render avanzado|#350 laboratorio aislado. Sin acceso comercial demostrado|Visualizador conserva el encuadre del cliente|Render → calidad → imagen original|Medir tiempo, memoria y cancelación en HD, 2K y 4K con GPU real. Comparar luz de GLB con visor y mantener captura rápida|
|P1 · Presentación|Panel y recorrido existentes. Diferenciar previa y grabación|Arquitecto evita enviar una prueba involuntaria|Presentar → vista → reproducir o grabar|Comprobar que Capas y Asistente no tapen maqueta o diálogos. Repetir observación, compartir y regrabar|
|P1 · Blueprint y Despiece|Visores con selector de estancia y acciones técnicas|Delineante y constructor explican cotas y montaje|Mostrar → planta o estancia → lámina o vídeo|Comparar con Presentación a 390 y 1440 px. Mismo Volver, Capas y estado activo. Cotas y piezas deben pertenecer a la estancia|
|P1 · Reformas e imagen|Separar D1 de FOT-01 y de las propuestas simuladas|Reformista delimita qué se modifica|Reformas → zona → antes/después|Verificar consentimiento, zonas protegidas y precio antes de invocar IA. Sin proveedor rotular simulación|
|P1 · Planificación y presupuesto|Existen mediciones y planificación. Evitar doble cálculo|Jefe de obra justifica un cambio de coste al propietario|Presupuestar → partida → hito → evolución|Cruzar cantidad, unidad, fuente y revisión con la ficha. Modificar una partida y comprobar total, Gantt y exportación|
|P1 · Asistente|Consulta y propuestas revisables. Confirmar disponibilidad de cada proveedor|Técnico explica cifras y cliente conoce su origen|Asistente contextual → fuente → propuesta|Probar sin red, sin credenciales y con revisión antigua. Sin aplicación silenciosa ni envío automático|
|P1 · Visita y Entregar|Visita, giro panorámico y película son experiencias distintas|Agente inmobiliario elige el formato apto para el móvil del cliente|Entregar → Visita 3D, Comparar 360° o Película|Probar navegación, punto fijo y vídeo por separado. Portada con requisito de red, formato y tamaño. Acceso externo sin cuenta de Vercel|

### Regla de interfaz

Cabecera común con nombre del módulo, proyecto o demostración, planta y Volver. Lienzo despejado. Abajo, Mostrar y acciones del modo. Reservar la acción principal para el siguiente resultado. Agrupar ajustes avanzados, usar el mismo nombre en Home, catálogo, editor y Entregar. Probar teclado, cierre, foco y retorno sin perder cámara ni selección. En móvil comprobar que ninguna acción dependa de arrastrar una fila cortada.

## Inventario por identificador

Cada bloque fija a quién sirve, qué recibe el cliente y dónde encontrarlo. Las excepciones de diciembre figuran arriba. La evidencia base de cada ID se consulta en la matriz de origen.

### Gobierno

Estudio y administración · Configuración y control de publicación → acta de servicio y garantías de acceso del cliente.

Historial D1, registro K9, CI, entorno, legal, hardware, cuentas y enlaces. §§2, 4 y 6–10.

|ID y capacidad|Estado de origen y alcance|Trabajo identificado|Dependencia|Prioridad|Comprobación de cierre|
|---|---|---|---|---|---|
| GOV-01a · Fusionar Render IA D1 | Resuelto y validado · Fusión con CI verde | Conservar cobertura | — | Control | Revalidar Fusión con CI verde |
| GOV-01b · Configurar entorno de Render IA | Resuelto y validado · Variables en Production y Preview | Conservar cobertura | — | Control | Revalidar Variables en Production y Preview |
| GOV-01c · Promote de Render IA | Resuelto y validado · Activo en Production desde el 09/11 | Conservar cobertura | — | Control | Revalidar Activo en Production desde el 09/11 |
| GOV-09a · Acreditar el modelo antes del Promote | Objetivo superado por otra solución · Sustituida por GOV-09b | Conservar cobertura | — | Control | Cerrado por sustitución |
| GOV-09b · Confirmar modelo en el registro de Production | Resuelto y validado · Una ejecución real | Conservar cobertura | — | Control | Revalidar Una ejecución real |
| GOV-02 · Cerrar o archivar PR obsoletas | Resuelto y validado · Higiene puntual cumplida; pasa a regla del protocolo | — (regla permanente del protocolo) | — | Control | Revalidar Higiene puntual cumplida; pasa a regla del protocolo |
| GOV-03 · Registro único de capacidades | Parcialmente desarrollado · El registro acompaña el estado de cada capacidad. La prueba de una candidata cubre su SHA y entorno. | VT: comprobar sellos y enlaces con cada entrega | — | P2 | Cada capacidad anunciada tiene estado, SHA y prueba en un solo registro |
| GOV-04 · Documentación de la rama de preparación a master | Resuelto y validado · Documentos de gobierno en master | Conservar cobertura | — | Control | Revalidar Documentos de gobierno en master |
| GOV-05 · Revisión jurídica y privacidad | Depende de una decisión externa · Ninguna revisión profesional | DJ: contratar asesor; condiciones, retención, licencias, consentimientos de imagen y personas | Propietario | P0 | Dictamen firmado y textos legales publicados |
| GOV-06a · Autenticación y cuotas por profesional | Parcialmente desarrollado · No hay cuentas, sesiones, roles ni CSRF | AMP: de tester en variable de entorno a cuenta de profesional; sesiones, roles, CSRF, cuota durable | GOV-05 | P0 | Cuenta individual con cuota y gasto propios en Production, con pruebas adversarias |
| GOV-06b · Plataforma multiusuario avanzada | No desarrollado · — | NUE | GOV-06a | P3 | Equipos y organizaciones con permisos probados |
| GOV-07 · Hardware real y resiliencia WebGL | Parcialmente desarrollado · Software resiliente; sin matriz física | VT: banco iOS, Android y GPU de escritorio | Dispositivos | P0 | Matriz física firmada para los recorridos de la beta |
| GOV-08 · Publicación segura de enlaces de cliente | Integrado con límites de alcance · S1, S2, S3 y aislamiento; Blob público mantiene acceso directo hasta retirada | AMP: S4 cuotas y S5 almacén privado con enlaces opacos | GOV-06a | P0 | S4 y S5 integrados con prueba aislada |

### Home

Profesional que inicia proyecto · Inicio → ficha y ejemplo navegable para explicar el resultado al cliente.

Perfiles y demos existentes, fichas por tipología y rutas efectivas. §§2, 4, 6 y 10.

|ID y capacidad|Estado de origen y alcance|Trabajo identificado|Dependencia|Prioridad|Comprobación de cierre|
|---|---|---|---|---|---|
| HOM-01 · Home por profesión | Resuelto y validado · En la URL pública | Conservar cobertura | — | Control | Revalidar En la URL pública |
| HOM-02 · Perfil Constructora | Resuelto y validado · En la URL pública | Conservar cobertura | — | Control | Revalidar En la URL pública |
| HOM-03 · «Nuevos servicios IA» en la Home | Resuelto y validado · Cuatro estados honestos | Conservar cobertura | GOV-03 | Control | Cerrado; se actualiza con cada activación |
| HOM-04 · Demostraciones guiadas en la Home | Integrado con límites de alcance · La ficha Reformas → Piso reúne el vídeo con capítulos, la visita y la entrega de esa revisión. La demo 4D conserva el límite de cubierta. | VP: revisión visual del conjunto en el entorno del piloto | — | P2 | Revisión visual aprobada |

### Entregas

Dirección de proyecto · Entregar → paquete, portal o enlace de revisión para el propietario.

Visita, seguridad, E3, comparativas, K11, lotes y portal. §§2 y 5–6.

|ID y capacidad|Estado de origen y alcance|Trabajo identificado|Dependencia|Prioridad|Comprobación de cierre|
|---|---|---|---|---|---|
| ENT-01 · Visita 3D del cliente | Integrado con límites de alcance · Visita de una planta, joystick, vista aérea, destino y entrada desde un punto válido. | AMP: visita de varias plantas y recorrido compartido | GOV-08 S4/S5 | P1 | Visita multiplanta con enlace caducable y prueba pública dirigida |
| ENT-02 · Seguridad del enlace de cliente | Integrado con límites de alcance · Revocación, caducidad y limpieza manual; sin Cron | AMP: S4/S5 (comparte corte con GOV-08) | GOV-06a | P0 | Igual que GOV-08 |
| ENT-03 · Story y plantillas hacia el cliente | Experimental o laboratorio · Solo laboratorio; herramientas Node fuera del producto | CON: E3, recetas sobre la interfaz y el modelo existentes | ENT-04 (E2) | P1 | E3 integrado con aceptación visual |
| ENT-04 · Dossier antes/después con presupuesto rotulado | Integrado con límites de alcance · Comparador, orden de cambio e Historia del cambio con vigencia. El prototipo Ferrow continúa en su [encargo propio](../ESTADO-MAESTRO-RUBIK-SOTA.md#encargo-inmediato--claude-code-3). | VP: validar el recorrido profesional. AMP: extras de una propuesta vinculados a su revisión. | — | P1 | Evidencia de aceptación y revisión profesional del recorrido de entrega |
| ENT-05 · Fichas de imagen trazables | Parcialmente desarrollado · PNG y ZIP de Blender con la vista, cámara, planta y revisión elegidas. Retorno al capítulo y bloqueo de salidas obsoletas. Comparación de Imagen IA acreditada con simulación. | AMP: E4, persistir imagen enviada, cámara y revisión y completar FF&E (comparte corte con IMG-12) | IMG-12 | P1 | Ficha exportable con origen, revisión, materiales y leyenda IA |
| ENT-06 · Lotes de entrega con coste y cancelación | No desarrollado · — | NUE sobre IMG-04 y ENT-05 (E6) | IMG-04, GOV-06a | P1 | Lote con coste previo, cancelación y ZIP |
| ENT-07 · Portal profesional y white-label | No desarrollado · La marca en documentos ya existe y no cuenta como portal | NUE (E7) | GOV-06b, GOV-05 | P1 | Portal con aceptación y firma |

### Imagen y cámara

Visualizador · Render y cámara → imagen documentada para elegir conociendo coste y fidelidad.

Etiquetas y costes D1, calidad prevista, catálogo, estilos, recetas, referencias, retoque, cámara 2D y trazabilidad K11/K12. §§4–7.

|ID y capacidad|Estado de origen y alcance|Trabajo identificado|Dependencia|Prioridad|Comprobación de cierre|
|---|---|---|---|---|---|
| IMG-01 · Textos completos en la exportación | Resuelto y validado · Revisión humana con acabados pendiente | VP menor | — | Control | Cerrado con revisión residual |
| IMG-02 · Consumo, coste y registro por imagen | Resuelto y validado · Coste estimado `null` sin tarifas | Conservar cobertura | — | Control | Revalidar Coste estimado `null` sin tarifas |
| IMG-03 · Calidad explícita y coste previsto | No desarrollado · — | AMP: lista cerrada de calidad y coste previsto con `js/render-cost-core.js` | ECO-01 | P3 | Tres calidades con coste previsto mostrado antes de generar |
| IMG-04 · Confirmación de gasto y lotes | Parcialmente desarrollado · Sin tope global en Production | CON: integrar #258 y ampliar el libro común a `api/render.js` | GOV-06a, #258 | P0 | Tope global y confirmación previa en Production |
| IMG-05 · Catálogo amplio de suelos | Parcialmente desarrollado · Sin espiga, porcelánico ni piedra. La lista del render es independiente de la biblioteca de superficies del editor (`js/surface-catalog.js`) | AMP + CON: derivar la lista del render de la biblioteca de superficies con licencias (BIB-01), en lugar de mantener otra lista | BIB-01 | P2 | Una sola biblioteca de suelos con licencia, usada por editor y render |
| IMG-06 · Paredes y techos | Parcialmente desarrollado · Sin techos, panelado ni pared de acento | AMP + CON, mismo corte que IMG-05 | BIB-01 | P2 | Igual que IMG-05, con techos |
| IMG-07 · Iluminación del render IA | Infraestructura reutilizable, sin función específica · La iluminación existe en 3D, no en el render IA | CON: capturar la vista con la hora elegida y añadir una clave cerrada de luz | IMG-03 | P2 | Tres ambientes de luz con prueba simulada y una real autorizada |
| IMG-08 · Estilos | Parcialmente desarrollado · 4 estilos | AMP | — | P2 | Estilos ampliados con revisión visual |
| IMG-09 · Decoración visual | No desarrollado · — | AMP de la receta visual | IMG-10 | P3 | Revalidar — |
| IMG-10 · Intensidad de cambio | Simulado · Simulación local rotulada | AO: proveedor real tras P3 | GOV-05, IMG-04 | P2 | Ejecución real autorizada y conciliada |
| IMG-11 · Presets por estancia | Simulado · Cubre cocina y baño como recetas de producto, en simulación. No cubre salón ni dormitorio, ni el Render IA real | AMP: reutilizar `PromptRecipeV1` como presets del Render IA y añadir salón y dormitorio | IMG-10, activación de P2 | P2 | Presets por estancia en el render real, con prueba simulada y una real autorizada |
| IMG-12 · Variantes, comparador y favoritos | Parcialmente desarrollado · Se pierden al cerrar | AMP: persistir resultado, vista de origen y revisión (E4) | IMG-04 | P2 | Variantes persistidas y comparables |
| IMG-13 · Biblioteca visual del estudio | Parcialmente desarrollado · Local por navegador; sin estudio autenticado | CON con CAT-02 y GOV-06a | GOV-06a, GOV-05 | P2 | Biblioteca compartida por estudio con licencias |
| IMG-14 · Edición por zona | Simulado · Simulación | AO | GOV-05, IMG-04 | P2 | Ejecución real autorizada |
| IMG-15 · Referencia estética propia | Simulado · Simulación | AO | GOV-05 | P2 | Ejecución real autorizada |
| IMG-16 · Coherencia entre vistas | No desarrollado · — | NUE pequeño sobre IMG-08 e IMG-12 | IMG-12 | P3 | Receta guardada en el proyecto y reaplicada |
| IMG-22 · Panel de consumo IA | Infraestructura reutilizable, sin función específica · Datos en logs, sin panel | CON+UI sobre el libro común | IMG-04 | P2 | Panel con coste por imagen y lote |
| CAM-01 · Cámara posicionable desde el plano 2D | Infraestructura reutilizable, sin función específica · Hoy el plano muestra la cámara, pero no la coloca | CON: invertir el minimapa para fijar la pose y guardarla como vista | — | P2 | Colocar, guardar y renderizar una vista desde el 2D |

### Personas, foto y mueble

Interiorista · Reformas y Amueblar → propuesta visual con procedencia para valorar escala y uso.

Simulación FOT-01, derechos, MUE-01 existente, reconstrucción y propuestas de escena. §§5–6.

|ID y capacidad|Estado de origen y alcance|Trabajo identificado|Dependencia|Prioridad|Comprobación de cierre|
|---|---|---|---|---|---|
| PER-01 · Personas genéricas | No desarrollado · Prohibido por diseño | NUE + DC | IMG-12, ECO-01, GOV-05 | P3 | Revalidar Prohibido por diseño |
| PER-02 · Personas reales con consentimiento | Depende de una decisión externa · — | DJ + NUE | GOV-05, GOV-06a, PER-01 | P0 | Revalidar — |
| PER-03 · Narrativas «Así se vive» | No desarrollado · — | NUE | PER-01, ENT-05 | P3 | Revalidar — |
| FOT-01 · Reforma sobre la foto del cliente | Simulado · Simulación rotulada; proveedor real no activado | VT+AO: #258, Preview aislado, ejecución real autorizada | GOV-05, IMG-04, GOV-06a | P2 | Prueba real con consentimiento, coste conciliado y aceptación |
| FOT-02 · Foto a espacio métrico editable | No desarrollado · — | INV | Validación métrica | P3 | Revalidar — |
| MUE-01 · «Trae tu mueble» simple | Resuelto y validado · Volumen genérico; la foto es solo referencia | Conservar cobertura | — | Control | Revalidar Volumen genérico; la foto es solo referencia |
| MUE-02 · Foto a mueble 3D reconstruido | No desarrollado · — | INV | MUE-01, presupuesto IA | P3 | Revalidar — |

### Catálogos

Interiorista y compras · Catálogo y Material board → ficha de producto verificable para el comprador.

Escalado de estudio, SKU, vinculaciones, proveedores y licencias. §§5–6.

|ID y capacidad|Estado de origen y alcance|Trabajo identificado|Dependencia|Prioridad|Comprobación de cierre|
|---|---|---|---|---|---|
| CAT-01 · Catálogo del profesional como referencia del render | Simulado · Simulación | VT+AO (mismo corte que FOT-01) | GOV-05, K11 | P1 | Igual que FOT-01 |
| CAT-02 · Catálogos con fichas, SKU y medidas | Experimental o laboratorio · Piloto local por navegador | CON con GOV-06a; VP con un estudio real | GOV-06a, GOV-05 | P1 | Catálogo de un estudio real con licencias registradas |
| CAT-03 · Productos 3D colocables y presupuestados | Parcialmente desarrollado · Piloto C1–C4 con dos GLB propios | AMP: productos validados a escala comercial | CAT-02 | P1 | Productos reales de un fabricante con permiso |
| BIB-01 · Biblioteca propia con licencias | Parcialmente desarrollado · Materiales; no muebles | CON: integrar #255 y unificar el registro de licencias | #255 | P2 | Registro de licencias por activo, comprobado en CI |

### Vídeo y panorama

Promotor · Presentar y Entregar → giro o película para inspección remota.

B/D y captura de vídeo, clip, panoramas y vídeo generativo. §§4–6.

|ID y capacidad|Estado de origen y alcance|Trabajo identificado|Dependencia|Prioridad|Comprobación de cierre|
|---|---|---|---|---|---|
| VID-01 · Animación determinista | Parcialmente desarrollado · El recorrido Cinematográfico y Por paradas, y el MP4 4D, siguen sus contratos. Los MP4 de A‑06 tienen aprobación visual y su kit está en una [candidata propia](../ESTADO-MAESTRO-RUBIK-SOTA.md#cola-de-entrega-y-comprobaci%C3%B3n). | AMP: clip independiente por estancia y vídeo desde imágenes aprobadas | ENT-05 | P1 | Vídeo desde imágenes aprobadas |
| PAN-01 · Panorama conceptual | No desarrollado · — | NUE + DC | IMG-03 | P1 | Revalidar — |
| PAN-02 · 360 del modelo 3D real | No desarrollado · — | AMP: capturar 6 caras desde la escena y componer. Sin IA ni coste por imagen | — | P1 | Panorama del modelo real, rotulado |
| VID-02 · Vídeo generativo | No desarrollado · — | NUE + DC | Presupuesto por segundo | P3 | Revalidar — |

### Editor, presentación 3D y preflight

Proyectista · Diseñar, Revisar y Presentar → modelo revisado y vistas comprensibles para el cliente.

NAV‑3D, K4/UX-03, inspección, sol, pasos móviles, amueblar experimental y ProposalV1. Revisar UX‑12/13 con activos autorizados y profesionales. §§2 y 5–7.

|ID y capacidad|Estado de origen y alcance|Trabajo identificado|Dependencia|Prioridad|Comprobación de cierre|
|---|---|---|---|---|---|
| UX-07 · Comparador antes/después | Resuelto y validado · Solo lectura desde Variantes | Conservar cobertura | — | Control | Revalidar Solo lectura desde Variantes |
| UX-22 · Minimapa en el paseo | Resuelto y validado · Sin móvil físico | Conservar cobertura | GOV-07 | Control | Revalidar Sin móvil físico |
| UX-23 · Accesos por estancia | Resuelto y validado · — | Conservar cobertura | — | Control | Revalidar — |
| UX-25 · Abrir o cerrar todas las puertas | Resuelto y validado · — | Conservar cobertura | — | Control | Revalidar — |
| UX-09 · Maqueta blanca | Parcialmente desarrollado · — | VT: prueba con el ID | — | P1 | Prueba propia en CI |
| UX-05 · Selector agrupado de modos | Parcialmente desarrollado · — | VT + UI | — | P1 | Prueba propia en CI |
| UX-03 · Panel contextual con KPI | Integrado con límites de alcance · Conectado al editor. El área de pared supone 2,8 m de altura y no descuenta huecos, aunque `js/quantity-core.js` sí lo calcula | COR + CON: tomar el área de pared de `quantity-core` y la altura real de la planta | — | P1 | El panel y el presupuesto dan la misma superficie de pared |
| UX-08 · Cotas en vivo | Resuelto y validado · — | Conservar cobertura | — | Control | Revalidar — |
| UX-04 · Ayudas y atajos | Integrado con límites de alcance · Conectado. Los toasts con cifras no son sistemáticos | UI menor: toasts con el cambio en cada edición geométrica | — | P1 | Cada edición geométrica informa del cambio |
| PRE-01 · Preflight de integridad | Integrado con límites de alcance · Pendientes de acreditar los consumidores futuros | CON: un único contrato de propuesta y vigencia | — | P1 | Toda propuesta muestra impacto y se aplica en un paso deshacible |
| UX-11 · Acabado de pared desde el 3D | Parcialmente desarrollado · Sin entrada desde el 3D; sin acabado por pared individual | CON: selección 3D de muro hacia el diálogo existente; AMP de modelo para la pared de acento | UX-03 | P1 | Doble clic en una pared del 3D abre su acabado, con deshacer |
| UX-12 · Amueblar por estancia | Experimental o laboratorio · Experimental; biblioteca sin licencias amplias | VP + AMP con BIB-01 | BIB-01 | P1 | Aceptación visual con profesionales |
| UX-13 · Recetas de estilo | Experimental o laboratorio · Experimental | VP | UX-12 | P1 | Igual que UX-12 |
| UX-24 · Sugerir el tipo de estancia | Implementado, pendiente de validación · Integrado; sin validación independiente ni Production | VAL: validación independiente y despliegue | — | P1 | Sugerencia aceptable con deshacer y una sola heurística |
| UX-10 · Píldora de inspección | Infraestructura reutilizable, sin función específica · Los datos existen en los paneles de UX-03 | UI: mostrar al pasar el cursor los datos que ya calcula el panel | UX-03 | P1 | Píldora con los datos del panel, sin seleccionar |
| UX-26 · Intercambiar usos de estancias | Implementado, pendiente de validación · Integrado; solo nombre y tipo, sin validación independiente ni Production | VAL: validación independiente y despliegue | UX-24 | P1 | Acción única con deshacer |
| UX-21 · Panel de sol | Parcialmente desarrollado · — | UI | — | P1 | Revalidar — |
| LUZ-01 · Iluminación ambiental | Infraestructura reutilizable, sin función específica · Sin plan de iluminación | CON: luminarias R02-A + modo noche. Sin lux (K9) | R02-A | P2 | Plan visual rotulado «sin cálculo» |
| UX-14 · Move Rooms topológico | No desarrollado · — | INV | Solver | P1 | Revalidar — |

### Obra

Constructor · Presupuestar y Planificar → coste y secuencia de obra explicables al promotor.

Obra calculada, fábrica ilustrativa, pasos libres y apertura de MSPDI en herramientas externas. §§2, 5 y 7.

|ID y capacidad|Estado de origen y alcance|Trabajo identificado|Dependencia|Prioridad|Comprobación de cierre|
|---|---|---|---|---|---|
| OBR-01 · Pendientes de FT3D-8 | Resuelto y validado · — | Conservar cobertura | — | Control | Revalidar — |
| OBR-02 · Fantasma de la siguiente tarea | Resuelto y validado · Solo con plan de la misma revisión | Conservar cobertura | — | Control | Revalidar Solo con plan de la misma revisión |
| OBR-03 · % del plan y coste planificado | Resuelto y validado · Rotulado como planificado | Conservar cobertura | — | Control | Revalidar Rotulado como planificado |
| OBR-04 · Muros de carga declarados y pasos libres | Parcialmente desarrollado · Muros de carga sí; pasos libres no | CON: capa de pasos libres a partir de `route.cjs` y `layout-review`, rotulada como geometría del modelo | — | P1 | Capa de pasos libres con la anchura limitante |
| OBR-05 · Exportar a MS Project o GanttProject | Infraestructura reutilizable, sin función específica · Formato propio | AMP: adaptador MSPDI XML sobre el mismo `serialize` | — | P1 | Archivo que abren MS Project y GanttProject, con prueba de ida |

### Interoperabilidad

Técnico BIM · Importar y Exportar → plano o modelo intercambiable con unidades comprobables.

Calibración raster, R01, alineado externo, DXF, IMDF y métricas de IFC/foto/LiDAR según fuente. §§5–7.

|ID y capacidad|Estado de origen y alcance|Trabajo identificado|Dependencia|Prioridad|Comprobación de cierre|
|---|---|---|---|---|---|
| G-06 · Medir sobre el plano importado | Parcialmente desarrollado · Solo distancia. Sin área ni conteo | AMP: área y conteo sobre `tracing-core` | — | P2 | Medir área y contar sobre el plano calibrado |
| G-01 · Auditoría del plano importado | Experimental o laboratorio · Laboratorio no validado | VT: F2 con 20 planos reales autorizados | GOV-05 | P2 | F2 superado |
| G-08 · Alinear dos planos | Objetivo superado por otra solución · Superado para proyectos nativos; queda el caso de dos planos externos | AMP pequeño: segundo plano externo como calco con registro de dos puntos | — | Control | Calco de un segundo plano registrado sobre una planta |
| G-02 · Exportación DXF profesional | Integrado con límites de alcance · Archivo → Exportar planta activa en DXF. DXF 2D con capas y cotas. Reimportación con escala estimada y reconocimiento heurístico de huecos | VP: apertura en dos CAD y revisión del nombre exportado en el entorno afectado | — | P2 | DXF con capas, cotas y leyenda existente/demoler, abierto en dos CAD |
| G-07 · Exportación IMDF | Redundante o candidato a descarte · Valor ★★ para un público de mapas de interior, no de reforma | DC: proponer descarte o aplazamiento | G-02 | P3 | Decisión del propietario |
| G-04 · Foto, LiDAR o IFC a espacio métrico | No desarrollado · — | INV | — | P3 | Revalidar — |

### Asistente, generación y negocio

Estudio y dirección · Asistente, propuesta y gestión de cuenta → decisión trazable antes de modificar o contratar.

M05, ProposalV1, módulo local, Prueba C, simulación y aplicación revisable, tarjeta de plantas, distribución paramétrica, coste y piloto. §§5–7 y 10.

|ID y capacidad|Estado de origen y alcance|Trabajo identificado|Dependencia|Prioridad|Comprobación de cierre|
|---|---|---|---|---|---|
| AG-0 · Contratos, permisos, telemetría y costes | Parcialmente desarrollado · Faltan sesiones, tenant, roles y CSRF | AMP desde P3 | GOV-06a | P0 | Contrato con identidad real |
| AG-1 · Asistente de consulta | Integrado con límites de alcance · Consulta guiada sin LLM; generativo desactivado | AO: Prueba C con GO de gasto; VT: pruebas propias de 3 herramientas sin probar | GOV-06a, Prueba C | P1 | Prueba C superada con modelo real y tope |
| AG-2 · Propuestas revisables con diff | Integrado con límites de alcance · Material de suelo y mover objeto | AMP | AG-1 | P1 | Más operaciones con diff |
| AG-3 · Aplicar con confirmación y deshacer | Integrado con límites de alcance · Solo local | AMP | AG-2, GOV-06a | P1 | Aplicación remota con sesión |
| AG-4 · Orquestar renders | Parcialmente desarrollado · Sin lote con coste | CON con IMG-04 | IMG-04 | P1 | Lote orquestado con coste previo |
| AG-5 · Capacidades avanzadas | No desarrollado · — | INV | MUE-02, GEN-01 | P1 | Revalidar — |
| AST-01 · Onboarding con tarjetas | Integrado con límites de alcance · Guía, importación y siguiente acción; sin tarjeta de plantas | UI: tarjeta que abra «Añadir planta» de `building-ui` | — | P2 | Tarjeta de plantas conectada |
| GEN-01 · Generación paramétrica de distribuciones | Infraestructura reutilizable, sin función específica · No genera tabiquería ni estancias | NUE (el motor de distribución) + CON (reutiliza revisión, propuesta y deshacer) | PRE-01, criterios profesionales | P2 | Distribuciones válidas para el validador canónico, con ranking explicado |
| ECO-01 · Medición de coste por imagen y lote | Parcialmente desarrollado · Núcleo puro | CON: cargarlo y alimentarlo con el libro común | IMG-04 | P0 | Coste por imagen aceptada medido en la beta |
| ECO-02 · Paquetes y precios comerciales | Depende de una decisión externa · Hipótesis de 19 a 249 € | DC | ECO-01, ECO-03 | P2 | Precios validados con la beta |
| ECO-03 · Piloto con 5 profesionales | No desarrollado · — | VP + AO | Hito B técnico | P3 | Informe del piloto con tiempos, bloqueos y coste |

## Piezas reutilizables del Maestro

|Línea|Alcance y condición de continuidad|
|---|---|
| OP-01 / OP-02 / OP-03 / OP-04 | Persistencia A0/F0 y rollout. OP‑02 integrado con validación en GPU/móvil cuando cambien consumidores. DXF y RoomPlan integrados con pruebas externas y sus límites. |
| OP-05 / OP-06 / OP-07 / OP-08 / OP-09 / OP-10 / OP-11 / OP-12 | GLB privado, selección múltiple, curvas, escaleras, plantillas, Blender A‑06/A‑07 y vínculo de C6 Blender con autoridad F0/Studio, ambientación lote 02 y MCP por permisos. §§4–6. |
| RG-01 / RG-02 / R01 / R02 / R03 | Foto y recetas simuladas, evaluación de planos, R02-A conectado en su alcance y B por definir, y R03 integrado con aceptación profesional pendiente. §5. |
| Simulator A / B / C / D / E / F | A, B, C/C-bis y E integrados. D conserva el gate de captura. F queda en HOLD. §5. |

## Aceptación de cada versión

|Recorrido|Evidencia necesaria|
|---|---|
| Crear/importar plano | Referencias, escala, cotas y geometría con procedencia; discrepancias visibles |
| Editar 2D/3D | Muros, puertas, estancias, mobiliario; deshacer/rehacer; cámara y regreso |
| Persistencia | Guardar, cerrar, restaurar, copia/backup cuando corresponda, recuperación de error; datos idénticos |
| Analizar/Presupuestar | Cantidades, partidas, precios, procedencia, calendarios y revisión sin cambios silenciosos |
| Presentación y navegación | Móvil y escritorio, sin doble mapa, destino accesible, salir, Atrás, foco y scroll |
| Entregar | Documento, imágenes, vídeo o ZIP anunciados realmente descargados, legibles/decodificables, revisión correspondiente |
| Cliente externo | Solo lectura, permisos, portada clara, disponibilidad online/offline veraz |
| Integridad y seguridad | Sin filtración entre proyectos, credenciales ni datos de otros clientes, ni gasto sin confirmación |
| Compatibilidad | Entornos requeridos claramente identificados con PASS/FAIL/SKIP/NOT_RUN |
| Verificación independiente | Codex y revisión humana documentadas por SHA |

Registrar SHA, árbol, URL, entorno, dispositivo y resultado por recorrido. Distinguir PASS, FAIL, SKIP y NOT_RUN. Una simulación verde solo acredita el contrato.
