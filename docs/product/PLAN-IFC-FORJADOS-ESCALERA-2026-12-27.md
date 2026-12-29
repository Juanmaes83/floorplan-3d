# Plan · Forjados y escalera en el IFC de RUBIK · 27/12/2026

> **29/12/2026:** el examen de Casa Almendro ha terminado, así que esta tarea ya puede empezar. `js/plan-intake.js` cambió después de este estudio (PR 385): reléelo antes.


Estudio previo de la tarea **IFC-FORJADOS-ESCALERA** ([encargo](EVALUACION-STABILEO-2026-12-26.md)). Solo lectura del código de `claude/union-piedras-tanda1` @ `3ce09791`; **no se ha programado nada**. Se empieza al terminar el examen de Casa Almendro.

## Qué guarda el proyecto

| Dato | Dónde | Casa Almendro |
|---|---|---|
| Cota, canto y desplazamiento de planta | `levels[].elevationMm`, `slabThicknessMm`, `offsetMm` | 3000, 300, (0, 0) |
| Hueco del forjado | `FloorPlanBuilding.slabVoids()` = huella de la escalera que llega | 1 hueco, 4,25 m², dentro del distribuidor |
| Escalera | `stairs[]`: solo tramo recto, arranque, giro, ancho, longitud y número de peldaños | 1000 × 4250 mm, 17 peldaños de 176,5 mm, huella 250 mm |
| Contorno del forjado | **No existe como dato.** El 3D lo forma con las estancias menos el hueco (`levelSlab()`, `index.html`) | 8 estancias, 119,47 m² brutos, 115,22 m² sin el hueco |

La planta baja no tiene forjado (canto 0 obligatorio): no se exportará solera.

## Quién usa el IFC

- `js/ifc-export.js` se llama solo desde `js/mod-inspector.js`, que le pasa las plantas **sin las escaleras**: hay que pasarle también `stairs`.
- La ayuda del botón dice que no incluye «escaleras ni forjados», en tres idiomas: hay que actualizarla.
- Nuestra importación (`js/plan-intake.js`) cuenta `IFCSLAB` e `IFCSTAIR` y avisa de que no los importa.

## Trampas encontradas

1. **Forjado con juntas.** Las estancias llegan a la cara de los muros. Copiar el 3D deja huecos bajo los tabiques. No es un forjado constructivo y no debe presentarse así.
2. **Aviso nuevo al reimportar.** Nuestro propio archivo pasará a decir «No se importan: 1 forjado, 1 escalera. Conserva el IFC original.» Es cierto y se mantiene; no se silencia.
3. **El canto no vuelve.** Al importar todas las plantas se usa el canto por defecto (`DEFAULT_SLAB_MM`), no el del archivo. Recuperar forjado y escalera al importar es otra tarea, sin aprobar.

## Solución propuesta

- **Forjado:** un `IFCSLAB` `.FLOOR.` por planta superior con canto mayor que 0. Un sólido por estancia, con el hueco en el perfil (`IFCARBITRARYPROFILEDEFWITHVOIDS`), cara superior en la cota de la planta. Hueco recortado a cada estancia, como en el 3D. Así no se añade un `IFCOPENINGELEMENT` que nuestro lector pudiera contar como hueco sin colocar (a confirmar con prueba).
- **Honestidad del dato:** el editor llama al canto «Forjado visual, sin significado estructural». Se escribe una propiedad propia con esa procedencia y **no** se declara `LoadBearing`.
- **Escalera:** `IFCSTAIR` con un `IFCSTAIRFLIGHT`, sólido escalonado según sus peldaños, en la planta de arranque.
- **Identidad:** GUID estables con el mismo mecanismo de muros y estancias.

## Aceptación

1. Casa Almendro: 1 forjado de 115,22 m² y 34,57 m³ entre las cotas 2700 y 3000; 1 escalera de 17 peldaños, de 0 a 3000, sobre su huella.
2. Se conservan 58 muros, 14 puertas, 17 ventanas, 16 estancias, sus GUID y los nombres de planta.
3. Un proyecto de una planta produce el mismo contenido que antes, salvo la fecha.
4. Casos: planta desplazada, escalera girada, hueco que cruza dos estancias, hueco pegado a una pared, canto 0, planta sin estancias, edificio sin escalera.
5. Dos exportaciones seguidas dan los mismos GUID; ida y vuelta sin huecos falsos.
6. Pruebas existentes a repetir: `ifc-roundtrip`, `psc37-ifc-identidad`, `qa09-intercambio`, `plan-intake`, `op07-s1-contract`, `cierre-menores`, `language-build-furnish-properties`, `upload`, `no-chinese-display`. Después, regresión completa.

## Límites

Sin cubierta, solera, cálculo estructural ni importación de estos elementos. Sin PR, fusión ni despliegue.
