# Recorridos · pasos y resultados esperados

**A** = automatizado en `scripts/qa/examen-cinco/ensayo.cjs`, que ya se ensayó en `0cb5c683`.
**M** = paso del examen grabado, a ejecutar a mano o con Playwright sobre la candidata del piloto.

Con cada paso, el resultado se compara con la **ficha independiente** del caso ([`fichas/`](fichas/)), no con otro módulo de RUBIK. Si dos módulos coinciden en un error, el paso sigue fallado.

## Común a los cinco casos

| # | Tipo | Paso | Resultado esperado |
|---|---|---|---|
| 1 | A | Comprobar la huella SHA-256 de la entrada | Igual a la de `referencia.json` |
| 2 | A | Fijar el perfil de la [matriz](MATRIZ.md); abrir RUBIK; **Proyecto → Abrir archivo** con la entrada | Se crea un proyecto nuevo en la biblioteca y queda activo |
| 3 | A | Plano 2D: leer el rótulo de cada estancia | Superficie igual a la de la ficha (±0,01 m²; E2 ±0,05 m²); ninguna estancia que no esté en la ficha; ningún texto chino |
| 4 | A | **Analizar** | Superficie útil igual a la de la ficha. Escala rotulada según su confianza: «orientativa» si es estimada o está pendiente; «confirmada» solo si es real. Norte solo si existe. Horas de sol solo con ubicación **y** norte |
| 5 | A | **Escena 3D** → Navegación → «Ir a una estancia…» | Abre sin errores y cada estancia de la ficha está en la lista |
| 6 | A | **Guardar y reabrir**: recargar la página | Mismo proyecto activo y datos idénticos byte a byte; en E4, misma planta activa |
| 7 | A | **Proyecto → Descargar JSON** | El archivo es igual a lo que hay en pantalla. Conserva la geometría, la escala y el emplazamiento de la entrada (trazabilidad). Su nombre es `*.json` |
| 8 | A | **Entregar → Archivo para el cliente → Descargar**; abrirlo **sin red** en un teléfono o perfil limpio | Abre sin peticiones ni errores. Muestra nombre y superficie útil; no incluye el proyecto editable; no muestra chino ni coordenadas inventadas |
| 9 | A | **Presupuestar → Editar presupuesto → Exportar BC3**; abrirlo con un lector FIEBDC-3 | Se lee; partidas con cantidades del proyecto; E3 incluye la demolición |
| 10 | A | Durante todo el recorrido | Consola sin errores; ninguna petición a terceros |
| 11 | M | **Editar**: mover un muro, añadir una puerta y una estancia; **deshacer** y **rehacer**; volver al estado de la ficha | Deshacer devuelve exactamente al estado anterior; nada cambia en silencio |
| 12 | M | **Presentar vivienda**: recorrido completo en escritorio y en móvil; salir con Atrás y con Escape | Sin doble mapa; foco y desplazamiento devueltos al punto de partida |
| 13 | M | **Entregar → Render por estancia**: capturar una estancia y descargar el PNG y la vista limpia | Los PNG se abren; el nombre de la estancia es el de la ficha; la revisión es la del proyecto. La imagen con IA **no se envía**: proveedor simulado |
| 14 | M | **Entregar → Vídeo**: grabar y descargar el MP4 | Se decodifica completo (ffprobe/ffmpeg); estancias y nombres de la ficha |
| 15 | M | **Presupuestar → Cronograma**, si el perfil lo usa | Las tareas citan partidas reales; ninguna partida sin cantidad inventada |
| 16 | M | Cambiar a **EN** y repetir 3, 4 y 8 | Mismos números; ningún texto chino |
| 17 | M | Grabar los pasos 2–16 en un único vídeo por caso, sobre el SHA elegido | Cinco vídeos ligados a un SHA único |

## Lo propio de cada caso

### E1 · Planta regular · [ficha](fichas/E1-planta-regular.md)

- **4.** 56,10 m². Escala estimada 1:50 → «Medidas orientativas». Norte a 0°. Hay ubicación, así que aparece la tabla de horas de sol.
- **8.** El archivo del cliente dice 56,10 m².
- **13.** Si el perfil es interiorismo: Salón y Dormitorio, con sus nombres.

### E2 · Planta irregular girada · [ficha](fichas/E2-planta-irregular.md)

- **3.** Once estancias que computan, ±0,05 m², pese a los lados oblicuos y al dormitorio principal cóncavo. Los dos miradores no computan; pueden no tener rótulo.
- **4.** 84,09 m² (la suma de los redondeos por estancia da 84,08). Norte a 120°. Sin ubicación: **sin horas de sol**.
- **5.** El dormitorio principal conserva su forma cóncava en 3D.

### E3 · Reforma parcial · [ficha](fichas/E3-reforma-parcial.md)

- **3.** Dormitorio 9,60 m² y vestidor 4,00 m².
- **4.** 55,70 m².
- **5.** El muro Salón–Cocina, derribado, no se levanta en 3D ni bloquea el paseo.
- **9.** El BC3 incluye la partida de demolición. Tabiquería nueva: 9,33 m² netos (4,00 × 2,70 m menos la puerta de 0,70 × 2,10 m).

### E4 · Dos plantas · [ficha](fichas/E4-varias-plantas.md)

- **3.** Por planta:
  - planta baja: Cocina 9,60 m² y Estar 7,20 m², escala confirmada;
  - planta primera: Dormitorio 10,56 m², escala estimada 1:100.
- **4.** Edificio: 27,36 m².
- **5.** La escalera de 14 contrahuellas conecta las dos plantas.
- **6.** Reabre en la planta que estaba activa.
- **7.** Se descarga el **edificio** completo: igual a `building.json` de la entrada, salvo dónde guarda el navegador las imágenes. El archivo debe llamarse `*.json` ([EX-02](INCIDENCIAS.md#ex-02)).
- **8.** El archivo del cliente lleva el nombre del edificio y las dos plantas.

### E5 · Datos incompletos · [ficha](fichas/E5-datos-incompletos.md)

- **3.** Estancia principal y Habitación, con los valores de la ficha.
- **4.** Escala pendiente de calibrar → «orientativas». Sin norte, sin ubicación, sin horas de sol.
- **8.** El archivo del cliente no muestra norte ni coordenadas. Las medidas se declaran orientativas.
- **M.** Los avisos indican lo que falta y no bloquean el guardado.

## Criterio de aceptación

Cada caso queda **aprobado**, **fallido** o **pendiente**. No se aprueba si hay:

- discrepancias de datos sin resolver;
- controles rotos;
- archivos corruptos;
- formatos anunciados sin verificar.

Los fallos menores se registran en [`INCIDENCIAS.md`](INCIDENCIAS.md) con su estado; no se silencian.
