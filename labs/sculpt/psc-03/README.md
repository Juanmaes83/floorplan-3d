# SCULPT PSC-03 · Estancias desde los muros (laboratorio)

**Laboratorio aislado. NO está conectado al producto** (orden del propietario, 22/12/2026: «las piedras no quiero que las conectes todavía al proyecto»).

- No modifica `index.html`, `js/`, `tools/`, `FloorPlanProjectV1`, los workflows ni ramas ajenas.
- Solo **lee** del producto:
  - `js/project-core.js`: validador estricto, `suggestRoomFamily`, `roomObjects`, `clone`;
  - `js/wall-geometry-core.js`: `isCurved`.
- Parte de los datos de prueba de PSC-05.
- Una prueba falla si el producto llega a cargar el laboratorio.
- No se ha pasado nada a Codex.

Piedra: [PSC-03 en el documento único de piedras](../../../docs/product/PIEDRAS-PASCAL-EDITOR.md). Valor para RUBIK: planos importados (F2 / G-01) y reformas que parten o unen estancias.

## Qué resuelve

En RUBIK **las estancias se declaran a mano**: son polígonos que nadie contrasta con los muros. Eso deja tres huecos:

1. **Plano importado o trazado:** llegan muros y no estancias, y hay que dibujar cada una.
2. **Reforma:** al cerrar un armario o derribar un tabique, las estancias no se enteran. El armario sigue contando como dormitorio, la cocina abierta siguen siendo dos estancias, y los muebles ligados a una estancia se quedan en la equivocada.
3. **Superficie:** una estancia trazada a ejes de muro cuenta la mitad de los muros como suelo. El salón de prueba suma 20,00 m² en lugar de 18,24 m².

El laboratorio deduce de los muros los espacios cerrados y los compara con las estancias declaradas. Después **propone** cambios que una persona marca y aplica:

- **ajustar** una estancia a las caras de sus muros;
- **partir** una estancia;
- **unir** estancias;
- **crear** una estancia nueva.

Nada se escribe solo.

## Origen (SOURCE) y escultura (SCULPT)

Donante: `pascalorg/editor@297a880032d408fc8ab6d7320fbe873b73a241b9`, MIT. Se toma el **principio** y se reimplementa en JS sobre `FloorPlanProjectV1`, sin copia literal.

| Donante (`packages/core/src/lib/`) | Qué se toma |
|---|---|
| `room-graph.ts` (`extractRooms`) | La red de muros como grafo plano: cruces y encuentros en T se parten y las ramas sueltas se quitan; las caras cerradas son los espacios. Se avisa de los extremos sueltos que casi tocan otro muro (alcance de 0,4 m) |
| `room-zone-adoption.ts` | Regla de identidad. Una estancia es la de un espacio si coinciden (IoU ≥ 0,9), o si el espacio tiene la mitad de la estancia y la estancia cubre la mitad del espacio (0,5 / 0,5) |
| `structure-kernel.ts` | Al partir, la estancia conserva su identidad en la parte que más solapa. Al unir, sobrevive una y las demás se retiran. La estancia nueva hereda el suelo de la de origen. Los lados de cada muro (interior o exterior) |
| `space-detection.ts` | Lo que no se puede derivar se dice. Un nombre puesto por una persona nunca se cambia sin pedirlo |

**Cambios para RUBIK (GENERALISE):**

| Cambio | Por qué |
|---|---|
| **Propone, nunca escribe.** El donante reconcilia la escena en la misma edición; aquí `detect` devuelve una propuesta y `apply` aplica solo lo marcado | El riesgo de la piedra es un segundo escritor de estancias que pise lo que dibujó una persona |
| `apply` se niega si los muros, las estancias o los muebles cambiaron desde la propuesta | Que no se aplique una propuesta vieja sobre un proyecto nuevo |
| El polígono se lleva a las **caras de los muros** (la mitad del grosor de cada uno) | Es como RUBIK guarda la estancia: 150 mm hacia dentro de un exterior de 300 y 50 de un tabique de 100. Si el grosor cambia a lo largo de una línea, sale un escalón |
| **Fase de obra**: «después» sin lo demolido, «antes» sin lo nuevo | Los muros de RUBIK llevan estado (existente, nuevo, demolido); una reforma cambia las estancias |
| Un muro que casi cierra **quita la marca** de la propuesta que provoca | Un tabique a 250 mm de cerrar no significa «unid cocina y comedor»; seguramente falta alargarlo |
| Una forma **confirmada** por una persona se propone ajustar, pero **no viene marcada** | La revisión de la persona manda |
| Unir con **suelos distintos** exige elegir; crear propone el primer suelo del proyecto, lo dice y se puede cambiar | El contrato exige un suelo y no se inventa sin decirlo |
| Las estancias nuevas toman su uso de lo que contienen (`suggestRoomFamily`: un sofá es salón, una cama es dormitorio); si no hay pista, «Estancia», numerada si se repite | Reutiliza la única heurística de uso del producto (UX-24) |
| Lo cambiado queda `source: suggested / unreviewed` | El producto ya avisa de la geometría sin confirmar y pide revisarla |
| No hay forjados ni techos que reconciliar | En RUBIK el suelo y el techo salen del polígono de la estancia; no existen como objetos aparte |

