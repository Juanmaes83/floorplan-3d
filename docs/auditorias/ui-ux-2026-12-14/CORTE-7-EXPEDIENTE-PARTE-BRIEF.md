# Corte 7 · Expediente: del parte y el brief a la entrega, con semáforo y calendario

Propuesta aprobada en concepto por Juanma el 14/12/2026. Es el diseño del corte, todavía sin implementar. Se construirá después de los cortes 3–6, salvo que Juanma decida adelantarlo.

## El problema

En las primeras fases el profesional trabaja a medio ciegas. El parte llega por teléfono o por correo, distintas personas visitan el lugar y nadie sabe qué encontró el anterior. No hay control, seguimiento ni trazabilidad.

Ejemplo: una humedad en el techo.
- Hay que subir al piso de arriba, encontrar la avería y repararla.
- Después hay que bajar al de abajo, revisar el daño y dar el parte.
- Pasan el fontanero y el albañil. El pintor, el último de la cadena, va dos veces: en la primera no sabe qué problema hay ni qué solución aplicar.

El cliente sufre varias sesiones hasta tener la solución.

## La idea

Un **expediente único** que va del primer contacto a la entrega final. Cada paso tiene un responsable, un estado y una fecha.

| Momento | Qué hace | Quién |
|---|---|---|
| 1 · Parte y brief | En la primera visita, desde el móvil: subir, grabar, previsualizar, rellenar y enviar. Fotos, vídeo, audio y formulario del problema o de las necesidades del cliente | El profesional o el cliente final |
| 2 · Del parte al proyecto | Revisar el parte recibido y traducirlo al proyecto (plano, estancias, superficies, productos). Previsualizar, guardar y enviar | El mismo profesional, su jefe u otro operario de la cadena |
| 3 · Analizar y presupuestar | Con datos reales. Cada partida sabe de qué parte viene y si su medida es real o está pendiente | Profesional |
| 4 · Entregar y validar | El cliente valida el parte y el brief («esto es lo que vimos y lo que vamos a hacer») antes de recibir los entregables, para que no haya sorpresas | Cliente y profesional |

### El hilo común: semáforo y calendario

Cada paso del expediente se marca con el semáforo que RUBIK ya usa (`js/perla-semaforo.js`: color, icono y texto; nunca solo color).

| Color | Significado |
|---|---|
| Verde | Hecho. Quién lo hizo y cuándo |
| Naranja | En curso o empezado, sin terminar |
| Rojo | Sin hacer. Le toca a alguien |

El semáforo dice **dónde está el proyecto y a quién le toca continuar**. Por ejemplo:
- «Le toca al pintor: el albañil terminó el 12/01».
- «Le toca al cliente: validar el brief».

El **calendario** pone fecha a cada paso (visita, validación, entrega) y la comparte con el cliente. Así el cliente ve la evolución y la trazabilidad de todo el proyecto.

### Reglas que se mantienen

- Todo dato es real. Si falta información, se indica qué falta y dónde completarla.
- El parte **nunca** modifica el plano ni el presupuesto por su cuenta. Propone, y el profesional acepta o descarta. Es la regla vigente de la visita de obra.
- Nunca se muestra texto en chino en ES/EN.
- Sin gasto, servicios externos ni datos de clientes reales sin autorización.

## Prioridad: el móvil en la primera visita

El parte y el brief se usan con el móvil, a menudo con una mano. El profesional debe salir de la primera visita **con todo** y con la seguridad de haberlo hecho bien.

**Pasos fijos y pocos:**
1. Dónde y qué. Estancia o vivienda (por ejemplo, piso de arriba o de abajo) y tipo de problema o necesidad.
2. Evidencias. Foto directa con la cámara, vídeo corto, audio, o subir del carrete.
3. Formulario breve del perfil (ver abajo).
4. Previsualizar el parte tal como lo verá el siguiente.
5. Guardar y enviar.

**Lista de comprobación antes de enviar:**
- Verde: lo que está completo.
- Rojo: lo que falta, con un toque para ir a completarlo.
- Antes de enviar se ve qué falta, nunca después.

**Diseño de la pantalla:**
- Botones de 44 px o más.
- Una sola acción principal en vino #783B4B por pantalla, como en el corte 2.
- Funciona sin conexión.
- El trabajo hecho se conserva si se cierra el navegador.

## Qué hay ya y qué falta

Este inventario sale del código de esta rama.

| Pieza | Existe | Falta |
|---|---|---|
| Visita de obra (`js/site-visit-*.js`) | Inventario con cotas, responsable y fecha; notas de texto y audio ligadas a estancia, suelo, muro o zona; PDF; «Solicitar oferta»; copia cifrada `.rubikvisit` | Fotos en las notas; cámara directa; vídeo; formularios por perfil; varias viviendas en un expediente |
| Grabar audio | `MediaRecorder` en las notas | Transcripción a texto (decisión 5) |
| Oficios y cadena | Autor por ficha y nota | Pasos con responsable (fontanero → albañil → pintor), estado, «le toca a» y traspaso |
| Del parte al proyecto | B2–B6: productos por zona, revisión de partida, ficha de fabricante y oferta, opciones A/B/C | Paso «Convertir en propuesta»: cada nota sugiere estancia, superficie, partida o producto, y el profesional lo acepta o lo descarta |
| Presupuesto con origen | B3 con cantidad medida o pendiente | Cada partida enlaza con la nota del parte de la que viene |
| Validación del cliente | P7: el cliente elige una opción o pide cambios, por archivo | Validación del parte y el brief, con la versión exacta que se valida |
| Semáforo | `perla-semaforo.js` en Diseñar, Presupuestar, Entregar y en el recorrido de obra | Semáforo del expediente completo, con responsable y «le toca a» |
| Calendario | Plan de obra, exportación a Microsoft Project, entrega del plan en HTML o vídeo | Fechas del expediente; archivo `.ics`; línea de tiempo para el cliente |
| Compartir entre personas | Archivo cifrado y enlace publicado con caducidad | Sincronización en tiempo real (decisión 1) |

