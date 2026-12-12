# Cierre de CI individual · 12 de diciembre de 2026

Punto de retorno en la rama de Codex `115f143e2feeb94b386b6c6a212b0734b4aa8bff`. Los tres borradores aparecían como `clean` en GitHub. Se consultaron las ejecuciones existentes sin solicitar reintentos.

| PR | SHA | Resultado de Actions |
|---|---|---|
| #348 | 37f57072 | 34 flujos correctos. El proveedor es simulado. |
| #349 | 03ec84c2 | 35 flujos correctos, incluido [E2 en el segundo intento](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48954278786). |
| #350 | d779b9f1 | 10 flujos correctos. El [segundo intento de movil-revision](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48956780067/job/150592120426) completó también la subida de artefactos. |

## Candidata propuesta para revisión

1. Partir de la base común b7ed3e42 y comprobar de nuevo las puntas. Incorporar en una candidata aislada la captura opcional de #349 y la demostración identificada como simulada de #348. Solo comparten index.html y los cambios afectan a bloques distintos. Verificar el orden de scripts y la exportación con y sin texturas.
2. Mantener #350 en laboratorio junto con d6ab5609 ([CI específica correcta](https://github.com/Juanmaes83/floorplan-3d/actions/runs/48960554339)). Conservar prioridad de la vista explícita, lectura de rubik_view serializado y valores de reserva ante entradas inválidas.
3. Ejecutar la suite dirigida del relevo y la CI completa sobre el SHA integrado antes de proponer una fusión. Las 59 pruebas previas corresponden a una composición temporal.
4. Para el siguiente corte de SCULPT, comparar roble y nogal con cámara, geometría y luz fijas en 360°, verificando la unión de la panorámica y la continuidad de UV. Validar normales y rugosidad por separado. Para cine real exigir un trabajo Blender trazable desde RUBIK hasta el MP4 del proyecto, con prueba de fallo y entrega. Mantener pendientes la aceptación visual de N1 y las decisiones de proveedor y almacenamiento.
