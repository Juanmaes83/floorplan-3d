# PSC-50 · Lecciones de seguridad recientes (laboratorio aislado)

> **Estado:** SCULPT en laboratorio aislado (22/12/2026). **No está conectado al producto** por orden del propietario: no se toca `api/`, `js/`, `index.html`, `tests/` ni `.github`. Una prueba lo vigila.

## Qué es

Es una revisión de seguridad dirigida (GOV-08). Ejecuta casos contra el **código real** de RUBIK, no contra una copia:
- las funciones de `api/`, en Node, con peticiones y almacén simulados;
- el cargador de modelos `js/asset-loader.mjs`, en Chromium.

Cada caso da uno de tres veredictos: **protegido**, **hallazgo** (con gravedad y propuesta) o **depende de la plataforma**.

Las seis lecciones salen del donante `pascalorg/editor@297a880` (principio, sin copiar código):

| Lección | Donante | RUBIK revisado |
|---|---|---|
| L1 · La cabecera Host la elige el cliente | `apps/editor/proxy.ts`, `lib/self-host-auth.ts` | `api/_share-auth.js`, `api/render.js`, `api/assistant.js`, `api/photo-reform.js` |
| L2 · Lecturas anónimas acotadas | `app/api/artifacts/[sha256]/route.ts` | `api/view.js`, `api/publications.js`, `api/unshare.js`, `api/share.js` |
| L3 · Límites detrás de un proxy | `lib/scene-api-security.ts`, `lib/rate-limit.ts` | `api/render.js`, `api/_beta-controls.js` |
| L4 · Lista blanca de activos | `packages/core/src/schema/asset-url.ts` | `js/asset-loader.mjs`, `js/asset-catalog.js` |
| L5 · URL anidadas dentro del glTF | `packages/viewer/src/lib/gltf-nested-urls.ts` | `js/asset-loader.mjs` |
| L6 · URL dentro de los datos del proyecto | `asset-url.ts` | `js/project-schema.js`, `js/geo-provider.js`, `js/surface-catalog.js` |

## Resultado: 28 casos, 21 protegidos, 6 hallazgos, 1 de plataforma

Ningún hallazgo es de gravedad alta. Ninguno permite hoy leer o escribir lo que no se debe.

| Gravedad | Hallazgo | Qué haría falta (propuesta) |
|---|---|---|
| Media | **Los topes del render IA son de cada instancia.** Dos instancias reservan 2 × 10 por hora. Lo que de verdad acota el gasto es el tope global con libro de gasto (`globalQuota`), y hoy es opcional (`RUBIK_RENDER_GLOBAL_QUOTA=1`). | Exigir el tope global para activar el render |
| Media | **El bloqueo por códigos falsos es común.** 20 intentos falsos en una hora dan 429 también a quien tiene el código bueno, en esa instancia. Frena la fuerza bruta, pero cualquiera puede dejar sin render a todos durante una hora. | Contar los fallos por cliente con la IP que fija Vercel (la sobrescribe, según su documentación de cabeceras), no en un contador común, y exigir un código aleatorio largo |
| Baja | **La regla de origen compara el host, no el esquema:** un `Origin: http://` del propio host se admite. | Comparar el origen completo |
| Baja | **La regla de origen está copiada en cuatro funciones y no es igual:** solo `photo-reform` mira `Sec-Fetch-Site`. | Una sola regla compartida |
| Baja | **La URL de fuente de la ubicación** (`site.location.source.sourceUrl`) admite `javascript:`, `data:` y `file:`. La licencia de la ortofoto y la del catálogo de superficies sí se validan. Hoy ninguna pantalla la convierte en enlace, y una prueba vigila que siga así. | Validarla como http(s) en el contrato |
| Informativa | **El visor admite una URL con usuario y clave;** `unshare.js` la rechaza. Hoy no tiene efecto, porque el `fetch` real de Node se niega a pedirla. | Una línea en `view.js`, igual que `ownFile` |

**Depende de la plataforma:** la regla de origen confía primero en `x-forwarded-host`. En Vercel esa cabecera es idéntica a `host` (vercel.com/docs/headers/request-headers); en otro alojamiento habría que revisarlo.

**Protegido**, comprobado con casos:
- **Origen:** las cuatro copias de la regla rechazan Origin de otro sitio, `null` y mal formado.
- **Publicar** exige su propio código aunque el origen pase, y nunca acepta el código del render.
- **El visor anónimo no es un proxy:**
  - solo abre páginas `.html` de su almacén, bajo `rubik-share/`, sin parámetros;
  - responde 410 a un enlace caducado antes de leer nada;
  - sirve con CSP `sandbox` sin `allow-same-origin`, `nosniff`, `no-store`, `noindex` y sin Referer.
