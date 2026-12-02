'use strict';

function setupRevisionCompare({getSheets, currentSheet, savedReport, openSheet, busy, reportDownload, redraw}) {
  const el = id => document.getElementById(id);
  const dialog = el('compareDialog'), before = el('compareBefore'), after = el('compareAfter');
  const aligned = el('compareAligned'), run = el('compareRun'), save = el('compareExport'), origin = el('compareOrigin');
  const ns = 'http://www.w3.org/2000/svg';
  const units = {m2: 'm²', m: 'm', unit: 'ud'};
  const kinds = {area: 'Superficie', line: 'Longitud', count: 'Recuento'};
  const number = new Intl.NumberFormat('es-ES', {maximumFractionDigits: 3});
  let candidates = [], result, latest, sequence = 0;

  function draw(parent, sheet, rects, color) {
    const append = (tag, attrs) => {
      const child = document.createElementNS(ns, tag);
      for (const [k,v] of Object.entries(attrs)) child.setAttribute(k, v);
      parent.append(child);
    };
    parent.setAttribute('viewBox', '0 0 ' + sheet.width + ' ' + sheet.height);
    parent.setAttribute('aria-label', sheet.id + ' · ' + sheet.revision);
    parent.replaceChildren();
    append('image', {href:sheet.preview, width:sheet.width, height:sheet.height});
    for (const [x,y,r,b] of rects) append('rect', {x,y,width:r-x,height:b-y,fill:color,'fill-opacity':'.48','data-change':''});
    for (const trace of result?.measurements || []) {
      if (trace.kind === 'count') {
        for (const [cx,cy] of trace.points) append('circle',{cx,cy,r:5,fill:'none',stroke:'#214ec6','stroke-width':2});
        continue;
      }
      for (const [index, path] of [trace.points,...trace.holes].entries()) append(trace.kind === 'area'?'polygon':'polyline', {
        points:path.map(point=>point.join(',')).join(' '),fill:'none',stroke:'#214ec6','stroke-width':2,
        'stroke-dasharray':index ? '4 3' : '',
      });
    }
  }
  const sheetFor = select => candidates.find(sheet => sheet.key === select.value);
  function update() {
    const old = sheetFor(before), next = sheetFor(after);
    el('compareBeforeLabel').textContent = old.id + ' · ' + old.revision + ' · Hoja ' + old.page;
    el('compareAfterLabel').textContent = next.id + ' · ' + next.revision + ' · Hoja ' + next.page;
    draw(el('compareOldSheet'),old,result?.removed || [],'#c41a5c');
    draw(el('compareNewSheet'),next,result?.added || [],'#0e9767');
    run.disabled = !aligned.checked || old.key === next.key;
    save.disabled = !result;
    origin.hidden = !result?.measurements.length;
    el('compareTable').hidden = !result?.measurements.length;
    const rows = el('compareRows');
    rows.replaceChildren();
    for (const trace of result?.measurements || []) {
      const row = rows.insertRow();
      row.insertCell().textContent = trace.id + ' · ' + kinds[trace.kind];
      row.insertCell().textContent = number.format(trace.value) + ' ' + units[trace.unit];
      const affected = trace.status === 'review', cell = row.insertCell();
      cell.textContent = affected ? 'Revisar medición' : 'Sin cambio detectado en el trazado';
      if (affected) cell.className = 'compare-review';
    }
  }
  function reset() {
    sequence++;
    result = null;
    aligned.checked = false;
    el('compareStatus').textContent = '';
    update();
  }
  before.onchange = after.onchange = reset;
  aligned.onchange = () => {if (!aligned.checked) reset();else update();};
  el('compareOpen').onclick = () => {
    if(busy()) return;
    const active = currentSheet();
    candidates = getSheets().filter(sheet => sheet.measurable && sheet.document === active.document && sheet.id === active.id);
    if (candidates.length < 2) return;
    const options = () => candidates.map(sheet => new Option(sheet.revision, sheet.key));
    before.replaceChildren(...options()); after.replaceChildren(...options());
    before.value = candidates[0].key;
    after.value = candidates.at(-1).key;
    reset();
    dialog.showModal();
  };
  dialog.addEventListener('close', () => {sequence++;});
  run.onclick = async () => {
    const ticket = ++sequence, old = sheetFor(before), next = sheetFor(after);
    result = null;
    update();
    run.disabled = true;
    el('compareStatus').textContent = 'Analizando las diferencias de tinta…';
    try {
      const applied=savedReport(old);
      const response = await fetch('/api/compare', {method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({before:old.key,after:next.key,confirmAlignment:aligned.checked,applied})});
      const data = await response.json();
      if (ticket !== sequence || !dialog.open) return;
      if (!response.ok) throw new Error(data.error);
      result = data;
      const affected = result.measurements.filter(trace => trace.status === 'review').length;
      latest = {old,next,applied:JSON.stringify(applied),affected};
      redraw();
      el('compareStatus').textContent = (affected ? affected + (affected === 1 ? ' medición requiere revisión.' : ' mediciones requieren revisión.')
        : result.measurements.length ? 'Sin cambios detectados sobre las mediciones aplicadas.'
          : 'La revisión anterior no tiene mediciones aplicadas para contrastar.') + ' El presupuesto aplicado se conserva.';
    } catch (error) {
      if (ticket === sequence && dialog.open) el('compareStatus').textContent = error.message;
    } finally {if (ticket === sequence && dialog.open) update();}
  };
  save.onclick = () => {if(result) reportDownload(result, 'comparacion-' + result.before.sheet + '.json');};
  origin.onclick = () => {const sheet = sheetFor(before);dialog.close();openSheet(sheet);};

  return () => {
    const active = currentSheet(), control = el('compareOpen');
    control.hidden = !active.measurable || getSheets().filter(sheet => sheet.measurable &&
      sheet.document === active.document && sheet.id === active.id).length < 2;
    control.disabled = busy();
    const alert=el('comparisonBudget');
    const relevant=latest&&[latest.old.key,latest.next.key].includes(active.key)
      && latest.applied===JSON.stringify(savedReport(latest.old));
    alert.hidden=!relevant||!latest.affected;
    if(!alert.hidden)alert.textContent=latest.affected+(latest.affected===1?' medición de ':' mediciones de ')+latest.old.revision+
      ' por revisar frente a '+latest.next.revision+'. Se conserva el presupuesto aplicado.';
  };
}
