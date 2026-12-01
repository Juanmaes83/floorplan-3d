# C-02 · Identidad del proyecto de ejemplo: diagnóstico y propuesta

**Estado: INCORPORADA a la candidata de #327** por decisión del propietario del 01/12/2026, tras la verificación de Codex. Propuesta original en `claude/c02-identidad-ejemplo@90a72617`. Toca la persistencia compartida (`js/project-library.js`).

**Límite de la corrección:**
- Estabiliza la identidad de la entrada **para los cambios que se hagan a partir de ahora**.
- Los historiales y demás registros que ya quedaron huérfanos con identidades aleatorias anteriores **quedan fuera de esta entrega**: no se migran.

**Rama:** `claude/c02-identidad-ejemplo`, con base en master `e63ad7f9`.

## Síntoma (G7 de Codex sobre #327)

En el proyecto de ejemplo recién abierto:
- se aplica ROBLE y se recarga;
- se conservan el precio, la fuente y el estado «sin revisar»;
- el historial visible pasa de 1 entrada a 0;
- la entrada de biblioteca cambia.

En una copia del proyecto el historial sobrevive. Codex reprodujo lo mismo en master, así que es un fallo **heredado**.

## Causa

1. **La sesión de persistencia solo existe en el host de pruebas.** `js/persistence-store.js:44` activa `isTestOrigin` únicamente en `f0-2b.localhost`. En la Preview y en Production no hay sesión.
2. **Sin sesión, la colección del ejemplo no se guarda.** `index.html:2876` (`documentStorage.setItem`) solo guarda la colección antes de otra escritura cuando hay sesión. Así, `rubik-sota-project-library-v1` no llega a escribirse mientras el usuario no cree, duplique, renombre o guarde.
3. **Sin colección guardada, la entrada cambia en cada carga.** `js/project-library.js:37` crea la colección inicial en memoria con `Core.id('prj')`, que es aleatorio. Medido con tres cargas seguidas: `prj_3ebc…`, `prj_0103…` y `prj_ae0a…`, siempre con el proyecto `prj_reference-home`.
4. **Por eso el precio sobrevive y el historial no.** El presupuesto se guarda por **proyecto** (`rubik-budget-v1[prj_reference-home]`). El historial de precios se guarda por **entrada** (`rubik-construction-v1`, clave `entrada|project:proyecto`). Tras recargar, la entrada nueva no tiene historial.

Las pruebas de BC3 no lo detectaban por dos motivos: corren en `f0-2b.localhost`, con sesión, y llaman a `requireSaved()` antes de recargar.

## Alcance

No es exclusivo de BC3. Unos 20 módulos guardan datos por identidad de entrada (`snap.entry.id`, `app.entryId`), entre ellos:
- presentación y territorio;
- archivo del cliente;
- plan de obra, entregas y marca;
- solar y vistas del proyecto;
- exportación de escena;
- vídeo del recorrido;
- Asistente.

En la Preview y en Production, todo lo que se guarde con el ejemplo antes de la primera escritura de la colección queda huérfano al recargar. En una copia no ocurre, porque duplicar escribe la colección.

## Propuesta: un único cambio en `js/project-library.js`

Mientras la colección no se ha escrito nunca, la entrada inicial recibe una identidad **derivada de su proyecto semilla**:
- **Valor:** `prj_` + 32 hex, calculados con FNV-1a en cuatro pasadas sobre `entry:<id del proyecto>`. Es el mismo formato que `Core.id`, estable en cada carga y distinto del id del proyecto.
- **Al guardar:** la primera escritura conserva esa identidad.
- **Entradas nuevas:** crear, duplicar e importar siguen usando ids aleatorios.
- **Al cargar no se escribe nada:** no se guarda la colección sin una acción del usuario.

Lo que **no** cambia:
- el formato de la colección y la lógica de sesión, guardado y conflictos;
- las identidades de proyecto y los presupuestos;
- las colecciones ya guardadas.

## Pruebas

| Prueba | master `e63ad7f9` | Con la propuesta |
|---|---|---|
| `library.test.cjs` · nueva: identidad estable antes de la primera escritura; la primera escritura la conserva; entradas nuevas aleatorias | FAIL | PASS (7/7) |
| `c02-identidad-ejemplo.browser.test.cjs` · sin sesión (Preview/Production): ejemplo recién abierto, cambio de precio en el historial, recarga sin guardar a mano → misma entrada y mismo historial, también tras una segunda recarga | **FAIL** (entrada distinta, historial vacío) | PASS |
| La misma prueba con sesión (`f0-2b.localhost`, recarga tras el autoguardado) | PASS | PASS |

**Regresión con la propuesta** (Chromium local, sin GPU):
- **Unitarias que usan la biblioteca:** 19 suites, todas en verde.
- **Navegador:** 28 suites con 252 casos, de los que pasan 251:
  - `auditoria-324` 8/8, `brand` 3/3, `budget-ui` 4/4, `building` 3/3, `c02-identidad-ejemplo` 2/2;
  - `cabecera-proyectos` 2/2, `client-share` 2/2, `consolidacion-transversal` 3/3, `e2-comparativas` 14/14, `expediente` 4/4;
  - `guide-navigation` 14/14, `home-demos` 3/3, `m13-mspdi-export` 2/2, `no-chinese-display` 7/7, `persistence` 21/21;
  - **`presentation` 58/59**, `project-dossier` 3/3, `project-first` 5/5, `project-identity` 5/5, `solar` 14/14;
  - `story-assist` 1/1, `story-flow` 2/2, `story-layers` 4/4, `territory-integration` 3/3, `ux07-activation` 6/6;
  - `ux07-ent04-origin` 4/4, `ux07-variants-handoff` 3/3, `variants` 4/4.
- **El único rojo es heredado:** `presentation` · «R2 P16 … 1440x900». La parada seleccionada se sale 12 px de la tarjeta. Falla igual en master `e63ad7f9`, dos veces de dos, en este mismo entorno. En las pruebas dirigidas de Codex sobre `e63ad7f9` pasó, así que depende del entorno. Queda para C-02b.

## Riesgo residual

- **Datos antiguos huérfanos.** Lo guardado antes de este cambio con ids aleatorios sigue huérfano; no se migra porque no hay forma fiable de saber a qué carga pertenecía.
- **Coincidencia de identidad tras borrar la colección.** Si se borra la colección pero se conserva `rubik-construction-v1`, la entrada derivada recupera el historial de ese mismo proyecto semilla. Es el comportamiento esperado para el mismo proyecto.

## Decisión pendiente

Hay tres opciones:
1. Incorporar la propuesta a #327.
2. Integrarla como candidato propio justo después de C-02.
3. Descartarla.

Hasta que se decida, #327 no la incluye.
