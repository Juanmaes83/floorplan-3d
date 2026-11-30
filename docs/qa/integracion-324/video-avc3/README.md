# #324 · vídeo del recorrido en H.264 avc3 (P10 §8.3)

**Por qué:** en la CI de `ad928d43` la prueba `contract` (P10 §8.3, `tests/story-assist.browser.test.cjs:117`) recogía el aviso de Chromium
«When using "avc1" for mp4 encoding, the codec description is not supposed to change…». `7cea42dd` cambia solo `js/tour-recorder.js`
para preferir `avc3` (los parámetros del códec viajan dentro del flujo). Con ese cambio la CI de `7cea42dd` queda 95 PASS y 1 SKIP.

**Evidencia publicada (Chromium 1243, SwiftShader, 30/11/2026, sobre `7cea42dd`; el código no cambia en el SHA final):**

| Comprobación | Resultado |
|---|---|
| P10 §8.3, prueba completa con exportación (`SL_EXPORT`) | PASS: archivo final = vista previa (mismos bytes), manifiesto ([`manifiesto-8-3.json`](manifiesto-8-3.json)) |
| Contenedor y códec ([`ffprobe.json`](ffprobe.json)) | MP4, H.264 `avc3`, Constrained Baseline, 1280×720, yuv420p, 10,79 s |
| Paquetes ([`packets.csv`](packets.csv)) | 10 paquetes, 2 claves, `dts` estrictamente creciente |
| Decodificación completa (`ffmpeg -i … -vsync 0 -f rawvideo`) | rc 0, 10 fotogramas de 1280×720 (27 648 000 bytes). Los avisos «non monotonically increasing dts» los emite el muxer de salida al redondear a su base de tiempos (dos paquetes separados 9,5 ms); el archivo es correcto |
| SHA-256 | vídeo `c74ce40eca5a88a4baf30989f23f25f8bca277a8ed4136b484a385092452933e` · ZIP `43083cbc0584bb28c985c955b0ddc958a21bc44aa2791aabe523c0f9bbc9ebc8` |

La cadencia es variable y baja (≈ 1 fps) porque el 3D se pinta con SwiftShader, sin GPU; no es la cadencia de un equipo real.

**NOT_RUN:** reproducción en Safari macOS/iOS y en WebKit (no instalado en este entorno; la suite completa de GitHub incluye
workflows con WebKit). avc3 es H.264 estándar; su reproducción en Safari no se ha comprobado aquí y no se declara.
