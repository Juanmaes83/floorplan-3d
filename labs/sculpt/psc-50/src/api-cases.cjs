/* SCULPT PSC-50 · Lecciones de seguridad del donante convertidas en casos contra el código REAL de RUBIK (solo lectura).
 * Principio tomado de pascalorg/editor@297a880 (MIT): apps/editor/proxy.ts (+ lib/self-host-auth.ts: «la cabecera Host
 * la elige el cliente»), app/api/artifacts (lecturas anónimas con presupuesto), packages/core/src/schema/asset-url.ts
 * (lista blanca de esquemas en las URL del proyecto) y packages/viewer/src/lib/gltf-nested-urls.ts (URL anidadas en glTF).
 * Cada caso llama a los manejadores de api/ de RUBIK con una petición simulada, un entorno inventado y un fetch espía:
 * ninguna red, ningún secreto real, ningún despliegue. Nada de api/ se modifica.
 * Veredictos:
 *   · protegido   — RUBIK ya se defiende y el caso lo demuestra;
 *   · hallazgo    — el caso muestra un comportamiento a decidir (con su gravedad);
 *   · plataforma  — depende de cómo Vercel trate la cabecera; documentado por Vercel, no comprobable aquí sin desplegar.
 * Los casos del cargador de modelos (lecciones 4 y 5) necesitan el navegador: están en asset-cases.mjs. */
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../../../..');
const req = p => require(path.join(ROOT, p));
const ShareAuth = req('api/_share-auth.js'), Share = req('api/share.js'), View = req('api/view.js'), Unshare = req('api/unshare.js');
const Publications = req('api/publications.js'), Render = req('api/render.js'), Assistant = req('api/assistant.js'), Photo = req('api/photo-reform.js');
const Beta = req('api/_beta-controls.js'), Expiry = req('js/share-expiry-core.js'), Core = req('js/project-core.js');

// ---------- petición y respuesta simuladas; fetch espía ----------
const HOST = 'rubik.example', SITE = `https://${HOST}`;
const SHARE = 's'.repeat(40), RENDER = 'r'.repeat(40), BLOB = 'vercel_blob_rw_abc123_xyz';
const STORE = View.storeHost(BLOB);
function request({method = 'POST', headers = {}, url = '/', body} = {}) {
  const h = {host: HOST}; for (const [k, v] of Object.entries(headers)) { if (v === undefined) delete h[k.toLowerCase()]; else h[k.toLowerCase()] = v; }
  return {method, headers: h, url, body, async *[Symbol.asyncIterator]() { if (body !== undefined) yield Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)); }};
}
function response() { const r = {statusCode: 200, headers: {}, body: '', setHeader(k, v) { this.headers[k.toLowerCase()] = String(v); }, end(b) { this.body = b === undefined ? '' : String(b); }};
  return r; }
function spy(reply = () => ({ok: true, status: 200, async text() { return '<!doctype html><html lang="es"><body>ok</body></html>'; }, async json() { return {}; }})) {
  // Como el fetch real de Node (undici): una URL con usuario o clave no se puede ni construir.
  const calls = []; const f = async (url, init) => { calls.push(String(url)); new Request(String(url)); return reply(url, init); }; f.calls = calls; return f;
}
const json = r => { try { return JSON.parse(r.body); } catch { return null; } };
const T0 = Date.parse('2026-12-22T10:00:00Z');
const pub = {id: 'a'.repeat(24), expiresAt: Expiry.expiresFrom(T0, 30)};
const PAGE = `https://${STORE}/${Expiry.pathname('vivienda', pub, 'html')}`;

