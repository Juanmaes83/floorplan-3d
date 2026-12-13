# Comparar los suelos de una estancia · 12 diciembre 2026

Rama de desarrollo sobre #354. En Material board o Render, abrir «Comparar dos suelos de mi proyecto · 360°». Elegir una estancia de la planta activa, dos acabados y generar. La aplicación busca una posición interior libre, toma dos vistas de 3072 × 1536 desde el mismo punto con la escena WebGL y devuelve al usuario al proyecto. El cambio de material es temporal. La huella corta identifica la instantánea del proyecto.

## Comprobación reproducible

Ejecutar node --test tests/moodboard.browser.test.cjs con Playwright y Chrome disponibles. Comprobar en el proyecto de ejemplo que el salón ofrece roble y nogal, las dos imágenes difieren, el título identifica la revisión y el proyecto serializado coincide antes y después. Probar también el retorno desde Render y revisar oclusiones antes de entregar.

![Comparación en móvil emulado, vivienda de ejemplo](movil.png)

## Límites

El selector usa los materiales del visor. Queda validar los productos personalizados del profesional. Una imagen por acabado permite girar en un punto fijo. El MP4 de giro y la respuesta compartida por el cliente aún requieren verificación de extremo a extremo con este origen. Faltan teléfono físico, persistencia de la elección en P7 y aprobación explícita para aplicar cambios. Nunca se aplican automáticamente.

### Preview b4fd56b · 12/12

Chrome de escritorio desde Render y móvil emulado desde Material board descargaron la comparación del salón de ejemplo. El HTML se abrió sin conexión y permitió preparar la respuesta con nombre de proyecto, estancia, huella corta y preferencia por nogal. No se envió el mensaje. La exportación en escritorio produjo H.264, 2560 × 1440, 25 segundos, 600 fotogramas, 11,9 MB. FFmpeg decodificó todo el archivo con -xerror sin errores. SHA-256 de la muestra 8fc36487ab18b293a44ab9eb7d56d964972fa1c15e2f9b36fa5b85dec2a39491. Esta prueba cubre la exportación local. No acredita carga a P7.

### Revisión del profesional · 12/12

En Material board o Render, seleccionar la estancia y los dos acabados en el orden de la entrega. Abrir «Revisar respuesta del cliente», pegar la respuesta completa y pulsar «Comprobar elección». El profesional debe verificar al remitente y la propuesta mostrada antes de confirmar. El identificador se calcula localmente por opción sobre la entrada, los datos completos de la planta, la estancia y los materiales elegidos. No acredita identidad ni sustituye una autorización. Una copia o una revisión diferente requiere volver a generar las vistas.

La escritura usa la validación del editor, guardado obligatorio e historial. La prueba de navegador abre el HTML descargado sin red, rechaza dos códigos y un código alterado, invalida la confirmación si se edita el proyecto y comprueba la aplicación y Deshacer. 5/5 en tests/moodboard.browser.test.cjs. Pendientes recepción directa privada en P7, auditoría de la respuesta, vista del coste antes de aplicar y prueba física. Los HTML antiguos siguen siendo legibles, pero carecen de código de comprobación.

### Diferencia económica por estancia · 12/12

La vista del profesional en Material board y Render calcula el área con FloorPlanQuantities.room y usa FloorPlanBudget.calculateItem para cada alternativa. Se admite solo una línea de suelo por m² revisada del presupuesto guardado del proyecto, con medición completa. Se muestra importe neto, precio por m², merma y diferencia B menos A. Una referencia ausente o sin revisar no se sustituye por cero. Si cambia la estimación durante la confirmación, se pide comprobar de nuevo la elección.

Ejecutar node --test --test-concurrency=1 tests/budget*.test.cjs tests/moodboard.browser.test.cjs con Playwright, Chrome y THREE_LOCAL_DIR. Resultado local 87/87. El ensayo a 390 px comprueba dos precios manuales revisados con distinta merma, un precio sin revisar y un presupuesto vacío. La lectura no cambia proyecto ni presupuesto. La estimación no se envía en el HTML ni sustituye al presupuesto formal. Un material sin partida en la vivienda requiere una futura oferta explícita de catálogo.

### Recuperación del archivo de trabajo · 12/12

En Material board o Render, generar la comparación y pulsar «Guardar archivo de trabajo». El profesional conserva el fichero .rubik360 en privado. Para retomarlo, abrir la misma revisión de la vivienda y elegir «Recuperar comparación guardada». Se restauran la estancia, los dos materiales y las imágenes sin volver a renderizar. Los precios se consultan de nuevo en el presupuesto actual. Para el cliente descargar el HTML desde la vista de entrega.

El formato rubik360-v1 guarda dos JPEG de 3072 × 1536, la posición de captura, títulos, códigos, revisión y referencias. Límite de 32 MiB. El SHA-256 del contenido detecta daños accidentales. No acredita al remitente ni cifra el archivo. Usar copias propias. El HTML excluye la cámara, los identificadores internos y los precios. Sin sincronización en P7.

La prueba «proyecto abierto» verifica descarga, rechazo de checksum incorrecto y de otra revisión, recuperación del selector y HTML idéntico byte a byte. Presupuesto y Material board pasan 87/87 en Chrome local.

### Ensayo del giro y retorno a Render · 12/12

En la Preview de 867255a, Chrome de escritorio a 1440 px en Render y 390 px en Material board. Se recuperó la pareja de la estancia Salón del ejemplo abierto. En ambos casos se comprobó la igualdad del HTML antes y después y la integridad del proyecto. En Material board se descargó el giro generado desde la pareja recuperada. FFprobe informó de H.264, 2560 × 1440, 24 fps, 600 fotogramas, 25 s y 11 676 382 bytes. FFmpeg con -xerror decodificó todo sin errores. SHA-256 de esta muestra fb421447dfecce74e8642d6d57435f8c34ae973656b0efcfd141f5c6cd7acfdb. El vídeo se genera en el navegador. No demuestra el servicio Blender, P7 ni rendimiento en teléfono físico.

Durante el ensayo Render recompuso sus ajustes y plegó el selector. Este cambio conserva el panel abierto al redibujar los ajustes en la misma entrada, idioma y revisión. La prueba cambia la salida y comprueba la estancia y el acabado. Regresión local de presupuesto y Material board con la prueba añadida, 88/88.
