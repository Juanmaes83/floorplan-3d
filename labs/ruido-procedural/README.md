# RUBIK · Acabados y relieve

13/12/2026 · Base c2022843 · codex/ruido-procedural-lab. Juanma aportó las recetas, el banco y la página. FastNoise Lite 1.1.1 de npm se conserva íntegro como módulo con licencia MIT en su cabecera. La prueba comprueba su SHA-256. Solo laboratorio, excluido de Vercel. Sin escritura de proyectos.

## Cómo repetir

Desde raíz, ejecutar `node --test labs/ruido-procedural/lab.test.mjs tests/surface-fidelity.test.cjs`. Con Playwright y Chromium disponibles ejecutar `node labs/ruido-procedural/browser.cjs`. LAB_OUT elige la carpeta de capturas y CHROME permite indicar un ejecutable. Para uso manual servir la raíz por HTTP en localhost y abrir /labs/ruido-procedural/index.html.

## Resultados y decisión

Banco corregido a cuatro repeticiones de un metro en cuatro metros de suelo. Misma cámara y luz. Primera fila, catálogo original y el mismo color con normal y rugosidad de prueba. Segunda fila, receta sin y con esos mapas. El catálogo conserva las juntas solo en la primera fila. El ruido desconoce su posición. La respuesta a la luz se mide con color neutro e incluye rugosidad. Los dos mosaicos inferiores comparan el color de la receta a 256 px.

14 pruebas de laboratorio y 3 del contrato actual. Ocho comparaciones Chrome en escritorio Windows con anchos 1280 y 390, sin desbordamiento ni texturas Three retenidas al cerrar. No equivale a GPU de teléfono. Una muestra por combinación en ms de generación a 512 px, sin carga ni render. Los tres mapas RGBA8 con mipmaps requieren unos 4 MiB por receta, sin incluir original ni otras texturas. Verificar presupuesto acumulado, caché y salida a calidad básica antes de producción.

| Familia | 1280 | 390 | Decisión |
|---|---:|---:|---|
| Terrazo |127|118|Evaluar en detalle sin perder juntas.|
| Granito |133|139|Solo estudiar rugosidad. La normal apenas supera el redondeo a 8 bits.|
| Mármol |109|113|El mosaico y las vetas representan productos distintos. Excluir sustitución.|
| Pizarra |118|110|Priorizar acercamiento con luz rasante y mapa de color original.|

[Granito en escritorio](granite-1280.png) · [Pizarra en pantalla estrecha](slate-390.png). El contraste visual observado no justifica activar automáticamente estas recetas. El criterio estadístico de borde detecta saltos atípicos, no garantiza continuidad visual. Probar también el mapa normal, juntas, escala y luces de uso.

## Continuidad transversal aprobada

1. B1 y B2 identifican superficie, producto y variante con la referencia disponible. No deducir precio, marca, formato ni medición del color. La BCCA permanece separada. 50 entradas, 2 con mapas, 3 recetas previas y un solapamiento. Las 46 restantes requieren evaluación individual.
2. En SurfaceRenderer y el camino heredado floorMat probar un único selector de mapas con prioridad a originales verificados. Simulación opcional identificada y reversible, sin modificar la ficha, el presupuesto ni el aspecto guardado de proyectos antiguos al abrir. Compartir clave de receta, escala, versión y calidad. Validar juntos calidad básica, mejorada y memoria en móvil real.
3. En Material board, 3D, Render, Antes/Después y 360° comparar el mismo encuadre. Mostrar muestra original y simulación diferenciadas. Evitar regenerar por fotograma. Render AI solo recibe la referencia elegida si el flujo lo permite. Nunca presentar el resultado como evidencia de obra.
4. GLB, Blender y película P12 deben conservar UV, unidades, canales y espacios de color. Reabrir GLB y comparar fotogramas de prueba. P7 y láminas conservan identificación y versión. No añadir mapas al proyecto ni a la descarga por defecto. Verificar entregables existentes antes de ampliar a exteriores.
5. Cada consumidor requiere evidencia visual favorable, regresión y salida segura al original. Pendientes acercamientos A/B, validación de producto y pruebas en dispositivos físicos. Continuar en paralelo a #366 y #362 sin tocar sus ramas desde este laboratorio.

CI · El ensayo materiales pasó en f0fa7444. El inventario global rechazó el flujo porque faltaba workflow_dispatch. Se habilita la ejecución manual para incluir el banco en las rondas completas.

## Vista de detalle y separación de efectos

13/12 · Activar «Vista de detalle» para acercar la cámara, sin cambiar UV, luz ni texturas. Se compara el color original con rugosidad uniforme y con mapa de rugosidad. Sobre este último resultado se activa la normal. La diferencia absoluta media RGB (0–255) separa los efectos para esta vista. No mide la calidad percibida. [Pizarra en detalle](slate-1280-detail.png).

| Receta | Normal | Rugosidad |
|---|---:|---:|
| Terrazo | 0,256 | 3,036 |
| Granito | 0,107 | 2,538 |
| Mármol | 0,208 | 1,507 |
| Pizarra | 0,373 | 0,945 |

16 comparaciones de navegador con cuatro familias, dos distancias y dos anchos de ventana. En estas muestras la rugosidad cambia más la imagen que la normal. En granito y mármol la señal de la normal está al nivel del redondeo. La pizarra sigue oscura en esta luz. Mantener el catálogo original. Antes de integrar, contrastar contra muestra real y aislar juntas, medir GPU móvil y memoria acumulada.

**14/12 · Liberación tras un fallo de generación.** Una receta inválida podía fallar después de decodificar la muestra original y antes de entrar al bloque que liberaba sus recursos. La propiedad de la imagen y de los materiales se registra desde su creación. La prueba fuerza un tamaño inválido, comprueba el cierre de la imagen y verifica cero texturas retenidas. Después repite las 16 comparaciones de navegador y 17 pruebas de núcleo. La vista de 390 px en este equipo usa GPU por software. El tiempo de cocción observado en los cuatro casos de detalle fue de 113 a 137 ms. Ese intervalo no mide el rendimiento de un móvil físico.
