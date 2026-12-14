# Auditoría UI-UX 14/12/2026 · Corte 5 · Espacio visual de edición por estancia (punto 12) (Claude Code)

Rama `claude/auditoria-uiux-1214` · PR borrador #378 · base `329e60783e5cd29a78443ee8bb9dfa591db5d44b` (corte 4 cerrado, con las decisiones 1–3 de Juanma).

## Punto de partida

«Productos por zona · 3D» se abre desde Material board de cada estancia y desde Presupuestar («Revisar partidas y fichas por zona»). Sus piezas eran:
- un lienzo axonométrico/planta (`.sv-axon`);
- una lista de zonas;
- un inspector (`.sv-inspector`) con nombre, color de prueba, partida y ficha de catálogo.

Problemas medidos en el ejemplo, en el baño en suite y el salón (capturas `antes-*`):
- **Escritorio (1440×900):** el lienzo empezaba en y≈386, tras la estancia, cuatro botones y dos líneas de ayuda. La mitad inferior quedaba por debajo del pliegue.
- **Móvil (390×844):** el lienzo empezaba en y≈460, tras la estancia, cuatro botones en dos filas y la ayuda. Solo asomaba su primera parte.
- No se decía qué se podía seleccionar (suelo, paredes, franjas, muebles, huecos) ni qué faltaba cuando la geometría era parcial.
- El inspector empezaba por «Nombre en la visita». El acabado actual y su procedencia no aparecían.
- No había vista de detalle de la selección.
- Las opciones A/B/C solo se manejaban desde Material board: cambiar de opción obligaba a salir de este espacio y perder la cámara.

## Cambios

| Archivo | Cambio |
|---|---|
| `js/site-visit-notes.js` (`products()`) | La **barra de herramientas va dentro del lienzo**: Ver en planta/3D, **Acercar a la selección / Vista general** (nuevo), Girar 3D, Todas las paredes y Reducir vista. La barra viaja con el lienzo cuando este queda fijo arriba. **Leyenda «Se puede seleccionar»** con cuántos hay de cada tipo (Suelo, Paredes, Franjas, Zonas de suelo, Muebles, Huecos). Cada ficha selecciona ese tipo, queda marcada (`aria-pressed`) y lleva el foco a la lista. Si la geometría es parcial, la leyenda **dice qué falta**: suelo no dibujable, sin paredes vinculadas, caras solo en la lista, tramos abiertos, sin puertas ni ventanas, sin lienzo. Además marca con borde discontinuo lo que solo está en la lista. El **inspector empieza por la selección**: tipo, nombre y m², luego **Acabado actual** (material del plano, con muestra de color y «Procedencia»), propuesta de color, **Ficha del producto y procedencia** (Mis catálogos y oferta del proveedor), Revisar partida y, al final, el nombre en la visita. Los muebles y huecos dicen qué son (tipo de mueble; hueco con ancho × alto). **«Opción: Estado actual · A · B · C»** junto a la estancia: «Crear A, B y C» si no existen, cambio de opción con la **misma estancia, selección, modo y encuadre**, y **«Guardar estado actual / Guardar revisión de esta opción»**, que usa la misma revisión que Material board (`FloorPlanMoodboardUI.compose` + `RubikSculptRevisionStore.save`, con la estancia como vista). |
| `js/site-visit-ui.js` | `open()` admite la vista de partida. Al cambiar de opción (`rubik-products-option`) se abre la opción y se reabre «Productos por zona» con la misma vista. El diálogo se cierra al cambiar de proyecto, como antes. |
| `css/site-visit.css` | Disposición nueva del espacio. **Móvil:** estancia en línea, opciones en una fila, lienzo con la barra superpuesta, fijo arriba con la selección en su pie mientras se recorre el inspector, y la leyenda debajo. **Escritorio:** estancia y opciones en una fila, lienzo con barra en la columna izquierda, leyenda debajo e inspector a la derecha. Estilos de la leyenda, la cabecera de selección, el acabado y las opciones. |

Sin cambios en el modelo, el presupuesto ni Material board. Las entradas a paleta, 360° del proyecto, ejemplo 360°, alternativas A/B/C, comparación de revisiones y Render IA (desde la revisión guardada) siguen en Material board y se comprueban en la prueba.

## Resultado medido (después)

