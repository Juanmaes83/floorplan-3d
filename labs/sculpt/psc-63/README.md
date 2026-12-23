# PSC-63 · Colocar objetos sobre superficies (laboratorio aislado)

> **Estado:** SCULPT en laboratorio aislado (23/12/2026). **No está conectado al producto** por orden del propietario: no se toca `index.html`, `js/`, `api/`, `tests/`, `.github` ni `docs/contracts/`. Una prueba lo vigila.

## Corrección del registro

El registro decía que los objetos de RUBIK no tienen cota de elevación y que hacía falta una decisión de contrato. **No es así.**
- **Contrato:** `FloorPlanProjectV1` ya tiene `objects[].elevationMm`, opcional, entero de 0 a 10 000 mm (`js/project-schema.js` y `docs/contracts/FloorPlanProjectV1.md`).
- **Quién lo lee:** el 3D del editor coloca cada objeto a esa altura, y R03 (armarios) y R02-A (techos) calculan su parte de arriba como `elevationMm + heightMm`.

Lo que falta es otra cosa:
- **Colocar sobre un soporte:** ninguna herramienta lo hace, y ningún control del editor escribe `elevationMm` hoy.
- **Comprobar en altura:** la revisión de distribución no mira la altura (lo dice ella misma).

El registro y el documento único quedan corregidos.

## Qué hace

Se elige un objeto y su soporte. La altura se deduce del soporte y se guarda en `elevationMm`, el campo que ya existe.

| Soporte | Cómo se coloca | Qué se comprueba |
|---|---|---|
| **Pared** | Se toca el plano junto al muro, o se escribe la posición. El fondo del objeto queda contra la cara del muro, girado hacia la estancia, a la altura de montaje pedida | Que el muro cierre esa estancia, que el objeto quepa en ese tramo y que no sobresalga por encima del muro. Que no tape una puerta o ventana (en planta **y** en altura) y que no choque en altura con otro mueble |
| **Techo** | Se toca dónde va y se fija el descuelgue. El techo sale de los muros de la estancia, y se dice | Que el borde inferior quede al menos 0,60 m por encima del mueble que haya debajo, o a 2,10 m del suelo en zona de paso |
| **Mueble** | Se toca la mesa, la encimera o la cómoda | Que sea un mueble de apoyo, que tenga altura y que el objeto quede entero sobre su tapa |
| **Suelo** | Se quita la altura (el valor por defecto del contrato) | Que no choque con lo que haya en ese sitio |

Otras piezas del laboratorio:
- **Alzado:** se ve el muro de frente, con sus huecos, los muebles apoyados y el objeto a su altura. En techo y mueble se ve un corte por el objeto. Lo que no se puede colocar aparece en rojo.
- **Soporte deducido, no guardado:** `hostOf` deduce de la geometría sobre qué se apoya cada objeto. `audit` avisa de lo que queda en el aire, como la «Lámpara de pie» del piso de prueba, a 1,50 m del suelo sin nada debajo, que es lo que dejaría un dato importado.
- **Revisión con altura:** cada solape y cada barrido de puerta que encuentra la revisión del producto se marca como *real*, *libre en altura* o *sin datos*.

Aplicar pasa por la **escritura protegida de PSC-41**. Ver el hallazgo 2.

Principio del donante: `pascalorg/editor@297a880`, en `core/services/surface-hosting.ts`, `hosting.ts`, `lib/item-slab-support.ts` y `editor/lib/active-placement-surface.ts`. Se reimplementa sin copiar código.

## Hallazgos

1. **El 3D suma dos alturas en el televisor y el aire acondicionado.**
   - **Causa:** el editor coloca el grupo a `elevationMm` (`index.html`, `g.position.set(wx(f.cx), M(f.elevationMm||0), …)`), pero el modelo del televisor ya lleva su centro a 1,2 m y el del aire acondicionado a 2,2 m.
   - **Efecto:** un televisor guardado con `elevationMm` = 1000, lo que hoy no hace ningún control, se vería con el centro a unos 2,2 m.
   - **Evidencia:** lectura de código, fijada por una prueba que falla si esas líneas cambian. No se ha ejecutado en 3D.
2. **La revisión de distribución no mira la altura, y la escritura protegida hereda el fallo.**
   - **Qué pasa:** para `FloorPlanLayoutReview`, un televisor colgado sobre su mueble, una lámpara sobre la mesa y un jarrón sobre la mesa son «solapes».
   - **Consecuencia:** la guarda de distribución de PSC-41 los **rechaza**.
   - **Qué hace el laboratorio:** lo dice («en altura no chocan») y ofrece un botón explícito, «Aplicar sin la guarda de distribución». No lo hace por su cuenta.
   - **Lo que sí pasa por PSC-41, con deshacer exacto:** el espejo, el cuadro sobre la puerta y la lámpara del pasillo, que no se pisan con nada en planta, o ya se pisaban antes de colgarlos.
3. **«Desplazar muro» (M08) ya lleva lo colgado con su muro** y conserva la altura: el televisor y el espejo siguen en su pared.

## Decisiones pendientes

