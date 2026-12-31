# Rubik Sota Floor Plan Designer

> Estado del proyecto, pendientes y siguiente paso: [RUBIK.md](RUBIK.md).

Editor de planos de vivienda en el navegador: dibujar o importar un plano, amueblarlo, verlo en 3D, medirlo, presupuestarlo y preparar la entrega al cliente. Interfaz en español, inglés y chino.

Los proyectos se guardan en el navegador y no se sincronizan entre dispositivos. Para llevarlos a otro, exporta el proyecto en JSON o ZIP. Solo salen del navegador al publicar un enlace o al usar un servicio en línea.

## Formatos que se pueden subir

| Formato | Resultado | Medidas |
| --- | --- | --- |
| PNG, JPG, WebP aceptados por F1b | Imagen original sin modificar | Calibrar con dos cotas |
| PDF escaneado, HEIC/HEIF, TIFF, BMP, GIF, AVIF, SVG | Conversión local a PNG/JPG a 300 ppp como máximo | Calibrar con dos cotas |
| Escaneos grandes, PNG/WebP con EXIF, JPEG con EXIF espejado | Reducción uniforme (≤ 8000 px, ≤ 40 MP) y orientación aplicada | Calibrar con dos cotas |
| **PDF vectorial** (planos exportados desde CAD) | Muros, puertas, ventanas y estancias del dibujo; escala detectada en el rótulo o indicada | Del dibujo × escala; revisar |
| **DXF** ASCII (mm, cm, dm, m, pulgadas, pies) | Muros con eje y grosor, puertas y ventanas (bloques, arcos, huecos) y estancias con su nombre | Del CAD; revisar |
| **IFC** 2x3/4 (BIM) | Muros, puertas y ventanas (con antepecho) y estancias de `IfcSpace` | Del modelo; revisar |
| **RoomPlan** CapturedRoom JSON | Muros, puertas y ventanas en su muro (`parentIdentifier`) y estancias con nombre | Del escaneo LiDAR; revisar |
| Proyecto JSON / ZIP de Rubik Sota | Proyecto completo | Las del proyecto |
| DWG, USDZ | No se importan: mensaje con la exportación recomendada (DWG → DXF, indicando la versión de AutoCAD) | — |

## Uso local

```bash
python3 -m http.server 8000
```

Después abre [http://localhost:8000](http://localhost:8000). No hay compilación. Las funciones de `api/` (enlaces, render y asistente) necesitan un servidor con su configuración.

## Atajos

| Tecla | Acción |
| --- | --- |
| `T` | Cambiar entre 2D y 3D |
| `V` | Seleccionar o mover |
| `M` | Medir |
| `X` | Modificar un muro no estructural |
| `R` | Girar 90° |
| Flechas | Ajuste fino de 10 mm |
| `Shift` + flechas | Ajuste fino de 100 mm |
| `Ctrl/Cmd + D` | Duplicar |
| `Delete` | Eliminar |
| `Ctrl/Cmd + Z` | Deshacer |
| `F` | Ajustar el plano a la ventana |
| `Shift + F` | Pantalla completa |
| `Esc` | Cancelar selección o pausar recorrido |

## Autoría y marca

Producto: **Rubik Sota Floor Plan Designer**
Autoría de la plataforma: **Juan Manuel Espinosa Galant · Rubik Sota**. La interfaz ofrece «Legal y uso» en el pie, en el enlace permanente `#legal-y-uso` y en la bienvenida («Legal y autoría», el mismo diálogo), con contacto y restricción informativa de venta, reventa y distribución sin autorización expresa del titular. Los recursos de terceros mantienen sus propias licencias, permisos y atribuciones; consulta sus inventarios y documentación. Este texto no es asesoramiento jurídico.
