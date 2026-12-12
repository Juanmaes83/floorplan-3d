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
