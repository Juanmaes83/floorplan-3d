# Ferrow B · Opciones de la propuesta (extras con imagen, partidas y precio)

Recorrido: **Entregar → Historia del cambio → Guardar revisión → Previsualizar como cliente → Descargar para el cliente**. Datos sintéticos: caso de control Baldosa 80×80 → Moqueta con los presupuestos del laboratorio UX‑07. Los precios son ficticios y llevan esa etiqueta en el propio dato.

## Qué hace

- **Profesional** (`Opciones de la propuesta`, junto a «Coste»):
  - marca hasta 6 partidas del presupuesto **guardado** de la propuesta como opcionales;
  - decide para cada una si está incluida al abrir;
  - elige la vista vigente que la acredita, si existe, y la partida que requiere;
  - elige la imagen base: la planta de la propuesta o una vista preparada.
- **Indisponibilidad con motivo.** La opción o el bloque se desactivan y dicen por qué cuando:
  - falta el precio, la cantidad o el IVA;
  - la partida ya no está en el presupuesto;
  - el presupuesto es de otra revisión;
  - hay partidas sin valorar fuera de las opciones;
  - la moneda no es el euro.
- **Cliente** (`propuesta/opciones.html`, dentro del ZIP existente). La imagen, el importe base, las partidas que cambian, el total sin IVA, el IVA y el total con IVA aparecen juntos.
  - Cada clic o pulsación de tecla actualiza el desglose al momento.
  - Quitar un extra incluido lo resta una sola vez.
  - Elegir una opción añade la partida que requiere. Quitar esa partida quita también lo que depende de ella.
  - La imagen depende de la selección:
    - con las opciones iniciales, se ve la imagen base;
    - si la selección corresponde a una opción con vista, se ve esa vista;
    - en cualquier otra combinación se conserva la imagen base y el pie explica qué representa.
  - En el móvil hay una barra fija con el total con IVA.
  - La elección se conserva durante la sesión de consulta.
  - Muestra también las partidas que explican el cambio frente al estado actual, las mismas de la portada.
- **Portada estática.** Se mantiene igual. Solo cuando hay opciones añade una línea: cuántos extras se pueden activar y el importe tal como se presenta la propuesta.

## Autoridad de importes

`js/proposal-options-core.js` calcula cada combinación válida de opciones (como máximo 2⁶) con `FloorPlanBudget.calculateBudget` sobre el presupuesto guardado, quitando las partidas no elegidas. Por tanto, Presupuestar fija los importes, el IVA por partida y el redondeo.

El núcleo no multiplica precios. Solo comprueba al céntimo que cada total es igual a la base más o menos las partidas que cambian; si no cuadra, no hay entrega.

El HTML del cliente solo muestra esos importes congelados. Su único script es fijo, y la CSP lo autoriza por su hash: `default-src 'none'`, `connect-src 'none'` y `form-action 'none'`. No hace peticiones de red ni tiene formularios.

## Revalidación y conservación

- La clave de la vista previa incluye el modelo de opciones. Si cambia el presupuesto (por ejemplo, desde otra pestaña), las opciones, las vistas, el proyecto o la revisión, «Descargar» queda bloqueado hasta volver a previsualizar.
- La simulación no modifica el proyecto, el presupuesto guardado ni la propuesta guardada. La prueba los compara antes y después.
- RUBIK no registra un estado de aceptación del cliente en esta entrega. El HTML lo dice expresamente: es una simulación de consulta y la decisión se comunica al estudio.

## Evidencia ([`pruebas.txt`](pruebas.txt), 15/15, código de salida 0)

| Prueba | Cubre |
|---|---|
| `tests/proposal-options-core.test.cjs` (7/7) | Normalización; extra incluido, excluido y sin precio; suma; resta una vez; IVA y redondeo (cada combinación es igual a Presupuestar); dependencias e idempotencia; imagen base, vista propia y base explicada; motivos de indisponibilidad; HTML sin red con hash CSP; ES/EN |
| `tests/proposal-options.browser.test.cjs` (1/1) | Recorrido real con vistas 3D vigentes, configuración del profesional, foco conservado, vista previa aislada (`iframe sandbox="allow-scripts"`) con los mismos bytes que el archivo, ZIP descomprimido y abierto **sin red** en 1440 × 900 y 390 × 844, teclado (Espacio), pulsaciones repetidas, sesión conservada al recargar, barra fija en móvil, proyecto, presupuesto y propuesta intactos, revalidación tras cambiar el presupuesto, sin chino visible |
| `tests/story-proposal-core.test.cjs` (7/7) | Regresión del núcleo de la propuesta |

Regresión de Historia del cambio en este mismo delta: `story-proposal`, `story-layers` y `story-flow` en navegador, **10/10**.

Archivos de evidencia:
- [ZIP de propuesta sintético](propuesta-opciones-sintetica.zip)
- [opciones.html](opciones.html)
- [índice del cliente](manifiesto-cliente.json)
- capturas: [profesional](opciones-profesional.png), [vista previa](opciones-vista-previa.png), [ZIP en escritorio](opciones-zip-1440.png) y [ZIP en móvil](opciones-zip-390.png)

Las capturas muestran la combinación Pintura + Rodapié, con la vista del salón preparada para Pintura y la ventana incluida al abrir.

## Límites

- Probado en Chromium (Playwright), escritorio y móvil emulado. Quedan pendientes Safari/iOS, Firefox y Android físicos.
- Una opción admite un solo requisito en la interfaz; el núcleo admite varios. La comparación interactiva de dos propuestas y la devolución de preferencias quedan para el piloto, como fija el encargo.
- Las vistas de opción se limitan a opciones no incluidas al abrir. La vista de una opción incluida al abrir coincidiría con la imagen base.
