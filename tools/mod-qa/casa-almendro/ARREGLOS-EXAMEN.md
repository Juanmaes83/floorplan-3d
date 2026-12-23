# Arreglos de los hallazgos del examen Casa Almendro

Ventana 2, por encargo del propietario (23/12/2026). Este documento no sustituye a la ventana responsable: es una propuesta en rama aparte para que la ventana 1 la revise y decida si la incorpora.

| | |
|---|---|
| Rama | `claude/examen-arreglos` (despliegues desactivados en `vercel.json`) |
| Base | `0e99b7efced5504949d14df2d37cf949bcddb25f`, el mismo código que se examina |
| Hallazgos | `tools/mod-qa/casa-almendro/resultados/HALLAZGOS.md`, en la rama `claude/examen-casa-almendro` |
| Prueba nueva | `tests/examen-almendro-arreglos.browser.test.cjs` |
| Límites | Sin PR, fusión ni despliegue. No se toca `claude/union-piedras-tanda1` ni ninguna rama ajena |

## Qué se arregla

| N.º | Sev. | Archivo | Cambio | Con el código anterior | Con el arreglo |
|---|---|---|---|---|---|
| H-02 | P2 | `js/professional-workspace-ui.js` (ruta `client-view`) | Si la prueba privada está desactivada, el aviso da el motivo que ya explica su tarjeta (`#delivery3dMessage`). El texto anterior queda solo como reserva | «La vista del cliente necesita el 3D del proyecto: abre la vista 3D y vuelve a intentarlo.» (falso en un edificio de 2 plantas) | «Esta prueba privada recorre una sola planta, y este proyecto tiene 2. Para enseñar el edificio completo usa P1 Presentación 3D…» |
| H-03 | P3 | `js/budget-presentation.js` (`toCsv`) | Los números no enteros se escriben con 15 cifras significativas | `15,886949999999999` | `15,88695` |
| H-04 | P3 | `js/budget-ui.js`, `js/economic-dossier-ui.js` | En un edificio, el nombre es edificio + planta una sola vez (`fileBase`). El dossier usa el mismo nombre que Presupuestar | `…-casa-almendro-planta-baja-planta-baja.csv` | `…-casa-almendro-planta-baja.csv` (también `.json` y `.bc3`) |
| H-05 | P3 | `index.html` (`walkToRoom`) | Entre los puntos libres (hasta 16 de la misma espiral) y las esquinas de la estancia, se elige la vista con más recorrido libre a 1,6 m. Cuentan muros y muebles visibles; no cuentan vidrio, líneas ni objetos ocultos. Gana la elección original salvo que otra vea 0,5 m más. Usa su propio raycaster | Vestidor 743 mm, Dormitorio sur 1334 mm y Lavandería 1415 mm libres al llegar | 1638, 2322 y 1980 mm; las otras 13 estancias quedan igual |

