# Resultados y reproducción

## Entorno y fuentes

- RUBIK `935189ce39be063b3108b9433678b83bd735c3d5`. Node 24, Windows y Chromium empaquetado con Playwright 1.63.0.
- SimuLab `190c4548b829618381decf442457b1199f2f3d54`. Blender 5.2.1 LTS, build `9e2066aef7ef`, Windows, Cycles confirmó OptiX.
- BIMCraft `f902289cc037272254b51b834d9f81f97192520b`. [CI upstream](https://github.com/IPedrax/BIMCraft/actions/runs/45815373421) y [job de IFC](https://github.com/IPedrax/BIMCraft/actions/runs/45815373421/job/139893645547). Los ocho archivos comparados por IfcOpenShell en ese job dieron cero problemas. No se recompiló el donante en Windows.

## SimuLab

En un checkout separado del donante, fijar `SIMULAB_ARQUI_ASSETS` a una carpeta temporal vacía, `SIMULAB_ARQUI_KIT` a `kit` y una salida también temporal. Se invocaron los scripts explícitos desde Blender con `--factory-startup --disable-autoexec --threads 4 --python-exit-code 17`. Se usaron estas opciones después del separador `--`:

```text
build.py: --strict --samples 1 --res 240x135
build.py: hero --samples 1 --res 240x135 --fast --lite
film.py:  --no-render --noblur --fast --lite --samples 1 --res 240x135 --plan casas/casa1/plano_lote.png --out <temporal>
```

El caso estricto salió con 17 y `RuntimeError: missing texture concrete_wall_008`. El fotograma con sustituciones habilitadas salió con 0 y se confirmó como PNG 240 × 135 con ffprobe. SHA-256 `db5f4dfdbc89bd8b74da3cfe71d27c919085c811f24626abb18f60195036fb0a`.

El JSON de cronología se generó con 4.748 eventos y 33,8 s a 30 fps. Un evento contiene `t`, `launch`, `stage`, `name` y `size`. Hay 159 valores de `name` distintos. SHA-256 `2e1384685f27af787c6ee5ce37577109aead2c62bc1545d5447bcdef2e14f994`. El render largo, kit de instalación global y descarga de assets quedaron fuera de esta ejecución.

## RUBIK

En el worktree de master verificado se ejecutó:

```text
node --test --test-concurrency=1 tests/plan-intake.test.cjs tests/scene-delivery.test.cjs tests/scene-delivery-kit.test.cjs tests/blender-review-core.test.cjs tests/construction-project-adapter.test.cjs tests/finish-takeoff.test.cjs tests/roll-plan.test.cjs tests/catalog-placement-core.test.cjs tests/terrain-provider.test.cjs tests/ai-render-api.test.cjs
```

Primera ejecución 91/92. El test CAT‑03 obtiene `status: null` al invocar `python3` en este Windows. Segunda ejecución con `--require` de un preload que cambia exclusivamente el comando de `child_process.spawnSync` de `python3` a la ruta de `python.exe`: 92/92. No se cambió una aserción. El caso CAT‑03 confirmó que los GLB existentes coinciden con su generador.

Con `NODE_PATH` resolviendo Playwright y `CHROME` apuntando a su Chromium:

```text
node --test --test-concurrency=1 --test-name-pattern="DXF, IFC and RoomPlan produce" tests/upload.browser.test.cjs
```

Resultado 1/1. Dentro de ese caso, el fixture IFC importó 5 muros, 2 puertas, 1 ventana y 2 estancias.

Para la sonda de bandas, usar la ruta al archivo `ifc-assembler-levels-probe.cjs` desde el checkout de RUBIK. Se toma el fixture JSON que representa la salida de extracción IFC de una planta y se añade otra sintética. Se valida el esquema del proyecto en ambos casos.

| Cota de la segunda planta | Muros de entrada | Bandas declaradas | Muros y estancias del proyecto | Estancias de arriba |
|---|---:|---:|---|---:|
| 3.200 mm | 9 | 2 | 5 muros, 2 estancias | 0 |
| 2.500 mm | 9 | 2 | 9 muros, 4 estancias | 2 |

Resultado de la sonda: el rango de importación superior al tamaño de una planta de 2.500 mm mezcla ambas alturas en un solo proyecto. Este expediente no incluye un archivo IFC de dos plantas generado por BIMCraft. El test cruza directamente el límite entre extracción y ensamblaje del código actual.
