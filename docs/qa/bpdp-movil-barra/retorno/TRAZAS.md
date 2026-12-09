# BD-R1 · Trazas del retorno antes/después

Generado con `python3 -I scripts/qa/bpdp-validacion/retorno-resumen.py <traza.json> <título>` a partir de las trazas de `scripts/qa/bpdp-validacion/retorno-traza.cjs` (JSON completos en [`trazas/`](trazas/)). Linux · Chromium 153 · SwiftShader. Posición = borde superior del botón de origen en pantalla; desplazamiento = `scrollTop` de `#professionalWorkspace` (Entregar). PASS = mismo foco, ±1 px y mismo desplazamiento 1,5 s después de volver.

## Antes · código de `bbef9f9c`

### Blueprint · 844 × 390 · toque en Volver · tarjeta repintada durante la apertura (R_REPINTAR=1)

blueprint · 844x390 · tap · Chromium 153.0.8010.12 · errores de página: 0

| # | Antes (foco · posición · desplazamiento) | Después | Tras 1,5 s | Resultado |
|---|---|---|---|---|
| 0 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 0 px · Entregar 2929 | `bpdpOpen-blueprint` · 0 px · Entregar 2929 | **FAIL** |
| 1 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 0 px · Entregar 2929 | `bpdpOpen-blueprint` · 0 px · Entregar 2929 | **FAIL** |
| 2 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 0 px · Entregar 2929 | `bpdpOpen-blueprint` · 0 px · Entregar 2929 | **FAIL** |

Traza del intento 0 (ms desde el inicio de la traza):

| t | Evento | Detalle |
|---|---|---|
| 2884.2 | touchend | back en (772, 34) |
| 2885.5 | focusin | back |
| 2886.5 | click | back en (772, 34) |
| 2900.1 | call | close([]) en .bpdp-host · liberar (entregar.js:50) ← cerrar (entregar.js:98) ← back (blueprint-app.js:355) |
| 2917.7 | focusin | bpdpOpen-blueprint |
| 2930.8 | call | focus([{"preventScroll":true}]) en #bpdpOpen-blueprint · refrescarTarjetas (entregar.js:203) ← cerrar (entregar.js:101) |
| 2935.6 | focusin | bpdpOpen-blueprint |
| 2941.8 | set | scrollTop document: 0 → 0 · restaurarOrigen (entregar.js:75) ← cerrar (entregar.js:101) |
| 2942 | set | scrollTop #professionalWorkspace: 2740 → 2929 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:101) |
| 2942.1 | call | focus([{"preventScroll":true}]) en #bpdpOpen-blueprint · restaurarOrigen (entregar.js:80) ← cerrar (entregar.js:101) |

### Blueprint · 844 × 390 · toque en Volver · sin repintado (8 intentos: en Linux no falla)

blueprint · 844x390 · tap · Chromium 153.0.8010.12 · errores de página: 0

| # | Antes (foco · posición · desplazamiento) | Después | Tras 1,5 s | Resultado |
|---|---|---|---|---|
| 0 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |
| 1 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |
| 2 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |
| 3 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |
| 4 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |
| 5 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |
| 6 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |
| 7 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |

Traza del intento 0 (ms desde el inicio de la traza):

