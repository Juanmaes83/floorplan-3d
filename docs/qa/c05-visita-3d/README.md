# C-05 · Visita 3D del cliente

**Rama:** `claude/c05-visita-3d`. **Base:** master `6f1794dd59d454bc89887b2e14e34d4fc8f232ef` (C-03 y C-04 integrados).

**Objetivo:** Entregar → «Revisar como cliente» → «Explorar la vivienda». El cliente entra, se orienta, cruza una puerta y sale, y recupera el contexto anterior. La visita tiene un solo sistema de recorrido y cámara, un plano y una salida visible. El recorrido del editor conserva su entrada, sus controles y su retorno.

## Inventario por capacidad y decisión

| Capacidad | master `6f1794dd` | §5.1 `claude/ux-visita-3d` `e20644b9` | NAV-3D `claude/nav3d-waypoint` `a1a50b77` | C-05 |
|---|---|---|---|---|
| Escritorio: cursor libre al entrar; mirada con el ratón voluntaria | Sin aviso de cómo pausar | «Activar mirada con el ratón»; capturado, «Esc · Pausar y mostrar controles» | Sin cambios | **Se recupera §5.1** |
| Escritorio: Esc pausa; botones al primer clic; reanudar conserva la cámara; clic fuera no recaptura | Tras Esc, cualquier clic sobre la capa del recorrido recaptura el ratón | «Recorrido en pausa», barra usable, «Reanudar recorrido» | Sin cambios | **Se recupera §5.1** |
| Un solo plano | Dos planos posibles (`#deliveryMap` y `#nav3dMap`) | Conserva `#deliveryMap` y oculta `#nav3dMap` | Conserva `#nav3dMap` y quita `#deliveryMap` | **Se recupera §5.1** (aprobado sobre `8136afe0`) |
| Controles del editor fuera de la visita | Visibles (`#mobileDock`, `#nav3d`, bibliotecas) | Ocultos | Ocultos | **Se recupera §5.1** |
| Una salida visible en el teléfono | Dos: «Salir de la visita» y «Salir del recorrido» | Dos | Una | **C-05**: solo «Salir de la visita» |
| Asistente sobre la escena en el teléfono | Visible, junto al joystick | Visible | Visible | **C-05**: oculto en pantalla táctil; en escritorio sigue con su espacio propio (§5.1) |
| Joystick: avance corto, giro y parada | El eje lateral desplaza de lado; girar exige un segundo dedo; respuesta lineal, zona muerta 0,05 | Igual que master | Igual que master | **C-05**: arriba y abajo avanzan, a los lados gira; zona muerta 0,18 por eje y curva cuadrática |
| Ayuda del joystick en vertical | Bajo el plano, ilegible | Igual | Igual | **C-05**: abajo a la derecha, junto al joystick |
| Pantalla completa en el teléfono | No | No | No | **C-05**: al entrar en la visita, cuando el navegador lo permite; se sale al volver a la portada |
| Atrás por niveles | Sin nivel propio: Atrás no vuelve a la portada de la visita | Igual | Igual | **C-05**: una capa abierta se cierra primero; después vuelve a la portada con la misma revisión; «Explorar la vivienda» retoma en el mismo punto |
| Destinos (Waypoint), ruta desde la posición actual, ruta imposible | No | No | Sí | **Pendiente (fase 2)** |

**Por qué los destinos de NAV-3D quedan pendientes** (comprobable):
1. La fase 1 consolida lo terminado y no añade funciones; los destinos son una función nueva.
2. NAV-3D no tiene aprobación del propietario. §5.1 sí la tiene, sobre `8136afe0`.
3. Las dos ramas resuelven el plano único al revés: §5.1 conserva `#deliveryMap` y NAV-3D lo quita. `git merge-tree` de NAV-3D sobre esta rama da conflicto en `css/delivery-client.css`.
4. Su propia regresión sobre `fb89283d` documenta 18/19 (el fallo R2 P16 viene de master) y pide auditoría a Codex.

