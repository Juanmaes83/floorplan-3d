# Examen final sobre master consolidado `cf214e76`

| Campo | Valor |
|---|---|
| Commit examinado | `cf214e767c268ed4220c2d8c86024a5e6c165dfe` (master tras #345 y #344) |
| Árbol | `92fda930060ffff9540e3864fa2d760abd0cec4b` |
| Entorno | Chromium 153 (Playwright, SwiftShader) en Linux · Node 22.23.5 · `LANG=C.utf8` |
| Ventana | 2026-12-08 11:38 → 12:34 UTC |
| Datos | Solo sintéticos (entradas E1–E5 de `docs/qa/examen-cinco/entradas/`) |

## Resultado

| Bloque | Resultado |
|---|---|
| Entradas y fichas | al día (`construir-check.txt`) |
| Ensayo E1–E5 (+ E1 interior) | **6/6 ok** (`ensayo-E1-E5.txt`) |
| Índice Entregar · escritorio | **24 PASS · 0 FAIL · 0 NOT_RUN** (`indice-escritorio.txt`) |
| Índice Entregar · móvil | **24 PASS · 0 FAIL · 0 NOT_RUN** (`indice-movil.txt`) |
| 21 pruebas de regresión del piloto | **21/21 rc=0, 0 fallos** (`evidencia/pruebas/resumen.txt`) |
| Texto chino visible (ES/EN) | ninguno |
| Consola y red externa | 0 errores · 0 peticiones externas |

## Incidencias conocidas (sin cambios de estado)

| Id | Estado en `cf214e76` | Severidad | Nota |
|---|---|---|---|
| EX-01 | **Se reproduce** (sin `labelAt`, sin rótulo 2D) | Baja | Abierta, no bloquea; decisión de tolerancia pendiente |
| EX-02 | Cerrada (límite de entorno: locale POSIX) | — | Con `C.utf8` el nombre acentuado se conserva |
| EX-03 | **Se reproduce** (rótulos 2D con punto decimal, paneles con coma) | Baja | Abierta, no bloquea |

Detalle: `ex01-ex03.txt` y `evidencia/ex/`.

## Límites

- Navegador único (Chromium en Linux). Safari/WebKit y Chrome en Windows no se han ejecutado aquí.
- Los vídeos `.webm`, las páginas HTML para el cliente y los JSON de proyecto exportados quedan fuera del repositorio
  (peso y, en los JSON, nombres de datos de ejemplo que no se muestran); las capturas publicadas son el índice y EX.
- Esto es evidencia, no autoriza Production, fusión ni despliegue.
