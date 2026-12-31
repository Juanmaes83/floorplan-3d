# Rubik Floorplan MCP — consulta local de solo lectura

Servidor MCP local para consultar un archivo JSON exportado desde Rubik Sota. El servidor trabaja en **solo lectura** sobre un archivo explícito. Una orden local independiente permite guardar una variante revisada en RUBIK.

## Requisitos y arranque

- Node.js 22.13 o posterior.
- Un JSON exportado desde Rubik. Si no cumple `FloorPlanProjectV1`, usa el diagnóstico para identificar el primer bloqueo de los datos. La guía de recorrido tampoco necesita leer su contenido.
- El cliente MCP ejecutará el proceso local por `stdio`; el servidor no abre un puerto ni hace conexiones de red.

Desde esta carpeta:

```sh
npm ci
npm start -- --project /ruta/absoluta/al/proyecto.json
```

El mensaje de arranque y los errores se escriben por `stderr`; `stdout` queda reservado para el protocolo MCP.

Para Claude Code, registra el comando con las rutas absolutas de Node, `src/server.mjs` y del JSON:

```sh
claude mcp add --transport stdio rubik-floorplan -- node /ruta/al/repo/tools/rubik-mcp/src/server.mjs --project /ruta/al/proyecto.json
```

El servidor vuelve a leer ese mismo archivo en cada consulta de datos. Si exportas el proyecto de nuevo sobre el mismo archivo, la siguiente llamada analizará el contenido nuevo. El hash SHA-256 de las respuestas sobre el proyecto identifica exactamente el JSON leído. Para cambiar a otro archivo, detén y vuelve a iniciar el servidor.

## Herramientas

- `get_workflow_guidance`: los 27 recorridos del Asistente en ES, EN o ZH. Indica qué hacer en RUBIK y qué herramientas MCP aplican. Sin `stepId` devuelve las cinco fases. El resultado señala que desconoce el estado del editor en vivo y que no aplica cambios.
- `get_project_summary`: esquema, hash, escala, recuentos y superficie útil aproximada.
- `list_project_elements`: páginas de estancias, muros, huecos y muebles; permite filtrar por nombre/ID y estancia a partir de geometría.
- `get_project_element`: consulta un elemento por ID con la misma relación espacial.
- `review_layout`: reutiliza la geometría de la revisión de distribución de Rubik. La holgura es opcional y nunca se inventa un valor por defecto.
- `diagnose_project`: primer error del validador canónico o, si el JSON es válido, hallazgos agrupados de escala, procedencia, puertas incompletas y relaciones espaciales inciertas.
- `measure_elements`: distancia 2D determinista entre dos IDs, con modo explícito `reference_points` o `regions`, puntos justificativos, unidades y hash.
- `inspect_pair_clearance`: inspecciona dos muebles con umbral explícito; distingue la distancia mínima recta, los obstáculos en ese segmento y una cadena de puertas documentada entre estancias. No certifica un paso.
- `check_route_2d`: con dos puntos `{x,y}` explícitos y `widthMm` explícito, comprueba si un disco 2D de ese diámetro puede ir de uno a otro por estancias y huecos de paso documentados. Devuelve estado, trayectoria verificada, anchura limitante, razones y hash.

- `propose_layout` (Etapa 2, laboratorio): propone una nueva posición para un mueble (`objectId`) con un objetivo acotado y `expectedSha256`.
  - Objetivos: `resolve-placement-conflict`, o `clear-door-swing` con `openingId`.
  - Devuelve un `RubikLayoutProposalV1` en uno de cuatro estados: `candidate-reviewable`, `pending`, `blocked` o `no-change-needed`.
  - **Nunca aplica nada** (`applied:false`).

Cada herramienta declara anotaciones MCP de solo lectura. No hay herramientas para mover, crear, borrar, guardar o exportar. La superficie se calcula desde polígonos guardados y no es una medición certificada.

### Relación por estancia (v0.1.1, primer corte de Etapa 1)

Cada elemento de `list_project_elements` y `get_project_element` añade `relation`:

```json
{
  "roomIds": ["rom_rect", "rom_next"],
  "status": "shared",
  "method": "wall_strip_polygon_contact",
  "evidence": [
    { "roomId": "rom_rect", "overlapAreaMm2": 0, "contactLengthMm": 4000 },
    { "roomId": "rom_next", "overlapAreaMm2": 0, "contactLengthMm": 4000 }
  ]
}
```

