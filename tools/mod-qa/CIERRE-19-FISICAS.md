# CIERRE-19 · Pruebas en teléfono real

Dos teléfonos: Safari en iOS y Chrome en Android. Unos 15 minutos por teléfono. Nada de esto está probado todavía: las pruebas automáticas usan Chromium y no lo sustituyen.

**Antes de empezar.** Abre el enlace de la candidata que se te entregue. La Preview de la PR 384 (commit `6dd273d1`) no sirve para esta prueba, porque no contiene CIERRE-11 a 17. No publiques enlaces ni uses datos de clientes.

Anota: modelo, versión del sistema, versión del navegador, commit y fecha.

| Nº | Qué hacer | Correcto si | iOS | Android |
|---|---|---|---|---|
| 1 | Abrir la página y pulsar el proyecto de ejemplo | Se ve el plano completo, sin zoom manual | | |
| 2 | Recorrer Diseñar, Analizar, Presupuestar y Entregar, y volver a Diseñar | Ningún panel queda encima y el plano no cambia | | |
| 3 | Pasar a Escena 3D, girar con un dedo y ampliar con dos | Movimiento fluido, sin pantalla negra | | |
| 4 | Modo Paseo dentro de una estancia | Se avanza y se mira sin quedarse bloqueado | | |
| 5 | Girar el teléfono en 2D y en 3D | La vista se recoloca y los botones siguen accesibles | | |
| 6 | Entregar → Blueprint 3D: abrir, plegar controles, girar, volver | Maqueta visible y botón de volver accesible | | |
| 7 | Entregar → Despiece 3D: separar, invertir, restablecer, volver | Igual que el anterior | | |
| 8 | Asignar Terrazo de agregados y Granito pulido a un suelo | Se ven los granos y el 3D sigue fluido | | |
| 9 | Exportar IFC y volver a subir ese archivo | Vuelven los mismos muros, huecos y estancias | | |
| 10 | Descargar PDF, imagen, vídeo y archivo HTML para el cliente | Cada archivo se abre en el teléfono | | |
| 11 | Nota de voz: aceptar el micrófono. Repetir rechazándolo | Graba y reproduce. Al rechazar, lo explica | | |
| 12 | Cambiar un muro, cerrar el navegador y volver a abrir | El cambio sigue ahí | | |
| 13 | Dejar la app en segundo plano 2 minutos con el 3D abierto | Al volver, la escena se recupera | | |

Marca **OK** o **FALLO**. En cada fallo: captura, orientación y qué pulsaste antes.
