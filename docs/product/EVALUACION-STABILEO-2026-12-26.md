# Evaluación de Stabileo frente a RUBIK SOTA · 26/12/2026

**Veredicto: no interesa integrarlo. Interesan cuatro ideas, reescritas por nosotros, y como mucho una entrega por IFC al técnico que calcule.** Documento de análisis: no autoriza código, PR, gasto ni despliegue.

| Dato | Valor |
|---|---|
| Fuente | [lambdaclass/stabileo](https://github.com/lambdaclass/stabileo) `43caa76f741a9911246c27a2589b20e0492aac83` (26/12/2026), versión 0.6.2 |
| Comparado con | `claude/union-piedras-tanda1` @ `cd869e2610c3667e9432d525cf83f5d7ae9ae89e` |
| Método | Lectura de código y documentación. **No se ha ejecutado Stabileo** ni medido su precisión con nuestros planos |
| Código copiado | Ninguno |

## Qué es

Programa de **cálculo de estructuras** en el navegador: barras, placas, cargas, esfuerzos, hormigón y acero. Motor en Rust, web en Svelte/TypeScript, servidor en Elixir. Su `docs/POSITIONING.md` dice que no pretende sustituir a un CAD/BIM ni ser un sistema completo de documentación de obra.

## Por qué no integrarlo

1. **Licencia AGPL-3.0** (solo la biblioteca `lean/` es MIT). Usar su código en nuestra web podría obligar a ofrecer el código fuente de la obra combinada. Nuestra regla GOV-05 exige dictamen antes de trasplantar AGPL.
2. **Sin normativa española propia.** España cae en los Eurocódigos con valores recomendados (`web/src/lib/codes/country-defaults.ts`). CTE, NCSE-02 y Código Estructural figuran como planificados (`research/papers/building-codes/docs/planned/europe-national.md`).
3. **Responsabilidad.** Un resultado de cálculo exige técnico competente. RUBIK solo guarda el uso declarado del muro; no calcula. El propio proyecto publica 128 avisos de resultados erróneos (señal de rigor, y también de riesgo). Su diseño de armado y uniones sigue en desarrollo y viene apagado.
4. **Otra arquitectura** y otro usuario: ingeniería, no reforma, interiorismo ni presupuesto para cliente.

## Comparación

| Área | RUBIK | Stabileo | Conclusión |
|---|---|---|---|
| Planos DXF | Muros, huecos y estancias, sin IA | Muros por caras, huecos, estancias, escaleras y varias plantas en un archivo; IA opcional | Dos ideas útiles (1 y 2) |
| Planos PDF | Lectura vectorial, sin IA | La página pasa a imagen y la lee una IA con la clave del usuario | Nuestro enfoque no depende de un servicio de pago |
| IFC | Muros, huecos y estancias, con ida y vuelta | Barras, losas, muros, zapatas y escaleras; no usa huecos ni `LoadBearing` | Se complementan, con las carencias de abajo |
| Presupuesto | BC3, borrador, precios, plan de obra | Partidas de estructura y BC3 | Nada que ganar |
| 3D, interiorismo, paseo, entregables | Sí | No es su objetivo | Nada que ganar |
| Cálculo estructural | No | Sí | Fuera de nuestro producto |

## Ideas que sí interesan (implementación propia, por orden)

1. **Varias plantas en un mismo DXF:** separar grupos de muros alejados y nombrarlos por su título.
2. **Certeza por elemento leído:** «leído / deducido / dudoso», para que el usuario revise solo lo dudoso.
3. **Leer la escalera** a partir de los peldaños dibujados.
4. **Avisos retroactivos:** si un error de medición o presupuesto llega a producción, decir qué falló, a qué proyectos afecta y qué hacer.

## Carencia nuestra detectada

El IFC de RUBIK **no exporta forjados, escaleras ni cubierta**, aunque el proyecto conoce el canto del forjado (`slabThicknessMm`) y la escalera. En Casa Almendro salen 58 muros, 14 puertas, 17 ventanas y 16 estancias, y 0 forjados. Conviene completarlo para cualquier programa BIM, no solo para Stabileo.

Para una entrega a cálculo hay otro límite: por su código, Stabileo tomaría **todos los muros como estructurales**, incluidos los 23 que marcamos como no portantes, y sin descontar huecos. Haría falta que el técnico los filtrase.

## Momento

Después de cerrar el examen de Casa Almendro y la Preview. Primero la exportación de forjados y escalera; luego las ideas 1 y 2, cada una en laboratorio aislado y con baseline.

## En cola · aprobado por el propietario el 26/12/2026

**IFC-FORJADOS-ESCALERA:** añadir forjados y escalera al IFC de RUBIK. **Empieza cuando termine el examen de Casa Almendro**, no antes, para no cambiar el código que se está examinando.

- **Alcance:** `js/ifc-export.js`. Forjado de cada planta superior con su canto (`slabThicknessMm`) y su hueco de escalera; escalera con sus tramos.
- **Fuera de alcance por ahora:** la cubierta (sin aprobar) y cualquier cálculo estructural.
- **Antes de tocar nada:** comprobar qué datos de forjado, hueco y escalera guarda el proyecto y quién consume el IFC, incluida nuestra propia importación.
- **Aceptación:** Casa Almendro exporta su forjado y su escalera en la posición y con las medidas del proyecto; la ida y vuelta conserva muros, huecos, estancias y nombres de planta, sin duplicar nada; un proyecto de una planta no cambia; pruebas de IFC y regresión en verde.
- **Límites:** sin PR, fusión ni despliegue. Las cuatro ideas de Stabileo siguen siendo propuestas, no están aprobadas.
