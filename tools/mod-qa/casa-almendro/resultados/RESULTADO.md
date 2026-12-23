# Examen Casa Almendro · Resultado (ventana 2)

**Estado: entrada 1 (JSON) terminada en ordenador, Android e iPhone. La vuelta en la Preview, pendiente.** Este documento se amplía al terminar cada entrada; no se borra lo anterior.

## Qué se probó y con qué

| | |
|---|---|
| Repositorio | Juanmaes83/floorplan-3d |
| Rama de resultados | `claude/examen-casa-almendro` (despliegues desactivados en `vercel.json`) |
| Código de la app probado | `0e99b7efced5504949d14df2d37cf949bcddb25f`. Igual a `274c487b2558034e446f564358eea828f919c0f6`: la unión solo trajo documentación y el instalador de WebKit |
| Servidor | Local (`python3 -m http.server`), no la Preview |
| Navegador del ordenador | Chromium de Playwright, ventana 1152×720 (capturas a 1440×900), GL por software (SwiftShader), `LANG=C.UTF-8` |
| Android | El mismo Chromium emulando un Pixel 7 (412×915, táctil). Capturas reducidas a 540 px de ancho; vídeos de 354×720 |
| iPhone | WebKit 26.6 de Playwright (motor de Safari) emulando un iPhone 15 (393×659, táctil), con WebGL2. No es Safari en un iPhone real. Capturas a 540 px de ancho; vídeos de 428×720 |
| Guion | `tools/mod-qa/casa-almendro/examen.cjs`, que crea un contexto y un vídeo por paso |
| Fecha | 23/12/2026 |

Estados posibles: **pasa · falla · no ejecutado (motivo) · pendiente de permiso**.

## Matriz · entrada 1 (JSON)

| Paso | Ordenador | Android | iPhone |
|---|---|---|---|
| 1 Entrar (botón y arrastrar) | pasa (4/4) | pasa (3/3). Arrastrar el archivo: no aplica en el móvil | pasa (3/3). Arrastrar: no aplica |
| 2 Diseñar 2D (muro, puerta, ventana, mueble, suelo, pared, deshacer/rehacer) | pasa (12/12) | pasa (12/12) | pasa (12/12) |
| 3 Escalera y plantas | pasa (4/4) | pasa (4/4) | pasa (4/4) |
| 4 3D (exterior, interior, sección, sol, noche, maqueta blanca, mobiliario) | pasa (11/11). Techos: no ejecutado (la escena 3D no tiene control de techos; se prueban en §6) | pasa (11/11). Techos: no ejecutado (como en ordenador). Véase H-06 | pasa (11/11). Techos: no ejecutado |
| 5 Paseo por 7 estancias en 2 plantas | **falla** (H-01, en este contenedor). Sin bloqueo del puntero: pasa (12/12) | pasa (11/11). En el móvil no hay bloqueo del puntero: se usa el joystick | pasa (11/11), con el joystick |
| 6 Verificar, materiales, carpintería y lámina | pasa (6/6) | pasa (6/6) | pasa (6/6) |
| 7 Analizar (todas las herramientas) | pasa (16/16) | pasa (16/16) | pasa (16/16) |
| 8 Presupuestar (precios, IVA 10 %, exportar/importar, plan de obra) | pasa (23/23) | pasa (23/23) | pasa (23/23) |
| 9 Entregar (marca, dossier, archivo cliente, DXF, todas las rutas) | **falla** (30/31, H-02) | **falla** (30/31, H-02, el mismo que en ordenador) | **falla** (30/31, H-02) |
| 10 Guardar (recargar, reabrir, JSON y ZIP de ida y vuelta) | pasa (6/6) | **falla** (5/6, H-07: no se ve «Guardado» en Diseñar). Recargar, reabrir, JSON y ZIP: pasan | **falla** (5/6, H-07). Recargar, reabrir, JSON y ZIP: pasan |
| 11 Idioma (EN y ES en las 4 áreas, sin chino) | pasa (9/9) | pasa (9/9) | pasa (9/9) |

