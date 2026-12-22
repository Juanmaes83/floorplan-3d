# SCULPT PSC-43 · Señalar y preguntar (laboratorio)

**Laboratorio aislado. NO está conectado al producto** (orden del propietario, 22/12/2026: «las piedras no quiero que las conectes todavía al proyecto»).
- No modifica `index.html`, `js/`, `FloorPlanProjectV1`, el asistente, los workflows ni ramas ajenas.
- Solo **lee** módulos del producto: `project-core`, `assistant-proposals-core` (con sus dependencias) y `review-notes-core`.
- Una prueba falla si el producto llega a cargar el laboratorio.
- **Sin modelo y sin coste:** el asistente del laboratorio es simulado y local. No se ha pasado nada a Codex.

Piedra: [PSC-43 en el documento único de piedras](../../../docs/product/PIEDRAS-PASCAL-EDITOR.md).

## Qué resuelve

Hoy, para pedir algo al asistente de RUBIK hay que describirlo con palabras: «la ventana del salón que da a la calle». Es lento y ambiguo, y el cliente no conoce el vocabulario.

Con «Señalar»:
- **el dedo dice QUÉ** (identificadores del proyecto);
- **las palabras dicen QUÉ HACER** («muévelo 30 cm», «¿cuántos m² tiene?»);
- **la respuesta queda en una chincheta** sobre lo señalado, que acompaña al elemento si se mueve.

Cualquier cambio llega como **propuesta** y solo «Aplicar» toca el proyecto.

Para el negocio, es la pieza que une tres cosas que RUBIK ya tiene por separado:
- el asistente (AG-1);
- las propuestas confirmables (AG-2/AG-3);
- las observaciones del cliente ancladas a elementos (`review-notes-core`).

## Origen (SOURCE) y escultura (SCULPT)

Donante: `pascalorg/editor@297a880032d408fc8ab6d7320fbe873b73a241b9`, MIT. Se toma el **principio** y se reimplementa en JS sobre `FloorPlanProjectV1`, sin copia literal.

| Donante | Qué se toma |
|---|---|
| `packages/core/src/agent-operations/point-context.ts` | Un único contexto por pregunta. Los identificadores mandan; la imagen es solo una prueba opcional |
| `packages/core/src/lib/point-ask.ts` | Frontera con el anfitrión: sin asistente, ocupado o con fallo, la pregunta vuelve con su motivo y no se pierde |
| `packages/editor/src/lib/point-ask/{pick,region,suggestions,pin-machine}.ts`, `wiki/architecture/point-and-ask.md` | Selección de lo más interior primero, región como vista y no como selección, sugerencias locales y máquina de estados de la chincheta |

**Cambios para RUBIK (GENERALISE):**

| Cambio | Por qué |
|---|---|
| Plano 2D en mm, no escena 3D en metros | Es donde trabaja el estudio en RUBIK. El 3D queda para otro corte |
| **Sin imagen por defecto** | Privacidad y coste: el contexto son ids, nombres visibles y medidas. Ver la decisión D-PSC43-2 |
| Cada objetivo lleva el **ancla de las observaciones del cliente** (`anchorOf`) | Una pregunta señalada se guarda como observación sin un segundo formato. Prueba: `anchorOf(ancla)` la devuelve idéntica y nunca degrada a «todo el proyecto» |
| **El asistente nunca escribe** | Lo que cambia el proyecto llega como propuesta de `assistant-proposals-core` con revisión base. Si el asistente dice «escribí» sin propuesta, la chincheta pasa a error (`direct-write`) |
| Si el proyecto cambió desde la propuesta, «Aplicar» no hace nada | `revision_mismatch` deja la chincheta «Desfasada» |
| Nombres visibles en castellano, nunca en chino | Con el proyecto de ejemplo (nombres en chino) ninguna descripción ni sugerencia lleva CJK. Al conectar, el nombre vendrá de `FloorPlanDisplayName` |
| Los muros se nombran por las estancias a las que dan | Se muestrea a lo largo del muro, no solo en su punto medio: el medio de un tabique puede caer en un cruce sin estancia. Bug encontrado y corregido durante el corte |

## Qué hace la página

1. **«Señalar»** (botón o tecla C): al pasar el ratón se resalta lo que hay debajo. Prioridad: hueco › mueble › muro › estancia.
2. **Pulsar** abre un globo junto al elemento, nunca encima. Muestra el nombre del elemento, «Lo de debajo», tres sugerencias y un campo de texto.
3. **Arrastrar** pregunta por una zona. La zona es una vista con los elementos que cubre, ordenados por superficie; no es una selección.
4. **Enviar** clava una chincheta con su estado (en cola, trabajando, respondida, propuesta…). Una propuesta muestra su diferencia («Sofá: 300 mm a la derecha en el plano») con «Aplicar» y «Descartar».
5. **«Guardar como observación»** crea una observación del cliente compatible con `review-notes-core`, anclada al elemento.
6. **Esc** deshace una capa cada vez: tarjeta, globo y, por último, el modo.
7. El panel lateral muestra **el contexto exacto que se enviaría**, para revisarlo.

## Estructura