- **Con código:** listar, retirar y publicar exigen el código; sin él, ni una llamada al almacén. Retirar solo nombra archivos propios.
- **Límites:** ningún límite se apoya en una IP que diga el cliente. La beta identifica a cada probador por el resumen SHA-256 de su código.
- **Cargador de modelos:**
  - solo descarga del propio sitio, bajo `assets/f3/`;
  - rechaza otro sitio (también con el mismo camino), otra carpeta, subir de carpeta, parámetros, fragmento y `data:`;
  - comprueba la huella SHA-256 del modelo y del permiso;
  - no sigue redirecciones.
- **GLB:** se rechaza cualquier GLB que nombre buffers o imágenes por URL, incluso `data:`, o que traiga extensiones, también escondidas en un nodo. El cargador de RUBIK es **más estricto que el del donante**, que admite `data:` y URL de su lista blanca.
- **URL enlazadas:** las dos que se convierten en enlace se validan antes.
- **Red:** en las pruebas ninguna petición sale del sitio, y el servidor no recibe ninguno de los caminos rechazados.

## Cómo se aplicaría (cuando el propietario lo decida)

Ningún hallazgo exige cambiar el contrato salvo el de la ubicación (versión menor de `FloorPlanProjectV1`). Orden propuesto, de menor a mayor alcance:
1. **`view.js`:** rechazar usuario y clave (una línea).
2. **`api/_same-site.js`:** una sola regla para las cuatro funciones, con esquema y `Sec-Fetch-Site`.
3. **`render.js`:**
   - exigir `globalQuota` para activar;
   - bloqueo por cliente;
   - longitud mínima del código.
4. **Contrato:** `sourceUrl` de la ubicación solo http(s).

Cada paso se probaría con estos mismos casos: el que hoy es «hallazgo» pasaría a «protegido» y la prueba avisaría para actualizar la evidencia.

## Decisiones pendientes

| Decisión | Opciones |
|---|---|
| D-PSC50-1 · Render IA | (a) Exigir el tope global para activar el render. (b) Mantenerlo opcional y aceptar el doble por instancia. |
| D-PSC50-2 · Bloqueo por fallos | (a) Por cliente con la IP de Vercel. (b) Común, como hoy. |
| D-PSC50-3 · Regla de origen | (a) Unificarla en un módulo. (b) Dejar las cuatro copias. |
| D-PSC50-4 · URL de la ubicación | (a) Validar en el contrato (versión menor). (b) Dejarla y mantener la vigilancia de enlaces. |
| D-PSC50-5 · Cuándo corregir | Juntos en un corte de seguridad, o uno a uno. |

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/lessons.js` | Las seis lecciones: donante, RUBIK revisado y principio. Solo datos |
| `src/api-cases.cjs` | 22 casos contra `api/`, con peticiones, respuestas y almacén simulados (`fetch` espía que se comporta como el de Node) |
| `src/asset-cases.mjs` | 6 casos contra `js/asset-loader.mjs` en el navegador. Los GLB de prueba se construyen en memoria; el único activo real es el banco sintético del catálogo propio (MIT) |
| `fixtures/build.cjs` | Genera `api-results.json` y `api-results.js`, la evidencia que lee la página |
| `index.html` | La página: hallazgos con su propuesta, lecciones y casos, con filtro por veredicto |
| `tests/core.test.cjs` | 7 pruebas: casos, veredictos, observaciones concretas, lecciones, evidencia al día, aislamiento y texto sin chino |
| `tests/lab.browser.test.cjs` | Chromium de escritorio y móvil, con el cargador real y un servidor que también sirve una redirección |
| `evidence/` | 6 capturas a 2x, revisadas |

## Reproducir

```bash
node labs/sculpt/psc-50/fixtures/build.cjs
```

```bash
node --test labs/sculpt/psc-50/tests/core.test.cjs
```

```bash
node --test labs/sculpt/psc-50/tests/lab.browser.test.cjs
```

**Prueba de mutaciones:** se rompió a propósito, una a una, cada protección del producto y del laboratorio, y se comprobó que las pruebas lo detectan, sin contar la prueba de aislamiento. Se detectaron **19 de 19**:
- **Visor:** otro almacén, parámetros, caducado leído, sandbox con mismo origen, y el propio hallazgo corregido, que la prueba también nota.
- **Origen:** sin Origin rechazado, otro sitio admitido, `photo-reform` sin `Sec-Fetch-Site`.
- **Retirar y publicar:** retirar acepta usuario; publicar admite el código del render.
- **Render:** sin bloqueo por fallos.
- **Laboratorio:** evidencia desfasada, lección perdida.
- **Cargador y GLB:** otro sitio, parámetros, redirección seguida, buffer con URL, extensiones escondidas, permiso sin huella.

Los cambios eran temporales y se restauraron.

## Límites

- Las funciones se ejecutan en Node con peticiones simuladas, no desplegadas. Lo que hace Vercel con las cabeceras se cita de su documentación, no se ha medido.
- No se ha probado carga real ni concurrencia entre instancias: el reparto por instancia se demuestra con dos medidores en el mismo proceso.
- No es una auditoría completa de seguridad: cubre las seis lecciones del donante, no todo `api/`.