**Preview:** entrada 1 en ordenador y en Android, no ejecutado todavía (va después del iPhone). El propietario ya permitió su dirección en el entorno. Sirve el commit 16ebedba, anterior a los arreglos de 0e99b7ef (DXF externo y dos avisos de «Verificar»); esos no se contarán como fallos nuevos. La dirección no se publica.

## Comprobaciones del apartado 11 de EXAMEN.md

Todas con el commit 0e99b7ef.

- **Verificar, planta alta:** ya no dice «Sin puerta de entrada». **Pasa.**
- **Contorno de estancia lejos de los muros:** en la planta baja solo salen Porche y Patio del almendro, como se espera; las estancias en L ya no aparecen. **Pasa.**
- **DXF externo (29 muros por planta, 18 y 16 huecos, 14 estancias cerradas):** corresponde a la entrada 5. No ejecutado todavía.

## Datos que salieron

- **Importación:** el aviso dice «Edificio «Casa Almendro» importado con 2 planta(s).» Recuento:

  | Estancias | Puertas | Ventanas | Pasos | Muebles | Muros | Superficie útil |
  |---|---|---|---|---|---|---|
  | 16 | 14 | 17 | 3 | 73 | 58 | 120,51 y 84,64 m² |

  Coincide con `casa-almendro.json`, también al arrastrar el archivo en una pestaña nueva.
- **Diseñar:**
  - Se desplaza 100 mm el tabique `wal_almendro-baja-5` con «Ver efecto → Aplicar».
  - Una puerta pasa a 900 mm, con apertura al otro lado; una ventana, a 1200 mm de alto.
  - Se añade una butaca y se gira 90°, se quita un mueble, y se cambian el suelo de la cocina y el acabado de una pared.
  - Deshacer devuelve el modelo idéntico al original y rehacer vuelve a aplicar los 8 cambios.
- **Escalera:** se ve en 2D en las dos plantas («Sube» / «baja»). En 3D tiene 17 peldaños, de y = −3 a 0, con 2 huecos de forjado.
- **Verificar, materiales y carpintería:**
  - Lista de materiales con 8 estancias y su CSV.
  - Cuadro de carpintería: 18 marcas fijadas, y las 18 salen como etiquetas en la lámina SVG.
- **Presupuesto (precios de la plataforma y, donde no había, los de `datos-ficticios.json`; IVA 10 %):**

  | | Planta baja | Planta alta |
  |---|---|---|
  | Partidas | 69 | 68 |
  | Precios ficticios puestos | 14 | 13 |
  | Total con IVA | **30.252,18 €** | **26.322,15 €** |

  - El total cuadra al céntimo con un recálculo independiente con la regla de la plataforma (IVA por partida; véase la observación en HALLAZGOS).
  - La suma de las filas del CSV coincide con la pantalla.
  - El JSON exportado y vuelto a importar deja las partidas y precios iguales.
- **Plan de obra:** se crea con una tarea con fechas puestas a mano y se exporta en JSON y en XML de Microsoft Project; los dos llevan la tarea y su fecha. «Ver evolución» abre la Evolución 4D.
- **Entregar:**
  - La marca ficticia «Taller Almendro» sale en el dossier económico impreso y en el archivo HTML para el cliente, que se abre sin conexión.
  - DXF con las capas WALLS_NEW, DOORS, WINDOWS, ROOMS, SURFACES, DIMENSIONS y LEGEND.
  - «Publicar enlace para el cliente» se detiene en el código de publicación; no se publica nada.
- **Guardar:**
  - El proyecto se conserva al recargar y al cerrar la pestaña y volver a abrir.
  - JSON (143.710 B) y ZIP del edificio (144.098 B) de ida y vuelta, con el mismo recuento.

## Hallazgos

Véase `HALLAZGOS.md`. No hay P0 ni P1 confirmados.

