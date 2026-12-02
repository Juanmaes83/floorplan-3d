# G7 de A0 · WebKit 26.6 en Windows

**Dictamen del 2 de diciembre de 2026. HOLD.** El caso original pasa, pero el mismo aviso de ResizeObserver reaparece en una prueba distinta de la batería de escritores. En el arranque bloqueado con F0.2b, el texto de fondo también incumple el contrato de idioma.

- Candidata auditada en a3a6af47fc05df7fcb25e57c031874456d4b7357. Árbol 6a18bb219b7286bed8f78943d11690a37203e551.
- Control sin la última corrección en f48790182f0fc7db95178d9209633c8ac858121d. Árbol 7ff0c4237f815bb60ff937374c9cc5ecb2d4ee8a.
- Base confirmada en remoto f8f799d4c56fa3d695e540940dd942191396fcbf.
- Windows con Playwright 1.63.0, WebKit 26.6. Perfil temporal persistente por contexto, sin reemplazar VideoEncoder.isConfigSupported y con las aserciones originales. No se probó Safari nativo.

| Comprobación | Candidata | Control |
|---|---|---|
| Caso original «confirmación tras esperar el lock» a 1440 × 900 | 5/5, sin aviso | 4/5 válidas, sin aviso. Una terminó en EPERM al eliminar el perfil temporal |
| Cronología del caso original | 0 de 17 entregas escriben en el DOM | 3 de 17 escriben en el DOM |
| Puerta de escritores, 1440 × 900 | **15/16**. Falla R1-T05 con F0.2b por el aviso de ResizeObserver | |
| Puerta de escritores, 390 × 844 | 16/16 | |
| Residuales R1-T02, T02b y T04 y controles de observadores | 19/19 | |
| Repetición dirigida de R1-T05 con sonda, tras el fallo | 3/3, sin aviso | |
| Arranque bloqueado en ES y EN tras el cambio de época | Falla cerrado. IndexedDB conserva la revisión y los datos. 22 nodos con caracteres chinos en el área visible para cada idioma | Mismos resultados de idioma y persistencia |

El fallo de R1-T05 se produce en la primera aserción de errores de [la línea 280 del SHA auditado](https://github.com/Juanmaes83/floorplan-3d/blob/a3a6af47fc05df7fcb25e57c031874456d4b7357/tests/a0-writer-fence.browser.test.cjs#L280). Esa aserción observa la **pestaña original**, tras comprobar que la pestaña reabierta no tiene sesión de escritura y que los datos siguen intactos. Eso identifica dónde llegó el aviso, pero la cronología de esa ejecución natural no se registró. Las tres repeticiones con sonda no identifican el origen residual.

La sonda inicial produce dos registros idénticos por página al cerrar el contexto y luego el navegador. Los recuentos de la tabla usan una copia de cada registro. La sonda de idioma deja avanzar la interfaz hasta que vence el temporizador CSS de 3 segundos. En ambos SHA se ve el editor sin traducir detrás del modal. Con idioma guardado EN, el modal y el documento quedan en ES. El control demuestra que esto precede a la última corrección de los observadores. No se comparó la misma ruta contra master, que carece de la puerta de A0.

## Reproducción

Ejecutar desde cada worktree. Tener Playwright 1.63.0 y WebKit instalado y resoluble por Node. En el control, apuntar el selector de navegador al archivo del SHA candidato.

```powershell
$env:PW_BROWSER = 'webkit'
$env:WEBKIT_PERSISTENT_CONTEXTS = '1'
$env:WEBKIT_VIDEOENCODER_UNSUPPORTED = '0'
$env:A0_VIEWPORT = '1440x900'
$selector = (Resolve-Path 'docs/qa/a0-composicion-6f1794dd/herramientas/browser-select-preload.cjs').Path
node --require $selector --test --test-concurrency=1 tests/a0-writer-fence.browser.test.cjs
node --require $selector docs/qa/a0-composicion-6f1794dd/g7-windows/arranque-idioma.cjs
```

Para la batería móvil, cambiar A0_VIEWPORT a 390x844. Para los residuales, quitar A0_VIEWPORT y ejecutar tests/a0-browser-residuals.browser.test.cjs. Para registrar cronología, añadir el segundo preload ro-timeline-preload.cjs del expediente y establecer RO_TIMELINE_OUTPUT.

- [Fallo natural de la batería de escritorio](escritores-1440x900.tap).
- [Arranque en la candidata](arranque-idioma-candidata.jsonl) y [en el control](arranque-idioma-control.jsonl).
- [Procedimiento y evidencia previa de Claude](../README.md).

## Siguiente paso

Capturar la señal natural de R1-T05 en la pestaña original con observación ligera del evento de error, el banner y la geometría. Corregir el origen que acredite la traza y conservar las aserciones de escritura y consola. En el arranque bloqueado, mostrar una pantalla localizada que explique el bloqueo y ofrezca la recuperación aplicable, con el editor fuera de la vista. Acreditarlo en ES y EN antes de pedir un nuevo G7. F0 y C-06 conservan sus propios gates.
