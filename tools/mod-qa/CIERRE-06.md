# CIERRE-06 · IFC4 con perfiles inclinados y curvas uniformes

Se exportan muros rectos de altura lineal y curvas discretizadas de altura constante sin huecos. ifc-shapes.cjs y .py verifican esquema y volúmenes con IfcOpenShell 0.9.0.post1 (2 y 2,49638 m³). inspect.cjs --real-ifc en Chromium comprobó IFC multinivel y DXF en tres perfiles. No se garantiza reimportación nativa del perfil arbitrario. Se rechazan curvas con huecos o pendientes.
