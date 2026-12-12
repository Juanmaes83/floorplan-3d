/* «Generar y entregar la película desde RUBIK» · P12 (Entregar → Películas del proyecto → Elegir efecto).
 *
 * Solo actúa si hay un proveedor de rodaje (window.RubikPeliculaProveedor). Hoy el único es el SIMULADO
 * (js/pelicula-proveedor-simulado.js), que se anuncia en la ficha y en la película. Sin proveedor, P12 queda como antes:
 * «Preparar el render en Blender…» sigue siendo la acción principal.
 *
 * Con proveedor:
 *  - «Generar película» es la acción principal del efecto; «Preparar el render en Blender…» pasa a acción técnica.
 *  - El trabajo guarda proyecto, entrada, revisión, efecto, perfil y entorno (FloorPlanPeliculaGenerar.createJob) y se sigue
 *    consultando aunque se recargue, se cierre la pestaña o se abra otro proyecto: la película queda en el proyecto que la pidió.
 *  - Estados de Entregar: Se prepara (en cola, rodando, comprobando) · Listo · Interrumpido · Requiere.
 *  - Al terminar, RUBIK descarga el archivo y lee su cabecera real (códec, 2560 × 1440, duración, fps) antes de darlo por listo.
 *  - Ver película: reproducir, Descargar MP4 (el original, a plena resolución) y Añadir a la entrega del cliente (P7). P7 lo
 *    publica por el enlace actual si cabe en 4 MiB; si no, lo dice y no publica la película (requiere subida directa).
 * API: window.RubikPeliculaGenerar.{mountActions, mountCard, open, jobs, forDelivery, poll}. */
