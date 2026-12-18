# Fase 6 · Integración local de RUBIK

## Alcance

Se revisó la línea de trabajo de #383 hasta 8016480. El árbol de Git contiene master 74169a1, #378 cebcc2d, #381 7e8b827 y #382 c24ac07. El análisis compara commits, sin inferir publicación ni aprobación.

#379 aporta cuatro commits de persistencia hasta 7fccb23. La combinación virtual generada por git merge-tree produjo el árbol 44a268fc8b1b2887e9b424441a03f2da0ca54a59. En un directorio aislado se extrajeron los archivos de ese árbol para ejecutar cinco suites F0 y el registro K9. Pasaron 41 casos de persistencia y 8 del registro. No se conectó la migración al arranque ni se cambió la rama. El ensayo no acredita concurrencia con Safari o Firefox.

## Correspondencia con la auditoría

| Punto original | Comprobación local | Límite |
|---|---|---|
| 1 | perla y marca comprueban jerarquía, identidad y color | Aceptación visual pendiente |
| 2 | fases comprueba identificadores y destinos de 42 herramientas | Catálogo de esta versión |
| 3 | rutas de Analizar con proyecto vacío y ejemplo | No certifica el cálculo técnico de cada informe |
| 4 | rutas de Presupuestar y expediente, más solicitudes por partida y agrupadas | Ofertas sintéticas y registro local |
| 5 | fases comprueba el regreso a la banda tras cerrar Presupuesto | Se espera al evento de cierre y al siguiente fotograma |
| 6 | perla comprueba las acciones del hero en dos idiomas | Revisar en dispositivo |
| 7 | iniciar y continuar visita según datos guardados | Datos de ejemplo |
| 8 | voz y parte ejercitan captura, permisos, descarga y Web Share simulado | Micrófono y cámara físicos pendientes |
| 9 | Sin requisito funcional en el original | Salto de numeración conservado |
| 10 | Visita, tablero, entrega y rutas cubren B1–B8 | Alcance por corte abajo |
| 11 | entregar verifica las cuatro tareas, filtros y foco de Siguiente | Sin envío a clientes |
| 12 | estancias comprueba lienzo, selección, teclado y regreso en el ejemplo | No garantiza geometría arbitraria |

## B1–B8

- B1 y B2. Separación de ducha y suelo, rechazo de solapes, referencia exacta y visor antes de calibrar. Las trece estancias de ejemplo se prueban también en la auditoría.
- B3 y B4. Acceso desde Presupuestar a la partida y a su ficha. Verificación de que la navegación no altera el presupuesto. La comparación comercial nueva se limita al coste unitario neto y cantidades equivalentes.
- B5 y B6. Creación de alternativas, revisiones y comparación con el estado vacío y con datos. Dos estados de A alimentaron la prueba independiente de PDF y vídeo de tableros.
- B7 y B8. La revisión activa se bloquea si cambia y el HTML congelado admite respuesta offline. El vídeo de tableros y una película 3D del proyecto son productos diferentes.

## Evidencias de la rama

