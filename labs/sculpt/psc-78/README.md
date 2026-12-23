# SCULPT PSC-78 · Lista de materiales de la escena, base de un libro FF&E (laboratorio)

**Laboratorio aislado. NO está conectado al producto** (orden del propietario, 22/12/2026: «las piedras no quiero que las conectes todavía al proyecto»).
- No modifica `index.html`, `js/`, `FloorPlanProjectV1`, los workflows ni ramas ajenas.
- Solo **lee** del producto:
  - `js/quantity-core.js` (superficies);
  - `js/finish-takeoff-core.js` (rodapié);
  - `js/catalog-placement-core.js` (vínculos de catálogo CAT-03);
  - `js/project-core.js` (validador estricto).
- Una prueba falla si el producto llega a cargar el laboratorio.
- No se ha pasado nada a Codex.

Piedra: [PSC-78 en el documento único de piedras](../../../docs/product/PIEDRAS-PASCAL-EDITOR.md). Matriz: ENT-05 («sin libro FF&E»).

## Qué resuelve

Un estudio entrega al cliente, y al industrial, **qué material y qué producto va en cada estancia y cuánto**. RUBIK ya tiene las piezas:
- materiales del proyecto;
- mediciones de suelo y paredes;
- rodapié;
- catálogo de productos.

Falta lo que pide ENT-05: **una lista única por estancia**, que no se contradiga con las mediciones y que avise de lo que está mal declarado.

La lista del laboratorio responde, por estancia:
- **suelo**: material y m²;
- **paredes**: m² netos por material, con lo que lleva la otra cara;
- **rodapié**: metros;
- **carpintería**: cada hueco y a qué da;
- **mobiliario**: producto de catálogo con su referencia, o volumen genérico.

Además:
- muestra el **exterior** (fachada y peto) y los **totales por material**;
- tiene un **mapa de usos**: pulsas un material y el plano enseña dónde está;
- descarga un **CSV** para hoja de cálculo.

## Origen (SOURCE) y escultura (SCULPT)

Donante: `pascalorg/editor@297a880032d408fc8ab6d7320fbe873b73a241b9`, MIT. Se toma el **principio** y se reimplementa en JS sobre `FloorPlanProjectV1`, sin copia literal.

| Donante | Qué se toma |
|---|---|
| `packages/editor/src/lib/scene-material-refs.ts` | **Toda referencia cuenta, esté donde esté.** Un único recorrido alimenta el recuento de usos, el guardado y el pegado, «así siempre concuerdan». Reescritura de referencias que conserva la identidad de lo que no cambia |
| `packages/core/src/agent-operations/scene-materials.ts` | Igualdad de materiales sin importar el orden de las claves, para reutilizar el material igual en vez de crear otro |
| `packages/core/src/agent-operations/material-refs.ts` | Qué superficie cubre cada acabado (suelo, pared…) |

**Cambios para RUBIK (GENERALISE):**

| Cambio | Por qué |
|---|---|
| El recorrido busca campos `materialId` / `…MaterialId`, no textos sueltos | En RUBIK las referencias son ids `mat_…` en campos con nombre. Un nombre de estancia que se parezca no cuenta (probado) |
| De ese mismo recorrido salen usos, **sin uso**, **referencias rotas**, **duplicados**, unificación y lista | Es el principio del donante: si la lista y el recuento leen lo mismo, no pueden contradecirse |
| Una referencia en un sitio que la lista no sabe medir aparece como **«otra referencia»** | Un campo nuevo (una extensión futura) se ve sin tocar el código, en vez de perderse |
| Duplicado = misma categoría y mismo aspecto. El color se compara sin mayúsculas; **el nombre no cuenta** | Dos nombres para lo mismo es justo lo que duplica una lista de compra |
| Unificar y retirar **validan en estricto**, enseñan antes lo que cambia y se deshacen | Tocan declaraciones del proyecto: nada sin ver el efecto |
| Cantidades de los módulos del producto, sin recalcular | Una sola autoridad de medición. Comprobación: el suelo por material de la lista es exactamente el de `FloorPlanQuantities` |
| Productos por el vínculo CAT-03 (SKU, versión, representación) | El SKU identifica el producto; el objeto del plano sigue siendo la autoridad de tamaño y posición |
| Nombres visibles por un embudo: un nombre en chino cae a un genérico | Regla del propietario. Probado con nombres chinos generados en la prueba, sin caracteres chinos literales en el código |

