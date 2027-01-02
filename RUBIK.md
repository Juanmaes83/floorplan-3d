# RUBIK SOTA · Documento único

**Es el único documento que dice qué hay, qué falta y qué toca hacer.** Los demás informes, planes y handoffs se borraron el 31/12/2026 por orden de Juanma. Si algo no coincide con el código, manda el código y se corrige aquí.

Rama donde vive: `claude/union-piedras-tanda1`, en `Juanmaes83/floorplan-3d` (repositorio **público**).

| Si necesitas | Ve a |
|---|---|
| Saber qué hacer ahora | §2 |
| Qué está hecho y qué no, una por una | §5 y §6 |
| Lo que espera a otros o a Juanma | §3 y §4 |
| Preparar la máquina y pasar pruebas | §8 |
| Reglas y permisos | §9 |
| Un informe antiguo borrado | §10 |

## 1. Dónde estamos

| | |
|---|---|
| Producto al día | `claude/union-piedras-tanda1`. Último cambio de la aplicación: `beeeafdd6c9b80be3c8a5464d5fc497e706e1861`; lo posterior son pruebas y documentos |
| `master` | `74169a16278d45287014cb787bcfa1644cfb5ed1`. La unión lo contiene entero |
| Producción (lo que ve el público) | **No es `master`**: es `b7ed3e42` (PR 347, 11/12/2026), cuatro fusiones por detrás. Los despliegues posteriores figuran cancelados por la regla *Ignored Build Step* de Vercel. Comprobado el 02/01/2027: la portada publicada coincide con ese commit. **Nada de la unión está en producción** |
| Lo que Juanma prueba en los teléfonos | `8c65e71d49e8805e30ef939f238ccdd4de3b80dc`, en la única Preview autorizada. El enlace lo tiene Juanma; nunca se escribe aquí |
| Pruebas automáticas | 549 archivos en Chromium sobre `6f54f1d7`: 545 en verde y 4 pruebas anticuadas, corregidas después. Tras el último cambio, los 164 archivos afectados en verde (1.082 pruebas). Guardado, entrega, exportación y presentación, también en Firefox y WebKit |
| Tras borrar los documentos | 256 archivos de prueba, 2.490 pruebas, 0 fallos, sobre `104b91ae`: todas las que no abren navegador, el recorrido general y la guarda de idioma |
| Sin comprobar | Teléfonos reales, ordenador con tarjeta gráfica y programas de escritorio. Cuatro pruebas se saltan solas: dos piden Blender, una un servicio oficial y otra el validador de MS Project |

**La unión solo recibe trabajo ya validado.** Lo nuevo se hace en su propia rama y se fusiona cuando pasa todas las pruebas (§9.1).

## 2. Qué hacer ahora, en este orden

### 2.0 Cola de trabajo

Se coge la primera sin cerrar. Cada fila se actualiza en el mismo avance (§9.1).

| Orden | Tarea | Rama | Estado |
|---|---|---|---|
| 0 | Fallos que traiga Juanma de los teléfonos (§2.1) | la unión | Ninguno por ahora |
| 1 | Pantallas en inglés, bloques 1 a 6 (§2.2) | `claude/ingles-pantallas` | **Hecho**, los 6 bloques |
| 2 | Batería completa, Firefox, WebKit y vídeos; fusionar en la unión (§2.4) | la misma | **Parada el 02/01/2027 por orden de Juanma.** Batería completa sobre `0a5aaa6c`: 47 de unos 558 archivos terminados, los 47 en verde. Faltan el resto, Firefox, WebKit y vídeos. No fusionada en la unión |
| 3 | Paso a `master`: nota de cambios, Preview, comprobación y fusión (§2.3) | la unión | Empezado: vuelta atrás ensayada y estado real de producción aclarado (§2.3). Falta todo lo demás |
| 4 | Conectar lo escrito y suelto: calidad 3D adaptable, coste por imagen, guardado nuevo (§6.5) | una por pieza | Pendiente |
| 5 | Cerrar lo que está a medias en el editor y las entregas: UX-10, UX-11, UX-05, CAM-01, ENT-05, IMG-12, LUZ-01, OBR-04, PAN-02 (§5) | una por pieza | Pendiente |
| 6 | Suelos, paredes, techos, luz y calidad del render desde el catálogo del editor: IMG-03, IMG-05 a IMG-07, IMG-22 (§5) | una por pieza | Pendiente |
| 7 | Límites conocidos (§6.6) y decisiones menores 11 a 13 (§4) | una por pieza | Pendiente |
| 8 | Dividir estancias, objetos en pared, señalar y preguntar, tipos de muro (decisión 8) | una por pieza | Pendiente |
| 9 | Selección múltiple, plantillas de vivienda, dos vistas a la vez (§6.2 y §6.3) | una por pieza | Pendiente |
| 10 | Comprobaciones del plano con norma citada (§6.1) y escaneos (§6.4) | una por pieza | Pendiente |
| 11 | Botones de los diálogos: unos llevan borde y otros parecen texto suelto (p. ej. territorio, calibrar, Mis proyectos). Unificar con el sistema de diseño y revisar cada diálogo en captura | una | Pendiente |

### 2.1 Fallos que traiga Juanma de los teléfonos (van antes que todo)

1. Reproducir el fallo aquí: WebKit para iPhone, Chromium móvil para Android. Escribir una prueba que falle.
2. Corregirlo en la unión, pasar lo afectado, publicar y anotarlo en §3.1.
3. Si no se reproduce, decirlo. No darlo por corregido.
4. Volver a probar en el teléfono exige otra Preview: juntar varios arreglos en una.

### 2.2 Pantallas que siguen en español al usar la app en inglés

Rama nueva `claude/ingles-pantallas`, desde la punta de la unión. **Primer commit:** añadirla con `false` a `git.deploymentEnabled` en `vercel.json`; si no, cada subida crea una Preview.

