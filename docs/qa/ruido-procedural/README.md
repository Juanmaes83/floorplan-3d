# N5 · Acabados procedurales con FastNoise Lite (laboratorio aislado)

Rama `claude/ruido-procedural-lab`, base master `c2022843125b214342ed2de804e12cfa228970d1`.
Laboratorio en `labs/ruido-procedural/`. No toca la aplicación: `labs/` está excluido de Vercel (`.vercelignore`) y nada de `index.html`, `js/` ni `assets/` cambia.

## Para qué

En el modo `enhanced`, `SurfaceRenderer` solo tiene receta procedural para roble, yeso y hormigón (`js/surface-fidelity.mjs`). De las 50 entradas de `assets/materials/catalog.json`, 48 traen solo `baseColor`. Por eso unos 45 acabados se ven planos: sin relieve y con una rugosidad única.

El laboratorio prueba si FastNoise Lite puede dar a esos acabados color, relieve y rugosidad **sin costuras**, con el mismo contrato que `bakeSurface`. La prueba se hace con cuatro familias:

| Familia | Entrada del catálogo | Técnica |
|---|---|---|
| Terrazo | `surface-terrazzo-tiles` | celular 70/m: lascas de 5 colores (78 % presentes), matriz FBm; las lascas tienen la rugosidad más baja |
| Granito | `surface-granite-tile-02` | celular 120/m + 260/m: grano oscuro, cuarzo, feldespato; pulido (rugosidad 0,18–0,26) |
| Mármol con vetas | `surface-marble-tiles` | seno con número de ondas entero por baldosa + turbulencia FBm periódica (vetas principal y secundaria) |
| Pizarra | `surface-slate-floor` | ridged anisótropo con frecuencia distinta por eje; relieve de unos 0,6 mm |

## Motor vendorizado

- Archivo: `labs/ruido-procedural/vendor/FastNoiseLite-1.1.1.mjs`, el paquete npm `fastnoise-lite` 1.1.1 sin cambios. Licencia MIT en `LICENSE-FastNoiseLite.txt`.
- Huella sha256: `83cdfcdc9f65e02b4a8ea6fc157283119379b316b28b0021e9cc0f4d15de01bb`, en `SHA256SUMS`. CI la comprueba con `sha256sum -c`.

## Cómo se evita la costura

FastNoise Lite no tiene modo periódico. El laboratorio lo resuelve dentro de cada primitiva, en su propio espacio, donde el periodo es frecuencia × baldosa:

- **Ruido continuo** (simplex, FBm, ridged). En una banda del 15 % junto al borde, la muestra se mezcla con su copia desplazada un periodo. En el borde exacto pesa al 100 % la copia que continúa el lado opuesto. La desviación se reescala por 1/√Σw² alrededor de la media, así la banda conserva el contraste.
- **Ruido celular**. Nunca se mezclan dos celdas, porque daría manchas. En la banda se elige una de las dos por sorteo ponderado y determinista: clave h^(1/w).
- **Mármol**. Las vetas usan un número entero de ondas por baldosa. Consecuencia: el número de vetas depende de `repeatMm`.

## Medidas

Medido en este contenedor con Chromium SwiftShader, a 512 px. Los datos completos están en `capturas/informe.json`.

| | Terrazo | Granito | Mármol | Pizarra |
|---|---|---|---|---|
| Generación | 314 ms | 308 ms | 224 ms | 253 ms |
| Memoria de GPU (color + normal + rugosidad) | 4 MB | 4 MB | 4 MB | 4 MB |
| Salto en el borde, color (1 = como el interior) | 1,20 | 0,98 | 1,54 | 1,00 |
| Respuesta al relieve, hoy → receta | 0,2 → 0,91 | 0 → 0,45 | 0 → 0,67 | 0 → 1,78 |
| Rugosidad, hoy → receta | 0,92 → 0,20–0,46 | 0,65 → 0,18–0,26 | 0,65 → 0,17–0,26 | 0,65 → 0,46–0,76 |

Cómo leer la tabla:

- **Salto en el borde con el ruido sin hacerlo periódico**: 1,9–2,4, con rango 1,000. El salto del borde supera a todos los saltos interiores.
- **Respuesta al relieve**: desviación de la diferencia de luminancia entre dos azimuts de luz (35° y −55°). Se mide con el mapa de color retirado, así solo cuentan la normal y la rugosidad.
- **Referencia de coste**: las recetas actuales cuestan 404 ms (roble a 512 px) y unos 100 ms (yeso y hormigón a 256 px).

## Pruebas

**Unitarias** (`tests/ruido-procedural.test.mjs`, 8 de 8, en Node):
- huella sha256 del motor;
- mismo contrato que `bakeSurface`;
- determinismo;
- costura: rango < 0,98 con la versión periódica y > 0,995 sin ella;
- la banda del borde tiene el mismo brillo y contraste que el interior;
- límites físicos: |h| < 1,5 mm, normales con z > 0,8;
- repetición no cuadrada (1200 × 600);
- cada generación tarda menos de 1,5 s.

**Navegador** (`tests/ruido-procedural.browser.test.cjs`, 3 de 3, Chromium):
- Las cuatro familias frente al catálogo:
  - todas responden al relieve (> 0,3); terrazo y pizarra, además, más del doble que hoy;
  - las familias pulidas tienen rugosidad variable (rango > 0,06);
  - no hay costura;
  - ocupan ≤ 4 MB y tardan < 6 s en generarse;
  - después de liberar quedan 0 geometrías y 0 texturas;
  - sin errores de consola y sin peticiones externas.
- Los mismos bytes en Chromium que en Node.
- Móvil a 390 × 844: sin desbordes y sin texto en chino.

**Comandos locales:**

```bash
node --test tests/ruido-procedural.test.mjs
```

```bash
QA_SHOTS=qa-results/ruido-procedural node --test --test-concurrency=1 tests/ruido-procedural.browser.test.cjs
```

La prueba de navegador necesita `playwright@1.62.1` en `NODE_PATH`. `CHROME=<ruta>` es opcional y sirve para usar otro Chromium.

CI: `.github/workflows/ruido-procedural.yml`. Es un workflow nuevo y no modifica ningún job existente.

## Capturas (revisadas, sin chino)

- `capturas/comparacion-terrazzo.png`
- `capturas/comparacion-granite.png`
- `capturas/comparacion-marble.png`
- `capturas/comparacion-slate.png`
- `capturas/movil-390x844.png`

## Límites y pendientes

1. **Medido solo con SwiftShader.** Falta medir el tiempo y el aspecto en una GPU real: móvil de gama media y escritorio.
2. **Revisión estética del mármol y la pizarra por parte del propietario.**
   - La pizarra hereda el color medio del catálogo, que es muy oscuro (42, 30, 30). El relieve se aprecia poco con esa luz.
   - El mármol tiene vetas claras, pero su número depende de `repeatMm`.
3. **Respuesta al relieve.** Es una métrica débil: valores por debajo de 2 niveles de gris. Sirve para comparar, no como medida absoluta.
4. **Integración: un corte aparte que necesita autorización del propietario.** Consistiría en:
   - mover las primitivas periódicas a `js/surface-fidelity.mjs` o a un módulo hermano;
   - ampliar `proceduralFamily()` en `SurfaceRenderer` para que asigne familias por `id` del catálogo;
   - vendorizar el motor fuera de `labs/`;
   - pruebas de regresión de roble, yeso y hormigón;
   - presupuesto de memoria en móvil (≤ 17 MB).
5. **Otras familias** (baldosa hidráulica, cerámica, piedra caliza). Se añadirían cuando se apruebe la integración.
