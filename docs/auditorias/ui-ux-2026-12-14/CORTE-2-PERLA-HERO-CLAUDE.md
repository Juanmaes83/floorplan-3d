# Auditoría UI-UX 14/12/2026 · Corte 2 · Jerarquía Perla y Hero (Claude Code)

**Puntos cubiertos: 1, 6 y 7**, más los hallazgos de P7 y Material board del corte 1. Codex supervisa la integración y Juanma valida la experiencia.

## Punto de partida

| | |
|---|---|
| Repositorio | `Juanmaes83/floorplan-3d` |
| Rama | `claude/auditoria-uiux-1214`, sobre el corte 1 (`55fa23d71eb7a941d69b438c81845c90416fdaac`) |
| Pila | corte 1 → candidata #376 (`481bfc54d07856970afadc0f21dcf575b6b00b28`) → master `c2022843125b214342ed2de804e12cfa228970d1` |
| Fuentes | AGENTS.md; `INFORME.md`, `PLAN.md` y `CORTE-1-RUTAS-CLAUDE.md` de esta carpeta |

## Diagnóstico

**El vino no llegaba a la pantalla.** La candidata ya declaraba el vino para la acción principal de la bienvenida y la visita (`css/guided-experience.css`), pero el navegador pintaba petróleo. La causa es `css/design-system.css:32`: `.guide-dialog .primary` y `.btn.primary` imponen `--action` con `!important`, y esa hoja se carga después. La regla vino no tenía `!important`, así que perdía siempre. Ninguna prueba lo detectó porque las pruebas comprobaban la clase y no el color calculado.

**Hero con dos nombres para una acción.** «Probar la vivienda de ejemplo» (Hero) y «Probar el ejemplo» (tercera entrada) ejecutan lo mismo: el Hero pulsa `#welcomeExample`.

## Cambios

| Archivo | Cambio |
|---|---|
| `css/perla-jerarquia.css` (nuevo, último del `index.html`) | Vino `#783B4B` para la acción principal de cada contexto, con cursor `#6A3342` (solo en dispositivos con cursor), pulsado `#5A2B38`, anillo de foco de 3 px y halo `#F4E8EC`. Deshabilitado al 50 %. Clase reutilizable `.btn.perla-wine-primary`. Selector de archivo de P7 |
| `index.html` | Carga `perla-jerarquia.css` al final, con comentario de motivo |
| `js/guide-ui.js` | El Hero, el pie de la bienvenida y la ayuda «¿Cómo empiezo?» dicen «Probar el ejemplo» / «Try the example», igual que la entrada que ejecutan |
| `js/renovation-client-ui.js` | P7: selector de archivo propio («Elegir archivo JSON» / «Ningún archivo elegido» o el nombre del archivo), oculto el control nativo. Una sola acción principal: «Descargar opción» si hay revisiones; «Preparar alternativas A/B/C» si no las hay. El acceso al Asistente va al final del contenido (`data-assistant-inline`) |
| `js/moodboard-ui.js` | «Crear opciones A, B y C» es acción principal vino. Material board coloca el Asistente al final del contenido |
| `tests/auditoria-1214-perla.browser.test.cjs` (nueva) | 10 recorridos (detalle abajo) |
| `tests/home-ux312…`, `tests/welcome-capabilities…` | Texto nuevo del Hero |
| `tests/regression-partitions.json` | La prueba nueva entra en el fragmento `entregar-accesos`, con su clasificación |

No se elimina ninguna función, ruta ni texto de entrada. Los nombres de las tres entradas no cambian, para no romper la guía, el Asistente ni las pruebas que los usan.

## Prueba nueva

`tests/auditoria-1214-perla.browser.test.cjs` lee el **color calculado**, no la clase. ES y EN, escritorio 1440×900 y móvil 390×844:

- **Hero (×4).** El Hero y la entrada dicen lo mismo. Vino en reposo, texto blanco y anillo de foco vino de 3 px tras Tab. En escritorio, además, cursor y pulsado (se suelta fuera para no ejecutar). «Ver qué puedes entregar» no es vino.
- **Visita (×4, en las mismas pasadas).** Reformas muestra «Iniciar visita de obra» en vino. Las tres entradas no son vino en reposo y su foco de teclado sí.
- **Visita guardada (×2).** Tras guardar una visita, la misma acción dice «Continuar visita» y sigue en vino.
- **P7 y Material board (×4).**
  - Sin revisiones hay una sola acción principal, «Preparar alternativas A/B/C».
  - «Descargar» está deshabilitada y no es vino.
  - El selector dice «Elegir archivo JSON» y «Ningún archivo elegido»; el control nativo no se ve.
  - El Asistente no tapa ningún control.
  - «Preparar» abre Material board con A/B/C desplegado, y «Crear opciones A, B y C» es vino.