| Nº | Pantalla | Estado | Prueba |
|---|---|---|---|
| 1 | Plan de obra, recorrido de obra y precios de referencia | Hecho (`70c29e5a`) | `tests/ingles-obra-precios.browser.test.cjs` |
| 2 | Reformar desde fotografía | Hecho (`7ee733d5`) | `tests/ingles-foto.browser.test.cjs` |
| 3 y 5 | Panel «Plano propio» entero (calibrar, calcar, sugerencias, exportarlas, revisión de distribución, ZIP), comparar variantes y unir escaneo | Hecho (`d298010a`) | `tests/ingles-plano.browser.test.cjs`, `tests/layout-review-en.test.cjs` |
| 4 | Territorio: fuentes, colocación del edificio y capas | Hecho (commit siguiente a `d298010a`) | `tests/ingles-territorio.browser.test.cjs` |
| 6 | Blueprint 3D y Despiece 3D: tarjetas, visores, fichas, firma, láminas, rótulos del vídeo y las demostraciones de la Home | Hecho (`0a5aaa6c`) | `tests/ingles-blueprint.browser.test.cjs` |

**Errores encontrados y corregidos por el camino:**

- El aviso de error de una tarea de obra enseñaba su identificador interno.
- Lo resaltado en la revisión de distribución se nombraba con identificadores (`obj_…`); ahora, igual que en la lista.
- En inglés, las estancias detectadas o cerradas a mano se guardaban como «Estancia» y las variantes como «Variante 1». Los nombres ya guardados no se tocan.
- «Contexto territorial» no mostraba «Explorar entorno», «Cómo llegar» ni «Ver calle» la primera vez que se abría un proyecto guardado.
- Al cambiar de idioma, un botón ya hecho decía al lector de pantalla «✓ Configuración guardada de nuevo».
- El botón del Asistente tapaba las fichas al comparar variantes en el teléfono.
- La segunda cota podía mostrar «error −0,0 %».
- Blueprint y Despiece decían «El proyecto de ejemplo no tiene cubierta modelada» también en el proyecto de un cliente.
- En los dos visores, los botones de la cabecera y la «✕» de los paneles no quedaban a la derecha: los descolocaba la cabecera del editor.
- La última lámina o vídeo se guardaba sin tener en cuenta el idioma: al pasar a inglés se ofrecía como vigente la española.

**Límites:** El vídeo de Blueprint y Despiece en inglés no se ha grabado entero: se han comprobado sus textos en el código y los rótulos en pantalla. `js/wall-assist.js` no se traduce porque su huella identifica la versión del detector. Los motivos de la revisión se guardan en español y se traducen al mostrarlos (`js/project-documents-en.js`). La página `evolucion/` sigue en español. Pueden quedar mensajes de error internos poco frecuentes sin traducir.

- Lo que quede se mide con `node tools/mod-qa/ingles-pendiente.cjs salida.json`.
- Patrón: `FloorPlanText(es, en)`. Ejemplo: `tests/building-import-en.browser.test.cjs`, a 1440 y 390 px.
- **Cada bloque está hecho cuando:** una prueba recorre la pantalla en inglés y falla ante cualquier frase española; otra confirma que el español no cambia; no hay chino visible; no cambia ningún cálculo; está publicado, un commit por bloque.
- No se traducen los datos guardados, los nombres del usuario ni los de organismos oficiales.

### 2.3 Preparar el paso a `master`

Por escribir aquí: qué cambia para el usuario, riesgos y texto de la PR. Frente a `master` cambian 191 archivos de la aplicación (117 en `js`, 20 en `bpdp`, 19 en `labs`, 16 en `css`, 6 en `api` y el resto sueltos), sin conflictos: la rama está 239 commits por delante y 0 por detrás.

**Apagado o sin conectar:** muros curvos e inclinados (decisión 2), asistente con IA, foto real y lo de §6.5.

**Publicar en producción.** Fusionar no basta: Vercel cancela los despliegues de `master` por el *Ignored Build Step*. Antes de publicar hay que leer esa regla en los ajustes del proyecto y decidir si se cambia. No se ha tocado. El público recibiría también las cuatro fusiones pendientes (PR 351, 354, 358 y 376).

**Vuelta atrás.** No hay migraciones. Volver a promover el despliegue anterior (`b7ed3e42`) y, en `master`, `git revert -m 1`. Ensayo del 02/01/2027 con un edificio de dos plantas, versión nueva → `master` → nueva, en Chromium de ordenador:

| Caso | Resultado |
|---|---|
| Edificio **con** marcas de carpintería fijadas | `master` no abre la colección: sale un aviso y el proyecto de ejemplo. Los datos siguen guardados y vuelven enteros con la versión nueva |
| El mismo, con `tools/mod-qa/vuelta-atras-1.13.patch` aplicado a `master` | Se abre, conserva la marca y no avisa de nada |
| Edificio sin marcas; editar tras retroceder; ensayo contra `b7ed3e42` | No ejecutado. El parche sí se aplica sobre `b7ed3e42` |

Por eso, si hay que retroceder y alguien ya ha fijado marcas, se publica la versión anterior **con ese parche**, no tal cual. Las pruebas del propio parche quedaron sin terminar. El ensayo se repite así:

```bash
node tools/mod-qa/vuelta-atras.cjs <carpeta con la versión anterior>
```

### 2.4 Cierre

Batería completa en `claude/ingles-pantallas`, Firefox y WebKit en lo tocado, y vídeo en ordenador, Android e iPhone simulados. Después se fusiona en la unión y se sigue con la cola (§2.0).

Parada tras 47 archivos, sin fallos. Los resultados estaban solo en la máquina temporal: **al retomar, lanzar la batería desde el principio**.

## 3. Lo que depende de fuera

### 3.1 Teléfonos reales

iPhone con Safari y Android con Chrome. Anotar modelo, versión y fecha.

