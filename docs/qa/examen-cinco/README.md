# Examen de cinco proyectos · preparación y ensayo

> **Ensayo sobre `0cb5c683bf2e3f8ca587f22ab688a5159b9d1756` (master tras #340). No es la aceptación final.**
> La aceptación exige los cinco recorridos grabados y sus artefactos sobre **el mismo SHA elegido para el piloto** ([§9 del encargo rector](https://github.com/Juanmaes83/floorplan-3d/blob/73252084be8b566d2d8756c08226b5089830bdde/docs/integration/ENCARGO-CLAUDE-CIERRE-PERLA-VISUALIZACION-2026-11-25.md#9-último-bloque--examen-grabado-de-cinco-proyectos), [§10 del Documento Maestro](../../ESTADO-MAESTRO-RUBIK-SOTA.md#10-criterios-de-validación-transversal-antes-de-un-piloto-profesional)).

Relevo nocturno del 03/12/2026, tarea C2.2. La rama es `claude/qa-examen-cinco-proyectos`, de QA, basada en `master` y separada de #342. No toca código de producto.

## Qué hay aquí

| Pieza | Para qué |
|---|---|
| [`entradas/`](entradas/) | Cinco proyectos **sintéticos** y reproducibles, tal como los recibe la persona: E1 planta regular, E2 irregular girada, E3 reforma parcial, E4 dos plantas (ZIP de edificio) y E5 datos incompletos |
| [`fichas/`](fichas/) | Fichas de verdad **independientes de RUBIK**. Incluyen cotas, superficies (fórmula de Gauss sobre las coordenadas), perímetros, muros por estado, huecos, escala, orientación, ubicación, datos presentes y ausentes, y resultado esperado |
| [`referencia.json`](referencia.json) | Las mismas fichas en datos, con la huella SHA-256 de cada entrada. El ensayo compara contra esta referencia |
| [`MATRIZ.md`](MATRIZ.md) | Seis perfiles profesionales × cinco casos, con el recorrido pertinente de cada perfil |
| [`RECORRIDOS.md`](RECORRIDOS.md) | Pasos de ejecución y resultados esperados: guardado y reapertura, trazabilidad y apertura real de entregables. Separa lo automatizado de lo que queda para el examen grabado |
| [`INCIDENCIAS.md`](INCIDENCIAS.md) | Incidencias con ID, caso, paso, SHA, navegador, esperado/real, ubicación, causa, impacto, severidad, evidencia y clasificación |
| [`ensayo/0cb5c683/`](https://github.com/Juanmaes83/floorplan-3d/blob/082f736f44e030bff704aff61a61d653e848636b/docs/qa/examen-cinco/ensayo/0cb5c683/) | Resultado del ensayo. Por caso: vídeo del recorrido (`*.webm`), capturas, archivos descargados (proyecto, HTML del cliente, BC3) y `comprobaciones.json`. Además, [`resultados.json`](https://github.com/Juanmaes83/floorplan-3d/blob/082f736f44e030bff704aff61a61d653e848636b/docs/qa/examen-cinco/ensayo/0cb5c683/resultados.json) |

Los generadores son `scripts/qa/examen-cinco/construir.cjs` (entradas, fichas y referencia) y `scripts/qa/examen-cinco/ensayo.cjs` (recorrido). Reutilizan utilidades del repositorio:

- `room-layout`, `tracing-core` y `project-core`;
- `tests/helpers/irregular-home.cjs` (E2);
- `tests/fixtures/building-fixture.cjs` con `building-core` y `project-package` (E4);
- `tests/nav3d/kit.cjs` y `tests/editor-fixture.cjs`;
- `js/fiebdc3-codec.js` (BC3).

## Reproducir

```bash
node scripts/qa/examen-cinco/construir.cjs --check
```

Sin `--check`, el mismo comando regenera las entradas y fichas. Con `--check` falla si difieren de lo publicado: las entradas son deterministas, sin fechas ni identificadores aleatorios.

```bash
CHROME=/opt/pw-browsers/chromium node --test --test-concurrency=1 scripts/qa/examen-cinco/ensayo.cjs
```

Variables:

- `EXAMEN_CASOS=E1,E4` ejecuta un subconjunto (claves: `E1`…`E5` y `E1-interior`);
- `EXAMEN_OUT=dir` cambia la salida (por defecto `docs/qa/examen-cinco/ensayo/<sha8>`).

Una ejecución parcial actualiza sus casos en `resultados.json` y conserva los demás del mismo SHA. Las pruebas escriben en `qa-results/`, que está versionado; después se restaura con `git checkout -- qa-results`.

**Entorno del ensayo:**

- Linux en contenedor;
- Chromium 153.0.8010.12 de Playwright, render 3D por SwiftShader (CPU);
- Node 22.23.5;
- servidor estático local;
- red externa cortada (se aborta `cdn.jsdelivr.net`).

Firefox, WebKit, Windows y teléfonos físicos: **NOT_RUN** en este ensayo.

## Resultado del ensayo sobre `0cb5c683`

| Caso | Perfil | Comprobaciones | Estado |
|---|---|---:|---|
| E1 · planta regular | Inmobiliaria (`real-estate`) | 26/26 PASS | ensayo PASS |
| E1 · planta regular | Decoración e interiorismo (`interior`) | 26/26 PASS | ensayo PASS |
| E2 · planta irregular | Arquitectura (`architecture`) | 36/36 PASS | ensayo PASS |
| E3 · reforma parcial | Reformas (`renovation`) | 28/28 PASS | ensayo PASS |
| E4 · varias plantas | Promotora (`developer`) | 26 PASS · 1 FAIL | ensayo FAIL ([EX-02](INCIDENCIAS.md#ex-02)) |
| E5 · datos incompletos | Constructora (`construction`) | 25/25 PASS | ensayo PASS |

**Qué se comprobó en cada caso**, siempre contra la ficha independiente y no contra otro módulo de RUBIK:

1. Huella de la entrada.
2. Importación por el selector real de archivos.
3. Superficie rotulada de cada estancia en el plano 2D, con la tolerancia de la ficha.
4. Ninguna estancia inventada.
5. Ningún texto chino visible.
6. En Analizar:
   - superficie útil total;
   - rótulo de escala según su confianza;
   - norte;
   - horas de sol solo si hay ubicación y norte.
7. 3D abierto, con las estancias en «Ir a».
8. Reapertura tras recargar: el mismo proyecto, datos idénticos y, en E4, la misma planta.
9. Descarga del proyecto, idéntica a la pantalla y a la entrada. En E4, el edificio completo; solo cambia dónde guarda el navegador las imágenes.
10. Archivo HTML para el cliente, abierto **sin red** en un perfil móvil limpio:
    - nombre y superficie útil;
    - sin el proyecto editable dentro;
    - sin chino;
    - sin coordenadas inventadas.
11. Presupuesto BC3 descargado y leído con el códec FIEBDC-3. En E3 debe aparecer la demolición.
12. Consola sin errores y sin peticiones externas.

**Correcciones del propio ensayo durante la noche** (no son defectos de RUBIK; constan para que nadie las repita):

- **Selector de rótulos 2D.** Los rótulos de estancia están en `#gLabels [data-room-label]`, no en `#gRooms`.
- **Total de E2.** La ficha sumaba superficies ya redondeadas (84,08 m²). Ahora redondea la suma exacta (84,09 m²), como RUBIK. La suma de redondeos queda en `referencia.json` como `sumaRedondeosM2`.
- **Horas de sol.** Comparación booleana mal escrita en el arnés.
- **E4.** La planta se cambia con `FloorPlanBuildingUI.selectLevel(id)`. La descarga del edificio se compara con `building.json` de la entrada. El nombre esperado en el archivo del cliente es el del edificio.
- **E3, y E2 en su estancia cóncava.** Las entradas no tenían `labelAt`; ahora lo llevan, porque RUBIK lo crea al dibujar. La conducta ante una entrada válida sin `labelAt` queda como [EX-01](INCIDENCIAS.md#ex-01).

## Límites

- **Sin cubrir en el ensayo:** edición 2D/3D con deshacer/rehacer, Presentación, StoryLayers, Render por estancia, vídeo, cronograma y comparación de imágenes. [`RECORRIDOS.md`](RECORRIDOS.md) deja sus pasos y el resultado esperado para el examen grabado.
- **Grabación:** cada caso tiene el vídeo de Playwright del recorrido automatizado. No es el vídeo narrado del examen final.
- **Datos:** sintéticos. No hay datos de personas ni de clientes reales. La ubicación de E1/E3 es una ciudad, inventada y marcada como introducida por la persona.

## Punto de reanudación

1. Elegir la candidata única del piloto.
2. En esta rama, `git merge` de esa candidata o un worktree sobre ella.
3. Ejecutar `construir.cjs --check` y `ensayo.cjs`.
4. Grabar los recorridos manuales de [`RECORRIDOS.md`](RECORRIDOS.md) sobre el mismo SHA.
5. Actualizar [`INCIDENCIAS.md`](INCIDENCIAS.md): cerrar EX-02 en un navegador real (Chrome o Edge en Windows) y decidir EX-01 y EX-03.

Codex verifica. Juanma decide la candidata.
