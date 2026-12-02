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
let catalogue = [];
let activeSheet;
let citation;

const savedKey = (sheet = activeSheet) => 'sculpt-opentakeoff-v1-' + sheet.key;
const blank = () => ({revision: 0, primary: null, check: null, traces: [], report: null, approved: false, applied: false, appliedReport: null, marks:[]});
const savedReport = sheet => {
  const saved = JSON.parse(localStorage.getItem(savedKey(sheet)) || 'null');
  return saved?.appliedReport || (saved?.applied ? saved.report : null);
};
const jsonDownload=(data,name)=>download(new Blob([JSON.stringify(data,null,2)], {type:'application/json'}),name);
const compareControl = setupRevisionCompare({
  getSheets:() => catalogue, currentSheet:() => activeSheet, busy:() => busy,
  savedReport,
  openSheet:sheet => {
    $('revisionSelect').value = sheet.revision;
    $('sheetSelect').value = sheet.id;
    chooseSheet(true);
  },
  reportDownload:jsonDownload,redraw:render,
});
const reviewMarks = setupReviewMarks({getState:() => state, sheet:() => activeSheet, commit, act:action,
  redraw:render, message:status, drawing:$('drawing'),onStart:()=>symbolProbe.reset()});
setupPdfLayers(()=>activeSheet);
const symbolProbe=setupSymbolProbe({
  sheet:()=>activeSheet, redraw:render, message:status, drawing:$('drawing'),
  canStart:()=>activeSheet?.key==='symbols'&&!busy&&!conflict&&!draft.length&&!!state.report,
  useDraft:points=>{$('tool').value='count';draft=points;render();},onStart:()=>reviewMarks.end(),
});
setupSheetSearch({sheets:()=>catalogue,current:()=>activeSheet,download:jsonDownload,onCitation:hit=>{
    const source=catalogue.find(sheet=>sheet.key===hit.key&&sheet.sourceSha256===hit.sha256);
    if(!source)return;
    $('sheetSelect').value=source.id;$('revisionSelect').value=source.revision;chooseSheet(true);
    citation=hit;status('Cita · '+hit.sheet+' · '+hit.revision+' · '+hit.text);
    $('sheet').scrollIntoView({block:'nearest'});render();
  }});
const breakdown=setupQuantityBreakdown({
  sheet:()=>activeSheet,sheetList:()=>catalogue,savedReport,measures:()=>state.report?.traces||[],jsonDownload,
  assign:(index,value)=>action(async()=>{
    if(conflict)throw Error('Carga primero la revisión guardada.');
    const next=structuredClone(state), trace=next.traces[index];
    if(value)trace.scope=value;else delete trace.scope;
    next.report=await validate(next);next.approved=next.applied=false;
    await commit(next);
    status('Estancia guardada. Aprueba y aplica para actualizar el desglose.');
  }),
});

function status(message, error = false) {
  $('status').textContent = message;
  $('status').dataset.error = error;
}

