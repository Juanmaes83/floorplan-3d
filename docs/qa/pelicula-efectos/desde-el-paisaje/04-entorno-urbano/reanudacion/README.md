# Punto de reanudación · rodajes A/B de «Desde el paisaje · entorno urbano»

Sirve para que otra sesión o cuenta continúe los rodajes sin reconstruir nada ni empezar de cero.
- El material del emplazamiento real (ZIP, cámara, fotogramas, MP4) **no está en este repositorio público**. Va por el canal privado.
- Aquí quedan las huellas, los parámetros, el estado y el comando.

## Insumos (no modificar)

| Insumo | Huella sha256 | Origen |
|---|---|---|
| `urbano.zip` (B, con calle y edificios vecinos) | `681e71f213beb4a4e7084bf251964c8e21b4d29fe88fe036f2b1a5cc3c2823c7` · 15.541.966 B | Descargado con «Descargar ZIP» de la Preview |
| `actual.zip` (A, fondo actual) | `93822c351eb3855fd0bd614eae47713294e47c45512b53747bea8bb4f79c3e70` · 14.934.895 B | Misma Preview, misma revisión |
| `camara-B.json` (cámara común a A y B) | `b804a9617065d108237a33165ac0f05344c3729ccac16428a0c1fe4c75085d20` | Guardada por el rodaje B antes del primer fotograma |

- **Preview de origen:** `1e0f03c40de437818a03ae93f9975eae2fe5467e` (kit corregido), despliegue `dpl_CzVtRRgpJaXv1oX21R264ynpddmg`. El `blender-entorno.py` servido coincide byte a byte con el commit.
- **Fotogramas descartados:** los del kit anterior no se usan.
- **Texturas:** `--fetch` descarga el juego de Poly Haven (CC0) y verifica cada sha256 contra `rubik_rodaje_recursos.json`, incluido en el ZIP.

## Parámetros del rodaje (idénticos en A y B)

```
rubik_blender_rodaje.py -- escena-preparada . resultados/pelicula --profile revision --shot pelicula --light dia --tex rodaje-texturas --con-guion --camara camara-B.json
```

- Perfil `revision`: 1280×720, 16 muestras de Cycles en CPU, 24 fps, 600 fotogramas (25 s).
- Guion: emplazamiento 0–95, acercamiento 96–263, acceso 264–383, puerta 384–467 e interior 468–599.
- Blender 5.2.1 LTS. Aquí se usa `bpy` 5.2.1 con Python 3.13, con un envoltorio de la orden `blender`.
- B empezó con `--camara-guardar camara-B.json`. Al reanudar se usa `--camara camara-B.json`, que produce la misma cámara.
- Ritmo medido en 4 vCPU (B): unos 12,7 s por fotograma en exteriores y de 30 a 50 s en puerta e interior.

**Fotogramas válidos.** Un fotograma vale si se cumplen las tres condiciones:
- su PNG existe;
- su número figura en `rodaje-report.json`;
- su sha256 coincide con el registrado.

El kit escribe cada fotograma de forma atómica (`_fNNNN.part.png` → `fNNNN.png`) y salta los ya hechos, así que se reanuda en el primer número que falta.

## Puntos de reanudación entregados por el canal privado

Cada punto es un vídeo **sin pérdida** (`libx264rgb -qp 0`) más el informe del rodaje.
- Al extraerlo, los PNG son idénticos píxel a píxel a los originales: comprobado en los 95 fotogramas del punto 1.
- Ocupa la mitad que los PNG.

