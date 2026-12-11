# Del plano a la vivienda · Presentación SCULPT

[Probar la candidata](https://floorplan-3d-qnjz8wtld-juanma-espinosas-projects.vercel.app/?historia=vivienda) · [PR #347](https://github.com/Juanmaes83/floorplan-3d/pull/347) · [CI efectiva](https://github.com/Juanmaes83/floorplan-3d/pull/347/checks)

Codex · 11/12/2026 · rama codex/sculpt-plano-vivienda. Candidata experimental de una planta. Aceptación de Juanma, fusión y Producción pendientes por separado.

## Recorrido para Juanma

Abrir la URL en una sesión nueva. Probar el ejemplo → Presentar vivienda (icono de monitor junto a 3D en móvil) → comprobar que están marcados Dormitorio principal y «Del plano a la vivienda» → Iniciar presentación. La vivienda espera en el plano. Pulsar Ver maqueta, detenerse a leer el volumen y pulsar Entrar. Usar Anterior para comparar. Explorar devuelve la órbita y Volver a editar recupera el plano. Si la selección local difiere, dejar marcado solo Dormitorio principal. Sin el parámetro de laboratorio se conserva la apertura habitual.

| Momento | Antes en master | Candidata |
|---|---|---|
| Distribución | [Plano tapado por el panel](antes/01-plano.jpg) | [Plano completo](despues/1440-normal-01-plano.jpg) |
| Transición | [Muros](antes/02-cambio.jpg) | [Misma fase local, 0,55 aprox.](despues/1440-normal-02-cambio.jpg) |
| Volumen | Se llegaba a la vista general y había que buscar Ver la historia completa para encadenar la entrada. | [Maqueta en pausa, paso 2](despues/1440-normal-03-maqueta.jpg) |
| Acabados | [Dormitorio](antes/03-estancia.jpg) | [Dormitorio](despues/1440-normal-04-estancia.jpg) · [Vertical](despues/390-reduce-04-estancia.jpg) · [Horizontal](despues/844-normal-04-estancia.jpg) |
| Control | [Órbita](antes/04-control.jpg) | [Explorar](despues/1440-normal-08-control.jpg) |
| Regreso | [Editor](antes/05-editor.jpg) | [Editor](despues/1440-normal-10-editor.jpg) |

En master, tras Probar el ejemplo y Presentar vivienda, marcar Empezar desde el plano e iniciar. Con movimiento reducido, llevar el deslizador a 55 y 100, continuar, elegir Ver la historia completa, llevar el progreso al final, continuar y salir. La variante abre la secuencia completa desde la configuración, sin repetir el plano. Las flechas saltan entre paradas. El botón central anima o avanza directamente con movimiento reducido. La barra permite buscar una fase. Con varias habitaciones, Cambiar de vista abandona la narración. Sin selección se ofrece solo la vista general. Sin geometría válida se ofrece crear una estancia. Dibujo vivo y las plantillas conservan su propio inicio.

## Identidad y traspaso

- [Maestro y expediente](https://github.com/Juanmaes83/floorplan-3d/blob/48308d25e1b44987ccf7e17304483efdf89dafed/docs/auditorias/AUDITORIA-SCULPT-OCHO-DONANTES-2026-12-11.md) y [relevo previo de G7](https://github.com/Juanmaes83/floorplan-3d/blob/9e688c32219fa13a1dbb69a093a44427842b2358/docs/qa/relevo-base-g7-20261211.md). Base master 426bbeccf33149e922164e43323ff12b64bc6da5, árbol 8b1c63f39eb751e972ef9bc19596c026f4262e15. Sin otro corte abierto del mismo recorrido al comprobar las PR.
- Primera iteración 0ff437ece9559378ec93584bb69b8c8d8571d339. La revisión de capturas mostró dos contadores y poco espacio en horizontal. Versión de código y Preview probadas e534aa350c91505bd3ab86268c6d8a1073360e11, árbol 91f712280fcd4c222fe7802239bd80417f64dedb. Despliegue dpl_hc2qWYHfHcYftWNDm9j6yBdARbQg. El último commit documental y su árbol se identifican en la PR.
- Caso sintético prj_reference-home, planta única sin levelId de edificio, overview → rom_master, 12,3679 m². SHA-256 de FloorPlanGuide.revision en UTF-8 2e1ab999bd411104eca66e6c8d2bc185cece9b2eeb1c132458b76190b41d3497. Modelo JSON 174baf15c4e6fe194135aba6a160954106eba0aaa9a0fb80f1c203c77af580c3.
- GENERALISE de viettranx/3dviz-pro-max@d077e0e68915c25be8e71d74684d3144fd1c2aca, recetas courtyard-house-cutaway.json y pauta viewer-contract.js para separar distribución, volumen y acabados. KEEP de linegel/threejs-complete-set-of-skill@e3c9563a070b214aa73b84d1ea6026c9ec4db6cb, pautas threejs-visual-validation, threejs-camera-controls-and-rigs y threejs-compatibility-fallbacks. Sin importar código, geometría, imágenes ni licencias de esos repositorios. El resto de donantes queda fuera.
- Archivos propios de RUBIK bajo el régimen del repositorio. js/presentation-ui.js orquesta la variante, css/presentation-panel.css reserva el espacio, index.html adapta el plano y protege la selección. Motor intacto js/presentation-story-core.js, sequence, plan-reveal y room-descent. tests/plano-vivienda.browser.test.cjs y tests/regression-partitions.json incorporan la regresión a su partición de CI. Evidencia y sonda propias en este directorio. Three 0.160.0 preexistente, licencia en vendor/three/LICENSE.

## Verificación reproducible

Node 24.24.0, Playwright 1.62.1, Chromium 131.0.6778.0 Linux sin pantalla, SwiftShader, Three 0.160.0 local. Definir CHROME con la ruta del ejecutable. Ejecutar desde la raíz con Playwright resoluble por Node.

~~~bash
export THREE_LOCAL_DIR="$PWD/vendor/three"
node --test tests/presentation-story.test.cjs tests/presentation-story-living.test.cjs
node scripts/qa/check-browser-test-coverage.cjs
HOME_SHOTS=/tmp/vivienda node --test tests/plano-vivienda.browser.test.cjs
node docs/qa/plano-vivienda/orbita.cjs
HOME_BASE=https://floorplan-3d-qnjz8wtld-juanma-espinosas-projects.vercel.app/ HOME_SHOTS=/tmp/vivienda-remota node --test --test-name-pattern='390-reduce|1440-normal' tests/plano-vivienda.browser.test.cjs
node --test --test-concurrency=1 tests/presentacion-panel.browser.test.cjs tests/presentation-living-drawing.browser.test.cjs
(cd docs/qa/plano-vivienda && sha256sum -c SHA256SUMS)
~~~

- PASS [29 unitarias](historias.txt) y cobertura de 250 archivos de navegador, 0 sin asignar. PASS [5 casos locales](despues/pruebas.tap) en 1440×900 normal y reducido, 390×844 reducido, 844×390 normal y planta vacía. Incluye saltos, retroceso, cambio de habitación durante la historia, selección vacía, teclado, toque, salida y ausencia de planos de recorte al devolver control.
- PASS [2 recorridos sobre Vercel](preview/pruebas.txt). HTML cotejado salvo la inyección de feedback de Vercel. JS y CSS idénticos. Las 19 muestras de [Preview](preview/escena.json) coinciden con las equivalentes de las 38 [locales](despues/escena.json). [Base](antes/escena.json). Los JSON incluyen pose, fase y revisión. En la candidata se añaden objetivo, superficies y huellas. [Integridad](SHA256SUMS).
- Reproducido y corregido el cambio de FOV de 4,4363° a 4,1062° al retroceder por medir el panel durante la reproducción. Ahora se mide siempre en pausa. Un toque sobre la cama también seleccionaba obj_template-001. En el laboratorio se excluyen la selección y el arrastre de muebles. Se repitieron los casos. Posición, cuaternión, objetivo, FOV y aspecto se conservan con tolerancia 1e-5 al repetir, saltar, explorar y pulsar sin arrastrar.
- PASS [primer píxel de órbita](orbita.txt) con mueble seleccionado. Movimiento 0,00131 sobre radio 6,06873, objetivo y FOV constantes. Arrastre posterior, Escape y verificación de selección, JSON, deshacer y rehacer.
- Panel y Dibujo vivo se iniciaron durante el desarrollo sobre el servidor de trabajo, sin marca de laboratorio. Consultar el cierre y la CI del SHA efectivo en la PR. No se atribuye toda la batería al último commit.

## Límites y siguiente acción

La estancia muestra la vista seccionada y los acabados del propio modelo. Sin render fotográfico, variantes ni generación de vídeo. NOT_RUN en teléfono físico, GPU dedicada, Firefox y WebKit para esta variante. No se ha certificado memoria GPU ni fidelidad de texturas de exportación. La comparación de poses cubre el retorno, no todos los fotogramas intermedios. Las capturas son de prueba, sin aprobación humana.

Codex revisa la CI de la cabeza efectiva, incluida la partición plano-vivienda. Juanma comprueba en pantalla si se entienden las tres paradas y si se ve suficiente dormitorio en horizontal. Mantener el borrador hasta su dictamen. P12 conserva la revisión privada del suelo antes de la película. Material board, trazador, 360°, Asistente y BIM continúan en cola.
