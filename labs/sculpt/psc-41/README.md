# SCULPT PSC-41 · Escritura protegida (laboratorio)

**Laboratorio aislado. NO está conectado al producto** (orden del propietario, 22/12/2026: «las piedras no quiero que las conectes todavía al proyecto»).

- No modifica `index.html`, `js/`, `tools/`, `FloorPlanProjectV1`, los workflows ni ramas ajenas.
- Solo **lee** del producto:
  - `js/project-core.js`: validación estricta, barrera de guardado `guardSave` y estado de activación de muros curvos;
  - `js/project-schema.js`: los campos de cada elemento;
  - `js/opening-edit.js`: `FloorPlanOpenings.guard`, la guarda de tramo de los huecos que usa el editor;
  - `js/layout-review.js`: los conflictos de muebles y puertas;
  - `js/assistant-domain-tools-core.js` y `js/proposal-core.js`: la huella `rv1` y la vigencia de ProposalV1.
- Una prueba falla si el producto llega a cargar el laboratorio.
- No se ha pasado nada a Codex.

Piedra: [PSC-41 en el documento único de piedras](../../../docs/product/PIEDRAS-PASCAL-EDITOR.md). Valor para RUBIK: que el asistente (y mañana el MCP) pueda **proponer cambios de verdad** sobre el plano sin poder romperlo. Esto toca AG-2, AG-3 y P7.

## Qué resuelve

Hoy el asistente de RUBIK solo sabe hacer dos cosas:
- cambiar el suelo de una estancia;
- mover un mueble.

El MCP local devuelve siempre `applied:false`: propone, pero nunca escribe. El propio registro de patrones lo dice en P7: faltan un parche general, guardas de borrado y aplicación desde el MCP.

El laboratorio da un **camino de escritura único y protegido**: un lote de operaciones (crear, cambiar o quitar) sobre muros, huecos, estancias, muebles y materiales que:

1. pasa por **nueve guardas ordenadas**. Cada una rechaza con `{code, opIndex, id, guard, message}`, o dice en notas lo que ha arreglado;
2. es **atómico**: entra entero o no entra nada, y el proyecto de entrada nunca cambia;
3. se **ve antes de aplicarse**: cambios en lenguaje llano y, en el plano, lo nuevo, lo que cambia y lo que se quita;
4. **solo una persona lo confirma**. Al aplicar se revisa de nuevo sobre el proyecto vigente: si alguien cambió algo entretanto, no se aplica;
5. deja un **deshacer exacto**, byte a byte. Es otro lote y pasa por las mismas guardas;
6. guarda **puntos de control** con nombre: dice qué ha cambiado desde entonces y vuelve a ellos con otro lote protegido.

## Origen (SOURCE) y escultura (SCULPT)

Donante: `pascalorg/editor@297a880032d408fc8ab6d7320fbe873b73a241b9`, MIT. Se toma el **principio** y se reimplementa en JS sobre `FloorPlanProjectV1`, sin copia literal.

| Donante | Qué se toma |
|---|---|
| `packages/mcp/src/tools/apply-patch.ts` | Lote crear/cambiar/quitar atómico, validado entero antes de escribir; rechazos como `{code, patchIndex, id, message}` |
| `packages/mcp/src/tools/patch-guards.ts` | Registro de guardas con nombre y orden (registrar de nuevo sustituye); identidad, campos inmutables, «ya quitado en este lote» |
| `packages/mcp/src/tools/honest-patch-guard.ts` | Cada cambio hace lo que dice: campo desconocido rechazado nombrándolo, `null` vacía, lo que se limpia va en notas |
| `packages/mcp/src/tools/door-wall-top-guard.ts` | Una puerta que queda por encima de su muro se rechaza, salvo si ya estaba así antes del lote |
| `packages/editor/src/lib/node-patch-preview.ts` | Vista previa del cambio sin tocar la escena |
| `packages/core/src/agent-operations/set-checkpoint.ts` | Puntos de control con nombre, guardados en la sesión, con un máximo y nombre obligatorio |

**Cambios para RUBIK (GENERALISE):**