| Nº | Prueba | Correcto si | iPhone | Android |
|---|---|---|---|---|
| 1 | Abrir el proyecto de ejemplo | Se ve el plano entero sin ampliar | | |
| 2 | Recorrer las cuatro fases y volver a Diseñar | Nada tapa y el plano no cambia | | |
| 3 | Escena 3D: girar y ampliar | Fluido, sin pantalla negra | | |
| 4 | Paseo dentro de una estancia | Se avanza y se mira | | |
| 5 | Girar el teléfono en 2D y 3D | Todo se recoloca | | |
| 6 | Blueprint 3D: abrir, plegar, girar, volver | Maqueta visible y se puede volver | | |
| 7 | Despiece 3D: separar, invertir, restablecer, volver | Igual que la 6 | | |
| 8 | Poner Terrazo y Granito pulido en un suelo | Se ve el grano y sigue fluido | | |
| 9 | Exportar IFC y volver a subirlo | Mismos muros, huecos y estancias | | |
| 10 | Descargar PDF, imagen, vídeo y archivo del cliente | Todos se abren | | |
| 11 | Nota de voz, aceptando y rechazando el micrófono | Graba; al rechazar, lo explica | | |
| 12 | Cambiar un muro, cerrar y volver a abrir | El cambio sigue | | |
| 13 | Dos minutos en segundo plano con el 3D abierto | La escena vuelve | | |
| 14 | Cuadro de carpintería: desplazar, marcar por unidad, CSV | Marcas legibles y archivo correcto | | |
| 15 | Estancias desde los muros | Solo se aplica lo marcado | | |
| 16 | Mover un tabique escribiendo 3,5 m y deshacer | Queda esa medida y vuelve | | |
| 17 | Comprobar el plano | «Lo primero» encabeza y no hay texto cortado | | |
| A | Subir la foto de un plano y recargar | La imagen sigue ahí | | |
| B | Calcar un muro inclinado o curvo | Sigue el dedo, sin saltar a 45° | | |
| C | Arrastrar el plano hasta cerca de un botón y pulsar otro | No se abre nada por error | | |

### 3.2 El resto

| Qué | Qué hace falta |
|---|---|
| Memoria en el paseo (H-01) | Ordenador con tarjeta gráfica: pasear 10 minutos. Aquí la página llegó a caer, quizá por no tener gráfica |
| Catastro con un edificio público | Equipo con acceso y `tools/mod-qa/casa-almendro/emplazamiento.cjs`. La referencia va en la variable `RC` y no se guarda |
| GitHub Actions devuelve 422 desde el 18/12 | Soporte de GitHub y *Settings → Actions → General*. Todo se prueba en local |
| Revit, ArchiCAD, AutoCAD, MS Project, Excel, Presto y Blender | Abrir en ellos los archivos exportados |

## 4. Decisiones de Juanma

| Nº | Decisión | Recomendación |
|---|---|---|
| 1 | Pasar la unión a `master` | Sí, después de los teléfonos |
| 2 | Encender los muros curvos e inclinados (OP-07). Hoy apagados | Probar primero en una Preview |
| 3 | Abrir solo para consulta los proyectos con muros curvos | Junto con la 2 |
| 4 | IVA por partida o sobre el total: 9 céntimos de diferencia en la casa de prueba | Quien emita el presupuesto |
| 5 | El presupuesto cuenta la pintura de la cara de calle: 97 de 375 m² en el ejemplo | Corregir solo en proyectos nuevos |
| 6 | Gastos generales, beneficio, descuentos, demolición descontando huecos y total de edificio: no existen | Definir antes de programar |
| 7 | Blueprint y Despiece en inglés | **Autorizada** al pegar el prompt de arranque |
| 8 | Dividir estancias (PSC-58), objetos en pared (PSC-63), señalar y preguntar (PSC-43), tipos de muro (PSC-08) | Después de `master` |
| 9 | GitHub Actions más barato: caducidad de 7 días y no lanzar todo en borradores | Sí |
| 10 | Modelos 3D privados del cliente (OP-05 P3 y P4) | Fuera de esta entrega |
| 11 | DXF con varias plantas, certeza por elemento leído, leer la escalera y avisos si un error llega a producción | Sin prisa |
| 12 | Al mover un muro, unir los alineados con hasta 2,7 m entre ellos y arrastrar sus huecos | Confirmar cómo funciona hoy |
| 13 | Al recargar en Entregar se vuelve a 2D; botones largos a 390 px y solapes a 568 px | Menores |
| 14 | Pantallas en inglés (§2.2) | **Autorizada** al pegar el prompt de arranque |
| 15 | Conectar el guardado nuevo (§6.5) | Después de `master`, con copia y pruebas propias |
| 16 | Quitar la sección en chino de la licencia que va en el ZIP para Blender, o entregarla según el idioma (H-12) | Entregarla según el idioma. Es un texto legal, por eso no se ha tocado |

## 5. Las 98 capacidades, comprobadas en el código

**Cómo se comprobó (31/12/2026):** que el archivo existe, que la aplicación lo carga y que hay código detrás, más las pruebas de §1. No se ha usado cada función a mano otra vez.

`RV` hecho · `RL` hecho, con límites · `PV` hecho, sin validar por un profesional · `PA` a medias · `SI` simulado, sin IA real · `EX` piloto o laboratorio · `IR` hay piezas, no la función · `ND` no hecho · `DX` espera una decisión externa · `SU` sustituido · `RD` propuesto descartar

| Estado | Cuántas |
|---|---|
| Hecho | 23 |
| Hecho, con límites | 18 |
| Hecho, sin validar por un profesional | 2 |
| A medias | 22 |
| Simulado | 7 |
| Piloto o laboratorio | 2 |
| Solo piezas | 4 |
| No hecho | 14 |
| Espera decisión externa | 3 |
| Sustituido | 2 |
| Propuesto descartar | 1 |

