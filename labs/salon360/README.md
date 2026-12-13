# Salón 360° con dos acabados · prueba local SCULPT

12 de diciembre de 2026. Candidata de referencia [#351](https://github.com/Juanmaes83/floorplan-3d/pull/351), commit 9258f661f09ffe5fd14b19cfe1dd5daa65b28c9b y árbol e154d87abff3e44c6987a7b68dce8dca3859ff87. Laboratorio posterior e independiente, excluido de Vercel. No cambia el comportamiento de P12 ni P7.

[Piloto posterior con JSON de proyecto, estancia y Villa Linde](PROYECTO-LOCAL.md) · 13/12/2026.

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

## P12 · Aislamiento de entradas y archivos de salida · 12/12

Responsable Codex. Base 06feca8a79aaa9802cbcb78ae69f0a41ee7804b0 de #355. Rama independiente de P7. [I] El servicio ya verificaba dos GLB al arrancar, pero el proceso de rodaje volvía a leer los originales sin verificar su identidad. También podía cambiar un archivo después de verificar el informe y antes de descargarlo.

Ahora el proceso comprueba de nuevo las dos huellas de evidencia.json y crea copias propias en approved dentro de cada intento antes de invocar Blender. Límite por GLB de 32 MiB, por salida de 64 MiB y por informe de 64 KiB. Se rechazan archivos vacíos, no regulares y enlaces en las hojas. Al descargar se verifica el contenido que se va a enviar frente a la huella retenida al completar el trabajo. Si cambia, se devuelve 409. Se mantiene la ruta local Entregar → P12 → Blender local en el puerto 8741. El parámetro --port 0 permite probar varias instancias en puertos separados con carpetas diferentes.

[E] Desde la raíz ejecutar python -B labs/salon360/test_isolation.py y python -B labs/salon360/test_servicio.py. Cuatro casos correctos de aislamiento, incluido rechazo de GLB alterado antes de Blender, y protocolo de envío único, cancelación y reintento correcto con trabajador simulado. Comprobada por separado la copia de los dos GLB aprobados de 13 557 880 bytes cada uno en carpeta temporal. Sin nuevo render ni material privado en GitHub.

[V] Solo banco de confianza local. Estos controles no aíslan el proceso a nivel de sistema operativo ni autentican a distintos usuarios. No ejecutar dos instancias con la misma carpeta. El directorio y los informes existentes deben estar bajo control del operador. Siguiente paso, impedir la doble ejecución sobre una misma carpeta y restringir estado, generación, cancelación y descargas a la sesión autorizada. Mantener la lista cerrada de entradas hasta disponer de aislamiento para trabajos inéditos. Sin cambios en Producción ni gasto.

### P12 · Exclusión y sesión del operador · 12/12

Base d1e90539. El servicio local imprime la dirección y una clave temporal en la consola privada del operador. En Entregar → P12 → Blender local, introducir esa clave en la pestaña del laboratorio. No incluir la consola en evidencias. Al reiniciar, usar la clave nueva. La sesión se conserva en una cookie HttpOnly SameSite Strict. Se exige para estado, archivos y operaciones. Generar y cancelar también requieren el origen y el identificador de la página.

La carpeta base queda reservada por el proceso HTTP y cada intento por su trabajador. Los archivos .rubik-p12.lock permanecen en disco. No borrarlos. El sistema operativo libera el bloqueo al salir. Si se cierra el servicio y el trabajador sigue vivo, abrir el servicio en la misma carpeta e iniciar sesión con la nueva clave. Consultar el procedimiento del 13/12. Se recupera el último resultado completo verificado.

[E] Windows, Python 3.11.9, test_isolation.py 7/7 y test_servicio.py correcto. Dos instancias, carpeta ocupada, trabajador superviviente simulado, recuperación de un resultado sintético, sesión anterior invalidada y operaciones sin sesión denegadas. Chrome a 390 px con la pareja aprobada, clave errónea rechazada, acceso correcto y estado denegado en otro contexto.

[V] Solo para equipo local de confianza. Las cookies no aíslan servicios de diferentes puertos del mismo host. No representa identidad multiusuario. Falta probar interrupción con Blender real y el intervalo entre lanzamiento y adquisición del bloqueo del trabajador. No se autorizan entradas arbitrarias. Sin cambios en Producción.

### P12 · Arranque tardío, cancelación y reintento · 12/12

Responsable Codex. Base 8292c695. Al lanzar un intento desde el servicio, el trabajador debe tomar el bloqueo y consumir un permiso de un solo uso. Al recuperar una carpeta, el servicio retira permisos pendientes bajo el mismo bloqueo. Si el trabajador sigue activo, no se permite el segundo servicio. Una cancelación confirmada se conserva al volver a abrir la carpeta. El reintento crea otro directorio.

[E] Windows, Python 3.11.9, Blender 5.2. Ejecutar python -B labs/salon360/check_blender.py CARPETA_GLB EJECUTABLE_BLENDER con la pareja aprobada. El ensayo usa una carpeta temporal y dos puertos locales efímeros. Reprodujo un 503 al cancelar con el límite anterior de 10 segundos. Ahora se esperan hasta 20 segundos al finalizar el árbol de procesos y, si el comando falla, se comprueba si el trabajador ya salió. El ensayo final detectó Blender en ejecución y verificó dos cancelaciones con salida del proceso hijo. Entre ambas reinició el servicio, recuperó el estado cancelado y lanzó un nuevo intento. test_isolation.py 8/8 y test_servicio.py correcto.

[V] Se probó cancelar y luego reiniciar. La caída abrupta con trabajador superviviente solo se simuló en las pruebas de bloqueo. No se generó una nueva película completa. Falta ensayar esa caída con Blender real, controlar procesos huérfanos y validar límites de recursos antes de ampliar entradas. La clave y la carpeta de trabajo son privadas.

### P12 · Caída del servicio con Blender en marcha · 12/12

Responsable Codex. Base 08edeca4967fd5f19f76a0008bc9e3a552459396 de #357. La pestaña y la ruta de uso siguen siendo las del piloto local. El trabajador ahora lee de un canal vacío y escribe en .worker.log privado de su intento. Así puede seguir trabajando cuando desaparece la consola del servicio HTTP. El registro queda fuera de las tres descargas admitidas. No compartirlo ni publicarlo.

**Reproducción.** Windows, Blender 5.2, pareja de GLB aprobada, Python 3.11, FFmpeg y Node con Playwright y CHROME. Desde la raíz, ejecutar en un directorio padre privado ya existente con espacio para un rodaje completo:

    python -B labs/salon360/check_recovery.py ENTRADA_GLB BLENDER_EXE PADRE_PRIVADO

El ensayo crea una carpeta nueva, arranca el servicio local en puerto efímero, se autentica y solicita una película. Interrumpe únicamente ese servicio HTTP mientras Blender trabaja. Abre el servicio de sustitución durante el rodaje. Comprueba que otra instancia simultánea no puede abrir la carpeta ocupada y espera al cierre del intento desde la nueva sesión. Descarga los tres archivos y compara SHA-256 con job.json. Un segundo POST de generación debe conservar un único intento. El directorio queda en privado. Si se agota la espera de 30 minutos, comprobar primero el estado del trabajador. No lanzar otro rodaje a ciegas.

[E] Recuperación completa en 95,8 s incluido arranque y comprobación, con una sola ejecución de la pareja. Windows, Chrome en escritorio, un ensayo. Test sintético adicional de escritura tras perder la consola. test_isolation.py 9/9 y test_servicio.py correcto. Los dos MP4 H.264 tienen 600 fotogramas, 24 fps y 25 s. FFprobe y decodificación completa con FFmpeg -xerror correctos. Revisión visual de cinco muestras del original.

|Archivo|Bytes|SHA-256 de la muestra|
|---|---:|---|
|Salon360.html|2022306|3a15e054ca21754b154eada854d7b63be767066ba0ccbbec32d26ce6855896a4|
|salon.mp4 · 2560 × 1440|12249736|44996cf9f827462e8365e9718e3ef84f4bcd9d944a32824f6f237732cae56131|
|salon-preview.mp4 · 1280 × 720|3260495|6806ec8bb27e07fcd0d22da9b26196cb3925bfcc7c22071c0767bab4f420161e|

[V] Alcance limitado a caída del proceso HTTP con trabajador vivo. No demuestra recuperación ante reinicio del equipo o pérdida del propio trabajador. La actualización del 13/12 sustituye la espera manual. Se conserva la restricción a los dos GLB de ejemplo. Sin proveedor externo ni cambios de Producción.

### P12 · límites y control de imagen del piloto · 12/12/2026

[E] Con un límite de 8 GiB Blender llegó a guardar imágenes tras indicar un fallo de asignación de memoria. El original de 6 038 453 bytes se decodificaba, pero quedaba negro desde 13,75 hasta 24,958 s. Se descartó junto con su copia. Se comprueba ahora el registro de Blender de cada acabado antes del montaje y se decodifican ambos MP4 con FFmpeg y blackdetect (d=0.1, pix_th=0.07) antes de dar el trabajo por terminado. Este umbral solo corresponde al salón sin fundidos. Al recuperar resultados anteriores también se buscan señales de falta de memoria en el registro del trabajador si existe. No hay análisis retroactivo de vídeo al descargar.

En Windows de 64 bits, el trabajador se asigna a un [grupo de procesos](https://learn.microsoft.com/en-us/windows/win32/procthread/job-objects) antes de lanzar Blender. Si Windows deniega la asignación, se interrumpe el intento. El trabajador mantiene el único identificador del grupo. Su cierre termina los descendientes. El servicio HTTP queda fuera. Se admiten [32 procesos activos](https://learn.microsoft.com/en-us/windows/win32/api/winnt/ns-winnt-jobobject_basic_limit_information) y se limita la [memoria comprometida conjunta](https://learn.microsoft.com/en-us/windows/win32/api/winnt/ns-winnt-jobobject_extended_limit_information) a 16 GiB. Cada subproceso dispone de hasta 900 s y se descuenta el tiempo consumido de un presupuesto de 1800 s. Sigue pendiente limitar disco y GPU. Solo se admiten los dos GLB aprobados.

[E] Con 16 GiB y Blender real, check_recovery.py recuperó un único intento tras la caída HTTP en 97,8 s. Pico de memoria comprometida del grupo de 8 976 572 416 bytes. Después del ensayo se ejecutó el nuevo verificador de vídeo por separado sobre los cuatro MP4. Rechazó los dos del ensayo de 8 GiB y aceptó ambos del de 16 GiB.

|Archivo recuperado|Bytes|SHA-256|
|---|---:|---|
|Salon360.html|2022322|17883e58b5a24d27b67b395563a13793609efe2b8247fada48e51eeffc778114|
|salon.mp4 · 2560 × 1440|12242954|ec4ea62ae31a123acf34c2c5309ccd966d4191f8d694c6a3db7196ecc78ff3b7|
|salon-preview.mp4 · 1280 × 720|3244024|387c3401fcaf55942ba340ae8e3278da26c6d01afd71daff8921f0f16dd103bd|

[E] Desde la raíz, test_worker_job.py comprueba el rechazo del sistema y la salida de los descendientes sin cerrar un proceso ajeno (2/2). test_isolation.py 12/12 y test_servicio.py correcto. Los dos últimos comandos requieren la pareja aprobada en una carpeta privada y el ejecutable de Blender. Se confirmó la salida de Blender al interrumpir su trabajador y se probaron dos cancelaciones con reinicio y reintento.

    python -B labs/salon360/test_worker_job.py
    python -B labs/salon360/test_isolation.py
    python -B labs/salon360/test_servicio.py
    python -B labs/salon360/test_worker_job.py --blender ENTRADA_GLB BLENDER_EXE
    python -B labs/salon360/check_blender.py ENTRADA_GLB BLENDER_EXE

### P12 · comprobar el disco antes del rodaje · 13/12/2026

[I] En el piloto local, al pulsar «Generar película con Blender» se comprueba el volumen de destino antes de crear cada intento. Se exigen 512 MiB libres como margen provisional para la pareja de ejemplo, imágenes intermedias, registros, HTML y dos MP4. El trabajador vuelve a comprobarlo antes de copiar los GLB, también si se invoca directamente. El primer control rechaza la falta de espacio con HTTP 507 y la imposibilidad de abrir el destino con 503. Se explica cómo corregirlo y se permite reintentar sin recargar. «Cancelar rodaje» permanece oculto mientras no hay rodaje. Las descargas de trabajos verificados no dependen de este mínimo.

[E] test_isolation.py 14/14, incluidos el límite exacto y un byte menos, falta de espacio y error de acceso simulados con servidor HTTP real. Se confirmó que ambos rechazos dejan cero intentos y que el reintento crea uno. test_worker_job.py 2/2 y test_servicio.py correcto. Interfaz probada en Chrome a 360 y 1280 px con respuestas simuladas de 507 y 503, reintento, cancelación y ausencia de desbordamiento horizontal. Sin render nuevo.

[V] El control inicial no reserva disco ni limita la cuota. Otras aplicaciones pueden consumir el espacio mientras se trabaja. Si el segundo control falla, el servicio registra el intento como fallido. No se eliminan trabajos ni se cubren discos temporales externos. Pendientes pruebas con otros proyectos antes de ampliar el piloto.

### P12 · reabrir el servicio durante el rodaje · 13/12/2026

[I] Tras un cierre inesperado del servicio HTTP, relanzarlo con las mismas carpetas. Abrir la dirección de la nueva consola e introducir su clave. El operador verá «Recuperando el rodaje anterior». El navegador consulta el estado cada dos segundos. El servicio conserva la exclusividad de la carpeta base y respeta el bloqueo del trabajador. Mientras espera rechaza generar y cancelar (409) y oculta los archivos. Al liberarse el intento, verifica las huellas y muestra los tres enlaces. Sin resultado válido permite reintentar manualmente.

[E] check_recovery.py con Blender real en Windows, pareja de ejemplo, un intento en 100,6 s. Se rechazó el segundo servicio simultáneo y se verificaron las descargas tras recuperar el control. Registro privado inaccesible por HTTP. Aislamiento 15/15, procesos 2/2 y protocolo correcto. Chrome a 360 y 1280 px con estado simulado pasó de espera a descargas sin enviar órdenes ni desbordar la pantalla.

|Archivo|Bytes|SHA-256|
|---|---:|---|
|Salon360.html|2022434|58271af8108f0052952f584731d027a97d568235ef23d6941789dbd144c6f4b2|
|salon.mp4|12246710|fb0b37bbf4ba8efaa1822abac12040ba7650062e53f180a7cc6f21c5f7604a8e|
|salon-preview.mp4|3257025|1c2bc56f505fc56416057c9c615c5488dda66ffe5c7f8020ab372384a3867451|

[V] Solo se observa el bloqueo. Si persiste, comprobar el trabajador y los permisos desde el equipo del operador. No borrar archivos de bloqueo. La sesión nueva no puede detener el proceso heredado. No se reanuda el cálculo tras apagar el equipo.

### P12 · espera prolongada o carpeta inaccesible · 13/12/2026

[I] Al reabrir el servicio, si un intento mantiene el bloqueo, la sesión sigue en consulta. Tras 30 minutos desde el arranque de este servicio, se pide al operador revisar el proceso. Si falla el acceso a la carpeta del intento o a su bloqueo, se pide revisar el acceso. En ambas situaciones se consulta cada diez segundos y se mantienen bloqueadas las descargas, la generación y la cancelación. Una vez recuperado el acceso y liberado el bloqueo se verifican los resultados habituales. Ningún aviso borra archivos ni inicia un segundo rodaje.

[E] test_isolation.py 16/16, incluido un bloqueo inaccesible simulado en una carpeta temporal seguido de una espera con reloj adelantado, rechazo de ambas órdenes y liberación sin resultado válido. test_worker_job.py 2/2 y test_servicio.py correcto. En Chrome, cuatro casos con estados simulados a 360 y 1280 px mostraron los dos avisos y pasaron a las descargas automáticamente sin enviar órdenes ni desbordar la pantalla.

[V] El tiempo mide la espera desde el reinicio del servicio. No permite conocer la edad real del proceso ni deducir si se ha bloqueado. El servicio necesita acceso a la carpeta base para arrancar. Se conserva la prueba previa con Blender, sin repetir el rodaje para estos avisos.