| t | Evento | Detalle |
|---|---|---|
| 2764.9 | touchend | back en (772, 34) |
| 2766.9 | focusin | back |
| 2768.4 | click | back en (772, 34) |
| 2790.8 | call | close([]) en .bpdp-host · liberar (entregar.js:50) ← cerrar (entregar.js:98) ← back (blueprint-app.js:355) |
| 2808.2 | focusin | bpdpOpen-blueprint |
| 2819.5 | call | focus([{"preventScroll":true}]) en #bpdpOpen-blueprint · refrescarTarjetas (entregar.js:203) ← cerrar (entregar.js:101) |
| 2824.7 | focusin | bpdpOpen-blueprint |
| 2830.2 | set | scrollTop #professionalWorkspace: 2740 → 2740 · restaurarOrigen (entregar.js:75) ← cerrar (entregar.js:101) |
| 2830.3 | set | scrollTop .guided: 0 → 0 · restaurarOrigen (entregar.js:75) ← cerrar (entregar.js:101) |
| 2830.3 | set | scrollTop document: 0 → 0 · restaurarOrigen (entregar.js:75) ← cerrar (entregar.js:101) |
| 2830.3 | set | scrollTop document: 0 → 0 · restaurarOrigen (entregar.js:75) ← cerrar (entregar.js:101) |
| 2830.3 | call | focus([{"preventScroll":true}]) en #bpdpOpen-blueprint · restaurarOrigen (entregar.js:80) ← cerrar (entregar.js:101) |

## Después · código de `ee918e06`

### Blueprint · 844 × 390 · toque en Volver · tarjeta repintada durante la apertura

blueprint · 844x390 · tap · Chromium 153.0.8010.12 · errores de página: 0

| # | Antes (foco · posición · desplazamiento) | Después | Tras 1,5 s | Resultado |
|---|---|---|---|---|
| 0 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |
| 1 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |
| 2 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |

Traza del intento 0 (ms desde el inicio de la traza):

| t | Evento | Detalle |
|---|---|---|
| 3049.1 | touchend | back en (772, 34) |
| 3099.1 | focusin | back |
| 3100.4 | click | back en (772, 34) |
| 3116.8 | call | close([]) en .bpdp-host · liberar (entregar.js:50) ← cerrar (entregar.js:103) ← back (blueprint-app.js:355) |
| 3133.8 | focusin | bpdpOpen-blueprint |
| 3141.6 | card-rendered | bpdpCard-blueprint · refrescarTarjetas (entregar.js:205) ← cerrar (entregar.js:106) |
| 3143.8 | card-rendered | bpdpCard-despiece · refrescarTarjetas (entregar.js:205) ← cerrar (entregar.js:106) |
| 3144.1 | call | focus([{"preventScroll":true}]) en #bpdpOpen-blueprint · refrescarTarjetas (entregar.js:208) ← cerrar (entregar.js:106) |
| 3148.3 | focusin | bpdpOpen-blueprint |
| 3153.3 | set | scrollTop #professionalWorkspace: 2740 → 2740 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:106) |
| 3153.4 | set | scrollTop .guided: 0 → 0 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:106) |
| 3153.4 | set | scrollTop document: 0 → 0 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:106) |
| 3153.4 | set | scrollTop document: 0 → 0 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:106) |
| 3153.5 | call | focus([{"preventScroll":true}]) en #bpdpOpen-blueprint · restaurarOrigen (entregar.js:84) ← cerrar (entregar.js:106) |

### Blueprint · 844 × 390 · toque en Volver · 8 intentos

blueprint · 844x390 · tap · Chromium 153.0.8010.12 · errores de página: 0

| # | Antes (foco · posición · desplazamiento) | Después | Tras 1,5 s | Resultado |
|---|---|---|---|---|
| 0 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |
| 1 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |
| 2 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |
| 3 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |
| 4 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |
| 5 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |
| 6 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |
| 7 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |

Traza del intento 0 (ms desde el inicio de la traza):