### A · Gobierno y seguridad

| ID | Qué es | Comprobado en el código | Estado | Qué falta |
|---|---|---|---|---|
| GOV-01a | Fusionar Render IA | `api/render.js`, `js/ai-render-ui.js` | `RV` | — |
| GOV-01b | Entorno de Render IA | Interruptor en el servidor; sin él responde cerrado | `RV` | — |
| GOV-01c | Render IA en producción | Activo en producción desde noviembre, con código de acceso | `RV` | — |
| GOV-09a | Acreditar el modelo antes de publicar | Sustituida por GOV-09b | `SU` | — |
| GOV-09b | Confirmar el modelo en producción | `tests/ai-render-api.test.cjs` | `RV` | — |
| GOV-02 | Archivar PR obsoletas | Hecho en noviembre. Las abiertas hoy: §7 | `RV` | — |
| GOV-03 | Registro único de capacidades | `js/capability-registry.js`: lo leen la Home y el Asistente | `PA` | Renovar la fecha de comprobación cuando la unión llegue a producción |
| GOV-04 | Documentación en `master` | Este documento la sustituye | `RV` | — |
| GOV-05 | Revisión jurídica y privacidad | No hay dictamen | `DX` | Contratar asesor. Bloquea fotos de clientes y beta comercial |
| GOV-06a | Cuentas y cuotas por profesional | `api/_beta-controls.js`: identidad por persona de prueba, solo en Preview | `PA` | Cuentas, sesiones y roles reales |
| GOV-06b | Equipos y organizaciones | Sin código | `ND` | Después de GOV-06a |
| GOV-07 | Resistencia del 3D en equipos reales | Recuperación del 3D en el editor. `js/gl-quality-core.js` solo lo carga Evolución de obra (`evolucion/gl-guard.js`) | `PA` | Teléfonos reales y ordenador con gráfica; conectarlo al editor |
| GOV-08 | Publicación segura de enlaces | Caducidad, retirada y aislamiento: `api/share.js`, `api/unshare.js`, `api/view.js` | `RL` | Almacén privado con enlaces opacos y cuotas |

### B · Portada

| ID | Qué es | Comprobado en el código | Estado | Qué falta |
|---|---|---|---|---|
| HOM-01 | Portada por profesión | `js/guide-ui.js` | `RV` | — |
| HOM-02 | Perfil Constructora | `js/guide-ui.js` | `RV` | — |
| HOM-03 | «Nuevos servicios IA» | `tests/welcome-ai-services.browser.test.cjs` | `RV` | — |
| HOM-04 | Demostraciones guiadas | `js/home-demos.js`, `js/construction-demo-core.js` | `RL` | La demo de obra no dibuja la cubierta y lo dice |

### C · Entregas al cliente

| ID | Qué es | Comprobado en el código | Estado | Qué falta |
|---|---|---|---|---|
| ENT-01 | Visita 3D del cliente | `js/client-delivery-core.js`, `api/delivery.js`: lleva edificio con plantas | `RL` | El editor admite dos plantas como máximo |
| ENT-02 | Seguridad del enlace | `js/share-expiry-core.js`, `tests/gov08-s3-expiry.test.cjs` | `RL` | Igual que GOV-08 |
| ENT-03 | Plantillas y láminas de entrega | `js/e3-entregas-core.js` y `js/e3-entregas-ui.js`, cargados y en Entregar | `PA` | Las 21 recetas del laboratorio no están en el producto |
| ENT-04 | Dossier antes y después con presupuesto | `comparar/index.html`, `js/before-after-dossier-core.js`, `js/dossier-client-ui.js` | `RL` | Revisión por un profesional |
| ENT-05 | Ficha de cada imagen | `js/ai-render-ui.js`, `js/delivery-image.js` | `PA` | No se guardan la imagen ni la cámara |
| ENT-06 | Lotes de imágenes con coste y cancelación | Sin código | `ND` | Después de IMG-04 |
| ENT-07 | Portal profesional con marca propia | Solo la marca en los documentos: `js/brand-core.js` | `ND` | Después de GOV-06b |

### D · Imágenes con IA

| ID | Qué es | Comprobado en el código | Estado | Qué falta |
|---|---|---|---|---|
| IMG-01 | Textos completos al exportar | `tests/ai-render.browser.test.cjs` | `RV` | — |
| IMG-02 | Consumo y coste por imagen | `api/render.js` | `RV` | — |
| IMG-03 | Elegir calidad y ver el coste antes | Un solo tamaño fijo, 1536 × 1024 | `ND` | Calidades cerradas con coste previo |
| IMG-04 | Tope de gasto común | `api/_spend-ledger.js`, ya conectado a `api/render.js` y **apagado** | `PA` | Encenderlo y pedir confirmación antes de gastar |
| IMG-05 | Suelos para el render | 6 opciones en `js/ai-render-ui.js` | `PA` | Usar el catálogo del editor (51 acabados) y no otra lista |
| IMG-06 | Paredes y techos para el render | 5 paredes; ningún techo | `PA` | Igual que IMG-05 |
| IMG-07 | Luz en el render IA | Hora y noche existen en el 3D, no en el render | `IR` | Pasar la hora elegida al render |
| IMG-08 | Estilos | 6 estilos en `js/render-styles.js` | `RL` | — |
| IMG-09 | Decoración en el render | Sin código | `ND` | Después de IMG-10 |
| IMG-10 | Intensidad del cambio | `js/visual-reform-core.js`, simulado | `SI` | Proveedor real: GOV-05 e IMG-04 |
| IMG-11 | Ajustes por estancia | Recetas simuladas de cocina y baño | `SI` | Salón y dormitorio; proveedor real |
| IMG-12 | Variantes y favoritos | Solo mientras la ventana está abierta | `PA` | Guardarlas |
| IMG-13 | Biblioteca visual del estudio | `js/visual-reference-core.js`, `js/catalog-product-core.js`; local | `PA` | Cuentas (GOV-06a) |
| IMG-14 | Edición por zona | `js/visual-reform-ui.js`, simulado | `SI` | Proveedor real |
| IMG-15 | Referencia estética propia | Simulado | `SI` | Proveedor real |
| IMG-16 | Coherencia entre vistas | Sin código | `ND` | Guardar la receta en el proyecto |
| IMG-22 | Panel de consumo | Hay datos en el servidor; no hay pantalla | `IR` | Pantalla de consumo |
| CAM-01 | Colocar la cámara desde el plano | El plano enseña la cámara, no la coloca | `IR` | Colocar, guardar y usar la vista |