| | Antes | Después |
|---|---|---|
| Escritorio · inicio del lienzo | y≈386 (mitad bajo el pliegue) | y≈254: lienzo entero a la vista, con su barra y el pie de selección; la leyenda asoma al final |
| Móvil · inicio del lienzo | y≈460 | y≈307: lienzo y pie de selección a la vista; empieza la leyenda |
| Móvil · al recorrer el inspector | el lienzo se iba | el lienzo y su barra quedan fijos arriba, con la selección escrita |
| Qué se puede seleccionar | no se decía | leyenda por tipo, con número y con lo que falta |
| Detalle de la selección | no había | «Acercar a la selección» encuadra la superficie o el elemento elegido |
| Cambio a A/B/C | salir a Material board | en el propio espacio, con la misma cámara (mismo `viewBox`) y la misma luz |

## Verificación

Sondas en `sondas-corte-5/` (Playwright + Chromium local, con el three.js vendorizado):

**`recorrido-interaccion.cjs`** (baño ES escritorio, salón EN móvil). Por cada ficha de la leyenda, comprueba que la selección cambia en el lienzo, en el pie y en el inspector. Después prueba el detalle en 3D y en planta, la vuelta a la vista general y el desplazamiento del inspector en móvil. Resultado: 0 errores de página.

**`opciones-abc.cjs`** (ES escritorio y EN móvil), resultado 0 errores:
1. Estado actual.
2. Crear A, B y C.
3. Pared, planta y detalle.
4. Opción A: misma estancia, zona, modo y `viewBox`.
5. Guardar revisión: «Revisión guardada en este navegador · 1 guardada en esta opción».
6. Volver al Estado actual con la misma cámara.

**`planta-incompleta.cjs`** (terraza sin paredes ni huecos y con un hueco en el suelo):
- La leyenda dice que no hay lienzo, que el suelo no se puede dibujar, que no hay paredes vinculadas y que no hay puertas ni ventanas.
- Todo está marcado «solo en la lista» y se puede elegir desde la leyenda.

**`capturas-antes-despues.cjs`**: el antes sale de una copia de trabajo limpia de la base y el después del árbol de este corte.

## Pruebas

Nueva: `tests/auditoria-1214-estancias.browser.test.cjs`, 11 casos, en el shard nuevo `estancias-edicion`. `check-browser-test-coverage`: 259 archivos, 0 sin cubrir.

1–4. **Baño, en ES/EN × escritorio/móvil:**
   - El lienzo empieza arriba y se ve sin desplazarse, con la barra dentro.
   - La leyenda tiene Suelo, Paredes, Muebles y Huecos con su número.
   - Cada ficha selecciona y marca ese tipo en el lienzo, en el pie y en el inspector.
   - El acabado actual muestra su procedencia.
   - El detalle encuadra menos que la vista general, y «Vista general» devuelve el encuadre exacto.
   - La planta conserva la selección.
   - En móvil, el lienzo sigue fijo y la selección se conserva al recorrer el inspector.
   - Sin desbordamiento, sin chino, sin errores y sin cambios en el proyecto.
5. **Teclado:**
   - Orden de tabulación: estancia → opciones → barra → leyenda → inspector.
   - Intro sobre una ficha de la leyenda selecciona ese tipo y lleva el foco a la lista.
   - Flecha abajo cambia de zona y la cabecera lo dice.
   - Espacio sobre «Acercar» pasa a detalle, con `aria-pressed`.
6–7. **Estancias, en ES y EN:**
   - Baño, salón, dormitorio, pasillo y terraza: suelo y paredes, acabado, selección de pared y detalle.
   - El salón es parcial y la leyenda lo dice.
   - Las 13 estancias del ejemplo: leyenda, lienzo, selección y nada en chino.
8–9. **Planta incompleta** (ES escritorio, EN móvil): mensajes de lo que falta, fichas «solo en la lista», sin lienzo y selección desde la leyenda.
10–11. **Estado actual / A / B / C** (ES escritorio, EN móvil):
   - Crear opciones, cambiar a A con la misma estancia, selección, modo y encuadre.
   - Guardar revisión: queda 1 en `RubikSculptRevisionStore` para la opción A.
   - Volver con la misma cámara.
   - Material board conserva «Comparar mis acabados en 360°», «Paleta desde una imagen», «Alternativas A/B/C» y el ejemplo 360°.

Regresiones sobre el árbol final (Chromium local; `CHROME=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`, `THREE_LOCAL_DIR=vendor/three`):

