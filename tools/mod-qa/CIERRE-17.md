# CIERRE-17 · Comparación de materiales para aprobación

22/12/2026 · Rama `claude/cierre-14-96936d4`. **Ningún material publicado ha cambiado.**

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

**Pendiente:** decisión del propietario sobre cada material.
