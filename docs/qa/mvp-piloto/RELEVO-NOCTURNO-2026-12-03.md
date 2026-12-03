# Relevo nocturno · jueves 3 a viernes 4 de diciembre de 2026

**Objetivo para el viernes 4.** Dejar listo para aceptación el piloto profesional sobre un solo SHA, con las prestaciones que entren en su alcance. Durante la noche se pueden cerrar pruebas y preparar candidatas. La [cola del Documento Maestro](../../ESTADO-MAESTRO-RUBIK-SOTA.md#orden-de-integraci%C3%B3n-y-cierre-del-mvp) mantiene el orden de integración. El examen se prepara ahora y se acredita sobre la candidata final.

**Punto de partida comprobado.** Repositorio `Juanmaes83/floorplan-3d`, `master@0cb5c683bf2e3f8ca587f22ab688a5159b9d1756`. Home, vídeo y capítulos de #340 ya están integrados. Render tiene la PR #342 en borrador. «Pieza a pieza» tiene la corrección publicada en su rama y conserva pendiente la validación del nuevo ZIP. Reconsulta las ramas y la PR antes de tomar el relevo.

**Entradas directas**

- [Claude Code 2](#claude-code-2) · Render, preparación del examen y Blueprint/Despiece.
- [Claude Code 3](#claude-code-3) · «Pieza a pieza», «Maqueta abierta» y «Desde el paisaje».
- [Protocolo de trabajo nocturno](#protocolo-de-trabajo-nocturno) · cómo pasar de corte y qué publicar.

## Claude Code 2

### C2.1 · Cerrar el relevo de Render

**Lee primero** la [PR #342 y su descripción](https://github.com/Juanmaes83/floorplan-3d/pull/342), [Checks de #342](https://github.com/Juanmaes83/floorplan-3d/pull/342/checks) y [`docs/qa/c2-render/HANDOFF.md` del SHA de la PR](https://github.com/Juanmaes83/floorplan-3d/blob/7c92b5d161627979c3d33200e5c83676c4ad9c6b/docs/qa/c2-render/HANDOFF.md). Los comandos y la matriz están en el [README del mismo SHA](https://github.com/Juanmaes83/floorplan-3d/blob/7c92b5d161627979c3d33200e5c83676c4ad9c6b/docs/qa/c2-render/README.md).

**Dónde trabajar.** La candidata de integración es `claude/c2-render-por-estancia`, SHA de partida `7c92b5d161627979c3d33200e5c83676c4ad9c6b`. `claude/c2-render-estilos@6ea91d5f` contiene evidencia y antecedentes. Codex confirmó el árbol compuesto y ejecutó C2‑A y C2‑G en Windows con Chromium 1234, 2/2. Ese resultado es parcial.

**Qué hacer.** Comprueba `contract`, `project-first`, `historical (render-estancia)` y `historical (render-cruzado)` sobre el HEAD efectivo. Si detectas un fallo reproducible de Render, corrígelo en la rama de #342 y publica la prueba dirigida y el nuevo SHA. Para un rojo de infraestructura, de base o ajeno al corte, registra run, job, síntoma y comparación; coordina el reintento con Codex.

**Qué dejar listo.** Relevo con CI por SHA, regresión de descarga obsoleta al cambiar de proyecto, revisión o diálogo y coherencia de encuadre entre previa, PNG, ZIP y fuente de IA. Prepara la ruta de móvil físico desde capítulo de vídeo → Preparar entrega → revisar encuadre y descargar → volver al mismo segundo y control. Si careces de teléfono físico, registra NOT_RUN y deja la Preview y los pasos para Codex/Juanma. Si CI o móvil quedan pendientes, publica ese estado y comienza C2.2.

### C2.2 · Preparar el examen de cinco proyectos

**Lee antes de empezar** el [§10 del Documento Maestro](../../ESTADO-MAESTRO-RUBIK-SOTA.md#10-criterios-de-validaci%C3%B3n-transversal-antes-de-un-piloto-profesional), el [§9 del encargo rector](https://github.com/Juanmaes83/floorplan-3d/blob/73252084be8b566d2d8756c08226b5089830bdde/docs/integration/ENCARGO-CLAUDE-CIERRE-PERLA-VISUALIZACION-2026-11-25.md#9-último-bloque--examen-grabado-de-cinco-proyectos) y la [comprobación previa del piloto](README.md).

**Dónde trabajar.** Usar una rama propia de QA basada en el `master` vigente, separada de #342. Reutiliza entradas y utilidades existentes. Registra el SHA ensayado.

**Qué entregar.** Cinco entradas sintéticas reproducibles (planta regular, irregular, reforma parcial, varias plantas y datos incompletos), cinco fichas independientes con cotas, superficies, orientación y datos presentes/ausentes, y una matriz que cubra los seis perfiles profesionales con recorridos pertinentes. Deja pasos de ejecución, resultados esperados y las comprobaciones de guardado y reapertura, trazabilidad y apertura real de entregables. Ejecuta lo que permita la base integrada y conserva vídeo o capturas, archivos descargados e incidencias con esperado/real. Etiqueta el resultado como **preparación o ensayo sobre ese SHA**. La aceptación final requiere los cinco recorridos grabados y sus artefactos sobre el mismo SHA elegido para el piloto.

### C2.3 · Adelantar Blueprint y Despiece

**Lee antes de empezar** la [decisión A‑05 del Documento Maestro](../../ESTADO-MAESTRO-RUBIK-SOTA.md#5-fase-2--ya-avanzado-pero-no-terminado-o-no-aprobado), el [dictamen premium del laboratorio](https://github.com/Juanmaes83/rubik-sculpt-simulator-lab/blob/3dbcd9262ee78c20a282791d36a0d45de835b94a/BP-DP/premium/docs/DICTAMEN-2026-11-23.md) y la [auditoría independiente de Codex](https://github.com/Juanmaes83/rubik-sculpt-simulator-lab/blob/codex/bpdp-premium-video-qa/QA-CODEX/ESTADO-PRODUCTO/2026-11-23-bpdp-integracion-perla.md).

**Qué entregar.** En rama aparte, matriz con encuadre móvil, paneles, capas, componente real/sintético, retorno, PNG y MP4 de la misma revisión. Ejecuta lo reproducible y deja una hoja A3 preparada con instrucciones de impresión; registra la impresión física y los dispositivos no disponibles como NOT_RUN. Conserva el dictamen visual anterior hasta que exista evidencia y aceptación del nuevo corte.

## Claude Code 3

### C3.1 · Acreditar el kit corregido de Pieza a pieza

**Lee primero** la [auditoría G7 de Codex](https://github.com/Juanmaes83/floorplan-3d/blob/3b84486b82c659e667481364570053a590aee937/docs/auditorias/G7-PIEZA-A-PIEZA-449056F8.md), la [muestra anterior y sus comandos del paso 14](https://github.com/Juanmaes83/floorplan-3d/blob/0fbc5d370e5b1278e68b7d060cf86a8580f1abba/docs/qa/pelicula-efectos/pasos/14-pieza-muestra-oficial/README.md#reproducir-del-zip-al-mp4) y los cambios de [`20f79cff`](https://github.com/Juanmaes83/floorplan-3d/commit/20f79cff587b789062301ad304ca13f318bb7913) y [`e154bcee`](https://github.com/Juanmaes83/floorplan-3d/commit/e154bceec49b9424a36898b681aef6d8faf4ab57).

**Dónde trabajar.** `claude/pieza-a-pieza-relevo`, SHA de partida `e154bceec49b9424a36898b681aef6d8faf4ab57`. La base del corte es `claude/pelicula-efectos@8bf9baa3`. Usa un worktree de esa rama y verifica que el ZIP lleva el kit y ambos lanzadores del SHA probado. El paso 14 es la muestra anterior; conserva sus resultados como contraste histórico.

**Qué hacer.** Exporta desde Entregar → Vídeo → Pieza a pieza → Revisión → Escena para Blender usando [`exportar-zip.cjs`](https://github.com/Juanmaes83/floorplan-3d/blob/e154bceec49b9424a36898b681aef6d8faf4ab57/scripts/qa/pelicula/exportar-zip.cjs). Verifica con `verificar-zip.py`, ejecuta `sh rodar.sh muestra` o `RODAR-windows.bat muestra` dentro del ZIP extraído, y pasa `verificar-muestra.py` y `verificar-zip.py --rodaje` de la rama correctiva. En Windows usa `python -I -X utf8` para los verificadores. Genera las hojas con la [firma actual de `hoja-relevos.sh`](https://github.com/Juanmaes83/floorplan-3d/blob/e154bceec49b9424a36898b681aef6d8faf4ab57/scripts/qa/pelicula/hoja-relevos.sh), con directorio de fotogramas, informe y directorio de salida.

**Qué entregar.** Publica la muestra corregida de 9 s (H.264, 1280 × 720, 24 fps y 216 fotogramas), política de reanudación, informe con tiempos medidos, huellas y hojas de contacto. Acredita que cada confirmación aparece después del último encaje y de retirar la guía cuando exista, sin solapes de rótulos. Incluye muros, huecos/carpinterías y mobiliario. Si un relevo cae fuera del tramo de 9 s, adjunta el informe del grupo y una tira adicional de fotogramas críticos; distingue la cobertura del MP4 de la cobertura suplementaria. Aporta los cinco resultados POSIX reportados, con registros, y el resultado del lote Windows desde el ZIP real. Si falta Windows, registra NOT_RUN y deja a Codex la huella, los pasos para conseguir el ZIP exacto o reproducirlo, el comando y el resultado esperado.

### C3.2 · Preparar la comprobación de Maqueta abierta

**Lee antes de empezar** [el contrato de los tres efectos](https://github.com/Juanmaes83/floorplan-3d/blob/8bf9baa3791579fd8924c1114e826406a3b1011a/docs/qa/pelicula-efectos/HANDOFF.md#qué-veremos-en-cada-efecto) y la [previa documentada de Maqueta abierta](https://github.com/Juanmaes83/floorplan-3d/blob/8bf9baa3791579fd8924c1114e826406a3b1011a/docs/qa/pelicula-efectos/pasos/05-previa-maqueta-abierta/README.md).

**Qué entregar.** En una rama propia del efecto, una prueba corta del recorrido de cámara desde una planta legible hasta la maqueta y el descenso a la misma estancia del ZIP, con referencias visibles, encuadre estable y continuidad de luz. Una hoja de contactos y su informe identifican el ZIP, su revisión y el resultado.

### C3.3 · Preparar la comprobación de Desde el paisaje

**Lee antes de empezar** [el apartado de emplazamiento del contrato](https://github.com/Juanmaes83/floorplan-3d/blob/8bf9baa3791579fd8924c1114e826406a3b1011a/docs/qa/pelicula-efectos/HANDOFF.md#desde-el-paisaje--proyecto-con-entorno-búsqueda-2711-2205--decisión-del-propietario), el [paso 08 rechazado](https://github.com/Juanmaes83/floorplan-3d/blob/8bf9baa3791579fd8924c1114e826406a3b1011a/docs/qa/pelicula-efectos/pasos/08-paisaje-emplazamiento-RECHAZADO/README.md) y el [paso 09 de cubierta](https://github.com/Juanmaes83/floorplan-3d/blob/8bf9baa3791579fd8924c1114e826406a3b1011a/docs/qa/pelicula-efectos/pasos/09-paisaje-cubierta/README.md).

**Qué entregar.** En una rama propia del efecto, verifica primero el ZIP con terreno y acceso representados. Prueba en un tramo corto la escala, el contacto con el terreno y la continuidad terreno → camino → hueco real de puerta → interior. Publica el informe y los fotogramas críticos o el bloqueo exacto del dato, la exportación o la cámara. Usa la escena y recursos permitidos del expediente.

## Protocolo de trabajo nocturno

1. Verifica HEAD y estado real. Si ya hay evidencia más nueva, continúa desde ella y registra su SHA. Evita repetir una prueba acreditada sobre el mismo árbol y entorno, salvo una regresión concreta o el gate independiente de Codex.
2. Ejecuta primero tu corte principal. Cuando completes una tarea o quede a la espera de CI, dispositivo, datos o aceptación, registra el punto de reanudación y pasa a la siguiente de tu lista. Reconsulta la dependencia en el siguiente checkpoint. En Blender, una tanda a la vez; aprovecha las esperas para comprobar los insumos o redactar el expediente.
3. Publica cada corte en su rama con SHA y árbol, base, comando y entorno, PASS/FAIL/NOT_RUN, artefactos o huellas, bloqueo y siguiente paso. Para el piloto usa datos sintéticos y para Render un proveedor de IA simulado. Si faltan recursos, deja una instrucción reproducible de reanudación y el trabajo parcial publicado.
4. Claude Code 2 es dueño de Render. Claude Code 3 conserva los cambios de rodaje en el kit y sus expedientes; Codex coordina la composición de Entregar y verifica los nuevos SHA. Los renders finales de más de 20 s siguen a la aceptación de las muestras. Juanma autoriza por separado la fusión del SHA exacto, Production, activaciones, migraciones y gasto.