// ---------- la regla de mismo origen, en sus cuatro copias ----------
// Para render y assistant no se exporta la función: se observa en el manejador (403 «origin» = rechazada).
const renderEnv = {RUBIK_RENDER_ENABLED: '1', OPENAI_API_KEY: 'k-prueba', RUBIK_RENDER_TOKEN: RENDER};
const SAME_SITE = {
  '_share-auth': async headers => ShareAuth.sameSite(request({headers})),
  'photo-reform': async headers => Photo.sameSite(request({headers})),
  render: async headers => { const res = response(); await Render.handler(request({headers}), res, {env: renderEnv, meter: Render.createMeter(), fetchImpl: spy(), log() {}}); return !(res.statusCode === 403 && json(res)?.error === 'origin'); },
  assistant: async headers => { const res = response(); await Assistant.handler(request({headers}), res, {env: {}, log() {}, fetch: spy()}); return !(res.statusCode === 403 && json(res)?.error === 'origin'); }
};
const ORIGIN_CASES = [
  {id: 'sin-origin', title: 'Sin cabecera Origin (servidor a servidor)', headers: {}, expect: true},
  {id: 'mismo-sitio', title: 'Origin del propio sitio', headers: {origin: SITE}, expect: true},
  {id: 'otro-sitio', title: 'Origin de otro sitio', headers: {origin: 'https://evil.example'}, expect: false},
  {id: 'origin-null', title: 'Origin «null» (documento aislado)', headers: {origin: 'null'}, expect: false},
  {id: 'origin-roto', title: 'Origin mal formado', headers: {origin: 'no es una url'}, expect: false},
  {id: 'otro-esquema', title: 'Origin del mismo host por http', headers: {origin: `http://${HOST}`}, expect: true},
  {id: 'forwarded-falso', title: 'Otro sitio que además falsifica x-forwarded-host', headers: {origin: 'https://evil.example', 'x-forwarded-host': 'evil.example'}, expect: true},
  {id: 'fetch-site-cruzado', title: 'Sin Origin pero el navegador dice Sec-Fetch-Site: cross-site', headers: {'sec-fetch-site': 'cross-site'}, expect: null}
];

// Qué haría falta para cerrar cada hallazgo (propuesta; nada se aplica desde este laboratorio).
const FIX = {
  'origen-esquema': 'Comparar el origen completo (esquema + host), no solo el host: en producción el sitio solo se sirve por https.',
  'origen-copias': 'Una sola regla compartida (api/_same-site.js) para las cuatro funciones, con Sec-Fetch-Site incluido.',
  'ver-usuario': 'Rechazar usuario y clave en view.js igual que ownFile en unshare.js: una línea, sin cambio visible.',
  'render-por-instancia': 'Exigir el tope global con libro de gasto (globalQuota) para activar el render: el tope por instancia es solo un freno local.',
  'render-bloqueo-comun': 'Contar los fallos por cliente con la IP que fija Vercel (la sobrescribe; el cliente no la elige), no en un contador común, y exigir un código aleatorio largo (32 o más caracteres) que haga inviable adivinarlo.',
  'url-ubicacion': 'Validar sourceUrl de la ubicación como http(s) en el contrato, igual que la licencia de la ortofoto.'
};