| Ruta | Contenido |
|---|---|
| `src/point-ask-core.js` | Núcleo puro (Node y navegador) |
| `src/lab-host.js` | Asistente simulado y local, sin modelo. Responde con datos del proyecto y, para mover, girar o cambiar el suelo, devuelve una **propuesta real** de `assistant-proposals-core` |
| `fixtures/build.cjs` | Vivienda amueblada sintética (la de PSC-36 más 4 muebles). Genera `vivienda-amueblada.json` y `fixtures.js` |
| `index.html` | Página del laboratorio |
| `tests/core.test.cjs` | 20 pruebas del núcleo y del circuito completo |
| `tests/lab.browser.test.cjs` | Recorrido en Chromium a 1440 px y 390 px |
| `evidence/` | Capturas revisadas: globo, propuesta y estado final, en escritorio y móvil |

Funciones de `src/point-ask-core.js`:
- selección: `candidatesAt`, `pick`, `regionPick`;
- contexto: `describe`, `buildContext`, `checkContext`, `suggestionsFor`;
- chincheta: `pinAnchor`, `pinPosition`, `createPin`, `reducePin`;
- frontera con el asistente: `createHost`;
- observaciones: `toReviewNote`.

## Reproducir

```sh
node labs/sculpt/psc-43/fixtures/build.cjs
node --test labs/sculpt/psc-43/tests/core.test.cjs
node --test labs/sculpt/psc-43/tests/lab.browser.test.cjs     # CAPTURES=carpeta para regenerar evidencias
# Abrir: labs/sculpt/psc-43/index.html servido desde la raíz del repositorio (p. ej. python3 -m http.server)
```

## Resultados (22/12/2026)

**Núcleo: 20/20.** Cubre:
- selección y «más adentro»;
- varios objetivos a la vez;
- región con límite y resto;
- anclas compatibles con `anchorOf`;
- nombres y medidas;
- contexto desfasado;
- sugerencias;
- chincheta que sigue al mueble movido y girado y al hueco desplazado, y queda huérfana si el elemento desaparece;
- estados de la chincheta, incluida la escritura directa del asistente, que acaba en error;
- circuito completo con propuesta real: confirmar mueve el sofá 300 mm; descartar no toca nada; revisión cambiada → «Desfasada»;
- frontera con el asistente (`no-handler`, `busy`, `handler-error`);
- observación aceptada por `ReviewNotes.add`;
- proyecto de ejemplo sin CJK;
- aislamiento.

**Navegador: 1/1, en escritorio y en móvil.** Comprueba:
- cero errores de consola;
- un clic fuera del modo no hace nada;
- modo con la tecla C;
- globo con «Sofá · Salón»;
- sugerencia → propuesta, sin cambiar el proyecto; «Aplicar» → sofá en x = 2600;
- región → respondida;
- observación de la ventana guardada;
- texto libre → el asistente declara que no usa modelo;
- Esc por capas;
- la chincheta sigue al sofá movido;
- sin desborde horizontal; botones de al menos 36 px (los principales, 44);
- ningún carácter chino visible.

**Revisión visual de las capturas (corregido antes de publicar):**
- globo y tarjeta tapaban el elemento señalado: ahora se colocan junto a su contorno;
- la chincheta tapaba el nombre del sofá: ahora es de tipo mapa, con la punta en el punto y el nombre en la mitad inferior de la pieza;
- etiquetas ilegibles en móvil (≈ 6 px): ahora tienen un mínimo de 11 px y el plano se encuadra sin el margen ancho del núcleo;
- en móvil se transparentaba el texto bajo el globo: ahora es opaco;
- «Mesa de centro» se salía de su caja: ahora va en dos líneas.

## Decisiones pendientes del propietario

| ID | Decisión | Opciones |
|---|---|---|
| D-PSC43-1 | Asistente real al conectar | El anfitrión del asistente actual de RUBIK (`js/assistant-ui.js`), con su coste por pregunta, o solo respuestas locales (medidas, sugerencias) sin modelo. El contrato del contexto es el mismo en los dos casos |
| D-PSC43-2 | Imagen junto al contexto | Sin imagen (actual: privacidad y coste) o un recorte del plano a petición, con aviso al cliente |
| D-PSC43-3 | ¿Quién puede señalar? | Solo el estudio, o también el cliente en la entrega, donde una pregunta señalada se convierte en observación sin asistente |
| D-PSC43-4 | Cuándo y dónde conectar | **Nada se conecta sin orden expresa.** Superficies candidatas: plano de Diseñar, panel del asistente y observaciones del cliente en Entregar |

## Límites

- **Sin modelo:** el asistente del laboratorio solo sabe responder a las sugerencias y a preguntas de medidas. A un texto libre responde que no usa ningún modelo y pide elegir una sugerencia. La calidad de un asistente real **no está medida**.
- **Solo 2D y solo planta:** no se señala en la vista 3D ni en alzados.
- **Selección múltiple** (`gesture: 'multi'`): está en el núcleo y tiene prueba, pero la página no ofrece aún una forma de añadir un segundo elemento.
- **La chincheta vive en memoria:** al recargar la página se pierde. La persistencia natural es la observación del cliente, que sí se guarda en formato compatible.
- **Piezas pequeñas en móvil:** si su nombre no cabe legible, la pieza se dibuja sin nombre; el globo lo da al señalarla.
- **Datos sintéticos:** una vivienda de 4 estancias, 4 muebles y 12 huecos, más el proyecto de ejemplo. No se ha probado con proyectos reales de usuarios.
