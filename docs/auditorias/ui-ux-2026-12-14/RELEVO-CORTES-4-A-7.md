# Relevo · auditoría UI-UX 14/12/2026 · cortes 4 a 8

Rama: `claude/auditoria-uiux-1214` · PR borrador #378 (base `master`, apilada sobre #376).
Cortes cerrados: 1, 2, 3, 3b y 4 (informes `CORTE-1…`, `CORTE-2-PERLA-HERO-CLAUDE.md`, `CORTE-3-FASES-CLAUDE.md`).
Decisiones del corte 7 ya tomadas por Juanma: `CORTE-7-EXPEDIENTE-PARTE-BRIEF.md`.

## Corte 4 (Entregar ordenado por tareas, puntos 10 y 11) · CERRADO
Informe: `CORTE-4-ENTREGAR-TAREAS-CLAUDE.md` (cambios, verificación ruta a ruta, pruebas, capturas, decisiones abiertas y tabla 1–12).
Prueba: `tests/auditoria-1214-entregar.browser.test.cjs` (10 casos, shard `entregar-accesos`). Evidencias: `sondas-corte-4/` y `capturas-corte-4/`.
Ojo al ejecutar en local: algunas suites lanzan Chromium desde `/usr/bin/chromium` si no reciben `CHROME`; en la nube, `CHROME=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`. bpdp-routes necesita el servidor de `bpdp-browser.yml` en el puerto 43987.
Decisiones de Juanma (14/12), ya aplicadas: 1 SÍ (P7 nombra las piezas que faltan), 2 SÍ (fichas BPDP traducidas al inglés), 3 NO (sin subgrupo plegable en «Presentar la propuesta»).

## Corte 5 (punto 12) · espacio visual de edición de estancias · CERRADO
Informe: `CORTE-5-ESTANCIAS-CLAUDE.md` (antes/después medido, cambios, sondas, pruebas, capturas y tabla 1–12).
Prueba: `tests/auditoria-1214-estancias.browser.test.cjs` (11 casos, shard nuevo `estancias-edicion`). Evidencias: `sondas-corte-5/` y `capturas-corte-5/`.
Requisitos de partida:
Base: `js/site-visit-notes.js` `products()` (~l.349, lienzo axonométrico `.sv-axon`, inspector `.sv-inspector`) y `css/site-visit.css` (~l.109–140). Requisitos:
- lienzo central, muestras e inspector a mano
- planta y 3D, vista general y detalle
- selección visible de suelo, pared, tira, mueble y huecos; si la geometría es parcial, indicar qué se puede seleccionar y qué falta
- desde la selección: acabado, propuesta de color, ficha y procedencia
- Estado actual / A / B / C y guardar revisión, con cámara y luz comparables
- en móvil el lienzo es prioritario y el inspector no pierde la selección
- validar baño, salón, dormitorio, pasillo, terraza y una planta incompleta, y recorrer las 13 estancias del ejemplo
- conservar las entradas a paleta, 360° del proyecto, 360° de ejemplo, Render IA y Antes/Después

## Corte 6 (punto 8) · nota de voz · CANDIDATA CERRADA (falta la prueba en dispositivos físicos)
Informe: `CORTE-6-NOTA-DE-VOZ-CLAUDE.md`. Componente `js/voice-note-recorder.js` (nota de visita, ficha con fotos y, en el corte 7.1, el parte). Prueba: `tests/auditoria-1214-voz.browser.test.cjs` (9 casos, shard `nota-de-voz`). Capturas: `capturas-corte-6/`. Lista para iPhone/Safari y Android/Chrome en el informe.
Requisitos de partida:
- Flujo: Grabar → Parar → Escuchar → Repetir, Guardar o Compartir, con estado, tiempo y confirmación al guardar.
- Si se deniega el permiso o falla el micrófono, se conservan las fotos y el formulario.
- Diagnóstico por tipo de error: permiso, dispositivo, formato o grabación.
- El cierre exige iPhone/Safari y Android/Chrome físicos. Sin dispositivo, se deja la candidata lista y la prueba pendiente documentada.

## Corte 7 · expediente / parte / brief · 7.1 EN CURSO
Construir según `CORTE-7-EXPEDIENTE-PARTE-BRIEF.md`. Estado y pendientes del 7.1 en `CORTE-7-1-PARTE-MOVIL-CLAUDE.md` (defecto abierto: el pie del diálogo recortado en móvil). Del 7.2 al 7.6, sin empezar.