### E · Personas

| ID | Qué es | Comprobado en el código | Estado | Qué falta |
|---|---|---|---|---|
| PER-01 | Personas genéricas | Prohibido a propósito en el render | `ND` | Decisión de Juanma y GOV-05 |
| PER-02 | Personas reales con consentimiento | Sin código | `DX` | GOV-05 |
| PER-03 | Relatos «Así se vive» | Sin código | `ND` | Después de PER-01 |

### F · Fotografías del cliente

| ID | Qué es | Comprobado en el código | Estado | Qué falta |
|---|---|---|---|---|
| FOT-01 | Reforma sobre foto | `js/photo-reform-ui.js`, simulado; `api/photo-reform.js`, cerrado | `SI` | GOV-05, tope de gasto y prueba real autorizada |
| FOT-02 | De la foto a un espacio medido | Sin código | `ND` | Investigación; ver CG-06 |
| MUE-01 | «Trae tu mueble» | `js/own-furniture-core.js` | `RV` | — |
| MUE-02 | De la foto a un mueble 3D | Sin código | `ND` | Investigación |

### G · Catálogos

| ID | Qué es | Comprobado en el código | Estado | Qué falta |
|---|---|---|---|---|
| CAT-01 | Catálogo propio como referencia del render | Simulado | `SI` | Igual que FOT-01 |
| CAT-02 | Fichas con referencia y medidas | `js/catalog-ui.js`, piloto local | `EX` | Un estudio real y GOV-06a |
| CAT-03 | Productos colocables y presupuestados | `js/catalog-placement-ui.js`, `js/cat04-ui.js` | `PA` | Productos reales con permiso |
| BIB-01 | Biblioteca con licencias | `js/surface-catalog.js` exige licencia y autor | `PA` | Una sola lista para editor y render |

### H · 360 y vídeo

| ID | Qué es | Comprobado en el código | Estado | Qué falta |
|---|---|---|---|---|
| VID-01 | Vídeo del proyecto | `js/tour-video-ui.js`, `js/pelicula-efectos-ui.js` | `RL` | — |
| PAN-01 | Panorama conceptual | Sin código | `ND` | Decisión de Juanma |
| PAN-02 | 360° del modelo real | `js/room-panorama.mjs`: compara dos suelos en 360° desde Material board | `PA` | 360° libre y exportable |
| VID-02 | Vídeo generativo | `js/pelicula-generar-ui.js` con proveedor simulado | `SI` | Proveedor, gasto y autorización |

### I · Editor y 3D

| ID | Qué es | Comprobado en el código | Estado | Qué falta |
|---|---|---|---|---|
| UX-07 | Comparar antes y después | `js/revision-compare-core.js` | `RV` | — |
| UX-22 | Minimapa en el paseo | `js/nav3d-ui.js` | `RV` | — |
| UX-23 | Ir a una estancia | `js/nav3d-waypoint.js` | `RV` | — |
| UX-25 | Abrir o cerrar todas las puertas | `js/nav3d-ui.js` | `RV` | — |
| UX-09 | Maqueta blanca | `js/nav3d-ui.js` | `RL` | — |
| UX-05 | Modos de vista agrupados | Aérea, recorrer y superior en la escena | `PA` | Agrupar el selector |
| UX-03 | Datos del muro y la estancia | Superficie de pared real desde `js/quantity-core.js` | `RV` | — |
| UX-08 | Cotas en vivo | `js/live-dimensions-core.js` | `RV` | — |
| UX-04 | Ayudas y atajos | `js/guide-core.js` | `RL` | Aviso con la medida en cada edición |
| PRE-01 | Propuesta única revisable | `js/proposal-core.js` | `RL` | Que todos los cambios pasen por ella |
| UX-11 | Pintar una pared desde el 3D | El acabado de pared se elige desde el panel | `PA` | Seleccionar el muro en 3D; una sola cara |
| UX-12 | Amueblar por estancia | `js/smart-furnishing-core.js`, en la app | `RL` | Revisión visual |
| UX-13 | Recetas de estilo | `js/smart-furnishing-ui.js` | `RL` | Revisión visual |
| UX-24 | Sugerir el tipo de estancia | `tests/k4-room-type.test.cjs` | `PV` | Validarlo con un profesional |
| UX-10 | Datos al pasar el cursor | Solo el nombre del muro | `PA` | Mostrar medidas y superficie |
| UX-26 | Intercambiar usos | `tests/k4-room-type.browser.test.cjs` | `PV` | Validarlo con un profesional |
| UX-21 | Panel de sol | `js/solar-ui.js`, `js/solar-core.js` | `RL` | — |
| LUZ-01 | Iluminación de ambiente | Noche en 3D y puntos de techo (`js/r02a-ceiling-core.js`) | `PA` | Unir los dos |
| UX-14 | Mover estancias con sus muros | Descartada tras medir: 0 de 104 intentos | `ND` | Investigación (PSC-57) |

### J · Obra