- **En todas las pasadas:** sin chino visible y sin errores de página.

## Pruebas locales

Entorno: Chromium 1243 con SwiftShader y Playwright 1.62.1.

| Prueba | Resultado |
|---|---|
| `auditoria-1214-perla` (nueva) | 10/10 |
| `home-ux312` | 8/8 |
| `welcome-capabilities` | 8/8 |
| `moodboard` (incluye B8 con revisiones) | 13/13 |
| `perla-dialog-assistant` | 2/2 |
| `auditoria-1214-rutas` (corte 1) | 10/10 |
| `ent09-paleta-entrega` | 2/2 |
| `ent-g7-correcciones` | 6/6 |
| `guide-navigation` | 14/14 |
| `no-chinese-display` (guarda ES/EN) | 7/7 |
| `check-browser-test-coverage` | 0 sin cubrir |

## Capturas

En `capturas-corte-2/`. Revisadas: sin chino visible.

- `antes-hero-es-escritorio.png`: el Hero antes, en petróleo y con otro nombre.
- `hero-es-escritorio.png`, `hero-en-movil.png`: el Hero después.
- `visita-es-movil.png`: visita de obra.
- `p7-es-movil.png`, `p7-en-escritorio.png`: P7 sin revisiones.
- `material-board-es-escritorio.png`, `material-board-en-movil.png`: Material board.

Las capturas de escritorio muestran el anillo de foco o el cursor de la última comprobación. CI del primer commit del corte (`f8bb2e8f`): sin fallos en el momento de cerrar este documento.

## Decisiones abiertas para Juanma

1. **Material board.** «Descargar material board (PNG)» sigue con el primario petróleo del sistema y convive con el vino de «Crear opciones A, B y C». Hay dos opciones:
   - pasar la descarga a secundaria cuando se llega desde A/B/C;
   - dejar el vino solo para la tarea de reforma.

   Se propone tratarlo en el corte 3, con la banda de fases.
2. **«Abrir el Asistente»** en la Home y el botón flotante usan el petróleo del Asistente. No compiten con el Hero porque están en otra sección, pero conviene confirmar que el Asistente mantiene su color propio.
3. **Página del cliente (HTML de P7).** Su campo de audio sigue mostrando el texto nativo del navegador. Es un archivo independiente que se envía al cliente; se deja para el corte 6 (nota de voz).

## Tabla 1–12

| Punto | Estado tras el corte 2 |
|---|---|
| 1 · Jerarquía vino | Hecho en Hero, visita, P7 y Material board, con prueba de color calculado. Las demostraciones de la Home reciben la misma regla, sin prueba propia. Ver decisión abierta 1 |
| 2 · Rutas de la banda | Corte 1 (verificado). Unificación en el corte 3 |
| 3 · Variantes frente a A/B/C | Corte 1 (verificado) |
| 4 · Blueprint/Despiece | Corte 1 (verificado) |
| 5 · «Las herramientas de cada fase» | Pendiente, corte 3 |
| 6 · Hero | Hecho: un nombre por acción y una sola principal en vino |
| 7 · Visita por estado | Hecho: iniciar o continuar, en vino, probado en los dos estados |
| 8 · Nota de voz | Pendiente, corte 6 (dispositivo físico con Codex y Juanma) |
| 9 · Salto editorial | Registrado en el histórico; no es funcionalidad |
| 10 · P7 y rutas de Entregar | Corte 1 (rutas). P7 sin revisiones mejorado en este corte. Ordenación por tareas en el corte 4 |
| 11 · Entregar por tareas | Pendiente, corte 4 |
| 12 · Espacio de edición por estancia | Pendiente, corte 5 |

## Límites

Sin fusión, promoción, activación, gasto ni contacto con clientes. Sin servicios externos: la prueba bloquea toda la red ajena al servidor local.

## Siguiente acción

- **Codex:** revisar este diff y la CI del SHA publicado.
- **Juanma:** revisar las capturas y responder las decisiones abiertas.
- **Claude:** corte 3, unificar «Las herramientas de cada fase» (puntos 2 y 5).
