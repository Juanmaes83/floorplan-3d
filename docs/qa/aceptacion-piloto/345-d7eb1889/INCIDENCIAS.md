# Incidencias del ensayo de aceptación · `d7eb1889`

**SHA probado:** `d7eb18893d2283f8a2c44ff4d5f3b5b5c583f403`, cabeza de [#345](https://github.com/Juanmaes83/floorplan-3d/pull/345), árbol `d45944fce032aa5c60b477bc14fc5d17d5de9918`, base `master@133c3a09`.
**Entorno:** Linux, Chromium 153.0.8010.12 de Playwright (`chromium-1243`, SwiftShader) y Node 22.23.5. La locale por defecto del contenedor es POSIX salvo donde se indica.

Cada incidencia se contrastó con la base (`master@133c3a09`), para saber si la introduce #345 o viene de antes.

## Resumen

| ID | Recorrido · paso | Resumen | ¿Viene de master? | Severidad | Clasificación | Estado |
|---|---|---|---|---|---|---|
| [AP-01](#ap-01) | Entregar → P12 → «Preparar con mi proyecto» | En ES, «Falta: parcel». Las claves internas del emplazamiento se muestran tal cual, también en EN | **No.** Lo introduce #345 (`cfc8a8dc`) | Baja | Defecto de producto | **Corregido en un commit separado, pendiente de que Codex lo incorpore** |
| [EX-02](#ex-02) | E4 · 7 · Descargar JSON del edificio | El nombre llega como `download` | — | — | **Límite de entorno**: locale POSIX del contenedor | **Cerrada** |
| [EX-01](#ex-01) | E3 · 3 (y E2) | Un JSON válido sin `labelAt` no muestra ningún rótulo de estancia en 2D | Sí (`index.html` igual en `133c3a09`) | Baja | Defecto de tolerancia / entrada (a decidir) | Abierta, no bloquea |
| [EX-03](#ex-03) | E1–E5 · 3 | En ES, rótulos 2D con punto (20.00 m²) y paneles con coma (55,70 m²) | Sí | Baja | Defecto de presentación | Abierta, no bloquea |
| [AP-02](#ap-02) | E1–E3, E5 · 7 | El JSON de un proyecto de una planta siempre se llama `rubik-sota-floor-plan.json` | Sí | Baja | Mejora (no es un fallo del criterio `*.json`) | Abierta, no bloquea |

## AP-01

| Campo | Valor |
|---|---|
| Ruta | Entregar → Índice → P12 «Películas del proyecto» → «Ver del mapa al 3D» → «Preparar con mi proyecto», con el proyecto de ejemplo (sin emplazamiento) |
| Esperado | Lo que falta, dicho con palabras: «Falta: la parcela (Analizar › Contexto territorial)» |
| Real | «✗ Emplazamiento: terreno, ortofoto y colocación de la vivienda · Falta: **parcel** (Analizar › Contexto territorial)». En EN, «Missing: parcel». Con otros estados saldrían `terrain.session`, `buildingPlacement.horizontal`, `northOffsetDeg`… |
| Captura | [móvil 390 × 844](indice-entregar/movil-p12-preparar-paisaje.png) · [escritorio](indice-entregar/escritorio-p12-preparar-paisaje.png) |
| Ubicación | `js/pelicula-efectos-ui.js:107`: `row.missing.join(', ')` une las claves de `FloorPlanSceneSite.missing()` sin traducir |
| Contraste | `js/pelicula-efectos-ui.js` no existe en `master@133c3a09`. «Escena para Blender» (`js/scene-export-ui.js`, `SITE_MISSING`) ya traduce las mismas claves |
| Impacto | La persona no sabe qué completar. No es texto chino, así que la guarda `no-chinese-display` no lo detecta. No bloquea: el botón queda desactivado con el motivo, y los otros dos efectos preparan el ZIP |
| Corrección | Commit separado en esta rama, a continuación de la evidencia. `FloorPlanPeliculaEfectos.missingLabel(clave)` usa el mismo vocabulario que `SITE_MISSING`; una clave desconocida da un genérico y nunca la clave. La ficha P12 lo usa |
| Regresión | `tests/pelicula-efectos-core.test.cjs`: todas las claves, en ES y EN, sin forma de clave y con el mismo texto que `SITE_MISSING`. `tests/pelicula-efectos.browser.test.cjs`: ES y EN × escritorio y móvil exigen «Falta: la parcela» / «Missing: the parcel». **Con el código de `d7eb1889` fallan 5 de 11** ([salida](fix/rojo-antes.txt)); **con la corrección pasan 11 de 11** ([salida](fix/verde-despues.txt))Sobre el commit `bce1b1f8` de esta rama: sonda del índice 24/24 en escritorio y móvil, `no-chinese-display` 7/7, `pelicula-efectos-zip` 1/1, `scene-site-core` 9/9 ([evidencia](con-ap01-bce1b1f8/resumen.txt)). Captura después: [móvil](con-ap01-bce1b1f8/movil-p12-preparar-paisaje.png), «Falta: la parcela (Analizar › Contexto territorial)» |

## EX-02

**Reclasificada: límite de entorno, cerrada.** Sustituye a «A confirmar» de [`examen-cinco/INCIDENCIAS.md`](../../examen-cinco/INCIDENCIAS.md#ex-02).

- **Evidencia de Windows, conservada.** En el [relevo `c9811ebf`, checkpoint del viernes 4](https://github.com/Juanmaes83/floorplan-3d/blob/c9811ebf/docs/qa/mvp-piloto/RELEVO-NOCTURNO-2026-12-03.md#checkpoint-del-viernes-4), Codex ejecutó E4 completo desde `082f736f` en Chrome 158.0.8127.107 en Windows y obtuvo 27/27, con `Casa-sintética-de-dos-plantas.json` y contenido trazable. En Edge 158.0.4370.45, la reproducción mínima conservó los nombres acentuados.
- **Causa en Linux, aislada sobre `d7eb1889`.** La reproducción mínima ([script](../../examen-cinco/incidencias/EX-02/reproducir-nombre-descarga.cjs)) se ejecutó en el mismo Chromium cambiando solo la locale del proceso:

| Locale | Sin interfaz | Con interfaz (Xvfb) |
|---|---|---|
| `POSIX` (por defecto en el contenedor) | `Casa-sintética.json` → `download` | `Casa-sintética.json` → `download` |
| `C.utf8` | `Casa-sintética.json` → `Casa-sintética.json` | `Casa-sintética.json` → `Casa-sintética.json` |

  Salidas: [sin interfaz](ex02/locale.txt) · [con interfaz](ex02/locale-headful.txt) · [script con interfaz](../../../../scripts/qa/aceptacion-piloto/ex02-repro-headful.cjs).
- **E4 completo en Linux con `LANG=C.utf8`: 27/27**, con `Casa-sintética-de-dos-plantas.json` ([resultados](../../examen-cinco/ensayo/d7eb1889-utf8/E4/comprobaciones.json) · [salida](ex02/ensayo-E4-utf8.txt)).
- **Conclusión.** El modo sin interfaz no es la causa. Lo es una locale sin UTF‑8: Chromium no puede representar el nombre en el sistema de archivos y usa `download`. Un escritorio Linux normal usa UTF‑8. No requiere cambio de producto. Si Codex quiere blindarse ante equipos con locale ASCII, la opción es transliterar `fileName()` de `js/building-ui.js` como el resto de descargas. Es una decisión de producto, no un fallo constatado.

## EX-01

Reproducido sobre `d7eb1889` ([datos](ex01-ex03/ex01-ex03.json)):

- con `labelAt`: cinco rótulos de superficie en 2D;
- con la misma entrada E3 sin `labelAt`: **ninguno** ([captura](ex01-ex03/EX-01-E3-sin-labelAt-2d.png) frente a [con `labelAt`](ex01-ex03/EX-01-E3-con-labelAt-2d.png)).

Analizar suma igual, 55,70 m². El código es el mismo en `master@133c3a09` (`index.html`, `geometry.rooms.filter(r => r.at)`).

Las entradas que crea RUBIK llevan `labelAt`, así que no afecta a los recorridos del piloto dentro de RUBIK. Sí afecta a un JSON válido creado fuera.

**Sigue a decidir con Codex.** No la corrijo aquí porque no la introduce #345 y la corrección toca la importación compartida.

## EX-03

Reproducido sobre `d7eb1889`. Rótulos 2D en ES: «20.00 m²», «9.60 m²»… Analizar: «55,70 m²» ([datos](ex01-ex03/ex01-ex03.json) · [captura](../../examen-cinco/ensayo/d7eb1889/E1/01-importado-2d.png)).

Viene de master (`renderLabels()` con `fmt()`). Las cifras coinciden; es cosmético.

No se corrige en #345 porque cambia el dibujo compartido y sus consumidores. Corresponde a un corte propio.

## AP-02

En E1, E2, E3 y E5, **Proyecto → Descargar JSON** produce siempre `rubik-sota-floor-plan.json`. El criterio del examen (`*.json`) se cumple y el contenido es idéntico a la pantalla. Aun así, quien descarga varios proyectos obtiene archivos con el mismo nombre. El edificio de E4 sí lleva su nombre.

Es una mejora, no un fallo: viene de master y no se toca aquí.
