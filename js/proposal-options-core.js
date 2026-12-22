/* RUBIK SOTA · ENT-04 · «Opciones de la propuesta» (SCULPT Ferrow, piedra 2: decisión con imagen, partidas y total).
   Núcleo PURO (UMD): window.FloorPlanProposalOptions / module.exports.
   - El profesional marca partidas del presupuesto GUARDADO de la propuesta como opcionales, decide si están incluidas al
     abrir, qué vista preparada acredita cada opción (si existe) y si una opción requiere otra partida.
   - Presupuestar (FloorPlanBudget.calculateBudget) es la ÚNICA autoridad de importes, moneda, IVA y redondeo: cada
     combinación válida de opciones se calcula con él sobre el presupuesto guardado sin las partidas no elegidas. Este
     núcleo no multiplica precios ni redondea importes; solo comprueba que los desgloses cuadran al céntimo.
   - Sin precio, sin cantidad, sin IVA, presupuesto de otra revisión o partida que ya no existe: la opción (o el bloque)
     queda indisponible con su motivo. Nunca se inventa un importe.
   - clientHtml(): HTML autónomo de SOLO LECTURA para el cliente (vista previa aislada y archivo del ZIP). Un script fijo con
     su hash CSP lee los datos congelados; sin red, sin formularios, sin escribir nada fuera de la sesión de consulta. */
