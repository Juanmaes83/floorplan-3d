# Unión · Tareas 1 a 6 del handoff del 29/12/2026

Rama `claude/union-piedras-tanda1`. Todo en local, con Chromium y sin tarjeta gráfica. Sin PR, sin despliegue y sin GitHub Actions.

| Nº | Tarea | Commit | Resultado |
|---|---|---|---|
| 1 | Forjados y escalera en el IFC | `d2998ce7` | El IFC lleva el forjado con su hueco y la escalera recta |
| 2 | Plantas con nombre en chino | `d855d4b2` | Fallo reproducido y corregido: ya no se ve en español ni en inglés |
| 3 | H-24, coma decimal | `549fccc8` | Un solo formateador: coma en español, punto en inglés |
| 4 | H-21, «Terraza sobre el salón» | `549fccc8` | Sugiere «Terraza» |
| 5 | Entradas 6, 10 y 19 del examen | Sin cambios de código | Véase la tabla de abajo |
| 6 | P3 de QA | El commit que añade este documento | «Verificar» y la lista de materiales, en inglés. La retención de nodos no se reproduce |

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

## Límites que siguen abiertos
- El diálogo «Plantas…» está solo en español.
- Los errores del validador estricto salen en español dentro de «Verificar» en inglés (la frase que los presenta sí está traducida).
- Una frase nueva en los núcleos sin su traducción se vería en español. La prueba la detecta si aparece en sus casos.
