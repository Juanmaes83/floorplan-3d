# SCULPT PSC-37 · IFC de ida y vuelta (laboratorio)

**Laboratorio aislado. NO está conectado al producto** (orden del propietario, 22/12/2026: «las piedras no quiero que las conectes todavía al proyecto»).

- No modifica `index.html`, `js/`, `tools/`, `FloorPlanProjectV1`, los workflows ni ramas ajenas. La rama de Codex `codex/mod-06-08` **solo se ha leído**.
- Solo **lee** del producto:
  - `js/project-core.js`: validador estricto y `clone`;
  - `js/plan-intake.js`: `ifcExtract` e `ifcToProject`, el importador IFC que usa la subida de planos;
  - `vendor/web-ifc/`: el lector IFC (WebAssembly) que ya trae el producto.
- Parte de la vivienda de prueba de PSC-03. No usa ningún fichero IFC de terceros: los del donante no tienen licencia.
- Una prueba falla si el producto llega a cargar el laboratorio.
- No se ha pasado nada a Codex.

Piedra: [PSC-37 en el documento único de piedras](../../../docs/product/PIEDRAS-PASCAL-EDITOR.md). Valor para RUBIK: intercambio con arquitectos e ingenierías (G-04, Fase 5) sin perder la identidad de los elementos entre versiones.

## Qué resuelve

Un IFC sirve para que otro programa (Revit, ArchiCAD, BIMcollab, un visor) trabaje sobre el mismo edificio. Para eso, cada muro, puerta o estancia necesita un **GlobalId que no cambie** entre una entrega y la siguiente: es lo que permite comparar versiones, colgar incidencias o mediciones de un elemento y volver a importarlo.

Hoy en RUBIK:

1. **La exportación de la rama de Fase 5** (`codex/mod-06-08`, `js/ifc-export.js`, sin fusionar) da GUID **aleatorios** y pone en la cabecera la **hora de exportar**. Dos exportaciones del mismo proyecto nunca coinciden.
2. **El importador del producto** (`plan-intake.js`) no lee el GlobalId ni las propiedades. Al volver a exportar, todos los elementos son «nuevos» y se pierde lo que el IFC sí decía.

El laboratorio exporta un IFC4 **determinista**: el mismo proyecto da el mismo fichero, byte a byte. Después lo reimporta con el **importador real del producto** (web-ifc en el navegador), recupera del propio IFC lo que ese importador no lee y vuelve a exportar **con los mismos GUID**.

## Origen (SOURCE) y escultura (SCULPT)

Donante: `pascalorg/editor@297a880032d408fc8ab6d7320fbe873b73a241b9`, MIT. Se toma el **principio** y se reimplementa en JS sobre `FloorPlanProjectV1`, sin copia literal.

| Donante (`packages/ifc-converter/src/`) | Qué se toma |
|---|---|
| `export/guid.ts` | GlobalId **derivado** del id del elemento: un hash de 128 bits comprimido en los 22 caracteres de IFC, marcado como UUID por nombre. Un registro reutiliza el GUID que llegó con una importación y, si dos elementos lo reclaman, da al segundo uno derivado |
| `export/door-operation.ts` | La forma de abrir de cada puerta pasa a `IfcDoorTypeOperationEnum`. Lo que IFC no sabe expresar va como `USERDEFINED` con su nombre |
| `export/scene-to-ifc.ts` | Jerarquía completa (proyecto, parcela, edificio, planta), estancias como `IfcSpace` y puertas y ventanas con geometría propia, rellenando su hueco |
| `storey-semantics.ts`, `room-first.ts` | Las estancias son objetos de primera clase del modelo, no solo un dibujo |

**Cambios para RUBIK (GENERALISE):**