## Hallazgos

1. **Ninguna parte de RUBIK deduce estancias de los muros.** Las estancias se declaran (`project-core`, `room-layout-ui`, el trazado) y nada comprueba que coincidan con los muros. Esto se buscó en `js/` e `index.html`: no aparece ahí, lo que no prueba que no exista en todo el repositorio.
2. **Partir una estancia no reparte sus muebles.** `roomObjects` usa `roomId` si existe. Un mueble ligado al dormitorio que queda dentro del armario recién cerrado seguiría contando como dormitorio. El laboratorio lo reasigna al partir y al unir, y la prueba lo comprueba con la propia función del producto.
3. **Medir al eje cuenta los muros como suelo.** Una estancia trazada a ejes cuenta la mitad de cada muro como suelo: 1,76 m² de más en una estancia de 18 m².
4. **Lo que ocupa un muro se dice.** Al partir, el frente nuevo del armario ocupa 0,33 m²; al unir, el tabique derribado suma 0,48 m².

## Estados de prueba

| Estado | Qué tiene | Qué propone |
|---|---|---|
| Vivienda tal cual | La vivienda corregida de PSC-05 | Nada: las 4 estancias coinciden. El tabique del armario está suelto |
| Cerrar el armario | Un frente nuevo cierra el armario. La cama y una cajonera están ligadas al dormitorio | **Partir** el dormitorio, marcado: queda en 15,44 m² y el armario sale con 2,47 m². La cajonera pasa al armario y la cama se queda |
| Cocina abierta | El tabique cocina–comedor, demolido; la mesa, ligada al comedor | **Unir**: queda «Cocina» de 36,96 m². Pide elegir el suelo y la mesa pasa a la cocina. Antes de la obra no propone nada |
| Muro que no cierra | El tabique cocina–comedor se queda a 250 mm. El salón está trazado a ejes y sin confirmar | **Unir** sin marcar (el muro casi cierra) y **ajustar** el salón de 20,00 a 18,24 m², marcado |
| Plano importado | Solo muros, huecos y muebles | **Crear** 4 estancias: «Salón» (por el sofá), «Dormitorio» (por la cama), «Estancia» y «Estancia 2» |

## Estructura

| Ruta | Contenido |
|---|---|
| `src/space-core.js` | Núcleo puro (Node y navegador): `detect`, `apply`, `signature`, `roomLabel`, `wallLabel` |
| `fixtures/build.cjs` | Los cinco estados, derivados de la vivienda de PSC-05 |
| `index.html` | Página del laboratorio |
| `tests/core.test.cjs` | 14 pruebas del núcleo |
| `tests/lab.browser.test.cjs` | Recorrido en Chromium a 1440 px y 390 px |
| `evidence/` | Capturas revisadas de cuatro estados, en escritorio y móvil |

La página tiene:
- un resumen;
- el plano con los espacios coloreados según lo propuesto, el contorno de las estancias declaradas, los muros sueltos y los que casi cierran;
- la fase de obra;
- los cambios, con su marca, «ver en el plano» y el suelo cuando hay que elegirlo;
- «Aplicar los marcados», que trabaja sobre una copia: valida, vuelve a detectar y dice qué muebles cambian de estancia;
- las estancias declaradas con su estado;
- lo que se dice y no se toca;
- la descarga de la propuesta en JSON.

## Reproducir

