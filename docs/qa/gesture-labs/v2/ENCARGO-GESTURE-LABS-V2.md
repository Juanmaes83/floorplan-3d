# Gesture Labs V2 · Focus Experience · registro del encargo

**Estado: REGISTRADO, NO INICIADO.**

- **Fecha:** 30/11/2026.
- **Bloque del Documento Maestro:** A-08, fase 2.
- **Rama:** `claude/gesture-labs`.
- **HEAD de referencia del encargo:** `92ffb5f130035228d38f5de9ace57b0c699e93f6`.
- **Responsables:** implementación, Claude Code 1; QA independiente, Codex; aceptación final, el propietario.

**Dictamen vigente sobre la versión actual: NO-GO de aceptación humana.** Lo dictó el propietario tras probarla con una webcam física. El apagado de la cámara es un **bloqueo P0 de privacidad**.

**Orden de ejecución.** Según el [Documento Maestro](https://github.com/Juanmaes83/floorplan-3d/blob/master/docs/ESTADO-MAESTRO-RUBIK-SOTA.md), la fase 1 va antes. Hoy está pendiente C-01 (#324, a la espera del G7 de Codex en WebKit), y después viene C-02 BC3.

**Lo que este encargo no autoriza:**
- alterar #324 ni interrumpir la fase 1;
- fusionar ni desplegar en Production;
- modificar ramas de otros agentes;
- migrar otros módulos a Focus Experience.

Dirección artística: [`referencia-direccion-artistica.webp`](referencia-direccion-artistica.webp), con SHA-256 `67b5b39e…26234b0`.

## Conflictos entre la imagen y el texto del contrato

Prevalece el texto del contrato (§6):

| Imagen | Contrato (vinculante) |
|---|---|
| «Puño cerrado → pasar del plano al 3D / detener» | El puño **detiene y bloquea; nunca avanza** de escena (§8). Del plano al 3D se pasa señalando a la derecha |
| «Entregar en la misma PR activa (#324) o en una de continuación» | **No alterar #324** (§2). Se entrega en esta rama aislada, sin PR productiva sin autorización |
| «Gestión de la cámara: encender al entrar al módulo» | **La cámara solo se activa por decisión voluntaria de la persona, nunca automáticamente al entrar** (§12; ratificado por el propietario el 30/11/2026). Al entrar está apagada y la experiencia funciona sin ella |

**Aprobación del propietario (30/11/2026) sobre `e309a95e`:**
- Registro aprobado. A-08 sigue en fase 2 y no se adelanta su implementación ni se interrumpe la fase 1.
- Cuando llegue su turno, el **primer corte obligatorio** es la corrección de privacidad de la cámara.
- Mientras tanto, **V1 sigue en NO-GO y no se promueve**.

## 1. Prueba humana del propietario sobre la versión actual

| PASS | FAIL |
|---|---|
| P11 aparece y es fácil de localizar | El segundo gesto no lleva al 3D |
| La webcam se activa | La maqueta no gira con suavidad |
| La palma abierta despliega el plano | Los movimientos rápidos provocan acciones involuntarias |
| Los botones funcionan sin cámara | Al retirar la mano no se pausa la interacción |
| Se vuelve a Entregar sin perder el proyecto | **La webcam no se apaga al salir (P0)** |

Valoración cualitativa: la experiencia no es intuitiva, clara ni espectacular. Los gestos son confusos, y los menús, botones y paneles del editor rompen la inmersión.

## 2. Contrato resumido

El texto completo es el encargo del propietario del 30/11/2026. Este resumen no lo sustituye.

### Cuatro escenas sobre la vivienda real del proyecto activo

Sin imágenes genéricas ni geometría inventada:

1. **Plano cerrado:** plano enrollado del proyecto. Instrucción: «Abre la mano para comenzar».
2. **Plano desplegado:** desenrollado fluido hasta la planta real, legible (estancias, muros, huecos y mobiliario) y sin capas encima.
3. **Del plano al 3D:** transición continua de la vista cenital a la axonometría. La maqueta queda encuadrada.
4. **Maqueta viva:**
   - gira a izquierda y derecha con suavidad, de forma reversible y sin cambiar de escala;
   - se puede detener y conserva la orientación;
   - el centro de rotación es el de la vivienda;
   - funciona con una sola revisión.

La comparación «antes y después» queda como opción aparte.

### Cuatro gestos y su efecto

Las direcciones son las que percibe el usuario aunque la webcam esté en espejo, y valen para las dos manos.

| Gesto | En navegación | En control de maqueta (escena 04) |
|---|---|---|
| Mano abierta | Escena 01: inicia el despliegue. En las intermedias no avanza | Activa el control de giro |
| Puño | Detiene; **nunca avanza** | Detiene, bloquea la orientación y vuelve a la navegación |
| Índice a la derecha | Avanza una escena | Gira a la derecha |
| Índice a la izquierda | Retrocede una escena | Gira a la izquierda |

### Estados y prevención de errores

- **Estados separados:** escena, transición, modo, cámara (apagada, solicitada, activa), mano (detectada, perdida), gesto (candidato, confirmado), bloqueo, salida y limpieza.
- **Filtrado:** estabilización temporal, umbral de confianza, histéresis, rearme, zona neutra, filtrado de movimientos rápidos y protección contra dobles disparos.
- **Transiciones:** no aceptan cambios de escena ni acumulan gestos.
- **Pérdida de mano:** cancela al instante. La mano que vuelve no repite la última orden.
- **Umbrales:** los iniciales se documentan, sin declararlos óptimos mientras no haya validación física.

### Focus Experience

- **Interfaz suspendida:** se ocultan y **desactivan** cabecera, menús, herramientas, inspector, paneles, asistente, minimapas, etiquetas, barras y notificaciones ajenas. Pierden clics, toque y foco. Taparlos con otra capa no basta. Al salir se restaura todo.
- **Interfaz que se mantiene:**
  - arriba a la izquierda, Volver a RUBIK;
  - arriba a la derecha, el indicador de cámara y Apagar;
  - abajo, cuatro puntos, la instrucción breve y la confirmación temporal;
  - controles alternativos bajo demanda, con teclado y toque, que permiten recorrer las cuatro escenas sin cámara.

### Cámara (P0)

- Nunca se activa sola: la persona la activa sabiendo para qué.
- No se graba, guarda ni transmite imagen. La descarga del modelo se documenta como tal.
- **Al salir:** se detienen las pistas, se libera `srcObject`, se cancelan bucles, callbacks y listeners, se invalidan las promesas pendientes, se liberan los recursos del modelo y se apaga el indicador.
- **También se detiene con:** Volver, Apagar, Escape, Atrás del navegador, abandono, pestaña oculta, cambio de app, salida durante el permiso o la carga del modelo, y error.
- Una promesa tardía no puede reactivarla.
- **Cámara activa después de salir = NO-GO.**

### Vuelta a RUBIK

- Se restaura el contexto exacto: proyecto, revisión, planta, selección, cámara, zoom, capas, paneles, scroll, tarjeta de origen y foco.
- Se vuelve al lugar de origen: Home, P11 o P1.
- No se modifica el proyecto para animar.

### Móvil y rendimiento

- **Tamaños:** 360×800, 390×844, 844×390, tablet, 1280×720 y 1440×900, con áreas seguras y rotación.
- **Movimiento reducido** con una alternativa equivalente.
- **Degradación** controlada de los efectos secundarios.
- **Medidas:** no se declaran fps sin medirlos; se distingue GPU física, render por software y navegador emulado.

### Pruebas y aceptación

- **Automatizadas:** las 32 de §16.
- **Prueba física:** del propietario, en ordenador y con la cámara frontal del móvil. Registra intentos, falsos disparos y latencia. Las pruebas sintéticas no la sustituyen.

## 3. Inventario de reutilización

Lectura del código en `92ffb5f1`, sin cambios.

| Pieza actual | Archivo | Uso en V2 |
|---|---|---|
| Acceso P11, Home y P1, y el origen de vuelta (`origin`) | `gesture-lab/gesture-ui.js`, `index.html` | **Conservar**. Ampliar la restauración al contexto completo de §13 |
| Laboratorio solo con `?gesture-lab=1` | `index.html` | Conservar |
| Núcleo puro: EMA, estabilización por fotogramas y mano perdida a 700 ms sin disparo | `gesture-lab/gesture-core.js` | **Reutilizar la base**. Cambiar el vocabulario: hoy son mano abierta quieta, puño + deslizar y palma lenta; en V2 son mano abierta, puño e índice a izquierda y derecha. Faltan la clasificación de índice extendido y su dirección, con espejo y dos manos |
| Despliegue animado del plano (`gl-unfold`, con movimiento reducido) | `gesture.css`, `gesture-ui.js` | Base de las escenas 01→02 |
| Visor 3D interactivo y `View3D.orbitBy` | producto (`View3D`) | Base de las escenas 03 y 04. Falta la transición de cenital a axonometría; buscarla primero en Blueprint, Presentación 3D y Evolución antes de escribir nada nuevo |
| Comparación antes/después de dos revisiones | `gesture-ui.js` | Pasa a ser opcional, fuera del recorrido de cuatro escenas |
| Controles de botón y teclado (→, ←, Espacio, A/D, Esc) | `gesture-ui.js` | Conservar la equivalencia y moverlos a un panel bajo demanda |
| Pruebas | `tests/gesture-core.test.cjs` (7), `tests/gesture-lab.browser.test.cjs` (6) | Conservar las aserciones útiles y ampliar hasta §16 |

## 4. Hipótesis para el Corte 1 (P0 cámara)

Sin verificar: no hay cámara física aquí. Se deducen de leer `gesture-ui.js` en `92ffb5f1`:

1. **Atrás del navegador o abandono de la página.** No hay `popstate`, `pagehide` ni `beforeunload`. Si se sale de la experiencia sin cerrar el `<dialog>`, `stopCam()` no se llama. Es la causa más probable de «no se apaga al salir».
2. **El modelo de manos nunca se libera.** `hands.close()` no se llama. Además, cada activación crea un `new Hands(...)` nuevo, sin cerrar el anterior, que retiene WASM y WebGL. No enciende la luz de la cámara, pero es un recurso residual y la §12 lo prohíbe.
3. **Fotograma en curso al apagar.** `loop()` espera a `hands.send({image: video})`. Si se apaga en ese momento, `onResults` puede llegar después de `stopCam()` y ejecutar `onGesture`: un evento tardío tras salir.
4. **Pestaña oculta durante el arranque.** `visibilitychange` solo apaga si ya hay `stream`. Si la pestaña se oculta mientras se pide permiso, el token no se invalida y la cámara se enciende en segundo plano al conceder.
5. **Salida fuera del diálogo.** Otras rutas de salida («Llevar a P10», cambios de pantalla que no cierran el diálogo) dependen de que se dispare `close`. Hay que comprobarlas una a una.

Cada hipótesis tendrá su prueba que primero falla (cámara simulada con pistas contables y `Hands` simulado con `close` contable). Después se confirmará con la webcam física.

## 5. Plan de cortes

Una sola misión. No se declara terminada con un corte parcial.

1. **Seguridad y aislamiento:** cámara, limpieza y salida segura.
2. **Focus Experience:** suspender la interfaz del editor y volver al contexto exacto.
3. **Cuatro escenas cinematográficas,** reutilizando los motores existentes.
4. **Cuatro gestos** y la máquina de estados.
5. **Integración, rendimiento, pruebas de §16, Preview, vídeo, capturas y QA de Codex.**

**Entrega:** SHA, árbol, base, archivos, matriz de propiedad, Preview con `?gesture-lab=1`, vídeo continuo, capturas de escritorio y móvil, pruebas de cámara, PASS/FAIL/BLOCKED/NOT_RUN, límites y antes/después. Al cerrar se actualiza el bloque A-08 del Documento Maestro.

**Base:** la rama está 2 commits por detrás de `master` (`a0a6e2a9`, #325). Antes del Corte 1 se actualizará con `merge`, sin reescribir la historia.
