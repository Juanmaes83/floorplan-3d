# CIERRE-19 · Pruebas de teléfono en remoto, grabadas

23/12/2026. A petición de Juanma, los 17 puntos de `CIERRE-19-FISICAS.md` se ejecutaron en remoto, con vídeo.

- **iPhone:** WebKit 26.6, el motor de Safari, con pantalla, toque e identificación de iPhone 15 (393×659 y 734×343).
- **Android:** Chromium 153, el motor de Chrome, como Pixel 7 (412×839 y 863×360).
- Herramienta: `tools/mod-qa/telefonos.cjs`.

La primera pasada fue contra la Preview (`a02e5b76`). Tras muchas cargas seguidas, la protección antibots de Vercel respondió 403. No se intentó sortear: el resto se hizo con el mismo código servido en local.

## Fallos encontrados y corregidos
| Gravedad | Fallo | Dónde | Corrección |
|---|---|---|---|
| Alta | «Salir del recorrido» no funcionaba: Safari de iPhone no tiene Pointer Lock, `unlock()` lanzaba un error y no se podía salir del paseo ni volver a 2D | iPhone | `index.html`: sin esa función, `unlock` no hace nada y se usa el joystick |
| Media | En horizontal: «Entregar» y «Plano/Escena» cortados, la barra inferior sobre «Vista aérea» y 46 px vacíos bajo la escena | Pantallas de hasta 760 px de ancho en horizontal: iPhone | `css/movil-ux.css` |
| Media | Al tocar algo en 3D, su barra (nombre, suelo, propiedades) quedaba detrás de la barra de escena | iPhone y Android en vertical | `css/movil-ux.css` |
| Media | «Herramientas 3D» en blanco sobre fondo claro | iPhone | `css/movil-ux.css`: desplegable con dibujo propio |
| Baja | En horizontal, «Capas de contexto» tapaba la barra de la selección | iPhone y Android | Se retira mientras hay algo seleccionado |
| Baja | En pantallas de 320 px, «Listo» quedaba fuera de la barra de la selección | Teléfonos pequeños | `css/movil-ux.css` |
| Baja | El botón «Imprimir» tapaba el rótulo del informe económico | iPhone y Android | `css/economic-dossier.css` |
| Media | Paseo en horizontal: la barra inferior tapaba medio joystick (iPhone), y el plano pisaba la ayuda y «Capas de contexto» | iPhone y Android en horizontal | `css/movil-ux.css`: la barra va centrada, el plano sube a la esquina y las capas se retiran al caminar, como en vertical |

Prueba nueva: `tests/cierre19-iphone.browser.test.cjs`. Nueve comprobaciones en verde en Chromium y en WebKit.

## Resultados finales
Pasada completa sobre la versión unida, commit `8c94bbfae5b1476f24837f0538dc0c2cb25b40f1`, servida en local.

| Recorrido | iPhone (WebKit) | Android (Chromium) |
|---|---|---|
| Abrir, etapas, 3D, giro y suelos | 7/7 | 7/7 |
| Paseo | 7/7 | 7/7 |
| Piedras (puntos 14 a 17) | 6/6 | 6/6 |
| Blueprint y Despiece | 11/11 | 11/11 |
| Salidas y guardado | 6/6 | 6/6 |
| Entregas | 5/5 | 5/5 |
| Nota de voz | 1/1, adjuntando audio | 2/2, micrófono sintético |
| Acciones de Analizar, Presupuestar y Entregar (incluye abrir el ejemplo) | 15/15, 15/15 y 40/40 | No recorridas una a una |

En esta tanda el medidor dio falsos avisos, ya corregidos en `telefonos.cjs`: leía el lienzo fuera del fotograma y lo tomaba por negro (iPhone, al girar; repetido, 7/7), y pulsaba en Entregar antes de que el panel terminara de dibujarse.

## Lo que esto no demuestra
- Fluidez, calor y batería: aquí el 3D se dibuja por procesador, no con la gráfica del teléfono.
- El micrófono real. En Android se usó uno sintético. Este WebKit no trae grabadora: en iPhone solo se comprobó que ofrece «Adjuntar audio» y que funciona.
- Que iOS retire la memoria con la app en segundo plano. Se simuló la pérdida del contexto gráfico: vuelve a 2D, lo explica y tras recargar el 3D abre con el proyecto intacto. El segundo plano se probó unos segundos, no dos minutos.
- La barra de direcciones de Safari al desplazarse, la hoja de compartir de iOS y dónde guarda las descargas.
- Los gestos se enviaron por programa, no con un dedo. No se probó el vídeo de Presentación.

`CIERRE-19-FISICAS.md` sigue abierto para lo anterior.
