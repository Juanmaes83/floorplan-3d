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

### P12 · banco geométrico independiente · 13/12/2026

[E] Antes de calcular una película, comprobar que el punto de vista está dentro de la estancia correcta. Ejecutar desde la raíz con Node disponible y Blender 5.2.1 en segundo plano. No ejecutar el script desde una escena abierta de trabajo, ya que cada importación reinicia la escena de prueba.

    blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P labs/salon360/check_geometry.py
    node --test tests/scene-capture-core.test.mjs

El primer comando crea dos habitaciones sintéticas con Three.js y las exporta con capture y toGLB de js/scene-capture-core.js, el mismo exportador de OP-10. Cada estancia tiene dos colores de suelo. Los cuatro GLB se crean en un directorio temporal independiente del servicio y se reabren con Blender. Sin datos externos ni cambios en la lista autorizada.

|Estancia|Ancho × fondo × altura en m|Ojo de prueba en Blender (m)|
|---|---|---|
|Estrecha|2,4 × 5 × 2,6|(8, −6, 1,52)|
|Ancha|6 × 3,8 × 3,2|(−7, 4, 1,52)|

[E] Los cuatro casos conservan las distancias a las seis superficies con tolerancia de 0,1 mm. Los vértices mundiales de cada pareja coinciden y solo cambia el color difuso del suelo. La cámara fija de salon.py falla el rayo vertical al suelo en ambas habitaciones. Para OP-10 en metros se comprobó la conversión (x, y, z) → (x, −z, y). Regresión del exportador 19/19.

[V] Banco de geometría con centros conocidos. No acredita dos proyectos completos, materiales texturados, encuadre con muebles ni generación de vídeos. Antes de ampliar el piloto, calcular la posición desde la geometría importada, contrastarla con estos puntos de referencia y descartar posiciones ocupadas. Mantener el servicio limitado al ejemplo aprobado.

### P12 · elegir cámara según la geometría · 13/12/2026

[E] check_geometry.py llama a bench_camera.py tras importar cada GLB. La posición esperada solo se utiliza en las aserciones. Se identifica un único suelo por rol e identificador, se buscan hasta 289 puntos por distancia al centro y se coloca el ojo 1,52 m sobre el suelo. Se exige un margen horizontal de 40 cm y se comprueba el apoyo mediante cinco rayos verticales. La columna libre se comprueba hasta 40 cm por encima del ojo. Sin candidato se devuelve None. No se usa la cámara de otra vivienda.

Con Blender 5.2.1 los cuatro GLB recuperaron el centro esperado. Al colocar una mesa de 80 × 80 × 70 cm en el centro, la cámara se desplazó 83,3 cm en la habitación estrecha y 84,4 cm en la ancha. Ambas variantes de color conservaron exactamente la misma posición en cada habitación. Se rechazó el identificador inexistente, el suelo ocupado por completo y la obstrucción superior. Al subir las habitaciones 3 m se conservó la altura de los ojos sobre el suelo.

[V] Solo banco de geometría, sin cambios en salon.py ni en el servicio. Las cajas de los obstáculos pueden descartar posiciones libres y cinco rayos no garantizan apoyo continuo sobre suelos irregulares. El siguiente paso es probar dos proyectos exportados desde RUBIK con muebles y suelos texturados. No pasar a rodaje si la posición no está validada.

### P12 · control del salón amueblado de referencia · 13/12/2026

[E] Antes de preparar otros proyectos, se probó la regla de cámara del banco con los dos GLB texturados del salón de demostración en Blender 5.2.1. Desde la raíz, indicar el directorio privado que contiene la pareja aprobada.

    blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P labs/salon360/check_sample_camera.py -- ENTRADA_GLB

El ensayo parte de copias temporales verificadas con las huellas existentes. El suelo y el techo comparten rom_living, por lo que se exige además el rol room para identificar el suelo. Se comprueban altura de 1,52 m, UV, texturas incrustadas distintas y la misma posición en ambos acabados. Los 360 rayos horizontales por variante dan el mismo resultado. En cada una, 346 encontraron geometría, a 0,833 m como mínimo. Los otros 14 quedan pendientes de contrastar con huecos y encuadre antes de aceptar la vista.

[V] Es el ejemplo de referencia. Los dos proyectos nuevos siguen pendientes. No se generaron vídeos ni se cambió la cámara de producción. La prueba de rayos no sustituye a la revisión visual de un panorama.

### P12 · dos apartamentos sintéticos amueblados · 13/12/2026