| t | Evento | Detalle |
|---|---|---|
| 2857.3 | touchend | back en (772, 34) |
| 2919.7 | focusin | back |
| 2921.9 | click | back en (772, 34) |
| 2947 | call | close([]) en .bpdp-host · liberar (entregar.js:50) ← cerrar (entregar.js:103) ← back (blueprint-app.js:355) |
| 2979 | focusin | bpdpOpen-blueprint |
| 2994.1 | card-rendered | bpdpCard-blueprint · refrescarTarjetas (entregar.js:205) ← cerrar (entregar.js:106) |
| 2998.3 | card-rendered | bpdpCard-despiece · refrescarTarjetas (entregar.js:205) ← cerrar (entregar.js:106) |
| 2999.5 | call | focus([{"preventScroll":true}]) en #bpdpOpen-blueprint · refrescarTarjetas (entregar.js:208) ← cerrar (entregar.js:106) |
| 3009 | focusin | bpdpOpen-blueprint |
| 3016.3 | set | scrollTop #professionalWorkspace: 2740 → 2740 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:106) |
| 3016.4 | set | scrollTop .guided: 0 → 0 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:106) |
| 3016.4 | set | scrollTop document: 0 → 0 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:106) |
| 3016.4 | set | scrollTop document: 0 → 0 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:106) |
| 3016.6 | call | focus([{"preventScroll":true}]) en #bpdpOpen-blueprint · restaurarOrigen (entregar.js:84) ← cerrar (entregar.js:106) |

### Blueprint · 844 × 390 · Escape

blueprint · 844x390 · escape · Chromium 153.0.8010.12 · errores de página: 0

| # | Antes (foco · posición · desplazamiento) | Después | Tras 1,5 s | Resultado |
|---|---|---|---|---|
| 0 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |
| 1 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |
| 2 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | `bpdpOpen-blueprint` · 189 px · Entregar 2740 | PASS |

Traza del intento 0 (ms desde el inicio de la traza):

| t | Evento | Detalle |
|---|---|---|
| 2577.5 | call | close([]) en .bpdp-host · liberar (entregar.js:50) ← cerrar (entregar.js:103) ← back (blueprint-app.js:355) |
| 2609.5 | focusin | bpdpOpen-blueprint |
| 2623.4 | card-rendered | bpdpCard-blueprint · refrescarTarjetas (entregar.js:205) ← cerrar (entregar.js:106) |
| 2625.9 | card-rendered | bpdpCard-despiece · refrescarTarjetas (entregar.js:205) ← cerrar (entregar.js:106) |
| 2626.5 | call | focus([{"preventScroll":true}]) en #bpdpOpen-blueprint · refrescarTarjetas (entregar.js:208) ← cerrar (entregar.js:106) |
| 2632.1 | focusin | bpdpOpen-blueprint |
| 2638.2 | set | scrollTop #professionalWorkspace: 2740 → 2740 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:106) |
| 2638.2 | set | scrollTop .guided: 0 → 0 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:106) |
| 2638.3 | set | scrollTop document: 0 → 0 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:106) |
| 2638.3 | set | scrollTop document: 0 → 0 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:106) |
| 2638.3 | call | focus([{"preventScroll":true}]) en #bpdpOpen-blueprint · restaurarOrigen (entregar.js:84) ← cerrar (entregar.js:106) |

### Blueprint · 390 × 844 (móvil vertical) · toque en Volver

blueprint · 390x844 · tap · Chromium 153.0.8010.12 · errores de página: 0

| # | Antes (foco · posición · desplazamiento) | Después | Tras 1,5 s | Resultado |
|---|---|---|---|---|
| 0 | `bpdpOpen-blueprint` · 441 px · Entregar 2979 | `bpdpOpen-blueprint` · 441 px · Entregar 2979 | `bpdpOpen-blueprint` · 441 px · Entregar 2979 | PASS |
| 1 | `bpdpOpen-blueprint` · 441 px · Entregar 2979 | `bpdpOpen-blueprint` · 441 px · Entregar 2979 | `bpdpOpen-blueprint` · 441 px · Entregar 2979 | PASS |
| 2 | `bpdpOpen-blueprint` · 441 px · Entregar 2979 | `bpdpOpen-blueprint` · 441 px · Entregar 2979 | `bpdpOpen-blueprint` · 441 px · Entregar 2979 | PASS |

Traza del intento 0 (ms desde el inicio de la traza):

