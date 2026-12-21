# Entregar · primera auditoría · 21/12/2026

delivery-audit.cjs abre el ejemplo en contextos independientes de Chromium. 33 accesos por 3 tamaños, 99 activaciones. Sin fallos de pulsación ni desbordamiento horizontal global o del diálogo detectado a los 900 ms. El registro JSON por línea conserva ruta, diálogo, texto inicial, desbordamientos, ocultación del área y eventos. La comprobación de entrada no acredita la terminación de cada salida.

| Hallazgo | Evidencia y propuesta |
|---|---|
| ENT-01 P1 | En 844×390 Blueprint aún muestra «Requiere la vista 3D abierta» en la captura. Blueprint y Despiece comparten el texto de acceso. Diferenciar destinos y mostrar progreso hasta el visor, midiendo el final antes de declarar un fallo. |
| ENT-02 P1 | Paleta y alternativas llegan a secciones distintas de Material board, pero en 390 el cierre queda fuera de vista. Mantener Volver y Cerrar accesibles y recuperar tarjeta y foco. |
| ENT-03 P1 | Comparar exige dos revisiones guardadas. Se explica el requisito y se ofrece crear A/B/C. Mostrar cuántas revisiones faltan y el acceso a guardar cada una. |
| ENT-04 P1 | La miniatura del tablero en móvil deja nombres diminutos. Ofrecer ampliación, leyenda legible y acceso directo a comparación 360°. |
| ENT-05 P2 | En horizontal la descarga fija de cliente ocupa una franja importante mientras se preparan otras salidas. Medir solapamiento con el último control y compactar la barra. |
| ENT-06 P1 | Render por vista y fachada aún indican apertura 3D en la muestra. Medir hasta imagen lista y comprobar salida, cancelación y retorno por separado. |

Se detectaron eventos de descarga HTML de cliente, JSON y DXF y aperturas de vista de cliente y prueba 3D. Siguiente vuelta con estado vacío, ejemplo y proyecto con visita y revisiones. Abrir y verificar contenido de ficheros, PDF, vídeo, imágenes y navegación de cliente. No se publicó ni envió contenido. Falta validación física.
