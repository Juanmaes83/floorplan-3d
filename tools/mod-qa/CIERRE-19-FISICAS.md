# CIERRE-19 · Pruebas en teléfono real

Dos teléfonos: Safari en iOS y Chrome en Android. Unos 15 minutos por teléfono. Nada de esto está probado todavía: las pruebas automáticas usan Chromium y no lo sustituyen.

**Antes de empezar.** Abre el enlace de la candidata que se te entregue. La Preview de la PR 384 (commit `6dd273d1`) no sirve para esta prueba, porque no contiene CIERRE-11 a 17. No publiques enlaces ni uses datos de clientes.

**Preview para esta prueba (30/12/2026):** el enlace se entrega aparte · commit `8c65e71d49e8805e30ef939f238ccdd4de3b80dc`. Contiene las piedras, los arreglos del examen (PR 385) y las tareas 1 a 7 del handoff. La del 23/12 (`16ebedba`) ya no sirve: es anterior a esos arreglos.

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

Tres más, de arreglos que solo se han visto en teléfonos simulados:

| Nº | Qué hacer | Correcto si | iOS | Android |
|---|---|---|---|---|
| A (H-19) | Plano propio: subir la foto de un plano que no sea de un cliente y recargar | La imagen entra y sigue ahí al recargar | | |
| B (H-20) | Calcar sobre esa imagen un muro inclinado o una curva | El trazo sigue el dedo y no salta a 45° | | |
| C (H-23) | Arrastrar el plano terminando cerca de un botón y pulsar otro | No se abre nada por error y el botón responde a la primera | | |

Marca **OK** o **FALLO**. En cada fallo: captura, orientación y qué pulsaste antes.
