# Piedras de Pascal · integración en rama aparte

> **Actualización del 29/12/2026** · Punto de entrada vigente: [HANDOFF-2026-12-29](HANDOFF-2026-12-29.md). Los registros de abajo conservan el estado de su fecha.


Rama `claude/integracion-piedras`, nacida de la candidata (`668eab2d`). **La candidata y la rama protegida no se han tocado.** Sin PR ni fusión.

> **Actualización 23/12/2026:** unida con la tanda 1 en `claude/union-piedras-tanda1`. Donde este registro diga que PSC-36 no cambia el contrato o que falta decidir `mark`, vale `UNION-PIEDRAS-TANDA1.md`.

Método: SCULPT (tomar el principio y rehacerlo sobre los módulos de RUBIK, sin copiar código del donante) y REA (medir en el proyecto real, decidir con el resultado, repetir). Fuente: laboratorios `labs/sculpt/psc-XX`, leídos en `79c4d5da`; no se han modificado.

## Resultado

| Piedra | Decisión | Qué hay ahora en RUBIK | Pruebas |
|---|---|---|---|
| PSC-37 IFC | Integrada en parte | Identidad estable, giro y geometría de puertas, uso y estado de muros en la ida y vuelta. Sin hacer: IfcSite, materiales, mobiliario y forjados | `psc37-ifc-identidad`, `ifc-roundtrip`; lectura con IfcOpenShell |
| PSC-05 Verificación honesta | Integrada | «Comprobar el plano» empieza por «Lo primero» y dice qué ha cambiado desde la última vez | `psc05-*` |
| PSC-78 Materiales | Integrada en parte | El peto cuenta en la lista de materiales | `material-tokens`, `moodboard` |
| PSC-50 Seguridad | Integrada en parte | La dirección pública de compartir no acepta credenciales | `view` y pruebas de compartir |
| PSC-59 Cotas que mueven | Integrada | Al mover un tabique se puede escribir la medida libre de la estancia (4800, 480 cm, 4,8 m, +20 cm). No se ofrece en muros estructurales | `psc59-medida-motriz` |
| PSC-03 Estancias desde muros | Integrada, rehecha | «Revisar estancias»: propone crear, partir, unir o ajustar; decide la persona; un solo deshacer | `psc03-*` |
| PSC-36 Cuadro de carpintería | Integrada sin cambiar el contrato | Cantidades › «Cuadro de carpintería»: plano con marcas y cuadro, por tipo o por unidad; fijar marcas; CSV e impresión | `psc36-carpinteria` |
| PSC-57 Mover estancias | **Fuera** | En el ejemplo real no consigue ningún movimiento: 80 intentos por estancia no cerrada y 24 por muro estructural. PSC-59 cubre parte de la necesidad | Sonda, 0 de 104 |
| PSC-41 Escritura protegida | **Fuera por ahora** | Es un motor sin nadie que lo use: el asistente solo cambia un suelo o mueve un mueble, ya con vista previa, confirmación y revisión. Su hallazgo (huecos montados) ya lo señalan el plano y el editor de huecos | Lectura del código |
| PSC-43 Señalar y preguntar | **Fuera por ahora** | El asistente ya recibe la estancia o el mueble seleccionado, y las notas del cliente ya se anclan a elementos. Falta señalar muros y huecos; pide decisiones de privacidad y de asistente | Lectura del código |
| PSC-08 Muros con capas | **Ya cubierta en lo esencial** | RUBIK ya guarda capas por muro, las mide y las dibuja. El catálogo de tipos necesita una fuente citable y cambia partidas | Lectura del código |
| PSC-58, PSC-63 | Esperan decisión | Necesitan cambio de contrato (separadores; altura de montaje) | — |
| PSC-27 Sanitarios | Bloqueada | Licencia | — |

## Problemas y soluciones

| Problema | Solución |
|---|---|
| PSC-03 del laboratorio reconocía 0 de 13 estancias en el plano real: trabaja con ejes y aquí los muros se tocan por la cara | Rehecha con el cuerpo del muro. Encuentra 10 recintos con la superficie exacta; las zonas abiertas siguen siendo estancias separadas |
| PSC-36 numeraba de nuevo al insertar un hueco | «Fijar marcas» las guarda en `extensions['x-rubik-carpentry']`, que el contrato vigente admite. La marca de un hueco borrado queda reservada |
| PSC-36 solo trataba una vivienda | Serie única para todas las plantas del edificio; las marcas se leen aunque se fijaran en otra planta |
| Marcas ilegibles en móvil y encima de los nombres | Plano desplazable en móvil; nombres que se apartan; ninguna marca tapa a otra (probado) |

## Regresión completa (23/12/2026)
En local, sin GitHub Actions. Aplicación en `9209d5ec`; después solo ha cambiado la lista de pruebas y este registro.

**531 archivos y 3.992 comprobaciones en verde, más 10 archivos de Python.** No todo pasó a la primera:

| Archivos | Causa | Resultado |
|---|---|---|
| 499 | En verde a la primera | — |
| `browser-test-coverage` | Fallo real: las cinco pruebas nuevas no estaban en `regression-partitions.json` | Corregido en `2578012b`; en verde |
| `r03-clearance-in-rubik` | 54,3 ms con un límite de 50 ms y la máquina cargada | En verde al repetir, sin cambiar el límite. Medida justa, ya conocida |
| `bpdp-candidate`, `c2-render-*`, `ferrow-render-capitulos`, `gesture-lab`, `language-build-furnish-properties`, `presentation` | Tardan de 10 a 17 minutos y el tope era de 9 | En verde con más tiempo |
| `bpdp-routes` | Necesita un servidor en el puerto 43987 | En verde con el servidor |
| 22 fuera de `tests/` y 10 de Python | No entraban en la primera pasada; 4 del MCP y 7 de Python necesitaban instalar dependencias | En verde |

## Preview
Juanma aprobó el 23/12/2026 una Preview de esta rama en el commit `a02e5b76`. El enlace se entrega aparte.

Al publicar la rama, Vercel ya había creado tres Previews por su cuenta (`9209d5ec`, `2578012b` y `a02e5b76`), antes de esa aprobación: la rama no estaba excluida en `vercel.json`. Ahora lo está, como la candidata. Producción no se ha tocado.

## Límites
- PSC-36: las medidas son las del hueco del proyecto, no las de fabricación. No hay material, herrajes ni vidrio porque el proyecto no los guarda. Las marcas fijadas no viajan en la entrega al cliente, que descarta las extensiones.
- PSC-36: con dos plantas editadas por separado manda la última fijación.
- Probado en teléfonos emulados (`CIERRE-19-REMOTO.md`). Sin probar en teléfono físico ni con proyectos de clientes.

## Decisiones del propietario
1. Incorporar o no esta rama a la candidata.
2. PSC-36: campo `mark` propio en el contrato (1.13.0) y convención de mano. Se usa la vista desde el lado hacia el que abre la hoja.
3. PSC-58 y PSC-63: cambio de contrato.
4. PSC-43: si se quiere, qué datos ve el asistente y si se envía imagen.
5. PSC-08: fuente de los tipos de muro y su efecto en el presupuesto.
6. La pintura del presupuesto cuenta la cara de calle de las fachadas: 97,2 de 374,7 m² en el ejemplo. Corregirlo cambia expedientes ya entregados; no se ha tocado.

## Retirada
Cada piedra es un commit: `git revert <commit>`. PSC-05, 78 y 50 comparten uno. No hay migraciones; los datos nuevos son una extensión opcional que las versiones anteriores conservan sin leer.