function budget() {
  const projectId = 'reforma-sintetica-' + activeSheet.document;
  const budgetId = 'sculpt-reforma-sintetica-' + activeSheet.key;
  const model = budgetCore.createBudget({id: budgetId, subject: {type: 'project', id: projectId}});
  const traces = state.appliedReport?.traces || [];
  model.items = Object.entries(labels).map(([kind, description]) => {
    const sources = traces.filter(t => t.kind === kind);
    const unit = {area: 'm2', line: 'm', count: 'unit'}[kind];
    const quantity = sources.length
      ? budgetCore.manualQuantity({value: sources.reduce((sum, t) => sum + t.value, 0), unit, status: 'measured',
          label: 'PDF ' + state.appliedReport.sheet + ' · ' + (state.appliedReport.revision || 'R1') + ' · ' + sources.map(t => t.id).join(', ')})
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
  compareControl();
  breakdown(busy||conflict);
  const canMeasure = activeSheet.measurable && !conflict;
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
  reviewMarks.render(busy,canMeasure);
  symbolProbe.render(busy);
  if(citation) {
    const [x,y,r,b]=citation.bbox;
    const mark=document.createElementNS('http://www.w3.org/2000/svg','rect');
    for(const [k,v] of Object.entries({x,y,width:r-x,height:b-y,fill:'#f4bb4455',stroke:'#9a6623',
      'stroke-width':1.5,'data-citation':''})) mark.setAttribute(k,v);
    $('drawing').append(mark);
  }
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
        status(focusedKind ? 'Hoja ' + state.report.sheet + ' · trazado ' + data.map(t => t.id).join(', ') + ' · ' + activeSheet.revision : 'Trazados de la hoja.');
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
  $('plan').disabled = $('sheetSearchOpen').disabled = $('layersOpen').disabled = $('sheetSelect').disabled = $('revisionSelect').disabled = busy;
  $('breakdownOpen').disabled = busy;
  $('tool').disabled = busy || !activeSheet.measurable;
  $('finish').disabled = busy || !canMeasure || draft.length === 0;
  $('undo').disabled = $('discard').disabled = busy || draft.length === 0;
  $('remove').disabled = busy || !canMeasure || !state.traces.length;
  $('approve').disabled = busy || !canMeasure || draft.length > 0 || !state.report?.traces.length || state.approved || reviewMarks.pending();
  $('apply').disabled = busy || !canMeasure || draft.length > 0 || !state.approved || reviewMarks.pending();
  $('pdf').disabled = $('report').disabled = busy || !canMeasure || !state.appliedReport;
}

function loadSaved() {
  storedSnapshot = localStorage.getItem(savedKey());
  const saved = JSON.parse(storedSnapshot || 'null');
  state = saved ? {...blank(), ...saved, appliedReport: saved.appliedReport ?? (saved.applied ? saved.report : null)} : blank();
  conflict = false;
  sharedSegments = [];
  focusedKind = null;
}

function options(element, values, preferred) {
  element.replaceChildren(...values.map(([value, label]) => new Option(label, value)));
  if (values.some(([value]) => value === preferred)) element.value = preferred;
}

function chooseSheet(keepPosition = false) {
  const documentId = $('plan').value;
  const entries = catalogue.filter(sheet => sheet.document === documentId);
  const revision = keepPosition ? $('revisionSelect').value : '';
  const sheetId = keepPosition ? $('sheetSelect').value : '';
  const revisions = [...new Set(entries.map(sheet => sheet.revision))].reverse();
  options($('revisionSelect'), revisions.map(value => [value, value]), revision);
  const sheets = entries.filter(sheet => sheet.revision === $('revisionSelect').value);
  options($('sheetSelect'), sheets.map(sheet => [sheet.id, sheet.id + ' · ' + sheet.label]), sheetId);
  $('sheetNavigation').hidden = entries.length === 1;
  load(sheets.find(sheet => sheet.id === $('sheetSelect').value));
}

function load(sheet) {
  activeSheet = sheet;
  citation = null;
  $('preview').setAttribute('href', sheet.preview);
  $('preview').setAttribute('width', sheet.width);
  $('preview').setAttribute('height', sheet.height);
  $('sheet').setAttribute('viewBox', '0 0 ' + sheet.width + ' ' + sheet.height);
  $('sheet').classList.toggle('portrait', sheet.height > sheet.width);
  $('source').href = sheet.pdf + '#page=' + sheet.page;
  $('sheetInfo').textContent = sheet.id + ' · ' + sheet.revision + ' · Hoja ' + sheet.page + ' de ' + sheet.pageCount
    + (sheet.rotation ? ' · Rotación PDF de ' + sheet.rotation + '°' : '');
  $('snapRow').hidden = !sheet.snap.length;
  $('snapOn').checked = sheet.document === 'expediente' && sheet.snap.length > 0;
  $('snapDot').style.display = 'none';
  loadSaved();
  reviewMarks.end();
  symbolProbe.reset();
  $('markAnnex').checked=false;
  draft = [];
  $('tool').value = state.report ? 'area' : state.primary ? 'check' : 'primary';
  if (!sheet.measurable) status('Hoja de detalle. Excluida del presupuesto.');
  else if (state.appliedReport) status('Partidas y mediciones recuperadas de esta hoja.');
  else if (sheet.revision !== 'R1' && !state.primary) status('Revisión pendiente de medir. Las cantidades de la revisión anterior siguen disponibles en su hoja.');
  else status('Selecciona los puntos sobre el plano.');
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
  return (await request('/api/evaluate', {...next, plan: activeSheet.key, sourceSha256: activeSheet.sourceSha256})).json();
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
  if (busy || !activeSheet) return;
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

$('plan').onchange = () => chooseSheet();
$('sheetSelect').onchange = $('revisionSelect').onchange = () => chooseSheet(true);
$('tool').onchange = () => { draft = []; sharedSegments = []; render(); };
$('loadSaved').onclick = () => {
  loadSaved();
  status(draft.length ? 'Revisión cargada. Tu trazado sigue en el plano. Compruébalo antes de guardarlo.' : 'Revisión guardada cargada.');
  render();
};
window.addEventListener('storage', event => {
  if (!activeSheet || event.storageArea !== localStorage || (event.key !== savedKey() && event.key !== null)) return;
  if (localStorage.getItem(savedKey()) !== storedSnapshot) {
    conflict = true;
    render();
  }
});
function sheetPoint(event) {
  const matrix = $('sheet').getScreenCTM();
  const pt = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  if (pt.x < 0 || pt.x > activeSheet.width || pt.y < 0 || pt.y > activeSheet.height) return null;
  let nearest = null;
  let distance = 9;
  if ($('snapOn').checked) {
    for (const point of activeSheet.snap) {
      const screen = new DOMPoint(...point).matrixTransform(matrix);
      const pixels = Math.hypot(screen.x - event.clientX, screen.y - event.clientY);
      if (pixels < distance) { distance = pixels; nearest = point; }
    }
  }
  return {point: nearest || [Math.round(pt.x), Math.round(pt.y)], snapped: !!nearest};
}

$('snapOn').onchange = $('sheet').onpointerleave = () => { $('snapDot').style.display = 'none'; };
$('sheet').onpointermove = event => {
  if (!activeSheet?.measurable || busy) return;
  const hit = sheetPoint(event);
  const dot = $('snapDot');
  dot.style.display = hit?.snapped ? '' : 'none';
  if (hit?.snapped) {
    dot.setAttribute('cx', hit.point[0]);
    dot.setAttribute('cy', hit.point[1]);
  }
};
$('sheet').onclick = event => {
  if (!activeSheet?.measurable || busy) return;
  const hit = sheetPoint(event);
  if (!hit) return;
  if(reviewMarks.pick(hit.point))return;
  if(symbolProbe.pick(hit.point))return;
  sharedSegments = [];
  draft.push(hit.point);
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
  const response = await request('/api/export', {plan: report.plan, ...report.references, traces: report.traces,
    sourceSha256: report.sourceSha256, approved: true,
    ...( $('markAnnex').checked ? {annotations:reviewMarks.shared()} : {})});
  download(await response.blob(), report.sheet + '-' + (report.revision || 'R1') + '-marcado.pdf');
  status('PDF marcado descargado.');
});
fetch('/api/sheets').then(response => response.json()).then(sheets => {
  catalogue = sheets;
  chooseSheet();
}).catch(() => status('No se pudo abrir el catálogo de planos.', true));