| t | Evento | Detalle |
|---|---|---|
| 2895.9 | touchend | back en (301, 131) |
| 2898.1 | focusin | back |
| 2899.5 | click | back en (301, 131) |
| 2914.3 | call | close([]) en .bpdp-host · liberar (entregar.js:50) ← cerrar (entregar.js:103) ← back (blueprint-app.js:355) |
| 2930.5 | focusin | bpdpOpen-blueprint |
| 2942.6 | card-rendered | bpdpCard-blueprint · refrescarTarjetas (entregar.js:205) ← cerrar (entregar.js:106) |
| 2945.3 | card-rendered | bpdpCard-despiece · refrescarTarjetas (entregar.js:205) ← cerrar (entregar.js:106) |
| 2945.5 | call | focus([{"preventScroll":true}]) en #bpdpOpen-blueprint · refrescarTarjetas (entregar.js:208) ← cerrar (entregar.js:106) |
| 2955.4 | focusin | bpdpOpen-blueprint |
| 2959.4 | set | scrollTop #professionalWorkspace: 2979 → 2979 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:106) |
| 2959.4 | set | scrollTop .guided: 0 → 0 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:106) |
| 2959.5 | set | scrollTop document: 0 → 0 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:106) |
| 2959.5 | set | scrollTop document: 0 → 0 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:106) |
| 2959.5 | call | focus([{"preventScroll":true}]) en #bpdpOpen-blueprint · restaurarOrigen (entregar.js:84) ← cerrar (entregar.js:106) |

### Despiece · 844 × 390 · toque en Volver

despiece · 844x390 · tap · Chromium 153.0.8010.12 · errores de página: 0

| # | Antes (foco · posición · desplazamiento) | Después | Tras 1,5 s | Resultado |
|---|---|---|---|---|
| 0 | `bpdpOpen-despiece` · 189 px · Entregar 2740 | `bpdpOpen-despiece` · 189 px · Entregar 2740 | `bpdpOpen-despiece` · 189 px · Entregar 2740 | PASS |
| 1 | `bpdpOpen-despiece` · 189 px · Entregar 2740 | `bpdpOpen-despiece` · 189 px · Entregar 2740 | `bpdpOpen-despiece` · 189 px · Entregar 2740 | PASS |
| 2 | `bpdpOpen-despiece` · 189 px · Entregar 2740 | `bpdpOpen-despiece` · 189 px · Entregar 2740 | `bpdpOpen-despiece` · 189 px · Entregar 2740 | PASS |

Traza del intento 0 (ms desde el inicio de la traza):

| t | Evento | Detalle |
|---|---|---|
| 2972.3 | touchend | back en (142, 84) |
| 2974.5 | focusin | back |
| 2975.7 | click | back en (142, 84) |
| 2995.5 | call | close([]) en .bpdp-host · liberar (entregar.js:50) ← cerrar (entregar.js:103) ← back (despiece-app.js:204) |
| 3010.5 | focusin | bpdpOpen-despiece |
| 3017.5 | card-rendered | bpdpCard-blueprint · refrescarTarjetas (entregar.js:205) ← cerrar (entregar.js:106) |
| 3025.8 | card-rendered | bpdpCard-despiece · refrescarTarjetas (entregar.js:205) ← cerrar (entregar.js:106) |
| 3026.1 | call | focus([{"preventScroll":true}]) en #bpdpOpen-despiece · refrescarTarjetas (entregar.js:208) ← cerrar (entregar.js:106) |
| 3030.6 | focusin | bpdpOpen-despiece |
| 3036 | set | scrollTop #professionalWorkspace: 2740 → 2740 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:106) |
| 3036 | set | scrollTop .guided: 0 → 0 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:106) |
| 3036 | set | scrollTop document: 0 → 0 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:106) |
| 3036 | set | scrollTop document: 0 → 0 · restaurarOrigen (entregar.js:79) ← cerrar (entregar.js:106) |
| 3036.1 | call | focus([{"preventScroll":true}]) en #bpdpOpen-despiece · restaurarOrigen (entregar.js:84) ← cerrar (entregar.js:106) |