El ejemplo procede del muro compartido del fixture sintético `fixtures/spatial-project.cjs`. `roomIds` se deriva de los polígonos de estancias y de la huella girada del mueble, la banda del muro o el subtramo del hueco. En un mueble que traiga `roomId` guardado se conserva ese campo anterior y `relation.storedRoomId` lo identifica expresamente; una discrepancia no cambia el JSON ni fuerza la atribución. Los estados son `unique` (una estancia sustentada), `shared` (muro/hueco con varias), `ambiguous` (mueble que cruza, toca solo un límite, queda parcialmente fuera o contradice su campo guardado) y `unattributed` (ninguna). `reason` explica la incertidumbre cuando procede. Áreas en mm², longitudes y coordenadas en mm.

El filtro `roomId` de `list_project_elements` devuelve una estancia solo cuando coincide con **su propio ID**. Para muebles, muros y huecos, incluye los que tengan ese ID en `relation.roomIds`; un elemento compartido o ambiguo aparece en todas las estancias implicadas con el mismo ID original. Un ID inexistente devuelve `total:0`. Búsqueda y estancia se combinan antes de `offset`/`limit`; el máximo sigue en 100 elementos por página y la respuesta en 750 KiB. No se usa solo el centro del mueble ni se atribuye un hueco por todo el muro si su subtramo no llega a esa estancia.

