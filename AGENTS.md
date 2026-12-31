# Instrucciones de arranque · RUBIK SOTA

**Lee [RUBIK.md](RUBIK.md) entero antes de tocar nada.** Es el único documento de estado: qué hay hecho, qué falta, qué toca ahora, cómo probar y cómo se trabaja: en bucle y con autonomía (§9.1). Si algo no coincide con el código, manda el código y se corrige ese documento.

Si tu rama no tiene `RUBIK.md`, léelo así:

```bash
git fetch origin claude/union-piedras-tanda1
```

```bash
git show origin/claude/union-piedras-tanda1:RUBIK.md
```

**No crees otros documentos de estado, planes ni handoffs.** Se edita `RUBIK.md`. Lo vigila `tests/documento-unico.test.cjs`.

**Mandato permanente del propietario (20/11/2026):** sin publicación verificable en GitHub no hay entrega cerrada. Publicar lo autorizado y sus pruebas en la rama propia; informar de repositorio, rama, commit SHA completo, árbol, base, enlaces, pruebas, límites y siguiente acción. Antes de una decisión técnica, comprobar código, consumidores y evidencia. Si la publicación se bloquea, entregar respaldo exacto y declarar la entrega pendiente. No equivale a permiso para PR productiva, fusión, activación, migración, gasto o despliegue. Proteger datos y licencias; no modificar ramas ajenas.

**Regla permanente del propietario (20/11/2026) · idioma visible:** en español o inglés **nunca** se muestra texto en chino, ni en la interfaz ni en evidencias, capturas o entregables.
- Los datos guardados pueden conservar nombres en chino; todo nombre que se MUESTRA pasa por `window.FloorPlanDisplayName(name, type)` (`index.html`), que traduce y, si falta la traducción, usa el tipo del catálogo o un genérico.
- Ningún módulo muestra `object.name` o `room.name` en bruto.
- `tests/no-chinese-display.browser.test.cjs` recorre la interfaz en ES y EN y falla ante cualquier carácter CJK visible, **sin excepciones**. El selector de idioma usa los códigos `ES · EN · ZH`; el chino sigue disponible como idioma.
- `nm()` (`index.html`) es el embudo único de los nombres visibles: nunca devuelve chino en ES/EN y nunca se escribe en el modelo. Los nombres del usuario en alfabeto latino pasan intactos.
- Antes de entregar una captura, revisarla con este criterio.
