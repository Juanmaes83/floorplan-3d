'use strict';

const $ = id => document.getElementById(id);
const budgetCore = window.FloorPlanBudget;
const labels = {area: 'Pavimento', line: 'Remate lineal', count: 'Puntos señalados'};
const units = {area: 'm²', line: 'm', count: 'ud'};
const prices = {area: 25, line: 8, count: 15};
const number = new Intl.NumberFormat('es-ES', {maximumFractionDigits: 3});
const euros = new Intl.NumberFormat('es-ES', {style: 'currency', currency: 'EUR'});
const messages = {
  primary: 'Marca ambos extremos de la cota horizontal e introduce su longitud real.',
  check: 'Marca ambos extremos de la cota vertical. La diferencia máxima del ensayo es del 2 %.',
  area: 'Marca los vértices del contorno en orden. Se cierra al guardar.',
  hole: 'Marca el hueco dentro de la última superficie guardada.',
  line: 'Marca los extremos y los cambios de dirección.',
  count: 'Marca una vez el centro de cada elemento.',
};
let state;
let draft = [];
let busy = false;
let focusedKind = null;
let storedSnapshot;
let conflict = false;
let sharedSegments = [];

const savedKey = () => 'sculpt-opentakeoff-v1-' + $('plan').value;
const blank = () => ({revision: 0, primary: null, check: null, traces: [], report: null, approved: false, applied: false, appliedReport: null});

function status(message, error = false) {
  $('status').textContent = message;
  $('status').dataset.error = error;
}

function budget() {
  const projectId = 'reforma-sintetica-' + $('plan').value;
  const model = budgetCore.createBudget({id: 'sculpt-' + projectId, subject: {type: 'project', id: projectId}});
  const traces = state.appliedReport?.traces || [];
  model.items = Object.entries(labels).map(([kind, description]) => {
    const sources = traces.filter(t => t.kind === kind);
    const unit = {area: 'm2', line: 'm', count: 'unit'}[kind];
    const quantity = sources.length
      ? budgetCore.manualQuantity({value: sources.reduce((sum, t) => sum + t.value, 0), unit, status: 'measured',
          label: 'PDF ' + state.appliedReport.sheet + ' · ' + sources.map(t => t.id).join(', ')})
      : budgetCore.quantityFrom7A({value: null, unit, status: 'unavailable', complete: false, ref: {kind}});
    return budgetCore.createItem({id: kind, description, quantity, ...budgetCore.manualPrice({unitPrice: prices[kind]})});
  });
  return {model, computed: budgetCore.calculateBudget(model)};
}

function paint(kind, points, closed = false, pending = false, emphasis = false) {
  const color = pending ? '#96522c' : {area: '#147d73', line: '#923d26', count: '#3e4b96', hole: '#147d73'}[kind] || '#117198';
  const svg = name => document.createElementNS('http://www.w3.org/2000/svg', name);
  if (kind !== 'count' && points.length > 1) {
    const path = svg(closed ? 'polygon' : 'polyline');
    path.setAttribute('points', points.map(p => p.join(',')).join(' '));
    path.setAttribute('stroke', color);
    path.setAttribute('stroke-width', emphasis ? '4' : '2');
    path.setAttribute('fill', closed && emphasis ? '#147d7326' : 'none');
    if (kind === 'hole') path.setAttribute('stroke-dasharray', '4 3');
    $('drawing').append(path);
  }
  for (const [x, y] of points) {
    const mark = svg('circle');
    mark.setAttribute('cx', x);
    mark.setAttribute('cy', y);
    mark.setAttribute('r', kind === 'count' ? 10 : 3);
    mark.setAttribute('stroke', color);
    mark.setAttribute('fill', kind === 'count' ? 'none' : color);
    $('drawing').append(mark);
  }
}

