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
