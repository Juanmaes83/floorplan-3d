# Rubik Sota Floor Plan Designer

> **Actualización del 22/12/2026** · Consulta el [estado contrastado con el código](tools/mod-qa/CIERRE-13.md) y las [tareas de continuidad](tools/mod-qa/CLAUDE-CONTINUIDAD.md). Los registros anteriores conservan el estado de su fecha.


**Rubik Sota Floor Plan Designer** es un editor de planos de vivienda en el navegador. Permite organizar estancias y muebles en 2D, medir y modificar tabiques, y recorrer la propuesta en 3D.

La aplicación es estática: no necesita servidor de aplicación ni compilación. El plano de ejemplo y las preferencias se guardan en el navegador.

## Idiomas

La interfaz está disponible en:

- Español (idioma inicial)
- English
- 中文

El selector de idioma conserva la elección en el navegador. Los nombres de estancias, muebles y materiales incluidos se traducen; los nombres personalizados por el usuario se mantienen.

## Funciones

### Plano 2D

- Crear proyectos locales vacíos o desde imagen, independientes entre sí.
- Crear estancias rectangulares e introducir ancho y profundidad interiores en milímetros, con vista previa, lado fijo, confirmación y deshacer/rehacer.
- Plano de referencia con escala 1:60 y cotas en milímetros.
- Biblioteca de más de 60 muebles y electrodomésticos, organizados por estancia.
- Añadir elementos con un clic o arrastrándolos al plano.
- Mover, girar y redimensionar muebles; ajustar a los muros.
- Medir distancias con ajuste a los muros.
- Retirar y restaurar tabiques no estructurales; los muros de carga quedan identificados.
- Capas independientes para cotas, nombres de estancia, muebles, cuadrícula y muros de carga.

### Vista 3D

- Cambiar entre plano 2D y escena 3D con transición.
- Vista aérea, isométrica y superior.
- Recorrido en primera persona: WASD y ratón en escritorio; joystick virtual en pantallas táctiles.
- Abrir puertas durante el recorrido.
- Muros a altura completa o en sección.
- Control de luz diurna y modo nocturno.
- Seleccionar y mover muebles en 3D; los cambios se reflejan en el plano.

### Superficies y estimaciones

- Superficie por estancia y superficie útil total.
- Biblioteca visual de 50 acabados locales: diez por familia, búsqueda, comparación y muestras.
- Seleccionar materiales de suelo por estancia y un acabado para una pared completa (ambas caras), con deshacer/rehacer y repetición ajustable.
- Superficies por material. En español se ocultan los precios heredados en yuanes, sin sustituir moneda ni inventar importes.
- Deshacer y rehacer cambios.

### Archivos

- Exportar una imagen PNG del plano.
- **Subir plano** (un único botón principal, desde Archivo / la bienvenida / el buscador, o arrastrar y soltar el archivo): PDF, imagen (PNG, JPG, WebP, HEIC, TIFF, BMP, GIF, AVIF), SVG, CAD DXF, escaneo RoomPlan (JSON) o proyecto JSON/ZIP. El formato se reconoce por el contenido, no por la extensión. Ver [subida multiformato](docs/technical/upload-multiformat.md).
- Exportar proyectos en JSON desde Archivo, o ZIP con imagen desde Plano propio / la guía. Se conservan las dos opciones explícitas.
- Restablecer la distribución de ejemplo.

## Uso local

Se recomienda servir la carpeta con un servidor HTTP sencillo:

```bash
python3 -m http.server 8000
```