function render() {
  const kind = $('tool').value;
  $('metreRow').hidden = !['primary', 'check'].includes(kind);
  $('metreRow').style.display = $('metreRow').hidden ? 'none' : '';
  $('instruction').textContent = messages[kind];
  $('drawing').replaceChildren();
  for (const key of ['primary', 'check']) if (state[key]) paint(key, state[key].points);
  for (const t of state.traces) {
    paint(t.kind, t.points, t.kind === 'area', false, focusedKind === t.kind);
    for (const hole of t.holes || []) paint('hole', hole, true, false, focusedKind === 'area');
  }
  paint(kind, draft, false, true);
  for (const segment of sharedSegments) {
    const mark = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    mark.setAttribute('points', segment.map(point => point.join(',')).join(' '));
    mark.setAttribute('stroke', '#b91d2b');
    mark.setAttribute('stroke-width', '5');
    mark.setAttribute('stroke-dasharray', '7 4');
    mark.setAttribute('fill', 'none');
    mark.setAttribute('data-shared', '');
    $('drawing').append(mark);
  }
  $('calibrationState').textContent = state.report
    ? 'Escala verificada · diferencia ' + number.format(state.report.verificationError * 100) + ' %'
    : state.primary ? 'Pendiente de verificar la segunda cota' : 'Hoja sin calibrar';
  const {computed} = budget();
  $('rows').replaceChildren();
  for (const line of computed.lines) {
    const data = (state.report?.traces || []).filter(t => t.kind === line.id);
    const value = data.reduce((sum, trace) => sum + trace.value, 0);
    const row = $('rows').insertRow();
    const concept = row.insertCell();
    if (data.length) {
      const link = document.createElement('button');
      link.type = 'button';
      link.className = 'trace-link';
      link.textContent = line.description;
      link.setAttribute('aria-pressed', String(focusedKind === line.id));
      link.onclick = () => {
        focusedKind = focusedKind === line.id ? null : line.id;
        status(focusedKind ? 'Hoja ' + state.report.sheet + ' · trazado ' + data.map(t => t.id).join(', ') : 'Trazados de la hoja.');
        $('sheet').scrollIntoView({block: 'nearest'});
        render();
        [...$('rows').querySelectorAll('button')].find(button => button.textContent === line.description)?.focus({preventScroll: true});
      };
      concept.append(link);
    } else concept.textContent = line.description;
    row.insertCell().textContent = data.length ? number.format(value) + ' ' + units[line.id] : '—';
    row.insertCell().textContent = line.quantity.value === null ? '—' : number.format(line.quantity.value) + ' ' + units[line.id];
    row.insertCell().textContent = line.subtotalNet === null ? '—' : euros.format(line.subtotalNet);
  }
  $('total').textContent = conflict ? 'Carga la revisión guardada para ver el importe actual.' : state.appliedReport
    ? (computed.totals.net.complete ? 'Total sin IVA: ' : 'Subtotal de partidas medidas sin IVA: ') + euros.format(computed.totals.net.amount)
    : state.approved ? 'Aprobado · pendiente de aplicar' : 'Sin cantidades aplicadas';
  $('budgetState').textContent = state.appliedReport && !state.applied
    ? 'Se conserva el presupuesto aplicado hasta que apruebes y apliques las mediciones nuevas.' : '';
  $('conflict').hidden = !conflict;
  $('loadSaved').disabled = busy;
  $('plan').disabled = $('tool').disabled = busy;
  $('finish').disabled = busy || conflict || draft.length === 0;
  $('undo').disabled = $('discard').disabled = busy || draft.length === 0;
  $('remove').disabled = busy || conflict || !state.traces.length;
  $('approve').disabled = busy || conflict || draft.length > 0 || !state.report?.traces.length || state.approved;
  $('apply').disabled = busy || conflict || draft.length > 0 || !state.approved;
  $('pdf').disabled = $('report').disabled = busy || conflict || !state.appliedReport;
}

function loadSaved() {
  storedSnapshot = localStorage.getItem(savedKey());
  const saved = JSON.parse(storedSnapshot || 'null');
  state = saved ? {...blank(), ...saved, appliedReport: saved.appliedReport ?? (saved.applied ? saved.report : null)} : blank();
  conflict = false;
  sharedSegments = [];
  focusedKind = null;
}

function load() {
  const plan = $('plan').value;
  $('preview').setAttribute('href', '/fixtures/' + plan + '.png');
  $('source').href = '/fixtures/' + plan + '.pdf';
  loadSaved();
  draft = [];
  $('tool').value = state.report ? 'area' : state.primary ? 'check' : 'primary';
  status(state.appliedReport ? 'Partidas y mediciones recuperadas de esta hoja.' : 'Selecciona los puntos sobre el plano.');
  render();
}

async function request(path, data) {
  const response = await fetch(path, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data)});
  if (!response.ok) {
    const result = await response.json();
    sharedSegments = result.sharedSegments || [];
    throw new Error(result.error);
  }
  return response;
}

async function validate(next) {
  return (await request('/api/evaluate', {...next, plan: $('plan').value})).json();
}

async function commit(next) {
  if (!navigator.locks) throw new Error('Este navegador no permite un guardado seguro entre pestañas.');
  const key = savedKey();
  await navigator.locks.request(key, () => {
    if (localStorage.getItem(key) !== storedSnapshot) {
      conflict = true;
      throw new Error('El guardado se ha detenido. Tu borrador sigue en esta pestaña.');
    }
    const updated = {...next, revision: state.revision + 1};
    const serialized = JSON.stringify(updated);
    localStorage.setItem(key, serialized);
    storedSnapshot = serialized;
    state = updated;
  });
}