| Decisión | Opciones |
|---|---|
| D-PSC63-1 · Qué es `elevationMm` | Fijar en el contrato que es la altura del **borde inferior** sobre el suelo terminado, como ya leen R03 y R02-A. Es una aclaración de texto, sin cambio de esquema |
| D-PSC63-2 · 3D de tipos con altura propia | (a) Que el televisor y el aire acondicionado no sumen su altura interna cuando hay `elevationMm`. (b) Mantenerlo y no escribir nunca `elevationMm` en esos tipos |
| D-PSC63-3 · Revisión con altura | (a) Que `FloorPlanLayoutReview` lea `elevationMm` y `heightMm`, y así PSC-41 deja de bloquear. (b) Que PSC-41 use la revisión con altura de este laboratorio. (c) Dejarlo como está y colgar solo lo que no se pise en planta |
| D-PSC63-4 · Guardar el soporte | (a) Deducirlo de la geometría, como hoy, sin contrato: nadie lo deja desfasado. (b) Guardarlo, en una extensión o en el contrato, para que la encimera arrastre lo que tiene encima |
| D-PSC63-5 · Cuándo conectar | Exige la orden del propietario |

## Casos del piso de prueba

| Caso | Resultado |
|---|---|
| Televisor en la pared, sobre su mueble | **Se puede.** A 1,00–1,80 m; en altura no choca con el mueble (0,00–0,50 m) |
| Televisor demasiado bajo | No: chocaría con el mueble de televisión |
| Espejo en la pared del baño | **Se puede.** A 1,20–2,00 m, girado hacia el baño |
| Espejo que no cabe en altura | No: llegaría a 3,00 m y el muro mide 2,70 m |
| Cuadro delante de la puerta | No: taparía la puerta entre Pasillo y Salón, que llega a 2,10 m |
| Cuadro por encima de la puerta | **Se puede.** A 2,15–2,65 m |
| Cuadro que se sale del tramo | No: el tramo va de 0,15 m a 7,45 m |
| Cuadro en un muro de otra estancia | No: ese muro no cierra el Salón |
| Lámina sin altura | No: hace falta su altura |
| Lámpara colgada sobre la mesa | **Se puede.** Borde inferior a 1,70 m, 0,95 m por encima de la mesa |
| Lámpara casi encima de la mesa | No: quedaría a 0,25 m de la mesa |
| Lámpara del pasillo, por encima de las puertas | **Se puede.** A 2,10 m; el producto la ve en el barrido de dos puertas; en altura, libre |
| Lámpara baja en el pasillo | No: a 1,50 m en una zona de paso |
| Jarrón sobre la mesa | **Se puede.** A 0,75 m |
| Jarrón fuera de la mesa / sobre el sofá | No: no queda entero sobre la tapa, o el sofá no sirve de apoyo |

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/surface-host-core.js` | Funciones puras, que no escriben: `place`, `hostOf`, `audit`, `verticalReview`, `wallFaces`, `ceiling` y `toBatch` |
| `fixtures/build.cjs` | El piso de PSC-58 con la altura de cada mueble y los objetos por colocar. Sin extensiones (los dos enlaces de catálogo huérfanos que arrastraba el piso base se corrigieron en PSC-57 el 23/12/2026) |
| `index.html` | Plano, soporte, alzado o corte, cambios, revisión con altura y casos |
| `tests/core.test.cjs` | 10 pruebas: casos, pared, techo y mueble, mensajes, soporte deducido, hallazgos del producto, M08, PSC-41, datos y aislamiento |
| `tests/lab.browser.test.cjs` | Chromium de escritorio y móvil: espejo con puntero, aplicar y deshacer; televisor rechazado por PSC-41 y aplicado de forma explícita; lámpara y jarrón; todos los casos |
| `evidence/` | 10 capturas a 2x, revisadas |

## Reproducir

```bash
node labs/sculpt/psc-63/fixtures/build.cjs
```

```bash
node --test labs/sculpt/psc-63/tests/core.test.cjs
```

```bash
node --test labs/sculpt/psc-63/tests/lab.browser.test.cjs
```

**Prueba de mutaciones:** se rompió a propósito, una a una, cada regla del núcleo y se comprobó que las pruebas lo detectan, sin contar la prueba de aislamiento. Se detectaron **23 de 23**:
- **En pared:** soporte, altura, muro ajeno, tramo, altura del muro, huecos en planta y en altura, grosor y giro.
- **En techo:** techo, lámpara que llega al suelo, holgura con y sin mueble.
- **Sobre un mueble y en el suelo:** mueble de apoyo, tapa, altura de la tapa, choque en altura y quitar la altura en el suelo.
- **Contrato y revisión:** contrato, revisión con altura de solapes y de puertas, objeto en el aire y pared deducida.

## Límites

- Paredes rectas. La cara del muro se toma del contorno de la estancia.
- El techo es el del muro más bajo de la estancia. No se leen falsos techos (eso es R02-A).
- Las holguras son reglas del laboratorio, no normativa: 0,60 m sobre un mueble y 2,10 m en zona de paso.
- Un objeto colgado no reserva el hueco que hay debajo: un mueble bajo que luego se mueva debajo no se comprueba hasta colocarlo.
