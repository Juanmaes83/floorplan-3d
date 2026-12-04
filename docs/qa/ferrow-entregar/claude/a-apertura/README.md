# Ferrow A · Apertura «De los dibujos a la maqueta»

Recorrido: **Entregar → Preparar presentación → Vídeo del recorrido → Cinematográfico → Apertura: de los dibujos a la maqueta** (opcional y desactivada por defecto).

Datos: el proyecto de ejemplo de RUBIK, con las estancias Dormitorio principal y Salón. No hay datos catastrales ni reales.

## Qué hace

La apertura no tiene geometría ni cámara propias. Reutiliza la narrativa «Del plano a la vivienda» de RUBIK, con su cámara, sus tiempos, su modelo y sus materiales. `maquetaSpec`, `capturarLaminas` y `componer` (`js/presentation-film.js`) la leen como un juego de dibujos que se convierte en maqueta:

| Etapa | Instante (u del primer plano, 10 s) | Qué se ve |
|---|---|---|
| **Dibujos** | 0 – 0,25 | La planta es la propia vista cenital de la escena, entintada sobre papel. El alzado se apoya abatido sobre el borde de su fachada y la sección sobre la línea de su corte, que se marca en la planta. A, B y la leyenda aparecen en esta etapa |
| **Contorno** | hasta p = 0,8 | Los muros suben (narrativa de RUBIK). El alzado gira sobre su fachada hasta quedar en su plano y la sección se desliza y se levanta en su corte. La maqueta sigue en línea |
| **Acabado** | p 0,8 – 0,97 | Un barrido diagonal pasa de la línea al render con los materiales de RUBIK, sobre el mismo volumen |
| **Recorrido** | p > 0,97 | Las láminas, las marcas y la leyenda desaparecen. La vista general de la narrativa continúa sin salto en el guion |

### Registro

- Cada punto se proyecta con la cámara real de cada fotograma (`proyectar`, igual a `PerspectiveCamera.project` de Three.js; prueba del núcleo) y con el mismo recorte que el vídeo (`cubrir`).
- Cada lámina se captura con su propia cámara y se texturiza proyectando su plano vertical, así que cada píxel del alzado corresponde al punto de fachada que describe.
- **A** es una esquina real de muro del plano de fachada que suma más longitud. En el ejemplo, la fachada es escalonada y el marco envolvente no coincide con ningún muro.
- **B** es el hueco de esa fachada más cercano a su centro, a media altura.
- La prueba de navegador comprueba contra la escena renderizada que A coincide con una esquina de `View3D.wallMeshes` (distancia menor de 2 mm) y que B queda dentro de una ventana de `geometry.windows`: a lo largo de su vano, en su espesor y entre el antepecho y el dintel.
- B aparece hueca sobre el alzado abatido, unida con una línea discontinua a su posición en planta. Las dos marcas se funden cuando el alzado llega a su plano.

### Legibilidad

- La leyenda tiene dos líneas y usa el mismo glifo que las marcas.
- Su esquina se elige **una vez para toda la apertura** muestreando la cámara determinista de la narrativa en 17 instantes. Así no tapa A, B ni el rótulo «Planta» en ningún momento y no salta de sitio.
- Nunca ocupa la esquina inferior izquierda, donde va el rótulo del capítulo en la exportación.

### Estados con motivo visible

| Estado | Comportamiento |
|---|---|
| Sin H.264 | Cinematográfico desactivado, con su motivo, y la apertura desactivada con «La apertura se exporta en Cinematográfico, que en este navegador necesita WebCodecs H.264.» |
| Edificio | «La apertura está disponible en proyectos de una planta; este proyecto es un edificio con varias plantas.» |
| Movimiento reducido | «El sistema pide reducir el movimiento: el vídeo empieza en la vista general, sin la apertura animada.» El guion vuelve a la apertura habitual. **Corregido:** antes, el capítulo se seguía llamando «De los dibujos a la maqueta» aunque el vídeo no tuviera esa apertura |
| Cancelar | «Grabación cancelada. No se ha guardado nada.», la cámara vuelve a su pose exacta y la opción sigue marcada |
| Modo habitual (apertura sin marcar) | Primer capítulo «Del plano a la vivienda», igual que antes |

Cada motivo se enlaza a la casilla con `aria-describedby`.

## Evidencia ([`pruebas.txt`](pruebas.txt), commit `5d11275e306e7a0d98206f313e26b62b115e7448`)

