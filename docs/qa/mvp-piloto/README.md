# Comprobación previa del piloto · master 935189ce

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
