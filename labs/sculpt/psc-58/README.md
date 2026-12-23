# PSC-58 · Dividir estancias y separar zonas sin muro (laboratorio aislado)

> **Estado:** SCULPT en laboratorio aislado (23/12/2026). **No está conectado al producto** por orden del propietario: no se toca `index.html`, `js/`, `api/`, `tests/`, `.github` ni `docs/contracts/`. Una prueba lo vigila.

## Qué hace

Se elige una estancia y se traza una línea de un borde a otro, con el puntero o con el teclado (flechas por el borde en pasos de 50 mm e Intro). La línea parte la estancia en dos, de una de estas dos formas:

- **Sin muro (separador).** Sirve para la planta abierta: salón y comedor, cocina abierta, rincón de lectura. La línea puede ir en cualquier dirección, y un mueble puede quedar a caballo entre las dos zonas; se dice en cuál cuenta.
- **Con tabique.** Se crea un tabique de 100 mm, horizontal o vertical, que acomete al eje de los muros en que se apoya. Cada zona llega a su cara del tabique. Si una de las dos queda sin puerta, se avisa.

En los dos casos:
- la zona mayor conserva la estancia (identificador, nombre, uso y suelo) y la otra es nueva, con el nombre y el uso que se indiquen;
- los muebles pasan a la zona donde cae su centro;
- antes de aplicar se ven las superficies, los muebles que cambian de zona y el rodapié.

Un separador ya guardado admite dos acciones más:
- **Unir zonas** devuelve el plano exacto de antes.
- **Convertir en tabique** («cerrar el comedor») mantiene cada zona con su identidad y sus muebles. El tabique **absorbe** el separador: si lo cubre entero, lo quita, y si lo cubre en parte, lo recorta.

Nada cambia hasta que se pulsa «Aplicar». Las estancias, los muros y los muebles se escriben con la **escritura protegida de PSC-41**: propuesta, confirmación por una persona y aplicación revalidando. «Deshacer» vuelve a la copia exacta de antes.

Principio del donante: `pascalorg/editor@297a880`, en `room-divide-session.ts`, `separator-lines.ts`, `nodes/src/separator` y `core/src/lib/absorb-wall-separators.ts`. Se reimplementa sin copiar código.

## Dónde se guarda el separador (lo que había que decidir)

El separador se guarda hoy en `extensions['x-rubik-separadores']`:

```json
{"version": 1, "items": [{"id": "sep-1", "start": {"x": 4750, "y": 5050}, "end": {"x": 4750, "y": 8850}, "rooms": ["rom_salon", "rom_salon-1"]}]}
```

- **Contrato:** es válido con el contrato actual sin cambiarlo. El esquema dice que los lectores conservan `extensions` y pueden ignorarlas. Es la misma vía que usan `x-cat03-catalog-link`, `x-r03-cabinet` y `x-op04-roomplan`, y las demás extensiones se conservan intactas.
- **Edificio:** también es válido dentro del documento de edificio. `building-core` rechaza cualquier clave de extensión que suene a planta («floor», «planta», «piso»…), y el formato las evita a propósito; una prueba lo fija.
- **Qué manda:** las estancias. El separador solo marca que el lado común de dos zonas no tiene muro. Por eso se puede revisar (`audit`) y recolocar (`reconcile`) a partir de los polígonos.

La alternativa (D-PSC58-1) está más abajo.

## Qué dice hoy el producto de una planta abierta

Esto se comprobó con las autoridades reales, sin tocarlas:

| Autoridad | Qué dice | Consecuencia |
|---|---|---|
| `FloorPlanFinishTakeoff` (rodapié) | Ya descuenta el lado común sin muro: Salón 16,80 → 12,10 m (puerta y separador); Comedor 13,00 → 9,20 m | El rodapié sale bien sin cambiar nada |
| `FloorPlanQuantities.room` | Asociación de caras «incompleta» y `missingBoundaryM` = 3,80 m, exactamente el separador | `measure()` lo explica: 0 m sin explicar |
| `FloorPlanTracing.warnings` | Un aviso W2 («contorno fuera de muros») en cada zona | El laboratorio acepta ese W2 solo en las dos zonas del separador; cualquier otro aviso nuevo se rechaza. **En el editor, la persona vería ese aviso** hasta que el producto conozca los separadores |
| Suelo | Las dos zonas suman el salón (17,48 + 10,26 = 27,74 m²) con el mismo material, sin junta nueva | Sin cambios |

## Hallazgos

1. **«Desplazar muro» (M08) no conoce el separador y lo deja fuera de sitio.**
   - **Caso:** bajar 300 mm el tabique del pasillo actualiza bien los dos polígonos, pero el separador sigue empezando donde estaba, fuera del lado común.
   - **Laboratorio:** lo detecta (`audit` → `not_on_shared_edge`) y lo recoloca (`reconcile`). La página lo enseña con «Simular "Desplazar muro" del editor».
   - **Consecuencia:** con la extensión, cualquier herramienta que cambie la geometría tendría que llamar a `reconcile` después.
2. **La escritura protegida (PSC-41) no escribe `extensions`.** El laboratorio aplica las colecciones por PSC-41 y añade el bloque del separador después, sobre ese resultado. Es una sola acción para la persona, pero no una sola transacción de PSC-41.
3. **PSC-41 no borra una estancia que aún tiene muebles asignados**, y es lo correcto. El lote del laboratorio hace primero las altas y los cambios, y deja las bajas para el final.

