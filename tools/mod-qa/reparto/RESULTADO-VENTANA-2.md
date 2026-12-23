# Resultado · ventana de apoyo (ventana 2)

Dos pasadas: la primera, sobre `4a2c1f0f`, se conserva tal cual; la segunda, sobre `16ebedba`, va al final.

## Pasada 1 · commit 4a2c1f0f

- **Commit probado:** `4a2c1f0fa3afb33f7f2110e1203b28bbb6dfd6d0` (árbol `dcbe12fa7df62a4749ac425b37861131b30d0edd`) de `claude/union-piedras-tanda1`, en una copia de trabajo aparte y limpia. Sin cambios de código.
- **Orden:** `tools/mod-qa/reparto/correr.sh tools/mod-qa/reparto/ventana-2.txt <carpeta fuera del repositorio>`, 4 a la vez.
- **Entorno:** contenedor Linux, 4 núcleos y 15 GB, Node 22.24.0, Chromium de Playwright 159.0.8154.112, fecha 23/12/2026.

## Totales

| | Archivos | Pruebas |
|---|---|---|
| Total | 145 | 894 |
| Pasan | 144 | 891 |
| Fallan | **1** | **2** |
| Omitidas | 0 | 1 |

Todos los archivos de `ventana-2.txt` se ejecutaron una vez; ninguno se quedó sin correr ni agotó los 1800 s del lanzador.

## Omitidas

| Archivo | Prueba | Motivo |
|---|---|---|
| `tests/m1-s2-s3.browser.test.cjs` | «LIVE (optional, FT3D8_M1_LIVE=1) · real official request from Chromium» | Opcional: hace una petición real a un servicio oficial y solo corre con `FT3D8_M1_LIVE=1`. Sin red externa aquí |

## Fallos

### `tests/ent-qa-paleta-fachada.browser.test.cjs` · 0/2, se repite a solas

- **Pruebas:** «ENT-QA paleta + fachada en una entrega · escritorio-es» y «· movil-en».
- **Error, el mismo en las dos pasadas:** `locator.waitFor: Timeout 120000ms exceeded` esperando `#shareLinkDialog #shareLinkUrl` (línea 78). El enlace del cliente nunca se crea.
- **Repetición a solas,** sin nada más en marcha y con el mismo entorno: mismo fallo, 0/2. **No es por carga.**
- **Causa, comprobada en Node sin navegador:**
  - La prueba arranca su servidor con `tests/ux07/kit.cjs` `start({authority:true})`, cuya base es `http://f0-2b.localhost:<puerto>/` (el origen de prueba de la persistencia F0.2).
  - Pasa `api/share.js` real sobre un almacén en memoria.
  - La regla única de mismo sitio de PSC-50 (`api/_same-site.js`, commit `9d46d5ee`) solo admite `http` para `localhost`, `127.0.0.1` y `[::1]`.
  - Con `Origin: http://f0-2b.localhost:40000` y `Host: f0-2b.localhost:40000`:
    - `authorize()` de `api/_share-auth.js` devuelve `{status:403,error:'origin'}`;
    - con `127.0.0.1` devuelve `null` (admitido);
    - la regla de `master` `74169a16` admite `f0-2b.localhost` (`true`).
- **Alcance:** regresión de la prueba, no del producto en Vercel, que sirve en https. El rechazo afecta a cualquier origen `http://*.localhost` en desarrollo.
- **Arreglo probable** (no aplicado; lo decide la ventana responsable):
  - admitir `http` también para los nombres que terminan en `.localhost`, que por norma (RFC 6761) se resuelven al propio equipo;
  - añadir el caso `f0-2b.localhost` a `tests/psc50-security.test.cjs`;
  - revisar `tests/ent13-fachada-entrega.browser.test.cjs`, de la ventana 1, que usa el mismo origen y la misma función.
- **Pruebas del mismo origen que sí pasan en esta mitad:** `tests/ent-g7-correcciones.browser.test.cjs` (6/6) y `tests/render-ia-codigo.browser.test.cjs` (2/2).

## Notas

- Las pruebas reescriben capturas en `docs/qa/`, `output/` y `qa-results/`. Se devolvieron a su estado y no se publican.
- Esta rama solo añade este archivo. `claude/apoyo-regresion-union` ya figura con `false` en `git.deploymentEnabled` de `vercel.json` en el commit probado, así que no hubo que tocarlo.
- Sin PR, fusión, despliegue ni GitHub Actions.

## Pasada 2 · commit 16ebedba (código final del encargo)

- **Commit probado:** `16ebedbaad72d022a5e09454453c9e141e83fc3d` (árbol `21e35fe55f885b4f0e72afc4045718143f2116cc`) de `claude/union-piedras-tanda1`, en una copia de trabajo aparte y limpia. Sin cambios de código.
- **Registros:** carpeta nueva y vacía, para que no se saltara ningún archivo. Misma orden, mismo entorno y 4 a la vez.
- **Corrección de la pasada 1:** `api/_same-site.js` admite `http` también para `*.localhost`. Comprobación aparte, fuera de la lista: `tests/psc50-security.test.cjs` da 8/8.

### Totales

| | Archivos | Pruebas |
|---|---|---|
| Total | 145 | 894 |
| Pasan a la primera | 144 | 892 |
| Fallan a la primera | 1 | 1 |
| Fallan también a solas | **0** | **0** |
| Omitidas | 0 | 1 |

**Resultado: 145/145 archivos en verde,** uno de ellos solo tras repetirlo a solas.

### El fallo de la pasada 1, ya corregido

`tests/ent-qa-paleta-fachada.browser.test.cjs` pasa ahora 2/2 a la primera.

### Omitidas

Las mismas que en la pasada 1: `tests/m1-s2-s3.browser.test.cjs`, «LIVE (optional, FT3D8_M1_LIVE=1)». Es una petición real opcional y aquí no hay red externa.

### Fallo intermitente: falla con carga y pasa a solas

- **Archivo:** `tests/tour-recorder.browser.test.cjs`. En la pasada 4 a la vez dio 3/4; en la pasada 1 dio 4/4.
- **Prueba:** «V1 records the presentation stops into one playable video of the 3D scene only».
- **Error:** `AssertionError: the second video shows the 3D scene, not a flat frame` (línea 96).
- **A solas, sin nada más en marcha:** 4/4.
- **Causa probable:** grabar vídeo del 3D con otros tres Chromium en marcha en 4 núcleos. El fotograma muestreado de la segunda grabación sale plano. Es de carga, no del código.

### Límite

Después de esta pasada, `claude/union-piedras-tanda1` avanzó a `0e99b7efced5504949d14df2d37cf949bcddb25f`. Ese commit cambia `js/plan-intake.js`, `js/tracing-core.js`, `js/project-verify-core.js` y `js/project-documents-ui.js` (DXF externo y Verificar proyecto). **Esta pasada no cubre ese commit.**
