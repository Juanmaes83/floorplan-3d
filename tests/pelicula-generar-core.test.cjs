// «Generar y entregar la película desde RUBIK» · núcleo puro: procedencia, estados, lectura real del MP4 y límite de P7.
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const G = require('../js/pelicula-generar-core.js');
const root = path.resolve(__dirname, '..');
const SIM = fs.readFileSync(path.join(root, 'assets/pelicula/simulado/desde-el-paisaje-simulado-2560x1440.mp4'));
const EJEMPLO = fs.readFileSync(path.join(root, 'assets/delivery/examples/desde-el-paisaje.mp4'));
const base = () => G.createJob({ id: 'pel-1', effect: 'desde-el-paisaje', projectId: 'p-1', entryId: 'e-1', revision: { fingerprint: 'abc', updatedAt: '2026-12-11T10:00:00Z', name: 'Casa', levels: 1 }, provider: 'simulado', simulated: true, now: Date.parse('2026-12-12T00:00:00Z') });

test('objetivo del primer corte: MP4 H.264 2560×1440 a 24 fps y más de 20 s', () => {
  assert.deepEqual({ ...G.TARGET }, { container: 'mp4', codec: 'avc1', codecName: 'H.264', width: 2560, height: 1440, fps: 24, minSeconds: 20 });
  assert.equal(G.P7_LIMIT, 4 * 1024 * 1024);
});

test('el trabajo nace con su procedencia y en «se prepara»', () => {
  const j = base();
  assert.equal(j.state, 'se-prepara'); assert.equal(j.phase, 'en-cola'); assert.equal(j.progress, 0);
  assert.deepEqual(j.provenance, { projectId: 'p-1', entryId: 'e-1', fingerprint: 'abc', updatedAt: '2026-12-11T10:00:00Z', name: 'Casa', levels: 1 });
  assert.deepEqual(j.provider, { id: 'simulado', simulated: true, remoteId: null });
  assert.throws(() => G.createJob({ effect: 'x', provider: 'p' }), /projectId/);
  assert.throws(() => G.createJob({ projectId: 'p', provider: 'p' }), /effect/);
  assert.throws(() => G.createJob({ projectId: 'p', effect: 'x' }), /provider/);
});

test('estados: en cola → rodando (progreso monótono, nunca 100 % antes de terminar) → comprobando → listo', () => {
  let j = G.advance(base(), { state: 'queued', remoteId: 'r-9' });
  assert.equal(j.provider.remoteId, 'r-9'); assert.equal(j.phase, 'en-cola');
  j = G.advance(j, { state: 'running', progress: 0.4 }); assert.equal(j.phase, 'rodando'); assert.equal(j.progress, 0.4);
  j = G.advance(j, { state: 'running', progress: 0.2 }); assert.equal(j.progress, 0.4, 'no retrocede');
  j = G.advance(j, { state: 'running', progress: 7 }); assert.equal(j.progress, 0.99, 'no llega a 100 % sin archivo');
  j = G.advance(j, { state: 'done', output: { url: 'https://x/peli.mp4', simulated: true } });
  assert.equal(j.state, 'se-prepara'); assert.equal(j.phase, 'comprobando'); assert.equal(j.progress, 1);
  const info = G.inspectMp4(SIM);
  j = G.settle(j, info, SIM.length);
  assert.equal(j.state, 'listo'); assert.equal(j.output.bytes, SIM.length); assert.deepEqual(j.problems, []);
  assert.equal(G.advance(j, { state: 'running', progress: 0.5 }).state, 'listo', 'un estado terminado no vuelve atrás');
});

test('interrupciones con motivo y acción: perdido, error, cancelado, salida sin URL', () => {
  assert.equal(G.advance(base(), { state: 'lost' }).reason, 'proveedor-perdido');
  const e = G.advance(base(), { state: 'failed', error: 'gpu' }); assert.equal(e.state, 'interrumpido'); assert.equal(e.reason, 'proveedor-error'); assert.match(e.log.at(-1).msg, /gpu/);
  assert.equal(G.advance(base(), { state: 'cancelled' }).reason, 'cancelado');
  assert.equal(G.advance(base(), { state: 'done', output: {} }).reason, 'salida-ilegible');
  for (const r of Object.keys(G.REASONS)) { assert.ok(G.REASONS[r].es && G.REASONS[r].en, r); }
});

test('recuperar tras recargar: sin el mismo proveedor, el trabajo en curso se interrumpe; con él, sigue', () => {
  const run = G.advance(base(), { state: 'running', progress: 0.3 });
  assert.equal(G.recover([run], { providerId: 'simulado' })[0].state, 'se-prepara');
  const lost = G.recover([run], { providerId: null })[0]; assert.equal(lost.state, 'interrumpido'); assert.equal(lost.reason, 'sin-proveedor');
  assert.equal(G.recover([run], { providerId: 'otro' })[0].reason, 'sin-proveedor');
});

