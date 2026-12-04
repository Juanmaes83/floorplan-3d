# BD-01 y BD-02 · barra superior de Blueprint/Despiece en móvil horizontal y tableta

**Estado: EN PAUSA en un punto seguro (04/12/2026), por prioridad de #342.** La corrección está aplicada y validada con el arnés de C2.3. Queda pendiente la revisión de Codex y la prueba en móvil físico. No hay PR ni fusión.

Rama `claude/bpdp-movil-barra`, base `master` `0cb5c683`. Commits de producto:
- `ce96c567`: barra en varias filas y dock reducido con el cajón abierto en pantallas bajas;
- `e43e1cdd`: en pantallas bajas, la marca deja el nombre del proyecto.

## Causa

La regla táctil de la cabecera del editor en `index.html` alcanzaba también a la `<header class="top">` de BP-DP:

```
@media(max-width:1100px) and (pointer:coarse){ header{flex-wrap:nowrap;overflow-x:auto;height:58px} … }
```

En 844 × 390 y 820 × 1180, la barra no cabía en una fila, se cortaba y dejaba «Volver», y en Despiece también «Vídeo» y «Lámina», fuera de la ventana. En vertical no ocurría porque la regla propia `@media (max-width:720px){.top{flex-wrap:wrap}}` la salvaba. El cajón de capas, además, quedaba con 28 px útiles en Despiece horizontal.

## Corrección (solo CSS)

Archivos: `bpdp/runtime/ui.css` y su equivalente con ámbito `bpdp/runtime/ui.scoped.css`. El segundo se editó a mano, porque su generador `tools/scope-css.cjs` no está en este repositorio.

1. **Barra en varias filas** (`.top{flex-wrap:wrap;overflow:visible;height:auto;max-width:none}`). El shell mide `--top-h`, de modo que el cajón y los títulos siguen debajo de la barra.
2. **Pantallas de hasta 500 px de alto:**
   - con el cajón abierto, el dock oculta su fila contextual (`.ctx`) y deja solo las intenciones, para que el cajón quepa con su ✕;
   - la marca deja el nombre del proyecto, como ya hace la vista vertical (≤ 720 px). Así Blueprint vuelve a una fila. El nombre sigue en la lámina y en el vídeo.

Vertical (390 × 844) y escritorio (1440 × 900) no cambian: la barra mide 152/189 px y 64 px, igual que antes.

## Antes y después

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

## Regresiones

| Suite | Resultado |
|---|---|
| `tests/bpdp-candidate.browser.test.cjs` | **PASS** 12/12 ([TAP](reg-bpdp-candidate.tap)) |
| `tests/bpdp-routes.browser.test.cjs` | **NO CONCLUYENTE** 0/2: `page.goto: net::ERR_CONNECTION_REFUSED` contra su servidor local en menos de 1 s, antes de cargar BP-DP ([TAP](reg-bpdp-routes.tap)). Es un fallo del arranque del servidor en este entorno, no del CSS. Hay que repetirla |

Entorno: Linux, Chromium 153.0.8010.12 (Playwright 1243), SwiftShader.

## Reanudación

1. Repetir `bpdp-routes` con su servidor levantado y, si es posible, en CI.
2. Ajustar la comprobación «nombre del proyecto en la marca» del arnés para pantallas bajas.
3. Seguir con BD-03 (cajón sobre el modelo en vertical), BD-04 (encuadre de Despiece horizontal; la cámara no usa `--top-h`) y BD-A1.
4. Probar en móvil físico, en horizontal y en tableta: NOT_RUN.
