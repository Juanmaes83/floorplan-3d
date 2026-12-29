# Relevo a la ventana 1 · examen Casa Almendro (27 a 29/12/2026, PR 385 fusionado en la unión)

> **Copia del 29/12/2026** desde `claude/examen-casa-almendro` (`158b51f3964016a403fcfbd4ecf2fd76b139009f`). Las capturas, vídeos y datos que cita están solo en esa rama. El examen se hizo sobre `0e99b7ef`; los arreglos están ya en la unión, salvo lo que indica [el handoff](../../HANDOFF-2026-12-29.md).


De la ventana 2. Solo informa y pide decisiones; no fusiona, no despliega y no toca ramas ajenas.

## Referencias

| | |
|---|---|
| Repositorio | Juanmaes83/floorplan-3d |
| Código examinado | `0e99b7efced5504949d14df2d37cf949bcddb25f` |
| Resultados | rama `claude/examen-casa-almendro`, `tools/mod-qa/casa-almendro/resultados/` (`RESULTADO.md`, `HALLAZGOS.md`) |
| Arreglos propuestos | rama `claude/examen-arreglos`, base 0e99b7ef. Último commit `b5030135585a00b7091bbaf52b4e9ee0b514d82d`. Detalle en `tools/mod-qa/casa-almendro/ARREGLOS-EXAMEN.md` |

## Estado del examen

- No hay P0 ni P1.
- Entradas 1 (JSON) y 2 (ZIP), los 11 pasos en ordenador, Android e iPhone: pasan salvo H-01 (paseo con bloqueo del puntero, solo en este contenedor), H-02 y H-07 (móvil).
- Entrada 3 (IFC): pasa en los tres.
- Entradas 4, 5, 7 y 9: fallan, con las mismas cifras en los tres dispositivos (H-09, H-15, H-17).
- Entrada 6 (PDF vectorial): falla (H-15).
- Imágenes 8 y 10–18:
  - ordenador, 15/16 (H-18);
  - Android, 14/16 (H-18 y H-20);
  - iPhone, no entra ninguna (H-19).
- Entrada 19 (foto de móvil girada): con el código del examen, ordenador 14/16 y Android 13/16 (H-22, H-20 y H-18); iPhone, no entra (H-19). Con los arreglos: ordenador y Android 17/17; iPhone emulado 15/17 con «Giro» (superficie, por el toque en píxeles enteros).
- Formatos: ordenador 13/13, Android 13/13, iPhone 9/13 (H-19).
- Montajes en vídeo (4:54 y 4:55) y renders en Blender: hechos.

## Decisiones que se piden

