# Salón 360° con dos acabados · prueba local SCULPT

12 de diciembre de 2026. Candidata de referencia [#351](https://github.com/Juanmaes83/floorplan-3d/pull/351), commit 9258f661f09ffe5fd14b19cfe1dd5daa65b28c9b y árbol e154d87abff3e44c6987a7b68dce8dca3859ff87. Laboratorio posterior e independiente, excluido de Vercel. No cambia el comportamiento de P12 ni P7.

## Objetivo y prioridad

Prioridad inmediata tras el transporte de materiales. Un interiorista podrá enseñar cómo cambia el suelo en el mismo salón sin mover al cliente de posición. El cliente podrá girar, comparar la veta junto a los muebles y revisar ambas opciones desde el móvil. Los siguientes cortes de madera procedural y mejora del render fijo no son necesarios para comprobar esa decisión.

1. Material board → comparar dos acabados de una estancia. Conservar los dos identificadores, escala, revisión y cámara. Nunca sobrescribir la elección vigente al previsualizar.
2. Render → Comparar en 360°. Abrir con el suelo visible y un divisor. Permitir alternar y arrastrar sin reiniciar la vista. Mantener captura fija para equipos incompatibles.
3. Entregar → Visita 360° comparativa. Adjuntar la comparación a P7 con su revisión y permitir al cliente indicar A o B. La elección requiere confirmación del profesional antes de cambiar el proyecto. El vídeo de giro es una exportación adicional.

## Reproducción del banco

Usar solo los GLB de demostración generados por tests/sculpt-material-render.browser.test.cjs con QA_SHOTS en una carpeta de entrada. Comprobar los nombres salon-roble.glb y salon-nogal.glb. La posición de cámara y la luz de área son específicas de esta vivienda. No aceptar ZIP o scripts enviados por usuarios. Blender 5.2.1 con OptiX, Python 3, Node, Playwright, Chrome y FFmpeg con libx264. Configurar CHROME y ejecutar desde una carpeta vacía con rutas absolutas.

    python <repo>/labs/salon360/worker.py <entrada> --blender <ejecutable>
    node <repo>/labs/salon360/movil.cjs

El proceso escribe job.json con estado y huellas. Genera dos panorámicas Cycles 6144 × 3072 a 24 muestras, una comparación HTML autónoma y dos vídeos. El giro se obtiene proyectando cada panorama en WebGL2 desde un punto fijo y desplazando el divisor entre los fotogramas 270 y 330. No hay desplazamiento físico de cámara ni generación de 600 escenas Blender. El techo, la iluminación de prueba y la posición requieren revisión por estancia. Se comprueba que los archivos difieren, sin garantía automática de que solo cambie el material fuera del banco de N3.

## Resultados

- Chrome 390 × 844 y 2560 × 1440. Cambio de acabado, recuperación de la comparación y giro por teclado correctos. Emulación táctil 360 × 740, sin desbordamiento y con arrastre verificado. Diferencia media por canal al girar 360 grados con roble fijo de 0,00029 sobre 255. Pendiente móvil físico.
- Original de 12 246 509 bytes. MP4 H.264 High 2560 × 1440, 600 fotogramas, 24 fps, 25 s. Aceptado por validateOutput. Copia de 3 286 232 bytes a 1280 × 720 aceptada por deliveryCheck. Decodificación íntegra de ambas. Huellas en evidencia.json. Solo la copia entra en los 4 MiB de P7. No se ha compartido en línea.

## Del proceso local al servicio

El proceso local demuestra la generación sin proveedor de pago. La interfaz de #351 sigue simulada. Para P12 el trabajador de RUBIK debe usar el kit aprobado y el guion Desde el paisaje sobre entradas validadas del proyecto. El profesional no debe instalar Blender. Reutilizar submit, status y cancel con identificador persistente, revisión y deduplicación, aislamiento por proyecto, cancelación real, reanudación, límites y caducidad. Probar cierre de pestaña, cambio de proyecto, acceso autorizado del cliente sin cuenta Vercel y retirada del enlace. Conservar original y copia ligera identificados por separado. Condicionar almacenamiento externo y gasto a aprobación de Juanma.

## N1 independiente

Kit 459e6de9, 7/7 renders privados. f60 muestra cuatro esquinas cerradas y una franja negra junto a la curva superior derecha. Revisar la unión del relleno de asfalto con la calzada y las cotas antes de atribuir causa. f200 mejora la lectura de la acera. f263 oculta el acceso bajo los rótulos. Reencuadrar o reservar banda sin perder atribución ni aviso de senda inferida. Contrastar la senda con el profesional. Repetir solo las vistas afectadas tras la corrección. Sin aprobación para rodaje completo.

## 12/12 · Piloto P12 de operador

Iniciar servicio.py con los GLB ya aprobados como se indica arriba. Servir la aplicación de desarrollo en 127.0.0.1 y abrir /?pelicula-proveedor=laboratorio. Entrar en Entregar y abrir la ficha P12. «Blender local · Solo salón de ejemplo» abre el servicio en otra pestaña. Este acceso solo existe en el entorno local indicado. No envía el proyecto ni registra esta película de ejemplo como entrega del proyecto.

Cada intento nuevo usa una carpeta attempt- independiente. La pantalla muestra fases según los archivos disponibles, permite cancelar el proceso y volver a intentar. Volver a abrir la pestaña consulta el proceso activo. Si se detiene el servidor, un trabajo terminado se reconoce por sus huellas al arrancar. Un intento incompleto se reinicia desde cero. No ejecutar dos servidores en la misma carpeta.

- python labs/salon360/test_servicio.py prueba rechazo de otro origen, petición duplicada, progreso, cancelación, reintento y fallo con un proceso desechable.
- Chrome local abrió la acción de la ficha y descargó el salón ya terminado con SHA-256 4f2f0c7b89c0ae850d33db454989a124ba680fb0d12c50b09bc88ab615e7dc38. No se repitió el rodaje.
- Pendiente integración del proveedor para proyectos del profesional, ejecución aislada, cuotas y entrega privada revocable. No abrir el servidor local a la red.

## P7 · Original de la película · laboratorio aislado del 12/12

Base 06feca8a79aaa9802cbcb78ae69f0a41ee7804b0. [I] api/share.js tiene un límite de 4 MiB y publica en Blob. Se mantiene intacto. Este ensayo en memoria reutiliza js/share-expiry-core.js y no registra rutas, almacenamiento ni permisos en Producción. No hay acceso en la interfaz. Destino previsto en Entregar → Añadir original → enlace privado y Mis publicaciones → Retirar.

[E] Desde la raíz ejecutar `node --test tests/p7-original.test.cjs tests/share-api.test.cjs tests/unshare-api.test.cjs tests/gov08-s3-expiry.test.cjs`. 38/38. El profesional inicia una entrega de hasta 64 MiB. Se aceptan partes consecutivas de 1 MiB y reintentos idénticos. Solo se puede recuperar el archivo completo tras comprobar su longitud, firma inicial ftyp y SHA-256. El destinatario no puede publicar ni retirar. Se probaron huecos, partes dañadas, caducidad y revocación durante y después de la carga.

[E] Ensayo adicional con el giro del ejemplo de 867255a en lugar del archivo simulado. 12 partes, 11 676 382 bytes. Comparación Buffer.equals correcta, SHA-256 fb421447dfecce74e8642d6d57435f8c34ae973656b0efcfd141f5c6cd7acfdb. FFmpeg -xerror decodificó la descarga entera. Se denegó la lectura a otro identificador y al destinatario después de retirar. No se publica el binario.

[V] Solo contrato de proceso local. Identidades simuladas, una instancia por publicación y sin autenticación de red. El encabezado de publicación no autoriza a nadie. ftyp no acredita un MP4 válido. La memoria se pierde al reiniciar y la expiración se comprueba al acceder. Falta integrar una sesión verificada, autorización por entrega, validación multimedia, cuotas, persistencia privada con limpieza, pruebas HTTP y móvil. Una descarga previa no se puede retirar. Mantener el límite vigente en P7 hasta validar el circuito completo y disponer de autorización para almacenamiento y coste.

### P7 · Descarga HTTP local · 12/12

Base 4b37adb9de9f5213672a1a4a797c130fe7b7007f. [I] original-http.cjs solo escucha en 127.0.0.1 con puerto efímero al arrancar desde el banco. No hay rutas de producción ni interfaz publicada. El banco prepara la entrega dentro del proceso. GET y DELETE utilizan sesiones efímeras creadas por el banco. La URL sola no concede permiso. Se consulta el mismo contrato de original y caducidad en cada petición. La retirada afecta a una única publicación y solo corresponde a su propietario.

[E] Ejecutar `node --test tests/p7-original*.test.cjs tests/share-api.test.cjs tests/unshare-api.test.cjs tests/gov08-s3-expiry.test.cjs`. 40/40 en Node 24.14.1. Dos destinatarios, archivos distintos, acceso cruzado denegado, retirada sin afectar al segundo archivo, caducidad en el instante previsto y descarga sin caché con resumen SHA-256. Ensayo HTTP adicional con la película del salón de 11 676 382 bytes. Misma huella que en el ensayo anterior, igualdad byte a byte y decodificación completa con FFmpeg. Un tercero y el destinatario tras la retirada recibieron 404.

[V] Solo se prueba HTTP local de descarga y retirada. No se ha implementado la subida por red, autenticación de usuarios de RUBIK, almacenamiento duradero ni distribución de permisos. Siguiente paso en laboratorio, envío de partes por HTTP desde la sesión del profesional, con límites, recuperación y comprobación de la entrega antes de mostrarla al destinatario. No publicar secretos en la URL o el HTML.

### P7 · Subida HTTP reanudable · 12/12

Base d8bed9555821931cf1aada7b8ff94713a8224d64. El banco reserva la publicación con propietario, destinatario, tamaño y SHA-256 de confianza. Solo el profesional consulta GET progress, envía PUT con índice desde cero y confirma con POST finish. Cada petición se limita a 1 MiB con longitud declarada. Ante una interrupción se consulta el índice siguiente. Un reintento idéntico no duplica datos. Si la integridad falla al cerrar, se descarta la carga y hace falta una nueva reserva. El cliente no recibe bytes hasta completar y verificar el archivo.

[E] Repetir el comando del apartado HTTP anterior. 43/43 en local. Se cubren huecos, repeticiones, reanudación, parte alterada, confirmación repetida, exceso de tamaño, retirada y acceso prematuro. Con el giro 1440p de 867255a se enviaron cinco partes, se consultó el avance y se enviaron las siete restantes. Antes de confirmar se obtuvo 404 incluso con las doce partes recibidas. Tras confirmar, igualdad exacta de los 11 676 382 bytes y decodificación completa en FFmpeg.

[V] Solo se conserva el avance mientras vive el proceso local. La reserva sigue siendo interna. Siguiente paso, probar una interrupción real del cliente y reanudación desde navegador en el laboratorio. La autorización del usuario de RUBIK, almacenamiento externo y activación pública siguen pendientes.

### P7 · Recuperación en Chrome · 12/12

Responsable Codex. Base 029ad0862a5aebace357387839efd7e2e22efc18. El laboratorio ofrece al profesional GET /original/{id}/upload con su sesión de prueba. El selector comprueba el SHA-256 completo antes de enviar partes y consulta el progreso del servidor. Tras cerrar la pestaña se vuelve a seleccionar el archivo. La selección de un MP4 distinto no sobrescribe la carga. No se guarda el archivo ni la sesión en almacenamiento del navegador.

[E] Con Playwright disponible y CHROME apuntando al ejecutable, ejecutar desde la raíz `node labs/salon360/reanudar.cjs ruta/al/ejemplo.mp4` con un MP4 sintético de más de 5 MiB y hasta 64 MiB. El ensayo intercepta la respuesta a la quinta parte una vez recibida en el servidor, corta la comunicación y cierra la página de 1440 px. Abre otra sesión de navegador a 390 px con la misma identidad de prueba, rechaza un fichero alterado del mismo tamaño y reanuda desde la sexta parte. Se valida el ancho del documento en ambos tamaños.

Resultado con el giro de ejemplo de 867255a, 12 solicitudes PUT para 12 partes sin repeticiones. Archivo recuperado idéntico de 11 676 382 bytes. El contexto del destinatario usa peticiones HTTP de Playwright. No puede abrir la página del profesional ni descargar antes de verificar o después de retirar. Regresión local P7 y GOV-08 de 43/43.

[V] Falta el recorrido visual del destinatario en navegador móvil, incluida la descarga y su comprobación. La página del profesional solo vive en el banco local, las sesiones las prepara el ensayo y el servidor debe permanecer activo. No hay datos reales, publicación en P7 ni almacenamiento contratado.

### P7 · Descarga del cliente en Chrome móvil emulado · 12/12

Responsable Codex. Base 6dfb44b8ffc127fbda436358c804f32ddd01ba5c. Acceso exclusivo del banco local en GET /original/{id}/client con sesión de prueba autorizada. El cliente ve el tamaño y la fecha local de caducidad. Al pulsar «Descargar MP4 original» se comprueban tamaño y SHA-256 contra los metadatos de la entrega antes de iniciar la descarga. El cliente puede reintentar tras un fallo de integridad. Una entrega retirada o caducada pide solicitar otro enlace. La retirada no borra archivos ya guardados.

[E] Repetir reanudar.cjs con el ejemplo de 867255a. Chrome emulado a 390 px con interacción táctil y sin desbordamiento horizontal. La respuesta alterada del mismo tamaño no produjo descarga. Tras reintentar, una única descarga RUBIK.mp4 de 11 676 382 bytes idéntica al original. Una nueva pulsación tras la retirada queda bloqueada. El visitante sin sesión no obtuvo página, metadatos ni vídeo. Regresión local P7 y GOV-08 de 44/44, incluida la caducidad exacta.

[V] Sigue fuera del producto. Prueba en Chrome de escritorio con emulación, sin teléfono físico ni Safari. El cálculo usa el fichero completo en memoria hasta el límite del banco de 64 MiB. No activar almacenamiento ni compartir datos de clientes. Quedan la autenticación real, la persistencia, la integración visual con Entregar y las pruebas físicas.
