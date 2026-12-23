# Examen Casa Almendro · Hallazgos

Ventana 2. Solo se prueba y se anota; no se cambia código de la aplicación.

**Código probado:** commit `0e99b7efced5504949d14df2d37cf949bcddb25f`. Coincide con `274c487b2558034e446f564358eea828f919c0f6`: la unión solo añadió documentación y el instalador de WebKit. En la rama, todo lo que hay fuera de `tools/` y `vercel.json` es igual a 0e99b7ef.

**Cómo se ejecutó:**
- Servidor local, Chromium con SwiftShader (GL por software) y `LANG=C.UTF-8`.
- Guion: `tools/mod-qa/casa-almendro/examen.cjs`.
- Cada hallazgo se repitió una vez a solas antes de apuntarlo.

**Severidad:** P0 bloquea el uso · P1 grave · P2 importante · P3 menor.

## Resumen

| N.º | Severidad | Formato · dispositivo | Hallazgo |
|---|---|---|---|
| H-01 | P2 (provisional) | JSON · ordenador | El paseo con bloqueo del puntero hace crecer la memoria hasta que la página cae. En este contenedor; sin confirmar en un equipo real |
| H-02 | P2 | JSON · ordenador | «Ver como cliente» da un motivo falso («abre la vista 3D») en un edificio de 2 plantas |
| H-03 | P3 | JSON · ordenador | El CSV del presupuesto escribe cantidades con ruido de coma flotante (`15,886949999999999`) |
| H-04 | P3 | JSON · ordenador | El nombre de los archivos del presupuesto repite la planta: `…-planta-baja-planta-baja.csv` |
| H-05 | P3 | JSON · ordenador | La llegada del paseo a algunas estancias encara una pared a muy corta distancia |

No hay P0 ni P1 confirmados.

---

## H-01 · El paseo con bloqueo del puntero agota la memoria (P2 provisional)

- **Formato y dispositivo:** entrada 1 (JSON), ordenador. Chromium sin ventana, GL por software (SwiftShader).
- **Pasos:**
  1. Subir `casa-almendro.json`.
  2. Abrir «Escena 3D», pulsar «Paseo» y «Empezar». El navegador concede el bloqueo del puntero.
  3. Ir con «Ir a una estancia» a Cocina y comedor, Salón, Baño de invitados…
- **Esperado:** recorrer las 4 estancias de la planta baja y las 3 de la planta alta, y salir del paseo.
- **Real:**
  - Cocina y Salón funcionan.
  - Después la página cae («Target crashed»): el sistema mata el proceso por falta de memoria a unos 13–14 GB.
  - Reproducido 3 veces a solas, con y sin grabación de vídeo. Las mediciones de memoria de abajo se hicieron con la máquina libre.
- **Diagnóstico medido** (scripts en el registro de la sesión):

  | Prueba | Fotogramas | Memoria |
  |---|---|---|
  | Paseo con bloqueo del puntero | ~1 por segundo | Crece unos 25 MB/s en el proceso de la página y también en el del navegador. Proceso de GPU estable (~365 MB) |
  | Órbita con dibujo continuo (arrastrando el ratón) | 183 en 40 s (~4,5/s) | Plana (~324 MB) |
  | El mismo paseo sin bloqueo del puntero (camino del joystick de la app) | — | Plana (~322 MB) |

  - En el paseo con bloqueo, el montículo de JS (~50–60 MB), las geometrías (1384) y las texturas (16) de three.js no cambian. Ni la consola ni la red muestran ninguna avalancha de mensajes o peticiones.
  - El 91,5 % del tiempo de CPU es nativo, `(program)`, no JS.
  - Por tanto, la memoria la dispara el camino con bloqueo del puntero, no el dibujo de la escena.
  - Con la misma regla, el paso 5 sin bloqueo del puntero pasa 12/12, con las dos plantas (`datos/e1-ordenador/p05-sin-bloqueo.json`).
- **Por qué es provisional:** solo se ha visto en Chromium sin ventana y con GL por software. Antes, el proyecto de ejemplo subió a ~7 GB y luego bajó por la recogida de basura: es memoria recuperable que aquí no se recupera a tiempo.
  - Si se reproduce en un Chrome de escritorio real con GPU, pasa a **P1**, porque impide el paseo en ordenador.
  - Si no se reproduce, queda como limitación del entorno de pruebas.
- **Lo que hace falta:** que alguien con un equipo real abra el paseo de Casa Almendro durante 2–3 minutos y mire la memoria de la pestaña en el Administrador de tareas de Chrome.
- **Capturas y vídeo:** `capturas/e1-ordenador/p05/`, `videos/e1-ordenador/e1-ordenador-p05.mp4`. Variante que pasa: `capturas/e1-ordenador/p05-sin-bloqueo/`, `videos/e1-ordenador/e1-ordenador-p05-sin-bloqueo.mp4`.
- **Archivo de código probable:** `index.html`, `startWalkInput` (~línea 5347, `requestPointerLock`) y el bucle del paseo con bloqueo (`walkCtl`). Es una hipótesis, no está localizado.

## H-02 · «Ver como cliente» da un motivo falso en un edificio de varias plantas (P2)