async function cases() {
  const out = [];
  const add = (lesson, id, title, verdict, holds, observed, severity = null) => out.push({lesson, id, title, verdict, severity, holds: !!holds, observed, ...(FIX[id] ? {fix: FIX[id]} : {})});

  // ===== L1 · La cabecera Host (y sus primas) no prueba nada =====
  const table = {};
  for (const c of ORIGIN_CASES) { table[c.id] = {}; for (const [name, f] of Object.entries(SAME_SITE)) table[c.id][name] = await f(c.headers); }
  const names = Object.keys(SAME_SITE);
  for (const c of ORIGIN_CASES.filter(x => x.expect !== null && !['otro-esquema', 'forwarded-falso'].includes(x.id))) {
    const got = names.map(n => table[c.id][n]);
    add('L1', `origen-${c.id}`, `${c.title}: ${c.expect ? 'se admite' : 'se rechaza'} en las cuatro funciones`, 'protegido', got.every(v => v === c.expect), names.map((n, i) => `${n}: ${got[i] ? 'admite' : 'rechaza'}`).join(' · '));
  }
  {
    const got = names.map(n => table['otro-esquema'][n]);
    add('L1', 'origen-esquema', 'La regla compara el host, no el esquema: un Origin http:// del mismo host se admite', 'hallazgo', got.every(v => v === true), names.map((n, i) => `${n}: ${got[i] ? 'admite' : 'rechaza'}`).join(' · '), 'baja');
  }
  {
    const got = names.map(n => table['forwarded-falso'][n]);
    add('L1', 'origen-forwarded', 'La regla confía primero en x-forwarded-host: si alguien pudiera escribirla, pasaría por el propio sitio', 'plataforma', got.every(v => v === true),
      `${names.map((n, i) => `${n}: ${got[i] ? 'admite' : 'rechaza'}`).join(' · ')}. Vercel documenta que x-forwarded-host es idéntica a host (vercel.com/docs/headers/request-headers): fuera de Vercel o tras otro proxy no está garantizado.`);
  }
  {
    const got = names.map(n => table['fetch-site-cruzado'][n]);
    const photoOnly = got.join() === names.map(n => n !== 'photo-reform').join();
    add('L1', 'origen-copias', 'La misma regla está copiada en cuatro funciones y no es igual: solo photo-reform mira Sec-Fetch-Site', 'hallazgo', photoOnly, names.map((n, i) => `${n}: ${got[i] ? 'admite' : 'rechaza'}`).join(' · '), 'baja');
  }
  {
    const env = {BLOB_READ_WRITE_TOKEN: BLOB, RUBIK_SHARE_TOKEN: SHARE, RUBIK_RENDER_TOKEN: RENDER}, f = spy();
    const run = async (headers, e = env) => { const res = response(); await Share.handler(request({headers: {'x-rubik-share-kind': 'html', ...headers}, body: '<!doctype html>x'}), res, {env: e, fetchImpl: f, now: () => T0}); return `${res.statusCode} ${json(res)?.error || 'ok'}`; };
    const r = [await run({origin: 'https://evil.example', 'x-rubik-share-token': SHARE}), await run({}), await run({'x-rubik-share-token': RENDER}), await run({'x-rubik-render-token': SHARE}),
      await run({'x-rubik-share-token': SHARE}, {...env, RUBIK_RENDER_TOKEN: SHARE}), await run({'x-rubik-share-token': 'corto'}, {...env, RUBIK_SHARE_TOKEN: 'corto'})];
    add('L1', 'publicar-codigo', 'Publicar exige su propio código aunque el origen pase: otro sitio, sin código, con el código del render o mal configurado', 'protegido',
      r.join('|') === '403 origin|401 token|401 token|401 token|503 misconfigured|503 misconfigured' && !f.calls.length, `${r.join(' · ')} · llamadas al almacén: ${f.calls.length}`);
  }

  // ===== L2 · Lecturas anónimas: lo que se puede leer sin código está acotado =====
  {
    const f = spy(), env = {BLOB_READ_WRITE_TOKEN: BLOB};
    const view = async (u, e = env, method = 'GET', t = T0) => { const res = response(); await View.handler(request({method, url: '/api/view?f=' + encodeURIComponent(u)}), res, {env: e, fetchImpl: f, now: () => t}); return res; };
    const ok = await view(PAGE);
    const csp = ok.headers['content-security-policy'] || '';
    add('L2', 'ver-cabeceras', 'Una página publicada se sirve aislada: CSP con sandbox sin allow-same-origin, nosniff, no-store, noindex y sin Referer', 'protegido',
      ok.statusCode === 200 && /sandbox allow-scripts allow-downloads$/.test(csp) && !/allow-same-origin/.test(csp) && /frame-ancestors 'none'/.test(csp) && ok.headers['x-content-type-options'] === 'nosniff' && ok.headers['cache-control'] === 'no-store' && /noindex/.test(ok.headers['x-robots-tag'] || '') && ok.headers['referrer-policy'] === 'no-referrer' && f.calls.length === 1 && f.calls[0] === PAGE,
      `${ok.statusCode} · lee exactamente la URL pedida (${f.calls.length} lectura)`);
    f.calls.length = 0;
    const bad = [['otro almacén', PAGE.replace(STORE, 'otro.public.blob.vercel-storage.com')], ['http', PAGE.replace('https:', 'http:')], ['fuera de rubik-share', `https://${STORE}/privado/x.html`],
      ['subir de carpeta', `https://${STORE}/rubik-share/../privado/x.html`], ['con parámetros', PAGE + '?a=1'], ['con fragmento', PAGE + '#x'], ['no es HTML', PAGE.replace('.html', '.json')], ['no es una URL', 'javascript:alert(1)']];
    const got = []; for (const [n, u] of bad) got.push(`${n}: ${(await view(u)).statusCode}`);
    add('L2', 'ver-solo-lo-publicado', 'El visor anónimo no es un proxy: solo abre páginas de su almacén, en rubik-share/, .html, sin parámetros', 'protegido',
      got.every(g => /: 404$/.test(g)) && !f.calls.length, `${got.join(' · ')} · lecturas: ${f.calls.length}`);
    const cred = await view(PAGE.replace('https://', 'https://u:p@'));
    add('L2', 'ver-usuario', 'El visor admite una URL con usuario y clave (retirar la rechaza); el fetch real de Node se niega a pedirla', 'hallazgo', cred.statusCode === 502 && f.calls.length === 1 && /^https:\/\/u:p@/.test(f.calls[0]),
      `respuesta ${cred.statusCode}: la regla de view.js no es la misma que la de unshare.js (ownFile); hoy no tiene efecto porque la lectura falla antes de salir.`, 'informativa');
    f.calls.length = 0;
    const exp = await view(PAGE, env, 'GET', T0 + 40 * 864e5), post = await view(PAGE, env, 'POST'), off = await view(PAGE, {});
    add('L2', 'ver-caducado', 'Un enlace caducado responde 410 antes de leer el almacén; sin almacén configurado, 503; solo GET', 'protegido',
      exp.statusCode === 410 && post.statusCode === 405 && off.statusCode === 503 && !f.calls.length, `caducado ${exp.statusCode} · POST ${post.statusCode} · sin configurar ${off.statusCode} · lecturas: ${f.calls.length}`);
  }
  {
    const f = spy(), env = {BLOB_READ_WRITE_TOKEN: BLOB, RUBIK_SHARE_TOKEN: SHARE};
    const call = async (h, m, headers, body) => { const res = response(); await h(request({method: m, headers: {'content-type': 'application/json', ...headers}, body}), res, {env, fetchImpl: f, now: () => T0}); return `${res.statusCode} ${json(res)?.error || 'ok'}`; };
    const r = [await call(Publications.handler, 'POST', {}, {action: 'list'}), await call(Publications.handler, 'GET', {}, undefined), await call(Unshare.handler, 'POST', {}, {urls: [PAGE]}), await call(Share.handler, 'POST', {'x-rubik-share-kind': 'html'}, '<!doctype html>x')];
    add('L2', 'escritura-y-lista-con-codigo', 'Listar, retirar y publicar no se pueden hacer sin código: ni una llamada al almacén', 'protegido', r.join('|') === '401 token|405 method|401 token|401 token' && !f.calls.length, `listar ${r[0]} · GET ${r[1]} · retirar ${r[2]} · publicar ${r[3]}`);
    const own = [PAGE, PAGE.replace('https://', 'https://u:p@'), PAGE.replace(STORE, STORE + ':8443'), PAGE.replace(STORE, 'otro.public.blob.vercel-storage.com'), [PAGE], PAGE + '?'].map(u => Unshare.ownFile(u, STORE));
    add('L2', 'retirar-solo-lo-propio', 'Retirar solo nombra archivos propios: ni usuario, ni puerto, ni otro almacén, ni una lista disfrazada', 'protegido', own[0] === PAGE && own.slice(1, 5).every(x => x === null) && own[5] === PAGE, own.map(x => x === null ? 'rechazada' : 'propia').join(' · '));
  }

  // ===== L3 · Límites detrás de un proxy =====
  {
    const files = fs.readdirSync(path.join(ROOT, 'api')).filter(f => f.endsWith('.js'));
    const ipKeyed = files.filter(f => /x-forwarded-for|x-real-ip|x-vercel-forwarded-for|remoteAddress|socket\.remote/.test(fs.readFileSync(path.join(ROOT, 'api', f), 'utf8')));
    add('L3', 'sin-ip', 'Ningún límite se apoya en la IP que dice el cliente (x-forwarded-for, x-real-ip): no se puede esquivar cambiándola', 'protegido', ipKeyed.length === 0, `${files.length} funciones revisadas; usan la IP: ${ipKeyed.length ? ipKeyed.join(', ') : 'ninguna'}`);
    const code = 'c'.repeat(40), digest = require('crypto').createHash('sha256').update(code).digest('hex');
    const beta = {testers: [['ana', digest]]};
    add('L3', 'beta-por-codigo', 'En la beta, cada probador se identifica por su código (resumen SHA-256), no por su red', 'protegido', Beta.identity(beta, code) === 'ana' && Beta.identity(beta, 'd'.repeat(40)) === null && Beta.identity(beta, 'corto') === null, 'código propio → ana · otro código → nadie · código corto → nadie');
  }
  {
    const lim = Render.limits({}), a = Render.createMeter(), b = Render.createMeter(); let n = 0;
    for (let i = 0; i < lim.perHour + 5; i++) { if (a.reserve(T0, lim).ok) n++; if (b.reserve(T0, lim).ok) n++; }
    add('L3', 'render-por-instancia', 'Los topes horarios del render IA son de cada instancia de la función: dos instancias permiten el doble', 'hallazgo', n === 2 * lim.perHour,
      `tope ${lim.perHour}/h; dos instancias han reservado ${n}. Lo que de verdad acota el gasto es el tope global con libro de gasto (globalQuota), cuando está configurado.`, 'media');
  }
  {
    const meter = Render.createMeter(), lim = Render.limits({}), log = () => {};
    const call = async token => { const res = response(); await Render.handler(request({headers: {origin: SITE, 'x-rubik-render-token': token}, body: {}}), res, {env: renderEnv, meter, now: () => T0, fetchImpl: spy(), log}); return res.statusCode; };
    const before = await call(RENDER); for (let i = 0; i < lim.tokenFailsPerHour; i++) await call('x'.repeat(40)); const after = await call(RENDER);
    add('L3', 'render-bloqueo-comun', `${lim.tokenFailsPerHour} códigos falsos en una hora bloquean también a quien tiene el código bueno (en esa instancia)`, 'hallazgo', before !== 429 && after === 429,
      `con el código bueno: antes ${before} · tras ${lim.tokenFailsPerHour} intentos falsos ${after}. Frena la fuerza bruta, pero cualquiera puede dejar sin render a todos durante una hora.`, 'media');
  }

  // ===== L6 · URL dentro de los datos (la lista blanca de esquemas del donante, asset-url.ts) =====
  {
    const Parcel = req('js/parcel-core.js'), Ortho = req('js/orthophoto-core.js'), Pnoa = req('js/pnoa-orthophoto-provider.js');
    const parcel = Parcel.normalizeParcel({reference: '0000000XX0000X0001XX', sourceCrs: 'EPSG:25830', sourceGeometry: {type: 'MultiPolygon', polygons: [{rings: [[[500000, 4500000], [500025, 4500000], [500025, 4500010], [500000, 4500010]]]}]}, source: {providerId: 'fixture', type: 'derived'}});
    const meta = () => { const {targetResolutionM, ...q} = Ortho.requestFromParcel(parcel); return {...q, requestedResolutionM: targetResolutionM, sourcePolicy: 'latest-available', mediaType: 'image/jpeg', source: {providerId: Pnoa.provider.id, type: 'official-source', sourceName: 'Sintético', sourceUrl: Pnoa.ENDPOINT, retrievedAt: '2026-10-28T10:00:00Z', attribution: 'Prueba', license: {status: 'verified', name: 'Prueba', url: 'https://example.org/licencia'}}}; };
    const base = Core.setSite(Core.initial(), {parcel: {...parcel, source: {providerId: 'fixture', type: 'derived'}}, orthophoto: meta()});
    const orthoAccepts = u => { const q = Core.clone(base); q.site.orthophoto.source.license.url = u; try { Core.validate(q, {strict: true}); Core.prepare(JSON.stringify(q)); return true; } catch { return false; } };
    const o = ['https://example.org/l', 'javascript:alert(1)', 'data:text/html,x'].map(orthoAccepts);
    const cat = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/materials/catalog.json'), 'utf8')), Surf = req('js/surface-catalog.js');
    const surfAccepts = u => { const c = JSON.parse(JSON.stringify(cat)); c.entries[0].source.licenseUrl = u; try { Surf.validate(c); return true; } catch { return false; } };
    const s = [cat.entries[0].source.licenseUrl, 'javascript:alert(1)', 'https://evil.example/license.json'].map(surfAccepts);
    add('L6', 'url-enlazadas', 'Las dos URL que hoy se convierten en enlace se validan antes: la licencia de la ortofoto (http/https, también en un JSON editado a mano) y la del catálogo de superficies (solo su origen exacto)', 'protegido',
      o.join() === 'true,false,false' && s.join() === 'true,false,false', `ortofoto: https ${o[0] ? 'aceptada' : 'rechazada'} · javascript: ${o[1] ? 'aceptada' : 'rechazada'} · data: ${o[2] ? 'aceptada' : 'rechazada'} — superficies: la suya ${s[0] ? 'aceptada' : 'rechazada'} · javascript: ${s[1] ? 'aceptada' : 'rechazada'} · otro sitio ${s[2] ? 'aceptada' : 'rechazada'}`);
    const p = Core.raiseVersion(Core.initial(), '1.7.0'); const loc = u => ({latitude: 40.1, longitude: -3.7, timeZone: 'Europe/Madrid', source: {providerId: 'manual', type: 'user-entered', sourceUrl: u}});
    const accepts = u => { const q = Core.clone(p); q.site = {location: loc(u)}; try { Core.validate(q, {strict: true}); return true; } catch { return false; } };
    const r = ['https://example.org/fuente', 'javascript:alert(1)', 'data:text/html,x', 'file:///etc/passwd'].map(accepts);
    add('L6', 'url-ubicacion', 'La URL de fuente de la ubicación admite cualquier texto (javascript:, data:, file:), a diferencia de la licencia de la ortofoto; hoy no se enlaza en ninguna pantalla', 'hallazgo', r.every(Boolean), `https ${r[0] ? 'aceptada' : 'rechazada'} · javascript: ${r[1] ? 'aceptada' : 'rechazada'} · data: ${r[2] ? 'aceptada' : 'rechazada'} · file: ${r[3] ? 'aceptada' : 'rechazada'}`, 'baja');
    // Vigilancia: la lista exacta de sitios donde una URL de datos se convierte en enlace o imagen. Uno nuevo hace fallar la prueba.
    const re = /(href|src)\s*[=:]\s*[^;\n]{0,80}(sourceUrl|licenseUrl|license\??\.url)/g, found = [];
    for (const f of [...fs.readdirSync(path.join(ROOT, 'js')).filter(f => /\.(m?js)$/.test(f)).map(f => 'js/' + f), 'index.html']) { const txt = fs.readFileSync(path.join(ROOT, f), 'utf8'); let m; while ((m = re.exec(txt))) found.push(`${f}:${m[2]}`); }
    add('L6', 'url-vigilancia', 'Solo esas dos pantallas convierten una URL de datos en enlace; ninguna usa la de la ubicación', 'protegido', found.sort().join() === 'js/surface-ui.js:licenseUrl,js/territory-ui.js:.url' || found.sort().join() === 'js/surface-ui.js:licenseUrl,js/territory-ui.js:license.url', found.join(' · '));
  }
  return out;
}
module.exports = {cases, ORIGIN_CASES, HOST};
