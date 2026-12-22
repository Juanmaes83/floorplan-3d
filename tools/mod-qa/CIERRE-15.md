# CIERRE-15 · Ramas y PR sin integrar

22/12/2026 · Comparadas con `96936d41`. **No se ha fusionado ni borrado ninguna rama.**

## Decisión

**No hay ninguna mejora de producto demostrada que recuperar.** El único código de producto no integrado es OP-05 P3/P4 (modelos GLB privados), un laboratorio que su propio registro marca NO-GO. Integrarlo es decisión del propietario.

## Método

`ramas15.py` toma las 256 puntas «revisar» de [CIERRE-13.csv](CIERRE-13.csv), que incluyen las 168 cabeceras. Busca cada línea de código añadida en **todo** el árbol de la candidata, por lo que un cambio de nombre no cuenta como ausencia. Después se listaron los módulos de producto ausentes y se revisaron a mano, igual que los arreglos cortos. Se completó el historial del clon para que las bases comunes sean fiables.

Resultado por punta en [CIERRE-15-ramas.csv](CIERRE-15-ramas.csv). La columna `origen_clase` distingue la revisión `manual` de la `regla` automática. Una línea no hallada no es una pérdida: casi siempre es una versión anterior del mismo código. La clasificación por regla no certifica equivalencia funcional.

## PR prioritarias

| PR | Decisión | Prueba |
|---|---|---|
| #267 OP-07 laboratorio | Sustituida | El núcleo está en producto (`tests/op07-s1` a `s11`). Sus 22 ficheros son solo de `labs/` |
| #273 y #310 A0 | Sustituidas | Los textos no hallados están ahora traducidos. `a0-*` 39/39 |
| #274, #276, #277 F0.2c | Sustituidas | `f0-2c-*` 28/28 |
| #278 y #279 F0.3 | Sustituidas | `f0-3-*` 13/13; `persistence-actions.js` sin líneas pendientes |
| #377 acabados | Donante | Sus recetas se deciden en CIERRE-17; faltan sus capturas y su README |
| #380 ArchLang | Donante recuperado | Queda una línea de comentario; el resto es la copia del donante |
| #339, #302, #307 | Documentales | Informes y capturas, sin código |

## Otros casos revisados

| Rama | Decisión |
|---|---|
| `claude/movil-usabilidad-revision` (#48, elegir estancia) | Sustituida por `bpdp/runtime/alcance.js`, que cubre además lámina y vídeo. `bpdp-estancia` 7/7. Cierra el pendiente P1 de `docs/qa/panel-presentacion/HANDOFF.md` |
| `codex/studio-e3-integracion` | Integrada por la PR 299 |
| Alzado híbrido V1 | Sustituido por el dibujo vivo V2 |
| `codex/fix-asset-lab-cohort`, `fix/walk-start`, `fix/presentation-focus` | Comportamiento presente. Paseo 10/10, foco 2/2 |
| `fix/b2-b8-gpt-image-25-compat` | Descartar: añade un segundo token de acceso |
| R01, OpenTakeoff, Studio E4/K11, Gesture Labs | Laboratorio; se conservan sin cambios |

## Pruebas

18 ficheros, **133/133** en Node, Playwright y Chromium: A0, F0.2c, F0.3, S7, S8, paseo, foco y estancia en Blueprint y Despiece.