(function () {
  'use strict';
  const G = window.FloorPlanPeliculaGenerar, E = window.FloorPlanPeliculaEfectos; if (!G || !E) return;
  const L = () => { try { return typeof LANG === 'string' ? LANG : 'es'; } catch { return 'es'; } };
  const tx = (es, en) => (L() === 'en' ? en : es);
  const T = o => (o && (L() === 'en' ? o.en : o.es)) || '';
  const el = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; parent?.append(n); return n; };
  const btn = (id, text, parent, fn, primary) => { const b = el('button', 'btn' + (primary ? ' primary' : ''), parent, text); b.type = 'button'; if (id) b.id = id; b.onclick = fn; return b; };
  const provider = () => window.RubikPeliculaProveedor || null;
  const store = () => { try { return window.localStorage; } catch { return null; } };
  const app = () => window.FloorPlanApp || {};
  const mb = n => (n / 1048576).toFixed(1).replace('.', L() === 'en' ? '.' : ',') + ' MB';
  const identity = () => { const a = app(); let rev = null; try { rev = window.FloorPlanGuide?.revision?.(a.project); } catch { }
    return { projectId: a.project?.id || null, entryId: a.entryId ?? null, fingerprint: G.fingerprint(rev), revision: rev }; };
  const projectName = () => { const ex = document.getElementById('guideBar')?.getAttribute('data-project-kind') === 'example';
    if (ex) return tx('Proyecto de ejemplo', 'Example project'); const n = String(app().project?.name || ''); return (typeof nm === 'function' ? nm(n) : n) || tx('Proyecto', 'Project'); };

  let jobs = []; const blobs = new Map(); // id → Blob del MP4 ya comprobado (memoria de esta pestaña)
  const load = () => { jobs = G.readJobs(store()); };
  const save = () => G.writeJobs(store(), jobs);
  const put = j => { jobs = G.upsert(jobs, j); save(); return j; };
  const byId = id => jobs.find(j => j.id === id) || null;
  const mine = () => { const i = identity(); return i.projectId ? G.forProject(jobs, i.projectId) : []; };
  const latest = effect => mine().filter(j => !effect || j.effect === effect).at(-1) || null;

  // ---- estados visibles (mismo lenguaje que Entregar) ----
  const STATE = { 'se-prepara': ['Se prepara', 'Being prepared'], listo: ['Listo', 'Ready'], interrumpido: ['Interrumpido', 'Interrupted'], requiere: ['Requiere', 'Needs'] };
  const PHASE = { 'en-cola': ['en cola', 'queued'], rodando: ['rodando', 'rendering'], comprobando: ['comprobando el archivo', 'checking the file'] };
  const PROBLEM = p => { const [k, v] = String(p).split(':');
    return k === 'resolucion' ? tx('resolución ', 'resolution ') + v.replace('x', ' × ') + tx(' (se pide 2560 × 1440)', ' (2560 × 1440 required)')
      : k === 'codec' ? tx('códec ', 'codec ') + v + tx(' (se pide H.264)', ' (H.264 required)')
      : k === 'duracion' ? tx('duración ', 'duration ') + v + tx(' s (se piden más de 20 s)', ' s (more than 20 s required)')
      : k === 'fps' ? v + tx(' fps (se piden 24)', ' fps (24 required)') : p; };
  function stateText(j) {
    const s = STATE[j.state], head = tx(s[0], s[1]);
    if (j.state === 'se-prepara') return head + ' · ' + tx(...PHASE[j.phase || 'en-cola']) + (j.phase === 'rodando' ? ' · ' + Math.round(j.progress * 100) + ' %' : '');
    if (j.state === 'listo') return head + ' · ' + tx('película comprobada', 'film checked');
    if (j.state === 'requiere') return head + ' · ' + (j.problems || []).map(PROBLEM).join(' · ');
    return head + ' · ' + T(G.REASONS[j.reason]);
  }
  const factsText = j => { const i = j.output?.info; if (!i) return '';
    return 'MP4 · H.264' + (i.profile ? ' ' + i.profile : '') + ' · ' + i.width + ' × ' + i.height + ' · ' + String(i.seconds).replace('.', L() === 'en' ? '.' : ',') + ' s · ' + i.fps + ' fps' + (j.output.bytes ? ' · ' + mb(j.output.bytes) : ''); };
  const simNotice = parent => { const p = el('p', 'pelicula-sim', parent, tx('Proveedor simulado: RUBIK devuelve una película de prueba marcada, no el render de tu proyecto. Sirve para comprobar el recorrido.', 'Simulated provider: RUBIK returns a marked test film, not the render of your project. It is used to check the flow.')); p.id = 'peliculaProveedorAviso'; p.setAttribute('role', 'note'); return p; };

  // ---- P12: acciones del efecto (llamado desde pelicula-efectos-ui render) ----
  function mountActions({ dlg, acts, go, script, profile, urban, ready, effect }) {
    const P = provider(); if (!P || !acts) return;
    go.classList.remove('primary'); go.dataset.tool = 'blender';
    const gen = btn('peliculaGenerar', tx('Generar película', 'Generate film'), null, () => start({ effect, script, profile: profile(), urban: urban() }), true);
    acts.append(gen); gen.disabled = !ready; gen.dataset.provider = P.id;
    if (P.simulated) simNotice(dlg).dataset.where = 'efecto';
    const j = latest(effect); if (j) { const p = el('p', 'pelicula-job-line', dlg); p.id = 'peliculaGenerarUltima'; p.dataset.state = j.state;
      p.append(document.createTextNode(tx('Última película de este efecto: ', 'Latest film of this effect: ') + stateText(j) + ' '));
      btn('peliculaGenerarVerUltima', tx('Ver película', 'View film'), p, () => open(j.id)); }
  }
  // ---- P12: estado en la ficha de Entregar ----
  let cardLine = null;
  function mountCard(card) {
    if (!provider() || !card) return;
    cardLine = el('p', 'professional-state pelicula-job-line', card); cardLine.id = 'peliculaGenerarCard'; cardLine.setAttribute('role', 'status'); paintCard();
  }
  function paintCard() {
    if (!cardLine?.isConnected) { cardLine = document.getElementById('peliculaGenerarCard'); if (!cardLine) return; }
    const j = latest(); cardLine.replaceChildren(); cardLine.dataset.state = j ? j.state : 'none'; if (!j) { cardLine.hidden = true; return; }
    cardLine.hidden = false; cardLine.append(document.createTextNode(tx('Película · ', 'Film · ') + T(E.byId(j.effect)?.name) + ' · ' + stateText(j) + ' '));
    btn('peliculaGenerarCardVer', tx('Ver película', 'View film'), cardLine, () => { window.RubikPeliculaEfectos?.open?.(); open(j.id); });
  }

  // ---- generar ----
  async function start({ effect, profile, urban }) {
    const P = provider(); if (!P) return;
    const i = identity(); if (!i.projectId) return;
    let job = G.createJob({ effect, profile, urban, projectId: i.projectId, entryId: i.entryId, provider: P.id, simulated: !!P.simulated,
      revision: { fingerprint: i.fingerprint, updatedAt: app().project?.updatedAt || null, name: projectName(), levels: app().levelContext?.levels || 1 } });
    try { job = G.advance(job, await P.submit(job)); } catch (e) { job = G.interrupt(job, 'proveedor-error', Date.now(), e?.message); }
    put(job); open(job.id); schedule(0);
  }
  async function retry(j) { await start({ effect: j.effect, profile: j.profile, urban: j.urban }); }
  async function cancel(j) { const P = provider(); try { if (P && j.provider.remoteId) await P.cancel(j.provider.remoteId); } catch { } put(G.interrupt(j, 'cancelado')); refresh(j.id); }

  // ---- sondeo: todos los trabajos en curso, sea cual sea el proyecto abierto ----
  let timer = 0, busy = false;
  const schedule = ms => { clearTimeout(timer); timer = setTimeout(poll, ms); };
  async function poll() {
    if (busy) return; busy = true;
    try {
      const P = provider();
      for (const j0 of jobs.filter(j => j.state === 'se-prepara')) {
        let j = j0;
        if (j.phase !== 'comprobando') {
          if (!P || P.id !== j.provider.id) { j = G.interrupt(j, 'sin-proveedor'); }
          else { try { j = G.advance(j, await P.status(j.provider.remoteId)); } catch (e) { j = G.interrupt(j, 'proveedor-error', Date.now(), e?.message); } }
        }
        if (j.state === 'se-prepara' && j.phase === 'comprobando') j = await check(j);
        if (JSON.stringify(j) !== JSON.stringify(j0)) { put(j); refresh(j.id); }
      }
    } finally { busy = false; }
    if (jobs.some(j => j.state === 'se-prepara')) schedule(1000);
  }
  // Descarga el archivo y lee su cabecera real antes de darlo por listo.
  async function check(j) {
    try {
      const r = await fetch(j.output.url, { cache: 'no-store' }); if (!r.ok) throw Error('http ' + r.status);
      const blob = await r.blob(), info = G.inspectMp4(new Uint8Array(await blob.arrayBuffer()));
      const out = G.settle(j, info, blob.size); if (out.state === 'listo') blobs.set(j.id, blob); return out;
    } catch (e) { return G.interrupt(j, 'salida-ilegible', Date.now(), e?.message); }
  }
  async function blobOf(j) { if (blobs.has(j.id)) return blobs.get(j.id); const r = await fetch(j.output.url); if (!r.ok) throw Error('http ' + r.status); const b = await r.blob(); blobs.set(j.id, b); return b; }

  // ---- ver película ----
  let showing = null;
  const dialog = () => document.getElementById('peliculaEfectosDialog');
  function open(id) {
    const j = byId(id); if (!j) return; showing = id;
    let d = dialog(); if (!d) { window.RubikPeliculaEfectos?.open?.(); d = dialog(); } if (!d) return;
    paint(d, j); if (!d.open) d.showModal();
  }
  function refresh(id) { paintCard(); const d = dialog(); if (d?.open && d.dataset.state === 'pelicula' && showing === id) paint(d, byId(id)); window.dispatchEvent(new CustomEvent('rubik-pelicula', { detail: { id } })); }
  function paint(d, j) {
    const v = d.querySelector('#peliculaVideo'); if (v) { v.pause(); }
    const keepVideo = v && d.dataset.job === j.id && j.state === 'listo' ? v : null;
    d.replaceChildren(); d.dataset.state = 'pelicula'; d.dataset.job = j.id; d.dataset.jobState = j.state;
    const head = el('header', 'pelicula-head', d); el('h2', '', head, tx('Película · ', 'Film · ') + T(E.byId(j.effect)?.name)).id = 'peliculaEfectosTitle';
    btn('peliculaEfectosClose', tx('Cerrar', 'Close'), head, () => d.close());
    if (j.provider.simulated) simNotice(d).dataset.where = 'pelicula';
    const pv = j.provenance, when = new Date(j.createdAt).toLocaleString(L() === 'en' ? 'en-GB' : 'es-ES', { dateStyle: 'short', timeStyle: 'short' });
    const prov = el('p', 'pelicula-rev', d, tx('Pedida desde: ', 'Requested from: ') + (pv.name || pv.projectId) + ' · ' + (pv.levels || 1) + tx(' planta(s) · ', ' level(s) · ') + when + ' · ' + j.target.width + ' × ' + j.target.height + ' · ' + tx('entorno ', 'context ') + (j.urban ? tx('urbano', 'urban') : tx('de la parcela', 'of the parcel')));
    prov.id = 'peliculaProcedencia'; prov.dataset.project = pv.projectId; prov.dataset.entry = pv.entryId || ''; prov.dataset.revision = pv.fingerprint || '';
    const current = G.isCurrent(j, identity());
    if (!current) { const p = el('p', 'pelicula-why', d, tx('Esta película es de otro proyecto o de otra revisión. Se conserva con su procedencia; para entregarla, abre ese proyecto o genera una nueva.', 'This film belongs to another project or revision. It is kept with its provenance; to deliver it, open that project or generate a new one.')); p.id = 'peliculaOtraRevision'; }
    const st = el('p', 'pelicula-job-state', d, stateText(j)); st.id = 'peliculaJobEstado'; st.dataset.state = j.state; st.dataset.phase = j.phase || ''; st.setAttribute('role', 'status');
    const acts = el('div', 'pelicula-acts', d);
    btn('peliculaVolver', tx('Volver a los efectos', 'Back to the effects'), acts, () => { showing = null; window.RubikPeliculaEfectos?.open?.(j.effect); });
    if (j.state === 'se-prepara') {
      const bar = el('progress', 'pelicula-progress', null); bar.id = 'peliculaProgreso'; bar.max = 1; bar.value = j.progress || 0; st.after(bar);
      el('p', 'pelicula-cap', d, tx('Puedes seguir trabajando o cerrar esta ventana: la película se prepara en segundo plano y aparece en este proyecto al terminar.', 'You can keep working or close this window: the film is prepared in the background and appears in this project when finished.')).id = 'peliculaSegundoPlano';
      btn('peliculaCancelar', tx('Cancelar rodaje', 'Cancel render'), acts, () => cancel(j));
      btn('peliculaSeguir', tx('Seguir trabajando', 'Keep working'), acts, () => d.close(), true);
      d.append(acts); return;
    }
    if (j.state === 'interrumpido' || j.state === 'requiere') {
      el('p', 'pelicula-cap', d, j.state === 'requiere' ? tx('El archivo recibido no se entrega así. Vuelve a generarla; si se repite, avisa al servicio de rodaje.', 'The file received is not delivered like this. Generate it again; if it happens again, contact the rendering service.')
        : tx('Nada se ha entregado. Puedes volver a generarla con la revisión actual.', 'Nothing was delivered. You can generate it again with the current revision.')).id = 'peliculaComoSeguir';
      if (current && provider()) btn('peliculaReintentar', tx('Volver a generar', 'Generate again'), acts, () => retry(j), true);
      d.append(acts); return;
    }
    // listo
    const video = keepVideo || el('video', 'pelicula-preview');
    if (!keepVideo) { video.id = 'peliculaVideo'; video.controls = true; video.playsInline = true; video.preload = 'metadata'; video.src = blobs.has(j.id) ? URL.createObjectURL(blobs.get(j.id)) : j.output.url; video.setAttribute('aria-label', d.querySelector('h2').textContent); }
    st.after(video);
    const f = el('p', 'pelicula-cap', null, factsText(j)); f.id = 'peliculaFicha'; video.after(f);
    const dl = btn('peliculaDescargar', tx('Descargar MP4', 'Download MP4'), acts, () => download(j, dl));
    if (current) {
      const add = btn('peliculaAEntrega', j.delivery ? tx('En la entrega del cliente ✓', 'In the client delivery ✓') : tx('Añadir a la entrega del cliente', 'Add to the client delivery'), acts, () => toggleDelivery(j), !j.delivery);
      add.setAttribute('aria-pressed', String(!!j.delivery));
      const c = G.deliveryCheck(j.output.bytes), p = el('p', 'pelicula-cap', d); p.id = 'peliculaEntregaEstado'; p.dataset.check = c.ok ? c.route : c.reason;
      p.textContent = !j.delivery ? tx('Al añadirla, P7 la incluye en el enlace para tu cliente. Sigue siendo privada hasta que publiques el enlace.', 'Once added, P7 includes it in the link for your client. It stays private until you publish the link.')
        : c.ok ? tx('Añadida. Se publicará con el enlace de P7 cuando lo confirmes (Entregar → Archivo para tu cliente → Publicar enlace).', 'Added. It will be published with the P7 link when you confirm it (Deliver → Client file → Publish link).')
        : tx('Añadida, pero pesa ', 'Added, but it weighs ') + mb(j.output.bytes) + tx(': el enlace actual admite hasta 4 MB por archivo. Requiere la subida directa al almacén (pendiente de autorización). Mientras tanto, descárgala y envíala.', ': the current link accepts up to 4 MB per file. It needs the direct upload to storage (pending authorisation). Meanwhile, download it and send it.');
    }
    d.append(acts); // las acciones, al final: primero el estado y lo que significa
  }
  async function download(j, b) {
    b.disabled = true; const old = b.textContent; b.textContent = tx('Preparando…', 'Preparing…');
    try { const blob = await blobOf(j), u = URL.createObjectURL(blob), a = el('a', '', document.body); a.href = u; a.download = G.filename(j, j.provenance.name || projectName()); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); b.textContent = tx('MP4 descargado', 'MP4 downloaded'); b.dataset.done = 'true'; }
    catch { b.textContent = old; const p = el('p', 'pelicula-why', b.closest('dialog'), tx('No se pudo descargar la película. Vuelve a intentarlo.', 'The film could not be downloaded. Try again.')); p.id = 'peliculaDescargaError'; }
    finally { b.disabled = false; }
  }
  function toggleDelivery(j) {
    const on = !j.delivery; jobs = jobs.map(x => x.provenance.projectId === j.provenance.projectId ? { ...x, delivery: x.id === j.id ? on : false } : x); save(); refresh(j.id);
  }
  /** Para P7 (js/share-link-ui.js): la película añadida a la entrega de ESTA entrada y revisión, con su comprobación de tamaño. */
  function forDelivery() {
    const i = identity(), j = mine().find(x => x.delivery && x.state === 'listo' && G.isCurrent(x, i)); if (!j) return null;
    return { id: j.id, effect: j.effect, bytes: j.output.bytes, check: G.deliveryCheck(j.output.bytes), simulated: j.provider.simulated, revision: i.revision ?? null, name: T(E.byId(j.effect)?.name), getBlob: () => blobOf(j) };
  }

  load();
  // Recuperación al abrir: lo que el proveedor ya no puede seguir se marca interrumpido; lo demás se vuelve a consultar.
  jobs = G.recover(jobs, { providerId: provider()?.id || null }); save();
  if (jobs.some(j => j.state === 'se-prepara')) schedule(300);
  window.addEventListener('storage', e => { if (e.key === G.STORE_KEY) { load(); paintCard(); } });
  window.RubikPeliculaGenerar = { mountActions, mountCard, open, poll, forDelivery, jobs: () => jobs.map(j => ({ ...j })), provider: () => provider()?.id || null };
})();
