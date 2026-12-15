# G7 · Recomposición del #378 sobre Reformas

El 15/12/2026 se incorpora `master@74169a16278d45287014cb787bcfa1644cfb5ed1` a la candidata `d48ce7e3585ac86b4f74fcf8634658f4ff09467b`. La integración conserva ambos historiales y los cambios de los cortes de la auditoría. El conflicto en `tests/entregar-accesos.browser.test.cjs` se resuelve con la expectativa del nuevo master. P7 exige las mismas cuatro rutas en español e inglés, incluida la entrega de revisión de reforma.

La comprobación de nota de voz ahora verifica tanto los datos que RUBIK entrega a Web Share como la descarga cuando el navegador declara que no comparte archivos. El ensayo simula la respuesta de la plataforma, por lo que también termina en Windows, donde Chromium ofrece el menú nativo.

[Project-First en el master de Reformas](https://github.com/Juanmaes83/floorplan-3d/actions/runs/49506881116) · [CI de la candidata recompuesta](https://github.com/Juanmaes83/floorplan-3d/pull/378/checks)

## Validación en escritorio y móvil

Repite el recorrido con la vivienda de prueba de **Probar el ejemplo**. Haz además una pasada de Inicio, Analizar, Presupuestar y Entregar con un proyecto vacío. Comprueba que cada pantalla explica cómo empezar cuando faltan geometría, partidas o revisiones.

1. **Diseñar.** Recorre Plano 2D y Escena 3D. Comprueba superficies y mobiliario. Repite con teclado en escritorio y con toque en móvil.
2. **Entregar → Materiales y acabados → Ver material board → Productos por zona · 3D.** Empieza en Baño principal. Selecciona una pared en el lienzo, prueba **Todas las paredes**, cambia entre planta y 3D y verifica que el nombre y la selección se conservan en el inspector. Prueba **Nombre en la visita**, el acabado y **Revisar partida**. Repite en Salón, Dormitorio secundario, Pasillo y Terraza. En una estancia con geometría parcial, comprueba el aviso y el acceso a los elementos disponibles en la lista.
3. **Material board.** Abre la imagen de referencia, toma una muestra y vuelve al tablero. Comprueba que el 360° de ejemplo y el comparador del proyecto tienen accesos distinguibles. Crea A/B/C, guarda una revisión y cambia de opción conservando el encuadre. Desde **Revisar visita**, usa **Volver a Productos por zona** y comprueba la selección.
4. **Reformas → Visita de obra → Parte → Expediente.** Graba, escucha, repite y guarda una nota de prueba. En el expediente, acepta una partida y abre **Llevar a Presupuestar (con revisión)**. Comprueba origen, cantidad, precio o pendiente, y confirma en el proyecto de prueba. En móvil físico prueba cámara y micrófono tanto con permiso concedido como denegado.
5. **Entregar.** Revisa el orden por tareas y la ruta **Siguiente**. Abre Blueprint y Despiece. En P7, comprueba la vista de cliente, descarga el HTML de una revisión guardada y recupera una respuesta de prueba por archivo. La entrega a un destinatario externo y el enlace alojado requieren su validación específica.

En cada hallazgo, anota dispositivo, navegador, estancia, paso y resultado observado junto a la captura. La CI y el móvil emulado cubren recorridos automatizados. La aceptación visual y los permisos de cámara y micrófono se comprueban en dispositivos físicos.