Las reglas, tolerancias numéricas y límites están en [relaciones espaciales](https://github.com/Juanmaes83/floorplan-3d/blob/1b41eadf92944b83520e97df1caedc0f9753a35a/docs/technical/local-mcp-spatial-relations.md).

### Diagnóstico y medidas (v0.1.2, segundo corte de Etapa 1)

```text
diagnose_project({})
measure_elements({"idA":"obj_rect","idB":"obj_next","mode":"reference_points"})
measure_elements({"idA":"obj_rect","idB":"obj_next","mode":"regions"})
```

El diagnóstico permite arrancar con JSON mal formado o contrato inválido para mostrar **un único error canónico**, su categoría y qué verificaciones no se ejecutaron. No acepta ese archivo para las otras herramientas. En un proyecto válido añade hallazgos independientes con severidad, ID, regla y evidencia; `estimated`/`pending` es un aviso informativo, no un defecto del contrato. La salida acota a 100 los hallazgos visibles e indica si hubo truncamiento.

`reference_points` usa el centro guardado de cada mueble o el punto medio del eje de cada muro/hueco. No ofrece centro de estancia. `regions` mide la mínima distancia euclídea entre huellas giradas, bandas de muros, subtramos de huecos y polígonos de estancias; contacto o solape da 0 mm. Ambas salidas incluyen `pointA`, `pointB`, `units:mm`, `plane:2d`, `scaleConfidence`, estado de relación por estancia y SHA-256 del archivo. Si la relación espacial es ambigua, la medida geométrica sigue visible con `status:spatial_relation_uncertain`. IDs ausentes, geometría degenerada y combinaciones no soportadas dan error explícito. Ningún modo calcula holgura transitable, altura ni 3D.

La [semántica completa, ejemplos y límites](https://github.com/Juanmaes83/floorplan-3d/blob/1b41eadf92944b83520e97df1caedc0f9753a35a/docs/technical/local-mcp-diagnostics-measures.md) distingue esas medidas de una holgura utilizable.

### Obstáculos y puertas documentadas (tercer corte parcial de Etapa 1)

```text
inspect_pair_clearance({"idA":"obj_rect","idB":"obj_next","clearanceMm":600})
```

La consulta usa la huella de dos muebles, identifica bandas sólidas, subtramos de hueco y otros muebles que cruzan el segmento mínimo, y registra una cadena de puertas entre las estancias derivadas. Una cadena documentada o un segmento sin obstáculos **no acredita una ruta ni su anchura**. [Reglas y pendientes](https://github.com/Juanmaes83/floorplan-3d/blob/1b41eadf92944b83520e97df1caedc0f9753a35a/docs/technical/local-mcp-clearance-connectivity.md).

### Recorrido 2D con desvíos y anchura (cuarto corte de Etapa 1, v0.1.4)

```text
check_route_2d({"start":{"x":1000,"y":2000},"end":{"x":5000,"y":2000},"widthMm":800})
```

- **Agente:** un disco de diámetro `widthMm` cuyo centro recorre la trayectoria. El contacto es admisible con una tolerancia de 10⁻⁶ mm.
- **Puntos:** deben darse de forma explícita; no se infieren desde muebles ni estancias. Cada uno debe quedar dentro de una única estancia o hueco y con distancia libre ≥ radio.
- **Dominio:** estancias, más puertas, correderas y huecos con antepecho 0 compartidos por dos estancias. Las ventanas, los muros activos y los muebles son obstáculo, salvo alfombras y splits.

Estados:

- `recorrido_demostrado_en_modelo_2d`: incluye una polilínea verificada con distancias exactas y la anchura limitante exacta sobre esa trayectoria.
- `bloqueado_por_geometría_documentada`: la separación está demostrada por celdas certificadas. Las razones nombran el hueco o la puerta que la causa y su medida exacta.
- `evidencia_insuficiente`: el margen es inferior a la resolución.
- `no_evaluable`: un punto no es válido o hay estancias o huecos solapados.
- `límite_de_cálculo`: se ha agotado un presupuesto de geometría, celdas, iteraciones o tiempo. Nunca se convierte en bloqueado ni en demostrado.

Ningún estado acredita accesibilidad, evacuación, normativa, altura libre ni transitabilidad real. La anchura de un hueco es la nominal: no descuenta hoja ni marco. Con escala `estimated` o `pending` la respuesta lo indica en `limits`.

[Contrato, garantías, presupuestos y límites](https://github.com/Juanmaes83/floorplan-3d/blob/1b41eadf92944b83520e97df1caedc0f9753a35a/docs/technical/local-mcp-route-2d.md).

### Propuestas explicables (Etapa 2, laboratorio)

```text
get_project_summary()                       → snapshot.sha256
propose_layout({"objectId":"obj_chair","goal":"clear-door-swing","openingId":"opn_door","expectedSha256":"<sha256>"})
```

**De dónde sale la candidata.** Del generador de `FloorPlanPlacement.find` (`FloorPlanPlacement.candidates`), con su mismo orden, prefiltro, redondeo, tolerancia y presupuesto: anillos de `stepMm` alrededor de la posición actual y, como máximo, `maxCandidates` posiciones. Si `layout-review` rechaza una posición que `FloorPlanPlacement` acepta, la búsqueda **sigue** con el mismo presupuesto (y un máximo de 250 verificaciones completas). La candidata es la primera que supera todas las comprobaciones, no la mejor.

**Cómo se comprueba.** Sobre una copia efímera en memoria, con `FloorPlanPlacement` y `layout-review`. Una puerta se evalúa con la hoja precisa de `layout-review`.

**Qué conserva y qué cambia.** Se conservan el ID, el tamaño, el giro y la estancia del mueble; solo cambia su posición. Un hash distinto devuelve `blocked/stale-source`.

**Qué se informa como `pending`.** Se marcan `pending`, nunca como imposibilidad demostrada:

- una búsqueda que agota el presupuesto o la cuadrícula;
- una estancia ambigua;
- una puerta sin `swing` (con `clear-door-swing`), o un conflicto que solo existe por el barrido **supuesto** de una puerta sin `swing` (`conflict-based-on-assumed-swing`);
- una discrepancia entre los dos modelos.

**Qué no genera.** No genera parches, no escribe ningún JSON ni crea variantes; eso corresponde a las Etapas 3 y 4.

[Pruebas de los controles de etapa 2](test/validation-stage2.test.cjs).

## Límites y privacidad

- El proceso solo puede leer el archivo indicado al arrancar. Ninguna herramienta recibe rutas.
- Rechaza enlaces simbólicos en el archivo final y archivos superiores a 15 MiB. Un JSON inválido solo puede diagnosticarse; las consultas ordinarias lo rechazan.
- Respuestas limitadas a 750 KiB; las consultas de elementos se paginan.
- La revisión MCP admite hasta 100 muebles para mantener acotado el coste geométrico. La app Rubik conserva su propio flujo de revisión.
- Las salidas usan listas blancas de campos. No exponen `sourceImages`, imágenes incrustadas, rutas locales ni el documento completo.
- Funciona con una copia exportada: no consulta cambios no exportados del editor, no modifica el archivo y no lo sube a ningún servicio.

## Pruebas

```sh
npm test
npm run check
```

`test/proposal.test.cjs` y `test/proposal-protocol.test.mjs` cubren `propose_layout`:

- los cuatro estados;
- las entradas inválidas y adversariales;
- determinismo, mismos bytes y mismo hash;
- ausencia de escrituras y de red;
- el protocolo stdio real.

Las pruebas comprueban validación, consultas y paginación, relaciones espaciales sintéticas, rechazo de symlinks, hash de la fuente, lectura sin mutaciones y reutilización de la revisión existente. Para `check_route_2d`:

- una matriz sintética con medidas conocidas (`fixtures/route-projects.cjs`), cuyas trayectorias revisa un verificador independiente;
- un contraste aleatorio con una búsqueda por fuerza bruta que no comparte código (`test/route-crosscheck.test.cjs`). En Windows sin privilegio de creación de symlinks se omite únicamente ese caso de seguridad; sigue ejecutándose en Linux CI. El rechazo de JSON inválido se comprueba por separado.

El `package-lock.json` fija las dependencias de esta entrega. Se actualizó el SDK MCP a `1.32.1` tras detectar la alerta [GHSA-6qxp-vccf-f47h](https://github.com/advisories/GHSA-6qxp-vccf-f47h) en la versión anterior; el servidor usa stdio y no el cliente OAuth afectado. En aquel momento, `npm audit` no reportaba vulnerabilidades para el lock.

El corte de integración actualiza Zod y las dependencias transitivas afectadas. La evidencia y el alcance de la validación con el proyecto autorizado están en [Validación Beta 01](https://github.com/Juanmaes83/floorplan-3d/blob/1b41eadf92944b83520e97df1caedc0f9753a35a/tools/rubik-mcp/validation/real-beta01.md).

### Simular y revisar una variante (etapas 3 y 4)

1. En RUBIK abre la planta y pulsa **Asistente → Revisar con MCP local → Guardar JSON para MCP**. Para un edificio, usa **Plantas → Exportar esta planta (JSON 1.x)**. Abre el JSON en el servidor local con el arranque anterior.
2. En el cliente MCP ejecuta `diagnose_project` y `get_project_summary`. Toma de este último `snapshot.sha256`. Usa `propose_layout` con `objectId`, `goal` y `expectedSha256`. `clear-door-swing` requiere también `openingId`.
3. Llama a `simulate_layout` con los mismos argumentos. El resultado compara superficie, número de muebles y revisión geométrica antes y después. Si indicas `clearanceMm`, aplica el mismo umbral a ambos estados. Revisa las exclusiones y la confianza de escala. Solo `candidate-reviewable` devuelve `simulationSha256`.
4. En una terminal local interactiva, ejecuta desde esta carpeta y sustituye los valores por los del resultado. Repite los argumentos opcionales si se usaron en la simulación.

```sh
npm run variant -- --project ORIGINAL.json --output-dir CARPETA --object-id ID --goal resolve-placement-conflict --expected-sha256 SHA_DEL_ORIGINAL --simulation-sha256 SHA_DE_LA_SIMULACION
```

La terminal muestra las poses, métricas, exclusiones y destino. Escribe la frase `GUARDAR` seguida de los ocho caracteres indicados si apruebas el resultado. Salir o introducir otra frase cancela. El ZIP aparece completo en una carpeta existente, con nombre nuevo y sin sobrescribir archivos. Requiere un sistema de archivos local que admita enlaces duros. Si el original o la carpeta cambian antes de la escritura, repite la revisión.

5. Abre el ZIP de revisión y extrae **project.json**. En RUBIK usa **Archivo → Importar proyecto JSON**. Se añade un proyecto independiente con el sufijo «Variante MCP». Conserva `simulation.json` junto al ZIP para comprobar la procedencia, la huella del original y la del JSON de variante. El vínculo de grupo de **Comparar** vive en la biblioteca local de RUBIK. El ZIP de revisión conserva su relación mediante el manifiesto.

El servidor MCP de consulta nunca escribe. El comando de variante es independiente y solo exporta una planta y la posición de un mueble existente. Preserva los campos canónicos y las referencias que ya incluía el JSON. No incluye los bytes de fotos, GLB u otros recursos externos, presupuestos de la biblioteca ni el edificio completo. Si esos recursos son necesarios, conserva también los artefactos originales de RUBIK. La revisión geométrica 2D no certifica accesibilidad, cumplimiento, recorridos, alturas ni otras plantas. Si el cliente MCP usa un proveedor, comprueba qué resultados transmite antes de seleccionar un proyecto privado.
