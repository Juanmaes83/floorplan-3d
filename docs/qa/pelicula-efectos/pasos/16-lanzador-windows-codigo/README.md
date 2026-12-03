# Paso 16 · Pieza a pieza · lanzador Windows: un FFmpeg fallido ya no da éxito (HOLD del G7 sobre `34b30986`)

- **Candidata**: el commit que añade esta carpeta, en `claude/pieza-a-pieza-relevo`.
- **Base del corte**: `34b309869ee7783c0e07bf64061ed5e8c34d8058` (paso 15). Base de la rama: `claude/pelicula-efectos@8bf9baa3`.
- **Alcance**: solo los controles de código de salida de los lanzadores Windows del kit, más su guarda. Sin cambios en el kit (`blender-rodaje.py`, sha `6a3f9017…`), en `rodar.sh` ni en la muestra del paso 15.

## Fallo reproducido por Codex
- Lote Windows sobre el ZIP del paso 15, con Blender 5.2.1 y FFmpeg 8.1.2.
- Con una carpeta en la ruta de salida, FFmpeg devolvió **`-13`** (no puede escribir la salida).
- `if errorlevel 1` solo es cierto si el código es mayor o igual que 1, así que el lanzador no vio el fallo: anunció el MP4 como listo y terminó con 0.
- Los 216 PNG se conservaron.
- Resultado del lote: `FAIL (2)`.

## Corrección
- En `RODAR-windows.bat` y `RENDERIZAR-windows.bat`, cada llamada a **FFmpeg o a Blender** va seguida, en la línea siguiente, de `set "RC=!errorlevel!"` y de `if not "!RC!"=="0" ( … goto :fin_error )`.
- Detecta cualquier código distinto de 0, también los negativos: el -13 de FFmpeg y los fallos de Blender en Windows, como 0xC0000005 = -1073741819.
- El mensaje muestra el código: «El montaje del MP4 fallo (FFmpeg devolvio -13)…».
- `:fin_error` termina con 1 y no borra nada; relanzar la misma orden vuelve a montar el MP4.
- Mismo patrón en las dos llamadas a Blender de `RODAR-windows.bat`, en las tres de `RENDERIZAR-windows.bat` y en la comprobación `where ffmpeg`.
- `RENDERIZAR-windows.bat` va en el mismo ZIP y tenía el mismo fallo, por eso se corrige aquí.

## Pruebas
| Prueba | Resultado |
|---|---|
| Guarda `tests/lanzadores-windows-codigos.test.cjs` sobre la candidata: ningún `if errorlevel N`; captura y comparación con 0 tras cada llamada; expansión retardada; «Listo» solo después de pasar la comparación; `:fin_error` sale con 1 | **PASS 8/8** ([TAP](guarda-candidata.tap)) |
| La misma guarda sobre los lanzadores de `34b30986` (contraste) | **FAIL**, 5 de 8 fallan ([TAP](guarda-lanzadores-34b30986.tap)); el modelo de la condición confirma que `-13` pasaba |
| `node --test` con la guarda, `pieza-relevo`, `pelicula-efectos-core`, `scene-kit-heads*`, `scene-delivery*` y otras pruebas del kit | **PASS 39/39** |
| `tests/pelicula-efectos-zip.browser.test.cjs` (Chromium 153) | **PASS 1/1** |
| ZIP nuevo de la interfaz (Entregar › Vídeo › Pieza a pieza › Revisión) frente a la revisión abierta y el kit de la candidata | **PASS 14/14**, código 0 ([JSON](verificacion-zip.json)) |
| `RODAR-windows.bat`, `RENDERIZAR-windows.bat`, `rodar.sh` y el kit del ZIP | Idénticos byte a byte a los de la candidata, con CRLF en los `.bat` |
| Lote Windows real | **NOT_RUN** aquí (sin Windows). Lo repite Codex |

## Para Codex: repetir el lote
1. **ZIP**: reexportarlo desde esta candidata en la interfaz.
   - El de aquí tiene SHA-256 `0216347a3cd16d7d86a97e1c0d57f5072ccfbdebbdb7ec004adc6fdcb1fb4f42` (14 130 937 bytes; [manifiesto](manifest.json), [revisión abierta](app-al-exportar.json)).
   - En el ZIP: `RODAR-windows.bat` `4db9e2555e52e1153ade57eb41e5b793f62944608dace816a216aa4dddead534` y `RENDERIZAR-windows.bat` `203dbde1367830f2a5a092279661c72e71476ea23a5d8859d685a4349d3c6f74`.
   - Verificar: `python -I -X utf8 scripts\qa\pelicula\verificar-zip.py <zip> <salida>\app-al-exportar.json v.json --kit-esperado scripts\interop\blender-rodaje.py` → 14/14, código 0.
2. **Lote**, dentro del ZIP extraído:
   ```bat
   probar-lanzador-windows.cmd <paso 15>\muestra.mp4 <paso 15>\rodaje-report.json
   ```
   Usa `scripts\qa\pelicula\probar-lanzador-windows.cmd`. La muestra del paso 15 sigue valiendo, porque el kit no cambia.
3. **Esperado**: `RESULTADO: PASS`.
   - Montaje correcto: código 0, 216 fotogramas, sin re-render.
   - `pelicula` sin Blender: perfil `revision` y código distinto de 0.
   - **Fallo real de FFmpeg**: código 1, «El montaje del MP4 fallo (FFmpeg devolvio -13)…», ningún «Listo» y 216 PNG intactos.
   - Reanudar: código 0.

## Límites
- La aceptación visual de la muestra del paso 15 sigue pendiente.
- Los renders de más de 20 s siguen esperando a esa aceptación.
