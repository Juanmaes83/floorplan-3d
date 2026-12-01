# C-04 · Terreno MDT05 ajustado a la malla nativa de 5 m

**Rama:** `claude/c04-mdt05-limpia`, la candidata limpia. **Base:** master `f0e065f5cbf9f6ff402aa3afe7563227ca8f6979` (C-03 integrado).

**Origen:** commit [`6c88d08e`](https://github.com/Juanmaes83/floorplan-3d/commit/6c88d08e) de `claude/pelicula-efectos`. Se recuperan **solo** `js/ign-mdt05-terrain-provider.js` y `tests/terrain-provider.test.cjs`, y aplican limpio. No entra nada más de Película del proyecto. El código y la prueba son **idénticos byte a byte** a los de la primera publicación `82d157f3` (rama `claude/c04-mdt05-malla`), así que la validación real y las pruebas de abajo se reutilizan.

**Evidencia recortada.** Por la licencia de Catastro, que no permite difundir información original sin transformarla, esta candidata **no incluye el contorno catastral**: las capturas se limitan al panel «Terreno / elevación». Se conservan los datos del IGN (CC BY 4.0).

## Qué corrige

El MDT05 del IGN es una malla de 5 m con origen en múltiplos de 5. Si el recuadro pedido no cae en esa malla, el WCS remuestrea y responde con `dx`/`dy` (por ejemplo 5,0016 × 4,94) en lugar de `cellsize 5`. RUBIK rechazaba esa respuesta con `invalid-terrain-response`.

Ahora el proveedor amplía el recuadro hacia fuera hasta la malla nativa (`snap`). El recuadro ampliado contiene al pedido y se reciben las celdas originales, sin remuestreo:
- `requestedExtent` sigue siendo el recuadro original;
- `coverageExtent` es la cobertura real recibida;
- un recuadro ya alineado no cambia.

## Servicio real del IGN (`servicios.idee.es/wcs-inspire/mdt`, 01/12/2026)

Parcela real de Catastro **3662001TF3136S**, cargada en RUBIK desde «Contexto territorial» con Catastro WFS, MDT05 y PNOA reales.

| | Recuadro (EPSG:25830) | Respuesta del IGN | RUBIK |
|---|---|---|---|
| **Original** (huella de la parcela, calculada por RUBIK) | x 233530,41–233655,45 · y 4015990,75–4016079,67 | | |
| **master `f0e065f5`** pide el original | `x(233530.41,233655.45)` `y(4015990.75,4016079.67)` | 25×18, **`dx 5,0016` `dy 4,94`** (remuestreado) | **`invalid-terrain-response`**: no carga terreno |
| **C-04** pide el ajustado | `x(233530,233660)` `y(4015990,4016080)` | **26×18, `cellsize 5`**, origen (233530, 4015990) | **Terreno disponible**. Cobertura 233530–233660 × 4015990–4016080, que **contiene el original** |
| Recuadro **ya alineado** | `x(233530,233655)` `y(4015990,4016080)`: sin cambios | 25×18, `cellsize 5` | Válido; cobertura igual a lo pedido |

En RUBIK, tras cargar con C-04 (panel de terreno):
- **Estado:** «Disponible en esta sesión», con cobertura `Elevacion25830_5`.
- **Datos de la malla:** CRS **EPSG:25830**, resolución de malla **5 m**, referencia ortométrica, cotas de 138,997 a 189,404 m.
- **Fuente:** IGN/IDEE MDT05 · primera cobertura.
- **Atribución:** «MDT05-cob1 2008–2015 · Sistema Cartográfico Nacional (IGN, FEGA y Comunidades autónomas) · CC BY 4.0», con licencia CC BY 4.0.

**Ficheros:**
- Panel de terreno, recortado sin contorno catastral: después en [`c04-panel-terreno.png`](c04-panel-terreno.png) y antes en master en [`antes-master-panel-terreno.png`](antes-master-panel-terreno.png).
- Registros de la sonda: [`rubik-c04-ign-real.json`](rubik-c04-ign-real.json) y [`rubik-master-ign-real.json`](rubik-master-ign-real.json), con el recuadro original, la petición WCS y el estado del terreno.
- Respuestas del IGN en bruto y URLs: [`ign-real/`](ign-real/).
- Sonda reutilizable: [`herramientas/sonda-territorio-real.cjs`](herramientas/sonda-territorio-real.cjs).

**Incidencia del servicio:** en un intento intermedio, Catastro WFS no respondió («No se ha podido consultar el Catastro ahora»). Al reintentar respondió `200`. El IGN (MDT05) respondió en todos los intentos.

## Pruebas

| Suite | Resultado |
|---|---|
| `terrain-provider` (incluye la prueba nueva: recuadro desalineado → petición ajustada; alineado → sin cambios) | **6/6**. La prueba nueva **falla en master** (5/6) |
| `terrain-core`, `geo-provider`, `parcel-core`, `orthophoto-core` (mismo comando que `point-8c-d-terrain.yml`) | 25/25 en total, contando la anterior |
| `territory-integration` (unitaria) | 11/11 |
| `terrain_schema.test.py`, `territory_integration_schema.test.py` | OK |
| Navegador: `territory-integration` 3/3, `terrain` 2/2, `parcel` 6/6, `orthophoto` 2/2, `guide-navigation` 14/14, `obr01-ex09-territory` 3/3, `no-chinese-display` 7/7 | **37/37** |

Sin Preview: el recorrido real ya está acreditado con el servicio del IGN dentro de RUBIK y sus capturas.
