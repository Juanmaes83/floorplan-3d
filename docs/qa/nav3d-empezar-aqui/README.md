# NAV-3D · «Empezar aquí» en la Vista aérea de la Visita 3D del cliente

Rama `claude/nav3d-empezar-aqui`, base `master@d4228d9823db6d5d3bd2665d9ac9d57a21caccf7`. SHA para G7: el commit que contiene este README (código, prueba y evidencia juntos; la batería se ejecutó sobre ese mismo árbol). Primera entrega: `797c1fac`.
Encargo: [ENCARGO-CLAUDE-CODE-3-NAV3D-EMPEZAR-AQUI](https://github.com/Juanmaes83/floorplan-3d/blob/88e08da1a4b5041164021386bd1448414b615c77/docs/auditorias/ENCARGO-CLAUDE-CODE-3-NAV3D-EMPEZAR-AQUI.md).

## Recorrido de partida (reproducido antes de editar, en `d4228d98`)
- **Escritorio**: Explorar la vivienda → tarjeta → Empezar → Escape → «Explorar: Vista aérea» ([captura](antes-escritorio-vista-aerea.jpg)).
- **Móvil 390×844 y 844×390**: «Vista aérea» está a la vista con la tarjeta de entrada abierta ([captura](antes-movil-390x844-tarjeta-vista-aerea.jpg)).
  Después de «Empezar», el modo inmersivo de C-05 la oculta. No se ha cambiado la entrada de C-05: en el teléfono el camino es
  Explorar → tarjeta → Vista aérea → Empezar aquí.

## Qué hace
1. En Vista aérea (solo en la visita del cliente) aparece **Empezar aquí**, arriba a la derecha y debajo de la ayuda del 3D.
   No tapa ningún control, a ningún tamaño.
2. Al activarlo, un toque o clic deliberado sobre el suelo elige el punto: un dedo, sin arrastre y breve.
   El arrastre y los gestos de dos dedos siguen moviendo la vista aérea. Mientras se elige no se abren puertas ni se selecciona nada.
3. **Validación** (`View3D.startSpotAt`, `index.html`):
   - el primer impacto del rayo tiene que ser el suelo de una estancia de la planta activa (mismos objetos que `pick()`, sin vidrio ni líneas);
   - el punto tiene que estar dentro del polígono de esa estancia;
   - la cámara del paseo tiene que caber: `blocked()` con el radio de 0,3 m de `walkStart`, `walkToRoom` y `setWalkPose`.

   No usa `groundAt()`, que desplaza el punto hasta el muro.
   Motivos visibles: muro, puerta, mueble, otra planta, fuera de las estancias y sin sitio para la cámara. Ninguno ofrece «Entrar aquí».
4. **Marcador** temporal en la vista aérea: verde azulado si el punto es válido y rojo si no. No entra en ningún rayo.
   El aviso dice «Empezar en <estancia>» con **Entrar aquí** y **Cancelar**.
5. **Entrar aquí** (`View3D.walkFrom`): vuelve a validar el punto, entra en el paseo y coloca la cámara de siempre en ese punto,
   a 1,6 m, mirando al centro de la estancia. Después arranca como «Empezar» (mirada con el ratón o joystick).
   Al confirmar, la pose efectiva es el punto elegido.
6. **Cancelar** (botón, Escape o Atrás) quita el marcador. El encuadre no cambia, porque elegir nunca mueve la cámara.
7. Cambiar de modo, de planta o de revisión, o salir de la visita, descarta la selección pendiente.
   Atrás cierra primero la selección, con la misma autoridad de capas que C-05, y después vuelve a la portada.
8. «Recorrer», «Ir directamente» y «Elegir destino» no cambian. Sigue habiendo una cámara, un minimapa y una salida.

## Límite comprobado: dos plantas
La visita del cliente recorre una sola planta. Con un edificio, «Revisar como cliente» está desactivado y propone P1
(`auditoria-324`, V07), así que «Empezar aquí» no puede llegar a un edificio en la visita del cliente.
El caso de dos plantas se acredita en el **mismo visor**, en el 3D del editor con el edificio sintético:
- el punto válido es siempre de la planta visible;
- tras cambiar de planta, el punto anterior no entra;
- el editor no muestra la acción, y «Recorrer» no hereda el punto.

Capturas: [planta baja](edificio-01-planta-lvl_fixture-ground.jpg) · [planta primera](edificio-02-planta-lvl_fixture-upper.jpg).

## G7 · gestos involuntarios (corrección)
- **Botón no principal**: solo el botón principal elige; los clics derecho y central se descartan.
  - Contraste con los mismos gestos: en `d1eb525a`, clic derecho y central sobre el Salón quedaban como candidatos; ahora la selección sigue abierta y el registro dice `button`.
- **Arrastre que vuelve al origen**: el gesto guarda su recorrido máximo. Si supera el umbral en cualquier momento, es arrastre aunque termine donde empezó.
  - El registro anota `drag` y el recorrido; la prueba lo exige con ratón (40 px de ida y vuelta) y con dedo (30 px).
  - En local no se reprodujo en `d1eb525a` con gestos sintéticos, ni lentos ni rápidos. Se corrige por construcción y queda para la revisión en móvil físico.
- **Toque horizontal tras el pellizco**: se registran la cámara y el primer impacto del rayo al tocar y al levantar (`View3D.startPickLog`, solo lectura).
  - Con un dedo real simulado (toque a ~30 ms del pellizco, apoyado 150 ms), la cámara se mueve 1–3 mm entre tocar y levantar por la inercia (`enableDamping`), y el primer impacto es el mismo.
  - **El problema no está en el momento del toque**: el resultado sigue al primer impacto. Tras el pellizco, el dedo caía sobre un mueble o un muro, que se rechazan con su motivo.
  - Aun así, la selección usa ya la **cámara fijada al tocar**: el punto elegido es lo que había bajo el dedo, no lo que hay al levantar.
  - Registro: [g7-toque-tras-pellizco.json](g7-toque-tras-pellizco.json).
- La validación del suelo no cambia: primer impacto = suelo de la estancia, dentro del polígono, con sitio para la cámara, y revalidación al entrar.

## Pruebas (local: Chromium 153.0.8010.12, Playwright 1.63.0, Node 22.23.5, Linux)
```bash
node --test --test-concurrency=1 tests/nav3d-empezar-aqui.browser.test.cjs tests/c05-visita-movil.browser.test.cjs tests/visita-3d-controles.browser.test.cjs tests/nav3d-waypoint.browser.test.cjs tests/nav3d.browser.test.cjs tests/no-chinese-display.browser.test.cjs
node scripts/qa/check-browser-test-coverage.cjs
```
Con `THREE_LOCAL_DIR=<repo>/vendor/three`. Resultado sobre el árbol de este commit (con la corrección del G7): **41/41**, código de salida 0 ([TAP](regresion.tap)). Primera entrega (`797c1fac`): 41/41.
- La prueba nueva `nav3d-empezar-aqui` pasa 4/4.
- Tiene su propio shard `nav3d-empezar-aqui` en `tests/regression-partitions.json`, con el mismo criterio que `nav3d-waypoint`. La guarda de cobertura da 0 archivos sin cubrir.
- Comprueba:
  - dos puntos del Salón llevan a dos poses distintas (más de 0,5 m), iguales al punto elegido con ±1 mm;
  - el marcador y el encuadre se conservan al cancelar, con botón y con Escape, y el foco vuelve al botón;
  - muro, sin sitio y fuera de las estancias muestran su motivo;
  - el arrastre con ratón o con un dedo, y el pellizco de dos dedos, no eligen;
  - Atrás cierra la selección y después vuelve a la portada; la reentrada retoma la pose (C-05);
  - el teclado tras entrar en escritorio y el joystick tras entrar en móvil;
  - el giro de pantalla con la selección abierta;
  - 390×844 y 844×390 sin solapes ni desplazamiento horizontal;
  - ES y EN sin chino visible; sin errores ni peticiones externas.
- En la primera tanda, `visita-3d-controles` detectó a 1024×560 que la pastilla tapaba «Detalle arquitectónico».
  Se corrigió llevándola arriba, y la prueba nueva comprueba ahora que no tape ningún control.

## Evidencia
- **Vídeos**: [escritorio](video-escritorio.mp4) · [móvil 390×844](video-movil-390x844.mp4).
  Recorren Vista aérea → Empezar aquí → muro (motivo) → Salón → Entrar aquí.
- **Escritorio**: [vista aérea](escritorio-01-vista-aerea.jpg) · [candidato](escritorio-02-candidato-A.jpg) · [muro](escritorio-03-muro.jpg) ·
  [dentro A](escritorio-04-dentro-A.jpg) · [dentro B](escritorio-04-dentro-B.jpg) · [EN](escritorio-05-en.jpg).
- **Móvil**: [390×844 candidato](movil-390x844-02-candidato.jpg) · [dentro](movil-390x844-04-dentro.jpg) ·
  [844×390 candidato](movil-844x390-02-candidato.jpg) · [girado](movil-844x390-03-girado.jpg).

## Pendiente
- **Revisión en móvil físico (Juanma)**: pendiente.
  Recorrido: Entregar → Revisar como cliente → Explorar la vivienda → (tarjeta) Vista aérea → Empezar aquí → tocar el suelo → Entrar aquí.
  Probar también arrastrar, pellizcar, girar el teléfono, Atrás y el joystick tras entrar.
- **G7 de Codex** e integración del SHA autorizado. Delta de `index.html` acotado: punteros del lienzo, bloque «Empezar aquí» junto a `walkToRoom`,
  exportación en `View3D` y una etiqueta `<script>`. Coordinar con Muros (#338) y Home.
- **Fuera de alcance, visto de paso**: en la Vista aérea del cliente, la ayuda del 3D dice «selecciona y arrastra muebles», aunque la visita sea de solo lectura.
