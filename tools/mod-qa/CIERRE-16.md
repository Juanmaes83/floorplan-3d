# CIERRE-16 · Compatibilidad IFC

22/12/2026 · Rama `claude/cierre-14-96936d4`.

## Problemas encontrados y resueltos

La prueba con la vivienda de ejemplo completa (70 muros, 22 huecos, 13 estancias) mostró fallos que los casos sintéticos anteriores no cubrían.

| Problema | Solución |
|---|---|
| RUBIK no podía reabrir el IFC de su propia vivienda: una estancia con contorno inválido anulaba todo | Se omite esa estancia y se avisa. También vale para DXF y PDF (`buildProject`) |
| Una puerta tan ancha como su muro deja solo el dintel, que se leía como otra planta (1 planta → 3 cotas) | El muro empieza donde empieza su hueco |
| El lector unía muros e inventaba huecos: 70 → 43 → 37 muros por ciclo | En los IFC de RUBIK se leen los muros y sus huecos tal como están escritos |
| No se exportaban las estancias ni el relleno de las puertas correderas | `IfcSpace` por estancia e `IfcDoor` con operación corredera |
| Un muro en L desaparecía, y un arco o un hastial entraban deformados, sin aviso | El mensaje indica lo aproximado, lo omitido y lo que no se importa |
| En móvil vertical el panel lateral tapaba los avisos | Los avisos quedan por encima del panel |

## Resultado

- **Ida y vuelta:** cero diferencias tras dos ciclos, en una y dos plantas. También después de guardar y recargar la página, a 1440 y 390 px.
- **Lector independiente** (IfcOpenShell 0.9.0.post1): esquema válido, 70 muros, 22 huecos, 20 rellenos y 44,6378 m³ por planta.
- **Formato 2.x:** curvas, pendientes y huecos se editan, exportan y reimportan con el escritor avanzado activo **solo en laboratorio**. Con el estado publicado se aproximan a 1.x y se avisa. No se ha tocado OP-07, A0, S7 ni S8, y el formato avanzado sigue sin activarse.
- **IFC ajenos:** IFC4 en milímetros con capas de material, IFC2x3 en metros, dos plantas, arco, muro en L y hastial.

## Pérdidas que se mantienen

El IFC contiene muros, huecos y estancias. **No contiene** muebles, materiales, capas, escaleras, forjados ni el sentido de apertura de las puertas. El botón lo advierte. La alternativa segura es conservar también el proyecto de RUBIK. Los identificadores IFC cambian en cada exportación. No se ha probado en Revit, ArchiCAD ni BIMcollab.

## Pruebas

- `tests/ifc-roundtrip.browser.test.cjs` 6/6 (nueva, en `multiformat-import.yml`).
- Regresión de importación, AL-04, AL-05, OP-07 e idioma: 159/159 en 14 ficheros.
- `edit13` 9/9, `ifc-shapes` 5/5 e `inspect --real-ifc` en tres tamaños con `check-ifc.py` correcto.
- Repetir: `ifc16.py generar`, `ifc16.cjs`, `ifc16.py revisar`.
