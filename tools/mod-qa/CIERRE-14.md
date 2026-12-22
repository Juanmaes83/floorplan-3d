# CIERRE-14 · Bloqueo 422 de GitHub Actions

22/12/2026 · Rama `claude/cierre-14-96936d4`, creada desde `96936d411d650c29364e25c6fa1373eba0a418a5`.

**Estado: BLOQUEADO por causa externa.** La CI de este tramo no se ha ejecutado.

| Comprobación | Resultado |
|---|---|
| `codex/cierre-01-10-6dd273d` | `96936d41`, coincide con la referencia |
| `codex/integracion-fase6-9054e52` (protegida) | `6dd273d1`, intacta |
| Un único `workflow_dispatch` de `project-first.yml` sobre esta rama | HTTP 422 «Actions has been disabled for this repository.» |
| Ejecuciones para `96936d41` y `2563c0bf` | 0 |
| Última ejecución correcta del repositorio | 18/12/2026, `4662f94f` |
| Repositorio | público, sin archivar; 65 flujos en estado `active` |

Los flujos siguen activos y el rechazo es del repositorio, así que el código no puede corregirlo. No se repiten los disparos.

**Sin comprobar:** la respuesta privada de soporte. El conector de Gmail de esta sesión no autentica. El ajuste `actions/permissions` tampoco es legible desde aquí (403).

**Acción del propietario:** leer la respuesta de soporte y revisar *Settings → Actions → General*. No publicar esa respuesta en el repositorio.

**Sin Previews nuevas:** la rama figura como `false` en `vercel.json`; el envío no creó ningún despliegue.
