# Examen completo · Casa Almendro

Encargo para la **ventana 2**. La ventana 1 (jefe) creó la vivienda, los planos y este guion; la ventana 2 ejecuta, graba, apunta y publica. No corrige código.

## 1. Qué se demuestra

Una vivienda **nueva y ficticia** de dos plantas entra en la plataforma por **cada formato aceptado** y, con cada uno, se recorre lo mismo: abrir, trabajar, guardar, recuperar y entregar. En ordenador y en móvil, grabado en vídeo. Los fallos se apuntan; no se esconden ni se rebaja una prueba para que salga en verde.

## 2. Material (carpeta `tools/mod-qa/casa-almendro/`)

| Archivo | Para qué |
|---|---|
| `casa-almendro.json` | Vivienda completa: 2 plantas, 16 estancias, 34 huecos, 73 muebles, 205 m² útiles, escalera, techos, armarios con interior, capas de muro, terraza, porche y muro de jardín curvo hecho con tramos rectos |
| `casa-almendro-curva.json` | La misma con fachada **curva** y un muro **inclinado** de verdad (formato 2.x, función sin activar) |
| `datos-ficticios.json`, `logo-taller-almendro.png` | Estudio, cliente, dirección, IVA y precios inventados |
| `planos/` | Los planos en todos los formatos |
| `generar.cjs`, `planos.cjs` | Cómo se hicieron; se pueden repetir |

Medidas para calibrar: ancho total **14 600 mm**; segunda cota, fondo **12 000 mm** (las dos están dibujadas en el plano).

## 3. Entradas que se prueban

Cada fila es una **vuelta completa** (apartado 4), en ordenador y en móvil.

| Nº | Entrada | Archivo de `planos/` | Cómo se obtiene la casa |
|---|---|---|---|
| 1 | Proyecto JSON | `../casa-almendro.json` | Directa, 2 plantas |
| 2 | Proyecto ZIP | `casa-almendro.zip` | Directa, 2 plantas |
| 3 | IFC | `casa-almendro.ifc` | «Importar todas las cotas» |
| 4 | DXF de Rubik | `planta-baja-rubik.dxf` | Automática; añadir la planta alta con `planta-alta.dxf` |
| 5 | DXF externo | `planta-baja.dxf` + `planta-alta.dxf` | Automática |
| 6 | PDF vectorial | `planta-baja.pdf` + `planta-alta.pdf` | «Importar muros con medidas» |
| 7 | PDF de dos páginas | `dos-plantas.pdf` | Una página por planta |
| 8 | PDF como imagen | `planta-baja.pdf` | «Usar como imagen» |
| 9 | RoomPlan (iPhone) | `planta-baja-roomplan.json` + `planta-alta-roomplan.json` | Automática |
| 10–18 | PNG, JPG, WebP, SVG, TIFF, BMP, GIF, AVIF, HEIC | `planta-baja.*` | Calibrar y trazar encima |
| 19 | Foto de móvil girada y torcida | `foto-movil-girada.jpg` | Calibrar y trazar encima |

Extensiones iguales con otro nombre (`.jpeg`, `.jfif`, `.tiff`, `.heif`): renombrar una copia y comprobar solo que entra.
**USDZ:** la plataforma lo ofrece en el selector. Comprobar qué hace con un archivo cualquiera y anotar si la respuesta es clara.
**Deben rechazarse con un aviso claro y sin tocar el proyecto abierto:** `no-valido-autocad.dwg` y `no-valido-danado.pdf`.

Entradas de imagen (8 y 10–19): calibrar con las dos cotas, trazar **la planta baja completa** (muros, estancias, puertas y ventanas) con las herramientas reales sobre la imagen, y colocar al menos un mueble por estancia. El trazado se programa una vez en milímetros y se repite igual con cada formato. La planta alta se añade desde «Plantas…» con `planta-alta.*` si existe en ese formato o con `planta-alta.png`.

Comparar siempre el resultado con `casa-almendro.json`: número de estancias, puertas y ventanas, superficie útil (120,51 m² y 84,64 m²) y ancho total. Anotar la diferencia aunque «parezca bien».

## 4. Vuelta completa, igual para cada entrada

