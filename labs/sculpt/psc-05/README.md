# SCULPT PSC-05 · Verificación honesta del proyecto (laboratorio)

**Laboratorio aislado. NO está conectado al producto** (orden del propietario, 22/12/2026: «las piedras no quiero que las conectes todavía al proyecto»).
- No modifica `index.html`, `js/`, `tools/`, `FloorPlanProjectV1`, los workflows ni ramas ajenas.
- Solo **lee** del producto:
  - `js/project-core.js` (validador estricto);
  - `js/tracing-core.js` (avisos W1–W4);
  - `js/plan-validation-core.js` (referencias orientativas);
  - `js/layout-review.js` (distribución);
  - `tools/rubik-mcp/src/diagnostics.cjs` (diagnóstico MCP, solo en Node).
- Del laboratorio PSC-78 usa la lista de materiales.
- Una prueba falla si el producto llega a cargar el laboratorio.
- No se ha pasado nada a Codex.

Piedra: [PSC-05 en el documento único de piedras](../../../docs/product/PIEDRAS-PASCAL-EDITOR.md). Matriz: PRE-01 (preflight de integridad), AG-1.

## Qué resuelve

RUBIK comprueba muchas cosas, pero **por separado**, cada una con su formato y sin decir qué se quedó sin mirar:
- el validador del contrato;
- los avisos del dibujo W1–W4;
- las referencias de plan;
- la revisión de distribución;
- el diagnóstico del servidor MCP.

Un estudio, o un asistente antes de proponer un cambio, necesita **un informe único** que diga:
1. **qué impide usar la vivienda**, primero (una estancia sin acceso, una puerta que no llega a abrir);
2. los avisos y, al final, las notas;
3. **qué se ha comprobado y qué no**, con el motivo: falta un dato, no se dio un umbral, queda fuera del alcance;
4. **qué cambió desde la verificación anterior**: qué hallazgos son nuevos, cuáles se resolvieron de verdad y cuáles **dejaron de comprobarse**.

Nunca dice «cumple» ni «correcto»: como mucho, «sin avisos en lo comprobado».

## Origen (SOURCE) y escultura (SCULPT)

Donante: `pascalorg/editor@297a880032d408fc8ab6d7320fbe873b73a241b9`, MIT. Se toma el **principio** y se reimplementa en JS sobre `FloorPlanProjectV1`, sin copia literal.

| Donante (`packages/core/src/agent-operations/`) | Qué se toma |
|---|---|
| `verify-scene.ts` | Registro de comprobaciones con orden; cada módulo registra la suya y registrar de nuevo la sustituye. Lo que no se puede comprobar se dice («not checked here»). `hasIssues` no cuenta las notas |
| `scene-issue-groups.ts` | Hallazgos agrupados por clase y ordenados: primero los que impiden el uso (sin acceso, puerta bloqueada; una hoja que se para antes de 30° no deja pasar), las notas al final; recuento y elementos de cada grupo |
| `scene-check-policy.ts` | Quitar lo repetido cuando un hallazgo ya lo dice otro |
| `scene-review.ts` | Revisión «desde un momento»: creado, cambiado y borrado por clase, con un tope de ids por clase y recuentos exactos |

**Cambios para RUBIK (GENERALISE):**

| Cambio | Por qué |
|---|---|
| Reúne las comprobaciones que RUBIK ya tiene, sin recalcularlas | Una sola autoridad por comprobación; el informe solo las ordena y las explica |
| Cada comprobación declara su estado (completa, parcial, sin ejecutar, falló) y **lo que no comprobó** | Lo pide PRE-01: un informe que no lo dice no es honesto |
| Si el proyecto no pasa el validador, **se bloquea** y no se ejecuta nada más | Comprobar sobre un dato roto da hallazgos falsos (como hace el diagnóstico MCP) |
| La falta de dato va a «sin comprobar», nunca a hallazgos | Una altura de techo no declarada no es un techo bajo |
| **Política explícita** de repetidos, y el informe cuenta cuántos quitó | El diagnóstico MCP repite W1/W4 y la falta de bisagra de las puertas; el informe no debe inflarse |
| **«Resuelto» solo si se volvió a comprobar** | Si se quita la holgura mínima, o una puerta pierde su bisagra, el hallazgo desaparece sin estar resuelto: va a «ya no se comprueban» |
| Comprobación propia: **acceso a cada estancia** por sus huecos, desde una puerta que dé al exterior | El donante la tiene (`room_unreachable`); en RUBIK no había nada equivalente a nivel de proyecto |
| Nombres humanos («Puerta 900 mm · Comedor / exterior») por un embudo sin chino ni ids | Regla del propietario; probado con nombres chinos generados en la prueba |

