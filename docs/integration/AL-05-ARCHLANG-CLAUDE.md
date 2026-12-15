# SCULPT ArchLang · corte AL-05, circulación y accesos (15/12/2026)

Orden del propietario: «CONTINUA CON corte AL-05», como laboratorio en el mismo PR en borrador (#380), igual que AL-03 y AL-04. Anexo de referencia: `docs/product/sculpt-archlang-2026-12-15.md` (P-03). Cortes anteriores: `docs/integration/AL-00-02-ARCHLANG-CLAUDE.md`, `AL-03-ARCHLANG-CLAUDE.md` y `AL-04-ARCHLANG-CLAUDE.md`. No hay fusión, activación, despliegue ni gasto.

**Donante.** ArchLang 1.74.1, de Chan Meng, licencia MIT (`ChanMeng666/archlang` @ `9cf98d7a9e67a88f0b4782599f721c44981533e3`). Cada hallazgo lleva `origin` con donante, autor, licencia, commit, código y archivo de origen.

## Fuente fiel (AL-00, ampliada)

Se añaden 7 archivos del donante a `labs/sculpt/archlang-9cf98d7/donor/`. La copia pasa de 49 a 56 archivos.

- **Reglas:** `src/lint/rules/{entrance,reachability,circulation-facts,circulation}.ts`. `privacy.ts` y `per-room.ts` ya estaban desde AL-02 y AL-04.
- **Apoyo:** `src/analyze/entrance.ts` (vías de entrada, llegadas por escalera, puertas sobre una cubierta), `src/analyze/nav-grid.ts` (rejilla de navegación y camino más ancho) y `src/analyze/occupancy.ts` (suelo libre de cada estancia).

`MANIFEST.sha256` se ha regenerado y `sha256sum -c` da todo correcto. Cada archivo coincide byte a byte con el commit. Ninguno de los 7 contiene chino. `PROCEDENCIA.md` lo detalla.

## Contrato (AL-01, ampliado; `js/plan-rules-core.js`)

- **11 códigos nuevos** en el catálogo, familia `circulation`, con título, causa y corrección en ES/EN/ZH. El catálogo pasa a 58 códigos.
- **4 umbrales nuevos** en `rubik-predeterminado`. Todos son valores por defecto de ArchLang, sin norma citada (grado nulo):

  | Clave | Valor | Para qué |
  |---|---|---|
  | `minPathClearWidthMm` | 700 mm | Paso libre mínimo del camino desde la entrada (el perfil de accesibilidad del donante lo sube a 900) |
  | `doorClearAllowanceMm` | 60 mm | Lo que hoja y marco restan al ancho de una puerta batiente |
  | `maxDetourRatio` | 3 | Recorrido a pie frente a la línea recta desde la entrada |
  | `minClearAreaM2` | 1 m² | Suelo libre que debe alcanzarse desde la puerta de una estancia amueblada |

## AL-05 · Circulación y accesos (`js/plan-rules-circulation.js`)

El módulo es puro: no escribe en el proyecto. Exporta `check(plano, { profile, levelId, stairZones })`, `checkBuilding(edificio, { profile })`, `graph(plano)` y `COVERAGE`. Reutiliza el marco de muro de `plan-rules-openings`, el solape de `plan-rules-rooms`, la huella de `tracing-core` y, en un edificio, las escaleras de `building-core`.

### Decisiones de adaptación

1. **Grafo de accesos por planta.** Los nodos son las estancias y el exterior. Una puerta, una corredera o un hueco unen las estancias que hay a cada lado, a medio espesor de muro más 60 mm del centro; si hay varias, la más pequeña. Dos estancias que comparten 300 mm o más de borde sin muro quedan unidas por un paso abierto (cocina y comedor de la casa de ejemplo). Una estancia anexa (un mirador) se une a la que la contiene. Una terraza o un balcón en planta baja con 700 mm o más de borde libre al exterior cuenta como salida.
2. **Edificios.**
   - En la planta más baja, las vías de entrada son las salidas al exterior.
   - En una planta alta a la que llega una escalera, la llegada es la estancia que pisa la escalera, y solo cuenta si su otro extremo está en una estancia alcanzada. Se calcula como punto fijo sobre todas las escaleras.
   - Una puerta de una planta alta que da sobre una estancia interior de la planta de abajo (a un espesor de muro de la fachada) no es una entrada: es `W_EXTERIOR_DOOR_ONTO_ROOF`. Un balcón francés, que da al vacío, no avisa.
   - **Ladera:** una planta sin entradas ni llegadas usa sus propias salidas, y el punto fijo se repite.
   - Solo cuentan las escaleras con geometría completa (arranque, giro, ancho y largo). Una escalera con solo su ancho, como en `labs/plan-validator-poc`, no inventa huella ni hace fallar la comprobación.
3. **Uso de paso por el nombre.** Si la estancia no declara uso, un nombre que empieza por galería, pasillo, distribuidor, corredor, recibidor, vestíbulo, rellano (o sus equivalentes ingleses) es un paso. **El uso declarado manda**, igual que en AL-04.
4. **Rejilla propia de 50 mm**, no la ruta de presentación. La ruta de NAV-3D usa celdas de 200 mm y obstáculos aéreos: es para dibujar un recorrido, no para medir un paso de 700 mm. La rejilla de AL-05 bloquea muros y muebles macizos (no alfombras ni aparatos de pared), abre cada hueco pasable y limita sus celdas al paso libre de la puerta. Tiene un tope de 400 000 celdas; si se supera, la planta se omite como `budget`.
5. **Los muros cuentan en el paso.** El donante solo mide muebles y puertas. RUBIK mide la distancia al muro o mueble más cercano (distancia de chaflán), así que un pasillo de 650 mm entre tabiques también avisa. `COVERAGE` lo declara.
6. **Avisos agrupados.** El donante avisa por estancia. RUBIK agrupa:
   - `W_ROOM_VIA_PRIVATE`: un aviso por dormitorio atravesado, con la lista de estancias que quedan detrás;
   - `W_PATH_TOO_NARROW`: un aviso por pieza, hueco o muro que estrecha el paso, con las estancias afectadas.

   En Villa Linde, 10 avisos de paso por dormitorio pasan a 1.
7. **Qué estrecha el paso.** Si hay un mueble cerca del punto más estrecho, se le atribuye a él antes que al hueco o al muro: el lavabo, el armario o la ducha que invaden el paso, no la puerta del baño.
8. **Entrada principal.** El camino más ancho se mide desde la puerta marcada como entrada (`isEntrance`); si no hay, desde todas las entradas y llegadas. Una estancia con su propia salida al exterior se mide desde todas.
9. **Muros curvos.** Las reglas de rejilla (`W_PATH_TOO_NARROW`, `W_CIRCUITOUS_PATH`, `W_ROOM_NO_CLEAR_PATH`) se omiten en esa planta como `curved-wall`; las de grafo sí se miden.

### Cobertura de los 11 códigos del grupo

Se miden los 11: `W_NO_ENTRANCE`, `W_ROOM_DISCONNECTED`, `W_ROOM_UNREACHABLE`, `W_BATH_VIA_BEDROOM`, `W_ROOM_VIA_PRIVATE`, `W_ENTRANCE_INTO_PRIVATE`, `W_CORRIDOR_DRAWN_INSIDE`, `W_EXTERIOR_DOOR_ONTO_ROOF`, `W_PATH_TOO_NARROW`, `W_CIRCUITOUS_PATH` y `W_ROOM_NO_CLEAR_PATH`. La cobertura se publica en `COVERAGE` (ES/EN/ZH), con la nota de los muros en `W_PATH_TOO_NARROW`.

### Qué avisa cada regla

| Código | Qué avisa en RUBIK |
|---|---|
| `W_NO_ENTRANCE` | Planta con estancias sin ninguna entrada ni llegada por escalera. En un edificio, el aviso señala la planta |
| `W_ROOM_DISCONNECTED` | Estancia principal, no exterior, sin ningún hueco ni paso abierto ni escalera |
| `W_ROOM_UNREACHABLE` | Estancia con huecos a la que no se llega desde ninguna entrada |
| `W_BATH_VIA_BEDROOM` | Ningún baño o aseo es alcanzable sin cruzar un dormitorio, habiendo una entrada que no es un dormitorio |
| `W_ROOM_VIA_PRIVATE` | Estancias a las que solo se llega cruzando un dormitorio (se excluyen exteriores, baños, trasteros y las que tienen salida propia) |
| `W_ENTRANCE_INTO_PRIVATE` | Todas las entradas dan a un dormitorio, baño o aseo, habiendo una estancia de día |
| `W_CORRIDOR_DRAWN_INSIDE` | Un paso sin escalera ni muro exterior cuyas puertas solo dan a una estancia: el pasillo se ha dibujado dentro de ella |
| `W_EXTERIOR_DOOR_ONTO_ROOF` | Puerta de una planta alta que da sobre el techo de una estancia de la planta inferior |
| `W_PATH_TOO_NARROW` | El camino más ancho desde la entrada se estrecha por debajo de 700 mm; da la anchura y qué la limita |
| `W_CIRCUITOUS_PATH` | Recorrido a pie más de 3 veces la línea recta desde la entrada (línea recta de 1 m o más) |
| `W_ROOM_NO_CLEAR_PATH` | Estancia amueblada con al menos 1 m² libre en la que, desde la puerta, se alcanza menos de 1 m² |

### Integración

- **`inspectPlan`** (`js/plan-validation-core.js`) añade, por planta, los hallazgos `circulation` a `rules` y las omisiones a `rulesSkipped`. En un edificio usa `checkBuilding` una vez para todas las plantas. `findings` no cambia.
- **Interfaz** («Comprobar el plano»):
  - Hay una sección nueva, «Circulación y accesos en el plano», después de «Estancias y cerramiento en el plano».
  - Cada aviso nombra la planta una vez y luego qué limita el paso y las estancias («Planta primera · Galería de dormitorios / Despacho / Dormitorio P01 · Doble y 8 más»), siempre con el nombre visible, sin id ni chino.
  - «Ver en el plano» selecciona el hueco, el mueble, el muro o la estancia; para un aviso de planta, su primera estancia.
- `index.html` y `labs/plan-lab.html` cargan el módulo tras `plan-rules-rooms.js`.
- **Corrección de un fallo anterior.** Con un edificio abierto, «Comprobar el plano» fallaba: `source()` pasaba `app.levelContext`, cuyo campo `levels` es un número. El fallo ya estaba en la base `74169a16`. Ahora `FloorPlanBuildingUI` expone un `building` de solo lectura (plantas y escaleras) y `source()` lo usa junto con la parcela.

## Planos reales revisados

**Vivienda de ejemplo** (70 muros, 22 huecos, 13 estancias, 46 muebles). Da **2 avisos `W_PATH_TOO_NARROW`**, los dos reales:

- una planta decorativa a 190 mm de la boca del vestíbulo deja el paso en 591 mm y afecta a 7 estancias;
- la mesa del comedor y un mueble bajo cierran el paso a la cocina y al lavadero en 250 mm.

La cocina se alcanza por el paso abierto con el comedor: no sale como inalcanzable. Al quitar la puerta de entrada en memoria, avisa `W_NO_ENTRANCE`.

**Villa Linde** (edificio de dos plantas, unos 0,9 s). La planta baja no da avisos. La planta primera da **7**:

- 3 `W_BATH_VIA_BEDROOM` y 1 `W_ROOM_VIA_PRIVATE` (10 estancias). Vienen de los datos: «Galería de dormitorios» está declarada como dormitorio, así que todo lo que hay detrás se alcanza cruzando un dormitorio. Es el mismo dato que AL-04 ya señala con `W_BEDROOM_NO_WINDOW`. Declarada como paso, los avisos desaparecen.
- 3 `W_PATH_TOO_NARROW`, atribuidos a la pieza que invade el paso: el lavabo del baño P1 (550 mm), el armario del vestidor (450 mm) y la ducha del baño P3 (533 mm).

**Ejemplos del contrato.** `floorplan-project-v1`, `f3` y `surfaces` dan `W_PATH_TOO_NARROW` de 640 mm en la puerta del baño, que es real: una batiente de 700 mm deja 640 libres. `f1b` no da ninguno. El ejemplo de edificio, sin puerta exterior, da `W_NO_ENTRANCE` en cada planta.

**Importaciones.** `vivienda-mm.dxf` da `W_NO_ENTRANCE` y 2 `W_ROOM_DISCONNECTED`: el DXF no trae puertas. `vivienda-dos-estancias.dxf`, el PDF vectorial y el IFC no dan ninguno.

## Pruebas

| Prueba | Resultado |
|---|---|
| `tests/al05-plan-rules-circulation.test.cjs` (nueva). Se ejecuta en CI desde el final de `tests/al02-plan-rules-openings.test.cjs`, por la guarda de un archivo nuevo por PR. El flujo de CI no cambia. | 20/20 |
| `tests/al05-plan-rules-circulation.browser.test.cjs` (nueva; partición **bloqueante**), 1440×900 y 390×844, ES y EN, con Villa Linde importada | 3/3 |
| `tests/al02-plan-rules-openings.test.cjs` (incluye AL-03 a AL-05; expectativa ajustada a propósito: familia `circulation` en el catálogo) | 82/82 |
| `al02`, `al03` y `al04` navegador (orden de secciones ajustado a propósito: la nueva va tras estancias) | 2/2 · 2/2 · 2/2 |
| `no-chinese-display.browser` | 7/7 |
| `solar.browser` (usa el nuevo `source()` con edificio) | 14/14 |
| Navegador: `building` · `auditoria-324` · `ast01-levels-card` · `stair-conflicts` · `surface-sheet` · `layout-review` · `nav3d` · `parcel` | 3/3 · 8/8 · 4/4 · 4/4 · 6/6 · 2/2 · 6/6 · 6/6 |
| Navegador: `presupuestar-analizar-corte2` · `presupuestar-analizar-estandar` | 2/2 · 3/3 |
| `labs/plan-validator-poc.test.cjs` (edificio con escalera sin geometría; falló a mitad del corte y se corrigió) · carga de `labs/plan-lab.html` en Chromium | 7/7 · sin errores |
| Unitarias: `plan-intake` · `layout-review` · `g02-dxf` · `op07-s6-dxf` · `pdf-measurements` · `building` | 11/11 · 16/16 · 6/6 · 2/2 · 9/9 · 14/14 |
| Cobertura de pruebas de navegador | 0 sin cubrir |

La prueba unitaria tiene, por regla, un caso que dispara y otro que no. Además comprueba:

- el catálogo de 11 códigos, la cobertura y las fuentes de los umbrales;
- el edificio: llegada por escalera, planta sin escalera, ladera, cubierta frente a balcón francés;
- las omisiones por muro curvo y por tope de rejilla;
- mensajes en tres idiomas sin id ni chino, con el origen del donante;
- la integración con `inspectPlan`, con los 7 avisos exactos de Villa Linde;
- los ejemplos del contrato y las importaciones DXF, PDF vectorial e IFC.

## Límites

1. **Rejilla de 50 mm.** El paso se mide con media celda de margen; una diferencia de 25 mm alrededor de 700 puede cambiar el aviso.
2. **Muros curvos.** Las tres reglas de rejilla no se miden en esa planta.
3. **Plantas grandes.** Más de 400 000 celdas (unos 1000 m² de huella) se omiten como `budget`.
4. **Uso declarado.** Un paso declarado como dormitorio se trata como dormitorio. Es un dato que corregir en el plano, no en la regla.
5. **Ver en el plano.** Un aviso de otra planta no cambia de planta al localizarlo. Ya pasaba en AL-04.
6. **Umbrales.** Son de ArchLang y sin norma citada. Los sustituirán el perfil España (AL-10) y los decretos autonómicos (AL-11).

**Siguiente corte propuesto:** AL-09 (umbrales del perfil y fuentes), cuando el propietario lo autorice. AL-06 a AL-08 siguen identificados.