```sh
node labs/sculpt/psc-03/fixtures/build.cjs
node --test labs/sculpt/psc-03/tests/core.test.cjs
node --test labs/sculpt/psc-03/tests/lab.browser.test.cjs     # CAPTURES=carpeta para regenerar evidencias
# Abrir: labs/sculpt/psc-03/index.html servido desde la raíz del repositorio (p. ej. python3 -m http.server)
```

## Resultados (22/12/2026)

**Núcleo: 14/14.** Cubre:
- espacios llevados a las caras de los muros, idénticos a los polígonos que guarda RUBIK;
- fase de obra;
- partir, conservando identidad, acabados y reparto de muebles;
- unir, eligiendo el suelo;
- muro que casi cierra, con y sin el mismo suelo;
- forma confirmada sin marcar;
- plano importado;
- **punto fijo: aplicar y volver a detectar no propone nada, en los cinco estados**;
- nunca escribe solo: sin cambios en el original, solo lo aceptado, negativa si el proyecto cambió;
- geometría:
  - una L;
  - un muro que sobresale;
  - un escalón de grosor;
  - muros superpuestos;
  - muros curvos, bajos e islas;
  - un muro puente;
  - un patinillo;
- lados de los muros;
- ningún nombre chino ni id;
- aislamiento.

Las pruebas detectan **los diez errores introducidos a propósito** en el núcleo:
- unir;
- quitar la marca por el hueco;
- negarse con un proyecto cambiado;
- llevar a las caras;
- quitar puentes;
- conservar identidad al partir;
- reasignar muebles;
- no marcar lo confirmado;
- fase de obra;
- muros bajos.

**Navegador: 1/1, en escritorio y en móvil.** Comprueba:
- cada estado;
- partir y aplicar: 5 estancias y nada pendiente; los datos originales intactos;
- la fase «antes»;
- unir sin suelo, que se niega y lo dice, y con suelo, que aplica;
- el hueco de 250 mm en el plano;
- la descarga de la propuesta;
- sin desborde horizontal; controles de al menos 44 px;
- rótulos del plano de al menos 11 px;
- ningún carácter chino visible;
- cero errores de consola.

**Corregido antes de publicar:**
- el mismo hueco salía dos veces, una por cada extremo;
- un hueco junto al salón le quitaba la marca a su ajuste: ahora solo cuenta un extremo suelto *dentro* del espacio;
- al unir por un muro que no cierra decía «ya no hay muro»: ahora lo explica;
- los rótulos tapaban muebles y, en el móvil, el del armario pisaba el del comedor. Ahora van arriba a la izquierda, y si el nombre no cabe a 11 px solo se ve la superficie;
- número y unidad ya no se separan al partir la línea.

## Decisiones pendientes del propietario

| ID | Decisión | Opciones |
|---|---|---|
| D-PSC03-1 | Qué hereda la parte nueva al partir | Solo el suelo y el cómputo de superficie, sin uso ni nombre (actual), o también el uso de la estancia de origen (lo que hace el donante) |
| D-PSC03-2 | Suelo de una estancia creada | El primero del proyecto, dicho y cambiable (actual), o exigir siempre elegirlo |
| D-PSC03-3 | Quién sobrevive al unir | La que más solapa y, si empatan, la primera declarada (actual); el uso es el suyo |
| D-PSC03-4 | Umbrales | Ajuste 20 mm, «casi cierra» 400 mm, coincide 10 mm, espacio mínimo 0,5 m², adopción 0,9 / 0,5 / 0,5 (los del donante) |
| D-PSC03-5 | Cuándo y dónde conectar | **Nada se conecta sin orden expresa.** Superficies naturales: al terminar un trazado o una importación (F2 / G-01), tras editar muros y como propuesta revisable del asistente (AG-2) |

## Límites

- **Muros rectos.** Los curvos no cierran estancias en este laboratorio: se dice y no se propone nada que dependa de ellos.
- **Sin agujeros.** Un espacio con una isla de muros dentro no se propone; la estancia queda como «isla de muros dentro».
- **Los huecos se miden por extremos sueltos.** Dos muros paralelos que no se tocan no se señalan.
- **Una planta.** Escaleras, dobles alturas y altillos no se tratan.
- **No mueve muros.** Dice que uno casi cierra, pero no lo alarga.
- **Solo se reasignan los muebles ligados a una estancia (`roomId`).** Los demás el producto ya los ubica por su posición.
- **Datos sintéticos:** cinco estados de una vivienda de 4 estancias, más casos geométricos en la prueba. No se ha probado con planos reales importados.