## Hallazgos

1. **El material del peto no aparece en `rubik-materiales.json` ni en el moodboard.** `materialsDoc` (`js/material-tokens-core.js`) y `derive` (`js/moodboard-core.js`) recorren solo estancias, muros y objetos. `roofParapet.materialId` (esquema 1.8+) no lo ve ninguno:
   - con pintura en cuatro tabiques y en el peto, ambos cuentan 4 usos;
   - el recorrido único cuenta 5.

   Lo fija una prueba. **No he verificado** cómo pinta el kit de Blender el peto por otra vía: queda para cuando se conecte.
2. **El contrato pone el material del muro en sus dos caras.** El mortero monocapa del muro norte aparece también **dentro** del salón y de la cocina. La lista lo avisa en cada fila («el mismo material va en la otra cara»), pero la solución es de contrato (D-PSC78-1).
3. **El rodapié no tiene material en el proyecto.** Se mide (metros netos de `finish-takeoff`), pero se lista como «material no declarado».

## Corrección de los datos de prueba (23/12/2026)

PSC-05 encontró que la puerta de entrada chocaba con el aparador al abrir unos 2°: el aparador estaba en x = 7000, dentro de su barrido.
- **Corrección:** el aparador pasa a x = 5900. La lista no cambia: es el mismo producto, en la misma estancia.
- **Prueba:** la revisión de distribución del producto no da ningún choque en la vivienda.
- **PSC-05** sigue reproduciendo el dato antiguo en «Vivienda tal cual» para comprobar su hallazgo.

## Qué hay en la lista

| Partida | Cantidad | Fuente |
|---|---|---|
| Suelo | m² de la estancia | `FloorPlanQuantities` (superficie) |
| Paredes | m² netos por material y por obra nueva, por cara | Caras de `FloorPlanQuantities`; un muro dentro de la estancia y fuera de su contorno (el armario) cuenta sus dos caras enteras |
| Rodapié | m netos, descontadas puertas y pasos | `FloorPlanFinishTakeoff` |
| Carpintería | unidades, con medidas y a qué da cada lado | Proyecto (el cuadro completo es PSC-36) |
| Mobiliario | unidades; producto de catálogo con SKU o genérico | Proyecto + vínculo CAT-03 |
| Fachada (cara exterior) | m² por material | Caras de muro que no dan a ninguna estancia |
| Peto de cubierta | **sin medición** (se dice) | Su longitud depende de la cubierta, que este laboratorio no calcula |

Comprobaciones:
- **material repetido**, con la opción de unificar;
- **declarado sin uso**, con la opción de retirar;
- **vínculo de catálogo sin objeto**;
- **referencia rota**;
- **otra referencia**;
- **concordancia** con las mediciones y con el recuento de usos.

## Estructura

| Ruta | Contenido |
|---|---|
| `src/material-list-core.js` | Núcleo puro (Node y navegador): `refs`, `usage`, `duplicates`, `remap`, `merge`, `prune`, `book`, `toCsv` |
| `fixtures/build.cjs` | `obra`: la vivienda de PSC-59 con cuatro suelos, pintura, mortero, peto, un duplicado, un material sin uso, un aparador del catálogo sintético de piloto y un vínculo huérfano |
| `index.html` | Página del laboratorio |
| `tests/core.test.cjs` | 15 pruebas del núcleo |
| `tests/lab.browser.test.cjs` | Recorrido en Chromium a 1440 px y 390 px |
| `evidence/` | Capturas revisadas: lista, mapa de usos y unificación, en escritorio y móvil |

## Reproducir

```sh
node labs/sculpt/psc-78/fixtures/build.cjs
node --test labs/sculpt/psc-78/tests/core.test.cjs
node --test labs/sculpt/psc-78/tests/lab.browser.test.cjs     # CAPTURES=carpeta para regenerar evidencias
# Abrir: labs/sculpt/psc-78/index.html servido desde la raíz del repositorio (p. ej. python3 -m http.server)
```

## Resultados (22/12/2026)