(function (root, factory) {
  const node = typeof module === 'object' && module.exports;
  const api = factory(node ? require('./budget-core.js') : root.FloorPlanBudget);
  if (node) module.exports = api; else root.FloorPlanProposalOptions = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Budget) {
  'use strict';
  if (!Budget || !Budget.calculateBudget) throw Error('FloorPlanProposalOptions requiere FloorPlanBudget.');
  const VERSION = 1, MAX = 6, ID = /^[\w:.\-]{1,96}$/, VIEW = /^[\w:.\-]{1,80}$/;
  const CJK = /[　-鿿가-힯＀-￯]/;

  const T = {
    es: { title: 'Opciones de la propuesta', lead: 'Elige qué extras quieres ver con la propuesta. El importe se recalcula al momento con el presupuesto del estudio.',
      base: 'Importe base (propuesta con las opciones iniciales)', net: 'Total sin IVA', tax: r => r === null ? 'IVA (tipos por partida)' : `IVA (${r} %)`, gross: 'Total con IVA',
      add: 'Añades', remove: 'Quitas', includedAtOpen: 'incluida al abrir', notIncludedAtOpen: 'no incluida al abrir',
      breakdown: 'Partidas que cambian con tu selección', noChange: 'Sin cambios respecto a la propuesta tal como se presenta.',
      revision: 'Partidas que explican el cambio frente al estado actual (sin IVA)',
      requires: (n, a) => `Requiere «${n}»${a ? ` (${a})` : ''}: se añade al elegir esta opción.`, requiresBase: n => `Requiere «${n}», ya incluida en la base.`,
      requiredBy: n => `Necesaria para «${n}»: si la quitas, también se quita esa opción.`,
      imgBase: 'Imagen: la propuesta tal como se presenta (opciones iniciales).', imgOption: n => `Imagen preparada para «${n}».`,
      imgOther: 'Imagen: la propuesta con las opciones iniciales. Tu selección no tiene una vista preparada; el importe sí está recalculado.',
      planFallback: 'Planta de la propuesta', simulation: 'Simulación de consulta: no cambia el proyecto, el presupuesto ni la propuesta enviada. Para decidir, contesta al estudio.',
      unavailable: 'No disponible', perLine: 'importe de la partida', option: 'Opción', optionsList: 'Opciones', withView: 'con vista preparada', withoutView: 'sin vista propia',
      reason: { missing: 'La partida ya no está en el presupuesto guardado.', unpriced: 'Sin precio en el presupuesto guardado.', quantity: 'Cantidad incompleta en el presupuesto guardado.',
        tax: 'El presupuesto no define el IVA de esta partida.', 'requires-missing': 'Requiere una partida que no está en el presupuesto.', 'requires-unavailable': n => `Requiere «${n}», que no se puede valorar.`,
        'no-budget': 'No hay un presupuesto guardado de la propuesta.', revision: 'El presupuesto guardado no corresponde a esta revisión de la propuesta.',
        'base-incomplete': n => `Hay ${n} partida(s) sin precio, cantidad o IVA fuera de las opciones: el importe base no se puede calcular.`,
        currency: 'El presupuesto no está en euros.', mismatch: 'Los importes del presupuesto no cuadran: revisa el presupuesto en Presupuestar.', none: 'No hay opciones preparadas.' } },
    en: { title: 'Proposal options', lead: 'Choose which extras you want to see with the proposal. The amount is recalculated at once with the studio budget.',
      base: 'Base amount (proposal with the initial options)', net: 'Total excl. VAT', tax: r => r === null ? 'VAT (per-item rates)' : `VAT (${r} %)`, gross: 'Total incl. VAT',
      add: 'You add', remove: 'You remove', includedAtOpen: 'included at opening', notIncludedAtOpen: 'not included at opening',
      breakdown: 'Line items that change with your selection', noChange: 'No changes from the proposal as presented.',
      revision: 'Line items that explain the change from the current state (excl. VAT)',
      requires: (n, a) => `Requires «${n}»${a ? ` (${a})` : ''}: it is added when you choose this option.`, requiresBase: n => `Requires «${n}», already included in the base.`,
      requiredBy: n => `Needed for «${n}»: if you remove it, that option is removed too.`,
      imgBase: 'Image: the proposal as presented (initial options).', imgOption: n => `Image prepared for «${n}».`,
      imgOther: 'Image: the proposal with the initial options. Your selection has no prepared view; the amount is recalculated.',
      planFallback: 'Plan of the proposal', simulation: 'Simulation for review: it does not change the project, the budget or the proposal sent. To decide, reply to the studio.',
      unavailable: 'Not available', perLine: 'item amount', option: 'Option', optionsList: 'Options', withView: 'with a prepared view', withoutView: 'no view of its own',
      reason: { missing: 'The item is no longer in the saved budget.', unpriced: 'No price in the saved budget.', quantity: 'Incomplete quantity in the saved budget.',
        tax: 'The budget does not define the VAT of this item.', 'requires-missing': 'It requires an item that is not in the budget.', 'requires-unavailable': n => `It requires «${n}», which cannot be priced.`,
        'no-budget': 'There is no saved budget of the proposal.', revision: 'The saved budget does not match this revision of the proposal.',
        'base-incomplete': n => `${n} item(s) outside the options have no price, quantity or VAT: the base amount cannot be calculated.`,
        currency: 'The budget is not in euros.', mismatch: 'The budget amounts do not add up: review the budget in Budget.', none: 'No options prepared.' } } };
  const tr = lang => T[lang] || T.es;
  const num = (v, lang) => { const n = Math.round(v * 100) / 100, s = n.toFixed(Number.isInteger(n) ? 0 : 2); return lang === 'en' ? s : s.replace('.', ','); };
  const eur = (v, lang) => { const n = Math.round(v * 100) / 100, a = Math.abs(n).toFixed(2).split('.'), g = a[0].replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'en' ? ',' : '.');
    return (n < 0 ? '−' : '') + (lang === 'en' ? `€${g}.${a[1]}` : `${g},${a[1]} €`); };
  const signed = (v, lang) => (v > 0 ? '+' : v < 0 ? '' : '±') + eur(v, lang);
  const cents = v => Math.round(Number((v * 100).toPrecision(15)));

  /** Configuración del profesional, normalizada (sin conocer aún el presupuesto). */
  function normalize(raw) {
    const o = raw && typeof raw === 'object' ? raw : {}, seen = new Set(), items = [];
    for (const it of Array.isArray(o.items) ? o.items : []) {
      if (!it || !ID.test(it.itemId || '') || seen.has(it.itemId) || items.length >= MAX) continue; seen.add(it.itemId);
      const requires = [...new Set((Array.isArray(it.requires) ? it.requires : []).filter(x => ID.test(x || '') && x !== it.itemId))].slice(0, MAX);
      items.push({ itemId: it.itemId, initial: it.initial === 'included' ? 'included' : 'excluded', viewId: VIEW.test(it.viewId || '') ? it.viewId : null, requires });
    }
    return { version: VERSION, items, baseViewId: VIEW.test(o.baseViewId || '') ? o.baseViewId : null };
  }

  const usable = line => line && line.subtotalNet !== null && line.taxAmount !== null && line.subtotalGross !== null && !!line.quantity.complete;
  const why = line => !line ? 'missing' : line.unitPrice === null || line.subtotalNet === null ? (line.quantity.complete ? 'unpriced' : 'quantity') : !line.quantity.complete ? 'quantity' : line.taxAmount === null ? 'tax' : null;
  const visible = (s, lang) => { const d = String(s || '').trim(); return d && !CJK.test(d) ? d : (lang === 'en' ? 'Line item' : 'Partida'); };

  /* Modelo de opciones sobre el presupuesto guardado de la propuesta.
     budget: presupuesto (FloorPlanBudget) de la revisión de la propuesta, o null. revisionOk: el comparador confirma que
     corresponde a esa revisión. views: vistas VIGENTES de la propuesta [{id,label,dataUrl}]. */
  function evaluate({ budget = null, options = null, revisionOk = false, views = [], lang = 'es' } = {}) {
    const t = tr(lang), cfg = normalize(options), out = { schema: 'rubik-sota.proposal-options', version: VERSION, lang, config: cfg };
    const stop = (code, extra) => ({ ...out, status: code === 'none' ? 'none' : 'unavailable', code, reason: typeof t.reason[code] === 'function' ? t.reason[code](extra) : t.reason[code], options: [], lines: [] });
    if (!budget) return stop('no-budget');
    let calc; try { calc = Budget.calculateBudget(budget); } catch { return stop('no-budget'); }
    if (calc.currency !== 'EUR') return stop('currency');
    if (!revisionOk) return stop('revision');
    const lineOf = new Map(calc.lines.map(l => [l.id, l]));
    const lines = calc.lines.map(l => ({ itemId: l.id, label: visible(l.description, lang), net: l.subtotalNet, tax: l.taxAmount, gross: l.subtotalGross, taxRatePercent: l.effectiveTaxRatePercent, reason: why(l) }));
    out.lines = lines; out.currency = 'EUR';
    if (!cfg.items.length) return { ...stop('none'), lines };
    const optIds = new Set(cfg.items.map(i => i.itemId)), viewOf = new Map(views.filter(v => v && VIEW.test(v.id || '') && /^data:image\//.test(v.dataUrl || '')).map(v => [v.id, v]));
    // Opciones: disponibilidad propia y de lo que requieren (cierre transitivo).
    const opts = cfg.items.map(i => { const l = lineOf.get(i.itemId); return { ...i, label: l ? visible(l.description, lang) : (lang === 'en' ? 'Missing item' : 'Partida ausente'), line: l || null, own: why(l) }; });
    const byId = new Map(opts.map(o => [o.itemId, o]));
    const state = new Map();
    const check = (o, path = new Set()) => {
      if (state.has(o.itemId)) return state.get(o.itemId);
      if (o.own) { state.set(o.itemId, { code: o.own }); return state.get(o.itemId); }
      if (path.has(o.itemId)) return null; path.add(o.itemId);
      for (const r of o.requires) {
        const l = lineOf.get(r); if (!l) { state.set(o.itemId, { code: 'requires-missing' }); return state.get(o.itemId); }
        const ro = byId.get(r);
        if (ro) { const s = check(ro, path); if (s && s.code) { state.set(o.itemId, { code: 'requires-unavailable', name: ro.label }); return state.get(o.itemId); } }
        else if (!usable(l)) { state.set(o.itemId, { code: 'requires-unavailable', name: visible(l.description, lang) }); return state.get(o.itemId); }
      }
      path.delete(o.itemId); state.set(o.itemId, { code: null }); return state.get(o.itemId);
    };
    for (const o of opts) check(o);
    // Base: todo lo que no es opción debe poder calcularse.
    const bad = lines.filter(l => !optIds.has(l.itemId) && l.reason);
    if (bad.length) return { ...stop('base-incomplete', bad.length), lines };
    const avail = opts.filter(o => !state.get(o.itemId).code), idx = new Map(avail.map((o, i) => [o.itemId, i]));
    // Las partidas opcionales indisponibles nunca entran en ninguna combinación (no se valoran).
    const offAlways = new Set(opts.filter(o => state.get(o.itemId).code).map(o => o.itemId));
    const reqIdx = o => o.requires.filter(r => idx.has(r)).map(r => idx.get(r));
    const closeUp = set => { const s = new Set(set); let grew = true; while (grew) { grew = false; for (const i of [...s]) for (const r of reqIdx(avail[i])) if (!s.has(r)) { s.add(r); grew = true; } } return s; };
    const keyOf = set => avail.map((_, i) => set.has(i) ? '1' : '0').join('');
    const initial = closeUp(new Set(avail.map((o, i) => o.initial === 'included' ? i : -1).filter(i => i >= 0)));
    // Todas las combinaciones válidas (cerradas por dependencias) se calculan con Presupuestar.
    const combos = {};
    for (let m = 0; m < 1 << avail.length; m++) {
      const set = new Set(avail.map((_, i) => i).filter(i => m >> i & 1));
      if (keyOf(closeUp(set)) !== keyOf(set)) continue;
      const drop = new Set([...offAlways, ...avail.filter((_, i) => !set.has(i)).map(o => o.itemId)]);
      const sub = { ...budget, items: budget.items.filter(it => !drop.has(it.id)) };
      let tot; try { tot = Budget.calculateBudget(sub).totals; } catch { return { ...stop('mismatch'), lines }; }
      if (!tot.net.complete || !tot.tax.complete || !tot.gross.complete) return { ...stop('base-incomplete', 1), lines };
      combos[keyOf(set)] = { net: tot.net.amount ?? 0, tax: tot.tax.amount ?? 0, gross: tot.gross.amount ?? 0 };
    }
    // Cuadre al céntimo: total(combinación) = total(inicial) ± partidas que cambian. Si no cuadra, no se entrega.
    const k0 = keyOf(initial), c0 = combos[k0];
    for (const [k, c] of Object.entries(combos)) for (const f of ['net', 'tax', 'gross']) {
      let d = 0; avail.forEach((o, i) => { if (k[i] !== k0[i]) d += (k[i] === '1' ? 1 : -1) * cents(o.line[f === 'net' ? 'subtotalNet' : f === 'tax' ? 'taxAmount' : 'subtotalGross']); });
      if (cents(c0[f]) + d !== cents(c[f])) return { ...stop('mismatch'), lines };
    }
    const rates = [...new Set(calc.lines.filter(l => !offAlways.has(l.id)).map(l => l.effectiveTaxRatePercent))];
    const view = id => { const v = id && viewOf.get(id); return v ? { id: v.id, label: v.label, src: v.dataUrl } : null; };
    return { ...out, status: 'ready', code: null, reason: null, lines, taxRatePercent: rates.length === 1 ? rates[0] : null, initialKey: k0, combos,
      baseView: view(cfg.baseViewId),
      options: opts.map(o => { const s = state.get(o.itemId), i = idx.has(o.itemId) ? idx.get(o.itemId) : null;
        return { itemId: o.itemId, label: o.label, index: i, available: !s.code, code: s.code, reason: s.code ? (typeof t.reason[s.code] === 'function' ? t.reason[s.code](s.name) : t.reason[s.code]) : null,
          initial: i !== null && initial.has(i) ? 'included' : 'excluded', declaredInitial: o.initial,
          net: o.line?.subtotalNet ?? null, tax: o.line?.taxAmount ?? null, gross: o.line?.subtotalGross ?? null,
          view: i !== null && !initial.has(i) ? view(o.viewId) : null, requires: o.requires.filter(r => lineOf.has(r)) }; }) };
  }

  /** Cambiar una opción: elegirla añade lo que requiere; quitarla quita lo que depende de ella. Idempotente. */
  function toggle(model, selected, itemId, on) {
    const avail = model.options.filter(o => o.available), pos = new Map(avail.map(o => [o.itemId, o.index]));
    if (!pos.has(itemId)) return new Set(selected);
    const s = new Set(selected), i = pos.get(itemId), req = o => o.requires.filter(r => pos.has(r)).map(r => pos.get(r));
    if (on) { const stack = [i]; while (stack.length) { const j = stack.pop(); if (s.has(j)) continue; s.add(j); stack.push(...req(avail.find(o => o.index === j))); } }
    else { const stack = [i]; while (stack.length) { const j = stack.pop(); if (!s.has(j)) continue; s.delete(j); for (const o of avail) if (req(o).includes(j)) stack.push(o.index); } }
    return s;
  }
  const keyOfSet = (model, set) => model.options.filter(o => o.available).map(o => set.has(o.index) ? '1' : '0').join('');
  const initialSet = model => new Set(model.options.filter(o => o.available && o.initial === 'included').map(o => o.index));

  /** Desglose de una selección: base, partidas que cambian, totales. Todos los importes salen de Presupuestar. */
  function breakdown(model, set) {
    if (model.status !== 'ready') return null;
    const k = keyOfSet(model, set), c = model.combos[k], c0 = model.combos[model.initialKey];
    if (!c) return null;
    const changes = model.options.filter(o => o.available && (set.has(o.index) !== (o.initial === 'included')))
      .map(o => ({ itemId: o.itemId, label: o.label, sign: set.has(o.index) ? 1 : -1, net: (set.has(o.index) ? 1 : -1) * o.net, initial: o.initial }));
    return { key: k, base: c0, total: c, changes };
  }
  /** Qué imagen corresponde a la selección y qué representa. */
  function image(model, set, fallback) {
    const k = keyOfSet(model, set), base = model.baseView || fallback || null;
    if (k === model.initialKey) return { kind: 'base', view: base };
    for (const o of model.options) if (o.view) { const s = toggle(model, initialSet(model), o.itemId, true); if (keyOfSet(model, s) === k) return { kind: 'option', view: o.view, itemId: o.itemId, label: o.label }; }
    return { kind: 'other', view: base };
  }

  /* ---------- HTML del cliente (solo lectura, sin red) ---------- */
  // Script FIJO: su hash va en la CSP del documento (comprobado por tests/proposal-options-core.test.cjs).
  const SCRIPT = `(()=>{
const D=JSON.parse(document.getElementById('opciones-datos').textContent),T=D.text,A=D.options.filter(o=>o.available);
const $=s=>document.querySelector(s),mk=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n;};
const req=o=>o.requires.map(r=>A.find(a=>a.itemId===r)).filter(Boolean).map(a=>a.index);
const key=s=>A.map(o=>s.has(o.index)?'1':'0').join('');
const init=()=>new Set(A.filter(o=>o.initial==='included').map(o=>o.index));
let sel=init();try{const k=sessionStorage.getItem(D.session);if(k&&D.combos[k]&&k.length===A.length)sel=new Set(A.filter((o,i)=>k[i]==='1').map(o=>o.index));}catch(e){}
const toggle=(base,i,on)=>{const s=new Set(base),st=[i];if(on){while(st.length){const j=st.pop();if(s.has(j))continue;s.add(j);st.push(...req(A.find(o=>o.index===j)));}}
 else{while(st.length){const j=st.pop();if(!s.has(j))continue;s.delete(j);for(const o of A)if(req(o).includes(j))st.push(o.index);}}return s;};
const img=k=>{if(k===D.initialKey)return{k:'base',v:D.base,t:T.imgBase};for(const o of A){if(o.view&&key(toggle(init(),o.index,true))===k)return{k:'option',v:o.view,t:T.imgOption.replace('{n}',o.label)};}return{k:'other',v:D.base,t:T.imgOther};};
function paint(){
 const k=key(sel),c=D.combos[k];if(!c)return;
 for(const o of A){const b=$('[data-opt="'+o.index+'"]');b.checked=sel.has(o.index);b.closest('li').dataset.on=String(sel.has(o.index));}
 const im=img(k),fig=$('#opciones-imagen');fig.querySelector('img').src=im.v?im.v.src:'';fig.querySelector('img').hidden=!im.v;fig.querySelector('img').alt=im.v?im.v.label:'';fig.querySelector('figcaption').textContent=im.t;fig.dataset.kind=im.k;
 const ul=$('#opciones-cambios');ul.replaceChildren();
 const ch=A.filter(o=>sel.has(o.index)!==(o.initial==='included'));
 if(!ch.length)ul.append(mk('li','muted',T.noChange));
 for(const o of ch){const on=sel.has(o.index),li=mk('li');li.dataset.item=o.itemId;li.append(mk('span','',(on?T.add:T.remove)+' · '+o.label+(o.initial==='included'?' ('+T.includedAtOpen+')':'')),mk('strong','',on?o.netText:o.netNegText));
  const by=A.filter(a=>sel.has(a.index)&&req(a).includes(o.index));if(on&&by.length)li.append(mk('small','',T.requiredFor.replace('{n}',by.map(a=>a.label).join(', '))));ul.append(li);}
 $('[data-total="net"]').textContent=c.netText;const bar=$('[data-total="bar"]');if(bar)bar.textContent=c.grossText;$('[data-total="tax"]').textContent=c.taxText;$('[data-total="gross"]').textContent=c.grossText;
 $('#opciones-total').dataset.key=k;try{sessionStorage.setItem(D.session,k);}catch(e){}
}
for(const o of A){const b=$('[data-opt="'+o.index+'"]');b.addEventListener('change',()=>{sel=toggle(sel,o.index,b.checked);paint();});}
paint();document.documentElement.dataset.ready='true';
})();`;
  // SHA-256 (base64) del script fijo. Se comprueba en las pruebas; si cambia el script, cambia este valor.
  const SCRIPT_HASH = '42dvAoLtiq+uFvf1ddgR6TsdRzuX86xVQmDe4W9kzaY=';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  /** Datos congelados que lee el script del cliente (también sirven de prueba de qué se entregó). */
  function clientData(model, { title = '', fallback = null, revisionDetail = [], session = 'rubik-opciones' } = {}) {
    if (model.status !== 'ready') throw Error('Las opciones no están listas: ' + (model.reason || model.status));
    const t = tr(model.lang), L = model.lang, avail = model.options.filter(o => o.available);
    const combos = Object.fromEntries(Object.entries(model.combos).map(([k, c]) => [k, { ...c, netText: eur(c.net, L), taxText: eur(c.tax, L), grossText: eur(c.gross, L) }]));
    return { schema: 'rubik-sota.proposal-options-client', version: VERSION, lang: L, title, session, initialKey: model.initialKey, combos, base: model.baseView || fallback || null,
      taxRatePercent: model.taxRatePercent, revisionDetail: revisionDetail.filter(x => typeof x === 'string' && !CJK.test(x)).slice(0, 4),
      options: model.options.map(o => ({ itemId: o.itemId, index: o.index, label: o.label, available: o.available, reason: o.reason, initial: o.initial,
        net: o.net, netText: o.available ? signed(o.net, L) : null, netNegText: o.available ? signed(-o.net, L) : null, lineText: o.available ? eur(o.net, L) : null,
        view: o.view, requires: o.requires.filter(r => avail.some(a => a.itemId === r)),
        dependency: o.requires.map(r => { const ro = model.options.find(x => x.itemId === r); if (ro) return ro.available ? t.requires(ro.label, eur(ro.net, L)) : null; const l = model.lines.find(x => x.itemId === r); return l ? t.requiresBase(l.label) : null; }).filter(Boolean) })),
      text: { imgBase: t.imgBase, imgOption: t.imgOption('{n}'), imgOther: t.imgOther, noChange: t.noChange, add: t.add, remove: t.remove, includedAtOpen: t.includedAtOpen,
        requiredFor: t.requiredBy('{n}') } };
  }

  function clientHtml(data, { brand = '', credit = 'RUBIK SOTA' } = {}) {
    const t = tr(data.lang), json = JSON.stringify(data).replace(/</g, '\\u003c'), c0 = data.combos[data.initialKey];
    const csp = `default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'sha256-${SCRIPT_HASH}'; form-action 'none'; base-uri 'none'; connect-src 'none'`;
    const opt = o => `<li data-item="${esc(o.itemId)}" data-available="${o.available}"${o.available ? '' : ' aria-disabled="true"'}><label><input type="checkbox"${o.available ? ` data-opt="${o.index}"` : ' disabled'}${o.initial === 'included' ? ' checked' : ''}> <span class="name">${esc(o.label)}</span> <span class="amt">${o.available ? esc(o.lineText) + ' · ' + esc(t.perLine) : esc(t.unavailable)}</span></label>`
      + `<small class="state">${esc(o.initial === 'included' ? t.includedAtOpen : t.notIncludedAtOpen)}${o.available ? ' · ' + esc(o.view ? t.withView : t.withoutView) : ''}</small>`
      + (o.reason ? `<small class="why">${esc(o.reason)}</small>` : '') + o.dependency.map(d => `<small class="dep">${esc(d)}</small>`).join('') + '</li>';
    return `<!doctype html>
<html lang="${data.lang === 'en' ? 'en' : 'es'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="referrer" content="no-referrer">
<title>${esc(t.title)} · ${esc(data.title)}</title>
<style>:root{--surface:#eceeee;--panel:#fff;--ink:#1f2326;--muted:#5b6266;--action:#1f5a66;--accent:#b5653a;--line:#d5dddd;--warn:#7a5200;--warn-soft:#fff4dc}
*{box-sizing:border-box}body{margin:0;background:var(--surface);color:var(--ink);font:16px/1.5 Inter,"Helvetica Neue",Arial,sans-serif}
main{max-width:1100px;margin:0 auto;padding:20px 16px 36px}h1{font-size:clamp(22px,3.4vw,32px);line-height:1.15;margin:4px 0 6px}h2{font-size:18px;margin:0 0 8px}
.muted{color:var(--muted)}.grid{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:16px;align-items:start}@media(max-width:760px){.grid{grid-template-columns:1fr}}
.card{background:var(--panel);border-radius:10px;padding:16px;box-shadow:0 1px 3px rgba(0,0,0,.06)}figure{margin:0}figure img{width:100%;height:auto;border-radius:8px;background:#f4f2ee;display:block}
figcaption{font-size:14px;color:var(--muted);margin-top:8px}figure[data-kind="option"] figcaption{color:var(--action);font-weight:600}
ul{list-style:none;margin:0;padding:0}#opciones-lista li{border:1px solid var(--line);border-radius:8px;padding:10px 12px;margin-bottom:8px}#opciones-lista li[data-on="true"]{border-color:var(--action);background:#eef6f5}
#opciones-lista li[data-available="false"]{background:#f6f6f6;color:var(--muted)}label{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;cursor:pointer}label .name{font-weight:600;flex:1 1 12em;overflow-wrap:anywhere}
label .amt{font-variant-numeric:tabular-nums}input[type=checkbox]{width:22px;height:22px;accent-color:var(--action);margin:0}input:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
small{display:block;font-size:13px;color:var(--muted);margin-top:4px}small.why{color:var(--warn)}small.dep{color:var(--action)}
.base,#opciones-cambios li,.tot div{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid #eceeee;font-variant-numeric:tabular-nums}
#opciones-cambios li{flex-wrap:wrap}.base strong,#opciones-cambios strong,.tot strong,label .amt{white-space:nowrap}#opciones-cambios small{flex-basis:100%;margin:0}.tot div:last-child{font-size:1.15em;font-weight:700;border-bottom:0}
.notice{background:var(--warn-soft);color:var(--warn);border-radius:8px;padding:10px 12px;font-size:14px;margin-top:14px}footer{font-size:13px;color:var(--muted);margin-top:20px}
.bar{display:none}@media(max-width:760px){.bar{display:flex;justify-content:space-between;gap:10px;position:sticky;bottom:0;margin:0 -16px;padding:12px 16px;background:var(--ink);color:#fff;font-weight:700;z-index:2}main{padding-bottom:0}}</style></head>
<body><main>
<p class="muted">${esc(brand || 'RUBIK SOTA')}</p><h1>${esc(t.title)}</h1><p class="muted">${esc(data.title)}</p><p>${esc(t.lead)}</p>
<div class="grid"><section class="card" aria-label="${esc(t.title)}"><figure id="opciones-imagen" data-kind="base"><img src="${esc(data.base ? data.base.src : '')}" alt="${esc(data.base ? data.base.label : '')}"${data.base ? '' : ' hidden'}><figcaption>${esc(t.imgBase)}</figcaption></figure>
<h2 style="margin-top:14px">${esc(t.optionsList)}</h2><ul id="opciones-lista">${data.options.map(opt).join('')}</ul></section>
<section class="card" id="opciones-total" aria-live="polite" data-key="${esc(data.initialKey)}"><h2>${esc(t.breakdown)}</h2>
<div class="base"><span>${esc(t.base)}</span><strong data-total="base">${esc(c0.netText)}</strong></div><ul id="opciones-cambios"><li class="muted">${esc(t.noChange)}</li></ul>
<div class="tot"><div><span>${esc(t.net)}</span><strong data-total="net">${esc(c0.netText)}</strong></div><div><span>${esc(t.tax(data.taxRatePercent === null ? null : num(data.taxRatePercent, data.lang)))}</span><strong data-total="tax">${esc(c0.taxText)}</strong></div><div><span>${esc(t.gross)}</span><strong data-total="gross">${esc(c0.grossText)}</strong></div></div>
${data.revisionDetail.length ? `<h2 style="margin-top:14px">${esc(t.revision)}</h2><ul class="muted">${data.revisionDetail.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
<p class="notice" role="note">${esc(t.simulation)}</p></section></div>
<footer>${esc(credit)}</footer>
<p class="bar" aria-hidden="true"><span>${esc(t.gross)}</span><strong data-total="bar">${esc(c0.grossText)}</strong></p>
</main><script type="application/json" id="opciones-datos">${json}</script><script>${SCRIPT}</script></body></html>`;
  }
  return Object.freeze({ VERSION, MAX, SCRIPT, SCRIPT_HASH, normalize, evaluate, toggle, breakdown, image, initialSet, keyOfSet, clientData, clientHtml, eur, signed });
});