| ID | Qué es | Comprobado en el código | Estado | Qué falta |
|---|---|---|---|---|
| OBR-01 | Evolución de obra | `evolucion/index.html` | `RV` | — |
| OBR-02 | Fantasma de la tarea siguiente | `tests/obr02-obr03-integration.browser.test.cjs` | `RV` | — |
| OBR-03 | Avance y coste planificados | `js/construction-plan-preview-core.js` | `RV` | — |
| OBR-04 | Muros de carga y pasos libres | Capa de muros de carga; `js/r02a-passage-indicative.js`; `js/plan-rules-circulation.js` | `PA` | Dibujar los pasos libres como capa |
| OBR-05 | Exportar a MS Project | `js/construction-schedule-mspdi.js`, botón en el plan de obra | `RV` | Abrirlo en el programa real |

### K · Formatos e interoperabilidad

| ID | Qué es | Comprobado en el código | Estado | Qué falta |
|---|---|---|---|---|
| G-06 | Medir sobre el plano importado | `js/pdf-measurements-core.js`: longitudes, áreas y recuentos en PDF | `RL` | Lo mismo sobre imagen |
| G-01 | Auditoría del plano importado | Solo laboratorio | `EX` | 20 planos reales autorizados |
| G-08 | Alinear dos planos | Cubierto por las variantes | `SU` | Segundo plano externo, si se pide |
| G-02 | DXF profesional | `js/dxf-export.js` | `RL` | Abrirlo en dos CAD reales |
| G-07 | IMDF | Sin código | `RD` | Propuesto descartar |
| G-04 | LiDAR, foto o IFC a espacio medido | IFC y RoomPlan entran; nube de puntos, no | `PA` | Ver CG-05 a CG-07 |

### L · Asistente

| ID | Qué es | Comprobado en el código | Estado | Qué falta |
|---|---|---|---|---|
| AG-0 | Contratos y costes | `js/assistant-contracts.js` | `PA` | Cuentas y consumo |
| AG-1 | Consulta guiada | `js/assistant-ui.js` | `RL` | El modo con IA está escrito y apagado |
| AG-2 | Propuestas revisables | `js/assistant-proposals-core.js`: cambiar un suelo o mover un mueble | `RL` | Más tipos de cambio |
| AG-3 | Aplicar y deshacer | `js/assistant-proposals-core.js` | `RL` | — |
| AG-4 | Preparar renders | Lo prepara sin gastar | `PA` | IMG-04 |
| AG-5 | Capacidades avanzadas | El asistente las rechaza y lo dice | `ND` | Investigación |
| AST-01 | Ayuda inicial con tarjetas | `js/guide-core.js`; incluye «Añadir una planta» | `RV` | — |

### M y N · Generación y negocio

| ID | Qué es | Comprobado en el código | Estado | Qué falta |
|---|---|---|---|---|
| GEN-01 | Generar distribuciones | Solo piezas sueltas | `IR` | El motor |
| ECO-01 | Medir el coste por imagen | `js/render-cost-core.js` no lo carga nadie | `PA` | Conectarlo al tope común |
| ECO-02 | Precios y paquetes | Sin definir | `DX` | Decisión de Juanma |
| ECO-03 | Piloto con 5 profesionales | Sin empezar | `ND` | Decisión de Juanma y GOV-05 |

## 6. Mejoras aparte de las 98

### 6.1 Comprobaciones del plano (ArchLang)

Hechas AL-01 a AL-05: puertas y huecos, mobiliario, estancias, y circulación, en `js/plan-rules-core.js` y sus cuatro módulos. Autoría y licencia MIT en `docs/licenses/archlang-MIT.txt`. Las 86 reglas, una por una, en `docs/product/sculpt-archlang-2026-12-15.md`: se conserva porque dos pruebas lo leen.

**Sin autorizar, en este orden:**

| Corte | Qué es |
|---|---|
| AL-09 | Umbrales por perfil, con su norma citada. Los de hoy son de ArchLang y no citan norma |
| AL-10 | Perfil España: CTE y accesibilidad, cada cifra verificada |
| AL-06, AL-07 y AL-08 | Escaleras (9 reglas), rótulos y láminas (9), orientación (1) |
| AL-11 | Decretos de habitabilidad de cada comunidad autónoma |
| AL-14, AL-12, AL-13 | Hechos del plano, encargo del cliente y editar una estancia bloqueando las demás |
| AL-15 y AL-16 | Conector remoto y evaluación automática |

### 6.2 Ideas de Pascal

| Idea | Estado en el código |
|---|---|
| PSC-03 estancias desde muros | Hecha · `js/room-from-walls-core.js` |
| PSC-05 comprobación honesta | Hecha · `js/project-verify-core.js` |
| PSC-36 cuadro de carpintería | Hecha · `js/carpentry-schedule-ui.js` |
| PSC-37 IFC estable | Hecha en parte · `js/ifc-export.js` |
| PSC-50 seguridad | Hecha · `api/_same-site.js` |
| PSC-59 medida que mueve el muro | Hecha · `js/wall-move-core.js` |
| PSC-78 lista de materiales | Hecha en parte · `js/material-list-core.js` |
| PSC-08 muros por capas | Se guardan, miden y dibujan. Falta el catálogo de tipos |
| PSC-58, PSC-63 y PSC-43 | No hechas. Esperan la decisión 8 |
| PSC-57 y PSC-41 | Fuera, con prueba: la primera no logró ningún movimiento y la segunda no tiene quien la use |
| PSC-27 sanitarios paramétricos | Bloqueada por licencia |
| Vista 2D y 3D a la vez (PSC-65), grupos de objetos (PSC-86), rayos X (PSC-31) y realidad aumentada o impresión 3D (PSC-38) | No existen. Sin prioridad |

El resto de las 86 se descartó, ya estaba cubierto o quedó aplazado: §10.

### 6.3 Ideas de openPlan3D