- **H-01 · P2 provisional:** el paseo con bloqueo del puntero agota la memoria en este contenedor. Hay que confirmarlo en un equipo real; si se reproduce, sería P1.
- **H-02 · P2:** «Ver como cliente» da un motivo falso en un edificio de 2 plantas.
- **H-03 a H-05 · P3:** CSV con ruido de coma flotante, nombre de archivo con la planta repetida y llegada del paseo frente a una pared.
- **H-06 · P3 (Android):** la hoja «Navegación» del 3D tapa la barra de herramientas 3D; hay que cerrarla para usar Sección, Luz solar o Noche.
- **H-07 · P3 (Android):** en Diseñar no se ve ninguna confirmación de guardado: en pantallas de 760 px o menos se oculta «✓ Guardado». El guardado sí funciona: recargar y reabrir conservan la casa.
- **Arreglos:** H-02 a H-05 están corregidos en la rama aparte `claude/examen-arreglos` (commit `d4d1f378`), pendientes de decisión de la ventana 1. El examen sigue probando 0e99b7ef.

## Entregables

- **Capturas (`capturas/e1-ordenador/pNN/`):**
  - 137 capturas en JPEG, una por comprobación.
  - En cada una se comprobó automáticamente que no hay chino en el texto visible, ni desbordamientos, ni errores de página.
  - A mano revisé las de los fallos y una muestra de 3D, paseo y Entregar.
- **Vídeos (`videos/e1-ordenador/`):** 12 MP4 a 720p, uno por paso más la variante sin bloqueo; 14 MB en total.
- **Entregables descargados (`entregables/e1-ordenador/`):**
  - presupuestos CSV, JSON y BC3 de las dos plantas;
  - plan de obra en JSON y MSPDI;
  - cuadro de carpintería, lista de materiales y lámina SVG;
  - DXF;
  - archivo HTML para el cliente;
  - proyecto en JSON y ZIP.
- **Datos por paso (`datos/e1-ordenador/pNN.json`):** cada comprobación con su estado, dato, tiempo y captura.
- **Android (`capturas/e1-android/`, `videos/e1-android/`, `datos/e1-android/`):**
  - 132 capturas en JPEG y 11 MP4 (5,3 MB).
  - Comprobación automática de chino, desbordamientos y errores de página en cada captura; revisadas a mano las de los fallos, el 3D y el idioma.
  - Los archivos descargados en Android son los mismos que en ordenador y no se han copiado otra vez.
- **iPhone (`capturas/e1-iphone/`, `videos/e1-iphone/`, `datos/e1-iphone/`):** 132 capturas en JPEG y 11 MP4 (7,4 MB), con las mismas comprobaciones y revisión a mano. Las descargas tampoco se han copiado otra vez.
- **Escaneos antes de publicar:** sin chino y sin datos privados en los archivos de texto ni dentro del ZIP.

## Límites de esta vuelta

- Es un navegador sin ventana y con GL por software: el 3D va a 0,5–5 fotogramas por segundo y la memoria del paseo no es representativa de un equipo con GPU (H-01).
- **Paso 9:** las rutas de Entregar se abren y se comprueba lo que hacen. Los archivos principales se abrieron y se revisó su contenido: dossier, HTML del cliente, DXF, presupuestos, plan de obra, lámina, carpintería y materiales. Las imágenes y presentaciones que genera cada ruta no se revisaron una por una.
- **Android:** los pasos 2, 4 y 10 fallaban al principio por el guion, no por la app. En el móvil el inspector y la paleta son cajones que quedan fuera de la pantalla y la hoja «Navegación» tapa la barra 3D; el guion no los abría como haría una persona. Corregido el guion y repetidos los pasos; el detalle está en el historial de la rama.
- **Observación de idioma:** en una captura en inglés aún se ve el aviso «Edificio … importado con 2 planta(s)» en español. Se emitió al importar, antes de cambiar a inglés, y no vuelve a salir; no se cuenta como fallo.
- **iPhone:** es WebKit en Linux emulando el iPhone, no Safari en un iPhone real; lo que dependa del propio sistema (teclado, gestos del sistema, cámara o micrófono) no queda probado.
- Pendiente de esta entrada:
  - La vuelta en la Preview (ordenador y Android).
- Pendiente del examen:
  - Las pruebas puntuales de §6, Blender, el resto de entradas (6, 3, 5, 9, 10 y siguientes) y los dos montajes en vídeo.