## Hallazgos

1. **Los datos de prueba de PSC-78 traen un error que se me pasó al hacerlos.** La puerta de entrada choca con el aparador al abrir unos 2°.
   - Lo detecta `layout-review` (que ya existía en RUBIK) en cuanto se usa en el informe único.
   - Aquí es el caso «Vivienda tal cual», y «Corregida» aparta el aparador.
   - **Corregido el 23/12/2026** en PSC-78 (rama `claude/sculpt-datos-prueba`): el aparador está en x = 5900, como en «Corregida». «Vivienda tal cual» reproduce aquí el aparador en su sitio original (x = 7000) para que el hallazgo siga comprobándose.
2. **Las comprobaciones del producto se repiten entre sí.** El diagnóstico MCP repite los avisos W1 y W4 del dibujo y la falta de bisagra que señala la revisión de distribución. Además, marca como «sin estancia clara» el sofá que W3 ya da por metido en un muro. Por separado, quien lea los informes ve el mismo problema dos o tres veces.
3. **La única comprobación de acceso que he encontrado es la de la visita 3D** (`nav3d-waypoint`, ruta hasta un destino). Ninguna dice, para todo el proyecto, qué estancia ha quedado sin puerta. En «Tras el asistente», quitar dos huecos deja la cocina aislada y ninguna otra comprobación lo detecta.

## Estados de prueba

| Estado | Qué tiene | Veredicto |
|---|---|---|
| Vivienda tal cual | La de PSC-78 | Con avisos: la puerta de entrada no llega a abrir; 4 notas |
| Corregida | El aparador fuera del barrido de la puerta | Sin avisos en lo comprobado, con comprobaciones incompletas |
| Tras el asistente | Sin la puerta salón–cocina ni el hueco cocina–comedor, la puerta del armario a 600 mm y el sofá metido en el tabique | 3 avisos (la cocina sin acceso, primero) |
| Proyecto inválido | Una estancia apunta a un material que no existe | Bloqueado; nada más se ejecuta |

## Estructura

| Ruta | Contenido |
|---|---|
| `src/verify-core.js` | Núcleo puro (Node y navegador): `register`, `unregister`, `verify`, `since`, `group` |
| `fixtures/build.cjs` | Los cuatro estados, derivados de la vivienda de PSC-78 |
| `index.html` | Página del laboratorio |
| `tests/core.test.cjs` | 15 pruebas del núcleo |
| `tests/lab.browser.test.cjs` | Recorrido en Chromium a 1440 px y 390 px |
| `evidence/` | Capturas revisadas de los cuatro estados, en escritorio y móvil |

La página tiene:
- el veredicto arriba, con el recuento de comprobaciones;
- los grupos de hallazgos: al pulsar uno se ve en el plano, con el barrido de la puerta cuando lo hay;
- «qué se ha comprobado» y «qué NO»;
- «desde la verificación anterior»;
- un campo de holgura mínima;
- la descarga del informe en JSON.

## Reproducir

```sh
node labs/sculpt/psc-05/fixtures/build.cjs
node --test labs/sculpt/psc-05/tests/core.test.cjs
node --test labs/sculpt/psc-05/tests/lab.browser.test.cjs     # CAPTURES=carpeta para regenerar evidencias
# Abrir: labs/sculpt/psc-05/index.html servido desde la raíz del repositorio (p. ej. python3 -m http.server)
```

## Resultados (22/12/2026)

