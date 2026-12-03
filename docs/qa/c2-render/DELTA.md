# Corte 2 · Render por estancia · delta para su propia PR

**Estado:** el delta está preparado. No hay PR abierta: espera la orden del propietario.

#340 se fusionó el 03/12/2026 a las 20:43 UTC con la cabeza `0464ab122e6f6bbe1cc8dffcead27cb15eb17646` y el commit de fusión `0cb5c683bf2e3f8ca587f22ab688a5159b9d1756`. El árbol de master (`b5422d5b`) es **idéntico** al de `0464ab12`. Por eso el delta aplicado sobre master da exactamente el árbol de la cabeza de esta rama, comprobado abajo, sin conflictos.

## Qué es el delta

El delta es la diferencia entre la cabeza de #340 y la cabeza de `claude/c2-render-estilos`:

```text
git diff 0464ab122e6f6bbe1cc8dffcead27cb15eb17646 origin/claude/c2-render-estilos
```

La rama ya contiene #340 por fusión (`05d082ff`). Esa cabeza, a su vez, contiene master `e1e7a4383306436e0319db6d001f97237fd49f72`. Por tanto, el delta es justo lo que Render añade encima de «master + #340».

| Parte | Archivos |
|---|---|
| Producto | `js/render-flow-ui.js` (nuevo), `css/render-flow.css` (nuevo), `index.html`, `js/ai-render-ui.js`, `js/assistant-ui.js`, `js/delivery-image.js`, `js/professional-workspace-ui.js`, `js/render-resolution.js` (etiqueta 2K/4K según el idioma), `js/scene-delivery-core.js`, `js/scene-export-ui.js`, `js/tour-video-ui.js` |
| Pruebas | `tests/c2-render-estancia.browser.test.cjs` (C2-A…G), `tests/c2-render-cruzado.browser.test.cjs` (X0…X5, Chromium, Firefox y WebKit), `tests/helpers/c2-render-kit.cjs`, `tests/delivery-image.test.cjs`, `tests/render-styles.test.cjs`, `tests/regression-partitions.json` (shards `render-estancia` y `render-cruzado`) |
| Evidencia y relevo | `scripts/qa/c2-evidencia.cjs`, `docs/qa/c2-render/**` |

**Contacto con #340.** `js/tour-video-ui.js` es el único archivo de producto que comparten las dos PR. El cambio solo añade la acción `#tourVideoPrepare` en el reproductor y su vuelta al mismo segundo. No toca la grabación, el codificador, `presentation-film.js` ni `tour-recorder.js`.

Por eso el delta **no se aplica sobre master sin #340**: `git apply --check` falla en `js/tour-video-ui.js` y en `tests/regression-partitions.json`. Es la dependencia esperada.

## Cómo llevarlo a su PR cuando #340 esté en master

Sirve tanto si #340 entra por fusión como si entra por squash:

```bash
git fetch origin master claude/c2-render-estilos
```

```bash
git switch -c claude/c2-render-por-estancia origin/master
```

```bash
git diff --binary 0464ab122e6f6bbe1cc8dffcead27cb15eb17646 origin/claude/c2-render-estilos | git apply --index --3way
```

```bash
node scripts/qa/check-browser-test-coverage.cjs
```

Después de aplicarlo:

1. **Si #340 cambió antes de entrar,** con una cabeza distinta de `0464ab12`: `--3way` señala los conflictos, que solo pueden estar en `js/tour-video-ui.js` o en el manifiesto. Hay que resolverlos y repetir C2-C y X2, los dos casos que pasan por el reproductor.
2. **Los binarios de evidencia** (`docs/qa/c2-render/archivos/*.zip`, `*.mp4`, `cruzado/**`) pesan unos 23 MB (`archivos/` 16 MB, `cruzado/` 5,8 MB, vídeo 1,3 MB). Si la PR de producto no debe llevarlos, se excluyen añadiendo `-- . ':!docs/qa/c2-render/archivos' ':!docs/qa/c2-render/cruzado' ':!docs/qa/c2-render/*.mp4'` al final del `git diff`. En ese caso, el README enlaza a esta rama por SHA.
3. **La PR se abre en borrador,** con SHA, árbol, base, diff, comandos, resultados y enlaces de CI: `contract`, `project-first` y los shards `render-estancia` y `render-cruzado`.

## Composición comprobada

Antes de publicar, el delta se aplicó con `git apply --index --3way` sobre `0464ab12` en un árbol limpio. Así se simula master tras fusionar #340 sin cambios.
- Se aplicó sin conflictos y el árbol resultante es **idéntico** al de la cabeza publicada.
- La guarda de cobertura queda en 229 archivos, 114 en el manifiesto y 0 sin cubrir.
- Sobre master `e1e7a438` sin #340, `git apply --check` falla en `js/tour-video-ui.js` y `tests/regression-partitions.json`. Es la dependencia esperada.
- Tamaño del delta (comprobado en `469553e2`): 56 archivos, +1957/−24 líneas. El `sha256` del parche binario es `510648c7…c7f5a9`. El producto son 11 archivos (+527/−23); el resto son pruebas y evidencia.

Repetir esta comprobación con la cabeza final antes de abrir la PR:

```bash
git diff --binary 0464ab122e6f6bbe1cc8dffcead27cb15eb17646 origin/claude/c2-render-estilos > /tmp/c2-delta.patch
```

```bash
git worktree add --detach /tmp/c2-delta 0464ab122e6f6bbe1cc8dffcead27cb15eb17646
```

```bash
git -C /tmp/c2-delta apply --index --3way /tmp/c2-delta.patch
```

```bash
test "$(git -C /tmp/c2-delta write-tree)" = "$(git rev-parse origin/claude/c2-render-estilos^{tree})" && echo idéntico
```