1. **Entrar:** subir el archivo por el botón; en ordenador, también arrastrándolo. Aviso de resultado correcto.
2. **Diseñar 2D:** las dos plantas, cotas, estancias, muebles; mover un muro, cambiar una puerta y una ventana, añadir, girar y quitar un mueble, cambiar un suelo y una pared; deshacer y rehacer todo.
3. **Escalera y plantas:** cambiar de planta; escalera y hueco visibles (crearla si la entrada no la trae).
4. **3D:** exterior, interior, ver todas, sección, luz solar, noche, maqueta blanca, mobiliario, techos.
5. **Paseo:** entrar por la puerta, recorrer cocina, salón, baño y dormitorios de ambas plantas, y salir. En móvil, también en horizontal.
6. **Verificar proyecto, lista de materiales y cuadro de carpintería** (fijar marcas y verlas en la lámina).
7. **Analizar:** superficies, orientación, sol por estancia, visita de obra, comprobar el plano, exterior y petos.
8. **Presupuestar:** cantidades, borrador, precios de la plataforma y, donde falten, los ficticios; IVA 10 %; exportar e importar; plan de obra. Recalcular el total por separado y comparar al céntimo.
9. **Entregar:** todos los entregables del apartado 5 y abrir cada archivo descargado.
10. **Guardar:** guardar, recargar la página, cerrar y volver a abrir; JSON y ZIP de ida y vuelta. El proyecto debe quedar idéntico.
11. **Idioma:** ES y EN, sin ningún carácter chino visible.

## 5. Entregables

Marcar cada uno: *generado · abierto · correcto · grabado*. Correcto es abrir el archivo y comprobar que es **esta** casa, con su nombre, sus dos plantas, sus medidas y la marca Taller Almendro.

- **Documentos:** lámina a escala (las dos plantas), ficha de superficies, dossier del proyecto, dossier económico, informe de visita de obra, informe de orientación, material board, cuadro de carpintería, lista de materiales, presupuesto (PDF, CSV/Excel, BC3), plan de obra y su exportación, visita de obra con nota de voz.
- **Dibujo:** dibujo vivo (del grafito a la realidad), Blueprint 3D (lámina y vídeo), Despiece 3D (lámina y vídeo), corte, axonometría, maqueta.
- **Imágenes:** 5 vistas del proyecto, render por vista, fachada y acceso, paleta desde una referencia, estudio de imágenes, reforma desde fotografía.
- **Películas:** cada efecto de «Películas del proyecto», del mapa al 3D, del plano a la vivienda, evolución de obra (4D), vídeo de Presentación, presentación guiada y con gestos.
- **Cliente:** ver como cliente, archivo HTML sin conexión, observaciones, alternativas A/B/C, comparar revisiones, historia del cambio, enlace para el cliente.
- **Archivos técnicos:** JSON, ZIP, DXF, IFC (reimportar los cuatro), escena para Blender y GLB.
- Además, todo lo que aparezca en Diseñar, Analizar, Presupuestar, Entregar y «Todas las herramientas de RUBIK» y no esté en esta lista. Hacer el inventario **desde la pantalla** y no dejar ninguna sin marcar.

**Blender:** no basta con descargar la escena. Instalar `bpy` con pip (5.3.1), importar la escena con `scripts/interop/blender-scene-import.py` y sacar al menos exterior, axonometría y cuatro interiores con `blender-scene-render.py`.
**Render IA y otros servicios de pago:** recorrer el flujo hasta el paso que gasta, sin gastarlo. Se anota «pendiente de permiso», nunca «aprobado».
**Enlace para el cliente:** igual, hasta el código de publicación.

## 6. Pruebas que se hacen una sola vez (con la entrada 1)

- **Dirección, Catastro y orografía reales.** Desde el emplazamiento, usar un **edificio público** de una zona con pendiente, buscado en los servicios oficiales: parcela, foto aérea, relieve, edificios vecinos, colocación de la casa en la parcela, sol con ese lugar. Después, el mismo recorrido con la dirección ficticia. Si un servicio externo falla, apuntar cuál y qué ve el usuario.
- **Muros curvos e inclinados** (`casa-almendro-curva.json`). En la Preview: debe abrirse, verse en 2D y 3D, medirse y exportarse, y avisar con claridad de que no se puede editar. En local, con `globalThis.RUBIK_OP07_STATE='active'` puesto por la prueba: curvar, inclinar, dividir, guardar, recargar, presupuestar y exportar DXF. **No se activa en el código.**
- **Techos:** añadir, mover y quitar una lámpara, un riel de cortina y un aire acondicionado.
- **Sin conexión**, dos pestañas abiertas, y el botón atrás del móvil.