## Decisiones pendientes

**D-PSC58-1 · Dónde guardar el separador**
- (a) En la extensión, como hoy: sin cambiar el contrato, pero cada herramienta que edite la geometría debe recolocarlo.
- (b) En el contrato, como colección `separators` en una versión menor: lo entenderían todas las herramientas, la escritura protegida, las mediciones y los avisos. Requiere migración y decisión de contrato.
- (c) No guardarlo: solo dos polígonos. Se pierden «Unir» y «Convertir en tabique» y el W2 queda sin explicar.

**D-PSC58-2 · Muebles a caballo con separador**
- (a) Permitir y decir en qué zona cuentan, como hoy.
- (b) Rechazar.

**D-PSC58-3 · PSC-41 y extensiones**
- (a) Ampliar PSC-41 a extensiones, con una lista de espacios de nombres permitidos.
- (b) Resolverlo por el contrato, con D-PSC58-1 (b).

**D-PSC58-4 · Zona cerrada sin puerta**
- (a) Avisar, como hoy.
- (b) Rechazar.
- (c) Proponer una puerta con PSC-36.

**D-PSC58-5 · Cuándo conectar:** exige la orden del propietario. Conectarlo pide además que el editor deje de avisar W2 en las zonas de un separador.

## Casos del piso de prueba

| Caso | Resultado |
|---|---|
| Separar el comedor del salón, sin muro | **Se puede.** Salón 17,48 m² y Comedor 10,26 m²; la mesa pasa al comedor |
| Separador que pasa por el sofá | **Se puede.** «Sofá queda a caballo entre las dos zonas; cuenta en Salón.» |
| Separador en diagonal | **Se puede.** Dos zonas de 13,87 m² |
| Tabique entre salón y comedor | **Se puede.** Tabique de 4,00 m entre ejes; aviso «Comedor no tiene puerta» |
| Vestidor en el Dormitorio 2 | **Se puede.** Dormitorio 2 12,24 m² y Vestidor 6,48 m² |
| Tabique que acaba en la ventana | No: «… en medio de la ventana de fachada de Salón.» |
| Tabique que atraviesa el sofá | No: «El tabique nuevo atravesaría Sofá.» |
| Tabique en el pasillo, en una puerta | No: «… en medio de la puerta entre Dormitorio 2 y Pasillo.» |
| Tabique en diagonal | No: un tabique solo va en horizontal o en vertical en este laboratorio |
| Zona de 45 cm | No: cada parte necesita al menos 0,70 m de ancho y 1 m² |
| Línea que se sale de la estancia | No: los extremos deben estar en el contorno |

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/room-divide-core.js` | Funciones puras, que no escriben: `divide`, `join`, `toWall`, `absorb`, `audit`, `reconcile`, `measure`, `toBatch` (lote PSC-41 más bloque de extensión) y `withExtension` |
| `fixtures/build.cjs` | El piso (el de PSC-57 con el salón abierto) y las divisiones con su resultado esperado |
| `index.html` | Plano con trazado por puntero y teclado, sin muro o con tabique, nombre y uso de la zona nueva, cambios, lista de separadores (unir o convertir en tabique), revisión y simulación de M08 |
| `tests/core.test.cjs` | 12 pruebas: casos, separador y medición del producto, muebles a caballo y separadores encadenados, tabique, mensajes, guardas, unir, convertir y absorber, hallazgo M08, PSC-41, datos y aislamiento |
| `tests/lab.browser.test.cjs` | Chromium de escritorio y móvil: el recorrido completo, desde trazar hasta los casos, sin escribir nada fuera de «Aplicar» |
| `evidence/` | 12 capturas a 2x, revisadas |

## Reproducir

```bash
node labs/sculpt/psc-58/fixtures/build.cjs
```

```bash
node --test labs/sculpt/psc-58/tests/core.test.cjs
```

```bash
node --test labs/sculpt/psc-58/tests/lab.browser.test.cjs
```

**Prueba de mutaciones:** se rompió a propósito, una a una, cada regla del núcleo y se comprobó que las pruebas lo detectan, sin contar la prueba de aislamiento. Se detectaron **26 de 26**. Entre ellas:
- **Al trazar:** entrada, extremos, línea por el borde, tabique oblicuo, grosor y eje del tabique, zona mínima y qué zona se conserva.
- **Muebles, separadores y huecos:**
  - muebles sin reasignar;
  - separadores que no siguen a su zona;
  - tabique en un hueco o a través de un mueble;
  - aviso de puerta.
- **Autoridades del producto:** contrato, avisos, revisión de la distribución y guardado.
- **Unir, absorber y revisar:** unir, absorber, revisar y recolocar.
- **Lote y medición:** orden del lote, rodapié.

## Límites

- Una línea recta entre dos puntos del borde. El donante también traza polilíneas e islas cerradas dentro de la estancia.
- El tabique solo va en horizontal o en vertical, y no se le pone puerta automáticamente (D-PSC58-4).
- El separador solo existe para el laboratorio. Hasta que se decida D-PSC58-1, el editor no lo dibuja y sigue avisando W2 en esas zonas.