[E] Desde la raíz, configurar CHROME y Playwright para Node. Sin P12_BENCH_SHOTS se comprueban los cuatro GLB sin guardar imágenes. Para obtener las panorámicas, indicar en P12_BENCH_SHOTS una ruta nueva.

    blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P labs/salon360/check_furnished.py

El ensayo parte del ejemplo contractual y prepara dos proyectos de laboratorio con ancho y mobiliario distintos. Cada uno se abre en un contexto de Chrome independiente, con solicitudes externas bloqueadas. Se importa cada acabado en una copia de prueba, se captura la escena texturada de RUBIK y se comprueba que la captura conserva el proyecto. Blender importa las cuatro escenas temporales, confirma anchura, cama, sofá, suelo, UV, texturas incrustadas distintas y cámara idéntica por pareja. No se modifican la lista de entradas del piloto ni la cámara del servicio.

|Estancia|Ancho interior|Posición del ojo en m|Rayos horizontales sin impacto|Panorámicas de control|
|---|---:|---|---:|---|
|Compacta|5,76 m|(0, 0, 1,52)|13/360|[Roble](furnished-qa/prj_compact-mat_wood.png) · [Nogal](furnished-qa/prj_compact-mat_walnut.png)|
|Amplia|7,36 m|(−0,409, 0, 1,52)|6/360|[Roble](furnished-qa/prj_wide-mat_wood.png) · [Nogal](furnished-qa/prj_wide-mat_walnut.png)|

[E] Revisión de las cuatro imágenes equirectangulares Cycles de 768 × 384 a cuatro muestras. Cambia el suelo y se mantienen cama, sofá, huecos y encuadre dentro de cada pareja. El sofá de la compacta cruza el borde de la proyección. La puerta exterior muestra fondo oscuro. Regresión del exportador 19/19 y check_sample_camera.py correcto con la pareja de referencia.

[V] Falta comprobar en visor interactivo la continuidad en el borde y atribuir geométricamente los rayos sin impacto a las aberturas. Ensayo de escritorio. No acredita móvil, película completa, subida de proyectos ni entrega en producción.

### P12 · continuidad del giro y salida por la puerta · 13/12/2026

[E] Ejecutar node labs/salon360/check_seam.cjs con Playwright y CHROME. Opcionalmente definir P12_SEAM_SHOTS con una carpeta nueva. El ensayo intercepta localmente la página de cliente con las cuatro panorámicas de control, sin modificar el visor. Ejecutar también check_furnished.py como arriba sin P12_BENCH_SHOTS para verificar geometría sin volver a renderizar.

- Los 13 rayos sin impacto de la compacta cruzan el plano medio de la pared sur entre x=1,202 y 1,865 m, dentro de la puerta de 1,10 a 2,00 m. Los seis de la amplia cruzan entre 2,061 y 2,556 m dentro de la puerta de 1,90 a 2,80 m. Resultado idéntico en ambos acabados. Es coherente con la abertura prevista. No acredita el entorno exterior.
- Chrome 1280 × 720 y táctil emulado 390 × 844 y 844 × 390, dos proyectos, 6/6. Mismo encuadre tras cambiar y recuperar el acabado antes y después de girar. Con el divisor al 50 % cada mitad corresponde exactamente a su imagen fuera de la franja del divisor. Tras 360 grados la diferencia media absoluta fue inferior a 0,00012 niveles por canal RGB. Sin desbordamiento horizontal.
- [Compacta en escritorio](furnished-qa/prj_compact-1280.png), [compacta vertical](furnished-qa/prj_compact-390.png) y [amplia horizontal](furnished-qa/prj_wide-844.png). Se aprecia el sofá continuo en la unión. A este ángulo concreto en vertical casi no se ve el pavimento, lo que limita la comparación.

[V] Capturas de control de baja resolución, sin dispositivo físico. Pendiente comprobar la vista inicial y elegir una inclinación que deje suficiente suelo visible sobre los controles al comparar en vertical. Los datos de puerta de la prueba corresponden solo a estos dos modelos.

### Encuadrar los dos acabados · 13/12/2026

Ejecutar `node labs/salon360/check_framing.cjs` con Playwright y Chrome como en la prueba de costura. Para guardar seis capturas, asignar una carpeta nueva a `P12_FRAMING_SHOTS`. El banco sustituye solo las dos imágenes en memoria, en el visor local de cliente. No cambia la aplicación.

