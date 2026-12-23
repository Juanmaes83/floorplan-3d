# Regresión final repartida entre dos ventanas

Código que se prueba: rama `claude/union-piedras-tanda1`, en el commit que añade este archivo.

- `ventana-1.txt`: ventana responsable. Todo lo que no es de navegador y la mitad de las pruebas de navegador.
- `ventana-2.txt`: ventana de apoyo. La otra mitad (145 archivos, unas 4,3 horas de prueba acumuladas; con 4 a la vez, algo más de una hora).

## Qué hace la ventana de apoyo
1. Copia de trabajo limpia y aparte de `claude/union-piedras-tanda1`. No editar el código ni subir nada a esa rama.
2. `tools/mod-qa/reparto/correr.sh tools/mod-qa/reparto/ventana-2.txt <carpeta fuera del repositorio>`
3. Repetir a solas cada archivo que falle, sin nada más en marcha. Si sigue fallando, anotar prueba, error y causa probable. No corregirlo.
4. Subir a una rama propia, `claude/apoyo-regresion-union`, un único archivo `tools/mod-qa/reparto/RESULTADO-VENTANA-2.md`: commit probado, total de archivos, pasan, fallan, omitidos con motivo y detalle de los fallos. Esa rama debe figurar con `false` en `git.deploymentEnabled` de `vercel.json` antes de subirla.

Sin PR, fusión, despliegue ni GitHub Actions. No declarar aprobado lo que no se haya ejecutado. Repositorio público: ningún dato privado ni enlace de Preview.