- [Tableros históricos, e67c38f](https://drive.google.com/file/d/1ahaxe9GT0IM-YHb9D3crx7FYyogvUN-1/view)
- [Ofertas, d6dfed9](https://drive.google.com/file/d/1gEYcmAhRtcisEXV79hFZsX1fGLOkvHRH/view)
- [Despiece, f3abb10](https://drive.google.com/file/d/18Anf5THalfaDdmSkCvVk64Axy8l73_-m/view)
- [Intercambio, 8016480](https://drive.google.com/file/d/1zZPoP1rVDGVXgSwUWRedniHvtrLTKynW/view)

REA registró el recorrido desde el ejemplo hasta Presupuestar, Abrir presupuesto y Proveedores y ofertas. La ejecución Playwright de quotes.cjs comprueba los datos y el resultado. No hay emisión de solicitudes externas.

## Resultado de la regresión

La ejecución secuencial de project-first y auditoria-1214 sobre 8016480 obtuvo 82 de 85. Los tres fallos reproducidos fueron el desplazamiento de la banda en inglés durante el cierre y dos descargas del parte que el entorno podía derivar a Web Share. Se espera al evento de cierre y al siguiente fotograma. Las pruebas del parte ahora ejercitan tanto descarga como Web Share simulado y verifican el archivo. Repetición dirigida de los tres fallos y un control, 4/4. No se repitió la suite completa sobre el último commit.

Pruebas adicionales en Chromium y Node. Tablero 13/13, B1 a B4 focalizadas 8/8. La revisión de integridad posterior de ofertas, 018dd06, pasó cinco perfiles y conserva cualquier archivo ilegible. Un fallo intermitente de arranque en el laboratorio de 960 px queda por aislar. La ejecución de referencia de REA es ev_d34b28723b1c0b7f5c9ab6a3d266ffd15826334b433dea3164b17d6fe02ee23e.

No se autorizó una fusión con #379 ni la activación del sistema de persistencia. Siguen fuera de este informe las pruebas físicas, CI, Vercel y la publicación.

## Actualización 18/12/2026 · Integración en rama aislada

99e04e9 integra 9054e52 (#383) y 7fccb23 (#379) con árbol e10a286825fc6772367fc2b95c72eee06d2e2931. Incluye master 74169a1, #378 cebcc2d, #381 7e8b827 y #382 c24ac07. Sin cambios en master ni activación de migraciones.

Regresión sobre ese árbol con Chromium. Project-first y los archivos auditoria-1214-*.browser.test.cjs con tres procesos, 85/85. Persistencia, registro y capas 57/57. Tablero 13/13. Visita focalizada 8/8. REA ev_e004694ca596bed1744889525df7dadc946c3bc64b5fc03410ef24edba642817. El escenario inicial buscó el JSON en una carpeta vacía. Se copió el escenario de presupuesto y se repitió.

A 960 × 600 el servidor Python tuvo 20/20 y 19/20 bajo carga. Se registró ERR_NO_BUFFER_SPACE en la navegación antes de recibir HTML. El servidor HTTP de Node del repositorio con conexiones persistentes superó 40/40 en dos series concurrentes sin reintentar. Repetir con MOD_URL sin definir y node tools/mod-qa/start960.cjs. Es una corrección de laboratorio. No se puede atribuir a la red cada intermitencia anterior.

Después de esa regresión se amplió la prueba IFC y la exportación de propiedades. Se repitieron 12/12 de plan-intake y cinco recorridos de inspector con IfcOpenShell. Se exige correspondencia única de eje, espesor y extremos con tolerancia longitudinal limitada en encuentros. Se conserva EI60 como texto de procedencia en Rubik_SourceIFC y el desplazamiento IFC (420,230,3000) mm. Los ejes ambiguos siguen solo en inventario. No hay equivalencia de tipos BIM completos.

Sin teléfono físico disponible. Queda validar orientación, permisos, grabar y escuchar voz, cámara, compartir, descargas y reapertura de proyecto en Android e iOS. CI y Vercel reservados al final.

## Segundo cierre técnico · 18/12/2026 · 79b2244

Base c5bc2df. [Películas 003dbf1](https://drive.google.com/file/d/1nb1IrloH0-tncrAa-XY6vkxkOwlFC-SD/view), [sólidos b3d4be3](https://drive.google.com/file/d/1-1UrmUv2wLhvS-HHgAHMqRBwb9aE14ik/view), [tipos IFC 6cd34ba](https://drive.google.com/file/d/1vQXP5l0FnalN_UZUgLcKf2VlKXAkFMYG/view) y [presupuesto 79b2244](https://drive.google.com/file/d/1kN83Xc3YZv8RI4tXy_ls6mYeR9989l38/view). Alcance y reproducción en [Plan de cierre](PLAN-CIERRE.md).

| Grupo | Primer ciclo | Tras unificar Node y navegador |
|---|---|---|
| Project First y auditoria-1214 en Chromium, concurrencia 3 | 85/85 | 85/85 |
| F0, K9, capas, importación, presupuesto, presentación y BC3 | 141/141 | 142/142 |
| Material board | 13/13 | 13/13 |
| Visitas B1 a B4 focalizadas | 8/8 | 8/8 |

Último ciclo con 248 casos, sin fallos, omisiones o cancelaciones. start960.cjs pasó 40/40 en servidor persistente. REA desde el ejemplo hasta proveedores y ofertas ev_f82f31a47fc5312d54180fb8f8ab82241e4c106222cae654a9753bc5b5dcb62e. Las películas y archivos IFC se verificaron en sus cortes respectivos. Se repitió la descarga OBJ, comprobación topológica y conciliación con presupuesto después del ajuste Node. Los perfiles táctiles son emulados. No se consultaron CI ni Vercel.
