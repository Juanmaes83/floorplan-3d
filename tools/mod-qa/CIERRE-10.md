# CIERRE-10 · Estado consolidado y condiciones de integración

> **Actualización del 22/12/2026** · Consulta el [estado contrastado con el código](CIERRE-13.md) y las [tareas de continuidad](CLAUDE-CONTINUIDAD.md). Los registros anteriores conservan el estado de su fecha.


22/12/2026 · La rama codex/cierre-01-10-6dd273d conserva como base la [Preview de #384](https://floorplan-3d-lqeuu7bvb-juanma-espinosas-projects.vercel.app/) en 6dd273d. Los cambios posteriores se probaron localmente en la rama aislada. Sin fusión ni promoción.

| Corte | Commit | Resultado y límites | Drive |
|---|---|---|---|
| [01](CIERRE-01.md) | 4b419d13 | Inventario de 585 referencias y 39 PR abiertos. Quedan 249 referencias sin verificar y 124 con integración previa cuyo extremo requiere revisión. Sin borrados. | [ZIP](<https://drive.google.com/file/d/1zecbyZTu_mbIjnSXgg-lEI0qEG1t_ZkS/view?usp=drivesdk>) |
| [02](CIERRE-02.md) | f586126a | Reglas ArchLang de #380 en Analizar. 91 pruebas locales superadas. | [ZIP](<https://drive.google.com/file/d/1YVbcFUk9civ1j8IPzkfLD-8DQ9TEwCgJ/view?usp=drivesdk>) |
| [03](CIERRE-03.md) | 02630aca | Carpintería por unidad, rodapié por metro y suelo por superficie. La tarifa requiere elección y confirmación. | [ZIP](<https://drive.google.com/file/d/1u08lcN7rB2qIH5VkT__jSglqJCy-iGqQ/view?usp=drivesdk>) |
| [04](CIERRE-04.md) | c891551f | Cortes XYZ en ambos sentidos, selección y recuperación de cámara. | [ZIP](<https://drive.google.com/file/d/1nH0kScTOOMf634UQlmfsHMPlEsZF7qhE/view?usp=drivesdk>) |
| [05](CIERRE-05.md) | edb8ae78 | Medición por capas y comprobación independiente de volúmenes. Pendiente combinar curvatura y pendiente. | [ZIP](<https://drive.google.com/file/d/17mh4_XfyzSR46iekDpIqiM__QtTamhOt/view?usp=drivesdk>) |
| [06](CIERRE-06.md) | b7dcf9ae | IFC4 para rectas inclinadas y curvas uniformes facetadas sin huecos. IfcOpenShell verificó dos volúmenes. Falta validar ida y vuelta y curvas con huecos. | [ZIP](<https://drive.google.com/file/d/18Wuo4mwv1D5UWgH_7HgGg5cmvaYKBwcs/view?usp=drivesdk>) |
| [07](CIERRE-07.md) | fb9a076c | Laboratorio de materiales de #377. Se mantienen los acabados predeterminados hasta la revisión visual. | [ZIP](<https://drive.google.com/file/d/1V7V4O3nazbHZtEtxfqiM9t21P86sMra4/view?usp=drivesdk>) |
| [08](CIERRE-08.md) | 2a009ca2 | 40 arranques correctos a 960 px. Se probó recuperación de PDF. La causa del fallo intermitente original sigue sin confirmarse. | [ZIP](<https://drive.google.com/file/d/1-j2N7wgX0S5b4IhQQfkCYP0j-N8HqPhU/view?usp=drivesdk>) |
| [09](CIERRE-09.md) | 995c24c7 | 80/80 en diez archivos de auditoría. Recorridos adicionales en cinco tamaños. Ver alcance exacto en el registro. | [ZIP](<https://drive.google.com/file/d/1d_0Gqtxbuo18eGjUzI4s-8Gx4IrZrXyF/view?usp=drivesdk>) |

## Antes de publicar

1. Revisar las diferencias con #384 y contrastar las ramas pendientes por SHA antes de retirarlas. No integrar otra vez los cambios parciales de #377 y #380.
2. CIERRE-11. Resolver el bloqueo 422 de Actions registrado en [la auditoría transversal](TRANSVERSAL-VISORES.md) y obtener resultados para el SHA elegido. Los resultados históricos de CI corresponden a otra revisión.
3. CIERRE-12. Registrar navegador, dispositivo, orientación, SHA y resultado en Android e iOS. Repetir en la candidata final los flujos afectados por los cambios posteriores a 6dd273d. Contrastar escritorio, prueba táctil de visores, voz, archivos y retorno entre fases.
4. Revisar las limitaciones anotadas en cada corte y obtener aceptación del propietario antes de fusionar o promover. El respaldo 10 contiene el parche acumulado desde 6dd273d y los documentos maestros.
