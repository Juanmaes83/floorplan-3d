# P12 · Blender local sobre un proyecto RUBIK

13/12/2026 · Laboratorio separado de la candidata [#358](https://github.com/Juanmaes83/floorplan-3d/pull/358), base a6a547d4cf8cff12d7d5d7f1a367586256b40104. Sin publicación del servicio. No sustituir el procedimiento de la demo.

## Qué puede validar Juanma

Un operador elige un proyecto nativo de confianza y una habitación. Se obtienen dos panorámicas con Blender y un giro desde una posición fija. El profesional puede descargar el original, una copia ligera y el comparador HTML. El cliente puede girar y comparar roble y nogal sin conexión en un navegador con WebGL 2. La comunicación de la elección sigue siendo manual. El cliente no necesita Blender.

El piloto requiere un equipo de producción Windows. El editor temporal se conecta al servicio según el apartado final. Falta conectarlo en la plataforma alojada y completar la entrega a P7. Quedan fuera el recorrido entre estancias, el vuelo exterior «Desde el paisaje», los acabados arbitrarios y el servicio multiusuario. No se ha ensayado con datos privados de clientes.

## Reproducción desde la raíz en PowerShell

Requisitos del banco original, Node con Playwright resoluble, Chrome en CHROME o Chromium instalado para Playwright, Python, Blender 5.2 y FFmpeg con ffprobe en PATH. Probar primero en una carpeta nueva con acceso restringido fuera del repositorio. Conservarla durante la recuperación. Usar una ruta absoluta para Blender.

```powershell
$lab = "labs/salon360"
$bl = "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe"
$env:CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe"
$d = Join-Path $env:LOCALAPPDATA ("rubik-" + [guid]::NewGuid())
node "$lab/project_examples.cjs" $d
node "$lab/project_level.cjs" assets/delivery/examples/villa-linde.json lvl_linde-aprobada-b rom_linde-b-10 "$d/villa-b.json"
python -B "$lab/servicio.py" "$d/villa-b.json" "$d/sesion" --room rom_linde-b-10 --blender $bl --port 0
```

Abrir en el mismo equipo la dirección 127.0.0.1 indicada y escribir la clave de la consola. Pulsar **Generar película con Blender**. Al terminar comprobar las tres descargas. No compartir dirección ni clave. Para volver a consultar el rodaje tras cerrar el servicio, repetir el último comando con la misma carpeta y archivo. Se recupera el proceso vivo o sus resultados verificados. No se reanuda el cálculo tras apagar el equipo. Si el archivo cambia antes del envío se rechaza la petición con 412. Volver a abrir la revisión correcta.

Para otro proyecto, usar un JSON de planta y el identificador de estancia correspondiente. Para edificios se exige extracción explícita con el identificador de planta y una estancia interior admitida. El resumen de revisión identifica los bytes de la planta extraída. El operador debe conservar la relación con el edificio. No se trasladan ubicación, escaleras entre niveles, huecos de escalera ni elevación global. Rechazar la entrega si las omisiones afectan a la vista. Los JSON de planta con emplazamiento, extensiones no vacías o activos referenciados se rechazan. No aceptar ZIP, GLB externos ni entradas no confiables.

### Línea de comandos y pruebas

```powershell
python -B "$lab/project_worker.py" "$d/demo.json" rom_kitchen "$d/cocina" --blender $bl
node "$lab/check_project_visual.cjs" "$d/cocina/Salon360.html" "$d/cocina"
node --test "$lab/test_project_capture.cjs"
python -B "$lab/test_project_worker.py"
python -B "$lab/test_worker_job.py"
python -B "$lab/test_isolation.py"
python -B "$lab/test_servicio.py"
python -B "$lab/check_recovery.py" "$d/wide.json" $bl $d rom_living
```

La última orden crea un directorio identificado por consola como p12-recovery-… y detiene solo su propio servicio. Con el servicio de prueba ya cerrado, sustituir el nombre de la carpeta en la siguiente orden. Debe contener un único intento completo. La prueba usa una copia para forzar el rechazo de la revisión alterada y comprueba las descargas de la sesión terminada.

```powershell
node "$lab/check_project_service.cjs" "$d/wide.json" rom_living "$d/p12-recovery-NOMBRE"
```

## Decisiones de implementación

1. project_capture.cjs valida una copia del contrato nativo y elimina imágenes de origen, mediciones y app. Conserva la geometría en mm. Usa el editor en una sesión efímera con rutas locales interceptadas. Captura dos GLB OP-10 con UV y texturas. Solo cambia el acabado del suelo de la estancia. No se modifica el JSON de entrada.
2. project_scene.py verifica las huellas e importa en Blender. bench_camera.py busca apoyo en el suelo y separación de obstáculos a 1,52 m de altura. El rodaje se rechaza si faltan textura, techo o una cámara compatible. Se comparan posición y 360 distancias horizontales entre variantes. El encuadre se evalúa en ambas mitades para tres formatos. Se exige un mínimo de 14 de 48 rayos sobre el suelo en cada mitad. Las panorámicas de 6144 × 3072 se calculan con Cycles. El vídeo gira 360° en 25 s con la comparación centrada en el segundo 12,5.
3. project_worker.py limita el trabajo en Windows y crea el resultado en una carpeta provisional. Comprueba estructura, decodificación y revisión antes de mover el conjunto completo a destino. job.json guarda las huellas. El servicio verifica cada descarga. El modo sin --room conserva la demo fijada. La CLI serializa los trabajos bajo el mismo directorio padre.
4. Límites de prueba de 4 MiB por proyecto, 80 estancias, 600 muros, 300 objetos, 400 huecos, 300 materiales, 32 MiB por GLB y 64 MiB por salida. El trabajador limita procesos y memoria comprometida. No es un aislamiento para archivos hostiles. Una cancelación forzada puede dejar datos temporales privados dentro del intento. Revisar su retención al cerrar el expediente. No publicar archivos de proyecto, claves ni registros privados.

## Evidencia local del 13/12

| Caso de prueba | Estancia | Tiempo del trabajador | Resultado |
| --- | --- | ---: | --- |
| demo.json | rom_kitchen | 126,0 s | El primer encuadre enseñaba el comedor. Corregido con la evaluación de visibilidad. |
| studio.json | rom_living | 82,3 s | Ejemplo de contrato adaptado sin activo externo. |
| wide.json | rom_living | 86,6 s | Reinicio del servidor durante Blender. Recuperación sin segundo rodaje y descarga verificada. |
| Villa Linde, planta baja | rom_linde-b-10 | 121,3 s | Dormitorio B05. Original SHA-256 1b23e54e71db098607fc602dc5115cdeb1e360ecd96d5a748b016b1ee245ab23. |

Los cuatro casos son de demostración. Cada uno produjo 600 fotogramas a 24 fps en 2560 × 1440 y 1280 × 720, más HTML autónomo. Se verificaron los doce archivos tras copiarlos. El comparador mostró diferencias entre acabados en ambas mitades en los doce ensayos sin red a 390 × 844, 844 × 390 y 1280 × 720. Esta medida de contraste no certifica el material físico. El original del salón amplio pasó además la reanudación local P7 en 13 partes, 12 691 649 bytes y SHA-256 e54ef173617e42864e1d7d1d4ad6630dda686a6c5eade6486f55565662245985.

Pruebas locales de captura 6/6, trabajador de proyecto 7/7, límites Windows 2/2, aislamiento 16/16 y protocolo local correcto. Chrome móvil emulado rechazó la descarga anónima y el cambio de archivo anterior al render. Descargó las tres salidas autenticadas con huellas idénticas.

## Siguiente decisión

Revisar el encuadre de B05 y validar una planta representativa autorizada por su titular. Antes de abrir el servicio, resolver identidad, permisos, límites por usuario, persistencia, retirada y borrado. La prueba de P7 se ejecutó por separado en local. No presupone autorización para alojamiento, coste o producción.

## Desde Material board y Render · ampliación del 13/12

La PR #358 ya se fusionó en c2022843125b214342ed2de804e12cfa228970d1. Lo siguiente se prueba en la rama del motor. El nuevo botón solo aparece en el editor efímero abierto por el operador. La aplicación publicada no instala el conector.

Usar las variables y villa-b.json de la sección anterior. Cerrar primero la consola de prueba anterior. El fichero de planta baja contiene también el salón principal. Ejecutar desde la raíz con un destino privado nuevo.

```powershell
node "$lab/editor_local.cjs" "$d/villa-b.json" "$d/editor" $bl
```

1. Se abre Material board. Expandir **Comparar dos suelos de mi proyecto · 360°** y elegir Salón principal, roble y nogal, en ese orden. El mismo control está en Render. Para probar otra estancia abrir una nueva sesión.
2. Pulsar **Preparar película 360° en Blender**. Comprobar el nombre en la ventana de producción. Hay que confirmar allí con **Generar película con Blender**. Volver a abrir el acceso desde Render recupera la misma ventana.
3. Descargar el original, copia o HTML. Cada descarga del servicio queda en una subcarpeta descarga-… dentro del destino. Conservar el informe privado en la carpeta de intento. No editar en esta sesión temporal. Los cambios no se guardan y una revisión distinta se rechaza. Si se cierra el editor durante el proceso, volver a abrir con la misma entrada, carpeta y estancia para consultar el resultado.
4. Se validan el documento abierto, la identidad de la pestaña principal, la revisión de disco y la pareja de acabados de referencia. Se fija la huella al iniciar el servicio. Falta admitir cambios de diseño guardados desde esta sesión, otras parejas y navegación multiproyecto. No exponer este piloto a usuarios externos.

### Pruebas independientes

```powershell
node "$lab/check_editor_local.cjs" "$d/villa-b.json" "$d/prueba" $bl rom_linde-b-12 --render
node "$lab/check_editor_local.cjs" "$d/villa-b.json" "$d/prueba" $bl rom_linde-b-12 --reuse
node "$lab/check_tvstand.cjs"
```

El ensayo comprobó las dos entradas, el rechazo de la pareja inversa, el paso de confirmación, un único intento, el bloqueo de la revisión obsoleta y la descarga de la película ya terminada. La prueba visual sin red pasó en los tres tamaños. El original de 13 854 435 bytes se recuperó en 14 partes con reanudar.cjs en un ensayo P7 local separado. SHA-256 c7531829081a550cd8985b8459d8b91d97c1d611e13a99e2fe039a24ced56948. Duración del cálculo en este equipo 134,2 s.

**Hallazgo visual.** El mueble de 290 × 1850 mm recibía una pantalla de 1450 mm en el lado corto. La corrección afecta al modelo genérico tvstand sin activo externo, de 250 a 500 mm de ancho y al menos 1500 mm de fondo. En 3D se representa el frente sobre el eje largo, orientado hacia el centro aproximado de la habitación, con soporte. Se conserva la huella de planta y el JSON. La orientación es una inferencia. Revisarla en habitaciones irregulares. El control OP-10 comprueba las dimensiones exportadas de pantalla y soporte.

[Antes](villa-salon-antes.png) · [Después](villa-salon-despues.png) · fotogramas 0, 150, 300 y 450 de Villa Linde de demostración.

Regresión local 43/43 en mobiliario, Material board, idioma y exportación de escena. Las pruebas del piloto se ejecutaron por separado. Sin activación externa ni promoción a producción.

## De una nota de visita a una película · 13 de diciembre de 2026

Codex · `codex/sc03-motor-360` sobre #360 `5f46af20`. Recupera el trabajo de `85c442c3` y resuelve el solapamiento en el comparador. Código `fd1d93fc5b997ed1af806bc1f2b28c524f62d6d8`, árbol `5d06316b07430cfca9204a32e1d4971207a5cdba`. No aplicar otra vez el cambio de la rama del motor.

Desde la raíz, tras preparar la Villa de demostración y las variables de este documento, usar una carpeta de destino nueva para la primera orden. La segunda debe apuntar a la misma carpeta.

```powershell
node "$lab/check_editor_local.cjs" "$d/villa-b.json" "$d/film" $bl rom_linde-b-12 --render --visit
node "$lab/check_editor_local.cjs" "$d/villa-b.json" "$d/film" $bl rom_linde-b-12 --reuse --visit
```

El ensayo crea una nota sintética en el editor efímero, elige el suelo del salón y abre Material board desde la ficha. Comprueba que se mantiene la estancia, que B queda pendiente y que solo la pareja roble y nogal permite iniciar esta prueba. Al entrar también desde Render se recupera la misma ventana local. La generación requiere confirmación. La prueba de reutilización comprueba la descarga byte a byte, un único intento, el rechazo de revisiones obsoletas y la exclusión de terrazas y balcones del piloto interior.

| Resultado de la prueba local | Bytes | SHA-256 |
| --- | ---: | --- |
| Original MP4 2560 × 1440 | 13869477 | `85ba4cfcb9b9a71c67c27d1251f36b3805b5cda3dc88dc829e3634cde359abc3` |
| Copia MP4 1280 × 720 | 3171529 | `495ef355db7e6702ae83102c11be9da28c2012f0fba883e654e948d30c2380cf` |
| Comparador HTML | 1985240 | `e5b8f08ada28d66a769883eac9c5885e633329dec74405ee81e6d2d3a2963f59` |

Los dos MP4 se decodificaron con 600 fotogramas, H.264, 24 fps y 25 segundos. Revisión visual de los fotogramas 0, 150, 300 y 450. Se ve el cambio de suelo y el televisor orientado sobre el mueble. El giro mantiene un punto de vista fijo. Pruebas de captura 6/6, trabajador y aislamiento 25/25, regresión local ampliada 226/226. El rodaje se realizó antes del último aviso para exteriores. La descarga y el rechazo de terraza se repitieron con el código final.

Las notas, incluida la voz, siguen en el navegador de origen. El editor local de pruebas no recupera los datos de la web alojada. Solo acepta proyectos de confianza y la sesión es temporal. No usarlo para recoger datos de campo. No se ha conectado un servicio remoto, una subida de originales a P7 ni un envío al cliente. Queda validar un caso autorizado de cliente, el flujo de permisos y conservación, y un perfil exterior con geometría y entorno acreditados. No reutilizar la iluminación de interior ni simular un techo para que pase el control.

## Compartir el MP4 desde la revisión local · 13/12/2026

Rama `codex/blender-compartir-original` sobre [#361](https://github.com/Juanmaes83/floorplan-3d/pull/361) en `8abf17fd7f8ea40ab3ab96aa9071057878e218c7`. Independiente del inventario de obra. Comparar solo el delta del laboratorio.

1. Reanudar la sesión del proyecto de prueba verificado. Elegir Preparar original 1440p o Preparar copia 720p. Se descarga bajo demanda desde la sesión autenticada. El servidor comprueba la huella registrada antes de servir los bytes.
2. Revisar la película y su peso. Pulsar Compartir archivo abre el selector del sistema si admite ese MP4. El contenido es un único archivo, sin URL, clave, plano, notas ni dirección local. Cancelar permite volver a intentarlo. Cerrar revisión libera la URL temporal.
3. Si el dispositivo no admite archivos, descargar la calidad indicada y adjuntarla manualmente. El original y la copia siguen accesibles. La aplicación no confirma recepción.

**Reproducción.** Con la carpeta del ensayo de Villa Linde anterior, ejecutar `node "$lab/check_editor_local.cjs" "$d/villa-b.json" "$d/film" $bl rom_linde-b-12 --reuse --visit`. En Chrome se recuperó la película ya renderizada, se leyó altura 1440, se contrastó el SHA-256 del archivo preparado con la descarga y se rechazó una revisión modificada. Se simularon falta de soporte y cancelación, sin enviar a terceros. Pasaron 16 pruebas de aislamiento. Falta prueba en dispositivo físico y con destinatario autorizado.

**Puente P7 ensayado en local.** En el editor temporal, «Probar entrega del original» toma exclusivamente salon.mp4 del proceso autenticado. Valida de nuevo la revisión, sube por partes de 1 MiB y reanuda desde el progreso de esa sesión. Límite del laboratorio de 64 MiB, en memoria. Una ventana de cliente de 390 px con credenciales distintas descarga el original. La prueba anterior coteja sus bytes con los guardados por el operador, verifica el rechazo sin credencial y retira la entrega. «Retirar entrega» impide nuevas descargas. Cerrar el proceso pierde la publicación. No elimina descargas previas.

**Siguiente corte.** Verificar recuperación tras reiniciar el proceso, almacenamiento privado y sesiones de usuario reales antes de conectar la web alojada. Resolver límites de tamaño y autorización de servicio y coste con Juanma. No exponer el proceso de desarrollo a Internet.

### 13/12/2026 — Original por encima del límite de P7

En ad62ab5d el panel recibía MAX indefinido y ofrecía reintentar un original demasiado grande. Se comparte ahora el límite con el almacén, se comprueba la longitud declarada y se verifica también el tamaño recibido. La salida «large» indica descargar directamente. El máximo sigue en 64 MiB. No se ha implementado almacenamiento persistente.

La regresión con respuesta simulada falló antes con «retry» y pasa con y sin longitud declarada. Ejecutar node --test tests/p7-original.test.cjs tests/p7-original-http.test.cjs (10/10). El ensayo local de Villa Linde con --reuse --visit volvió a pasar, incluido el destinatario separado, igualdad del original y retirada. No se produjo un nuevo rodaje ni se publicó vídeo.

**13/12 · Revisión al finalizar la entrega.** Si el proyecto cambia durante el cierre del MP4, la comprobación anterior podía devolver ready. Se reprodujo el fallo y se añadió una verificación después de confirmar huella y número de bytes, antes de abrir la vista del cliente. El laboratorio descarta la reserva que aún no ha mostrado y permite volver a preparar el original actualizado. Un enlace ya mostrado conserva su retirada explícita. Prueba en servidor local con contenido sintético, ventana simulada y cambio en la tercera comprobación. 11/11 pruebas de p7-original y p7-original-http. Quedan la recuperación persistente tras reinicio y la sesión real. No se envió ningún archivo.

**14/12 · Liberación de reservas al caducar.** El servidor local retira las reservas vencidas aunque el titular no vuelva a abrir su enlace. La limpieza se hace periódicamente y al atender nuevas reservas o peticiones autenticadas. En la prueba con reloj simulado se liberan el original y la reserva incompleta al llegar a la fecha exacta. La publicación activa de otro plazo sigue disponible. 12/12 en las pruebas P7 locales. Las reservas siguen limitadas al proceso de laboratorio.