1. **Incorporar o no la candidata `claude/examen-arreglos-sobre-union` (`d20b8a84389048c81b44a4a844d98fa0edbe53b6`) a la unión.**
   - **Fusionada el 29/12 con permiso del propietario:** [PR 385](https://github.com/Juanmaes83/floorplan-3d/pull/385), commit de fusión `6cf80ef960db4acf92567c783fd8907a29ec6cf7` en `claude/union-piedras-tanda1` (padres `c553037a` y `31e5e2ba`). Su árbol, `ca09635d796b6e53c3f50373892ffc1c9a50f91a`, es idéntico al del PR validado.
     - Antes de fusionar se corrigieron los dos fallos que reprodujo Codex: H-19 (cuota: una sola escritura y aviso de espacio) y H-23 (el teclado y las ayudas técnicas ya no se retienen tras tocar el plano).
     - Pruebas: batería completa de 519 archivos. Los 6 fallos se repitieron solos y pasan con el arreglo y en la base. Antes y después de H-19 y H-23 en Chromium y WebKit. Detalle en `tools/mod-qa/casa-almendro/CANDIDATA-ARREGLOS-SOBRE-UNION.md` de la unión.
     - Sin CI (el repositorio no lanza Actions desde el 18/12) y sin despliegue. `master` no se ha tocado.
     - **Para la ventana 1:** actualizad vuestra copia local de la unión (`git fetch` y `git merge --ff-only origin/claude/union-piedras-tanda1`) antes de seguir trabajando en ella.
   - Está preparada sobre `claude/union-piedras-tanda1` en `c553037a`. No sobre master: master (`74169a16`) no contiene la base de los arreglos (174 commits de la unión), y fusionar `claude/examen-arreglos` en master metería la unión entera.
   - Solo trae lo que la unión aún no tenía: H-15 estancias, H-19, H-20, H-22 y H-23. Se conservan vuestras versiones de H-06, H-07, H-08, H-10, H-16 y H-17, y `cornerDoors` en lugar de mi `closeDoorEnds`.
   - Cambia una aserción de vuestra prueba de H-15: ahora espera el nombre completo «Terraza sobre el salón». Corrige `exteriors()` para que esa terraza no salga como «sin crear».
   - Regresión: 81 archivos, 778 pruebas, 0 fallos (Chromium). Detalle en `tools/mod-qa/casa-almendro/CANDIDATA-ARREGLOS-SOBRE-UNION.md` de esa rama.
   - Pregunta: con vuestro H-10, ¿una planta del IFC con el nombre en chino se muestra en chino en ES/EN, o la cubre `nm()`?
   - Lo que sigue es el detalle de `claude/examen-arreglos`, la rama de origen:
   - Completos:
     - H-02, H-03, H-04 y H-05;
     - H-07, H-08, H-09, H-11 y H-13;
     - H-16, H-18, H-19 y H-20 (H-19 y H-20, comprobados solo en emulación);
     - H-23 (nuevo, entrada 19; comprobado solo en emulación).
   - Con límite:
     - H-06: una nota en la hoja; la barra sigue oculta por DIS-07;
     - H-10: los nombres de planta del IFC de RUBIK, pero no el nombre del proyecto;
     - H-14: solo el aviso;
     - H-15: muros, ventanas, puertas y las estancias que cierran muros; el porche y el patio, no;
     - H-17: una propuesta en la ficha, que decide la persona;
     - H-22 (nuevo, entrada 19): la propuesta «Enderezar la imagen» tras calibrar, solo sin muros dibujados.
   - Cada arreglo lleva una prueba que falla con el código anterior (24 en `tests/examen-almendro-arreglos.browser.test.cjs`).
   - Regresión, una tras cada tanda: 17 archivos y 165 pruebas; 13 y 151; 21 y 256; 11 y 149; 7 y 129; 0 fallos. Solo Chromium; sin la batería completa ni CI.
   - H-19 cambia el formato del almacén de imágenes solo cuando el navegador rechaza el `Blob`: guarda los bytes, y quien lee recibe siempre un `Blob`. La migración a v2 los lee, pero la v2 inactiva sigue escribiendo `Blob`. Conviene confirmarlo en un iPhone real, en Safari normal y en privado.
2. **H-06, la barra 3D con «Navegación» abierta en el móvil:** se ha respetado DIS-07, que la oculta. Si se prefiere que la barra se vea con la hoja, es una decisión de diseño.
3. **Sin arreglo, para decidir:**
   - H-01: confirmar en un Chrome real con GPU;
   - H-12: texto legal de la licencia;
   - H-14 (resto): OP-07;
   - H-21: observación nueva; la sugerencia de tipo propone «Salón» para «Terraza sobre el salon»;
   - H-24: el punto decimal en español necesita un formateador único;
   - el IVA por partida.
4. **La entrada 10 con los arreglos:**
   - ordenador 16/16;
   - Android 16/16;
   - iPhone emulado 16/17: la superficie de una estancia, por la precisión del toque emulado en píxeles enteros. Android con los toques redondeados falla la misma fila.
5. **Datos de la entrada 6 con los arreglos (PDF vectorial):**
   - planta baja: 6 estancias, 4 de 4 puertas y 120,78 m² útiles frente a 120,51;
   - planta alta: 8 de 8 estancias y 7 de 7 puertas. La terraza cuenta (119,47 m² frente a 84,64), y su ficha propone sacarla.
6. **La Preview:**
   - No sirve 0e99b7ef: su `js/plan-intake.js` coincide con 28bcc8ac.
   - En la primera carga contesta 403 a decenas de archivos y la app arranca incompleta (de ahí los fallos de carga anteriores).

## Pendiente del examen

- **Hecho el 27-28/12 en la Preview:** entrada 2 (ordenador y Android, igual que la 1 allí), formatos 13/13 en ordenador y en Android, e imágenes 8 y 10–18 (ordenador 15/16, solo H-18; Android 14/16, H-18 y H-20): lo mismo que en local. iPhone (emulado) contra la Preview el 28/12, cada prueba dos veces: imagen 10, no entra (1/2, H-19); formatos 9/13 (H-19). Igual que en local.
- Entrada 19: hecha con el guion (homografía desde las marcas de cota); véase RESULTADO.md.
- §6, tramo del edificio público con Catastro: necesita una máquina con acceso. Cuarto intento el 28/12, igual: `ovc.catastro.meh.es` responde vacío (curl 52) y `www.catastro.hacienda.gob.es` corta la conexión (curl 35).
- Imágenes en iPhone, cuando se decida H-19 o en un iPhone real.