## 7. Dispositivos y grabación

- Ordenador: Chromium 1440×900. Móvil: Android (Chromium, Pixel 7) y iPhone (WebKit, iPhone 15), vertical y horizontal. Es el motor del teléfono, no el teléfono: así se escribe en el informe.
- iPhone: `tools/mod-qa/instalar-webkit.sh <carpeta>` instala el motor aparte, sin tocar Chromium, e imprime el valor de `WK` que usa `telefonos.cjs`.
- Las entradas 1 y 6, completas en los tres. Las demás, completas en ordenador y Android; en iPhone, pasos 1, 2, 4, 9 y 10.
- Vídeo de cada vuelta, con rótulo de entrada y paso. Al final, dos montajes de 3 a 5 minutos: «Casa Almendro en ordenador» y «Casa Almendro en móvil», con lo mejor de cada área y un paseo entero por las dos plantas.
- Mirar los vídeos y las capturas antes de darlos por buenos.

## 8. Cómo trabajar

- Un único guion automático con dos parámetros, **entrada** y **dispositivo**; reanudable y por partes de alrededor de un minuto, 3 en paralelo como máximo. Punto de partida: `tools/mod-qa/telefonos.cjs`.
- La batería se ejecuta en local sobre este código. En la Preview, una vuelta con la entrada 1 en ordenador y otra en Android.
- Orden: entrada 1 entera, publicar y avisar; luego 6, 3, 5, 9, 10 y el resto.
- Publicar al terminar cada entrada, no todo al final.

## 9. Resultados

Rama propia `claude/examen-casa-almendro`, creada desde el commit de este encargo. Carpeta `tools/mod-qa/casa-almendro/resultados/`:

- `RESULTADO.md`: resumen en una página, matriz entrada × paso × dispositivo y lista de entregables.
- `HALLAZGOS.md`: cada fallo con número, gravedad (P0 a P3), formato, dispositivo, pasos exactos, qué se esperaba, qué pasó, captura y archivo de código probable. Repetir una vez cada fallo, a solas, antes de apuntarlo.
- `entregables/`: un ejemplo real de cada archivo. `capturas/` y `videos/` (MP4 720p, cada archivo por debajo de 40 MB y la carpeta por debajo de 200 MB).

Estados permitidos: **pasa · falla · no ejecutado (motivo) · pendiente de permiso**.

## 10. Límites

- No corregir código, no fusionar, no desplegar, no abrir PR, no lanzar GitHub Actions, no gastar y no tocar otras ramas.
- El repositorio es público: nada de referencias catastrales, coordenadas del edificio real, códigos ni el enlace de la Preview en archivos, capturas o vídeos. La parte de Catastro se publica recortada o tapada.
- Solo datos ficticios.

## 11. Ya visto al preparar los archivos

Comprobado una vez en ordenador: los 19 formatos se reconocen y los dos inválidos se rechazan con aviso. En IFC y PDF solo se llegó a la ventana donde se elige qué importar.

Corregido por la ventana 1 en el commit siguiente al del encargo. Confirmarlo en la vuelta:

1. **DXF externo:** daba 0 ventanas y 1 estancia de 8. Ahora: 29 muros por planta, 18 y 16 huecos, y las 14 estancias cerradas. Las correderas entran como ventanas, porque el dibujo no las distingue. Porche y patio no son estancias: están abiertos por un lado.
2. **Verificar proyecto en la planta alta:** decía «Sin puerta de entrada». Ahora cuenta la escalera.
3. **Verificar proyecto en estancias en L:** avisaba de «contorno lejos de los muros» con el contorno bien colocado. Corregido.

Corregido después: ese aviso tampoco sale ya en Porche y Patio.

**Paseo en ordenador:** lanzar Chromium completo (`executablePath`), no el reducido de Playwright, que inventa movimientos de ratón y agota la memoria. Ver `ARREGLOS-EXAMEN.md`.

Si el examen ya había empezado desde el commit del encargo, unir `claude/union-piedras-tanda1` en la rama propia y repetir solo la entrada 5 y el paso 6. Anotar en cada resultado con qué commit se obtuvo.
