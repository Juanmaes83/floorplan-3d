# SCULPT PSC-36 · Cuadro de carpintería con marcas coherentes en el plano (laboratorio)

**Laboratorio aislado. NO está conectado al producto** (orden del propietario, 22/12/2026: «las piedras no quiero que las conectes todavía al proyecto»).
- No modifica `index.html`, `js/`, `FloorPlanProjectV1`, el expediente, los workflows ni ramas ajenas.
- Solo **lee** `js/project-core.js` para validar y dibujar como RUBIK.
- Una prueba falla si el producto llega a cargar el laboratorio.
- No se ha pasado nada a Codex.

Piedra: [PSC-36 en el documento único de piedras](../../../docs/product/PIEDRAS-PASCAL-EDITOR.md).

## Qué resuelve

Un estudio necesita entregar el **cuadro de carpintería** de una vivienda o reforma: qué puertas y ventanas hay, cuántas de cada tipo, medidas, mano y dónde está cada una. RUBIK tenía la hoja del plano y los cuadros de cantidades, pero no este cuadro ni las marcas en el plano.

El laboratorio produce, a partir del proyecto, tres cosas que salen del mismo cálculo y por eso coinciden siempre:
- el plano con las marcas;
- el cuadro;
- los avisos.

## Origen (SOURCE) y escultura (SCULPT)

Donante: `pascalorg/editor@297a880032d408fc8ab6d7320fbe873b73a241b9`, MIT. Se toma el **principio** y se reimplementa en JS sobre `FloorPlanProjectV1`, sin copia literal.

| Donante | Qué se toma |
|---|---|
| `packages/core/src/lib/floorplan/marks.ts` | Marcas deterministas. Recorrido horario desde el muro exterior más al noroeste, exteriores primero. Una marca asignada nunca se reasigna. |
| `packages/editor/src/lib/floorplan/schedules.ts` | Filas tipadas independientes del dibujo. Agrupación de huecos idénticos con su número de unidades. |

**Cambios para RUBIK (GENERALISE):**

| Cambio | Por qué |
|---|---|
| Marcas en castellano por clase: `P` abatible, `PC` corredera, `V` ventana, `H` hueco de paso | Práctica española, frente a `D101`/`W101` |
| Dos modos: **por tipo** (predeterminado; la marca es el tipo y el cuadro da las unidades) y **por unidad** | El primero es lo habitual en España; el segundo es el del donante |
| Dentro de un muro se lee en sentido horario real | El donante solo ordena por la posición en el muro. Hay una prueba con el muro dibujado al revés |
| Columna «Comunica»: estancias a cada lado, medidas sobre la geometría dibujada | Sirve también en muros curvos (contrato 2.x) |
| Mano deducida del giro declarado, con convención explícita y configurable | Una puerta sin giro no recibe mano inventada: sale «sin declarar» y con aviso |
| Huecos en muros a demoler fuera del cuadro y declarados; observación en muro nuevo y antepecho 0 | Lectura de reforma |
| Las marcas de huecos borrados quedan reservadas | Una revisión del plano nunca da un número antiguo a otro elemento |
| Sin pdfkit ni un segundo escritor de PDF | La hoja se imprime con el PDF del navegador (A4 apaisado, cajetín, escala gráfica). El CSV usa punto y coma y BOM para hojas de cálculo en español |

## Hallazgo crítico: `FloorPlanProjectV1` no puede guardar las marcas

`opening` tiene `additionalProperties: false` y no tiene `mark`. Sin guardar las marcas, **al insertar un hueco se renumeran los posteriores**.

Medido en el laboratorio (`vivienda-insercion`):

| Escenario | Marcas existentes que cambian |
|---|---:|
| Sin mapa previo de marcas | **4** |
| Con mapa previo | **0** (la ventana nueva recibe `V06`) |

En un expediente con planos ya entregados, renumerar es un error profesional.

**Decisión del propietario (D-PSC36-1, 22/12/2026): guardarlas de las dos formas.** Implementado y probado en el laboratorio (`src/carpentry-marks-store.js`, 13 pruebas):
- **Campo `mark` opcional en cada hueco:** propuesta de contrato 1.13.0.
- **Mapa en el expediente** (`documents/carpentry-marks-NNN.json`): guarda además las marcas por tipo.
- **Al leer:** manda el campo, el mapa completa lo que falte y las discrepancias se declaran.

Ninguna de las dos está aplicada en el producto. El validador **estricto** vigente (edificio, entrega al cliente, construcción) rechaza `mark` y el expediente vigente no admite el documento. Lo detalla [la propuesta](contract/PROPUESTA-1.13.0-opening-mark.md).

## Corrección de los datos de prueba (23/12/2026)

PSC-59 encontró que el tabique del armario (x = 3600) arrancaba en mitad de la corredera entre salón y dormitorio, que estaba en 3000–4600 mm. En obra es imposible.
- **Corrección:** la corredera pasa a 1000–2600 mm, como ya usaba PSC-59. No cambia ninguna marca ni ninguna fila del cuadro: sigue siendo PC01, entre Salón y Dormitorio.
- **Prueba:** ningún muro corta un hueco en los datos, y la regla detecta el dato antiguo.
- **Efecto en otros laboratorios:** PSC-43 hereda la vivienda; se regeneran sus datos y sus capturas.

