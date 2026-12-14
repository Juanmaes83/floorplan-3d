# F0.2c / F0.3 sobre master · Claude · 14/12/2026

**Rama:** `claude/f0-2c-f0-3-sobre-master` · **Base:** `master` c2022843125b214342ed2de804e12cfa228970d1 (A0 #335 integrado).
**Decisión del propietario:** rama nueva desde master y PR en borrador; #378 queda intacta para su G7; las PR antiguas #274 y #276–#279 no se tocan.
**Alcance:** traslado aislado. Nada se carga en la aplicación, nada se activa, no se migra ningún dato real.

## 1. Qué se traslada

La cadena antigua estaba apilada sobre `claude/a0-writer-fence`, 797 commits por detrás de master (base común `02712b51`). El delta real de la cadena son cinco módulos nuevos y sus cinco suites. Se copian **byte a byte** desde la cabeza de #279 (`git hash-object` idéntico en los diez ficheros).

| PR antigua | Rama · cabeza | Commits sobre A0 | Qué aporta | Fichero trasladado | Suite · resultado sobre master |
|---|---|---|---|---|---|
| #274 | `claude/f0-2c-core` · 2da9d49f | 7 | Núcleo v2: transacción atómica, diario, recogida transaccional, SHA-256, valla A0 | `js/store-v2.js` (`FloorPlanStoreV2`) | `f0-2c-core` 11/11 |
| #276 | `claude/f0-2c-backup` · cf1539e7 | 13 | Copia íntegra con manifiesto, verificación, restauración en seco y en base nueva | `js/store-v2-backup.js` (`FloorPlanStoreV2Backup`) | `f0-2c-backup` 6/6 |
| #277 | `claude/f0-2c-migration` · 36891ae7 | 17 | Migración recuperable, reanudación, exclusión entre pestañas, rollback | `js/store-v2-migrate.js` (`FloorPlanStoreV2Migrate`) | `f0-2c-migration` 11/11 |
| #278 | `claude/f0-3-status-ui` · 25a5023a | 20 | Interfaz de estado (Perla) con adaptadores de A0, v2, migración y F0.2b | `js/persistence-status-ui.js` (`FloorPlanPersistenceUI`) | `f0-3-status-ui` 6/6 |
| #279 | `claude/f0-3-actions` · d3bfe143 | 23 | Acciones: guardar, recuperar, copia de emergencia, copia previa, restaurar | `js/persistence-actions.js` (`FloorPlanPersistenceActions`) | `f0-3-actions` 7/7 |

Las cinco suites entran en `blocking` de `tests/regression-partitions.json`. La comprobación de cobertura da 258 ficheros, 136 en el manifiesto (64 bloqueantes) y 0 sin cubrir.

### Lo que no se traslada, y por qué

| Cambio de la cadena antigua | Motivo |
|---|---|
| `index.html`, `js/app-shell.js`, `js/professional-workspace-ui.js`, `tests/layout-fixture.cjs` | Solo deshacían las correcciones de A0 (ResizeObserver al fotograma siguiente) que master ya tiene. Es un artefacto de la base antigua, no un cambio de F0. |
| Borrado de `tests/a0-browser-residuals.browser.test.cjs` | El mismo artefacto: la suite existe y pasa en master. |

## 2. Contraste con las API de A0 en master

| API que usa el traslado | En master | Resultado |
|---|---|---|
| `FloorPlanSchemaEpoch.KEY`, `parse`, `markOutdated`, `announce` | Presentes, misma firma | Compatible |
| Cambio de `schema-epoch.js` entre A0 antiguo y master | Solo **añade** `message` y `lang` (aviso A0 en ES/EN/ZH); no quita nada | Compatible |
| `FloorPlanImages.mentioned` (red de seguridad textual de la recogida) | Presente en `js/local-images.js` | Compatible |
| Época propia de v2 (3) frente a `CURRENT=1` | Con una época posterior a la de v2 ninguna escritura entra (prueba «A0 en v2») | Cubierto |

## 3. Criterios de cierre del Maestro (§5, fila 2) frente a las pruebas

| Criterio | Prueba que lo cubre | Estado |
|---|---|---|
| Diario | core R1-T30/T31, migración R1-T10 | Cubierto |
| Copia íntegra | backup «la copia es completa» y «verificación» | Cubierto |
| Restauración | backup «en seco» y «solo en una base nueva»; actions «restaurar desde archivo» | Cubierto |
| Cuota | migración R1-T28 (espacio insuficiente no empieza) y R1-T13 (cuota agotada a mitad) | Cubierto |
| Caída a mitad de migración | migración R1-T11/T23/T27b (interrupción en cada punto, reanudar) y R1-T27 (v2 ilegible) | Cubierto |
| Pestañas concurrentes | core «dos confirmaciones desde dos pestañas»; migración R1-T18/T19/T29 | Cubierto |
| Pestaña obsoleta | core «A0 en v2»; migración R1-T30b/T17/T24 (escritor antiguo); status-ui adaptador A0 | Cubierto |
| Salida fiel | backup «idéntica a la copia»; core SHA-256 R1-D8; migración R1-T14 | Cubierto |
| Siete días de uso autorizado | Se mide desde la activación autorizada de A0 | **Fuera de este corte** |
| Migración de datos reales | Requiere autorización propia | **Fuera de este corte** |

No hizo falta escribir pruebas nuevas: los criterios que el Maestro exige ya estaban en las suites de la cadena y pasan sobre master.

## 4. Regresiones de A0 y persistencia sobre master + traslado

Ejecutadas en local sobre 8ec78eab (Chromium, `--test-concurrency=1`):

| Suite | Resultado |
|---|---|
| a0-browser-residuals | 21/21 |
| a0-writer-fence | 18/18 |
| persistence (navegador) | 21/21 |
| op07-s7-persistence | 1/1 |
| p0-mue01-gc | 6/6 |
| project-identity (navegador) | 5/5 |
| no-chinese-display | 7/7 |
| project-identity (unidad) | 6/6 |
| storage-persistence (unidad) | 15/15 |

Ninguna regresión: el traslado no cambia nada de lo que carga el producto.

## 4b. Registro único de capacidades (K9)

La CI de 8ec78eab dio un rojo en `solar`. Era el aviso deliberado de `tests/capability-registry-k9.test.cjs`: cuando las pruebas de F0 entran en el árbol, `persistence-v2` debe salir de `PENDING` y subir de nivel con su evidencia.

Se sigue el precedente de K4 (commit f607fafb):

- `persistence-v2` pasa a `INTEGRATED` con la PR #379, el commit `8ec78eab7ed6f6317e848040ec169ffbc45d6df7` y el árbol `6f9635852f593f84c454ea7304b1d7ebfcf9ee80` del traslado.
- `PENDING` queda vacío.
- El nivel `integrated` no se anuncia en la Home ni en los servicios IA; lo comprueba la prueba.
- El registro tenía `c0092777` como cabeza de #279. Es un antepasado de `d3bfe143`; los commits posteriores solo fusionan arreglos de A0.
- El nivel `integrated` describe master **después** de fusionar #379. Si #379 no se fusiona, master sigue sin estos módulos y sin esta entrada.

| Suite | Resultado |
|---|---|
| capability-registry-k9 | 8/8 |
| capability-registry | 8/8 |
| assistant-ai-v2 | 21/21 |
| ast01-levels-card | 4/4 |
| home-ux312 | 8/8 |
| welcome-capabilities | 8/8 |
| welcome-ai-services | 7/7 |

### CI y Preview sobre 919d82118dc7041072612c984dbe6747bb04539f (árbol 2cbef9916487a2c903c8ca57c3a51410ecb5b634)

- CI: 46 de 46 en verde. `full-regression` se omite porque solo corre con programación o a mano.
- Vercel Preview `dpl_Dh4Ru9obwBTASMZcTZAQfAhxg9Zv` en estado READY: https://floorplan-3d-q9rnn2rzm-juanma-espinosas-projects.vercel.app

## 5. Límites

1. **Aislado:** ningún HTML del producto carga estos módulos (lo comprueba la primera prueba de cada suite). Las suites usan una página sintética propia.
2. **Sin activación ni migración:** no hay datos reales tocados; las bases de prueba son propias de cada suite.
3. **Idioma:** la interfaz F0.3 (`persistence-status-ui.js`, `persistence-actions.js`) solo tiene textos en español. El aviso de A0 en master ya está en ES/EN/ZH. Antes de conectarla al editor hay que localizarla igual que A0 (mismo `lang()`), y la guarda `no-chinese-display` debe cubrirla.
4. **Conexión al editor:** sustituir el almacenamiento actual por v2, montar la interfaz y los puertos del editor es una decisión aparte, con autorización del propietario.

## 6. Siguiente acción

1. CI de la PR en borrador y dictamen G7 de Codex sobre el SHA exacto.
2. Con autorización: localizar la interfaz F0.3 (ES/EN) y preparar la conexión al editor tras una bandera apagada.
3. Activación de A0 autorizada → empieza la cuenta de siete días. La migración real, con su propia autorización.