| Cambio | Por qué |
|---|---|
| Las guardas **reutilizan las autoridades del producto**: el esquema (campos), `validate` estricto, `guardSave`, `FloorPlanOpenings.guard` y `FloorPlanLayoutReview` | Una sola regla para el asistente y para la persona; el laboratorio no inventa un segundo motor |
| **Confirmación por persona** y **vigencia ProposalV1** (`rv1`, `checkFresh`, código `revision_mismatch`) | Es el contrato de propuestas que ya tiene RUBIK (K13); el donante escribe al momento |
| El asistente **no da nada por revisado**: lo que crea queda «sin revisar» y se dice | En RUBIK la revisión es de una persona (`source.review`) |
| **Nada curvo ni inclinado** mientras OP-07 no esté activado | Es la regla del producto (`wallFeaturesActive`); se rechaza con su motivo |
| Quitar un muro con huecos exige quitarlos con él (`cascade`), y se dice cuáles | La barrera de guardado del producto solo admite perder lo que el paso declara; el lote declara exactamente eso |
| No se quita un material ni una estancia en uso | Dejaría suelos o muebles apuntando a nada |
| **Solo conflictos nuevos** bloquean (solapes de huecos y de muebles, choques de puerta) | Un proyecto antiguo con defectos debe poder corregirse sin que esos defectos lo bloqueen todo |
| Los milímetros se **redondean y se dice**; lo que no cambia nada **se omite y se dice** | Honesto: el lote se escribe tal como se ve |
| Mensajes en español con **nombres visibles**, nunca un id ni un carácter chino: «la puerta de 0,80 m entre Salón y Cocina» | Regla del propietario; el contrato da mensajes técnicos («//walls/4/thicknessMm: minimum 10») |
| Deshacer **exacto**: lo quitado vuelve a su sitio en la lista y lo cambiado se repone entero | Un deshacer que reordena cambia la huella del proyecto y rompe la vigencia |

## Hallazgos

1. **El contrato del proyecto acepta dos huecos montados en el mismo muro.** La validación estricta lo deja pasar; solo lo impide el editor de huecos (`opening-edit.js`). Cualquier otro escritor (una importación, el asistente o el MCP si un día escribe) podría montarlos. Sí rechaza un hueco fuera del muro o más alto que él. El laboratorio pasa todo lote por la misma guarda del editor.
2. **El asistente solo tiene dos operaciones y el MCP no escribe nunca.** No hay un camino general de escritura protegida: falta lo que dice P7. Aquí hay nueve guardas, 23 códigos de rechazo y 21 lotes de prueba, uno por motivo.
3. **Los rechazos del contrato no se pueden enseñar a una persona tal cual**: llevan rutas y texto en inglés. El laboratorio los traduce («grosor por debajo del mínimo (10 mm)») y guarda el original en `detail`.
4. **La barrera de guardado del producto encaja sin cambiarla.** El lote declara qué muros y huecos quita, y `guardSave` lo comprueba. Una guarda defectuosa que borrase un muro sin decirlo queda detenida: hay una prueba que lo hace a propósito.
5. **Marcar lo que crea el asistente no tiene un sitio claro en el contrato.** El laboratorio usa `source.method: 'suggested'`, que el esquema marca como experimental y reservado para F2 (D-PSC41-3).

## Estados de prueba

| Lote | Qué pide | Qué pasa |
|---|---|---|
| Reforma propuesta | Ensanchar el paso entre Cocina y Comedor, abrir una ventana en el Comedor y centrar la mesa | 3 cambios y 1 nota (la ventana queda sin revisar). Confirmar → aplicar → deshacer devuelve el proyecto exacto |
| Con notas | Quitar el tabique del armario con su puerta, retocar dos puertas, una operación que no cambia nada, un murete nuevo | 5 cambios y 4 notas: redondeo, operación omitida, puerta quitada con su muro, murete sin revisar |
| Rechazos | 21 lotes, uno por motivo, incluido uno de cuatro operaciones cuya cuarta falla | Cada uno da su código y no escribe nada; en el de cuatro, las tres buenas tampoco entran |
| Otro cambio antes de aplicar | Alguien cambia el proyecto entre confirmar y aplicar | `revision_mismatch`: no se aplica |
| Puntos de control | Guardar «antes del asistente», aplicar dos lotes, volver | Lista los 8 cambios desde entonces y vuelve a la huella exacta, por las mismas guardas |

## Estructura

| Ruta | Contenido |
|---|---|
| `src/guarded-write-core.js` | Núcleo puro (Node y navegador): `preview`, `propose`, `confirm`, `apply`, `undo`, `checkpoint`, `since`, `restoreBatch`, `registerGuard`, `listGuards` |
| `fixtures/build.cjs` | La vivienda (de PSC-03) y los lotes de prueba |
| `index.html` | Página del laboratorio: plano con la vista previa, el lote operación a operación, el rechazo, confirmar, aplicar, deshacer, puntos de control y la lista de guardas |
| `tests/core.test.cjs` | 13 pruebas del núcleo |
| `tests/lab.browser.test.cjs` | Recorrido en Chromium a 1440 px y 390 px |
| `evidence/*.png` | Capturas revisadas: vista previa, con notas, puntos de control, rechazo de huecos y rechazo atómico, en escritorio y móvil |

## Reproducir

```sh
node labs/sculpt/psc-41/fixtures/build.cjs
node --test labs/sculpt/psc-41/tests/core.test.cjs
node --test labs/sculpt/psc-41/tests/lab.browser.test.cjs     # CAPTURES=carpeta para regenerar evidencias
# Abrir: labs/sculpt/psc-41/index.html servido desde la raíz del repositorio (p. ej. python3 -m http.server)
```

## Resultados (22/12/2026)

**Núcleo: 13/13.** Cubre:
- datos de prueba válidos y sin conflictos de partida;
- registro de guardas: orden, un código por guarda, sustituir;
- los 21 lotes de rechazo, cada uno con su código y su forma `{code, opIndex, id, guard, message}`; además `empty_batch`, `invalid_id` y lotes mal formados;
- atomicidad;
- el hallazgo del contrato con los huecos montados; es la guarda del editor (`overlap`, `past-end`); un solape antiguo no bloquea, pero agrandarlo sí;
- vista previa: cambios, notas con su número de operación e intención de borrado;
- confirmación solo por persona; vigencia ProposalV1; otro proyecto; no aplicar dos veces; extensiones intactas;
- deshacer exacto, también tras quitar un muro con su puerta;
- puntos de control: nombre, límite de 8, qué cambió y volver con la huella exacta;
- la barrera de guardado detiene una guarda que borra sin decirlo, y ninguna guarda puede cambiar el proyecto de entrada;
- permisos;
- nombres visibles sin chino y sin id;
- aislamiento.

Las pruebas detectan **los veintidós errores introducidos a propósito** en el núcleo:
- lote demasiado grande;
- crear lo que existe;
- tocar lo ya quitado;
- campo desconocido;
- no omitir lo que no cambia;
- sin redondeo;
- cascada que no quita los huecos;
- sin solape de huecos;
- sin la guarda del editor;
- sin contrato;
- sin barrera de guardado;
- sin revisión de la distribución;
- sin vigencia;
- aplicar sin confirmar;
- el agente confirma;
- deshacer sin posición;
- no vigilar la entrada;
- el agente da por revisado;
- número de operación desplazado;
- sin límite de puntos de control;
- dependencias aceptadas sin cascada;
- muro demasiado bajo.

**Navegador: 1/1, en escritorio y en móvil.** Comprueba:
- la vista previa no escribe; no se aplica sin confirmar;
- aplicar y deshacer exacto;
- el cambio entre confirmar y aplicar se rechaza;
- dos lotes y vuelta al punto de control con la huella exacta;
- los 21 rechazos uno a uno, sin escribir nada;
- en el plano, el elemento rechazado en rojo;
- sin desborde horizontal; botones de al menos 44 px; rótulos del plano de al menos 11 px;
- ningún carácter chino visible;
- cero errores de consola.

**Corregido antes de publicar:**
- tras omitir una operación que no cambiaba nada, las notas siguientes señalaban la operación equivocada. Ahora conservan su número en el lote pedido;
- la comprobación propia de huecos montados se ha sustituido por la del editor (`FloorPlanOpenings.guard`). Se ha quitado código que nunca podía actuar: el contrato ya rechaza un hueco fuera del muro o más alto que él;
- dos puertas distintas se llamaban igual («puerta de 0,80 m»). Ahora se nombran por las estancias que unen;
- los muebles tapaban los nombres de las estancias; en móvil, los códigos se partían a mitad de palabra;
- el caso «el asistente da por revisado» usaba un muro que ya estaba revisado.

## Decisiones pendientes del propietario

| ID | Decisión | Opciones |
|---|---|---|
| D-PSC41-1 | Quién escribe por este camino | Solo el asistente (AG-3), también el MCP (una herramienta de escritura que hoy no existe a propósito), o todas las rutas del editor |
| D-PSC41-2 | La regla de huecos montados | Llevarla al contrato (`validate`), para que ningún escritor la salte, o mantenerla en el editor y en este camino |
| D-PSC41-3 | Cómo se marca lo que crea el asistente | `source.method: 'suggested'` (reservado para F2), un campo nuevo, o `manual` sin revisar |
| D-PSC41-4 | Qué puede pedir el asistente | Qué elementos y qué operaciones (¿quitar muros?, ¿materiales?) y el tamaño máximo del lote (hoy 40) |
| D-PSC41-5 | Puntos de control y conexión | Solo en la sesión (como aquí) o guardados en el expediente. **Nada se conecta sin orden expresa** |

## Límites

- **Una planta.** No trabaja con edificios de varias plantas (`FloorPlanBuildingV1`).
- **No rehace las estancias** al quitar o mover muros. El contorno de una estancia no cambia solo; eso es PSC-03.
- **Sin curvos ni inclinados**, por la regla de activación del producto.
- **La distribución solo bloquea** solapes, choques de puerta y escaleras nuevos. Holguras y recorridos no se revisan aquí.
- **Los nombres de lugar** («entre Salón y Cocina») se deducen mirando a 100 mm de cada cara del muro. En plantas muy irregulares pueden quedar genéricos.
- **El deshacer de la página es de un paso.** El núcleo admite encadenarlos.
- **Los puntos de control viven en memoria**, con la sesión.