Después abre [http://localhost:8000](http://localhost:8000).

Three.js se carga desde jsDelivr; la primera apertura de la escena 3D necesita conexión a internet.

## Atajos

| Tecla | Acción |
| --- | --- |
| `T` | Cambiar entre 2D y 3D |
| `V` | Seleccionar o mover |
| `M` | Medir |
| `X` | Modificar un muro no estructural |
| `R` | Girar 90° |
| Flechas | Ajuste fino de 10 mm |
| `Shift` + flechas | Ajuste fino de 100 mm |
| `Ctrl/Cmd + D` | Duplicar |
| `Delete` | Eliminar |
| `Ctrl/Cmd + Z` | Deshacer |
| `F` | Ajustar el plano a la ventana |
| `Shift + F` | Pantalla completa |
| `Esc` | Cancelar selección o pausar recorrido |

## Tecnología

- HTML/CSS en `index.html` y módulos JavaScript locales en `js/`.
- Three.js 0.160.0 para la escena 3D.
- Sin dependencias de servidor ni datos enviados a una API propia.
- Los datos de trabajo y la preferencia de idioma se guardan en el almacenamiento local del navegador.

## Autoría y marca

Producto: **Rubik Sota Floor Plan Designer**
Autoría de la plataforma: **Juan Manuel Espinosa Galant · Rubik Sota**. La interfaz ofrece «Legal y uso» en el pie, en el enlace permanente `#legal-y-uso` y en la bienvenida («Legal y autoría», el mismo diálogo), con contacto y restricción informativa de venta, reventa y distribución sin autorización expresa del titular. Los recursos de terceros mantienen sus propias licencias, permisos y atribuciones; consulta sus inventarios y documentación. Este texto no es asesoramiento jurídico.

## Proyectos locales

El botón «Proyectos» permite crear, abrir, renombrar, duplicar y eliminar proyectos
(con confirmación). Cada proyecto conserva su geometría y edición al recargar.
La colección es local a este navegador y origen; no se sincroniza entre dispositivos.
Exporta cada proyecto como JSON para conservar una copia independiente.

F1a y su ampliación de proyectos locales, español, experiencia móvil y fallback sin WebGL quedaron integradas por las PR #4 y #5. F1b quedó integrada por la PR #6. PR #7 integró la claridad de importación y WebP estático. La línea base con cinco planos reales autorizados sigue pendiente; véanse los registros de fase.

## Plano propio (F1b integrada)

«Plano propio» permite importar PNG/JPG/WebP estático local, calibrar con dos puntos y una
distancia en milímetros, verificar una segunda cota y trazar muros, huecos y estancias.
Usa «Navegar» para desplazar/ampliar y «Seleccionar/editar» para corregir geometría.
Las medidas son orientativas; no hay generación automática de vivienda ni garantía profesional.

Exporta un ZIP desde Plano propio o la guía para transportar proyecto e imágenes a otro navegador. Archivo conserva la exportación JSON explícita. Los originales y sus
metadatos permanecen locales hasta esa exportación explícita: revisa datos personales
antes de compartirlo.

Para empezar usa **«Subir plano»** (cabecera) o arrastra el archivo a la página:

| Formato | Resultado | Medidas |
| --- | --- | --- |
| PNG, JPG, WebP aceptados por F1b | Imagen original sin modificar | Calibrar con dos cotas |
| PDF escaneado, HEIC/HEIF, TIFF, BMP, GIF, AVIF, SVG | Conversión local a PNG/JPG a 300 ppp como máximo | Calibrar con dos cotas |
| Escaneos grandes, PNG/WebP con EXIF, JPEG con EXIF espejado | Reducción uniforme (≤ 8000 px, ≤ 40 MP) y orientación aplicada | Calibrar con dos cotas |
| **PDF vectorial** (planos exportados desde CAD) | Muros, puertas, ventanas y estancias del dibujo; escala detectada en el rótulo o indicada | Del dibujo × escala; revisar |
| **DXF** ASCII (mm, cm, dm, m, pulgadas, pies) | Muros con eje y grosor, puertas y ventanas (bloques, arcos, huecos) y estancias con su nombre | Del CAD; revisar |
| **IFC** 2x3/4 (BIM) | Muros, puertas y ventanas (con antepecho) y estancias de `IfcSpace` | Del modelo; revisar |
| **RoomPlan** CapturedRoom JSON | Muros, puertas y ventanas en su muro (`parentIdentifier`) y estancias con nombre | Del escaneo LiDAR; revisar |
| Proyecto JSON / ZIP de Rubik Sota | Proyecto completo | Las del proyecto |
| DWG, USDZ | No se importan: mensaje con la exportación recomendada (DWG → DXF, indicando la versión de AutoCAD) | — |

En una imagen calibrada, «Plano propio» → **«Detectar muros y estancias»** propone muros (bandas oscuras gruesas), huecos y estancias de todo el plano como sugerencia revisable y deshacible.

Detalles, límites y licencias: [subida multiformato](docs/technical/upload-multiformat.md),
[uso y límites F1b](docs/technical/F1b.md), [evaluación pendiente con cinco planos](docs/qa/F1b-five-plans.md)
y [roadmap canónico](docs/ROADMAP.md).

## F2: prototipo experimental integrado, no validado

Juanma autorizó el 30-09-2026 un prototipo local limitado a sugerencias de muros,
antes de completar la evaluación. En «Plano propio», «Sugerir muros localmente»
presenta segmentos discontinuos morados: acepta, corrige o rechaza cada uno.
No modifica escala ni geometría sin aceptación explícita; el trazado manual sigue
disponible. Solo analiza líneas horizontales/verticales, sin interpretar habitaciones
ni huecos. [Informe y límites](docs/technical/F2-wall-assist.md).

F2 está **integrada por las PR #9/#10/#11 y no validada empíricamente**. Falta medir cinco planos autorizados,
preparar un conjunto fijo de al menos veinte con referencias y acordar umbrales
con Juanma. Estos datos siguen pendientes para validar F2 y no bloquean nuevas entregas de producto. [Protocolo reproducible](docs/qa/F2-entry-protocol.md). El recorder
offline no implementa asistencia ni lee/sube imágenes. Juanma confirmó el flujo
en su teléfono; el rendimiento físico sigue sin medir.


## F3 — piloto externo texturizado integrado

La [PR #17](https://github.com/Juanmaes83/floorplan-3d/pull/17) completó y cerró el piloto acotado tras revisión visual de Juanma. Se integraron SONGESAND 90366839 y STOCKHOLM 2025 puf 80586139 con dimensiones, atribución y texturas JPEG embebidas; el buscador permite encontrar los modelos junto con los muebles genéricos. SHA revisado/desplegado: `772e24c26d10cec4349f28558ffc87ee18748317`; merge en `master`: `24534b5544ffa37840bf4fe77c4ad12afda0c38b`. La [preview de ese SHA](https://floorplan-3d-rgf0u4thu-juanma-espinosas-projects.vercel.app/) está protegida por Vercel Authentication y figura READY. No hubo despliegue manual a producción.

Este cierre cubre el piloto inicial, no un catálogo comercial amplio ni una biblioteca PBR completa. No se admiten de forma general Draco, KTX2, meshopt, WebP ni URI de texturas remotas. El schema permanece en 1.3.0; se conserva el fallback genérico. El informe registra pruebas, diagnósticos y limitaciones: [corrección de catálogo en preview protegida](docs/technical/F3-preview-catalog-fix.md) y [estado F3/roadmap](docs/ROADMAP.md).

La entrega post-F3 de «Nuevo proyecto» y edición directa de dimensiones se aprobó y fusionó mediante la [PR #18](https://github.com/Juanmaes83/floorplan-3d/pull/18), merge `10e9f96`. Permite crear proyectos vacíos o desde imagen y dimensionar habitaciones rectangulares compatibles con previsualización y protección de geometría. No incluye un editor numérico general para formas irregulares. [Alcance, QA, limitaciones y registro de cierre](docs/technical/home-room-dimensions.md) · [roadmap canónico](docs/ROADMAP.md). F2 sigue experimental: cinco sesiones y veinte planos de evaluación permanecen pendientes, sin bloquear esta entrega.

## Biblioteca visual de superficies — integrada

Selecciona una estancia y abre **Biblioteca de acabados · suelo** o **Acabado de
una pared**. Filtra por familia, busca, compara dos muestras, ajusta la repetición
si hace falta y confirma. Cancelar conserva el proyecto. En pared, el selector
identifica el muro completo; ambas caras cambian, también la de una estancia vecina.

Los 50 albedos CC0 se sirven desde esta plataforma, sin API de catálogo externa.
Se carga el mapa completo solo cuando se utiliza en 3D; el 2D usa una muestra y
conserva cotas y símbolos. JSON/ZIP conservan IDs, repetición y color de respaldo.
El contrato opcional 1.4.0 conserva los proyectos anteriores.
[Inventario, procedencia, licencias y QA](docs/technical/surface-material-library.md).
La biblioteca fue revisada y fusionada por la PR #19; no completa la evaluación
F2 ni autoriza conectores o ampliaciones de muebles/puertas/ventanas.

## Ampliación de modelos Asset Lab — integrada por PR #20

La tanda de doce modelos normalizados de Asset Lab se suma a los dos modelos
IKEA del piloto. Está disponible en el buscador por nombre y categoría; al colocar
un modelo, la vista 3D lo carga desde el catálogo local y conserva el mueble
genérico si falla. Las medidas de los modelos nuevos describen su **malla**; su
escala física no está verificada y no son medidas oficiales de IKEA. El
[informe técnico y pipeline](docs/technical/F3-asset-lab-pipeline.md) registra
inventario, conversiones, procedencia, rechazos y pruebas. La PR #20 se fusionó
por squash en `master` (`29250810a8341b3b296539118b54799f1e31a77b`). Vercel confirmó
producción `READY` para ese SHA. La escala física y el rendimiento en teléfono
físico siguen pendientes; esta integración no convierte el catálogo en universal.

## Tanda F3 #23 — integrada

La [PR #23](https://github.com/Juanmaes83/floorplan-3d/pull/23) incorpora GLOSTAD, KNOXHULT, NORDLI, SKOGSTA, STOCKHOLM y STRANDMON. Juanma aprobó visualmente la tanda y autorizó su squash; esta entrega reconcilia la misma rama con master `7d49a5ed3c07da73c80e259465d62c22c6a69c0d`, preservando sus modelos/UI y el exportador de PR #24. La PR #23 figura MERGED, con squash `c4f2493195c05fe54ca22bc1b9fbaf7ea1681af3`, comprobado el 13-10-2026. Su cierre documental se integró junto con esa reconciliación. Dos candidatos fuera del perfil siguen excluidos. Todas las dimensiones nuevas son medidas de malla, no especificaciones oficiales ni escala física verificada. [Informe de la tanda](docs/technical/F3-asset-lab-next.md) · [reconciliación y QA](docs/qa/f3-reconciliation-2026-10-02.md) · [roadmap](docs/ROADMAP.md). No se hace promoción manual a producción ni se modifica la PR #21.

## Experiencia guiada — integrada (13-10-2026)

La bienvenida y «¿Qué quieres hacer?» conectan necesidades con herramientas reales.
Cada proyecto conserva objetivo, tareas y progreso comprobable en metadatos separados
del plano. Cinco etapas organizan el recorrido; las opcionales no bloquean el objetivo.
El ejemplo está identificado y permite crear una copia propia. El editor completo
continúa disponible y la guía puede cerrarse y recuperarse.

[Alcance, evidencia y límites](docs/technical/guided-experience.md) ·
[Validación y capturas](docs/qa/guided-experience-2026-10-13.md).
Juanma aprobó la revisión y la [PR #34](https://github.com/Juanmaes83/floorplan-3d/pull/34) se fusionó en `master` (`92a1193fc1386d3f69566beab15923cc62836222`). La corrección de navegación forma parte de la misma entrega. «← Inicio», «← Paso anterior» y Atrás/Adelante permiten volver sin perder el documento; la URL base abre la bienvenida y recargar `#editor` retoma el trabajo. «¿Qué quieres hacer?» también se abre con Ctrl/Cmd+K.

[QA de navegación](docs/qa/guide-navigation-2026-10-13.md) · [Cierre de integración](docs/qa/guided-experience-integration-2026-10-13.md). Producción automática READY para el merge; sin promoción manual. Los proyectos son locales al navegador y origen: usa JSON/ZIP para transportarlos entre previews o dispositivos.

## Pascal y MCP local — estado reconciliado (13-10-2026)

- [Revisión de distribución](docs/technical/layout-review-phase-a.md) integrada por #27: solapes, holgura explícita y barrido de puertas, con estados de evidencia y resaltado 2D.
- [Captura 3D configurable](docs/technical/capture-3d-phase-b.md) integrada por #29: proporciones y tamaños acotados, conservando la vista de trabajo.
- [Variantes locales](docs/technical/variants-phase-c.md) integradas por #30: copia independiente y comparación de hasta tres distribuciones; el vínculo de origen no viaja en el JSON exportado.
- [MCP local de lectura](tools/rubik-mcp/README.md) integrado por #31: cuatro herramientas sobre un JSON exportado. No conecta con cambios sin exportar ni modifica el proyecto.
- [Evolución MCP](docs/technical/local-mcp-roadmap.md): diagnóstico, propuestas, simulación y variante revisable son cuatro etapas propuestas, todavía pendientes.

Estas entregas no añaden fases canónicas ni aprueban toda la propuesta Pascal. LAB v03 ya fue entregada en su repositorio. #33 está cerrada porque su CTA se incorporó en #34. #21 está cerrada con [diferencias preservadas](https://github.com/Juanmaes83/floorplan-3d/pull/21#issuecomment-6149918723): su adaptación visual es una entrega independiente pendiente.

[Reconciliación documental de #28/#32, fuentes y límites](docs/qa/documentation-reconciliation-2026-10-13.md). Se conserva la experiencia guiada de #34/#35 y la compatibilidad de proyectos; F2 sigue experimental, con evaluación empírica pendiente.