| Idea | Estado en el código |
|---|---|
| OP-01 guardado | Ver §6.5 |
| OP-02 render bajo demanda | Hecha · `js/view3d-frame-scheduler.mjs` |
| OP-03 DXF y OP-04 unir escaneos | Hechas · `js/dxf-export.js`, `js/scan-alignment.js` |
| OP-05 modelos 3D | Catálogo propio hecho; modelos privados del cliente, no |
| OP-06 selección múltiple | No existe: se edita de uno en uno |
| OP-07 muros curvos e inclinados | Hecha y **apagada** (decisión 2) |
| OP-08 edificios | Dos plantas como máximo y escaleras rectas · `js/building-core.js` |
| OP-09 plantillas de vivienda | No existe |
| OP-10 render de alta calidad | Paquete para Blender hecho (`js/blender-review-core.js`); render en el navegador, solo laboratorio |
| OP-11 ambientación | Dos plantas decorativas |
| OP-12 conector para agentes | Local y de solo lectura · `tools/rubik-mcp/README.md` |

### 6.4 Medio plazo: escaneos e interiorismo

Diseño guardado, **sin código y sin autorizar**. Las fichas completas están en §10.

| Bloque | Qué incluye |
|---|---|
| SL-0 | Juanma aprueba las fichas CG-01 a CG-07 |
| SL-A, junto con IN-A | Imagen del plano para el agente (CG-01), medir entre puntos (CG-02), comprobar si encaja con tolerancia obligatoria (CG-03), preguntar al usuario (CG-04); y un agente que escribe con vista previa, recibo y deshacer (IN-01, IN-02, IN-09) |
| SL-B | Abrir nubes de puntos PLY o E57 (CG-05), compararlas con el plano (CG-06) y excluir zonas (CG-07) |
| IN-C, IN-B, IN-D | Presupuesto desde un informe técnico; herramientas para el agente del navegador; catálogo y foto |

**Sala limpia:** CG-01 a CG-07 los programa una sesión que no haya visto cadground, solo con las fichas. La cuenta que las escribió no puede hacerlo.

### 6.5 Escrito, pero sin conectar

La aplicación no carga estos archivos. No contarlos como hechos:

| Qué | Archivos |
|---|---|
| Guardado nuevo, con copia y recuperación | `js/store-v2.js`, `js/store-v2-backup.js`, `js/store-v2-migrate.js`, `js/persistence-actions.js`, `js/persistence-status-ui.js`. El guardado que se usa es `js/persistence-store.js` |
| Calidad 3D adaptable | `js/gl-quality-core.js`. Solo lo usa la página de Evolución de obra (`evolucion/gl-guard.js`); el editor, no |
| Coste por imagen | `js/render-cost-core.js` |
| Precios manuales | `js/cost-provider-manual.js` |

El asesor (`asesor/index.html`), el asistente con IA (`api/assistant.js`) y la foto real (`api/photo-reform.js`) están escritos y cerrados: necesitan proveedor, tope de gasto y GOV-05.

### 6.6 Límites conocidos

- **IFC:** exporta muros, huecos, estancias, forjados y escalera. No exporta parcela, materiales ni muebles. Al importar, forjado y escalera no se recuperan y se avisa.
- **IFC de otros programas:** no se conserva el nombre del proyecto; el porche y el patio no se crean como estancia (H-10 y H-15).
- **Foto girada:** «Enderezar la imagen» solo sirve antes de dibujar muros (H-22).
- **ZIP para Blender:** su licencia lleva una sección en chino, también en español e inglés (H-12, decisión 16).
- **Carpintería:** medidas del hueco, no de fabricación. Las marcas no viajan en la entrega al cliente.
- **Mármol y pizarra nuevos:** descartados por ahora; se repite el dibujo.

## 7. Ramas y PR

| | |
|---|---|
| Protegida | `codex/integracion-fase6-9054e52` (`6dd273d1`, PR 384). No tocar |
| PR abiertas | 39. **No hay que fusionar ninguna.** 296, 356 a 375 y 378 a 384 están recogidas en la unión, menos el laboratorio de la 380; 273 a 279 y 310 son el guardado de §6.5; 267 y 377 son laboratorios ya aprovechados; 302, 307, 315, 326 y 339 son documentos antiguos |
| Ramas | 609 auditadas el 29/12, sin mejoras que recuperar. **No borrar ninguna:** algunas son la única copia de su evidencia, como `claude/sculpt-datos-prueba` y `claude/examen-casa-almendro` |

La clasificación compara commits, PR y archivos; no asegura que se comporten igual.

## 8. Preparar la máquina y probar

```bash
git fetch origin claude/union-piedras-tanda1 master
```

```bash
git log -1 --format='%H %T %s' origin/claude/union-piedras-tanda1
```

```bash
git checkout -B claude/ingles-pantallas origin/claude/union-piedras-tanda1
```

Si la rama ya existe en el remoto, continuarla en lugar de crearla.

```bash
tools/mod-qa/preparar-entorno.sh
```

```bash
. ~/.cache/rubik-qa/env.sh
```

```bash
tools/mod-qa/bateria-local.sh tests/documento-unico.test.cjs tests/no-chinese-display.browser.test.cjs
```

`tools/mod-qa/bateria-local.sh todo` pasa la batería completa y se puede reanudar. Exige tener todo confirmado en un commit.

**Trampas conocidas**

- `bpdp-routes` necesita un servidor en el puerto 43987; la batería lo arranca.
- `c1-video-cinematografico`, `c2-render-estancia`, `ferrow-render-capitulos`, `pelicula-generar` y `gesture-lab` fallan por tiempo con la máquina cargada: repetirlas a solas.
- Firefox solo abre el 3D con pantalla, aunque sea virtual (`Xvfb`).
- `waitForFunction` con una función asíncrona no espera nada: usar `hasta()` de `tests/espera.cjs`.
- Para medir el inglés hay que abrir la app ya en inglés; cambiar el idioma sin recargar da resultados falsos.
- La Preview responde 403 tras muchas descargas seguidas. Se espera unos minutos; no se esquiva.
- Una prueba de navegador nueva se añade a `tests/regression-partitions.json`.
- En el navegador ya instalado no se usa `playwright install`.