**Notas por hallazgo:**
- **H-03:** quita solo el ruido de coma flotante. No redondea la medición (`16,6812975` se conserva) y el importe no cambia (915,8 € en el ejemplo). Redondear a 2 o 3 decimales habría hecho que «cantidad × precio» del propio CSV dejara de cuadrar con el importe.
- **H-02:** el motivo real ya existía en la tarjeta de la visita (decisión V07 de Juanmaes83/floorplan-3d#324); la ruta de P7 no lo usaba.
- **H-05:** la distancia se midió en planta, independiente de la app (script de diagnóstico de la sesión, con las 16 estancias de las dos plantas). La mampara de la ducha (vidrio) y la baranda baja no tapan la vista a 1,6 m.
- **Línea del BC3 en `js/budget-ui.js`:** había que tocarla para el nombre. Su traducción al chino estaba escrita literalmente; se ha pasado a escapes `\u`, con el mismo texto en ejecución, para que las líneas añadidas no lleven caracteres CJK.

## Pruebas

`tests/examen-almendro-arreglos.browser.test.cjs` lleva una prueba por hallazgo con la casa ficticia de dos plantas:

| Prueba | Con el arreglo | Con el código anterior (`QA_ROOT`) |
|---|---|---|
| H-02 · motivo real en «Ver como cliente» | pasa | falla («dice que la prueba privada recorre una sola planta») |
| H-03 · CSV sin ruido | pasa | `QA_ROOT` no le afecta, porque carga el módulo de su propia carpeta. Cargando a mano el módulo anterior con los mismos datos sale `15,886949999999999` |
| H-04 · nombres de CSV, JSON y BC3 | pasa | falla |
| H-05 · ≥ 1,5 m libres al llegar a las 16 estancias | pasa | falla (Lavandería, Vestidor, Dormitorio sur) |

Regresión de los archivos de pruebas que tocan estos módulos (Chromium de Playwright, GL por software, `LANG=C.UTF-8`, uno tras otro con la máquina libre):

**12 archivos, 85 pruebas, 0 fallos** (`CHROME` apuntando al Chromium de Playwright, porque varias pruebas buscan `/usr/bin/chromium`, que este contenedor no tiene):

| Archivo | Pasan | Fallan |
|---|---|---|
| `tests/budget-presentation.test.cjs` | 16 | 0 |
| `tests/economic-dossier.test.cjs` | 19 | 0 |
| `tests/qa07-dinero.test.cjs` | 7 | 0 |
| `tests/budget-ui.browser.test.cjs` | 4 | 0 |
| `tests/economic-dossier.browser.test.cjs` | 2 | 0 |
| `tests/auditoria-1214-entregar.browser.test.cjs` | 10 | 0 |
| `tests/entregar-accesos.browser.test.cjs` | 5 | 0 |
| `tests/walk.browser.test.cjs` | 2 | 0 |
| `tests/nav3d.browser.test.cjs` | 6 | 0 |
| `tests/integration-v1.browser.test.cjs` | 3 | 0 |
| `tests/no-chinese-display.browser.test.cjs` | 7 | 0 |
| `tests/examen-almendro-arreglos.browser.test.cjs` | 4 | 0 |

No se ha ejecutado la batería completa del repositorio ni la CI (GitHub Actions no autorizado). Solo Chromium; Firefox y WebKit no se han probado con estos arreglos.

## Lo que no se arregla aquí

- **H-01 (P2 provisional), memoria en el paseo con bloqueo del puntero:** solo se ha visto en Chromium sin ventana con GL por software. No se toca sin confirmarlo antes en un Chrome real con GPU.
- **Observación del IVA por partida:** es una decisión de producto. Se deja como está.

## Revisión de la ventana 1 (23/12/2026)

**Incorporado:** H-02, H-03, H-04 y H-05, sin la línea de `vercel.json`, que solo servía a la rama de apoyo. H-05 añade unas 35 ms por salto de estancia (de unas 12 a unas 45 ms, medido con GL por software).

**H-01, cerrado como límite del navegador de pruebas; no se cambia la aplicación.** Misma versión, misma casa y puntero capturado:

| Navegador | Movimientos de ratón sin tocar nada | Memoria de la página |
|---|---|---|
| Chromium completo, con ventana, 143 s de paseo continuo | ninguno inventado | 524 → 499 MB |
| Chromium completo, sin ventana, unos 50 s | 1 | 424 → 418 MB |
| `chromium_headless_shell` (el que usa Playwright por defecto), unos 50 s | 18 tras cuatro estancias | 319 → 802 MB |

El navegador reducido emite movimientos de ratón que nadie ha hecho mientras el puntero está capturado; cada uno pide un fotograma y la página no descansa. Para el examen: lanzar Chromium con `executablePath` apuntando al completo y repetir el paso 5. Falta verlo en un ordenador con GPU real. Script: `memoria-paseo.cjs`.

## H-06 y H-07 · móvil (ventana 1, 23/12/2026)

- **H-06 · la hoja «Navegación» quitaba las herramientas 3D.** Una regla ocultaba la barra mientras la hoja estaba abierta. En el teléfono, la barra sube ahora a la parte alta de la maqueta y, con la sección abierta, se coloca debajo de ella. Archivo: `css/movil-ux.css`.
- **H-07 · Diseñar no decía «Guardado» en el teléfono.** El aviso de la cabecera se ocultaba porque el pie ya lo daba, pero el pie solo lo da con la persistencia avanzada, que no está activa. Sin ella, el pie muestra ahora «✓ Guardado» o «Cambios sin guardar». Primero cede sitio la ayuda y después el rótulo de escala; «Legal y uso» se ve siempre. Archivos: `js/perla-saved.js`, `css/movil-ux.css`.
- **Prueba:** `tests/cierre-menores.browser.test.cjs`, en 360×740 y 412×839 (Chromium). Falta repetirlo en iPhone (WebKit) dentro del examen.

## H-08 · chino a la vista con red lenta (ventana 1, 23/12/2026)

- **Causa:** los textos de partida de `index.html` estaban en chino y se traducían al final de la carga. Una protección tapaba la página, pero la enseña a los 3 s para no dejarla en blanco si algo falla.
- **Arreglo:** los 95 textos de partida (78 rótulos y 17 ayudas) y el botón de pantalla completa están ya en español; el chino pasa a `data-zh` y `data-zh-title`. La protección sigue igual y no cambia ningún script.
- **Comprobado:** con la página cargada, los textos en español, inglés y chino son idénticos a los de antes (115 elementos por idioma).
- **Prueba:** `tests/carga-lenta-sin-chino.browser.test.cjs`.
- **Límite:** con red muy lenta, quien use inglés o chino verá español unos segundos.

