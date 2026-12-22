# Librerías de terceros incluidas

Se sirven desde el propio despliegue (sin CDN) y se cargan solo al subir un formato que las necesita.

| Carpeta | Paquete npm | Versión | Licencia | Uso |
| --- | --- | --- | --- | --- |
| `pdfjs/` | `pdfjs-dist` (build `legacy`) | 6.4.299 | Apache-2.0 (`pdfjs/LICENSE`) | Renderizar páginas PDF |
| `heic2any/` | `heic2any` | 0.0.4 | MIT (`heic2any/LICENSE.md`); incluye libheif compilada (LGPL-3.0), cargada como fichero separado y sustituible | Decodificar HEIC/HEIF |
| `utif/` | `utif` | 3.1.0 | MIT (`utif/LICENSE`) | Decodificar TIFF |
| `pako/` | `pako` | 2.1.0 | MIT (`pako/LICENSE`) | Descompresión Deflate para TIFF |
| `dxf-parser/` | `dxf-parser` | 1.1.2 | MIT (`dxf-parser/LICENSE`) | Leer DXF ASCII |
| `manifold/` | `manifold-3d` | 4.0.0 | Apache-2.0 (`manifold/LICENSE`) | Unir sólidos de muros |
| `maplibre/` | `maplibre-gl` | 5.24.0 | BSD-3-Clause (`maplibre/LICENSE.txt`) | Mapa de la parcela |
| `proj4/` | `proj4` | 2.23.0 | MIT (`proj4/LICENSE.md`) | Coordenadas cartográficas |
| `web-ifc/` | `web-ifc` (build ESM + `web-ifc.wasm`) | 0.0.78 | MPL-2.0 (`web-ifc/LICENSE.md`); se distribuye sin modificar | Leer IFC (BIM) |

`sha256.json` guarda la huella de cada fichero ejecutable; `tests/vendor-huellas.test.cjs` falla si alguno cambia o si aparece uno sin registrar. Las huellas se compararon el 22/12/2026 con los paquetes oficiales de npm (SunCalc es un extracto documentado).

Para actualizar: `npm pack <paquete>@<versión>`, copiar los mismos ficheros y repetir `tests/plan-intake.test.cjs` y `tests/upload.browser.test.cjs`.
# SunCalc — Point 6

Solar-position dependency closure from SunCalc **2.1.1**, commit `21449f34820c3c80a27a78cdc940747ff19ca1e3` of `Juanmaes83/suncalc-A-tiny-JavaScript-library-for-calculating-sun-moon-positions-and-phases.`. `vendor/suncalc/suncalc.js` retains the upstream prefix through `getPosition`; only the ES export keyword is removed and a UMD wrapper added. Astronomical calculations are unchanged; unused moon/time APIs are omitted. Original BSD-2-Clause copyright and license: `vendor/suncalc/LICENSE`. No runtime CDN or dependency. Upstream v2 output is degrees with azimuth clockwise from north.

## Three.js — local startup

`vendor/three/` is the unchanged runtime dependency closure of the **same 0.160.0** renderer previously loaded from jsDelivr: core, seven existing addons and their BufferGeometryUtils dependency, plus the MIT license. Total source/license size: 1,471,840 bytes. No renderer upgrade or algorithm change. `manifest.json` records each SHA-256 and the official npm tarball URL. Reproduce from an unpacked official package using `node scripts/vendor-three.cjs <package-directory>`. The import map resolves these files locally, so Point 6 can start 3D with external requests blocked. The narrow `.gitignore` exception includes only its required core module under `vendor/three/build/`.

