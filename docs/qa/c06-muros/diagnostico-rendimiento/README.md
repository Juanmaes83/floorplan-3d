# C-06 · Diagnóstico del tiempo de `contract`

**Candidata:** `b294b3144e60cce2c78fc7c8a4d1883d9ed90c6a` (#338). **Base:** master `d4228d98`. Rama de respaldo: `claude/c06-muros-diagnostico`, que solo añade esta carpeta a la candidata.

## Hechos

| `contract` | Duración | Resultado |
|---|---|---|
| #335 A0 `9f6ce5da` | 39,6 min | verde |
| #339 documental `0c6a0e00`, 11:02–11:39 | 36,5 min | verde |
| C-06 `28df435c`, 09:43–10:28 | 45,3 min | cancelado al límite, 330 ok y 0 fallos |
| C-06 `66efc24b`, 10:41–11:26 | 45,3 min | cancelado al límite, 330 ok y 0 fallos |
| **C-06 `b294b314`**, 11:45–12:21 | **36,2 min** | **verde: unitarias 73/73, navegador 266/266** |

`b294b314` solo cambia el workflow cruzado respecto de `66efc24b`. El código de producto que ejecuta `contract` es idéntico en las tres ejecuciones de C-06.

## Lectura

1. **Mismo código, tiempos distintos.** Con el mismo producto, `contract` tardó 45,3, 45,3 y 36,2 min. La duración depende de la máquina que le toca al trabajo.
2. **Mismo momento, máquinas distintas.** La ejecución de #339 (11:02–11:39) se solapó con la de `66efc24b` (10:41–11:26): una tardó 36,5 min y la otra pasó de 45. No fue una franja lenta para todos los runners, sino la máquina concreta del trabajo.
3. **Cabeza frente a base en la misma ejecución.** `presentation-regressions` (código de la PR) y `presentation-regressions-base` (master) corren las mismas suites a la vez. La mediana cabeza/base es 0,99 en `28df435c` y 1,01 en `66efc24b`, frente a 1,02 en #335. El código de C-06 no es más lento que master en esas suites. Script: [`ci-cabeza-frente-a-base.py`](ci-cabeza-frente-a-base.py).
4. **Trabajos comunes frente a #335.** La mediana de duración de los 70 trabajos comunes de más de 2 min es 1,00 y 1,01. Destacaban `project-first` (16 → 30 min) y `app-m2-gate-d` (17 → 27 min).
   - En `b294b314` bajan a 24,1 y 22,1 min.
   - En la PR documental #339, que no toca producto, `project-first` también tarda 24,2 min.
   - Su duración varía sin que cambie el código. Script: [`ci-trabajos-frente-a-control.py`](ci-trabajos-frente-a-control.py).
5. **Medidas locales con alternancia master / C-06.**
   - **Mismo Chromium que el CI** (`chromium-1234`, CPU ralentizada ×4).
     - Arranque del editor, mediana: master 6,6 y 6,1 s; C-06 6,3 y 6,2 s. Sonda: [`sonda-arranque-editor.cjs`](sonda-arranque-editor.cjs).
   - **Chromium local** (`chromium-1243`, CPU ralentizada ×4). Sonda: [`sonda-cpu-editor.cjs`](sonda-cpu-editor.cjs).
     - Editor en reposo durante 5 s: unos 0,02 s de tarea en ambos.
     - Uso (selecciones y paso a 3D): 14,8 y 17,9 s de tarea en master; 14,8 y 14,2 s en C-06.
   - **Sin ralentizar la CPU.** `language-home-navigation` + `consolidacion-transversal`: master 156 y 159 s; C-06 151 y 160 s.
   - **Prueba del dron, «SCULPT plan and drone…»** (la de mayor aumento en CI, 492 → 1038 s): master 860 s y C-06 834 s. Ver la sección siguiente.

## Conclusión y límite

No hay evidencia de una regresión de rendimiento del producto. La misma candidata pasa `contract` en 36,2 min, en línea con #339 (36,5) y por debajo de #335 (39,6). Las dos cancelaciones se explican por la variación entre máquinas del runner frente a un límite de 45 min con poco margen (33–40 min habituales).

**Límite:** no se ha medido la CPU de cada máquina de GitHub. El margen de `contract` sigue siendo escaso para todos los cortes; el cambio de infraestructura (límite o partición) lo lleva Codex en una PR aparte.

## Prueba del dron en local (master frente a C-06)

Comando, desde la raíz de cada árbol (master `d4228d98` y candidata `b294b314`). `$PW` es una instalación de Playwright 1.62.1 con su `chromium-1234`, la misma que usa el CI:

```bash
NODE_PATH=$PW/node_modules CHROME=$PW/browsers/chromium-1234/chrome-linux64/chrome THREE_LOCAL_DIR=<ruta a vendor/three> \
  node --test --test-name-pattern='SCULPT plan and drone' tests/tour-video.browser.test.cjs
```

Resultado: **master 860 s y candidata 834 s**, 1/1 en verde las dos. En CI esta prueba pasó de 492 a 1038 s; en la misma máquina y con el mismo Chromium, C-06 no es más lenta que master. Confirma que el aumento de CI venía de la máquina, no del producto.
