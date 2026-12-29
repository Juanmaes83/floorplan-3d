# Unión de las piedras de Pascal: `claude/integracion-piedras` + `claude/tanda1-produccion`

> **Actualización del 29/12/2026** · Punto de entrada vigente: [HANDOFF-2026-12-29](HANDOFF-2026-12-29.md). La PR 385 (H-15 estancias, H-19, H-20, H-22 y H-23) está fusionada aquí desde el 29/12.


23/12/2026. Rama `claude/union-piedras-tanda1`. Las dos ramas de origen, la candidata y la rama protegida no se han tocado. Sin PR, fusión ni despliegue.

## El problema
Dos sesiones conectaron a la vez PSC-05, PSC-36, PSC-50 y PSC-78, una sobre la candidata (`0519744d`) y otra sobre `master` (`0b4f8252`). Cada una guardaba las marcas de carpintería en un sitio y no leía las de la otra. Al juntarlas habría dos cuadros y dos comprobaciones del plano.

## Cómo queda

| Tema | Resultado |
|---|---|
| Base | La rama de piedras, que ya contiene la candidata y las correcciones de teléfono |
| Contrato | FloorPlanProjectV1 1.13.0, decidido por el propietario en la tanda 1. Un proyecto solo sube de versión al fijar marcas |
| Cuadro de carpintería | Uno. Se abre desde Archivo y desde Analizar › Cantidades. Un solo cálculo: `carpentry-schedule-core.js`; `carpentry-levels-core.js` junta las plantas |
| Marcas | «Fijar marcas» escribe, en un paso de deshacer, la marca en cada hueco (`mark`) y el registro de las dos series (`x-rubik-carpentry`); además guarda el mapa del expediente. La lámina las dibuja |
| Marcas ya fijadas | Se leen las de las dos versiones y conservan su número. Si el hueco y el registro discrepan, manda el hueco y se avisa |
| Accesos | «Verificar proyecto» usa el cálculo de «Comprobar el plano» (`plan-rules-circulation.js`), que ya reconocía la planta abierta. No pueden contradecirse |
| «Verificar proyecto» y «Comprobar el plano» | Se quedan los dos, con papeles distintos: informe general con lo que no se ha comprobado, y revisión sobre el plano con «Ver en el plano» |
| Lista de materiales | La de la tanda 1, por estancia y con CSV. El peto cuenta en ella, en `rubik-materiales.json` y en el moodboard |
| Seguridad de `api/` | La de la tanda 1: una regla de mismo sitio y freno por cliente |

## Qué se ha dejado fuera
- El diálogo de carpintería de la tanda 1. Todo lo que hacía está en el que queda.
- Su cálculo propio de accesos.
- `.github/workflows/tanda1-produccion.yml`, por la política de costes. Sus pruebas siguen en la batería: la de navegador se ha añadido a `regression-partitions.json`.

## Límites
- En un edificio, «Fijar marcas» escribe las marcas en los huecos de la planta abierta. Las demás conservan su número, pero su lámina no las dibuja hasta fijarlas en ellas; el cuadro lo dice.
- Un hueco al que se le cambia la medida después de fijar recibe marca nueva en el cuadro; la lámina enseña la anterior hasta volver a fijar. El cuadro lo avisa.
- Las versiones de RUBIK anteriores a esta no leen las marcas de los huecos.
- Los textos de «Verificar proyecto» y las partidas de «Lista de materiales» están en español; en inglés la interfaz lo avisa.

## Pruebas
Regresión repartida entre dos ventanas (`tools/mod-qa/reparto/`), sobre `4a2c1f0f`:

| Mitad | Archivos | Resultado |
|---|---|---|
| Ventana 1 | 392 | 388 a la primera. Tres del servidor MCP pasan tras instalar sus dependencias. `ferrow-render-capitulos` agotó el tiempo con la máquina cargada y pasa a solas |
| Ventana 2 | 145 | 144. Falla `ent-qa-paleta-fachada`, también a solas. Detalle en la rama `claude/apoyo-regresion-union`, commit `81b02bf6c5baf5655d75d3021b5d474a837db7d8` |

Corregido después:
- **`ent-qa-paleta-fachada`:** la regla de mismo sitio rechazaba `http` en `*.localhost`. Se admite, porque siempre es el propio equipo; `localhost.ejemplo.com` y similares siguen rechazados. En Vercel no afectaba, porque se sirve por https.
- **Lámina:** las marcas no pisan nombres, cotas ni el rótulo de entrada.
- **Paseo en horizontal:** ver `CIERRE-19-REMOTO.md`.
- **Carga:** asomaba un instante la cabecera anterior; ahora la interfaz se enseña ya montada (`index.html`, con salida de seguridad a los 4 s).

Repetición de la mitad de la ventana 1 sobre `16ebedba`: 392 archivos; 391 pasan a la primera. `pelicula-generar.browser` falló en la tanda y en una repetición con la máquina cargada: la película simulada dura 6 s y la recarga tardó más. Con la máquina libre pasa 5 de 5, sin tocar la prueba. La mitad de la ventana 2 no se ha repetido sobre `16ebedba`.

## Correcciones tras preparar Casa Almendro (23/12/2026)