| Película | Punto | Fotogramas válidos | Siguiente | Vídeo (sha256) | Informe (sha256) |
|---|---|---|---|---|---|
| B | 1 | 0–94 | 95 | `B-f0000-f0094-sin-perdida.mkv` (`4d821978e94595cad359231c27206f1fd6ca2392acf3faaa51906a1d625e9671`) | `B-rodaje-report-f0000-f0094.json` (`60c99bebfc80017703163b3d40c668b7013c7c40d1cb7164d464356eea42902d`) |
| B | 2 | 95–136 (acumulado 0–136) | 137 | `B-f0095-f0136-sin-perdida.mkv` (`11163ed631418ee12f28e6d49ded8effa974931081b7daa778eb8acecf3c94fe`) | `B-rodaje-report-f0136.json` (`7360b97995fdf49039ce28806f2c47b53098e22e686fb0cd5ca9f8addd9e3f37`) |
| B | 3 | 137–326 (acumulado 0–326, verificado contra el informe) | 327 | `B-f0137-f0326-sin-perdida.mkv` (`f33b849d10110f13db27e72ebf627f1719d6f8538e04c9997a53cbc63a4c47e5`) | `B-rodaje-report-f0326.json` (`317e10bbc36f1bc3791427fbc0de5a346a3e42ca62af3a87a495ce4bdf4d1620`) |
| B | 4 | 327–479 (acumulado 0–479, verificado) | 480 | `B-f0327-f0479-sin-perdida.mkv` (`098c86803a3551fbece4620889e40873411f6dc20b1037436dea8785e98479a6`) | `B-rodaje-report-f0479.json` (`0be26fccea0a9a8adb794c3086d09b08e527fd68a900114849ad59ed46d336fb`) |
| B | 5 · **completo** | 480–599 (acumulado 0–599: 600 en disco y 600 en el informe) | — | `B-f0480-f0599-sin-perdida.mkv` (`8dd12b84d9bceef705688fe51505f7eb3c7222087379a0d453ff8164e983c204`) | `B-rodaje-report-f0599.json` (`5019beb14a2fce699a5d7c8885f6c6d9fcdc9e39bb49a2e03f115e66c298be31`) |
| A | 1 | 0–383 (exterior completo; verificado contra el informe) | 384 | `A-f0000-f0383-sin-perdida.mkv` (`3cbc528670a30da64e9e7bd919eacbdf89c3acb7c4ecc48bfd9018886195f55d`) | `A-rodaje-report-f0383.json` (`ffa1b95bbe3d424b9c6cd10283c395c9b9a069c55d90e3e51ddb060e328145e1`) |
| A | 2 | 384–457 (acumulado 0–457, verificado) | 458 | `A-f0384-f0457-sin-perdida.mkv` (`e702d7abb2ac13c984bc16a50baa9ab5590a8bef672743809bb060dee578e598`) | `A-rodaje-report-f0457.json` (`c97d824b3c8ccbdb13c6a12a0fabfb88666391475728e4b17d72c73488ec56c9`) |
| A | 3 | 458–495 (acumulado 0–495, verificado) | 496 | `A-f0458-f0495-sin-perdida.mkv` (`9b4a86d17c3903543d675523e9724552920548ec336975982e6dfd1fe9efd0ab`) | `A-rodaje-report-f0495.json` (`afe45ddd706e392394feb6bb535ded8ea2561197e20aaedef968892ac10596b3`) |
| A | 4 · **completo** | 496–599 (acumulado 0–599: 600 en disco y 600 en el informe) | — | `A-f0496-f0599-sin-perdida.mkv` (`af6b6d9fa3ce16d3c19461abd5b02fdfcb761ab1b9a972f7ca6d1bafbe5da676`) | `A-rodaje-report-f0599.json` (`898cf3505ca8b539946d4ae6620289ddb0af6f944feb0a4a0953b949bf8561fa`) |

**MP4 de A (completo; enviado en privado el 9/12 como `A-entorno-actual.mp4`).**
- 1280 × 720, 24 fps, **600 fotogramas** (`ffprobe -count_frames`), 25,000 s y 6 854 209 B.
- H.264 High, yuv420p.
- sha256 `2723210ee4779527522d6c7f86e0f7d580f42cddb9a25ab46d090d0553eb3f79`.
- Se decodifica entero (`ffmpeg -f null`, rc 0).
- Rodaje de 13 407 s, unas 3,7 h.
- El informe declara «cámara REPRODUCIDA fotograma a fotograma de otro rodaje (sha256 b804a9617065…)», que es `camara-B.json`.

B se envió también renombrado como `B-entorno-urbano.mp4`, con la misma huella que `B-pelicula.mp4`.

**MP4 de B (completo, enviado en privado el 9/12).**
- `pelicula.mp4` del rodaje B (enviado con ese nombre; en `SHA256SUMS` figura como `B-pelicula.mp4`, así que hay que renombrarlo al recibirlo): 1280 × 720, 24 fps, **600 fotogramas** contados con `ffprobe -count_frames`, 25,000 s y 8 757 030 B.
- sha256 `8b6c0ac66b5bc17bd9645f413b6572f562e256e79b9283511043bbc81ad6eb4f`.
- Se decodifica entero: `ffmpeg -v error -i pelicula.mp4 -f null -` devuelve rc 0 sin errores.
- Tiempo del rodaje: 16 098 s, unas 4,5 h.
- Durante unos 7 min estuvo en pausa (SIGSTOP), mientras se medían los pares del corte de calidad. No se perdió ni se repitió ningún fotograma.