## 9. Reglas

### 9.1 Mandato de Juanma (31/12/2026): trabajo en bucle y con autonomía

Quien trabaje aquí está al mando y **no pide permiso**: Juanma ha autorizado GitHub, Vercel, Supabase y Stripe para avanzar, y fusionar lo que esté validado. Sustituye a la regla anterior de pedir permiso uno por uno.

El bucle, siempre igual:

1. Leer §1 y §2 y contrastarlos con el código y el remoto. Coger la primera tarea abierta de §2.
2. Buscar si ya existe. Hacerla en una rama propia, nunca directamente en `master`.
3. Probarla: pruebas automáticas, y usarla en un navegador de verdad con fotos o vídeo en ordenador, Android e iPhone simulados. Mirar las imágenes: diseño, marca, navegación, facilidad de uso, sin textos cortados ni chino.
4. Si aparece un error, corregirlo con su prueba y anotarlo. Si algo se bloquea, anotar motivo y qué lo desbloquea en §3, y **pasar a la siguiente**.
5. Validado: subir, fusionar en la unión, comprobar el remoto y actualizar este documento en el mismo avance: qué se hizo, por qué, cómo, commit, pruebas y siguiente paso.
6. Volver al punto 1.

`master` es producción: solo recibe la unión con la batería completa en verde, revisada antes en una Preview y con la vuelta atrás de §2.3 preparada. Después se comprueba la web real; si falla algo, se vuelve atrás y se anota.

**Lo que la autorización no cubre y no se hace:** borrar ramas, archivos o datos de otros; escribir en ramas ajenas o en la protegida; publicar claves o datos de clientes; inventar precios, textos legales o consentimientos; abrir a clientes las funciones que esperan la revisión jurídica (GOV-05). Se anotan en §3 o §4 y se sigue. Un gasto nuevo o recurrente se anota antes con su importe.

### 9.2 Normas de siempre

- Responder a Juanma en español y sin tecnicismos.
- No generar imágenes con IA en las pruebas: está encendida en las Previews y cuesta dinero. GitHub Actions, solo si hace falta: hoy todo se prueba en local.
- **Nunca en el repositorio:** enlaces de Preview, correos, claves, referencias catastrales, direcciones, coordenadas ni datos de clientes.
- Nunca chino visible en español o inglés. Los nombres pasan por `nm()`.
- No rebajar una prueba para que pase ni dar por hecho lo no ejecutado.
- No copiar código de Pascal, Stabileo, cadground ni RoomSketch.
- No tocar `js/expediente-core.js`, la rama protegida ni ramas ajenas.
- Antes de programar algo, buscar en el código si ya existe. No crear un segundo motor.
- Terminado significa: hecho, probado, publicado y accesible desde la aplicación.

**En cada avance:** código, pruebas, este documento, commit, push, comprobar el remoto y copia en la carpeta «RUBIK SOTA» de Drive. Informar de rama, commit completo, árbol, pruebas, límites y siguiente paso.

**No se crean más documentos de estado, planes ni handoffs.** Se edita este. `tests/documento-unico.test.cjs` falla si aparece otro, si se cita un archivo que no existe o si falta una de las 98 capacidades.

## 10. Lo borrado y cómo consultarlo

Se quitaron de la rama los informes, planes, auditorías, handoffs y listados anteriores. No se ha perdido nada: siguen en el historial, en el commit `1b41eadf92944b83520e97df1caedc0f9753a35a`. Son historia; **no mandan**. Algunos comentarios del código los citan: están ahí.

```bash
git show 1b41eadf92944b83520e97df1caedc0f9753a35a:tools/mod-qa/QA-07.md
```

Los únicos que puede hacer falta abrir:

| Para | Informe |
|---|---|
| Programar CG-01 a CG-07 | [Fichas de sala limpia](https://github.com/Juanmaes83/floorplan-3d/blob/1b41eadf92944b83520e97df1caedc0f9753a35a/docs/product/sculpt-sala-limpia-cadground-2026-12-16.md) |
| Programar IN-A a IN-D | [Interiorismo](https://github.com/Juanmaes83/floorplan-3d/blob/1b41eadf92944b83520e97df1caedc0f9753a35a/docs/product/sculpt-interiorismo-roomsketch-2026-12-16.md) |
| Las 86 ideas de Pascal | [Piedras](https://github.com/Juanmaes83/floorplan-3d/blob/1b41eadf92944b83520e97df1caedc0f9753a35a/docs/product/PIEDRAS-PASCAL-EDITOR.md) |
| Presupuesto (decisiones 4 a 6) | [QA-07](https://github.com/Juanmaes83/floorplan-3d/blob/1b41eadf92944b83520e97df1caedc0f9753a35a/tools/mod-qa/QA-07.md) |
| GitHub Actions más barato (decisión 9) | [QA-13](https://github.com/Juanmaes83/floorplan-3d/blob/1b41eadf92944b83520e97df1caedc0f9753a35a/tools/mod-qa/QA-13.md) |
| Fallos del examen Casa Almendro | [Hallazgos](https://github.com/Juanmaes83/floorplan-3d/blob/1b41eadf92944b83520e97df1caedc0f9753a35a/tools/mod-qa/casa-almendro/resultados/HALLAZGOS.md) |
| Ramas, una por una | [Auditoría](https://github.com/Juanmaes83/floorplan-3d/blob/1b41eadf92944b83520e97df1caedc0f9753a35a/tools/mod-qa/AUDITORIA-RAMAS-2026-12-29.csv) |

**Se conservan porque no son informes de estado:** `AGENTS.md`, `CLAUDE.md` y `README.md`; las licencias y procedencias; los formatos de datos de `docs/contracts/`; el anexo de ArchLang; y las instrucciones propias de cada herramienta o laboratorio. Las capturas y resultados de `docs/qa/` siguen en su sitio.
