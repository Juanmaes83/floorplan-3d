# Hoja A3 de Blueprint 3D · lista para imprimir

**Impresión física: NOT_RUN.** No hay impresora en este entorno. Lo verificado está en el archivo; la escala sobre papel queda pendiente de la fila de registro de abajo. Protocolo de origen: [`PROTOCOLO-IMPRESION-A3.md` del laboratorio @3dbcd926](https://github.com/Juanmaes83/rubik-sculpt-simulator-lab/blob/3dbcd9262ee78c20a282791d36a0d45de835b94a/BP-DP/premium/docs/PROTOCOLO-IMPRESION-A3.md).

## El archivo

| Dato | Valor |
|---|---|
| Archivo | [`ensayo/0cb5c683/misma-revision/lamina-blueprint-prj_reference-home-2f755be4.png`](ensayo/0cb5c683/misma-revision/lamina-blueprint-prj_reference-home-2f755be4.png) |
| SHA-256 | `393ed489aeb2e80eef363afb2e13e7e3262e27752db5fd767365daf4be325869` · 917 161 bytes |
| Producto | `master` `0cb5c683bf2e3f8ca587f22ab688a5159b9d1756` · Entregar → Blueprint 3D → Lámina, desde el catálogo (`BpdpEntregar.preparar('blueprint', 'lamina')`) |
| Proyecto y revisión | Vivienda de ejemplo (`prj_reference-home`) · revisión `2f755be470b38048b197d07e285d057de9758a9900bbd27ef92f985e12303448`, la misma del MP4 de [`misma-revision/`](ensayo/0cb5c683/misma-revision/) |
| Tamaño y densidad | 3307 × 2339 px · `pHYs` 7874 px/m = 200 ppp → 419,99 × 297,05 mm (A3 apaisado) |
| Escalas rotuladas | Planta E 1:100 · alzado y sección E 1:125 «(no cabe a 1:100)» · axonometría «vista ilustrativa · sin escala» |

## Verificado en el archivo (antes de imprimir)

| Comprobación | Esperado | Medido en los píxeles | Resultado |
|---|---|---|---|
| Barra gráfica de 5 m de la planta | 50,0 mm a 1:100 | 396 px = 50,3 mm (±1 px = ±0,13 mm) | PASS (±0,5 mm) |
| Cuadro de rotulación | Proyecto, revisión, formato, escalas, norte, instrucción de impresión, certeza | Presentes; norte «Sin configurar» (el ejemplo no tiene norte) y certeza «Estimado» | PASS |
| Texto chino visible | Ninguno | Ninguno | PASS |

El laboratorio midió la misma barra en 395 px (50,16 mm) y la cota de 5,38 m en 53,80 mm. Ambas medidas coinciden dentro de un píxel.

## Cómo imprimirla

1. Descarga el PNG del enlace de arriba y comprueba su SHA-256:
   - Windows: `certutil -hashfile archivo.png SHA256`
   - macOS y Linux: `shasum -a 256 archivo.png`
2. Ábrelo en un visor que respete la densidad del archivo (200 ppp). En Windows sirve «Fotos → Imprimir»; en macOS, «Vista Previa».
3. Imprime en **A3 apaisado** con estos ajustes:
   - escala **100 %**;
   - **desactivados** «Ajustar a página», «Reducir para ajustar» y «Escala automática»;
   - sin márgenes añadidos por el controlador. Si la impresora no imprime a sangre, el marco exterior puede recortarse, pero la planta y su barra quedan dentro.
4. Mide con una regla o un calibre:
   - **la barra de 5 m:** debe medir **50 mm**;
   - **la cota de 5,38 m** (fachada inferior de la planta): debe medir **53,8 mm**.
5. Tolerancia: **±0,5 mm**. Anota también la desviación en porcentaje (medido / esperado − 1).

## Registro

| Fecha | Impresora y controlador | Papel | Ajustes | Barra 5 m | Cota 5,38 m | ¿Dentro de ±0,5 mm? | Quién |
|---|---|---|---|---|---|---|---|
| — | — | — | — | — | — | NOT_RUN | — |

Hasta que exista una fila con PASS, la lámina se comunica así: «E 1:100 · 5 m = 50 mm en A3 impreso al 100 %». Es una instrucción de uso, no una certificación de la impresión. El dictamen visual anterior (G1 en NO-GO visual, [issue #3 del laboratorio](https://github.com/Juanmaes83/rubik-sculpt-simulator-lab/issues/3)) se mantiene hasta que haya evidencia nueva y aceptación.
