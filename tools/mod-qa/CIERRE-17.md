# CIERRE-17 · Comparación de materiales para aprobación

22/12/2026 · Rama `claude/cierre-14-96936d4`. Aprobado por el propietario el 22/12/2026 y aplicado en la candidata.

![Actual y propuesta, a distancia de estancia y de detalle](../../docs/qa/cierre-17/materiales-actual-propuesta.jpg)

Las 24 capturas de CIERRE-13 se repitieron y pasan, pero no sirven para decidir: a 1440 px solo cambia entre el 0,5 % y el 1,3 % de la imagen, porque cama, muros y paneles tapan el suelo. `rooms17.cjs` usa la misma estancia vacía, la misma cámara y la misma luz.

| Material | Color y dibujo | Relieve y brillo | Recomendación |
|---|---|---|---|
| Terrazo | Mismo tono. Aparecen las lascas, que hoy no se ven | Gana reflejo de pulido | **Sustituir** |
| Granito | Desaparecen la baldosa y sus juntas. Es otro producto | Gana reflejo de pulido | Añadir como acabado nuevo |
| Mármol | El mosaico pasa a losa con vetas. La veta se repite de forma visible | Gana algo de reflejo | No publicar hasta corregir la repetición |
| Pizarra | Desaparece el despiece irregular y queda casi lisa | Gana relieve fino | Mantener la actual |

Sustituir granito, mármol o pizarra cambiaría el aspecto de proyectos ya guardados.

**Rendimiento:** cada propuesta ocupa 4 MB de memoria gráfica frente a 0,35 MB, y genera tres texturas de 512 px. El laboratorio midió entre 224 y 314 ms por material. Todo se midió con renderizado por software, no en un teléfono real.

**Pruebas:** laboratorio 11/11, `rooms13.cjs` 12/12, `rooms17.cjs` 8/8 sin errores de página. Lámina: `rooms17-lamina.py`.

## Decisión aplicada

- **Terrazo:** sustituido en la misma ficha (`surface-terrazzo-tiles`). Los proyectos guardados que lo usan lo muestran al abrirse, sin cambiar sus datos.
- **Granito pulido:** acabado nuevo (`surface-granite-polished`). La baldosa de granito no cambia. El catálogo pasa de 50 a 51 acabados.
- **Mármol y pizarra:** sin cambios.

Las texturas se hornean una vez (`hornear17.py`) y viajan como archivos del catálogo con huella verificada. No se publica el motor FastNoise ni se genera nada en el dispositivo. Plano 2D, miniaturas y 3D muestran el mismo material. Cada una ocupa 1,4 MB de memoria gráfica en lugar de los 4 MB del laboratorio.

**Diferencia con el laboratorio:** el brillo es uniforme en toda la superficie y no se incluye el relieve, que era de 0,04 mm. [Resultado con el catálogo real](../../docs/qa/cierre-17/publicado-terrazo-y-granito.jpg).

**Volver atrás:** revertir el commit restaura el terrazo. Un proyecto que ya use el granito pulido mostraría entonces su color de respaldo.
