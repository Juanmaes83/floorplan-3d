# Unión · Tareas 1 a 7 del handoff del 29/12/2026

Rama `claude/union-piedras-tanda1`. Todo en local y sin tarjeta gráfica: Chromium, y lo indicado con Firefox y WebKit. Sin PR, sin despliegue y sin GitHub Actions.

| Nº | Tarea | Commit | Resultado |
|---|---|---|---|
| 1 | Forjados y escalera en el IFC | `d2998ce7` | El IFC lleva el forjado con su hueco y la escalera recta |
| 2 | Plantas con nombre en chino | `d855d4b2` | Fallo reproducido y corregido: ya no se ve en español ni en inglés |
| 3 | H-24, coma decimal | `549fccc8` | Un solo formateador: coma en español, punto en inglés |
| 4 | H-21, «Terraza sobre el salón» | `549fccc8` | Sugiere «Terraza» |
| 5 | Entradas 6, 10 y 19 del examen | Sin cambios de código | Véase la tabla de abajo |
| 6 | P3 de QA | El commit que añade este documento | «Verificar» y la lista de materiales, en inglés. La retención de nodos no se reproduce |
| 7 | Batería completa, Firefox y WebKit | `beeeafdd`, `b74feeb8` | En verde; cifras en `HANDOFF-2026-12-29.md` §3. Un fallo real corregido (§8) |

## 2 · Plantas con nombre en chino
- Se veía en más sitios de los señalados: «Plantas…», avisos de escalera, ficha de estancia, Variantes y nombres de los archivos descargados.
- El proyecto conserva el nombre original. «Aplicar» sin editar no lo cambia.
- La prueba recorre un edificio con todos sus nombres en chino, en los dos idiomas.

## 5 · Examen sobre la unión
Código `549fccc8`, con los guiones de `casa-almendro/`.

| Entrada | Ordenador | Android (emulado) | Lo que falla |
|---|---|---|---|
| 6 · PDF vectorial | 15/17 | 15/17 | Planta baja: 6 de 8 estancias. El porche y el patio no están cerrados por muros y no salen solos. Planta alta: 28 de 29 muros |
| 10 · imagen | 16/16 | 16/16 | — |
| 19 · foto girada, tal cual | 15/16 | No ejecutado | Ancho de 14 780 mm en lugar de 14 600: la foto está torcida |
| 19 · con «Enderezar la imagen» | **17/17** | **17/17** | — |

No se ha repetido en iPhone emulado.

## 6 · P3 de QA
- **Inglés:** `js/project-documents-en.js` traduce lo que redactan los núcleos, que siguen en español porque también los usa el servidor MCP. El CSV de materiales sale en el idioma de la interfaz: en inglés, con punto decimal. Los nombres que escribe el usuario no se traducen.
- **Pruebas:** `project-documents-en.test.cjs` (4) busca español en casas completas y en casos rotos. `project-documents-en.browser.test.cjs` (2) lo hace en la interfaz, a 1440 y 390 px.
- **Retención de nodos:** con el proyecto de ejemplo, 10 aperturas de Presentar y de Entregar dejan 0 nodos y 0 escuchas de más. No se ha medido con un edificio ni tras generar capturas.

## 7 · Plantas, escalera, conflictos e importación en inglés
Defecto encontrado al grabar la validación, corregido en `6f54f1d7`.
- **Qué pasaba:** con la interfaz en inglés seguían en español el diálogo de plantas, el de muebles sobre la escalera, la propuesta de sitio libre, la elección de cota IFC, la unión de escaneos RoomPlan y los avisos de importación.
- **Qué hay ahora:** todo eso sale en inglés. El español no cambia. En chino, estos textos salen en inglés, salvo los rótulos fijos.
- **Datos:** no se traduce nada de lo guardado. «Planta baja» o «Estancia 1», que RUBIK escribe al crear o importar, siguen así en el proyecto.
- **Prueba:** `building-import-en.browser.test.cjs` (4) recorre esas pantallas a 1440 y 390 px con una casa de nombres en inglés y falla ante cualquier frase española.

## 8 · El clic que se perdía en «Entregar» con Firefox
Defecto encontrado al pasar la batería en Firefox, corregido en `beeeafdd`.
- **Qué pasaba:** cualquier cambio de clase en la página volvía a medir las tarjetas de «Entregar». Al medirlas encogía un instante las últimas de cada fila. Firefox lo compensaba desplazando la página 119 px bajo el puntero, y el clic podía caer fuera del botón. Chromium no desplaza.
- **Qué hay ahora:** solo se miden si cambian el ancho o las tarjetas visibles (`js/perla-entregar-ui.js`, `fillRows`).
- **Prueba:** `entregar-sin-salto.browser.test.cjs` (2). La primera falla sin el arreglo: 240 recolocaciones donde debe haber 0. Con `ENTREGAR_NAVEGADOR=firefox` o `webkit` pasa en esos navegadores.

## 9 · Pruebas antiguas puestas al día
Ninguna se relaja: contradecían una regla vigente o una corrección ya hecha.

| Archivo | Qué esperaba | Qué exige ahora |
|---|---|---|
| `browser`, `presentation`, `ui-language` | El nombre chino visible o «Nombre sin traducir» | El nombre traducido o, si no hay traducción, el tipo de la estancia; el original se guarda intacto |
| `catalog-placement`, `examen-almendro-arreglos` (H-09), `upload`, `variants`, `visual-studio` | Punto decimal en español | Coma en español |
| `examen-almendro-arreglos` (H-22) en WebKit | 1,6° exactos | El giro de los puntos marcados, a menos de un píxel de los pedidos: WebKit entrega el ratón en píxeles enteros. En Chromium sigue exigiendo 1,6° |

### Esperas que no esperaban
`persistence` falló en WebKit en la limpieza de imágenes: 4 de 12 repeticiones. **No era la app:** con otra pestaña aún abierta no borra nada, que es lo correcto. La prueba usaba `waitForFunction` con una función asíncrona, y Playwright da por cumplida la promesa sin esperar su resultado (pedidos 700 ms, volvió a los 38).

Había diez esperas así en `browser`, `p0-mue01-gc`, `persistence` y `site-visit`: pasaban sin comprobar lo que decían. Ahora usan `hasta()` (`tests/espera.cjs`), que sí espera y falla si no se cumple. `esperas-asincronas.test.cjs` impide que vuelvan a entrar.

Con la máquina cargada fallaron además dos lecturas a destiempo, sin relación con lo anterior: el estado «pendiente», que dura 250 ms, se lee ahora en el mismo instante del cambio; y el giro del móvil espera a la misma proporción del lienzo en vez de 300 ms fijos.

## Límites que siguen abiertos
- **Pantallas solo en español con la interfaz en inglés:** el territorio, la reforma desde foto, el diálogo de calibrar, Variantes, el plan y el recorrido de obra y los precios de referencia. Es una traducción aparte, sin empezar. Corrección del 31/12: la portada **sí** está en inglés (medido con `ingles-pendiente.cjs`); lista en `HANDOFF-2026-12-31.md` §3.
- Los errores del validador estricto salen en español dentro de «Verificar» en inglés (la frase que los presenta sí está traducida).
- Una frase nueva en los núcleos sin su traducción se vería en español. La prueba la detecta si aparece en sus casos.
