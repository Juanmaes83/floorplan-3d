# CIERRE-19 · Pruebas en teléfono real

Dos teléfonos: Safari en iOS y Chrome en Android. Unos 15 minutos por teléfono. Nada de esto está probado todavía: las pruebas automáticas usan Chromium y no lo sustituyen.

**Antes de empezar.** Abre el enlace de la candidata que se te entregue. La Preview de la PR 384 (commit `6dd273d1`) no sirve para esta prueba, porque no contiene CIERRE-11 a 17. No publiques enlaces ni uses datos de clientes.

**Preview para esta prueba (23/12/2026):** el enlace se entrega aparte · commit `a02e5b767d16ed88b3e4ae4c2fc3eeb042fc8add`, candidata más piedras. Las filas 14 a 17 son de las piedras.

**Ya probado en remoto (23/12/2026):** ver `CIERRE-19-REMOTO.md`. Se corrigieron fallos que la Preview `a02e5b76` todavía tiene; el más grave es que en iPhone no se puede salir del paseo. Conviene hacer esta prueba con una Preview nueva.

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
| 14 | Analizar → Cantidades → «Cuadro de carpintería»: desplazar el plano con el dedo, cambiar a «Marca por unidad», fijar marcas y descargar el CSV | Marcas legibles, cada una con su fila, y el archivo se abre | | |
| 15 | Plano propio → Dibujar → estancias desde los muros | Se entiende cada propuesta y solo se aplica lo marcado | | |
| 16 | Tocar un tabique, moverlo escribiendo la medida libre (por ejemplo 3,5 m) y deshacer | La estancia queda con esa medida y deshacer la devuelve | | |
| 17 | Analizar → Comprobar el plano | «Lo primero» encabeza la lista y no se corta ningún texto | | |

Marca **OK** o **FALLO**. En cada fallo: captura, orientación y qué pulsaste antes.
