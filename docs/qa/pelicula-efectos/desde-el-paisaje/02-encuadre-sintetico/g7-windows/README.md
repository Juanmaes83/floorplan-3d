# Desde el paisaje · G7 técnico de Windows para bb206611

**Verificado en Windows** sobre la candidata `bb206611ab3a473597acfdc78f47f2a7fec6bd23` de `claude/paisaje-encuadre`, árbol `9eacc142ae010c4dbf2c999fe2a812aff2ba0898`, base funcional `875d568306ac00d3272da72b5ea9152579bf9a73`. El kit exacto es `d486b0565e85533658c54a4dab9f587d99f73969e6973ad3c10c04f824c7d647`. [Expediente de Claude Code 3](../README.md)

## Exportación y cámara en Windows

Exporté desde la aplicación en Chromium 151.0.7922.34, con Node 24.14.1, y preparé los ZIP con Blender 5.2.1 LTS. Cada ZIP pasó **14/14**, con el kit idéntico al candidato y la revisión identificada en la aplicación. Ambos terrenos son sintéticos y el navegador registró cero peticiones externas bloqueadas. Las cuatro pasadas de cámara midieron 600 fotogramas cada una con el medidor de la candidata, sobre las mismas escenas de Windows. La referencia anterior se ejecutó con su kit `94141bb6` junto a los módulos auxiliares del ZIP.

| Medida | Llano, antes → después | Montículo, antes → después |
|---|---:|---:|
| Fotogramas con el borde de malla visible | 231 → 0 | 237 → 0 |
| Fotogramas con vacío bajo el horizonte | 239 → 0 | 245 → 0 |
| Fotogramas sin terreno debajo | 50 → 0 | 50 → 0 |
| Máximo giro de la mirada | 0,384 → 1,189°/fotograma | 0,466 → 1,088°/fotograma |
| Fotogramas bajo el terreno o en contacto con el edificio | 0 → 0 | 0 → 0 |
| Altura mínima sobre el terreno, fuera de la casa | 1,545 m → 1,545 m | 1,410 m → 1,410 m |
| Cruce del hueco real de la puerta | 474 → 475, un cruce en ambos kits | 474 → 475, un cruce en ambos kits |

Las posiciones registradas de f264 a f599 coinciden a resolución de un milímetro en ambos casos. El acceso conserva el recorrido y la orientación cambia ligeramente al salir del vuelo, como declara el expediente. En el primer intento de ejecutar el control anterior faltaba el módulo auxiliar junto al kit separado. La repetición usa el kit anterior sin cambios, colocado al lado del módulo del ZIP.

**Regresiones de Windows:** 32/32 de Node y 5/5 de navegador, incluyendo la selección del efecto, el ZIP de la misma revisión y las rutas de Entregar en español e inglés. [TAP](regresiones-windows.tap) · [Mediciones y huellas](mediciones-windows.json)

## Lectura visual de las muestras

- Los cuatro clips H.264 a 1280 × 720 y 24 fps se decodifican completos. Son 152 fotogramas en total, con el recuento esperado y sin fotogramas negros. Revisé los fotogramas de inicio, transición y acceso y el rótulo a tamaño nativo. [Resultados](clips-validacion.json)
- El plano inicial conserva la casa centrada y elimina el borde visible de la malla. En los dos segundos publicados apenas se percibe el desplazamiento de cámara. Es la decisión visual principal para Juanma.
- En la aproximación, la puerta se reconoce. El muro lateral ocupa buena parte del cuadro, como corresponde al acceso en rincón del ejemplo. La muestra frontal termina antes del cruce, que acredita la serie de Blender.
- El rótulo gana tamaño y contraste y se lee a 720p. Se mantiene la procedencia sintética del terreno y la ortofoto. [Inicio](../muestra-inicio-llano-0-47.mp4) · [Acceso](../muestra-acceso-llano-264-311.mp4) · [Atribución](../rotulo-720p-antes-despues.png)

## Composición para integrar

- La combinación de `bb206611` con el exportador de coordenadas locales `5fa8c8bb` aplica sin conflictos en el árbol `5562d2e6b8da6be0cba87e87f68b37cc9fd4ac2d`. Reexporté el llano desde Entregar en esa composición. El ZIP pasó 14/14. Conserva el GLB, la ortofoto y el kit byte a byte, y retira la extensión fuente de la ortofoto, el CRS y marco de origen y la cota absoluta del terreno. Blender reprodujo la misma serie de cámara en los 600 fotogramas de este llano. La ortofoto raster conserva sus píxeles y puede identificar por sí sola el lugar en un emplazamiento real.
- La rama completa de rodaje al componer con `master@8203d09b` presenta conflictos de contenido en `index.html`, `js/professional-workspace-ui.js`, `js/scene-delivery-core.js` y `js/scene-export-ui.js`. Codex prepara el delta de integración y el recorrido de Entregar junto a Render por estancia sobre la candidata compuesta.
- **Pendiente:** aceptación visual de esta muestra final y verificación de la integración sobre el SHA de destino. Este expediente se limita a las escenas sintéticas y a los clips cortos publicados.