| Suite | Resultado |
|---|---|
| auditoria-1214-estancias (nueva) | 11/11 |
| site-visit (incluye B2: baño con 4 grupos de pared, salón, dormitorio y pasillo parciales, 13 estancias, nombres de elementos) | 23/23 |
| site-visit.test + library.test (unitarias) | 24/24 |
| moodboard (Material board: paleta, 360°, A/B/C, Render IA y página del cliente) | 13/13 |
| ent-g7-correcciones | 6/6 |
| ent-qa-paleta-fachada | 2/2 |
| ent09-paleta-entrega | 2/2 |
| auditoria-1214-rutas | 10/10 |
| auditoria-1214-fases | 10/10 |
| auditoria-1214-perla | 10/10 |
| auditoria-1214-entregar | 10/10 |
| no-chinese-display (guarda ES/EN, sin excepciones) | 7/7 |

Corrección durante el corte: la primera versión ocultaba «Reducir vista» en anchos de escritorio. La prueba B2 de site-visit lo usa en pantalla ancha y táctil, así que se ha restaurado porque es una función que ya existía.

## Capturas

En `capturas-corte-5/`, revisadas una a una sin chino visible:
- `antes-rom_{mbath,living}-{es,en}-{escritorio,movil}.png` y `despues-…`: mismo encuadre, antes y después.
- `prueba-estancias-*.png`: el baño en planta y con pared seleccionada, el inspector desplazado en móvil, la terraza, el pasillo y el dormitorio, la planta incompleta (ES escritorio, EN móvil) y A/B/C con la revisión guardada.

## Tabla 1–12

| Punto | Estado tras el corte 5 |
|---|---|
| 1 · Jerarquía vino | Corte 2 (hecho) |
| 2 · Rutas de la banda | Corte 3 (hecho) |
| 3 · Variantes frente a A/B/C | Cortes 1, 3 y 4. Ahora A/B/C también se cambia y se guarda desde el espacio de cada estancia |
| 4 · Blueprint/Despiece | Corte 1 y corte 4 (títulos en EN) |
| 5 · «Las herramientas de cada fase» | Corte 3 (hecho) |
| 6 · Hero | Corte 2 (hecho) |
| 7 · Visita por estado | Corte 2 (hecho) |
| 8 · Nota de voz | Pendiente, corte 6 (necesita dispositivo físico) |
| 9 · Salto editorial | Registrado en el histórico; no es funcionalidad |
| 10 · P7 y rutas de Entregar | Corte 4 (hecho, con la decisión 1) |
| 11 · Entregar por tareas | Corte 4 (hecho) |
| 12 · Espacio de edición por estancia | **Hecho.** Lienzo arriba con barra; planta y 3D, vista general y detalle; selección visible de suelo, pared, franja, mueble y hueco, con lo que falta en geometría parcial; acabado, procedencia, color, ficha y partida desde la selección; Estado actual / A / B / C con la misma cámara y revisión guardada; móvil con el lienzo fijo y la selección conservada. Probado en baño, salón, dormitorio, pasillo, terraza, las 13 estancias y una planta incompleta, en ES/EN, escritorio y móvil, ratón, toque y teclado |

## Límites y observaciones

- Solo Chromium, con el móvil emulado a 390×844 con toque. Firefox, WebKit y los dispositivos físicos no se han probado en este corte.
- **«Misma luz»:** la instantánea de la estancia (`View3D.visitSnapshot`) usa una iluminación fija. Por eso, con la misma estancia, el mismo ángulo y el mismo modo, la luz es comparable entre opciones. No hay control de luz propio.
- El **detalle** reutiliza la imagen de la estancia ya renderizada, sin volver a renderizar. Al acercar mucho, la imagen se ve menos nítida que el dibujo vectorial de la selección.
- **Nombre de las opciones (anterior a este corte):** la cabecera del diálogo muestra el nombre guardado de la entrada («Proyecto de ejemplo · Opción A»), que la biblioteca local crea en español. En EN se lee «Example project · Opción A». No es chino, pero mezcla idiomas.
- **Observación fuera de alcance:** en EN, el panel de suelos del editor muestra importes con «¥» (`index.html` ~l.1871, 1885 y 2226). Queda como tarea aparte sugerida, sin tocar en este corte.
- Sin fusión, promoción, activación, despliegue, gasto ni contacto con clientes.

## Siguiente acción

Corte 6 (punto 8): nota de voz. Flujo Grabar → Parar → Escuchar → Repetir / Guardar / Compartir, con diagnóstico por tipo de error. La validación en iPhone/Safari y Android/Chrome físicos queda pendiente y documentada.
