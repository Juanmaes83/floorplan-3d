# Desde el paisaje · aprobación visual y candidata de integración

El **4 de diciembre de 2026**, Juanma revisó y aprobó la película larga de «Desde el paisaje» en el emplazamiento sintético llano. El archivo aprobado se entregó en local como `desde-el-paisaje-bb206611-1440p.mp4`.

| Identificación | Valor |
|---|---|
| MP4 | H.264, 25,000 s, 2560 × 1440, 24 fps, 600 fotogramas |
| SHA-256 del MP4 | `1a0861c883f19e2e837148ca388c11de9f46a22f1f2cbccb8fda4b992e3ca79b` |
| Candidata del kit | `bb206611ab3a473597acfdc78f47f2a7fec6bd23` |
| SHA-256 del kit | `d486b0565e85533658c54a4dab9f587d99f73969e6973ad3c10c04f824c7d647` |
| Árbol de exportación del MP4 | `5562d2e6b8da6be0cba87e87f68b37cc9fd4ac2d` |
| Commit de producto verificado | `3611a2bf7171db595cf502bc04512a8e4b4ed1f3` · árbol `48bb63a9ff49b6fab6790e141cabbaf19e2dbd8f` |
| Base de la candidata de integración | `8203d09b20cf757362a747f5b7ffb4bc3143533f`, incluye #342 |

El MP4 se decodificó completo y las huellas de los 600 PNG coinciden con el informe. El emplazamiento usado es sintético. La aprobación corresponde al vídeo y a ese encuadre. [Validación de cámara en Windows](https://github.com/Juanmaes83/floorplan-3d/blob/881106dfa6d25c3326488c638ff794fb620aac1c/docs/qa/pelicula-efectos/desde-el-paisaje/02-encuadre-sintetico/g7-windows/README.md)

## Composición con Render por estancia

- La candidata conserva los scripts y el selector de películas del corte P12. La entrada de Entregar mantiene P8, P9 y P10. El kit de paisaje coincide byte a byte con el que rodó el vídeo aprobado. Los demás efectos conservan sus propios expedientes y aceptación del render largo.
- En `js/scene-delivery-core.js` se conservan la selección de vista y revisión de #342 y los campos de guion y entorno del corte de rodaje. `js/scene-export-ui.js` solo añade terreno y ortofoto al paquete de «Desde el paisaje». Si en el momento de prepararlo falta el entorno, el diálogo lo explica y detiene esa exportación.
- El exportador emite coordenadas relativas. Omite la extensión de origen de la ortofoto, el marco de origen de la parcela y la cota absoluta del terreno. La ortofoto mantiene los píxeles, así que cualquier exportación real sigue sujeta al permiso sobre el emplazamiento.
- Los lanzadores Windows recuperan el ajuste de `0604df91`, que comprueba el código de salida inmediatamente después de Blender o FFmpeg. `.github/workflows` queda intacto. Los recorridos nuevos se registran en el manifiesto de regresión.

## Pruebas sobre la composición

- **ZIP del llano sintético:** 14/14 desde Entregar en Windows, Chromium 151. El GLB, la ortofoto, el kit, las estancias y los materiales son idénticos al ZIP que produjo el MP4 aprobado. Coinciden la geometría del terreno, las UV, la orientación y el guion de los 600 fotogramas. El recorrido usó el perfil de revisión.
- **Aislamiento:** con la película pendiente y los activos de terreno cargados, el empaquetador de Render por estancia devuelve la misma vista de Salón con su identidad. Su manifiesto carece de guion, terreno y ortofoto. Al volver al flujo de película, el ZIP incluye el contexto autorizado y vuelve a pasar 14/14. [Resultados resumidos](composicion.json)
- **Pruebas de núcleo:** 51/51. **Navegador:** 13/13 en Home, Entregar, selección de guion, robustez y exportación Blender. **Render por estancia:** 8/8 en Chromium 151, incluida la grabación real y el regreso al mismo capítulo. La primera ejecución en Windows encontró `unzip` fuera del PATH. La repetición usa Info-ZIP de Git para Windows. La guarda de idioma pasa 7/7. La guarda de cobertura registra 0 archivos de navegador sin cubrir.

**Pendiente de integración:** CI de la rama y revisión G7 del SHA que se proponga para la PR. El MP4 aprobado se conserva en local.