El encargo los declara opcionales. Si se recuperan en fase 2, el contrato está en `docs/nav3d/NAV-3D-WAYPOINT-UX-MOVIL.md` de esa rama: la ruta parte de la posición actual, se limpia al salir, distingue caminar de saltar y avisa de una ruta imposible.

## Qué cambia

- **Composición:** `e59084f1` fusiona §5.1 (`e20644b9`) sobre master `6f1794dd`, sin conflictos.
- **Joystick** (`index.html`, `walkIntent`/`stepWalk`):
  - Arriba y abajo avanzan o retroceden; a los lados gira (unos 80°/s al tope).
  - Zona muerta por eje de 0,18: un desvío del pulgar no mueve ni gira.
  - Curva cuadrática: con poco recorrido el paso es lento y el giro fino.
  - El teclado de escritorio no cambia. El joystick del recorrido del editor gana el mismo giro; su entrada, sus controles y su salida no cambian.
- **Ayuda:** dice «Joystick: arriba y abajo para avanzar, a los lados para girar». En inglés tiene su texto; en chino, el suyo.
- **Tarjeta de entrada táctil del cliente:** nombra su salida real, «Salir de la visita», que vuelve a la portada. Antes nombraba «Salir del recorrido», el botón del editor, que en la visita ya no está.
- **Inmersión en el teléfono** (`css/delivery-client.css`, `js/delivery-client.js`):
  - Una sola salida: «Salir de la visita».
  - Sin el Asistente sobre la escena.
  - La ayuda del joystick ya no queda bajo el plano.
  - Pantalla completa al entrar, si el navegador lo permite. Si no, la visita funciona igual.
- **Atrás por niveles** (`js/delivery-client.js`):
  - Entrar en la visita añade una entrada al historial.
  - Una capa abierta se cierra primero, con la petición de cierre del navegador: Atrás en Android y Escape. En Safari, Atrás con una capa abierta la cierra y repone la entrada.
  - Sin capas, Atrás vuelve a la portada de la visita con la misma revisión y sale de pantalla completa.
  - «Explorar la vivienda» retoma la visita en el mismo punto y con la misma orientación, si la revisión no ha cambiado (`View3D.setWalkPose`, que nunca cambia la geometría).
- **Pruebas en CI:** `tests/c05-visita-movil.browser.test.cjs` (nueva) y `tests/visita-3d-controles.browser.test.cjs` (de §5.1) van en su propio shard, `visita-3d`, de la partición `historical` de `tests/regression-partitions.json`. Corren en cada PR, en paralelo y sin bloquear, con su clasificación.
  - **Por qué no son bloqueantes:** la partición bloqueante (`contract`, límite de 45 min) ya rondaba 42-43 min antes de C-05, según las ejecuciones de C-03, C-04 y del documento maestro. Al añadirlas se canceló por tiempo en `0e1cb994`.
  - **No se tocan los workflows:** un trabajo propio no vale, porque el guarda `scripts/ci/prove-workflows.py` rechaza cambios en sus trabajos.
  - **Para hacerlas bloqueantes:** hay que ampliar el límite de `contract` o crear un trabajo propio. Es un cambio de workflow pendiente de decisión del propietario.

## Evidencia

**Vídeos del recorrido continuo** (Playwright + Chromium). Se regeneran con [`herramientas/grabar-visita.cjs`](herramientas/grabar-visita.cjs), que graba en WebM; aquí van convertidos a MP4 H.264 para abrirlos en el móvil. Pasos y segundos en [`video/capitulos.json`](video/capitulos.json):
- [`video/movil-390x844.mp4`](video/movil-390x844.mp4), 60 s:
  1. Entregar → «Revisar como cliente» → portada → «Explorar la vivienda».
  2. Joystick: avance corto, giro a cada lado, soltar y cancelar.
  3. Delante de una puerta y cruzarla con el joystick.
  4. Plano.
  5. Capa abierta y Escape.
  6. Atrás → portada → retomar en el mismo punto → salir.