En cada mitad de la comparación al 50 % medimos qué porcentaje de píxeles cambia al alternar roble y nogal con la cámara fija. Contamos diferencias RGB absolutas sumadas ≥ 60 entre cabecera y pie, excluyendo el centro. Es una aproximación que incluye luz indirecta. La tabla indica la mitad con menos cambio, en %. Móvil emulado en Chrome.

| Salón y ancho | Inicio libre | Inclinado | Sofá | Sofá inclinado | Proyecto aprox. | Propuesta |
|---|---:|---:|---:|---:|---:|---:|
| Compacto 1280 | 0 | 30,71 | 0,89 | 34,43 | 20,97 | 30,14 |
| Compacto 390 | 0 | 39,92 | 0 | 33,25 | 30,93 | 47,25 |
| Compacto 844 | 0 | 22,22 | 0,76 | 32,43 | 15,41 | 24,81 |
| Amplio 1280 | 0,91 | 4,14 | 3,22 | 37,35 | 26,40 | 36,49 |
| Amplio 390 | 3,13 | 17,62 | 16,90 | 56,27 | 64,17 | 82,18 |
| Amplio 844 | 0,81 | 1,45 | 1,56 | 33,20 | 21,39 | 30,19 |

El inicio libre (1,75 / −0,36 rad) deja un lado casi sin contraste. Inclinarlo 0,5 rad no basta en el amplio. El proyecto integrado ya tiene otra orientación (−1,42 / −0,67). La aproximamos con f297 y tres pulsaciones hacia abajo. Dos pulsaciones más (−0,86) mejoran el mínimo en los seis casos. Solo en estas muestras exigimos superar el 20 % a ambos lados en esa postura y frente al sofá inclinado (f133). Pasaron 6/6 encuadres y 6/6 regresiones de costura. Revisadas [vertical](furnished-qa/framing-prj_compact-390.png) y [horizontal](furnished-qa/framing-prj_wide-844.png).

Siguiente prueba en laboratorio. Ofrecer «Ver suelo» con retorno a la vista anterior. Evitar reorientar al cambiar de acabado o durante un gesto o película. No generalizar estos ángulos a cualquier vivienda.

### Ver suelo y volver a la vista · prototipo local · 13/12/2026

Ejecutar `node labs/salon360/check_floor.cjs` en el mismo entorno. `P12_FLOOR_SHOTS` permite guardar seis capturas en una carpeta nueva. El ensayo inyecta el botón únicamente en la copia en memoria del visor de cliente. Usa el ángulo probado en estos dos salones sintéticos. No se distribuye con el visor.

El cliente puede enfocar el suelo, comparar roble y nogal y recuperar la orientación exacta que tenía. Comprobados activación con teclado o toque, cambios de acabado sin giro, retorno tras rotación, exclusión durante arrastre y JPEG idéntico de f90 con y sin intervención previa. No se codificó una película. [Retrato](furnished-qa/floor-prj_compact-390.png) y [apaisado](furnished-qa/floor-prj_wide-844.png). Seis combinaciones correctas en dos pasadas, más 6 de encuadre y 6 de costura. Chrome con móvil emulado.

Límite reproducido. Con un desplazamiento táctil de 70 px en un único evento y liberación inmediata, Chrome recibió pointerdown y pointerup del toque siguiente sin emitir click. Con cinco movimientos y pausa de 170 ms antes de levantar el dedo se verifica el retorno. La pausa pertenece al gesto de prueba. Queda probar el gesto rápido por separado, sin introducir temporizadores en el visor ni duplicar activaciones. Pendiente móvil físico.

### Toque tras giro rápido · 13/12/2026

Ejecutar `node labs/salon360/check_swipe.cjs` y luego `node labs/salon360/check_floor.cjs`. El primero separa una página con botón nativo, sin RUBIK ni WebGL, de la prueba de activación. En Chrome 158.0.8127.108 emulado, dos pasadas dieron los siguientes resultados para el primer toque después de desplazar 70 px.

| Ancho | Un movimiento | Cinco movimientos | Con pausa de 170 ms antes de levantar |
|---|---|---|---|
| 390 | click | solo pointerdown y pointerup | click en ambos |
| 844 | solo pointerdown y pointerup | solo pointerdown y pointerup | click en ambos |

No hubo pointercancel en los tres toques perdidos de cada pasada. El fenómeno se reproduce sin el visor y puede depender de la cadencia del navegador. La prueba admite que otro dispositivo emita click en todos los casos.