## Subcortes

Cada subcorte se publica con SHA, árbol, PR borrador, pruebas en ES/EN, escritorio y móvil, sin chino visible, y tabla de estado.

1. **7.1 Parte móvil:** cámara, vídeo corto, fotos en las notas, formulario por perfil, previsualización y lista de comprobación.
2. **7.2 Expediente, cadena y semáforo:** pasos con responsable, estado verde/naranja/rojo y «le toca a»; traspaso entre personas (guardar y enviar).
3. **7.3 Del parte al proyecto:** «Convertir en propuesta», con aceptar o descartar; el origen de cada estancia y partida.
4. **7.4 Analizar y presupuestar conectados:** cada cifra con su fuente, medida real o pendiente.
5. **7.5 Validación del brief por el cliente:** conforme o cambios sobre la versión exacta, con el semáforo en verde o naranja.
6. **7.6 Calendario y línea de tiempo:** fechas por paso, `.ics` y vista del cliente.

## Decisiones de Juanma (respondidas el 14/12/2026)

| # | Decisión | Respuesta de Juanma |
|---|---|---|
| 1 | Varios operarios en distintos móviles | **Por archivo cifrado o enlace** (MVP y piloto). Después de aprobar el MVP y el piloto se pasa a **Supabase**, con servidor y cuentas, en una fase autorizada aparte |
| 2 | Parte creado por el cliente sin cuenta | Cubierto por la decisión 1: el cliente recibe el formulario por archivo o enlace |
| 3 | Validación del cliente | **«Conforme» con nombre y fecha**, sobre la versión exacta del parte y el brief. Aprobado |
| 4 | Calendario | **Calendario visual e intuitivo**, con exportación en archivo **`.ics`**. Aprobado |
| 5 | Audio a texto | **Incluirlo si es fácil.** Ayuda al profesional, y el texto revisado por él tiene autoridad: un documento vale más que un audio. Ver «Audio a texto» abajo |
| 6 | Vídeo | **De 30 a 60 segundos.** Si hay poca luz, el vídeo no se acepta y se dice por qué |
| 7 | Captura | **No se sale de la herramienta:** vídeo, fotos y audio se graban dentro de RUBIK, sin abrir la cámara ni la grabadora del sistema |
| 8 | Formularios | **Seis formularios distintos, uno por perfil profesional.** Contenido de partida: Reformas (parte de avería por oficios), Decoración (brief de necesidades y gustos), Arquitectura (toma de datos y programa de necesidades), Inmobiliaria (estado del inmueble para la captación), Promotora (incidencias de posventa por vivienda), Constructora (parte diario de obra). El detalle de cada uno se revisa con Juanma al empezar 7.1 |
| 9 | Orden | **Después de los cortes 3–6** |

### Cómo se cumplen las decisiones 5, 6 y 7

**Captura dentro de RUBIK (decisión 7).**
- Cámara y micrófono con `getUserMedia` y grabación con `MediaRecorder`, en una pantalla propia del parte con vista previa en vivo.
- Botones grandes: «Foto», «Grabar vídeo» y «Grabar audio».
- Después de capturar: repetir o usar.
- Subir del carrete sigue disponible como alternativa, pero no es el camino principal.
- Sin permisos de cámara o micrófono, se explica cómo darlos. Nunca hay un fallo silencioso.

**Vídeo de 30 a 60 segundos (decisión 6).**
- Hay un contador visible.
- Antes de los 30 s no se puede usar el vídeo: se indica cuánto falta.
- A los 60 s se detiene solo.
- **Control de luz:** durante la grabación se mide el brillo medio de los fotogramas, muestreando un lienzo reducido. Si hay poca luz, se avisa en el momento («Poca luz: enciende una luz o usa la linterna»). Si el vídeo termina oscuro, no se acepta: se dice por qué y se ofrece repetirlo.
- El umbral se calibra con pruebas en dispositivos reales con Codex y Juanma. El mismo control se aplica a las fotos.

**Audio a texto (decisión 5).** Hay tres opciones técnicas:
1. **Reconocimiento en el dispositivo** (modelo tipo Whisper en el navegador): la voz no sale del móvil y no hay coste por uso. El modelo se descarga una vez (decenas de MB) y es más lento en móviles modestos.
2. **Dictado del navegador** (Web Speech API): es inmediato, pero en Chrome la voz se envía a los servidores de Google. Solo con aviso y consentimiento expresos, y no en todos los navegadores.
3. **Servicio de pago:** queda fuera sin autorización de gasto.

Propuesta: la opción 1, con la 2 como alternativa con consentimiento. Se mide en un laboratorio aislado al empezar 7.1 y se elige con datos (precisión en español con ruido de obra, tiempo y tamaño).

En todos los casos:
- la transcripción es un **borrador** que el profesional corrige y confirma;
- solo el texto confirmado pasa al parte, con autor y fecha;
- el audio original se conserva como respaldo.
