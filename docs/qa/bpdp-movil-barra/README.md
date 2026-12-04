# BD-01 a BD-04 · Blueprint/Despiece en móvil: barra, encuadre y Capas

## BD-03, BD-04 y BD-A1 (04/12/2026)

**Estado: hecho y validado con el arnés en Linux.**

- Queda pendiente: revisión de Codex y móvil físico (NOT_RUN). `bpdp-routes` pasa 2/2 en Linux sobre `b6446f9c`; en Windows o CI no se ha repetido.
- No hay PR ni fusión.

Rama `claude/bpdp-movil-barra`:
- base `master` `0cb5c683`, punto de partida `64374c68`;
- commit de producto y arnés: [`b6446f9cfffcb567a4214d3e0ce75820d4c2119c`](https://github.com/Juanmaes83/floorplan-3d/commit/b6446f9cfffcb567a4214d3e0ce75820d4c2119c), árbol `4eae62c01f93f8f99bff6c8cca931f44dc6e8844`.

### Qué se pedía

- El modelo sigue visible y manipulable con Capas abierto, en móvil vertical y horizontal.
- Ocultar o aislar una capa cambia la escena de forma visible.
- Se corrige el falso positivo BD-A1 del arnés.
- «Volver», «Vídeo» y «Lámina» siguen accesibles.

### Causa

| | Qué pasaba |
|---|---|
| Encuadre | `studio.js` encuadraba con reservas fijas: 64 px arriba y 150 px abajo. No tenía en cuenta la barra real, el dock, el cajón ni la leyenda. En perspectiva solo miraba el alto: en vertical el modelo se salía por los lados (1470 y 1480 de 1508 centros dentro) y una vivienda plana quedaba diminuta en horizontal. `setPadding` existía, pero nadie lo llamaba |
| Dock | `.dock{left:50%;transform:translateX(-50%)}`: siendo absoluto, su ancho disponible era la mitad de la pantalla. En vertical, cada pestaña iba en su propia fila: 386 px de dock en Blueprint y 284 px en Despiece |
| Cajón | En vertical, la hoja inferior (`min(52vh,420px)`) ocupaba todo el hueco entre la barra y el dock. En Despiece horizontal, el panel «Separar» medía unos 170 px y tapaba el modelo (528 de 1508 centros dentro) |
| BD-A1 | La captura del lienzo incluía lo que había encima. El cajón, desplazado entre dos capturas, daba un «distinto» falso |

### Corrección

Producto, en `bpdp/runtime`:

1. **`shell.js` mide las reservas reales** (`shell.reserves(lienzo)`) de cuatro elementos:
   - barra: arriba;
   - paneles visibles del dock (no su caja): abajo;
   - cajón: abajo si ocupa casi todo el ancho, o a la derecha si es un panel lateral;
   - leyenda: si es una franja, arriba; si es una columna de al menos un 20 % del ancho, a su derecha o por debajo, lo que deje mayor el modelo.

   Avisa con `shell.onLayout` cuando cambian la barra, el dock, el cajón, la leyenda o la ventana.
2. **`studio.js` encuadra en el rectángulo libre** con `fitPose` y `refit`:
   - usa el alto y el ancho libres;
   - desplaza el modelo al centro de ese rectángulo;
   - en perspectiva, ajusta las ocho esquinas de la caja.

   Con `ui:false` (película, vídeo y lámina) el encuadre no cambia.
3. **Las dos aplicaciones reencuadran cuando cambia la maquetación**: al abrir o cerrar Capas, girar el móvil o cambiar el dock.
   - Conservan la dirección de la cámara, aunque el usuario haya orbitado.
   - En Despiece se recalculan las poses de exploración (montada y separada).
   - Durante la película manda el guion.
4. **CSS**, en `ui.css` y `ui.scoped.css`. El segundo se edita a mano porque su generador no está en el repositorio.
   - Todas las pantallas:
     - el dock ocupa todo el ancho;
     - fuera de sus paneles deja pasar los gestos al lienzo.
   - Móvil (≤ 720 px de ancho o ≤ 500 px de alto):
     - dock compacto;
     - con el cajón abierto se retiran la fila contextual y la leyenda;
     - las capas van en filas de una línea.
   - Vertical:
     - el cajón es una hoja de `min(34vh,300px)`;
     - la leyenda es una franja de una fila bajo la barra.
   - Horizontal: los paneles del dock van uno junto a otro.
   - Hasta 1100 px, la leyenda no convive con el cajón.

Arnés, en `scripts/qa/bpdp-validacion/validar.cjs`:
- **BD-A1:** las imágenes `*-lienzo-*.png` se capturan con la barra, el dock, el cajón, la leyenda y el rótulo ocultos.
- **Oclusión, aparte:** el cambio se mide también sobre la pantalla completa, tal como la ve el usuario (`*-vista-*.png`). Así no se pierde BD-03.
- **Filas nuevas:**
  - centros de malla sin tapar por la barra, el dock ni la leyenda;
  - modelo a la vista con el cajón abierto;
  - «ocultar/aislar Muros se nota en pantalla con el cajón abierto»;
  - modelo manipulable con el cajón abierto: el gesto llega al lienzo sobre el modelo y arrastrar gira la cámara.

### Resultado del arnés sobre `b6446f9c`

Comando: `CHROME=/opt/pw-browsers/chromium BPDP_VAL_SOLO=encuadre node --test --test-concurrency=1 scripts/qa/bpdp-validacion/validar.cjs`.

**8/8 pruebas en verde** ([TAP](validar-b6446f9c.tap)). Matriz de 334 filas: **316 PASS, 0 FAIL**, 10 NOT_RUN y 8 INFO ([MATRIZ.md](despues-b6446f9c/MATRIZ.md)).

| Comparación | Filas comparables | FAIL antes → después | Cambian de estado |
|---|---|---|---|
| [`e43e1cdd` (= código de `64374c68`) → `b6446f9c`](COMPARACION-e43e1cdd-b6446f9c.md) | 294 | 7 → **0** | 7, todas de FAIL a PASS |
| [`0cb5c683` (master) → `b6446f9c`](COMPARACION-0cb5c683-b6446f9c.md) | 294 | 18 → **0** | 20 |

Con Capas abierto:

| Pantalla | Módulo | Modelo a la vista (centros sin tapar) | Ocultar «Muros» · en pantalla | Aislar «Muros» · en pantalla | Arrastrar sobre el modelo | Capas sin desplazar |
|---|---|---|---|---|---|---|
| 390 × 844 | Blueprint | 1508/1508 | 3,89 % · 3,94 % | 2,17 % · 2,22 % | gira 16,5° | 4 de 6 |
| 390 × 844 | Despiece | 1508/1508 | 4,58 % · 4,63 % | 3,44 % · 4,02 % | gira 19,4° | 4 de 6 |
| 844 × 390 | Blueprint | 1508/1508 | 3,39 % · 3,44 % | 1,88 % · 1,94 % | gira 33,2° | 4 de 6 |
| 844 × 390 | Despiece | 1508/1508 | 3,05 % · 2,99 % | 2,91 % · 3,49 % | gira 40,2° | 3 de 6 |
| 820 × 1180 | Blueprint / Despiece | 1508/1508 | 1,80 % / 2,00 % | 1,05 % / 1,67 % | gira 12,0° / 14,0° | 6 de 6 |
| 1440 × 900 | Blueprint / Despiece | 1508/1508 | 4,30 % / 7,23 % | 2,95 % / 5,90 % | gira 15,5° / 18,2° | 6 de 6 |

Antes, en vertical: ocultar 0,14 % y aislar 0,08 % en Blueprint; ocultar 0,46 % en Despiece.

- **«Volver a mostrar» y «quitar el aislamiento»:** 0,00 % de diferencia en todas las pantallas. BD-A1 desaparece.
- **Cajón cerrado:** 1508/1508 centros dentro del área libre y sin tapar en las ocho combinaciones. La legibilidad va del 17,5 % (Despiece horizontal) al 52,5 %.

**Volver, Vídeo y Lámina** ([`medidas/barra-b6446f9c.txt`](medidas/barra-b6446f9c.txt), `medir-barra.cjs`): **48/48** dentro de la ventana y pulsables en su centro. Son los tres botones, con el cajón cerrado y abierto, en las 8 combinaciones de módulo y pantalla.

### Capturas antes (`64374c68`) y después (`b6446f9c`)

En [`antes-despues/`](antes-despues/), compuestas con `scripts/qa/bpdp-validacion/antes-despues.py`. Se han revisado una a una: no se ve texto en chino.

| Montaje | Qué muestra |
|---|---|
| [Blueprint vertical, Capas](antes-despues/bp-vertical-capas.png) | El cajón ya no tapa el modelo |
| [Blueprint vertical, Muros oculto](antes-despues/bp-vertical-muros-ocultos.png) | El cambio se ve con el cajón abierto |
| [Despiece vertical, al abrir](antes-despues/dp-vertical-abierto.png) | El modelo cabe a lo ancho, con la leyenda en franja |
| [Despiece vertical, Capas](antes-despues/dp-vertical-capas.png) | Modelo arriba y hoja de capas abajo |
| [Despiece horizontal, al abrir](antes-despues/dp-horizontal-abierto.png) | «Separar» en una fila y el modelo libre |
| [Despiece horizontal, Capas](antes-despues/dp-horizontal-capas.png) | El modelo, a la izquierda del cajón |
| [Blueprint horizontal, Capas](antes-despues/bp-horizontal-capas.png) | El modelo, a la izquierda del cajón |
| [Despiece tableta, Capas](antes-despues/dp-tableta-capas.png) | El modelo ya no queda bajo el cajón |
| [Despiece escritorio, Capas](antes-despues/dp-escritorio-capas.png) | Comparación en escritorio |

Todas las capturas del arnés están en [`despues-b6446f9c/`](despues-b6446f9c/).

### Regresiones

| Suite | Resultado sobre `b6446f9c` |
|---|---|
| `tests/bpdp-routes.browser.test.cjs` | **PASS 2/2** en 476 s ([TAP](reg-bpdp-routes-b6446f9c.tap)), con `python3 -m http.server 43987` como en `bpdp-browser.yml`. Incluye la Home, Entregar, los dos visores, las cuatro salidas del catálogo (MP4 descargados y decodificados) y el edificio de dos plantas. El rojo del corte anterior era el arranque del servidor, no el CSS. Sobre `64374c68`, Codex obtuvo 2/2 en Windows |
| `tests/bpdp-candidate.browser.test.cjs` | **PASS 12/12** en 605 s ([TAP](reg-bpdp-candidate-b6446f9c.tap)). Incluye las demos en escritorio y móvil, el retorno exacto a Entregar, el vídeo con firma, la vigencia, los recursos WebGL y el catálogo |
| `validar.cjs` (arnés C2.3, `encuadre`) | **PASS 8/8**, matriz sin FAIL (ver arriba) |
| `medir-barra.cjs` | Volver, Vídeo y Lámina: 48/48 dentro de la ventana y pulsables |

Entorno: Linux, Chromium 153.0.8010.12 (Playwright 1243), SwiftShader.

### Límites

- **Móvil y tableta físicos, Safari y Firefox:** NOT_RUN. La emulación es de Chromium con toque.
- **Despiece horizontal:** el cajón muestra 3 de 6 capas sin desplazar (147 px útiles), justo el mínimo del arnés. La legibilidad del modelo es del 17,5 %, con un umbral del 15 %. Es correcto, pero ajustado.
- **Encuadre del escritorio y la tableta:** cambia algo, porque ahora usa las reservas medidas. Con Capas abierto en tableta, el modelo se encuadra a la izquierda del cajón: queda más pequeño, pero entero.
- **NOT_RUN del corte anterior:** la comprobación «nombre del proyecto en la marca» en 844 × 390 sigue igual. Se decide con Codex.

### Reanudación

1. Codex: revisar `b6446f9c` y, si lo ve útil, repetir `bpdp-routes` en Windows o en CI sobre este SHA (aquí, en Linux, ya pasa 2/2).
2. Juanma o Codex: probar en móvil físico, en vertical y en horizontal, con Capas abierto. Ocultar o aislar Muros y orbitar sobre el modelo.
3. Codex decide si este corte va a PR. Esta rama no solicita fusión, activación ni despliegue.

## Corte anterior: BD-01 y BD-02 (barra superior en móvil horizontal y tableta)

**Estado de entonces: en pausa en un punto seguro, por prioridad de #342.** La corrección está aplicada y validada con el arnés de C2.3. Queda pendiente la revisión de Codex y la prueba en móvil físico. No hay PR ni fusión.

Rama `claude/bpdp-movil-barra`, base `master` `0cb5c683`. Commits de producto:
- `ce96c567`: barra en varias filas y dock reducido con el cajón abierto en pantallas bajas;
- `e43e1cdd`: en pantallas bajas, la marca deja el nombre del proyecto.

### Causa

La regla táctil de la cabecera del editor en `index.html` alcanzaba también a la `<header class="top">` de BP-DP:

```
@media(max-width:1100px) and (pointer:coarse){ header{flex-wrap:nowrap;overflow-x:auto;height:58px} … }
```

En 844 × 390 y 820 × 1180, la barra no cabía en una fila, se cortaba y dejaba «Volver», y en Despiece también «Vídeo» y «Lámina», fuera de la ventana. En vertical no ocurría porque la regla propia `@media (max-width:720px){.top{flex-wrap:wrap}}` la salvaba. El cajón de capas, además, quedaba con 28 px útiles en Despiece horizontal.

### Corrección (solo CSS)

Archivos: `bpdp/runtime/ui.css` y su equivalente con ámbito `bpdp/runtime/ui.scoped.css`. El segundo se editó a mano, porque su generador `tools/scope-css.cjs` no está en este repositorio.

1. **Barra en varias filas** (`.top{flex-wrap:wrap;overflow:visible;height:auto;max-width:none}`). El shell mide `--top-h`, de modo que el cajón y los títulos siguen debajo de la barra.
2. **Pantallas de hasta 500 px de alto:**
   - con el cajón abierto, el dock oculta su fila contextual (`.ctx`) y deja solo las intenciones, para que el cajón quepa con su ✕;
   - la marca deja el nombre del proyecto, como ya hace la vista vertical (≤ 720 px). Así Blueprint vuelve a una fila. El nombre sigue en la lámina y en el vídeo.

Vertical (390 × 844) y escritorio (1440 × 900) no cambian: la barra mide 152/189 px y 64 px, igual que antes.

### Antes y después

**Medida directa** (`scripts/qa/bpdp-validacion/medir-barra.cjs`): ¿está el botón dentro de la ventana y es el elemento que recibe el toque en su centro? Se mide con el cajón cerrado y con las capas abiertas.

| Módulo · pantalla | Antes `0cb5c683` | Después `e43e1cdd` |
|---|---|---|
| Blueprint 844 × 390 | «Volver» fuera | todo dentro y pulsable; barra en 1 fila (56 px); cajón 134 → 196 px útiles |
| Despiece 844 × 390 | «Vídeo», «Lámina» y «Volver» fuera | todo dentro y pulsable; barra en 2 filas (105 px); cajón 28 → 147 px útiles |
| Blueprint 820 × 1180 | «Lámina» y «Volver» fuera | todo dentro y pulsable (2 filas) |
| Despiece 820 × 1180 | «Vídeo», «Lámina» y «Volver» fuera | todo dentro y pulsable (2 filas) |
| 390 × 844 y 1440 × 900 | bien | sin cambios |

Datos: [`medidas/barra-0cb5c683.txt`](medidas/barra-0cb5c683.txt) y [`medidas/barra-e43e1cdd.txt`](medidas/barra-e43e1cdd.txt).

**Arnés de C2.3** (`validar.cjs`, `BPDP_VAL_SOLO=encuadre`): 8 de 8 pruebas en verde ([TAP](validar-e43e1cdd.tap)), matriz en [`despues-e43e1cdd/MATRIZ.md`](despues-e43e1cdd/MATRIZ.md). La comparación fila a fila está en [`COMPARACION.md`](COMPARACION.md), generada con `scripts/qa/bpdp-validacion/comparar.cjs`. Sobre 294 filas comparables:

| | Antes | Después |
|---|---|---|
| FAIL | 18 | 7 |
| Cambian de estado | — | 13: 11 de FAIL a PASS y 2 de PASS a NOT_RUN |

- **De FAIL a PASS (11):** botones dentro de la ventana, «Volver» pulsable con el cajón abierto, legibilidad del modelo de Despiece horizontal (7,5 % → 16,1 %), capas a la vista en Blueprint horizontal y reaparición de «Muros» en Despiece horizontal.
- **De PASS a NOT_RUN (2):** «nombre del proyecto activo en la marca» en 844 × 390. Es una consecuencia buscada, porque el nombre sale de la marca en pantallas bajas. La comprobación del arnés debería aceptar el nombre en la lámina o el vídeo para esa pantalla. Se decide con Codex.
- **Siguen en FAIL (7)**, todas de BD-03, BD-04 o BD-A1, fuera de este corte:
  - centros de malla en vertical y en Despiece horizontal;
  - capas a la vista sin desplazar en Despiece horizontal;
  - ocultar y aislar «Muros» en vertical, sospecha de falso positivo BD-A1.

Una versión intermedia, solo con `ce96c567`, dejaba Blueprint 844 × 390 con la barra en dos filas y 45 de 1508 centros de malla bajo la barra. `e43e1cdd` lo corrige.

Capturas revisadas sin texto en chino: `despues-e43e1cdd/movil-horizontal-844x390/*-02-capas.png` y `despues-e43e1cdd/tableta-820x1180/*-02-capas.png`.

### Regresiones

| Suite | Resultado |
|---|---|
| `tests/bpdp-candidate.browser.test.cjs` | **PASS** 12/12 ([TAP](reg-bpdp-candidate.tap)) |
| `tests/bpdp-routes.browser.test.cjs` | **NO CONCLUYENTE** 0/2: `page.goto: net::ERR_CONNECTION_REFUSED` contra su servidor local en menos de 1 s, antes de cargar BP-DP ([TAP](reg-bpdp-routes.tap)). Es un fallo del arranque del servidor en este entorno, no del CSS. Hay que repetirla |

Entorno: Linux, Chromium 153.0.8010.12 (Playwright 1243), SwiftShader.

### Reanudación

1. Repetir `bpdp-routes` con su servidor levantado y, si es posible, en CI.
2. Ajustar la comprobación «nombre del proyecto en la marca» del arnés para pantallas bajas.
3. Seguir con BD-03 (cajón sobre el modelo en vertical), BD-04 (encuadre de Despiece horizontal; la cámara no usa `--top-h`) y BD-A1.
4. Probar en móvil físico, en horizontal y en tableta: NOT_RUN.
