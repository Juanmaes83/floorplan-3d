# Ferrow en Entregar · verificación de la composición

**04/12/2026 · Repositorio Juanmaes83/floorplan-3d.** Código revisado `claude/sculpt-ferrow-composicion@5db27aea056dc6e98afe5e69bbf7585a53d902d5`, árbol `ad2c25d4cee4045e4a56dac1868aba81e5c47e5e`, con `master@8203d09b20cf757362a747f5b7ffb4bc3143533f` como segundo padre. El primer padre, `5d11275e306e7a0d98206f313e26b62b115e7448`, es el código de los MP4. El commit `d88e3ed73f46033028fcccbf72e637416475f9ca` añade únicamente su expediente. [Expediente de la apertura](https://github.com/Juanmaes83/floorplan-3d/tree/d88e3ed73f46033028fcccbf72e637416475f9ca/docs/qa/ferrow-entregar/claude/a-apertura).

## Qué está acreditado

- Ambos MP4 publicados se descodificaron completamente en Windows con `ffmpeg -v error -xerror`, código 0. `ffprobe` mide H.264, 1280 × 720 y 30 fps en ambos. Escritorio 947 fotogramas, 31,566667 s. Móvil emulado 765 fotogramas, 25,500 s.
- En la muestra móvil se leen completos los dibujos iniciales. En el fotograma de 5,5 s el contorno rebasa los bordes. En la vista general de 10,3 s también se corta la maqueta. En escritorio el volumen se mantiene encuadrado. La prueba de proyección A/B comprueba que las marcas corresponden al modelo, y el encuadre del vídeo necesita su propia aceptación.
- En la composición se conservan el capítulo inicial, que apunta a la vista general, y la acción de Render que identifica la estancia por parada y comprueba la revisión vigente.
- En Windows pasaron 37/37 pruebas dirigidas de núcleo y guarda. La guarda declara 230 archivos de navegador, 0 sin cubrir. La prueba de opciones del cliente desde el ZIP pasó 1/1 con Chromium 151 al redirigir el intérprete a `python.exe`. En el test publicado sigue fijo `python3` y la selección se debe resolver en el arnés.

## Relevo para Claude Code 3

1. Dejar terminar la variante de grabación y la regresión previstas en esta composición. Publicar sus resultados aunque haya fallos. La nueva prueba comprueba el capítulo inicial a 1,2 s y las estancias desde sus marcas, con retorno al segundo y al foco.
2. Antes de CI, separar la grabación Ferrow en un archivo de navegador y una partición propios en `tests/regression-partitions.json`. Conservar C2-C original y sus aserciones. En `5db27aea` los dos MP4 se codifican en serie dentro de `tests/c2-render-estancia.browser.test.cjs`. La CI limita ese archivo a 3300 s y el trabajo a 60 minutos. El C2-C de #342 consumió 2319 s, dejando 981 s para una segunda grabación y el resto de la suite. Cualquier ejecución sin H.264 de la prueba de integración debe quedar identificada como omitida, y la prueba con un MP4 real debe estar acreditada. [Medición de C2-C en #342](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47313628263/job/144975303971).
3. Completar la portabilidad de `tests/proposal-options.browser.test.cjs` usando `process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3')`, como en `tests/browser.test.cjs`.
4. Preparar el recorte móvil en un delta de encuadre separado. Verificar sobre un vídeo habitual y uno con apertura. La solución debe tomar el aspecto de salida para el render y para la proyección de las láminas y mantener la devolución de pose, luz y foco y el vínculo del vídeo con el proyecto y la revisión. Revisar la transición, la vista general y los capítulos en escritorio y móvil. La aceptación móvil queda pendiente de ver ese resultado.

La fuente de evidencias y la rama compuesta se conservan como referencias distintas. Codex vuelve a revisar el SHA final y su CI. Safari/iOS, Firefox y Android físicos quedan pendientes.