**Recepción por la otra cuenta.**
- Todos los insumos se entregan a Juanma como adjuntos de esta sesión: los dos ZIP, la cámara, cada MKV y su informe. Esta sesión no puede enviarlos directamente a otra cuenta; la otra cuenta los recibe de Juanma.
- Al recibirlos, con todos en una misma carpeta, se comprueban con [`SHA256SUMS`](SHA256SUMS): `sha256sum -c SHA256SUMS`.
- Se ensayó con copias recibidas en una carpeta nueva: los 7 archivos dan `OK`.
- Además, `reanudar.sh` vuelve a comprobar el ZIP y la cámara antes de empezar.

**Canal privado.** Archivos enviados a Juanma en la sesión de Claude Code de este corte (tarjetas de archivo). La carpeta privada de su Google Drive «RUBIK · Paisaje urbano · reanudación A-B (privado, emplazamiento real)» guarda la cámara.
- El conector de Drive solo admite archivos de hasta unos 7 MB, así que los ZIP y los vídeos van como archivos adjuntos de la sesión.
- Juanma decide con quién compartirlos.

## Comando para continuar

Desde la carpeta donde están los archivos recibidos; la carpeta de trabajo puede no existir:

```bash
BLENDER=/ruta/a/blender sh reanudar.sh B urbano.zip camara-B.json trabajo-B B-f0000-f0094-sin-perdida.mkv 0 B-rodaje-report-f0000-f0094.json B-f0095-f0136-sin-perdida.mkv 95 B-rodaje-report-f0136.json B-f0137-f0326-sin-perdida.mkv 137 B-rodaje-report-f0326.json B-f0327-f0479-sin-perdida.mkv 327 B-rodaje-report-f0479.json B-f0480-f0599-sin-perdida.mkv 480 B-rodaje-report-f0599.json
```

Con los cinco tramos, B ya está completo: el comando solo restaura los fotogramas y vuelve a montar el MP4.

```bash
BLENDER=/ruta/a/blender sh reanudar.sh A actual.zip camara-B.json trabajo-A A-f0000-f0383-sin-perdida.mkv 0 A-rodaje-report-f0383.json A-f0384-f0457-sin-perdida.mkv 384 A-rodaje-report-f0457.json A-f0458-f0495-sin-perdida.mkv 458 A-rodaje-report-f0495.json A-f0496-f0599-sin-perdida.mkv 496 A-rodaje-report-f0599.json
```

Con los cuatro tramos, A ya está completo: el comando solo restaura los fotogramas y vuelve a montar el MP4.

[`reanudar.sh`](reanudar.sh) hace todo el proceso:
1. comprueba las huellas del ZIP y de la cámara;
2. prepara la escena;
3. restaura los puntos y los anota en el informe;
4. rueda los fotogramas que faltan con los mismos parámetros;
5. codifica `pelicula.mp4` (H.264, crf 16, yuv420p) y comprueba que se decodifica entero.

Si hay varios puntos se pasan en orden (`vídeo inicio informe`, repetido).

Las rutas del ZIP, la cámara, los vídeos y los informes pueden ser relativas: se resuelven antes de entrar en la carpeta de trabajo. Si falta un archivo, el script lo nombra y termina con código 2.

La primera versión fallaba con rutas relativas, porque entraba en la carpeta de trabajo antes de descomprimir. Está corregido y ensayado:
- **B** desde una carpeta nueva con el comando de arriba (dos tramos): 137 fotogramas restaurados, 0 diferencias de píxel, siguiente fotograma 137, MP4 de prueba decodificado entero.
- **A** sin tramos: huellas `OK`, preparación `PASS` y orden de rodaje correcta. Con el rodaje simulado no hay fotogramas que codificar, como era de esperar.
- **Archivo inexistente:** mensaje «No existe: …» y código 2.

Primer ensayo con rutas absolutas y el rodaje simulado. Resultado:
- preparación `PASS` (1508/1508 objetos);
- 95 fotogramas restaurados sin una sola diferencia de píxel;
- orden de rodaje correcta;
- MP4 de prueba decodificado entero.

## Después de A y B

- Imagen de dossier: el mismo comando con `--profile entrega1440 --frames 60-60` (vista aérea) y `--frames 200-200` (llegada por la calle), salida `resultados/dossier`, en A y en B.
- Comparativa: A y B lado a lado con los mismos fotogramas (misma cámara).
- Registrar duración, resolución, fotogramas, peso y sha256 en el expediente (`../README.md`, «Rodajes A/B»). El vídeo y las imágenes no se publican.
