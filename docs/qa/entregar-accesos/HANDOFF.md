# Entregar · accesos, resultado visible y estados comunes · relevo G7 (09/12/2026)

Encargo (AE‑0…AE‑5): que el profesional **identifique qué hace cada servicio de Entregar, lo abra desde donde lo busca y
entienda qué recibirá el cliente**. Sale de la «Auditoría de visibilidad en Entregar» del Documento Maestro (#339).

| Dato | Valor |
|---|---|
| Repositorio | `Juanmaes83/floorplan-3d` |
| Rama | `claude/entregar-accesos-ae` (rama propia, separada del panel de Presentación) |
| Base | `claude/compassionate-galileo-mlgigy` @ `792deaa45babfd7f575a0fe8c875486eb61a2ae7` (cierre PB del panel de Presentación 3D) |
| Commits de código | `7d50062464aef53892a4b74415add981f6ed1679` (AE‑1…AE‑4) · `1d5c2866c6425797daf92bbb83714ca861c99bb7` (detalle sin duplicados, estado R1) · `59bd1406c11e7f5205d369b528edb86c27f55afd` (`ACCESOS_BASE`) · `4ab0d62c78c7da7ac212a5049c63e12fa9cc6517` (P12 con sus dos acciones) |
| SHA candidato y árbol | ver §7 (el commit que publica este relevo) |
| Preview | ver §7 |
| Producción | **Pendiente.** Requiere autorización del propietario sobre un SHA exacto. Sin PR productiva, fusión, despliegue, activación, migración ni gasto. |

## 1. Antes (AE‑0) · qué encontraba el profesional

Inventario automático de las cuatro superficies (índice de Entregar, catálogo «Ver todos los documentos y entregables»,
D5 y «Todas las herramientas de RUBIK» en la Home) sobre `792deaa4`, en escritorio, vertical y horizontal, ES y EN.
Sin errores de página en ninguna.

- **P12 Películas:** la acción visible era «Ver del mapa al 3D» (un ejemplo), no la elección del efecto.
- **P11 Gestos:** «Preparar la presentación», sin decir que es una sesión con gestos.
- **Catálogo:** faltaban P10 (Historia del cambio), P11, P12, P13 (Villa Linde), la paleta, la fachada y la foto.
- **Render** vivía fuera del índice («Render · Abrir render»): no se encontraba como salida para el cliente.
- **P13 Villa Linde** aparecía como salida para el cliente, cuando es un proyecto de ejemplo para trabajar.
- **Estados incoherentes:** P8, P9 y T1 sin vista 3D eran «al pulsar» (naranja) en el índice y «Requiere» en el catálogo.
- **Home:** sin películas, gestos, Blueprint, Despiece ni Villa Linde en «Todas las herramientas».
- **Qué recibe el cliente:** solo se deducía de la descripción; P4 (hitos) se mostraba en español también en inglés.

## 2. Después · qué ve ahora (AE‑1, AE‑2, AE‑3)

**Índice de Entregar (23 fichas):**
- **«Preparar imágenes para el cliente»** (R1, nueva en «Para tu cliente»): dos acciones a la vista, **Render por vista** y
  **Fachada y acceso** (abre Render en la parada de fachada). Al aprobar una fachada, Render ofrece **Revisar el dossier
  (D3)** y **Ver como cliente (P7)**.
- **P12 Películas del proyecto:** acción principal **Elegir efecto** (selector Desde el paisaje · Maqueta abierta · Pieza a
  pieza) y, debajo, el ejemplo **Ver del mapa al 3D**, que sigue a la vista.
- **P11 Presentación con gestos:** acción **Abrir presentación con gestos**; estado **En ensayo**.
- **P13** pasa a «Herramientas de trabajo y ejemplos (no son para el cliente)» como **Proyecto de ejemplo · chalet de dos
  plantas**, acción **Abrir copia del chalet**.
- **P5 Materiales y acabados · Material board:** **Ver material board** y **Crear paleta desde una referencia** (abre el
  tablero con «Crear paleta» enfocado). Al añadir la paleta: **Revisar el dossier (D3)** · **Ver como cliente (P7)**.
- **P7 Entrega al cliente:** **Ver como cliente** · Descargar archivo para el cliente · Publicar enlace (con tu confirmación).
  El dossier (D3) sin piezas anexas ofrece **Crear paleta desde una referencia** y **Preparar fachada y acceso**.
- **P4 Evolución de obra (hitos):** ficha completa también en inglés.

**Cada salida dice qué recibe el cliente** en la ficha («Tu cliente recibe: …»), en el catálogo y en el detalle, que además
muestra **Cómo lo recibe** (formato) y **Siguiente paso** (las acciones principales de la ficha): P5, R1, P10, P4, P7, P12,
P11 (sesión en vivo) y P13 («Para ti: … no es una salida»).

**Estados comunes**, el mismo vocabulario en índice, catálogo y Home: **Listo · Se prepara · Requiere · Ejemplo · En ensayo ·
Simulación**. La palabra no se repite si el estado ya empieza por ella. P8, P9 y T1 sin 3D: **Requiere** en las dos superficies.

**Catálogo (31 salidas · 8 herramientas y accesos):** nuevas entradas Preparar imágenes · Render por vista, Fachada y acceso,
Probar sobre una foto · Simulación, Paleta desde una referencia, Películas del proyecto (opciones de efecto), Presentación
con gestos, Historia del cambio · propuesta con opciones y Villa Linde (en herramientas). Textos aclarados: Material board,
Evolución y entrega de obra (vídeo, presentación e hitos), Presentación 3D (escenas Dibujo vivo · sección), Vídeo (apertura
De los dibujos a la maqueta), Despiece 3D (montaje por familias), Escena para Blender (Descargar → Renderizar → Revisar) y
Revisión del render. Portadas reales para las entradas nuevas.

**Home · Todas las herramientas (28):** Películas del proyecto (Ejemplo), Presentación con gestos (En ensayo), Blueprint 3D y
Despiece 3D (En validación), y Villa Linde en una categoría nueva **Ejemplos**. «Abrir» lleva a Entregar con **su ficha abierta**
(detalle, estado y acción), por la misma ruta que el índice.

## 3. Puntos de contacto con Codex (P12 · rodaje · ZIP de Blender)

- **No se ha tocado** el rodaje, el ZIP de Blender, Paisaje urbano ni #48. Cambios en P12: rótulo de la acción principal
  (`PRIMARY.P12` en `js/perla-entregar-ui.js`), las dos acciones visibles (`MULTI.P12`: `pelicula-efectos` y `pelicula-example`), textos «Tu cliente recibe…» y su entrada en catálogo/Home. La ruta sigue siendo
  `pelicula-efectos` y abre el mismo selector.
- Si el ZIP o el MP4 cambian de formato, actualizar `OUT.P12` y `CARD_META['pelicula-efectos']` en `js/perla-entregar-ui.js`
  (formato «ZIP para rodar en Blender → MP4»). Si Paisaje urbano cambia sus requisitos, `REF.P12[1]` y `EXTRA.video` (catálogo).
- El estado **Ejemplo** de P12 es fijo (`FIXED.P12`): cambiarlo cuando la película del proyecto propio deje de ser un ensayo.

## 4. Pruebas

Ver §7 para la lista completa con resultados.

## 5. Límites

- Dispositivo físico: **NOT_RUN** (toque emulado en 390×844 y 844×390).
- En chino, las cadenas nuevas se muestran en inglés (no hay traducción revisada); ES y EN sin ningún carácter chino.
- «Ver como cliente» (P7) abre la vista 3D de prueba privada (P3); no publica nada.
- Blueprint y Despiece figuran **En validación** en la Home y se pueden abrir (su ficha avisa de que requieren la vista 3D).

## 6. Siguiente acción

Codex revisa e integra; Juanma hace la aceptación visual con las capturas de `antes-despues/`. La fusión, el enlace público
compartido y Producción quedan bajo su control.
