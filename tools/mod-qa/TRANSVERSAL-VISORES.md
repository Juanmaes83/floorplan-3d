# Auditoría transversal y visores móviles

Base f1b9cc0. Comparación con el ejemplo de la Preview anterior, mismo proyecto, Chromium y tamaños. La altura libre mide la distancia CSS entre la cabecera y el borde superior del panel inferior, no la altura del edificio.

| Visor | 390×844 antes → después | 844×390 antes → después | 1440×900 |
|---|---|---|---|
| Blueprint | 475 → 621 | 198 → 255 | 636, estable |
| Despiece | 434 → 621 | 125 → 255 | 612, estable |

El primer prototipo restaba 50 px en vertical. Se compactó la cabecera y se plegaron controles y leyenda al entrar en móvil. Mostrar controles recupera las herramientas. El selector de estancia sigue disponible. El ajuste se limita al diálogo interactivo, sin modificar la cámara de exportación. Con controles abiertos en 320×568 quedan 107 y 117 px respectivamente. Plegarlos para inspeccionar la maqueta.

## Reproducción

- tools/mod-qa/transversal.cjs verifica con Playwright la secuencia Diseñar → Analizar → Presupuestar → Entregar → Presupuestar → Analizar → Diseñar, modelo y proyecto invariables, estado del área, desbordamiento de página y modales. 30 pasos en cinco tamaños, incluidos 320×568 y 667×375.
- tools/mod-qa/mobile-viewers.cjs abre ambos estudios, mide, alterna los controles, gira la pantalla y vuelve a Entregar. MOD_URL selecciona la Preview, ENT_DIR la carpeta de pruebas y BEFORE=1 permite comparar con la versión anterior sin el botón.
- bpdp-routes.browser.test.cjs usa BPDP_URL del servidor del kit. Verificados dos visores, láminas, vídeos y edificio de dos plantas. Las mediciones no sustituyen la prueba física.

## Validación física pendiente

1. Abrir la Preview del comentario de la PR en Safari iOS y Chrome Android, sin zoom manual. Anotar dispositivo, sistema y navegador. Abrir el proyecto de ejemplo.
2. Recorrer las cuatro fases y regresar a Diseñar. Confirmar que se conserva el plano, que ningún panel queda encima y que se puede pulsar la navegación.
3. En Entregar abrir Blueprint, activar 3D y entrar al visor. Seleccionar Cocina. Desplegar controles, cambiar de vista, plegar y girar. Verificar selección, encuadre y Volver.
4. Repetir en Despiece con Separar, Invertir y Restablecer. Probar Capas y cerrar. Revisar recortes por cámara, barra del navegador y zona de gestos.
5. Descargar una lámina. Cancelar Render, reabrirlo y descargar PNG. Comprobar los archivos en el dispositivo. No publicar. Registrar OK o fallo por paso con captura y orientación.

## GitHub Actions

Repositorio público, activo. El endpoint de permisos devuelve enabled=true y allowed_actions=all. Project-First activo. POST dispatch devuelve HTTP 422 «Actions has been disabled for this repository.» (E188:141B5D:5D5D30:9A9BD3:6B299F2E). Reaplicar enabled=true devuelve 204 (EDEE:198824:5D2A5D:9A60FC:6B299F45) sin resolverlo. Segundo flujo bpdp-browser.yml también rechazado (FC17:358F71:5D7086:9AA3E4:6B299F9C). Sin evidencia suficiente para atribuir el bloqueo a facturación o abuso. Consultar a GitHub Support. Tras desbloqueo, lanzar ambos workflows en la rama de la PR y comprobar el SHA antes de integrar.
