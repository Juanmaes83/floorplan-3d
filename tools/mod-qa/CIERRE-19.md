# CIERRE-19 · Candidata, integración y retirada

**Estado: borrador.** No hay cierre definitivo hasta tener batería completa, pruebas en teléfonos reales y aprobación del propietario.

## Candidata
- Rama `claude/cierre-14-96936d4`. **SHA definitivo: pendiente**; se fija al cerrar [CIERRE-18](CIERRE-18.md). La batería corre sobre `7d0ae91d658da72c79a5040a8645d0c6e8d7c818`; después solo hay correcciones de lo que ella encuentra.
- Base `master` `74169a16278d45287014cb787bcfa1644cfb5ed1`. La candidata contiene todo `master` y toda la rama protegida `codex/integracion-fase6-9054e52` (`6dd273d1`), que no se ha tocado.
- Fusión simulada con `git merge-tree` contra ambas: sin conflictos.

## Integración (requiere aprobación expresa)
1. Desplegar una Preview de la candidata y pasar [las pruebas en teléfono](CIERRE-19-FISICAS.md).
2. Confirmar que `master` sigue en `74169a16`. Si ha avanzado: incorporarlo y repetir la batería.
3. Crear la etiqueta de retorno sobre el `master` actual.
4. Fusionar con commit de fusión, para poder deshacerlo de una vez. Sin aplastar historia ni borrar ramas.
5. Comprobar en la Preview de `master`: abrir ejemplo, editar, recargar, 3D, presupuesto, lámina, IFC. Después, y con otra aprobación, producción.

## Retirada
- **Producción:** volver a promover el despliegue anterior.
- **Código:** `git revert -m 1 <commit de fusión>`.
- **Datos:** no hay migraciones. Comprobado en local con el mismo navegador: un proyecto guardado por la candidata (70 muros, 13 estancias, muro demolido, acabados y presupuesto) se abre igual en `master`, se edita allí y la candidata lo recupera con ese cambio. No se probó con edificios de varias plantas.
- El formato avanzado OP-07 2.x sigue desactivado; por eso la retirada no deja proyectos ilegibles.

## Qué cambia fuera de la interfaz
- `api/render.js`: un cobro incierto conserva la reserva. `api/view.js`: error claro si falla el origen. `vercel.json` y `multiformat-import.yml`: cambios ya existentes en la rama, a revisar en la fusión.

## Decisiones del propietario
1. Desplegar la Preview de la candidata para los teléfonos.
2. Aprobar o no la integración.
3. Optimización de CI ([QA-13](QA-13.md)).
4. Activar OP-07 2.x y OP-05 P3/P4: recomendado dejarlo fuera de esta entrega.
5. Presupuesto: gastos generales, beneficio y descuentos; demolición en superficie bruta; total de edificio ([QA-07](QA-07.md)).
6. Traducir las láminas Blueprint y Despiece al inglés.