**Núcleo: 15/15.** Destacan:
- registro: orden, sustitución, y una comprobación que falla no tumba a las demás;
- el hallazgo de PSC-78 y su resolución al apartar el aparador;
- orden de grupos y notas fuera de los avisos;
- veredicto «sin avisos en lo comprobado» **solo** si todo se comprobó; ningún texto dice «cumple», «correcto», «apto» ni «certificado»;
- proyecto inválido bloqueado;
- acceso: la cocina aislada; sin entrada se dice una vez (política); las ventanas no son acceso;
- referencias orientativas con su medida, y la falta de dato en «sin comprobar»;
- dar la holgura mínima convierte «sin comprobar» en comprobado;
- política de repetidos con el diagnóstico MCP real: mismos grupos con y sin él;
- «desde la verificación anterior»: recuentos exactos y como mucho 12 ids por clase;
- **lo que deja de comprobarse no cuenta como resuelto**: holgura quitada, puerta sin bisagra, proyecto inválido después;
- ningún nombre chino ni id técnico en los mensajes;
- verificar no cambia el proyecto;
- aislamiento.

Las pruebas detectan siete errores introducidos a propósito en el núcleo:
- no tratar como bloqueada una puerta que se para antes de 30°;
- no bloquear un proyecto inválido;
- contar las ventanas como acceso;
- quitar la política de repetidos;
- decir «sin avisos» con comprobaciones incompletas;
- convertir la falta de dato en hallazgo;
- dar por resuelto lo que solo dejó de comprobarse.

**Navegador: 1/1, en escritorio y en móvil.** Comprueba:
- cero errores de consola;
- el veredicto y el recuento de cada estado;
- el grupo de la puerta en el plano, con su barrido;
- la holgura mínima;
- la comparación entre estados («Resueltos (1)» y «Ya no se comprueban (1)»);
- la cocina sin acceso resaltada;
- el informe JSON del proyecto bloqueado;
- sin desborde horizontal; botones de al menos 44 px;
- ningún carácter chino visible.

**Corregido antes de publicar:**
- **la comparación daba por «resuelto» un hallazgo que solo había dejado de comprobarse**: lo destaparon las pruebas del navegador al quitar la holgura y cambiar de estado. Ahora es una categoría aparte, con su prueba;
- en las capturas:
  - el recuento decía «parcials» y «sin ejecutars»;
  - «1 cambiados»;
  - los cinco «fuera del alcance» salían repetidos: ahora se agrupan.

## Decisiones pendientes del propietario

| ID | Decisión | Opciones |
|---|---|---|
| D-PSC05-1 | Qué impide usar la vivienda | Estancia sin acceso, sin entrada y puerta que no llega a 30° (actual, como el donante); ¿algo más, o algo de esto solo como aviso? |
| D-PSC05-2 | Proyecto inválido | Bloquear todo (actual), o ejecutar lo que no dependa del error |
| D-PSC05-3 | Umbrales | Holgura sin valor por defecto (actual, como `layout-review`); las referencias de plan siguen siendo orientativas. Una fuente normativa la decide el propietario |
| D-PSC05-4 | Diagnóstico MCP | Fuera de la página, con su resultado pasado al informe (actual), o integrarlo |
| D-PSC05-5 | Cuándo y dónde conectar | **Nada se conecta sin orden expresa.** Superficies naturales: antes de aplicar una propuesta del asistente (PRE-01 / K13), al entregar y en el MCP |

## Límites

- **No es una comprobación normativa ni estructural.** Las referencias (puertas 700/900 mm, pasos 2100 mm, dormitorio 9 m²) son orientativas.
- **El acceso es topológico:** se mide por huecos, no por recorridos libres; los barridos de puerta los revisa la distribución.
- **El validador informa solo del primer error.**
- **Una planta.** El proyecto de varias plantas, y las escaleras, no se han probado.
- **El diagnóstico MCP no corre en la página** (es de Node); en las pruebas del núcleo sí, con su resultado real.
- **Datos sintéticos:** cuatro estados de una vivienda de 4 estancias. No se ha probado con proyectos reales de usuarios.