| Cambio | Por qué |
|---|---|
| Hash **SHA-256** propio y síncrono, recortado a 128 bits, con marca de UUID v5 | Estable y sin colisiones prácticas. Se comprueba con los vectores oficiales («abc» y la cadena vacía) |
| La semilla incluye el **id del proyecto** | Los id de RUBIK (`wal_norte`) se repiten entre proyectos: dos viviendas distintas no deben compartir GUID |
| La fecha de la cabecera es la **última modificación del proyecto** | Es lo único de la cabecera que cambiaba sin que cambiara el edificio |
| Lo que no se puede exportar bien (**muro curvo, muro inclinado**) **se omite y se dice**, con su motivo y los huecos que lleva | En la rama de Fase 5, un solo muro curvo cancela toda la exportación |
| **Fase de obra**: «tras la obra» (por defecto) o «todo, con su estado» en `Pset_WallCommon.Status` (`EXISTING`, `NEW`, `DEMOLISH`) | Es la propiedad estándar de IFC4 para reformas; así un tabique demolido viaja como demolido |
| Uso del muro en `Pset_WallCommon` (`IsExternal`, `LoadBearing`) y en el tipo (`PARTITIONING`, `SOLIDWALL`, `PARAPET`) | Es donde lo buscan otros programas |
| Uso de la estancia (`living`, `kitchen`…) en `IfcSpace.ObjectType` y superficie útil en `Qto_SpaceBaseQuantities.NetFloorArea` | Para recuperarlo al volver, y para que otro programa tenga la superficie |
| Giro de la puerta: ejes locales con **+Y hacia donde abre** y LEFT = bisagra en el x local menor | Es el convenio de IFC4; se ha contrastado con el dibujo de puertas de IfcOpenShell |
| **Sin forjados** (`IfcSlab`) | RUBIK no guarda su grosor y el laboratorio no lo inventa |
| **Sin ubicación**: `IfcSite` sin latitud, longitud, cota ni dirección | El proyecto no la necesita para intercambiar y es un dato sensible |
| Nombres visibles en español y **nunca en chino**: una estancia con nombre chino sale por su uso («Cocina») o como «Estancia». Texto no ASCII codificado como `\X2\…\X0\` | Regla del propietario e ISO 10303-21 |
| Al reimportar, se **recupera del propio IFC**: GUID, uso y estado del muro, giro de las puertas, correderas y uso de las estancias. El giro que inventa el importador se quita si el IFC no traía forma de abrir | El importador del producto no lee nada de eso. Lo recuperado se guarda en la extensión opcional `x-psc37-ifc`, que el contrato ya admite |

## Hallazgos

1. **La exportación de Fase 5 no conserva la identidad.** Medido sobre `codex/mod-06-08@9054e529` con la vivienda de prueba, solo leyendo el código:
   - dos exportaciones dan **ficheros distintos y GUID distintos** para los mismos muros;
   - la cabecera lleva la hora de exportar;
   - no hay `IfcSite` ni `IfcSpace`;
   - las **9 puertas y ventanas** no tienen geometría: IfcOpenShell responde «No suitable IfcRepresentation found» en cada una;
   - la corredera sale solo como hueco;
   - un muro curvo cancela la exportación entera.

   El esquema, eso sí, es válido.
2. **El importador del producto inventa el giro de todas las puertas.** Cada puerta vuelve con bisagra A y lado 1, marcada «sin revisar». Ignora la forma de abrir del IFC. En la vivienda, **2 de las 3 puertas con giro vuelven mal**, y la corredera y la puerta sin giro vuelven como puertas abatibles con un giro que no tenían.
3. **El importador pierde el uso y el estado de cada muro.** Todos vuelven como «uso desconocido / existente», aunque el IFC diga exterior, tabique o demolido. También se pierden el uso de cada estancia y su suelo.
4. **El importador no guarda el GlobalId.** Lo importado ya no se puede reconocer en la siguiente entrega.
5. **La geometría sí vuelve bien.** Muros, huecos y estancias vuelven con sus medidas (±5 mm en longitud, ±2 mm en grosor y altura, ±0,01 m² de superficie).

## Estados de prueba

| Estado | Qué tiene | Qué se ve |
|---|---|---|
| Vivienda | La de PSC-03: puertas con y sin giro, corredera, hueco de paso, un tabique nuevo y otro demolido | IFC de 8 muros, 11 huecos, 5 puertas, 5 ventanas y 4 estancias. Ida y vuelta: 33 de 33 GUID iguales |
| Todo, con su estado | La misma con lo demolido | 9 muros; el demolido sale como `DEMOLISH` y vuelve como demolido. 36 de 36 GUID iguales |
| Con curvo e inclinado | El tabique del armario curvo y un murete inclinado en la parcela | Se omiten los dos, con su motivo y su puerta; el resto (7 muros) vuelve igual |
| Nombres | «Habitación d'Àlex» y una estancia con nombre en chino | La tilde y el apóstrofo van y vuelven; la estancia china sale como «Cocina» y en pantalla no se ve ningún carácter chino |

## Estructura

| Ruta | Contenido |
|---|---|
| `src/ifc-core.js` | Núcleo puro (Node y navegador): `exportIfc`, `guidFromSeed`, `registry`, `sha256`, `check`, `parse`, `semantics`, `footprints`, `extractLike`, `compare`, `adopt` |
| `fixtures/build.cjs` | Los tres estados, derivados de la vivienda de PSC-03 |
| `index.html` | Página del laboratorio. Abre el IFC con el web-ifc del producto y lo convierte con su importador |
| `tests/core.test.cjs` | 16 pruebas del núcleo; la ida y vuelta usa `ifcToProject` del producto |
| `tests/lab.browser.test.cjs` | Recorrido en Chromium a 1440 px y 390 px, con web-ifc real |
| `tests/validate-ifc.py` | Validación independiente con IfcOpenShell (herramienta de desarrollo, no se distribuye) |
| `evidence/*.ifc` | Los IFC que exporta el núcleo para cada estado; una prueba exige que sigan siendo idénticos |
| `evidence/ifcopenshell-validacion.json` | Resultado de IfcOpenShell sobre esos IFC |
| `evidence/*.png` | Capturas revisadas de los cuatro recorridos, en escritorio y móvil |

La página tiene:
- el plano con lo original y lo vuelto del IFC encima, y en rojo los giros que el importador trae mal;
- la exportación: esquema, elementos, GUID, huella SHA-256 con «igual al exportar de nuevo» y lo que se omite;
- la ida y vuelta: lo que pierde el importador por sí solo y lo que queda con la recuperación;
- la identidad de cada elemento con su GlobalId y si se conserva al volver a exportar;
- la descarga del IFC.

## Reproducir

```sh
node labs/sculpt/psc-37/fixtures/build.cjs
node --test labs/sculpt/psc-37/tests/core.test.cjs
node --test labs/sculpt/psc-37/tests/lab.browser.test.cjs     # CAPTURES=carpeta para regenerar evidencias
# Validación con IfcOpenShell (en un entorno aparte): pip install ifcopenshell pytest
python3 -I labs/sculpt/psc-37/tests/validate-ifc.py labs/sculpt/psc-37/evidence/*.ifc
# Abrir: labs/sculpt/psc-37/index.html servido desde la raíz del repositorio (p. ej. python3 -m http.server)
```

## Resultados (22/12/2026)

**Núcleo: 16/16.** Cubre:
- datos de prueba válidos;
- los IFC de evidencia coinciden con lo que exporta hoy el núcleo, y su validación consta;
- SHA-256 con vectores oficiales; GUID de 22 caracteres, UUID v5, reversible;
- un GUID distinto por proyecto aunque se repitan los id;
- registro: reutiliza, nunca repite, descarta lo mal formado;
- **mismo proyecto, mismo fichero**; cambiar o añadir un muro no cambia los GUID de los demás;
- integridad: referencias resueltas, GUID únicos, jerarquía, parcela sin ubicación, puertas y ventanas con geometría, coordenadas;
- forma de abrir de cada puerta;
- el hallazgo del importador del producto, elemento a elemento;
- **ida y vuelta con recuperación: 33 de 33 GUID**, 8/8 muros, 11/11 huecos, 4/4 estancias;
- fase «todo»: lo demolido vuelve demolido;
- curvo e inclinado omitidos con su motivo;
- tildes, apóstrofos y nombres en chino;
- la comprobación detecta referencias rotas y GUID repetidos;
- emparejar no inventa (tolerancia de 200 mm);
- exportar exige un proyecto válido y algún muro;
- aislamiento.

Las pruebas detectan **los dieciséis errores introducidos a propósito** en el núcleo:
- sin marca de UUID;
- GUID aleatorio;
- semilla sin proyecto;
- registro que repite GUID;
- fecha de exportar;
- forma de abrir equivocada;
- eje Y sin invertir (dos variantes);
- curvo no omitido;
- texto sin codificar;
- no recuperar el estado;
- no recuperar la bisagra;
- dejar el giro inventado;
- emparejar sin tolerancia;
- comprobación sin referencias;
- exportar sin validar.

**Navegador: 1/1, en escritorio y en móvil, con web-ifc real.** Comprueba:
- exportación determinista y descarga idéntica al texto exportado;
- ida y vuelta: 33 de 33 GUID; pérdidas exactas del importador solo y con la recuperación; cuatro giros en rojo;
- fase «todo»: 36 de 36 GUID y el demolido de vuelta;
- curvo e inclinado;
- nombres;
- sin desborde horizontal; controles de al menos 44 px; rótulos del plano de al menos 11 px;
- ningún carácter chino visible;
- cero errores de consola.

**IfcOpenShell 0.9.0** (esquema IFC4 con reglas EXPRESS y construcción de geometría), sobre los cuatro IFC de evidencia:
- **0 errores**;
- todas las geometrías construidas (33, 36, 30 y 33);
- GUID únicos;
- elementos contenidos en la planta y estancias agregadas a ella.

**Corregido antes de publicar:**
- `Pset_DoorCommon.IsExternal` decía «puerta de entrada». Ahora dice lo que significa en IFC: puerta en un muro exterior. La entrada no tiene equivalente y se pierde (D-PSC37-3);
- la recuperación no tomaba el GUID de las hojas de puerta y ventana: ahora sí (de 23 a 33);
- el giro se comparaba por sus datos y no por su sitio: un muro que vuelve invertido daba falsos fallos. Ahora se compara la posición de la bisagra y el lado de apertura en el plano;
- los muros se rotulaban «Muro exterior · 10,00 m», dos iguales: ahora por sus estancias;
- el muro curvo se dibujaba recto.

## Decisiones pendientes del propietario

| ID | Decisión | Opciones |
|---|---|---|
| D-PSC37-1 | Exportación IFC de RUBIK | Partir de este laboratorio (determinista, con parcela, estancias y hojas con geometría), corregir la de Fase 5 con estos principios, o mantener la de Fase 5 tal cual |
| D-PSC37-2 | Fase de obra por defecto | «Tras la obra» (actual) o «todo, con su estado» |
| D-PSC37-3 | Qué más viaja en el IFC | Materiales de muros y suelos (`IfcMaterial`), la puerta de entrada (propiedad propia de RUBIK), muebles (`IfcFurniture`), forjados con un grosor declarado. Hoy se pierden y se dice |
| D-PSC37-4 | El importador del producto | Leer el GlobalId, las propiedades y la forma de abrir (lo que hace aquí `adopt`), o dejarlo como está y avisar de lo que se pierde. No debería inventar el giro sin decirlo |
| D-PSC37-5 | Cuándo y dónde conectar | **Nada se conecta sin orden expresa.** Superficies naturales: Entregar (exportación) y la subida de planos (importación) |

## Límites

- **Una planta.** No exporta edificios de varias plantas (`FloorPlanBuildingV1`) ni escaleras.
- **Solo muros rectos de altura uniforme.** Los curvos y los inclinados se omiten y se dice.
- **Geometría sencilla:** cajas extruidas. Sin encuentros limpios entre muros (se solapan en las esquinas, como en la exportación de Fase 5), sin capas (PSC-08) ni marcos de puerta.
- **La recuperación empareja por posición** (a menos de 200 mm, tras alinear los muros). Un IFC de otro programa con el plano muy cambiado puede dejar elementos sin GUID: se cuentan como «sin emparejar».
- **El lector STEP del laboratorio** sirve para comprobar sus propios ficheros y leer propiedades estándar; no es un lector IFC general. La geometría de un IFC ajeno la lee web-ifc.
- **Probado con IFC propios y sintéticos.** No se ha probado con IFC reales de Revit o ArchiCAD: no hay ninguno con licencia en el repositorio.
- **IfcOpenShell** se usó como herramienta de validación en un entorno aparte. No es una dependencia del producto ni del laboratorio.
