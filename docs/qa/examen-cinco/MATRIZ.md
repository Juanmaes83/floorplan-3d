# Matriz · seis perfiles profesionales × cinco casos

Cada perfil recorre los casos en los que su trabajo tiene sentido; no se fuerzan acciones irrelevantes ([§9 del encargo rector](https://github.com/Juanmaes83/floorplan-3d/blob/73252084be8b566d2d8756c08226b5089830bdde/docs/integration/ENCARGO-CLAUDE-CIERRE-PERLA-VISUALIZACION-2026-11-25.md#9-último-bloque--examen-grabado-de-cinco-proyectos)).

El perfil se fija como en el producto:

- clave `rubik-professional-audience-v1` del almacenamiento local;
- valor: `architecture`, `real-estate`, `developer`, `renovation`, `interior` o `construction`.

**Leyenda:**
- **●** recorrido principal: ensayado en `0cb5c683` con vídeo, capturas y descargas;
- **○** recorrido pertinente para el examen grabado; aún no ensayado con ese perfil;
- **—** sin recorrido.

| Perfil | E1 regular | E2 irregular | E3 reforma | E4 dos plantas | E5 incompleto |
|---|---|---|---|---|---|
| Arquitectura | ○ | ● | ○ | ○ | ○ |
| Inmobiliaria | ● | ○ | — | ○ | ○ |
| Promotora | — | — | — | ● | ○ |
| Reformas | ○ | — | ● | — | ○ |
| Decoración e interiorismo | ● | ○ | ○ | — | — |
| Constructora | — | — | ○ | ○ | ● |

Los seis perfiles tienen al menos un recorrido ● ensayado: seis ejecuciones sobre cinco casos, con E1 dos veces.

## Qué recorre cada perfil y por qué

| Perfil | Caso principal | Recorrido pertinente | Lo que debe comprobar contra la ficha |
|---|---|---|---|
| **Arquitectura** | E2 | Importar → revisar geometría oblicua y cóncava → Analizar (superficies, orientación sin ubicación) → 3D → Entregar (archivo del cliente, láminas) | 13 superficies ±0,05 m²; los miradores fuera del cómputo; el norte a 120° sin horas de sol inventadas |
| **Inmobiliaria** | E1 (y E5) | Importar → Analizar (superficie útil, sol) → Presentar → Entregar (archivo del cliente para el comprador) | 56,10 m² útiles; «medidas orientativas»; archivo del cliente legible sin conexión y sin el proyecto editable |
| **Promotora** | E4 | Importar edificio → cambiar de planta → 3D con escalera → Presupuestar por planta → Entregar del edificio | Cada planta con sus estancias; el total del edificio, 27,36 m²; planta activa conservada al reabrir; escala confirmada (baja) frente a estimada (primera) |
| **Reformas** | E3 | Importar → ver demolición y obra nueva → Presupuestar (demolición, tabique nuevo) → Entregar | Muro derribado sin levantar en 3D; tabique nuevo de 9,33 m² netos (4,00 × 2,70 m menos la puerta de 0,70 × 2,10 m); vestidor de 4,00 m²; BC3 con demolición |
| **Decoración e interiorismo** | E1 | Importar → Amueblar → 3D (acabados, mobiliario) → Presentación → Render por estancia | Las cuatro estancias con sus nombres en 3D, en Presentación y en las imágenes; nada inventado en estancias vacías |
| **Constructora** | E5 (y E3) | Importar → avisos de datos que faltan → Presupuestar → BC3 | Sin escala calibrada: cantidades como estimadas; sin norte, ubicación ni sol; avisos sin bloquear el guardado |

Los recorridos ○ se ejecutan en el examen grabado con los pasos de [`RECORRIDOS.md`](RECORRIDOS.md). Por ahora, el ensayo automatizado aplica las mismas comprobaciones de datos a todos los perfiles. Lo que cambia según el perfil es lo que ofrece Entregar.