- [`video/escritorio-1440x900.mp4`](video/escritorio-1440x900.mp4), 48 s:
  1. Cursor libre → mirada con el ratón → caminar.
  2. Esc → clic fuera (sigue en pausa) → plano al primer clic.
  3. Reanudar con el mismo encuadre → salir.

La colocación delante de la puerta es programática (`setWalkPose`) para que el cruce sea reproducible. El cruce se hace solo con el joystick.

**Capturas.** Antes (§5.1 sobre master): [`antes/4-movil.png`](antes/4-movil.png), con dos salidas, el Asistente y la ayuda bajo el plano. Después:

| | |
|---|---|
| [`c05-390x844-1-visita.png`](despues/c05-390x844-1-visita.png) | Vertical: una salida, un plano, la ayuda visible y nada del editor |
| [`c05-390x844-2-tras-moverse.png`](despues/c05-390x844-2-tras-moverse.png) | Tras avance corto, giro, soltar, cancelar y pausar |
| [`c05-390x844-3-ante-la-puerta.png`](despues/c05-390x844-3-ante-la-puerta.png) · [`-4-puerta-cruzada.png`](despues/c05-390x844-4-puerta-cruzada.png) | Antes y después de cruzar la puerta |
| [`c05-390x844-5-atras-portada.png`](despues/c05-390x844-5-atras-portada.png) | Atrás: portada con la misma versión entregada |
| [`c05-844x390-1-visita.png`](despues/c05-844x390-1-visita.png) · [`-2-tras-moverse.png`](despues/c05-844x390-2-tras-moverse.png) | Horizontal |

Todas revisadas: sin texto en chino.

## Pruebas

Local, Chromium headless, sobre esta rama (`CHROME` del entorno, `THREE_LOCAL_DIR` con el 3D local), una suite cada vez:

| Suite | Resultado |
|---|---|
| `c05-visita-movil` (nueva; CI: shard `visita-3d`) | **4/4** |
| `visita-3d-controles` (§5.1; CI: shard `visita-3d`) | 5/5 |
| `walk-controls` | 8/8 (ver nota) |
| `walk` | 2/2 |
| `nav3d` | 6/6 |
| `ent01-preview` | 3/3 |
| `delivery-3d-link` | 1/1 |
| `no-chinese-display` | 7/7 |
| `integration-v1` | 3/3 |
| `e2-comparativas` | 14/14 |
| `client-share` | 2/2 |
| `territory-integration` | 3/3 |
| `presentation` | 58/59 |
| Guarda de cobertura (`check-browser-test-coverage`) | 0 sin cubrir |

- **`presentation`:** el único fallo es `R2 P16 long HTML-like room name … 1440x900`. Es el defecto previo de master que ya documentan §5.1 y NAV-3D: la última parada sobresale 12 px de la tarjeta. Es ajeno a este corte.
- **`walk-controls`:** daba 6/8 sobre §5.1 sola (`e20644b9`), con los mismos dos fallos que en esta rama. Sus aserciones seguían esperando el comportamiento anterior a §5.1:
  - reanudar pulsando en cualquier punto de la capa;
  - el botón «Empezar el recorrido» en escritorio.
  Se han alineado con §5.1 aprobado: se reanuda con «Reanudar recorrido» y el botón de escritorio es «Activar mirada con el ratón». No se ha quitado ninguna comprobación.
- **Disco lleno:** una primera tanda falló porque el disco del entorno se llenó: el navegador se cerraba en segundos y apareció «FloorPlanPackage is not defined». Tras liberar espacio, todas las suites se repitieron completas.

## Fallo de CI en `ade32c17`: aviso «Esc · Pausar y mostrar controles»

