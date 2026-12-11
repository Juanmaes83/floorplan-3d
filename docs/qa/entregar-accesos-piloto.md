# Entregar · películas, gestos y Villa Linde

Codex · 5 de diciembre de 2026. Base `master@133c3a092af04a69e9b01a1f54c5224fe3e66707`. Composición con las películas de `49a91d0b` y la salida de Blender de `783b6ef9`.

## Revisión en Preview

Abrir la vivienda de ejemplo y entrar en **Entregar → Índice de la entrega → Para tu cliente**. Tras Presentación 3D aparecen estas tres fichas.

- **Películas del proyecto (P12)**. «Ver del mapa al 3D» reproduce «Desde el paisaje» en un emplazamiento sintético. «Preparar con mi proyecto» abre ese efecto con los requisitos del proyecto actual. La ficha conserva «Elegir efecto» con Maqueta abierta y Pieza a pieza. El render de un proyecto propio sigue haciéndose con el kit de Blender.
- **Presentación con gestos (P11)**. «Preparar la presentación» carga el módulo al pulsar desde la URL normal. La cámara requiere activación voluntaria. El enlace de laboratorio conserva sus accesos de ensayo. La ficha indica que está en ensayo.
- **Chalet de ejemplo · Villa Linde (P13)**. «Abrir copia del chalet» importa las dos plantas con el importador de edificios y vuelve a Entregar. El proyecto anterior sigue en Proyectos.

La película de 25 s procede del [rodaje aprobado](pelicula-efectos/desde-el-paisaje/03-render-largo-y-composicion/README.md). La copia web conserva los 600 fotogramas, a 1280 × 720 y 24 fps. Su SHA-256 es `8e72baaf7b1de22a5998fcd799106c3cd9e45f07b3e7585db4e880d4bf9009cb`. El [JSON de Villa Linde](https://github.com/Juanmaes83/floorplan-3d/blob/cf974835160f8a988fbd0aa357a156390bf1179a/docs/qa/auditoria-324-villa-linde/villa-linde/aceptacion/villa-linde-aprobada.json) coincide byte a byte con la muestra publicada. Cada portada procede de su propio caso.

## Evidencia local

- Chromium 151 en Windows. Películas y copia de Villa Linde en escritorio y móvil emulado, ES y EN; ZIP de películas, 5/5.
- Desde URL normal, apertura y vuelta de P11 con cámara apagada; reapertura de escritorio y móvil con recuperación de foco y desplazamiento, 3/3.
- Exportación de escena habitual y retorno con «Cerrar» después de descargar, 8/8. Render por estancia C2-A, C2-B y las dos variantes de C2-D, 4/4.
- La revisión de jerarquía y navegación de Entregar falló al asignar a P12 el estilo de acción primaria. Se recuperó el estilo común y pasó 4/4.
- Pruebas de núcleo de gestos, películas y kit Blender, 63/63. Guarda de cobertura, 0 pruebas descubiertas.

Quedan la CI de esta composición, la validación del Preview en móvil físico y la integración del SHA autorizado. La demo y las entradas de preparación de este corte se prueban en Entregar.
