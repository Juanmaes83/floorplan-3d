# Retorno a Entregar desde Escena para Blender

Codex · 5 de diciembre de 2026 · Base `master@133c3a092af04a69e9b01a1f54c5224fe3e66707`.

**Recorrido.** Entregar → Herramientas de trabajo → T1 Escena para Blender → Preparar escena → Descargar ZIP → Cerrar. La ficha de escritorio conserva el foco en «Preparar escena…». En móvil se vuelve a T1 en el índice y se puede reabrir la ficha para pulsar «Revisar render…».

**Causa y delta.** Al pasar al estado listo, el diálogo reutilizaba el botón «Cerrar» para «Volver a preparar». Una acción separada «Preparar de nuevo» conserva la salida accesible por toque, ratón y teclado. La preparación en curso conserva «Cancelar» y Escape. Se reutilizan el diálogo nativo y el retorno de Entregar.

**Pruebas ejecutadas.** En Windows, Node 24.14.1 y Chromium 151.0.7922.34.

- La comprobación de «Cerrar» después de descargar falla en la base y pasa con la corrección. La ruta T1 se prueba a 1280 × 800, 390 × 844 y 844 × 390 con descarga real, toque emulado en móvil y comprobación del foco al volver.
- `node --test --test-concurrency=1 tests/scene-export.browser.test.cjs tests/scene-delivery-kit.test.cjs tests/scene-delivery.test.cjs` · 19/19.
- `node --test tests/blender-review-core.test.cjs` · 7/7.

**ZIP del informe.** Las 11 huellas del manifiesto coinciden. El lanzador original `RENDERIZAR-windows.bat preview` completa la preparación, el render de seis vistas y la reapertura en Blender 5.2.1 (9/9). El núcleo de «Revisar render» acepta las seis vistas con el manifiesto original. El ZIP y los renders se conservan localmente.

**Límites.** El perfil probado es `preview`. Móvil físico, Firefox, WebKit y Production quedan por verificar. La integración depende de la CI y la aceptación del corte.