| Problema | Causa | Solución | Archivo |
|---|---|---|---|
| Un DXF hecho fuera de Rubik perdía ventanas y estancias | Las caras de cada muro se emparejaban con las del vecino; las ventanas dibujadas con líneas se ignoraban; dos trozos de muro se unían saltándose otro intermedio | Si cada tramo es un rectángulo cerrado se lee tal cual; las líneas de una capa de ventanas marcan ventana; no se une a través de muro macizo | `js/plan-intake.js` |
| «Sin puerta de entrada» en la planta alta | Se verificaba la planta sin saber que pertenece a un edificio | Se pasa el edificio y se cuenta la escalera | `js/project-verify-core.js`, `js/project-documents-ui.js` |
| «Contorno lejos de los muros» en estancias en L | En una esquina entrante la distancia al eje es la diagonal del grosor | Se admite esa diagonal solo donde dos muros se tocan | `js/tracing-core.js` |

Prueba nueva: `tests/examen-almendro-correcciones.test.cjs`. La regresión repartida corresponde a `16ebedba`, **antes** de estas correcciones; sobre ellas solo se han pasado las pruebas relacionadas.

## Fallos menores cerrados (23/12/2026)

| Problema | Solución | Archivo |
|---|---|---|
| Renombrar el proyecto abierto vaciaba deshacer y rehacer (QA-08) | Renombrar ya no es cambiar de proyecto; el historial se conserva y no devuelve el nombre viejo. En un edificio, los historiales por planta también se conservan | `index.html` |
| El selector de marca dejaba una escucha por visita (QA-01) | Los selectores que ya no están en la página dejan de escuchar | `js/brand-ui.js` |
| «Contorno lejos de los muros» en porche, patio, terraza y balcón | No se exige muro en estancias exteriores | `js/tracing-core.js` |
| Hoja con solo el aviso legal en el PDF económico (QA-06) | El aviso se lleva consigo el bloque anterior. De 42 longitudes probadas, los casos bajan de 3 a 1: queda cuando el último capítulo llena la hoja justa | `css/economic-dossier.css` |

También se incorporan H-02 a H-05 del examen y se cierra H-01: ver `casa-almendro/ARREGLOS-EXAMEN.md`.

Pruebas: `tests/cierre-menores.browser.test.cjs` (dos de las tres fallan con el código anterior) y `tests/examen-almendro-correcciones.test.cjs`. La regresión completa sobre este código se anota aquí al terminar.

Sigue abierto: los hallazgos de «Verificar» y la lista de materiales están solo en español; el mismo proyecto en dos pestañas no se fusiona.

### Regresión sobre este código (primera pasada terminada)

- `933ee973`: 347 archivos hechos antes de llegar al límite de dos horas por tarea. 342 pasan a la primera.
  - `browser-test-coverage`: faltaba apuntar pruebas nuevas en el reparto. Corregido.
  - `c1-video-cinematografico`, `c2-render-estancia` y `ferrow-render-capitulos`: agotaron su tiempo con la máquina cargada. Repetidas a solas sobre `b9423a52`, pasan.
  - `browser.test.cjs`, «touch 2D/3D 844x390»: **sigue en rojo a solas**. La prueba espera 300 ms tras girar la pantalla. Medido con dibujo por software, el ajuste tarda de 112 a 534 ms en `16ebedba` y de 98 a 530 ms en `b9423a52`: no ha empeorado y la vista siempre acaba bien. La prueba no se ha tocado. Falta verlo en un equipo con tarjeta gráfica.
- `b9423a52`: los 195 archivos restantes, todos en verde. En total, 540 de 541 archivos (repartidos entre los dos commits) y uno intermitente, el del giro.
- `b00c90d0`: la prueba del giro, sola y con la máquina libre, pasa 4 de 4 veces. Depende de la carga; queda verla en un teléfono real.
- **Regresión completa sobre `a361235b` / `0075ed2d`** (el segundo solo cambia una prueba y este documento): **541 de 541 archivos en verde**. 537 a la primera, con tres a la vez, y 4 al repetirlos:
  - `examen-almendro-arreglos`: la prueba de H-14 usaba `jszip`, que no está en una copia limpia. Ahora usa el empaquetador ZIP del producto, con las mismas comprobaciones. 11 de 11.
  - `ferrow-render-capitulos` (agotó su tiempo grabando vídeo), `gesture-lab` (dos pruebas con tiempos medidos) y `pelicula-generar` (la película acabó antes de lo que la prueba espera): pasan a solas, sin cambiar nada.
  - La prueba del giro del teléfono (`browser.test.cjs`) pasa esta vez dentro de la regresión. Queda verla en un teléfono real.
  - 4 pruebas sueltas no se han ejecutado, porque se saltan solas: «interoperabilidad: XSD oficial de Microsoft Project y relectura con MPXJ (GanttProject) idéntica —  MSPDI_XSD y MSPDI_MPXJ_CLASSPATH no definidos: verificación externa no ejecutada aquí»; «LIVE (optional, FT3D8_M1_LIVE=1) · real official request from Chromium, outcome recorded —»; «Blender rejects corrupt package before scene import/save —»; «offline pilot end to end in Blender (anchors only) —  set BPY_PYTHON to a Python with bpy 5.2».
  - Solo Chromium, sin tarjeta gráfica. Firefox y WebKit no se han repetido sobre este código.
- Si el examen trae más cambios de código, se repetirá sobre el commit final.

## PR 385 y evidencias (29/12/2026)
- Fusionada por Juanma en `6cf80ef9`. Detalle y pruebas en `casa-almendro/CANDIDATA-ARREGLOS-SOBRE-UNION.md`.
- Después, `664d2a96` añade 107 evidencias QA locales del 23/12, sin cambiar código. Prueba del examen sobre ese commit: 22 de 22.
- Responde a la ventana 2 sobre H-10: al importar un IFC de RUBIK, un nombre de planta en chino se sustituye por la cota. Queda abierto que `js/building-ui.js` pinta los nombres de planta sin `nm()`; ver el handoff.