**Núcleo: 15/15.** Destacan:
- las 10 referencias del proyecto, peto incluido; un campo nuevo dentro de una extensión cuenta; un nombre que se parece, no;
- el hallazgo del peto, fijado contra `materialsDoc` y el moodboard;
- referencias rotas en un proyecto que el validador rechazaría, sin romper la lectura;
- duplicados: orden de claves y mayúsculas del color no cuentan; otra categoría u otra repetición sí; se conserva el más usado;
- `remap` solo cambia campos de material y conserva la identidad de lo demás;
- unificar y retirar validan en estricto, no tocan la entrada y rechazan con motivo (`category-mismatch`, `same-material`, `unknown-material`, `nothing-to-prune`);
- cantidades:
  - pintura del salón comprobada a mano (3,8 × 2,7 − 0,8 × 2,1 + 4,8 × 2,7 − 1,6 × 2,1 = 18,18 m²);
  - rodapié igual al de `finish-takeoff`;
  - suelo por material igual al de `FloorPlanQuantities`;
  - el tabique demolido no entra;
- CSV:
  - separador «;», coma decimal y BOM;
  - comillas dobladas;
  - **una celda que empieza por `=` se neutraliza**;
- ningún nombre chino visible, también en el CSV;
- leer no cambia el proyecto;
- aislamiento.

Las pruebas detectan cuatro errores introducidos a propósito en el núcleo:
- mirar el otro lado en el centro del muro en vez de en cada tramo;
- dejar de recorrer el peto y las extensiones;
- perder las caras sin estancia;
- quitar la protección contra fórmulas en el CSV.

**Navegador: 1/1, en escritorio y en móvil.** Comprueba:
- cero errores de consola;
- la lista por estancia, con el color de cada suelo en el plano;
- la descarga del CSV, con su contenido;
- el mapa de usos: la pintura ilumina sus cuatro tabiques y explica que el peto no se dibuja; Escape lo quita;
- unificar: primero se ve qué cambia sin cambiar nada, y después se aplica;
- retirar sin uso;
- deshacer dos veces vuelve al proyecto **inicial exacto**; rehacer recupera el cambio;
- la vista de productos;
- sin desborde horizontal; botones de al menos 44 px;
- ningún carácter chino visible.

**Revisión visual de las capturas (corregido antes de publicar):**
- en escritorio, las comprobaciones quedaban fuera de la primera pantalla: la lista va ahora en una columna con desplazamiento propio;
- el resalte de los muros pintados apenas se veía (pintura casi blanca): ahora lleva borde azul;
- en móvil, el nombre del suelo chocaba con el muro y tenía menos de 11 px: ahora se parte en líneas y tiene al menos 11 px.

## Decisiones pendientes del propietario

| ID | Decisión | Opciones |
|---|---|---|
| D-PSC78-1 | Material por cara de muro | Hoy el contrato pone el mismo material en las dos caras. Mantenerlo y avisar (actual), o añadir el acabado por cara (cambio de contrato y migración: decisión del propietario) |
| D-PSC78-2 | Material del rodapié | Sin material (actual, se dice), o un campo propio en el proyecto |
| D-PSC78-3 | Unificar y retirar materiales | Con previsualización y deshacer (actual), o solo sugerir y que se haga a mano |
| D-PSC78-4 | Peto y otros elementos sin medición | Sin medición (actual), o medir con la geometría de cubierta (`exterior-volumes`) al conectar |
| D-PSC78-5 | Cuándo y dónde conectar | **Nada se conecta sin orden expresa.** Superficies naturales: Entregar (libro FF&E) y Presupuestar. Al conectar, `rubik-materiales.json` y el moodboard deberían leer del mismo recorrido, lo que corregiría el hallazgo 1 |

## Límites

- **No es un presupuesto:** sin precios (decisión D-05 del contrato). Un precio solo vendría de la ficha de catálogo con su fuente y su fecha (CAT-03), y aquí no se usa.
- **Cantidades estimadas**, con el estado que da el producto. No incluyen mermas, cortes, juntas ni rendimientos de pintura.
- **Caras de muro:**
  - una cara que da en parte a una estancia y en parte al exterior se cuenta solo por la parte de la estancia;
  - lo que queda oculto en los encuentros no se lista.
- **Una planta.** El proyecto de varias plantas no se ha probado.
- **El peto no se mide ni se dibuja** en el plano del laboratorio.
- **Solo CSV.** Ni Excel ni BC3; la ficha comercial del producto es la de CAT-02.
- **Datos sintéticos:** una vivienda de 4 estancias y el catálogo sintético de piloto («RUBIK Sintético»). No se ha probado con proyectos reales de usuarios.