| Prueba | Resultado | Cubre |
|---|---|---|
| `tests/presentation-maqueta-core.test.cjs` | **6/6** | Proyección igual que Three.js; recorte; lámina abatida y levantada (B vuelve exactamente a su punto); tiempos y etapas monótonos; tinta; encaje. Se ha añadido a la regresión de consolidación (CI) |
| `tests/c1-video-cinematografico.browser.test.cjs` con `SCULPT_FULL_FILM=1` | **5/5**, código de salida 0 (1.494 s) | MP4 completo en escritorio (1440) y en **móvil emulado** (390 × 844, táctil); registro A/B contra la escena; cuatro etapas; cancelar; movimiento reducido; sin H.264; edificio; y la regresión C1-C (capítulos, descarga, B4, cambio de revisión) |

En cada MP4 se comprueba:
- 1280 × 720 y 30 fps;
- el capítulo «apertura» en 0:00;
- los capítulos Dormitorio principal y Salón;
- un tamaño menor que el límite del enlace de cliente;
- la vuelta de la pose de la presentación a su valor exacto (diferencia menor de 1e‑8).

### MP4

Los dos archivos están descodificados enteros con FFmpeg, sin errores.

| Archivo | Datos |
|---|---|
| [apertura-dibujos-maqueta-escritorio.mp4](apertura-dibujos-maqueta-escritorio.mp4) | H.264 Constrained Baseline, 1280 × 720, 30 fps, 31,57 s, 947 fotogramas, 3.583.991 bytes, sha256 `d3145c80…c88c05fd` |
| [apertura-dibujos-maqueta-movil.mp4](apertura-dibujos-maqueta-movil.mp4) | Igual formato, 25,50 s, 765 fotogramas, 3.217.110 bytes, sha256 `1b81349c…252afbd3` |

La apertura dura 10 s en los dos. El móvil dura menos porque el guion de siempre calcula el traslado Dormitorio → Salón con las poses de cámara de su lienzo: 2,85 s en móvil frente a 8,93 s en escritorio.

### Fotogramas

| Captura | Qué muestra |
|---|---|
| [mp4-fotogramas-escritorio.png](mp4-fotogramas-escritorio.png) · [mp4-fotogramas-movil.png](mp4-fotogramas-movil.png) | Fotogramas extraídos **del MP4** en 0,5 s, 1,5 s, 5,5 s, 9,1 s y 10,3 s (dibujos, dibujos con marcas, contorno, acabado y vista general) |
| [maqueta-etapa-1-dibujos.png](maqueta-etapa-1-dibujos.png) · [2 contorno](maqueta-etapa-2-contorno.png) · [3 acabado](maqueta-etapa-3-acabado.png) · [4 recorrido](maqueta-etapa-4-recorrido.png) | Las cuatro etapas a 1280 × 720 (u = 0,15 / 0,65 / 0,91 / 0,995) |
| [comparacion-prototipo.png](comparacion-prototipo.png) | Antes y después. Prototipo (`../../maqueta-inicio.png`, `../../maqueta-revelado.png`): tres tarjetas frontales sin relación con el volumen. Ahora: la planta es la base y el alzado y la sección están en su fachada y en su corte, con A y B registradas |
| [maqueta-cancelada.png](maqueta-cancelada.png) · [maqueta-movimiento-reducido.png](maqueta-movimiento-reducido.png) · [maqueta-sin-h264.png](maqueta-sin-h264.png) · [maqueta-edificio.png](maqueta-edificio.png) | Los estados con su motivo visible |

## Límites

- **Móvil, desde p ≈ 0,3:** la exportación cinematográfica toma el lienzo 3D del teléfono, que es vertical, y lo recorta a 16:9. Por eso, cuando suben los muros, la maqueta queda más cerca y cortada.
  - En la etapa de dibujos se resuelve componiendo el encaje sobre la imagen origen: la planta y las láminas salen enteras.
  - El vídeo cinematográfico normal ya lo hacía antes de este cambio («Vista general» del MP4 de móvil).
  - Corregirlo exige renderizar al aspecto de salida, como ya hace el vuelo de dron. Queda como siguiente acción propuesta.
- En móvil, con la cámara inclinada, las láminas verticales se ven muy de canto durante el contorno. Por eso el pliegue termina en p = 0,8, antes del barrido.
- El alzado y la sección son las lecturas visuales de RUBIK (`elevation-open` y `section-open`) entintadas. No son planos técnicos acotados.
- Probado en Chromium (Playwright con SwiftShader), escritorio y móvil emulado. Quedan pendientes Safari/iOS, Firefox y Android físicos.
