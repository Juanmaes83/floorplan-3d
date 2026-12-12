# Entrega comparativa 360° · SCULPT

Base master 609bf03df61f66fba271c0e3f25b5b3b2d681a79. La fusión de #351 conserva el árbol e154d87abff3e44c6987a7b68dce8dca3859ff87. [Resultados de los 49 flujos del corte anterior](../../labs/salon360/CI-351.md). La promoción del dominio público se autoriza por separado.

## Uso

1. Desde Entregar → Material board o Render, abrir Comparar acabados 360°. La primera vista es el salón de ejemplo. La geometría del proyecto abierto y sus acabados permanecen intactos.
2. En Mis panorámicas introducir proyecto, estancia, revisión y nombres. Elegir dos fotos esféricas 2:1, mismo tamaño y cámara. Revisar a mano el registro de los bordes. Las fotos permanecen en la pestaña. Se vuelven a codificar como JPEG para la comparación.
3. En Vídeo y entrega, generar el giro MP4 de 25 segundos. El navegador debe admitir WebGL2 y WebCodecs H.264. Descargar el original de 2560 × 1440 o usar Compartir original si el dispositivo admite compartir archivos. El giro mantiene posición fija. Puede consumir memoria en móvil.
4. Descargar el HTML autocontenido y enviarlo como adjunto por un canal privado. Para el ejemplo también hay enlace de cliente. Las dos imágenes van dentro del archivo. La copia descargada no se puede revocar.
5. El cliente abre el HTML en un navegador compatible, gira, compara y pulsa un acabado y Comunicar elección. Selecciona el destinatario en el sistema o copia el texto. El profesional recibe una preferencia con revisión. Debe confirmarla antes de editar. No hay registro de aprobación en servidor.

## Operación local

El servicio de labs/salon360 usa únicamente los GLB del banco aprobado. Instalar los requisitos del README de laboratorio y definir CHROME. Desde la raíz ejecutar en una terminal local

    python labs/salon360/servicio.py <carpeta-GLB> <carpeta-vacía> --blender <ruta-absoluta>

Abrir http://127.0.0.1:8741, generar y volver a consultar aunque se cierre la pestaña. Una carpeta por trabajo. Reiniciar con esa carpeta recupera un trabajo terminado si coinciden todas las huellas. Los fallidos requieren una carpeta nueva. El servicio rechaza otros orígenes, no recibe scripts ni archivos por red y enlaza exclusivamente a loopback. No exponerlo a Internet. Para cambiar el proyecto se necesita una cola autenticada, aislamiento por proyecto, cámara validada, cancelación, caducidad y almacenamiento autorizado. P12 mantiene su proveedor de demostración. La ruta de originales por archivo evita reducir calidad. No hay subida directa a P7 de más de 4 MiB.

## Pruebas

Ejecutar node --test tests/moodboard.browser.test.cjs y node --test --test-name-pattern C2-B tests/c2-render-estancia.browser.test.cjs. Para codificar y conservar el MP4 establecer RUBIK_QA_VIDEO a la ruta de salida en equipo compatible. Comprobar ffmpeg -v error -xerror -i archivo.mp4 -f null -. Se verificaron la vuelta a Entregar, selección en móvil emulado, cancelación, dos panorámicas personalizadas, entrega sin red, guardado del MP4 y coincidencia SHA-256 del original descargado del servicio. Queda la prueba en móvil físico.
