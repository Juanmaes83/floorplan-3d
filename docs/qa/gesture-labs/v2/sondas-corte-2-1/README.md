# Sonda del corte 2.1 · retorno entre áreas (G7 de Codex)

La sonda es de Codex y no se copia aquí:
[`sondas-corte-2/retorno-entre-areas.cjs` @ a6cf2312](https://github.com/Juanmaes83/floorplan-3d/blob/a6cf23127538289175e2ec337a7abe3d1e021fb9/docs/qa/gesture-labs/v2/sondas-corte-2/retorno-entre-areas.cjs).

En 1440×900 abre en Entregar «Ver ficha» a 620 px y la cierra. A continuación pasa enseguida a Presupuestar, abre
«Consultar superficies del proyecto» a 0 px y la cierra. Por último mide el desplazamiento de cada área y el foco.

Ejecución en Linux con Chromium 153. Los argumentos son dos checkouts: `gl-old-c21` a `6e425b66` y `gl-wt`, la candidata
del corte 2.1.

```bash
NODE_PATH=/opt/node-tools/node_modules/ CHROME=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome \
  node retorno-entre-areas.cjs gl-old-c21 gl-wt
```

Salida (`retorno-entre-areas.out.txt`):

| Árbol | Entregar | Presupuestar | Cambio de área | Foco |
|---|---|---|---|---|
| `6e425b66` (corte 2) | 620 → 620 | **0 → 620** | 68 ms | `budget-surfaces` |
| corte 2.1 | 620 → 620 | **0 → 0** | 52 ms | `budget-surfaces` |

Los tiempos de cambio varían entre ejecuciones (52–68 ms). Todos están dentro de la ventana de 2,5 s en la que se reutiliza
una vuelta.
