# Comparar los suelos de una estancia · 12 diciembre 2026

Rama de desarrollo sobre #354. En Material board o Render, abrir «Comparar dos suelos de mi proyecto · 360°». Elegir una estancia de la planta activa, dos acabados y generar. La aplicación busca una posición interior libre, toma dos vistas de 3072 × 1536 desde el mismo punto con la escena WebGL y devuelve al usuario al proyecto. El cambio de material es temporal. La huella corta identifica la instantánea del proyecto.

## Comprobación reproducible

Ejecutar node --test tests/moodboard.browser.test.cjs con Playwright y Chrome disponibles. Comprobar en el proyecto de ejemplo que el salón ofrece roble y nogal, las dos imágenes difieren, el título identifica la revisión y el proyecto serializado coincide antes y después. Probar también el retorno desde Render y revisar oclusiones antes de entregar.

![Comparación en móvil emulado, vivienda de ejemplo](movil.png)

## Límites

El selector usa los materiales del visor. Queda validar los productos personalizados del profesional. Una imagen por acabado permite girar en un punto fijo. El MP4 de giro y la respuesta compartida por el cliente aún requieren verificación de extremo a extremo con este origen. Faltan teléfono físico, persistencia de la elección en P7 y aprobación explícita para aplicar cambios. Nunca se aplican automáticamente.
