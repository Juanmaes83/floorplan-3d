/* Generado por build.cjs: no editar a mano. */
window.RubikPsc50Api = [
 {
  "lesson": "L1",
  "id": "origen-sin-origin",
  "title": "Sin cabecera Origin (servidor a servidor): se admite en las cuatro funciones",
  "verdict": "protegido",
  "severity": null,
  "holds": true,
  "observed": "_share-auth: admite · photo-reform: admite · render: admite · assistant: admite"
 },
 {
  "lesson": "L1",
  "id": "origen-mismo-sitio",
  "title": "Origin del propio sitio: se admite en las cuatro funciones",
  "verdict": "protegido",
  "severity": null,
  "holds": true,
  "observed": "_share-auth: admite · photo-reform: admite · render: admite · assistant: admite"
 },
 {
  "lesson": "L1",
  "id": "origen-otro-sitio",
  "title": "Origin de otro sitio: se rechaza en las cuatro funciones",
  "verdict": "protegido",
  "severity": null,
  "holds": true,
  "observed": "_share-auth: rechaza · photo-reform: rechaza · render: rechaza · assistant: rechaza"
 },
 {
  "lesson": "L1",
  "id": "origen-origin-null",
  "title": "Origin «null» (documento aislado): se rechaza en las cuatro funciones",
  "verdict": "protegido",
  "severity": null,
  "holds": true,
  "observed": "_share-auth: rechaza · photo-reform: rechaza · render: rechaza · assistant: rechaza"
 },
 {
  "lesson": "L1",
  "id": "origen-origin-roto",
  "title": "Origin mal formado: se rechaza en las cuatro funciones",
  "verdict": "protegido",
  "severity": null,
  "holds": true,
  "observed": "_share-auth: rechaza · photo-reform: rechaza · render: rechaza · assistant: rechaza"
 },
 {
  "lesson": "L1",
  "id": "origen-esquema",
  "title": "La regla compara el host, no el esquema: un Origin http:// del mismo host se admite",
  "verdict": "hallazgo",
  "severity": "baja",
  "holds": true,
  "observed": "_share-auth: admite · photo-reform: admite · render: admite · assistant: admite",
  "fix": "Comparar el origen completo (esquema + host), no solo el host: en producción el sitio solo se sirve por https."
 },
 {
  "lesson": "L1",
  "id": "origen-forwarded",
  "title": "La regla confía primero en x-forwarded-host: si alguien pudiera escribirla, pasaría por el propio sitio",
  "verdict": "plataforma",
  "severity": null,
  "holds": true,
  "observed": "_share-auth: admite · photo-reform: admite · render: admite · assistant: admite. Vercel documenta que x-forwarded-host es idéntica a host (vercel.com/docs/headers/request-headers): fuera de Vercel o tras otro proxy no está garantizado."
 },
 {
  "lesson": "L1",
  "id": "origen-copias",
  "title": "La misma regla está copiada en cuatro funciones y no es igual: solo photo-reform mira Sec-Fetch-Site",
  "verdict": "hallazgo",
  "severity": "baja",
  "holds": true,
  "observed": "_share-auth: admite · photo-reform: rechaza · render: admite · assistant: admite",
  "fix": "Una sola regla compartida (api/_same-site.js) para las cuatro funciones, con Sec-Fetch-Site incluido."
 },
 {
  "lesson": "L1",
  "id": "publicar-codigo",
  "title": "Publicar exige su propio código aunque el origen pase: otro sitio, sin código, con el código del render o mal configurado",
  "verdict": "protegido",
  "severity": null,
  "holds": true,
  "observed": "403 origin · 401 token · 401 token · 401 token · 503 misconfigured · 503 misconfigured · llamadas al almacén: 0"
 },
 {
  "lesson": "L2",
  "id": "ver-cabeceras",
  "title": "Una página publicada se sirve aislada: CSP con sandbox sin allow-same-origin, nosniff, no-store, noindex y sin Referer",
  "verdict": "protegido",
  "severity": null,
  "holds": true,
  "observed": "200 · lee exactamente la URL pedida (1 lectura)"
 },
 {
  "lesson": "L2",
  "id": "ver-solo-lo-publicado",
  "title": "El visor anónimo no es un proxy: solo abre páginas de su almacén, en rubik-share/, .html, sin parámetros",
  "verdict": "protegido",
  "severity": null,
  "holds": true,
  "observed": "otro almacén: 404 · http: 404 · fuera de rubik-share: 404 · subir de carpeta: 404 · con parámetros: 404 · con fragmento: 404 · no es HTML: 404 · no es una URL: 404 · lecturas: 0"
 },
 {
  "lesson": "L2",
  "id": "ver-usuario",
  "title": "El visor admite una URL con usuario y clave (retirar la rechaza); el fetch real de Node se niega a pedirla",
  "verdict": "hallazgo",
  "severity": "informativa",
  "holds": true,
  "observed": "respuesta 502: la regla de view.js no es la misma que la de unshare.js (ownFile); hoy no tiene efecto porque la lectura falla antes de salir.",
  "fix": "Rechazar usuario y clave en view.js igual que ownFile en unshare.js: una línea, sin cambio visible."
 },
 {
  "lesson": "L2",
  "id": "ver-caducado",
  "title": "Un enlace caducado responde 410 antes de leer el almacén; sin almacén configurado, 503; solo GET",
  "verdict": "protegido",
  "severity": null,
  "holds": true,
  "observed": "caducado 410 · POST 405 · sin configurar 503 · lecturas: 0"
 },
 {
  "lesson": "L2",
  "id": "escritura-y-lista-con-codigo",
  "title": "Listar, retirar y publicar no se pueden hacer sin código: ni una llamada al almacén",
  "verdict": "protegido",
  "severity": null,
  "holds": true,
  "observed": "listar 401 token · GET 405 method · retirar 401 token · publicar 401 token"
 },
 {
  "lesson": "L2",
  "id": "retirar-solo-lo-propio",
  "title": "Retirar solo nombra archivos propios: ni usuario, ni puerto, ni otro almacén, ni una lista disfrazada",
  "verdict": "protegido",
  "severity": null,
  "holds": true,
  "observed": "propia · rechazada · rechazada · rechazada · rechazada · propia"
 },
 {
  "lesson": "L3",
  "id": "sin-ip",
  "title": "Ningún límite se apoya en la IP que dice el cliente (x-forwarded-for, x-real-ip): no se puede esquivar cambiándola",
  "verdict": "protegido",
  "severity": null,
  "holds": true,
  "observed": "13 funciones revisadas; usan la IP: ninguna"
 },
 {
  "lesson": "L3",
  "id": "beta-por-codigo",
  "title": "En la beta, cada probador se identifica por su código (resumen SHA-256), no por su red",
  "verdict": "protegido",
  "severity": null,
  "holds": true,
  "observed": "código propio → ana · otro código → nadie · código corto → nadie"
 },
 {
  "lesson": "L3",
  "id": "render-por-instancia",
  "title": "Los topes horarios del render IA son de cada instancia de la función: dos instancias permiten el doble",
  "verdict": "hallazgo",
  "severity": "media",
  "holds": true,
  "observed": "tope 10/h; dos instancias han reservado 20. Lo que de verdad acota el gasto es el tope global con libro de gasto (globalQuota), cuando está configurado.",
  "fix": "Exigir el tope global con libro de gasto (globalQuota) para activar el render: el tope por instancia es solo un freno local."
 },
 {
  "lesson": "L3",
  "id": "render-bloqueo-comun",
  "title": "20 códigos falsos en una hora bloquean también a quien tiene el código bueno (en esa instancia)",
  "verdict": "hallazgo",
  "severity": "media",
  "holds": true,
  "observed": "con el código bueno: antes 400 · tras 20 intentos falsos 429. Frena la fuerza bruta, pero cualquiera puede dejar sin render a todos durante una hora.",
  "fix": "Contar los fallos por cliente con la IP que fija Vercel (la sobrescribe; el cliente no la elige), no en un contador común, y exigir un código aleatorio largo (32 o más caracteres) que haga inviable adivinarlo."
 },
 {
  "lesson": "L6",
  "id": "url-enlazadas",
  "title": "Las dos URL que hoy se convierten en enlace se validan antes: la licencia de la ortofoto (http/https, también en un JSON editado a mano) y la del catálogo de superficies (solo su origen exacto)",
  "verdict": "protegido",
  "severity": null,
  "holds": true,
  "observed": "ortofoto: https aceptada · javascript: rechazada · data: rechazada — superficies: la suya aceptada · javascript: rechazada · otro sitio rechazada"
 },
 {
  "lesson": "L6",
  "id": "url-ubicacion",
  "title": "La URL de fuente de la ubicación admite cualquier texto (javascript:, data:, file:), a diferencia de la licencia de la ortofoto; hoy no se enlaza en ninguna pantalla",
  "verdict": "hallazgo",
  "severity": "baja",
  "holds": true,
  "observed": "https aceptada · javascript: aceptada · data: aceptada · file: aceptada",
  "fix": "Validar sourceUrl de la ubicación como http(s) en el contrato, igual que la licencia de la ortofoto."
 },
 {
  "lesson": "L6",
  "id": "url-vigilancia",
  "title": "Solo esas dos pantallas convierten una URL de datos en enlace; ninguna usa la de la ubicación",
  "verdict": "protegido",
  "severity": null,
  "holds": true,
  "observed": "js/surface-ui.js:licenseUrl · js/territory-ui.js:license.url"
 }
];
