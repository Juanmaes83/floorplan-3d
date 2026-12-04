# Comprobaciones del piloto profesional

## Ensayo publicado y aceptación pendiente

El [ensayo de cinco proyectos](https://github.com/Juanmaes83/floorplan-3d/blob/082f736f44e030bff704aff61a61d653e848636b/docs/qa/examen-cinco/README.md) conserva entradas, fichas, vídeos de QA y resultados sobre `0cb5c683`. E4 quedó con 26 PASS y un FAIL en el nombre de la descarga JSON del edificio. El [Documento Maestro §10](../../ESTADO-MAESTRO-RUBIK-SOTA.md#10-criterios-de-validaci%C3%B3n-transversal-antes-de-un-piloto-profesional) fija el examen final en una única candidata.

## Seguimiento posfusión de Render por estancia

La [CI de master `8203d09b`](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47334240430/job/145045400708) registró 46/47 en el bloque de navegador de Multiformat. El fallo fue F1 táctil 2D/3D a 844 × 390, tras girar la pantalla. El mismo caso pasó **1/1 en Windows, Chromium 151 con SwiftShader**, sobre el árbol exacto del merge `c4e6d1e0af427b0eea17c492440339db6470af64`. La repetición local cubre ese caso y la causa del fallo de CI sigue pendiente.

```sh
node --test --test-name-pattern='F1 completion: touch 2D/3D 844x390' tests/browser.test.cjs
```

## Comprobación previa sobre 935189ce

Se ejecutaron las pruebas existentes sobre `935189ce39be063b3108b9433678b83bd735c3d5`, árbol `76155ad8c28046628e6f4251b5ae67595e8b3e90`, con Chromium 153 (build 1243) en Windows, Node 24.14.1 y Playwright 1.63.0.

| Área | Resultado |
|---|---|
| Visita C-05 | 10/10. Joystick, Atrás, reentrada con restauración de cámara, giro y entrada accesible por teclado. |
| Entrega B1 | 2/2. Apertura sin conexión, observaciones importables y nombres tratados como texto. |
| Identidad y reapertura | 5/5. Proyectos independientes, importación duplicada, variantes, migración de identidad, bloqueo conservador ante fallo y descarga JSON. |

Comando desde el checkout indicado, con Playwright resoluble por Node y `CHROME` apuntando al ejecutable de Chromium:

~~~powershell
node --test --test-reporter=tap --test-concurrency=1 tests/project-identity.browser.test.cjs tests/client-share.browser.test.cjs tests/c05-visita-movil.browser.test.cjs
~~~

[Resultados](comprobacion-previa-935189ce.tap) · [Validación de OpenTakeoff](../opentakeoff-campo/README.md)

La comprobación sirve para preparar la prueba interna con los recorridos existentes. La aceptación del piloto todavía exige una única candidata consolidada, los entregables correspondientes a su revisión y el examen final de cinco proyectos. A0 conserva su gate estructural.
