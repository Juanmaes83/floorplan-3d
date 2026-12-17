# RUBIK · Relevo 17-12-2026

Trabajo en borrador. Sin promoción, fusión de PR ni activación de servicios. Seguir SCULPT + REA + LOOP, Chromium y Playwright. Ver README.md y MOD05.md de esta carpeta.

## Ramas y archivos

- [#381](https://github.com/Juanmaes83/floorplan-3d/pull/381) codex/mod-01-04, 70bd066. [Drive tarifas](https://drive.google.com/file/d/1g2dTZ0FeiB9GX1nqCO2JBIFD1U87I10l/view). Lectura de tarifas compatibles, confirmación y recarga. Solo pintura y tabique. No es sincronización comercial ni oferta.
- [#382](https://github.com/Juanmaes83/floorplan-3d/pull/382) codex/mod-05, 2f88027. [Drive GLB](https://drive.google.com/file/d/11UOhmzEl341TzmgGmCAq3j4bzhRvahyG/view). BRIMNES cargado en A y B a tres tamaños. Faltan geometrías genéricas fieles, acabados completos y atribución de costes compartidos.
- codex/mod-06-08 parte de 2f88027. Cambios en js/mod-inspector.js, js/assistant-ui.js, js/plan-intake-ui.js, index.html y css/site-visit.css. MOD-06 ofrece medir el muro seleccionado y consultar capas. MOD-07 es un estudio de espesores de sesión con descarga JSON y lectura del núcleo de geometría existente. Falta integrar capas persistentes en el modelo, verificar curvas y salidas. MOD-08 presenta el informe de importación IFC/DXF con descarga JSON. No se implementó exportación IFC.

## Reanudación

1. Consultar SHA y CI actuales de los tres PR. #381 y #382 seguían en curso con Vercel bloqueado. La supervisión programada cubre solo esos dos. No activar ni gastar.
2. En la raíz de codex/mod-06-08 servir con python -m http.server 8168 --bind 127.0.0.1. Con Playwright disponible ejecutar node tools/mod-qa/inspect.cjs. Usar #uploadIn para DXF e IFC. #fileIn solo acepta proyectos JSON. Los informes detectaron cinco muros en cada archivo a 1440 × 900 y 390 × 844. La prueba de 844 × 390 encuentra #modWallContext en el DOM pero invisible. Inspeccionar estilos del asistente en horizontal. No forzar clic ni eliminar aserciones. Repetir y revisar las grabaciones. Todavía no hay captura REA específica de este corte.
3. Ampliar QA de MOD-01 a MOD-05 y continuar los tres prototipos. Mantener separación por rama y documentación por corte. Guardar evidencia en GitHub y Drive. Pendiente aceptación visual y móvil físico.

## LOOP horizontal · posterior a b8cc8d9

Resuelto el bloqueo de .assistant-chips en paisaje. Solo los controles contextuales se priorizan bajo el título. El primer arreglo permitía el clic automatizado pero dejaba el control bajo el formulario fijo. La segunda pasada exige elementFromPoint sobre el botón antes de cualquier desplazamiento a 844 × 390. Inspección visual satisfactoria. Los tres recorridos abren capas, medición, DXF e IFC y verifican cinco muros en cada informe. 31 regresiones correctas antes del ajuste final de posición. REA comprobó el arranque en 8168, evidencia ev_c904cdb4db21a1361e8c622229e161da69d30078ab7ecf159a3937965bb520a7.
