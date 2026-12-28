# Relevo a la ventana 1 · examen Casa Almendro (27 y 28/12/2026)

De la ventana 2. Solo informa y pide decisiones; no fusiona, no despliega y no toca ramas ajenas.

## Referencias

| | |
|---|---|
| Repositorio | Juanmaes83/floorplan-3d |
| Código examinado | `0e99b7efced5504949d14df2d37cf949bcddb25f` |
| Resultados | rama `claude/examen-casa-almendro`, `tools/mod-qa/casa-almendro/resultados/` (`RESULTADO.md`, `HALLAZGOS.md`) |
| Arreglos propuestos | rama `claude/examen-arreglos`, base 0e99b7ef. Último código `6b8474e07f068d641dde816351a5711739c14d94`; último commit `daad3aa9ec7e0048ce69853ddb6ce71ef2ba7462` (documentación). Detalle en `tools/mod-qa/casa-almendro/ARREGLOS-EXAMEN.md` |

## Estado del examen

- No hay P0 ni P1.
- Entradas 1 (JSON) y 2 (ZIP), los 11 pasos en ordenador, Android e iPhone: pasan salvo H-01 (paseo con bloqueo del puntero, solo en este contenedor), H-02 y H-07 (móvil).
- Entrada 3 (IFC): pasa en los tres.
- Entradas 4, 5, 7 y 9: fallan, con las mismas cifras en los tres dispositivos (H-09, H-15, H-17).
- Entrada 6 (PDF vectorial): falla (H-15).
- Imágenes 8 y 10–18:
  - ordenador, 15/16 (H-18);
  - Android, 14/16 (H-18 y H-20);
  - iPhone, no entra ninguna (H-19).
- Formatos: ordenador 13/13, Android 13/13, iPhone 9/13 (H-19).
- Montajes en vídeo (4:54 y 4:55) y renders en Blender: hechos.

## Decisiones que se piden

1. **Fusionar o no `claude/examen-arreglos`.**
   - Completos: H-02, H-03, H-04, H-05, H-09, H-11, H-13 y H-18.
   - Parciales: H-14 (el aviso) y H-15 (muros, ventanas y casi todas las puertas).
   - Cada arreglo lleva una prueba que falla con el código anterior.
   - Regresión: 19 archivos y 163 pruebas tras H-15; 8 archivos y 74 pruebas tras H-18; 0 fallos. Solo Chromium; sin la batería completa ni CI.
2. **H-19 (P2 provisional): en el iPhone emulado no entra ninguna imagen.**
   - En el WebKit del contenedor, IndexedDB rechaza un `Blob` y acepta un `ArrayBuffer`.
   - `js/local-images.js` guarda `Blob`, y el aviso culpa al espacio.
   - Cambiar el formato de `rubik-sota-images-v1` afecta a la migración a v2, al expediente y al ZIP.
   - Hay que decidir el formato y confirmarlo en un iPhone real (Safari normal y privado).
   - Mínimo inmediato posible: que el aviso no culpe al espacio si no es la cuota.
3. **H-20 (P3): con «Ajuste», el muro curvo calcado por tramos se deforma.**
   - Causas: redondeo a 45° en `js/tracing-core.js:90` y tolerancia de 10 px de pantalla en `js/tracing-ui.js:259` (unos 0,4 m en el teléfono).
   - Sin ajuste, la longitud es exacta.
   - Opciones: avisar en curvas, no redondear tramos cortos, o dar una tolerancia en mm.
4. **H-16 (P3, móvil):** tras importar un plano sin imagen (PDF, DXF, RoomPlan) se abre el panel de calcar. Además, «Cerrar herramientas» cierra el cajón entero.
5. **Resto sin arreglo**, con el motivo en `ARREGLOS-EXAMEN.md` («Lo que no se arregla aquí»): H-01 (confirmar en Chrome real con GPU), H-06, H-07, H-08, H-10, H-12, H-14 y H-15 (lo que queda), H-17.
6. **La Preview:**
   - No sirve 0e99b7ef: su `js/plan-intake.js` coincide con 28bcc8ac.
   - En la primera carga contesta 403 a decenas de archivos y la app arranca incompleta (de ahí los fallos de carga anteriores).

## Pendiente del examen

- **Hecho el 27-28/12 en la Preview:** entrada 2 (ordenador y Android, igual que la 1 allí), formatos 13/13 en ordenador y en Android, e imágenes 8 y 10–18 (ordenador 15/16, solo H-18; Android 14/16, H-18 y H-20): lo mismo que en local. iPhone no se ha probado contra la Preview.
- Entrada 19 (foto girada y torcida), a mano.
- §6, tramo del edificio público con Catastro: necesita una máquina con acceso.
- Imágenes en iPhone, cuando se decida H-19 o en un iPhone real.
