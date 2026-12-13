# P12 · Blender local sobre un proyecto RUBIK

13/12/2026 · Laboratorio separado de la candidata [#358](https://github.com/Juanmaes83/floorplan-3d/pull/358), base a6a547d4cf8cff12d7d5d7f1a367586256b40104. Sin publicación del servicio. No sustituir el procedimiento de la demo.

## Qué puede validar Juanma

Un operador elige un proyecto nativo de confianza y una habitación. Se obtienen dos panorámicas con Blender y un giro desde una posición fija. El profesional puede descargar el original, una copia ligera y el comparador HTML. El cliente puede girar y comparar roble y nogal sin conexión en un navegador con WebGL 2. La comunicación de la elección sigue siendo manual. El cliente no necesita Blender.

El piloto requiere un equipo de producción Windows. Falta conectar la selección del editor al servicio y la entrega a P7 dentro de la plataforma. Quedan fuera el recorrido entre estancias, el vuelo exterior «Desde el paisaje», los acabados arbitrarios y el servicio multiusuario. No se ha ensayado con datos privados de clientes.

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
