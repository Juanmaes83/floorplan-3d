# Ferrow en Entregar · encuadre móvil y CI de la composición

**04/12/2026 · Repositorio Juanmaes83/floorplan-3d.** Estado comprobado de los dos cortes.

| Rama | Commit | Resultado |
| --- | --- | --- |
| `claude/sculpt-ferrow-composicion` | `490df0d4b34552a4a97a1108350f5f85fa85fa10` | La CI terminó con 23 trabajos en verde y `contract` cancelado en el segundo intento. [CI](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47408052782/attempts/2) |
| `claude/sculpt-ferrow-encuadre-movil` | `ac66fea565c6c593101145927e46ceffdcf385b2`, árbol `08012f0f0cb37d6dfb00b6020987578482c7c0d7` | Dos commits sobre `490df0d4`. Sin CI propia en el momento de la comprobación. Los cuatro MP4 corregidos y la regresión larga siguen pendientes de publicación. |

## Resultado de Codex

- Los trabajos [C2-C original](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47408052782/job/145332406129) y [Ferrow desde capítulos](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47408052782/job/145332406921) pasaron en particiones distintas. El segundo intento de [`contract`](https://github.com/Juanmaes83/floorplan-3d/actions/runs/47408052782/job/145332399825) aprobó las pruebas unitarias y se canceló por tiempo durante los contratos de navegador, sin `not ok` en el registro disponible.
- En `ac66fea5`, Windows con Node 24.14.1 y Chromium 151 confirma 3/3 con `node --test tests/ferrow-encuadre-salida.browser.test.cjs`. Es la variante dirigida: comprueba lienzo 1280 × 720, guion 16:9 equivalente entre vistas y restauración. Los vídeos que codifica esta variante son cortos y de 640 × 360.
- `node --test tests/proposal-options.browser.test.cjs` pasa 1/1 en Windows usando la selección de Python del propio test. Guarda de cobertura: 233 archivos de navegador, 0 sin cubrir.

## Cierre

Claude Code 3 termina la regresión de su rama y publica los cuatro MP4 completos con sus fotogramas, huellas y el relevo. Codex vuelve a contrastar el SHA de los vídeos y sus capítulos y coordina la CI del código definitivo. Los vídeos completos se comprueban por formato y descodificación, y la equivalencia del encuadre por fotogramas y tiempos. Una coincidencia de guion o encuadre no implica identidad binaria entre archivos.