**Qué falló.** En el shard `historical (visita-3d)` ([log](https://github.com/Juanmaes83/floorplan-3d/actions/runs/46695421561/job/142814424868)), `c05-visita-movil` dio 4/4 y `visita-3d-controles` 4/5. El caso de escritorio 1440×900 falló en la línea 38: el ratón estaba capturado y el texto del aviso era correcto, pero `isVisible()` devolvió `false`. TAP del artefacto: [`aviso-captura/ci-ade32c17-visita-3d-controles.tap`](aviso-captura/ci-ade32c17-visita-3d-controles.tap).

**Reproducción con el Chromium de CI.** Playwright 1.62.1 con `chromium-1234` (Chrome 151.0.7922.34), igual que el workflow, y `RENDER_TIME_SCALE=3`. Se ejecutó 10 veces el caso aislado tal como está en `ade32c17`: falla **3 de 10**, con el mismo error en la misma posición que en CI, `:38:106` y `false !== true`. Ver [`original-ade32c17-10-ejecuciones.txt`](aviso-captura/original-ade32c17-10-ejecuciones.txt) y [`original-ade32c17-fallo-4.log`](aviso-captura/original-ade32c17-fallo-4.log).

**Diagnóstico** con la sonda [`herramientas/sonda-aviso-captura.cjs`](herramientas/sonda-aviso-captura.cjs). La sonda registra `pointerLockElement`, el atributo `hidden` del aviso y su visibilidad real en cada fotograma. Registros: [`sonda-cpu1.json`](aviso-captura/sonda-cpu1.json) y [`sonda-cpu4.json`](aviso-captura/sonda-cpu4.json).
- **La prueba consulta antes de que aparezca el aviso.** Se tomó el estado dentro de la misma condición que espera la prueba (`pointerLockElement` existe), en el instante en que se cumple. En 5 de 6 ejecuciones sin ralentizar, el aviso aún tenía `hidden` y `data-walk-lock` aún no valía `on`.
  - El navegador fija `pointerLockElement` antes de entregar `pointerlockchange`.
  - El manejador `lock` de `PointerLockControls` es el que quita `hidden` al aviso y marca `data-walk-lock`, unos 1,5-2 ms después y en otra tarea.
  - Que la lectura siguiente de Playwright llegue antes o después de ese intervalo depende de la máquina: en CI llegó antes.
- **El aviso no se oculta durante la captura.** Una vez visible, sigue visible en cada fotograma hasta Escape, en 12 de 12 ejecuciones (6 normales y 6 con la CPU ralentizada ×4), con W y ratón en movimiento (15 de 15 muestras en 3 s).
- **Escape funciona.** En las 12 ejecuciones el recorrido queda en pausa («Recorrido en pausa», «Reanudar recorrido»), «Ocultar plano» responde al primer clic, no se recaptura el ratón y la cámara conserva posición y orientación.

**Corrección mínima, solo en la prueba.** El producto se comporta como se pide, así que no cambia. La línea 38 espera lo mismo que ya esperaba el caso de la barra de la misma suite (línea 102): `pointerLockElement` y `data-walk-lock="on"`, que marca el mismo manejador que muestra el aviso. La aserción de visibilidad se mantiene inmediata y estricta. Se añade además que el aviso **siga visible** tras moverse con el ratón capturado.

**Validación con el Chromium de CI:**

| Ejecución | `ade32c17` (antes) | Con la corrección |
|---|---|---|
| Caso de escritorio aislado, 10 veces | 7/10 (3 fallos en `:38:106`) | **10/10** |
| `visita-3d-controles` completa, 3 veces | 4/5 en CI | **5/5, 5/5, 5/5** |
| `c05-visita-movil` completa | 4/4 en CI | **4/4** |

Detalle: [`aviso-captura/correccion-validacion.txt`](aviso-captura/correccion-validacion.txt). El producto no cambia, así que el resto de la evidencia de C-05 (regresión, vídeos, capturas y Preview) sigue siendo válida tal cual.

## Límites

- **Dispositivo físico: NOT_RUN.** No hay teléfono en este entorno. El tacto se simula con eventos táctiles del navegador (CDP) en Chromium. La ergonomía real del pulgar, la pantalla completa y el Atrás del sistema se tienen que comprobar en un móvil (abajo).
- La pantalla completa depende del navegador:
  - Safari en iPhone no la permite para páginas y la visita sigue en la ventana normal. Añadirla a la pantalla de inicio da una experiencia sin barras.
  - Android Chrome sí la permite.
- En Safari, Atrás con una capa abierta cierra la capa y repone la entrada del historial. Chrome omite las entradas creadas sin gesto, así que allí la capa la cierra la petición de cierre del sistema.
- Arrastrar en la pantalla para mirar sigue moviendo también la inclinación, como en master.
- Los destinos de NAV-3D quedan para la fase 2 (ver arriba).

## Prueba en el móvil físico (NOT_RUN): qué tiene que comprobar Juanma

Abrir la Preview del enlace compartido en el teléfono. En el editor: **Entregar** → **Revisar como cliente**, que abre una pestaña → **Explorar la vivienda** → **Empezar**.

1. **Inmersión.** En Android: ¿pasa a pantalla completa sin la barra del navegador? En iPhone: ¿sigue en la ventana normal sin errores? En los dos:
   - ¿hay una sola salida, «Salir de la visita», arriba a la derecha?
   - ¿quedan fuera el Asistente, la barra del editor y los botones de bibliotecas?
2. **Ayuda.** Abajo a la derecha: «Joystick: arriba y abajo para avanzar, a los lados para girar…». ¿Se lee entera?
3. **Avance corto.** Empujar el joystick un poco hacia arriba durante un segundo. ¿Avanza despacio y unos pocos centímetros, sin girar?
4. **Giro.** Empujar a la derecha y luego a la izquierda. ¿Gira sobre sí mismo sin desplazarse? ¿El giro es controlable, ni brusco ni lento?
5. **Parar.** Avanzar y soltar: ¿para en seco? Avanzar y, con el dedo puesto, deslizarlo fuera de la pantalla o recibir una notificación: ¿para?
6. **Puerta.** Acercarse a una puerta, alinearse girando y cruzarla. ¿Se puede sin chocar ni pasarse? ¿El plano muestra la nueva estancia?
7. **Plano.** «Ocultar plano» y «Ver plano». ¿Responden al primer toque? ¿Tapan el joystick o la salida?
8. **Horizontal.** Girar el teléfono y repetir los pasos 3 a 7.
9. **Atrás.**
   - Con la visita abierta, pulsar Atrás del sistema (en Android, el gesto o el botón). ¿Vuelve a la portada de la visita, sale de pantalla completa y muestra la misma «Versión entregada»?
   - Pulsar «Explorar la vivienda». ¿Retoma en el mismo sitio y mirando al mismo lado?
   - Desde la portada, pulsar Atrás otra vez. ¿Se comporta como antes de C-05, sin errores y sin afectar a la pestaña del editor?
10. **Salir.** «Salir de la visita» vuelve a la portada.

Anotar en cada paso: correcto, o qué ocurre (con captura o vídeo de pantalla), modelo del teléfono y navegador.

## Ruta de revisión

1. Leer este documento y ver los dos vídeos.
2. Diff de C-05 sin la composición de §5.1: `git diff e59084f1..<SHA>`. La composición es `git diff 6f1794dd..e59084f1`, que es §5.1 tal cual.
3. En la Preview, escritorio: Entregar → Revisar como cliente → Explorar la vivienda → Activar mirada → Esc → clic fuera → Reanudar → Salir.
4. En el móvil: la lista de arriba.
5. El recorrido del editor no cambia de entrada ni de salida. En Diseñar: 3D → Recorrer → «Salir del recorrido».