- **Formato y dispositivo:** entrada 1 (JSON), ordenador.
- **Pasos:** subir `casa-almendro.json` → Entregar → tarjeta P7 «Entrega al cliente» → «Ver como cliente →».
- **Esperado:** que se abra la vista del cliente o, si no se puede, que diga el motivo real y qué hacer.
- **Real:**
  - Sale el aviso «La vista del cliente necesita el 3D del proyecto: abre la vista 3D y vuelve a intentarlo.»
  - Seguí la instrucción (abrir 3D y volver a 2D; y también con el 3D activo) y el aviso se repite igual. El usuario da vueltas sin salida.
- **Causa leída en el código:**
  - `js/delivery-preview-ui.js:13` desactiva a propósito la visita privada en edificios de más de una planta (decisión V07 de Juanmaes83/floorplan-3d#324). Su propia tarjeta explica ese límite y ofrece «Abrir P1 Presentación 3D».
  - La ruta `client-view` (`js/professional-workspace-ui.js:464`) solo comprueba que el botón `#delivery3dPreview` esté activo y siempre da el motivo del 3D.
- **Repetición a solas:** sí, tres variantes (sin 3D, tras abrir el 3D y con el 3D activo). El resultado es idéntico.
- **Captura:** `capturas/e1-ordenador/p09/25.jpg`.
- **Archivo de código probable:** `js/professional-workspace-ui.js:464`.

## H-03 · Cantidades con ruido de coma flotante en el CSV del presupuesto (P3)

- **Formato y dispositivo:** entrada 1, ordenador. Las dos plantas.
- **Pasos:** Presupuestar → Editar partidas → «Descargar presupuesto (CSV)».
- **Esperado:** cantidades legibles, por ejemplo `15,887`.
- **Real:** 19 filas por planta con 9 o más decimales, por ejemplo `15,886949999999999` y `95,46399999999997`. Los importes sí salen bien: la suma de `subtotal_gross_eur` coincide al céntimo con el total de pantalla en las dos plantas.
- **Archivos:** `entregables/e1-ordenador/rubik-sota-presupuesto-casa-almendro-planta-*.csv`.
- **Archivo de código probable:** `js/budget-presentation.js` (`toCsv`).

## H-04 · El nombre de los archivos del presupuesto repite la planta (P3)

- **Pasos:** como en H-03, con CSV, JSON o BC3.
- **Real:** `rubik-sota-presupuesto-casa-almendro-planta-baja-planta-baja.csv`. El nombre del proyecto ya incluye «planta baja» y se le añade otra vez el ámbito.
- **Archivo de código probable:** `js/budget-ui.js:335–345`.

## H-05 · La llegada del paseo encara una pared a corta distancia (P3)

- **Pasos:** paseo → «Ir a una estancia» → Dormitorio sur o Dormitorio principal (planta alta).
- **Esperado:** una vista que deje ver la estancia.
- **Real:** la cámara llega mirando una pared o un mueble a muy poca distancia. En Dormitorio sur solo se ven pared y suelo.
- **Capturas:** `capturas/e1-ordenador/p05-sin-bloqueo/09.jpg` y `11.jpg`.
- **Archivo de código probable:** `index.html`, `walkToRoom` (~línea 5429).

---

## Observaciones (no son fallos)

- **IVA redondeado por partida:**
  - La plataforma redondea al céntimo el neto, el IVA y el bruto de cada partida, y después suma (`js/budget-core.js:334–337`). El total de pantalla cuadra exactamente con esa regla en las dos plantas.
  - En la planta alta da 26.322,15 €; aplicar el 10 % sobre la base total daría 26.322,06 € (9 céntimos menos). En la planta baja, las dos formas dan 30.252,18 €.
  - Es una decisión de producto que conviene confirmar con quien vaya a emitir el presupuesto.
- **Cotas exteriores:** la importación del JSON muestra 14.850 × 12.250 mm; los 14.600 × 12.000 del examen son a ejes de muro.
- **Nombre del proyecto activo:** tras importar, la tarjeta de bienvenida y la cabecera dicen «Casa Almendro · planta baja»: es el nombre de la planta activa, no el del edificio.
- **«Abrir copia del chalet» (Villa Linde):** sustituye la casa activa sin preguntar. La casa queda guardada y es una copia de ejemplo, por diseño. El guion lo hace al final para no contaminar el resto.
- **Dossier económico:** «Imprimir / Guardar PDF» está desactivado hasta preparar el presupuesto, y el diálogo lo explica. Es correcto.

## Condiciones del entorno (resueltas; no son fallos de la app)

- **Nombres de descarga:**
  - Sin `LANG`, el Chromium de este contenedor guarda como `download` todo archivo cuyo nombre lleve «·» (lo vi con el DXF `Casa Almendro · planta baja - Planta baja.dxf`).
  - Con `LANG=C.UTF-8` se guarda con su nombre, y WebKit lo conserva siempre.
  - Todas las vueltas publicadas se hicieron con `LANG=C.UTF-8`.
- **Indicio no confirmado (no se cuenta como hallazgo):** al arrastrar en órbita, el contador de oyentes de eventos subió de 1525 a 1775 en 40 s. No he comprobado si vuelve a bajar.