## Corte 8 · identidad de marca por defecto (pedido por Juanma el 14/12/2026) · EN CURSO
Código integrado; falta la prueba de navegador, las regresiones, las capturas y el informe: `CORTE-8-MARCA-PREDETERMINADA-CLAUDE.md`.
Petición: el profesional introduce una sola vez su logo, datos comerciales, teléfono, etc. Quedan como identidad por defecto y se aplican siempre a todos sus proyectos y entregables. Solo los toca si cambian. La Home lo explica con una frase gancho clara, en la línea de «Personaliza tu trabajo y eleva tu marca profesional ante todos tus clientes».
Diagnóstico del código (14/12):
- `js/brand-core.js` guarda los perfiles en `rubik-sota-brand-profiles-v1` y la elección POR PROYECTO en `rubik-sota-brand-delivery-v1`.
- `js/brand-ui.js` `profileSelect()` («Firmar con») parte de «Sin marca» en cada proyecto nuevo, así que hay que volver a elegir la firma en cada trabajo.
- No existe un perfil por defecto.
Propuesta a validar con código y consumidores antes de aplicar:
- Perfil «predeterminado» en la biblioteca. Un proyecto sin elección explícita usa ese perfil; «Sin marca» elegido a propósito se respeta.
- En Mi estudio: «Usar en todos mis trabajos» y el aviso de que se aplica sola.
- En la Home: la frase gancho y el acceso a Mi estudio.
- Pruebas: proyecto nuevo con la marca aplicada sin tocar nada, cambio de teléfono propagado a la siguiente entrega, «Sin marca» explícito respetado, ES/EN, sin chino.

## Comando de pruebas
Dependencias locales: playwright 1.62 en `NODE_PATH`, Chromium; en la nube, `/opt/pw-browsers`.
`THREE_LOCAL_DIR=$PWD/vendor/three CHROME=<chromium> node --test --test-concurrency=1 <archivo>`. Capturas con `QA_SHOTS=<dir>`.

## Reglas
- Español siempre.
- Nunca mostrar chino en ES/EN, ni en capturas ni en evidencias. Guarda: `tests/no-chinese-display.browser.test.cjs`.
- Sin fusión, promoción, activación, gasto ni contacto con clientes. Solo PR borrador.
- No borrar ramas. No tocar ramas ajenas.
- Solo `gh api` REST (sin GraphQL).
- Cada corte se publica con SHA, árbol, capturas y tabla 1–12.
- Decisiones abiertas para Juanma: en `CORTE-2…` y `CORTE-3…`.

## Primer resultado de pruebas sobre b08cbe96 · RESUELTO en el corte 4
Resolución: los dos fallos de bpdp-routes eran `ERR_CONNECTION_REFUSED`, porque la suite necesita el servidor de `bpdp-browser.yml` en el puerto 43987. Con él pasa 2/2 sobre el árbol final del corte 4. Nota original:
professional-workspace + bpdp-routes + entregar-accesos: 22 pasan, 2 fallan, los dos de `tests/bpdp-routes.browser.test.cjs`:
- «Home y Entregar · dos demos, dos visores y cuatro salidas del catálogo real»
- «Entregar · edificio de dos plantas con escalera y cierre reversible»

Primera tarea: ejecutar ese archivo solo, leer el AssertionError y ajustarlo al índice por tareas. Probable causa: el orden o la agrupación de las fichas, por ejemplo S1 ahora en `documentation` y P7/D5 en `final`.

## Sonda ruta a ruta sobre b08cbe96 (Chromium local, 1440×900) · RESUELTO en el corte 4
Resolución: `images` cambia la pantalla a «Generar imágenes»; `studio-profile` es el desplegable «Firmar con»; `client-view` muestra «Vista previa abierta. No se ha publicado nada.». Los JSONL repetidos sobre el árbol final sí se suben (`sondas-corte-4/resultado-rutas-*.jsonl`): comprobados con un detector Unicode, tienen 0 caracteres CJK. El aviso anterior era un falso positivo de `grep` con letras acentuadas. Nota original:
- Modo ejemplo: 32 rutas. Modo vacío: 31 rutas.
- Ninguna produjo errores de página ni excepciones al pulsar.
- Dos rutas no muestran un resultado que la sonda detecte (ni diálogo, ni descarga, ni aviso, ni estado, ni cambio de área):
  - `images` (P2)
  - `studio-profile`
- Revisarlas a mano. Puede que abran un panel lateral que la sonda no reconoce, o puede faltar una respuesta visible.
- Los registros JSONL no se suben: contienen textos internos con caracteres CJK.
