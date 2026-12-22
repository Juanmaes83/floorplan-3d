# Propuesta · Marcas de carpintería guardadas de dos formas (PSC-36)

**Estado:** PROPUESTA, no aplicada. Decisión del propietario D-PSC36-1 (22/12/2026): «guárdalo de ambas formas, como campo `mark` opcional y con mapa en expediente».
- La orden vigente de **no conectar** las piedras al producto se mantiene.
- Ni `docs/contracts/` ni `js/` cambian en este corte.
- Lo descrito aquí está implementado y probado **solo** en el laboratorio: `src/carpentry-marks-store.js` y `tests/marks-store.test.cjs`.
- No se ha pasado a Codex.

## 1. Por qué las dos formas

| Forma | Ventaja | Límite |
|---|---|---|
| **Campo `mark` en cada hueco** | Viaja con la geometría. Lo lee cualquier consumidor: plano, DXF, IFC, entrega, asistente. Sobrevive a editar el hueco y a invertir el muro (probado). | Requiere ampliar el contrato. Solo puede guardar la marca que se dibuja: en modo por tipo, la del tipo. |
| **Mapa en el expediente** | Funciona sin tocar el contrato del proyecto. Guarda también las marcas por tipo, el modo y la convención de mano. Conserva reservadas las marcas de huecos borrados. | Solo existe donde viaja el expediente. Un consumidor que lea solo el proyecto no lo ve. |

**Regla al leer las dos:**
1. Manda el campo.
2. El mapa completa lo que falte.
3. Toda discrepancia se declara; nunca se resuelve en silencio. Lo cubren tres pruebas.

## 2. Contrato `FloorPlanProjectV1` 1.13.0 (minor, retrocompatible)

Fragmento propuesto para `$defs.opening.properties`:

```json
"mark": {
  "type": "string",
  "pattern": "^[A-Za-z0-9][A-Za-z0-9._-]{0,15}$",
  "description": "Opcional desde 1.13.0. Marca de carpintería que se dibuja en el plano y encabeza su fila del cuadro (P01, PC01, V01, H01…). En marcas por tipo, varios huecos comparten la marca. Una vez asignada no se reasigna; un hueco nuevo toma el siguiente número libre."
}
```

**Validador** (`js/project-core.js`), cuando se autorice:
- aceptar `mark` solo si `schemaVersion ≥ 1.13.0`;
- la escritura eleva la versión con `raiseVersion(next, '1.13.0')`, como ya hacen `site` y `roofParapet`.

**Riesgo medido hoy:** el validador **estricto** rechaza `mark` («unknown field»). Lo usan:
- `building-core.js:35`
- `building-ui.js:343`
- `client-delivery-core.js:64`
- `construction-demo-core.js:33`
- `construction-project-adapter.js:58`

Hasta aceptar 1.13.0, el campo **no** debe escribirse en proyectos reales. Para volver al contrato vigente existe `stripField`.

Lo cubre la prueba «campo: el validador ESTRICTO vigente lo rechaza».

## 3. Expediente: documento `documents/carpentry-marks-NNN.json`

Formato `rubik-sota.carpentry-marks`, versión 1:

```json
{
  "format": "rubik-sota.carpentry-marks", "version": 1,
  "projectId": "prj_…", "mode": "type", "handConvention": "opening-side",
  "updatedAt": "2026-12-22T12:00:00Z",
  "openings": {"opn_…": "V01"},
  "types": {"window|1500|1200|900|": "V01"}
}
```

**Cambio necesario en `js/expediente-core.js`**, cuando se autorice:
- ampliar `DOCUMENT` a `^documents\/(budget|review|carpentry-marks)-[0-9]{3}\.json$`;
- recogerlo en `collect()` y `restore()` igual que los presupuestos;
- seguir al proyecto cuando el expediente cambia su id al restaurar;
- la integridad ya la da el manifiesto (tamaño y SHA-256 por archivo).

**Hoy:** `Expediente.check('documents/carpentry-marks-001.json')` responde `path-not-allowed`. Lo cubre la prueba «expediente vigente: todavía NO admite…».

## 4. Pruebas del laboratorio que respaldan la propuesta

`node --test labs/sculpt/psc-36/tests/marks-store.test.cjs`: 13 pruebas.

| Caso | Resultado |
|---|---|
| Ida y vuelta del campo en los dos modos | Mismas marcas |
| Inserción con el campo | 0 renumeradas; la nueva toma `V06` |
| Validador estricto vigente | Rechaza el campo; sin el campo, acepta |
| Contrato propuesto | Exige 1.13.0 y una marca bien formada |
| Edición contextual de un hueco e inversión del muro | Marca conservada; la mano física no cambia |
| Mapa | Formato, lectura, identidad del proyecto y seguimiento del id restaurado |
| Mapa en modo tipo con el contrato vigente | 0 renumeradas |
| Campo y mapa iguales | Origen «ambos» |
| Campo y mapa distintos | Manda el campo y se declara la discrepancia |
| Hueco sin campo | El mapa lo completa |
| Hueco borrado | Su marca queda reservada |
| Hueco que cambia de medida | Deja su tipo sin robar la marca del anterior (`V01` se queda; el nuevo tipo recibe `V04`) |
| Expediente vigente | No admite el documento |
| Entradas | No se modifican |

## 5. Para aplicarla (cuando el propietario lo ordene)

1. Contrato 1.13.0: esquema, `CHANGELOG`, `.md` del contrato y validador. Pruebas de contrato.
2. Expediente: `DOCUMENT`, `collect` y `restore`. Pruebas del expediente.
3. Conectar el núcleo a la hoja del plano y al cuadro (D-PSC36-4). Recorrido real en la Preview.