En el laboratorio, `floor_touch.cjs` activa una vez al levantar el dedo sobre el botón tras un toque primario de hasta 9 px de desplazamiento. Ignora el click táctil posterior del mismo puntero. Conserva teclado y ratón. Sin temporizadores en el control. En las ocho variantes se comprueban dos toques tras giro rápido, cancelación, salida del botón y Enter. El visor de prueba también repite el giro rápido sin pausa. 6/6 combinaciones correctas, incluidas las dos capturas móviles idénticas por SHA-256 a las anteriores. Sustituye el ensayo pausado de la sección anterior. Aún hay que validar en teléfonos físicos, Safari, tecnologías de asistencia y gestos con varios dedos antes de proponer una integración. El producto no carga este módulo.

### PAN-02 · Estudio estrecho · 13/12/2026

Con P12_NARROW=1 en el entorno de la consola, ejecutar el mismo comando de Blender con check_furnished.py y las pruebas Node check_seam.cjs, check_framing.cjs y check_floor.cjs. Quitar la variable para repetir las dos viviendas anteriores. Solo P12_BENCH_SHOTS con ruta nueva vuelve a renderizar las panorámicas. El banco optativo no cambia el servicio.

- Estudio sintético de 2,64 × 5,76 m interiores con cama, sofá, ventana y puerta. [Roble](furnished-qa/prj_narrow-mat_wood.png) y [nogal](furnished-qa/prj_narrow-mat_walnut.png) exportados con OP-10, sin mutar el proyecto. Blender situó ambas cámaras en (−0,147, 0, 1,52) m. Coinciden los 360 rayos horizontales por acabado. Los 16 sin impacto cruzan el hueco de la entrada.
- En cada variante cuatro rayos verticales confirman el techo a 2,60 m y el cenital encuentra la luminaria a 2,578 m. Los seis vértices de las caras del suelo, incluidas repeticiones, respetan la escala UV de 1,80 × 0,36 m por repetición. Esto no certifica el tamaño de una lama comercial.
- Frente a la unión, el ángulo anterior (−0,86 rad) dejaba solo un 17,25 % de contraste en la mitad menos visible en escritorio. A −1,16 aún faltaba contraste en horizontal (19,15 %). El ajuste manual de laboratorio a −1,26 supera el umbral original del 20 % en los tres tamaños, con mínimo del 21,99 % en la unión. En «Ver suelo» el mínimo es 34,94 %. [Vertical](furnished-qa/floor-prj_narrow-390.png) y [horizontal](furnished-qa/floor-prj_narrow-844.png). Se pierde contexto al mirar tan abajo. Mantener el retorno voluntario.
- Chrome con móvil emulado, 9/9 verificaciones y 18/18 de regresión en las dos viviendas anteriores. Resolución de control 768 × 384. Falta elegir el encuadre según geometría sin identificar el caso por nombre, comprobar texturas propias y ensayar en móvil físico.

### PAN-02 · Inclinación elegida por geometría · 13/12/2026

El laboratorio sustituye el ángulo manual de «Ver suelo» por un cálculo común a los tres casos. El identificador localiza los datos de la escena. El selector solo recibe siete recuentos. No cambia la cámara inicial, la película ni el servicio.

1. Definir P12_PROFILE_OUT con una carpeta vacía existente. Ejecutar check_furnished.py con Blender como arriba, primero con P12_NARROW=1 y después con 0. Dejar P12_BENCH_SHOTS sin definir. Se generan tres JSON sin volver a rodar.
2. Ejecutar `node labs/salon360/floor_profile.cjs` y luego check_floor.cjs y check_framing.cjs con ambos valores de P12_NARROW. Si P12_PROFILE_OUT sigue definido, se contrasta cada perfil nuevo con el guardado en furnished-qa.
3. En cada GLB, probar inclinaciones de −0,86 a −1,46 rad en pasos de 0,1. Se reproduce la proyección del visor y se lanzan 192 rayos por mitad en el 80 % central de la altura para cada uno de tres formatos y dos orientaciones. Contar solo primeros impactos en el suelo de la estancia. Conservar el mínimo entre mitades, formatos y orientaciones. Exigir perfiles idénticos entre acabados.
4. Escoger la primera inclinación que alcanza un 28 % geométrico. Es un margen experimental calibrado sobre estas muestras. Si ninguna cumple, rechazar la propuesta. Mantener el control independiente de contraste visible del 20 % entre cabecera y pie en Chrome.

| Salón | Inclinación | Peor recuento seleccionado | Mínimo de contraste en «Ver suelo» |
|---|---:|---:|---:|
| Compacto | −0,96 | 54/192 | 29,47 % |
| Amplio | −0,86 | 66/192 | 30,19 % |
| Estrecho | −1,26 | 55/192 | 34,94 % |

