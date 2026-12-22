/* SCULPT PSC-50 · Las seis lecciones: de dónde salen (donante) y qué código de RUBIK miran. Solo datos.
 * UMD: window.RubikPsc50Lessons / module.exports. */
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.RubikPsc50Lessons = api; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  return Object.freeze([
    {id: 'L1', title: 'La cabecera Host la elige el cliente', donor: 'apps/editor/proxy.ts · lib/self-host-auth.ts', rubik: 'api/_share-auth.js · api/render.js · api/assistant.js · api/photo-reform.js',
      lesson: 'Host, Origin y x-forwarded-host los escribe quien hace la petición: comprobar el origen protege del navegador de otro sitio, no autentica a nadie.'},
    {id: 'L2', title: 'Lecturas anónimas acotadas', donor: 'apps/editor/app/api/artifacts/[sha256]/route.ts', rubik: 'api/view.js · api/publications.js · api/unshare.js · api/share.js',
      lesson: 'Lo que se puede leer sin credencial debe ser exactamente lo publicado, nada alrededor, y nunca un proxy general.'},
    {id: 'L3', title: 'Límites detrás de un proxy', donor: 'apps/editor/lib/scene-api-security.ts · lib/rate-limit.ts', rubik: 'api/render.js · api/_beta-controls.js',
      lesson: 'Un límite no puede depender de una cabecera que el cliente elige (x-forwarded-for), o cada petición se inventa un cupo nuevo.'},
    {id: 'L4', title: 'Lista blanca de activos', donor: 'packages/core/src/schema/asset-url.ts', rubik: 'js/asset-loader.mjs · js/asset-catalog.js',
      lesson: 'Un modelo 3D solo se descarga de un sitio aprobado; cualquier otra URL se rechaza antes de pedirla.'},
    {id: 'L5', title: 'URL anidadas dentro del glTF', donor: 'packages/viewer/src/lib/gltf-nested-urls.ts', rubik: 'js/asset-loader.mjs',
      lesson: 'Un glTF puede nombrar sus propios archivos (buffers, imágenes): la misma lista blanca vale para ellos, antes de que el lector los pida.'},
    {id: 'L6', title: 'URL dentro de los datos del proyecto', donor: 'packages/core/src/schema/asset-url.ts', rubik: 'js/project-schema.js · js/geo-provider.js · js/surface-catalog.js',
      lesson: 'Una URL guardada en un proyecto puede llegar de un archivo manipulado: si se convierte en enlace, su esquema debe estar acotado.'}
  ]);
});