test('lectura real del MP4 simulado: H.264 High 2560×1440, 25 s, 24 fps, índice delante', () => {
  const i = G.inspectMp4(SIM);
  assert.deepEqual({ codec: i.codec, profile: i.profile, width: i.width, height: i.height, seconds: i.seconds, fps: i.fps, frames: i.frames, faststart: i.faststart },
    { codec: 'avc1', profile: 'High', width: 2560, height: 1440, seconds: 25, fps: 24, frames: 600, faststart: true });
  assert.deepEqual(G.validateOutput(i), []);
});

test('el ejemplo de 1280×720 no cumple el objetivo y lo dice', () => {
  const i = G.inspectMp4(EJEMPLO);
  assert.equal(i.width, 1280); assert.equal(i.height, 720);
  assert.deepEqual(G.validateOutput(i), ['resolucion:1280x720']);
  const j = G.settle(G.advance(base(), { state: 'done', output: { url: 'u' } }), i, EJEMPLO.length);
  assert.equal(j.state, 'requiere'); assert.equal(j.reason, 'salida-no-valida'); assert.deepEqual(j.problems, ['resolucion:1280x720']);
});

test('archivos que no son MP4 o están cortados no se dan por buenos', () => {
  assert.equal(G.inspectMp4(new Uint8Array(0)), null);
  assert.equal(G.inspectMp4(Buffer.from('<html>no soy un vídeo</html>')), null);
  assert.equal(G.inspectMp4(SIM.subarray(0, 2000)), null, 'cabecera cortada antes de completar moov');
  const j = G.settle(G.advance(base(), { state: 'done', output: { url: 'u' } }), null, 10);
  assert.equal(j.state, 'interrumpido'); assert.equal(j.reason, 'salida-ilegible');
  assert.deepEqual(G.validateOutput({ codec: 'hvc1', width: 2560, height: 1440, seconds: 12, fps: 30 }), ['codec:hvc1', 'duracion:12', 'fps:30']);
});

test('P7: hasta 4 MiB va por el enlace actual; por encima requiere la subida directa (pendiente de autorización)', () => {
  assert.deepEqual(G.deliveryCheck(SIM.length), { ok: true, route: 'enlace', limit: G.P7_LIMIT });
  assert.deepEqual(G.deliveryCheck(G.P7_LIMIT), { ok: true, route: 'enlace', limit: G.P7_LIMIT });
  assert.deepEqual(G.deliveryCheck(G.P7_LIMIT + 1), { ok: false, reason: 'requiere-subida-directa', limit: G.P7_LIMIT });
  assert.equal(G.deliveryCheck(0).reason, 'sin-tamano');
});

test('procedencia: la película solo es salida actual de su entrada y revisión', () => {
  const j = base();
  assert.equal(G.isCurrent(j, { projectId: 'p-1', entryId: 'e-1', fingerprint: 'abc' }), true);
  assert.equal(G.isCurrent(j, { projectId: 'p-2', entryId: 'e-1', fingerprint: 'abc' }), false, 'otro proyecto');
  assert.equal(G.isCurrent(j, { projectId: 'p-1', entryId: 'e-2', fingerprint: 'abc' }), false, 'otra entrada');
  assert.equal(G.isCurrent(j, { projectId: 'p-1', entryId: 'e-1', fingerprint: 'zzz' }), false, 'otra revisión');
  assert.deepEqual(G.forProject([j, { ...j, id: 'b', provenance: { ...j.provenance, projectId: 'p-2' } }], 'p-1').map(x => x.id), ['pel-1']);
  const big = 'x'.repeat(50000); assert.equal(G.fingerprint(big), G.fingerprint('x'.repeat(50000))); assert.notEqual(G.fingerprint(big), G.fingerprint(big + 'y')); assert.ok(G.fingerprint(big).length < 30); assert.equal(G.fingerprint(null), null);
  assert.equal(G.filename(j, 'Casa Ñandú'), 'rubik-casa-nandu-desde-el-paisaje-2560x1440-simulado.mp4');
});

test('persistencia: lee, escribe, limita y descarta entradas dañadas', () => {
  const mem = new Map(), storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  assert.deepEqual(G.readJobs(storage), []);
  let list = []; for (let n = 0; n < G.MAX_JOBS + 5; n++) list = G.upsert(list, { ...base(), id: 'j' + n });
  assert.equal(list.length, G.MAX_JOBS);
  assert.equal(G.writeJobs(storage, [...list, { v: 1, id: 'roto' }]), true);
  assert.equal(G.readJobs(storage).length, G.MAX_JOBS);
  mem.set(G.STORE_KEY, '{no json'); assert.deepEqual(G.readJobs(storage), []);
  assert.equal(G.writeJobs({ setItem() { throw Error('cuota'); } }, list), false);
});