Seis GLB comprobados en Blender sin render nuevo. Nueve pruebas de encuadre y nueve de activación y retorno en Chrome, más casos límite del selector. [Compacto vertical actualizado](furnished-qa/profile-prj_compact-390.png). El mínimo en la unión de las tres viviendas es 21,99 %. Pendiente generalizar con otras distribuciones y comprobar texturas de usuario, donde dos acabados parecidos pueden tener poco contraste pese a que se vea el suelo.

### PAN-02 · Muestras sintéticas y entrega HTML · 13/12/2026

**Separación de capacidades.** El visor admite dos panorámicas propias ya terminadas. El esquema de materiales del proyecto admite color, preset y repetición, sin binarios ni URL. La biblioteca local valida procedencia y huellas. No existe en este ensayo una importación general de imágenes de proveedor al catálogo. El paso previo a Blender es exclusivamente experimental.

1. Definir P12_NARROW=1 y P12_SWATCH=1 y ejecutar check_furnished.py con Blender como arriba. Usar P12_BENCH_SHOTS con una carpeta nueva si se desean imágenes. Dos patrones locales asimétricos sustituyen únicamente el mapa de suelo aislado en el transporte OP-10, sin escribir en el proyecto. El banco rechaza una textura compartida entre mallas. Los nombres de archivo conservan los identificadores de los presets de origen.
2. El primer ensayo con repeatMm de 900 × 450 mm y sustitución del PNG conservó 1800 × 360 mm. Los presets procedimentales de index.html fijan esa escala. En el laboratorio se recalculan UV y tileMetres sobre una copia de la malla, respetando el origen vertical. Blender comprueba el SHA-256 del PNG incrustado contra el generado por Chrome y los seis vértices de las caras del suelo con la nueva escala. La geometría y los rayos coinciden entre opciones. Regresión del par original correcta sin P12_SWATCH.
3. [Arcilla](furnished-qa/prj_swatch-mat_wood.png) y [Jade](furnished-qa/prj_swatch-mat_walnut.png) a 1536 × 768. Ejecutar `node labs/salon360/check_swatch.cjs` para cargar las dos imágenes por el formulario real, descargar el HTML y abrirlo sin red. Las tres pruebas de escritorio y móvil emulado conservan título y acabados, muestran diferencias y recuperan el primer fotograma al volver. El visor convierte las panorámicas a JPEG, por lo que la comprobación de huellas solo abarca el transporte de la textura hasta Blender.
4. Capturas del HTML local en [escritorio](furnished-qa/swatch-1280.png), [vertical](furnished-qa/swatch-390.png) y [horizontal](furnished-qa/swatch-844.png). Se aprecia continuidad de la junta central. Pendiente comprobar la elección del cliente, su texto y la etiqueta accesible del divisor, inicialmente «Porcentaje de roble» incluso con otros nombres. Sin publicar datos reales.

### PAN-02 · Respuesta del cliente en HTML · 13/12/2026

Corrección aislada en salon360/index.html, commit 4347ce705aaffc22f463d5061a90d361a56bfb22, árbol f595497cce0b63c5298d38657e33c28a976b11fa. Candidata separada de las PR abiertas. No integrar toda la rama de laboratorio por este cambio.

- Se reprodujeron el nombre accesible «Porcentaje de roble» con Arcilla activa, el mensaje «Elección copiada» después de cambiar a Jade y el estado de cancelación invisible en horizontal. El divisor toma el nombre de la primera opción. Al cambiar de acabado se descarta la respuesta anterior y una copia tardía ya no confirma la opción nueva.
- Cancelar deja el texto disponible y permite reintentar. Si se deniega el portapapeles, se ofrece copia manual. El visor no certifica que un tercero haya recibido el mensaje.
- Ejecutar `node labs/salon360/check_swatch.cjs` y `node --test --test-name-pattern="360" tests/moodboard.browser.test.cjs`. Resultado local 3/3 formatos sin red y 5/5 regresiones. Pruebas con dobles de compartir y portapapeles sin enviar mensajes ni copiar al sistema. En el HTML se comprueba que el nombre de estancia y el acabado elegido coinciden con la respuesta.
- Cancelación en [escritorio](furnished-qa/cancel-1280.png), [vertical](furnished-qa/cancel-390.png) y [horizontal](furnished-qa/cancel-844.png). Pendiente teléfono físico, lector de pantalla y CI de la futura candidata integrada. Los HTML descargados antes de la corrección conservan su propio código.