async function action(callback) {
  if (busy) return;
  busy = true;
  sharedSegments = [];
  render();
  try { await callback(); }
  catch (error) { status(error.message, true); }
  finally { busy = false; render(); }
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

$('plan').onchange = load;
$('tool').onchange = () => { draft = []; sharedSegments = []; render(); };
$('loadSaved').onclick = () => {
  loadSaved();
  status(draft.length ? 'Revisión cargada. Tu trazado sigue en el plano. Compruébalo antes de guardarlo.' : 'Revisión guardada cargada.');
  render();
};
window.addEventListener('storage', event => {
  if (event.storageArea !== localStorage || (event.key !== savedKey() && event.key !== null)) return;
  if (localStorage.getItem(savedKey()) !== storedSnapshot) {
    conflict = true;
    render();
  }
});
$('sheet').onclick = event => {
  if (busy) return;
  const sheet = $('sheet');
  const pt = new DOMPoint(event.clientX, event.clientY).matrixTransform(sheet.getScreenCTM().inverse());
  if (pt.x < 0 || pt.x > 720 || pt.y < 0 || pt.y > 480) return;
  sharedSegments = [];
  draft.push([Math.round(pt.x), Math.round(pt.y)]);
  render();
};
$('undo').onclick = () => { draft.pop(); sharedSegments = []; render(); };
$('discard').onclick = () => { draft = []; sharedSegments = []; status('Borrador descartado.'); render(); };
$('finish').onclick = () => action(async () => {
  const tool = $('tool').value;
  const next = structuredClone(state);
  if (tool === 'primary' || tool === 'check') {
    const metres = $('metres').valueAsNumber;
    if (draft.length !== 2 || !(metres > 0) || Math.hypot(draft[1][0] - draft[0][0], draft[1][1] - draft[0][1]) < 10)
      throw new Error('Marca dos extremos distintos e introduce una cota real positiva.');
    if (tool === 'primary') {
      if (state.traces.length) throw new Error('Retira las mediciones de esta hoja antes de cambiar la escala.');
      next.primary = {points: draft, metres};
      next.check = next.report = null;
    } else {
      if (state.traces.length) throw new Error('Retira las mediciones de esta hoja antes de verificar otra escala.');
      next.check = {points: draft, metres};
      next.report = await validate(next);
    }
  } else {
    if (!state.report) throw new Error('Verifica las dos cotas antes de medir.');
    if (tool === 'hole') {
      const recent = next.traces.findLast(t => t.kind === 'area');
      if (!recent) throw new Error('Guarda primero el contorno de una superficie.');
      recent.holes.push(draft);
    } else {
      next.traces.push({kind: tool, points: draft, holes: []});
    }
    next.report = await validate(next);
  }
  next.approved = next.applied = false;
  await commit(next);
  if (tool === 'primary' || tool === 'check') {
    $('tool').value = tool === 'primary' ? 'check' : 'area';
    $('metres').value = '';
  }
  draft = [];
  status(tool === 'primary' ? 'Primera cota guardada. Comprueba la segunda.' : 'Trazado guardado.');
});
$('remove').onclick = () => action(async () => {
  const next = structuredClone(state);
  next.traces.pop();
  next.report = await validate(next);
  next.approved = next.applied = false;
  await commit(next);
  status('Medición retirada. Revisa y aprueba de nuevo las cantidades restantes.');
});
$('approve').onclick = () => action(async () => {
  const next = {...state, report: await validate(state), approved: true, applied: false};
  await commit(next);
  status('Mediciones aprobadas. Ya puedes llevarlas al presupuesto.');
});
$('apply').onclick = () => action(async () => {
  if (state.applied) { status('Las mediciones ya están aplicadas. El importe se conserva.'); return; }
  const report = await validate(state);
  const next = {...state, report, applied: true, appliedReport: report};
  await commit(next);
  status('Cantidades aplicadas a las partidas. Los precios se conservan.');
});
$('report').onclick = () => {
  const {model, computed} = budget();
  const data = {measurementReview: 'approved', measurements: state.appliedReport, budget: model, calculated: computed};
  download(new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'}), state.appliedReport.sheet + '-mediciones.json');
};
$('pdf').onclick = () => action(async () => {
  const report = state.appliedReport;
  const response = await request('/api/export', {plan: report.plan, ...report.references, traces: report.traces, approved: true});
  download(await response.blob(), report.sheet + '-marcado.pdf');
  status('PDF marcado descargado.');
});
load();