## Estructura

| Ruta | Contenido |
|---|---|
| `src/carpentry-marks-store.js` | Guardado de las dos formas: `writeField`, `readField`, `stripField`, `validateProposed`, `mapDocument`, `readMap`, `reconcile`, `saveBoth` |
| `contract/PROPUESTA-1.13.0-opening-mark.md` | Propuesta de contrato y de expediente, no aplicada |
| `tests/marks-store.test.cjs` | 13 pruebas del guardado de las dos formas |
| `src/carpentry-schedule-core.js` | Núcleo puro (Node y navegador): `buildSchedule(project, {geometry, mode, handConvention, previousMarks, reuseReleased, displayName})`, `toCsv`, `handOf` |
| `fixtures/build.cjs` | Dos viviendas sintéticas válidas: `vivienda-base` (11 huecos, las 4 clases y los casos límite) y `vivienda-insercion` |
| `fixtures/*.json`, `fixtures/fixtures.js` | Generados. Una prueba comprueba que coinciden con el generador |
| `index.html` | Página del laboratorio: plano con marcas, cuadro, avisos, CSV e impresión |
| `tests/core.test.cjs` | 19 pruebas del núcleo |
| `tests/lab.browser.test.cjs` | Recorrido en Chromium a 1440 px y 390 px |
| `evidence/` | Capturas revisadas (sin texto chino visible) y la hoja impresa en PDF y PNG |

## Reproducir

```sh
node labs/sculpt/psc-36/fixtures/build.cjs
node --test labs/sculpt/psc-36/tests/core.test.cjs
node --test labs/sculpt/psc-36/tests/marks-store.test.cjs
node --test labs/sculpt/psc-36/tests/lab.browser.test.cjs     # CAPTURES=carpeta para regenerar evidencias
# Abrir: labs/sculpt/psc-36/index.html servido desde la raíz del repositorio (p. ej. python3 -m http.server)
```

## Resultados (22/12/2026)

- **Núcleo:** 19/19.
- **Guardado de las dos formas:** 13/13.
- **Navegador:** 1/1 en escritorio y móvil.
  - Cero errores de consola.
  - Cada marca del plano está en el cuadro y las unidades suman 11.
  - Modo por unidad: marcas del plano idénticas a las filas.
  - Inserción con y sin conservar marcas (4 → 0) y descarga CSV.
  - Descarga del proyecto con campo `mark` (1.13.0) y del mapa del expediente, ambos iguales a las marcas del plano.
  - Sin desborde horizontal; ninguna celda fuera de pantalla en móvil; botones de al menos 44 px.
  - Ningún carácter chino visible.
  - En móvil, las opciones están plegadas para dejar el plano primero.
  - La hoja impresa conserva el cajetín y oculta los controles.
- **Proyecto de ejemplo** (nombres en chino): 22 huecos procesados y salida sin ningún carácter CJK. Sin traducción usa «Estancia N»; cuando se conecte, el nombre visible vendrá de `FloorPlanDisplayName`.

## Decisiones pendientes del propietario

| ID | Decisión | Opciones |
|---|---|---|
| D-PSC36-1 | ~~Dónde guardar las marcas~~ **DECIDIDA (22/12/2026): de las dos formas** | Implementado en el laboratorio. Aplicar el contrato 1.13.0 y el documento del expediente queda pendiente de la orden de conexión (D-PSC36-4) |
| D-PSC36-2 | Convención de mano predeterminada | Vista desde el lado hacia el que abre la hoja (actual) o desde el contrario. Contrastar con la del estudio o el fabricante |
| D-PSC36-3 | Modo predeterminado | Por tipo (actual) o por unidad |
| D-PSC36-4 | Cuándo y dónde conectar | **Nada se conecta sin orden expresa.** Superficies candidatas: hoja del plano (`js/sheet-ui.js`), cuadros de cantidades (`js/quantity-schedule-core.js`), DXF (`js/dxf-export.js`) y expediente |

## Límites

- **Sin conectar:** no se ha probado con proyectos reales de usuarios. Solo dos viviendas sintéticas y el proyecto de ejemplo.
- **Datos que no existen en el contrato:**
  - material, herrajes, vidrio, hueco de obra frente a medida de hoja;
  - tipo de ventana (abatible, oscilobatiente, corredera) y el alzado de cada tipo.
  
  No se inventan; ampliarlos es otra decisión de contrato.
- **«Exterior»** significa «sin estancia dibujada a ese lado», no un dictamen.
- **La mano** es una deducción geométrica con convención declarada, no una norma.
- **El orden** usa el centro de los muros que tienen huecos. En plantas muy irregulares el recorrido horario puede no coincidir con el que elegiría una persona. La estabilidad depende del mapa previo, no del orden.
