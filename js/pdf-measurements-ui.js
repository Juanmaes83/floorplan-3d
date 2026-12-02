(function () {
  'use strict';
  const M = window.FloorPlanPdfMeasurements, app = window.FloorPlanApp, B = window.FloorPlanBudget;
  if (!M || !app || !B || window.RUBIK_DELIVERY) return;
  const X = window.FloorPlanPdfMeasurementExport;
  const t = (es, en, zh) => typeof LANG === 'string' && LANG === 'en' ? en : typeof LANG === 'string' && LANG === 'zh' ? zh : es;
  const safeName = name => window.FloorPlanDisplayName?.(name) || String(name).replace(/[\u3400-\u9fff]/g, '');
  const unit = id => ({m2: 'm²', m: 'm', unit: t('ud', 'pcs', '件')})[id];
  const number = value => new Intl.NumberFormat(t('es-ES', 'en-GB', 'zh-CN'), {maximumFractionDigits: 3}).format(value);
  const amount = (value, id) => number(value) + ' ' + unit(id);
  const kindLabel = kind => ({
    area: t('Superficie', 'Area', '面积'), line: t('Longitud', 'Length', '长度'), count: t('Recuento', 'Count', '计数'),
  })[kind];
  const provenance = (revision, page) => 'R' + revision.number + ' · ' + t('Hoja ', 'Sheet ', '页 ') + page;
  const legend = (r, m) => safeName(r.name) + ' · ' + provenance(r, m.page) + ' · ' + amount(m.value, m.unit);
  const err = code => Object.assign(new Error(code), {code});
  const errors = {
    pdf: () => t('Selecciona un PDF válido, de hasta 24 MB y 60 páginas.', 'Choose a valid PDF up to 24 MB and 60 pages.', '请选择不超过 24 MB 和 60 页的有效 PDF。'),
    locked: () => t('Este navegador no permite un guardado seguro entre pestañas.', 'This browser cannot save safely across tabs.', '此浏览器无法安全地跨标签页保存。'),
    stale: () => t('El proyecto o la revisión cambiaron. Recarga RUBIK antes de continuar.', 'The project or revision changed. Reload RUBIK before continuing.', '项目或版本已更改。请重新加载 RUBIK。'),
    missing: () => t('El PDF original no está en este navegador. Vuelve a adjuntar el mismo archivo.', 'The original PDF is unavailable on this browser. Attach the same file again.', '此浏览器没有原始 PDF。请重新附加同一文件。'),
    'revision-limit': () => t('Este corte admite hasta 12 revisiones en el proyecto.', 'This cut supports up to 12 revisions per project.', '此版本每个项目最多支持 12 个修订。'),
    'measurement-limit': () => t('Se ha alcanzado el límite de mediciones de este corte.', 'This cut reached its measurement limit.', '已达到此版本的测量上限。'),
    points: () => t('Marca los puntos necesarios dentro de la hoja.', 'Mark the required points inside the sheet.', '请在图纸内标记所需点。'),
    'duplicate-points': () => t('El trazado tiene puntos repetidos. Retira el último punto si es necesario.', 'The trace has repeated points. Remove the last point if needed.', '轨迹包含重复点。必要时移除最后一点。'),
    polygon: () => t('El contorno se cruza o tiene tramos repetidos.', 'The outline crosses itself or has repeated segments.', '轮廓自相交或含重复线段。'),
    deduction: () => t('La deducción debe quedar dentro del contorno y sin solaparse con otras.', 'Keep the deduction inside the outline and clear of other deductions.', '扣除区域必须位于轮廓内，且不得重叠。'),
    'line-overlap': () => t('Hay tramos repetidos en la longitud. Revisa el trazado.', 'The length includes repeated segments. Review the trace.', '长度包含重复线段。请检查轨迹。'),
    calibration: () => t('Marca dos extremos distintos e introduce una distancia conocida en metros.', 'Mark two distinct endpoints and enter a known distance in metres.', '请标记两个不同端点并输入已知米数。'),
    orthogonal: () => t('Usa una segunda cota en otra dirección.', 'Use a second reference in another direction.', '请使用另一个方向的参考尺寸。'),
    'incompatible-scale': () => t('La segunda cota difiere más del 2 %. Revisa la escala antes de medir.', 'The second reference differs by more than 2%. Check the scale before measuring.', '第二参考值误差超过 2%。请先检查比例。'),
    'already-bound': () => t('Esta medición ya justifica otra partida.', 'This measurement already belongs to another item.', '此测量已用于另一预算项。'),
    binding: () => t('Elige una partida con la misma unidad o crea una nueva con nombre.', 'Choose an item with the same unit or name a new item.', '请选择相同单位的预算项或为新预算项命名。'),
    storage: () => t('No se pudieron guardar o verificar los datos de medición.', 'Measurement data could not be saved or verified.', '无法保存或验证测量数据。'),
  };
  const errorText = error => errors[error?.code]?.() || errors.storage();
  const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
    byte => byte.toString(16).padStart(2, '0')).join('');
  const scope = () => app.entryId + '\0' + app.project.id;
  const signature = project => JSON.stringify(M.read(project));
  const doc = () => M.read(app.project);
  const byHash = hash => doc().revisions.find(r => r.hash === hash);
  const id = () => 'pdf-' + crypto.randomUUID();

  function el(tag, parent, props = {}) {
    const node = Object.assign(document.createElement(tag), props);
    parent?.append(node);
    return node;
  }
  const text = (tag, parent, value) => el(tag, parent, {textContent: value});
  const button = (parent, name, onClick, key) => el('button', parent,
    {type: 'button', textContent: name, className: 'btn', onclick: onClick, ...(key ? {id: key} : {})});
  function label(parent, value, control) {
    const node = text('label', parent, value);
    node.append(control);
  }

  const dialog = el('dialog', document.body, {className: 'ai-render-dialog pdfm-dialog', id: 'pdfMeasurementDialog'});
  el('link', document.head, {rel: 'stylesheet', href: 'css/pdf-measurements.css'});
  dialog.setAttribute('aria-labelledby', 'pdfMeasurementTitle');
  const head = el('div', dialog, {className: 'ai-render-head'});
  const heading = el('h2', head, {id: 'pdfMeasurementTitle', tabIndex: -1});
  const close = button(head, '', () => dialog.close(), 'pdfMeasurementClose');
  const contextLine = el('p', dialog, {className: 'pdfm-context'});
  const sourceRow = el('div', dialog, {className: 'pdfm-row'});
  const input = el('input', sourceRow, {type: 'file', accept: '.pdf,application/pdf', hidden: true, id: 'pdfMeasurementFile'});
  const upload = button(sourceRow, '', () => input.click(), 'pdfMeasurementAttach');
  const revisions = el('select', null, {id: 'pdfMeasurementRevision'});
  const revLabel = el('label', sourceRow);
  const pages = el('select', null, {id: 'pdfMeasurementPage'});
  const pageLabel = el('label', sourceRow);
  const zoom = el('select', null, {id: 'pdfMeasurementZoom'});
  const zoomLabel = el('label', sourceRow);
  const statusLine = el('p', dialog, {className: 'pdfm-status', id: 'pdfMeasurementStatus'});
  statusLine.setAttribute('role', 'status');
  const columns = el('div', dialog, {className: 'pdfm-columns'});
  const viewer = el('div', columns, {className: 'pdfm-viewer'});
  const sheet = el('div', viewer, {className: 'pdfm-sheet'});
  const canvas = el('canvas', sheet);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.id = 'pdfMeasurementSheet';
  svg.setAttribute('role', 'img');
  sheet.append(svg);
  const side = el('div', columns, {className: 'pdfm-side'});
  const tool = el('select', null, {id: 'pdfMeasurementTool'});
  const toolLabel = el('label', side);
  const metres = el('input', null, {type: 'number', min: '0.001', step: 'any', id: 'pdfMeasurementMetres'});
  const metresLabel = el('label', side);
  const hint = el('p', side);
  const drawingActions = el('div', side, {className: 'pdfm-row'});
  const finish = button(drawingActions, '', event => run(() => finishTrace(event)), 'pdfMeasurementFinish');
  const undo = button(drawingActions, '', () => { draft.pop(); drawOverlay(); update(); }, 'pdfMeasurementUndoPoint');
  const clear = button(drawingActions, '', () => { draft = []; drawOverlay(); update(); }, 'pdfMeasurementClearPoints');
  const snapToggle = el('input', null, {type: 'checkbox', id: 'pdfMeasurementSnap', checked: true});
  const snapLabel = el('label', side);
  const savedHeading = el('h3', side);
  const rows = el('ul', side, {className: 'pdfm-traces'});
  const form = el('div', side, {className: 'pdfm-binding'});
  const item = el('select', null, {id: 'pdfMeasurementItem'});
  const itemLabel = el('label', form);
  const newName = el('input', null, {id: 'pdfMeasurementItemName', maxLength: 100});
  const nameLabel = el('label', form);
  const bindingInfo = el('p', form);
  const apply = button(form, '', event => run(() => bindMeasurement(event)), 'pdfMeasurementApply');
  apply.classList.add('primary');
  const goBudget = button(side, '', () => {
    returnTo = null;
    dialog.close();
    window.FloorPlanProfessionalUI?.open('budget');
    window.FloorPlanBudgetUI?.open();
  }, 'pdfMeasurementBudget');

  let owner, returnTo, focusFrom, session = 0, rendering = 0, busy = false, rendered = false, task, pdf, viewport, snap = [];
  let activeHash, pageNo = 1, primary, check, config, draft = [], outer = null, holes = [], selected;

  function setStatus(message, bad = false) {
    statusLine.textContent = message;
    statusLine.dataset.error = bad ? 'true' : 'false';
  }

  function optionList(select, options, current) {
    select.replaceChildren(...options.map(([value, name]) => new Option(name, value)));
    if (options.some(([value]) => value === current)) select.value = current;
  }
  function translate() {
    heading.textContent = t('Medir sobre plano PDF', 'Measure on PDF plan', '测量 PDF 图纸');
    contextLine.textContent = t('Adjunta un PDF al proyecto activo. Las hojas se calibran por separado y el archivo se guarda en este navegador.',
      'Attach a PDF to the active project. Calibrate each sheet separately. The file is stored in this browser.',
      '将 PDF 附加到当前项目。每页单独校准，文件保存在此浏览器。');
    svg.setAttribute('aria-label', t('Plano PDF y trazados', 'PDF page and traces', 'PDF 图纸和轨迹'));
    upload.textContent = t('Adjuntar PDF o nueva revisión', 'Attach PDF or new revision', '附加 PDF 或新修订');
    close.textContent = t('Cerrar', 'Close', '关闭');
    labelText(revLabel, revisions, t('Revisión del PDF', 'PDF revision', 'PDF 修订'));
    labelText(pageLabel, pages, t('Hoja', 'Sheet', '页'));
    labelText(zoomLabel, zoom, t('Zoom del plano', 'Plan zoom', '图纸缩放'));
    optionList(zoom, [['1', '100 %'], ['2', '200 %'], ['3', '300 %']], '1');
    labelText(toolLabel, tool, t('Acción en el plano', 'Plan action', '图纸操作'));
    labelText(metresLabel, metres, t('Cota en metros', 'Known distance in metres', '已知距离（米）'));
    labelText(snapLabel, snapToggle, t('Ajustar a extremos vectoriales', 'Snap to vector endpoints', '吸附到矢量端点'));
    labelText(itemLabel, item, t('Partida para esta medición', 'Item for this measurement', '此测量的预算项'));
    labelText(nameLabel, newName, t('Nombre de la partida', 'Item name', '预算项名称'));
    savedHeading.textContent = t('Mediciones de esta hoja', 'Measurements on this sheet', '本页测量');
    undo.textContent = t('Quitar último punto', 'Remove last point', '移除最后一点');
    clear.textContent = t('Descartar trazado', 'Discard trace', '丢弃轨迹');
    apply.textContent = t('Confirmar cantidad en presupuesto', 'Confirm quantity for budget', '确认预算数量');
    goBudget.textContent = t('Abrir presupuesto', 'Open budget', '打开预算');
    optionList(tool, [
      ['primary', t('Primera cota', 'First reference', '第一参考尺寸')], ['check', t('Segunda cota', 'Second reference', '第二参考尺寸')],
      ...Object.keys(M.UNITS).map(k => [k, kindLabel(k)]), ['hole', t('Deducción de superficie', 'Area deduction', '面积扣除')],
    ], tool.value);
  }
  function labelText(node, control, title) {
    node.replaceChildren(document.createTextNode(title), control);
  }

  function currentRecords() {
    return doc().measurements.filter(m => m.hash === activeHash && m.page === pageNo);
  }
  function update() {
    const revision = byHash(activeHash);
    optionList(revisions, doc().revisions.slice().reverse().map(r => [r.hash, 'R' + r.number + ' · ' + safeName(r.name)]), activeHash);
    optionList(pages, Array.from({length: revision?.pages || 0}, (_, i) => [String(i+1), (i+1) + ' / ' + revision.pages]), String(pageNo));
    revLabel.hidden = pageLabel.hidden = !revision;
    zoomLabel.hidden = !rendered;
    viewer.hidden = !rendered;
    side.hidden = !revision;
    snapLabel.hidden = !snap.length;
    metresLabel.hidden = !['primary', 'check'].includes(tool.value);
    revisions.disabled = pages.disabled = zoom.disabled = input.disabled = upload.disabled = busy;
    tool.disabled = busy || !rendered;
    const recordingArea = tool.value === 'area' && !outer;
    finish.textContent = tool.value === 'primary' || tool.value === 'check' ? t('Guardar cota', 'Save reference', '保存参考尺寸')
      : recordingArea ? t('Cerrar contorno', 'Close outline', '闭合轮廓')
        : tool.value === 'hole' ? t('Añadir deducción', 'Add deduction', '添加扣除') : t('Guardar medición', 'Save measurement', '保存测量');
    finish.disabled = busy || !rendered || (draft.length === 0 && !(tool.value === 'area' && outer));
    undo.disabled = clear.disabled = busy || !draft.length;
    const descriptions = {
      primary: t('Marca los dos extremos de una cota e indica su distancia.', 'Mark both endpoints and enter the distance.', '标记尺寸的两个端点并输入距离。'),
      check: t('Comprueba la escala con una cota en otra dirección.', 'Check the scale in another direction.', '用另一个方向的尺寸检查比例。'),
      area: outer ? t('Guarda la superficie o usa Deducción para añadir huecos.', 'Save the area or use Deduction to add holes.', '保存面积或使用扣除添加孔洞。')
        : t('Marca los vértices del contorno en orden.', 'Mark the outline vertices in order.', '按顺序标记轮廓顶点。'),
      line: t('Marca los extremos y cambios de dirección.', 'Mark endpoints and bends.', '标记端点和转角。'),
      count: t('Marca una vez el centro de cada elemento.', 'Mark each element once.', '每个元素仅标记一次。'),
      hole: t('Dibuja el hueco dentro del contorno.', 'Draw the hole inside the outline.', '在轮廓内绘制孔洞。'),
    };
    hint.textContent = (config ? t('Escala verificada', 'Scale verified', '比例已核实') + ' · ' + number(config.error*100) + ' %. ' : '') + descriptions[tool.value];
    renderSaved();
  }
  function renderSaved() {
    rows.replaceChildren();
    for (const m of currentRecords()) {
      const row = el('li', rows);
      const chosen = button(row, kindLabel(m.kind) + ' · ' + amount(m.value, m.unit), () => {
        selected = m.id;
        drawOverlay();
        renderSaved();
        rows.querySelector('[aria-pressed="true"]')?.focus();
      });
      chosen.setAttribute('aria-pressed', String(m.id === selected));
      chosen.disabled = busy;
    }
    const m = currentRecords().find(r => r.id === selected);
    form.hidden = !m;
    goBudget.disabled = busy;
    if (!m) return;
    const candidates = window.FloorPlanBudgetUI?.current()?.budget.items.filter(line => line.quantity.unit === m.unit) || [];
    const existing = doc().bindings.find(row => row.measurementId === selected);
    const prior = item.value || existing?.itemId;
    optionList(item, [
      ['', t('Elige una partida o crea una nueva', 'Choose or create an item', '选择或创建预算项')],
      ['new', t('Crear partida sin precio', 'Create item without price', '创建无价格预算项')],
      ...candidates.map(line => [line.id, safeName(line.description) + ' · ' + (line.quantity.value == null ? '—' : amount(line.quantity.value, m.unit))]),
    ], prior);
    item.disabled = newName.disabled = busy;
    updateBinding();
  }
  function updateBinding() {
    nameLabel.hidden = item.value !== 'new';
    apply.disabled = busy || !rendered || !item.value || (item.value === 'new' && !newName.value.trim());
    bindingInfo.textContent = item.value && item.value !== 'new'
      ? t('Sustituye la cantidad de esta partida. Se conservan el precio y su fuente.',
        'Replace the quantity of this item. Its price and price source are kept.', '替换该预算项的数量，保留其价格和价格来源。')
      : t('La cantidad entra revisada. El precio se prepara en Presupuestar.', 'The quantity is reviewed. Set the price in Budget.', '数量已审核。请在预算中设置价格。');
  }
  item.onchange = updateBinding;
  newName.oninput = updateBinding;

  async function write(before, event, change) {
    const locks = navigator.locks;
    if (!locks?.request) throw err('locked');
    const from = session, projectScope = owner;
    let result;
    await window.FloorPlanImages.lockSafely(locks, 'rubik-pdf-measurements:' + projectScope, async () => {
      const validateOwner = () => {
        if (session !== from || !dialog.open || scope() !== projectScope || signature(app.project) !== before) throw err('stale');
      };
      validateOwner();
      try { await app.persistence?.requireSaved(event); } catch { throw err('stale'); }
      validateOwner();
      const commit = app.applyExtension(project => {
        const next = structuredClone(M.read(project));
        result = change(next);
        project.extensions = {...project.extensions, [M.KEY]: next};
        return {ok: true, project};
      }, {requireSave: true, requireCurrentLibrary: true});
      if (!commit.ok) throw err(commit.explanation?.[0] || 'storage');
      await app.persistence?.requireSaved(event);
    });
    if (session !== from || !dialog.open || scope() !== projectScope) throw err('stale');
    return result;
  }
  async function run(fn) {
    if (busy) return;
    const from = session;
    busy = true;
    try { update(); await fn(); }
    catch (error) { if (session === from && dialog.open) setStatus(errorText(error), true); }
    finally {
      if (session === from) {
        busy = false;
        if (dialog.open) {
          try { update(); } catch { setStatus(errors.storage(), true); }
        }
      }
    }
  }

  async function pdfLib() {
    const lib = await import(new URL('vendor/pdfjs/pdf.min.mjs', document.baseURI).href);
    lib.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.mjs', document.baseURI).href;
    return lib;
  }
  async function documentTask(bytes) {
    const lib = await pdfLib();
    const loaded = lib.getDocument({data: bytes, isEvalSupported: false, stopAtErrors: true, enableXfa: false});
    return {lib, loaded};
  }
  async function sourceBytes(revision) {
    const data = await window.FloorPlanImages.get(M.assetKey(revision.hash));
    if (!(data instanceof ArrayBuffer) || await digest(data) !== revision.hash) throw err('missing');
    return new Uint8Array(data);
  }
  async function attach(file, event) {
    const previous = signature(app.project), from = session;
    if (!file || file.size < 8 || file.size > 24 * 1024 * 1024) throw err('pdf');
    const bytes = await file.arrayBuffer();
    if (!new TextDecoder().decode(bytes.slice(0, 1024)).includes('%PDF-')) throw err('pdf');
    const hash = await digest(bytes);
    const {loaded} = await documentTask(new Uint8Array(bytes.slice(0)));
    let pageCount;
    try {
      const verified = await loaded.promise;
      pageCount = verified.numPages;
      if (pageCount > 60) throw err('pdf');
    } catch { throw err('pdf'); }
    finally { await loaded.destroy(); }
    const key = M.assetKey(hash);
    await window.FloorPlanImages.guard(async () => {
      if (session !== from || scope() !== owner || !dialog.open) throw err('stale');
      await window.FloorPlanImages.put([[key, bytes]]);
      if (session !== from || scope() !== owner || !dialog.open) throw err('stale');
      if (!byHash(hash)) await write(previous, event, d => M.addRevision(d, {hash, pages: pageCount, name: file.name}));
    });
    if (session !== from || scope() !== owner || !dialog.open) throw err('stale');
    const same = activeHash === hash;
    await showPage(hash, same ? pageNo : 1, same ? selected : null);
    if (session === from && dialog.open) setStatus(t('PDF guardado en este proyecto.', 'PDF saved in this project.', 'PDF 已保存在此项目中。'));
  }
  input.onchange = event => {
    const file = input.files[0];
    input.value = '';
    if (file) run(() => attach(file, event));
  };

  async function showPage(hash, number, measurement) {
    const version = ++rendering, revision = byHash(hash);
    activeHash = hash; pageNo = number; selected = measurement;
    rendered = false; draft = []; outer = null; holes = []; primary = check = config = null; snap = [];
    update();
    try {
      if (!pdf || pdf.hash !== hash) {
        if (task) await task.destroy();
        pdf = null;
        const opened = await documentTask(await sourceBytes(revision));
        if (rendering !== version || !dialog.open) { await opened.loaded.destroy(); return; }
        task = opened.loaded;
        pdf = {hash, lib: opened.lib, document: await task.promise};
      }
      const page = await pdf.document.getPage(number);
      const vp = page.getViewport({scale: 1});
      if (![vp.width, vp.height].every(v => v >= 20 && v <= 20000)) throw err('pdf');
      const display = page.getViewport({scale: Math.min(2, 1700 / Math.max(vp.width, vp.height))});
      const image = document.createElement('canvas');
      image.width = Math.ceil(display.width); image.height = Math.ceil(display.height);
      await page.render({canvasContext: image.getContext('2d'), viewport: display, background:'#fff'}).promise;
      if (rendering !== version || !dialog.open || scope() !== owner) return;
      let outlines;
      try { outlines = window.FloorPlanIntake?.pdfVectorExtract(await page.getOperatorList(), pdf.lib.OPS); }
      catch { /* The rendered page is still usable with manual points. */ }
      if (rendering !== version || !dialog.open || scope() !== owner) return;
      snap = outlines ? [...outlines.rects.flat(), ...outlines.heavy.flat(), ...outlines.light.flat()]
        .slice(0, 18000).map(p => vp.convertToViewportPoint(p.x, p.y))
        .filter(p => p[0] >= 0 && p[1] >= 0 && p[0] <= vp.width && p[1] <= vp.height) : [];
      viewport = {size: [vp.width, vp.height], rotation: page.rotate};
      canvas.width = image.width; canvas.height = image.height;
      canvas.getContext('2d').drawImage(image, 0, 0);
      svg.setAttribute('viewBox', '0 0 ' + vp.width + ' ' + vp.height);
      zoom.value = '1';
      sheet.style.width = '100%';
      viewer.scrollTo(0,0);
      const stored = currentRecords().find(m => m.id === measurement) || currentRecords().at(-1);
      if (stored) {
        primary = stored.primary; check = stored.check;
        config = M.calibration(primary, check, viewport.size);
      }
      tool.value = config ? 'area' : 'primary';
      rendered = true;
      drawOverlay();
      setStatus(provenance(revision, number) + (config ? '' : ' · ' + t('Pendiente de calibrar', 'Calibration pending', '待校准')));
    } finally { if (rendering === version) update(); }
  }
  revisions.onchange = () => { const hash = revisions.value; run(() => showPage(hash, 1, null)); };
  pages.onchange = () => { const page = Number(pages.value); run(() => showPage(activeHash, page, null)); };
  zoom.onchange = () => { sheet.style.width = +zoom.value * 100 + '%'; };
  tool.onchange = () => { draft = []; drawOverlay(); update(); };

  function mark(name, attrs) {
    const n = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [k,v] of Object.entries(attrs)) n.setAttribute(k, v);
    svg.append(n);
  }
  function drawShape(kind, points, closed, tone, strong = false) {
    if (kind !== 'count' && points.length > 1) mark(closed ? 'polygon' : 'polyline', {
      points: points.map(p => p.join(',')).join(' '), fill: closed && strong ? tone+'25' : 'none', stroke: tone,
      'stroke-width': strong ? 3 : 1.8, 'stroke-dasharray':kind === 'hole' ? '4 3' : '',
      'vector-effect': 'non-scaling-stroke',
    });
    for (const [x,y] of points) mark('circle', {cx:x,cy:y,r:kind === 'count' ? 4 : 2,fill:tone});
  }
  function drawOverlay() {
    svg.replaceChildren();
    for (const ref of [primary, check]) if (ref) drawShape('line', ref.points, false, '#096486');
    for (const m of currentRecords()) {
      const on = m.id === selected;
      drawShape(m.kind, m.points, m.kind === 'area', '#18796d', on);
      for (const h of m.holes) drawShape('hole', h, true, '#18796d', on);
    }
    if (outer) {
      drawShape('area', outer, true, '#a15820');
      for (const h of holes) drawShape('hole', h, true, '#a15820');
    }
    drawShape(tool.value, draft, false, '#a15820');
  }
  svg.onclick = event => {
    if (!rendered || busy || draft.length >= 80) return;
    const matrix = svg.getScreenCTM();
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    if (p.x < 0 || p.y < 0 || p.x > viewport.size[0] || p.y > viewport.size[1]) return;
    let selectedPoint = [p.x, p.y], best = 8;
    if (snapToggle.checked) for (const candidate of snap) {
      const at = new DOMPoint(...candidate).matrixTransform(matrix);
      const distance = Math.hypot(at.x - event.clientX, at.y - event.clientY);
      if (distance < best) { best = distance; selectedPoint = candidate; }
    }
    draft.push(selectedPoint);
    drawOverlay(); update();
  };

  async function finishTrace(event) {
    const mode = tool.value;
    if (mode === 'primary' || mode === 'check') {
      const metresValue = metres.valueAsNumber, distance = draft.length === 2 ? Math.hypot(draft[0][0]-draft[1][0], draft[0][1]-draft[1][1]) : 0;
      if (distance < 10 || !(metresValue > 0) || metresValue > 10000) throw err('calibration');
      const ref = {points:draft, metres:metresValue};
      if (mode === 'primary') { primary = ref; check = config = null; outer = null; holes = []; tool.value = 'check'; }
      else { config = M.calibration(primary, ref, viewport.size); check = config.check; tool.value = 'area'; }
      metres.value = '';
    } else {
      if (!config) throw err('calibration');
      if (mode === 'area' && !outer) {
        outer = M.measure({kind:'area', points:draft, holes:[]}, config.scale, viewport.size).points;
      } else if (mode === 'hole') {
        if (!outer) throw err('deduction');
        holes = M.measure({kind:'area', points:outer, holes:[...holes, draft]}, config.scale, viewport.size).holes;
        tool.value = 'area';
      } else {
        const raw = {kind:mode, hash:activeHash, page:pageNo, ...viewport, primary, check,
          points: mode === 'area' ? outer : draft, holes:mode === 'area' ? holes : []};
        const before = signature(app.project);
        const measurement = await write(before, event, d => M.record(d, raw, id()));
        selected = measurement.id;
        outer = null; holes = [];
        item.value = '';
        setStatus(t('Medición guardada para revisión', 'Measurement saved for review', '测量已保存以供审核') + ' · ' + amount(measurement.value, measurement.unit));
      }
    }
    draft = [];
    drawOverlay();
  }
  async function bindMeasurement(event) {
    const m = currentRecords().find(row => row.id === selected);
    if (!m) throw err('binding');
    const choice = item.value;
    const current = window.FloorPlanBudgetUI?.current()?.budget.items.find(line => line.id === choice);
    const title = choice === 'new' ? newName.value.trim() : current?.description;
    if (!title || (choice !== 'new' && current?.quantity.unit !== m.unit)) throw err('binding');
    const target = choice === 'new' ? id() : choice;
    await write(signature(app.project), event, d => M.bind(d, target, m.id, m.unit, title, choice === 'new'));
    item.value = target;
    setStatus(t('Cantidad vinculada a la partida.', 'Quantity linked to the budget item.', '数量已链接到预算项。'));
  }

  function open(itemId, back) {
    if (dialog.open) return;
    session++;
    owner = scope(); focusFrom = document.activeElement; returnTo = back;
    busy = rendered = false; selected = null; activeHash = null; snap = []; item.value = ''; newName.value = '';
    translate();
    dialog.showModal();
    try {
      const origin = itemId && M.origin(app.project, itemId);
      const newest = origin?.revision || doc().revisions.at(-1);
      if (newest) run(() => showPage(newest.hash, origin?.measurement.page || 1, origin?.measurement.id));
      else { update(); setStatus(t('Adjunta el PDF que quieres medir.', 'Attach the PDF you want to measure.', '请附加要测量的 PDF。')); }
    } catch (error) { setStatus(errorText(error), true); }
    heading.focus();
  }
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    session++;
    rendering++;
    task?.destroy().catch(() => {});
    task = pdf = null;
    const back = returnTo; returnTo = null;
    if (back && owner === scope()) back();
    else if (focusFrom?.isConnected) focusFrom.focus({preventScroll: true});
  });
  window.addEventListener('floorplan-project-switched', () => { if (dialog.open) dialog.close(); });

  function budgetQuantities(project) {
    try {
      return M.read(project).bindings.map(row => {
        const source = M.origin(project, row.itemId);
        if (!source) return null;
        const {revision, measurement} = source;
        const quantity = B.manualQuantity({value: measurement.value, unit: measurement.unit, status: 'measured', label: legend(revision, measurement)});
        quantity.source.pdf = {projectId:project.id, measurementId:measurement.id, hash:measurement.hash, page:measurement.page, revision:revision.number};
        return {key:row.itemId, chapter:M.CHAPTER, description:safeName(row.title || kindLabel(measurement.kind)),
          quantity, waste:0, standalone:row.standalone};
      }).filter(Boolean);
    } catch { return []; }
  }

  function isCurrentSource(record, item) {
    const source = item.quantity.source.pdf;
    return !!record && source?.measurementId === record.measurement.id && source.hash === record.measurement.hash;
  }
  async function marked(item) {
    const ownership = scope(), record = M.origin(app.project, item.id);
    if (!isCurrentSource(record, item)) throw err('stale');
    const {revision:r, measurement:m} = record;
    const {loaded} = await documentTask(await sourceBytes(r));
    try {
      const pdf = await loaded.promise, page = await pdf.getPage(m.page);
      const base = page.getViewport({scale:1});
      if (base.rotation !== m.rotation || m.size.some((v,i) => Math.abs(v - [base.width, base.height][i]) > 1e-6)) throw err('origin');
      const scale = Math.min(3, 2400 / Math.max(base.width, base.height));
      const vp = page.getViewport({scale}), image = document.createElement('canvas');
      const pad = Math.ceil(99*scale);
      image.width = Math.ceil(vp.width); image.height = Math.ceil(vp.height)+pad;
      const ctx = image.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0,0,image.width,image.height);
      await page.render({canvasContext:ctx, viewport:vp, background:'#fff'}).promise;
      ctx.save(); ctx.scale(scale, scale); ctx.lineWidth = 1.6; ctx.strokeStyle = '#13766b';
      const polygon = (points, closed) => {
        ctx.beginPath();
        points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
        if (closed) ctx.closePath();
        ctx.stroke();
      };
      if (m.kind === 'area') {
        ctx.beginPath();
        for (const ring of [m.points,...m.holes]) {
          ctx.moveTo(...ring[0]);
          for (const point of ring.slice(1)) ctx.lineTo(...point);
          ctx.closePath();
        }
        ctx.fillStyle = '#13766b24';
        ctx.fill('evenodd');
      }
      if (m.kind === 'count') for (const [x,y] of m.points) {ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.stroke();}
      else polygon(m.points, m.kind === 'area');
      ctx.setLineDash([4,3]);
      for (const h of m.holes) polygon(h,true);
      ctx.setLineDash([]);
      ctx.strokeStyle = '#095f88';
      for (const ref of [m.primary,m.check]) polygon(ref.points,false);
      ctx.restore();
      const y = image.height-pad;
      ctx.fillStyle = '#153f44'; ctx.fillRect(0,y,image.width,pad);
      ctx.save(); ctx.translate(0,y); ctx.scale(scale,scale);
      ctx.fillStyle = '#fff';
      const lines = [
        ['bold 16px system-ui', 'RUBIK · ' + t('Plano de mediciones', 'Marked measurement sheet', '测量图纸')],
        ['12px system-ui', safeName(item.description) + ' · ' + amount(m.value,m.unit)],
        ['11px system-ui', legend(r,m)],
        ['11px system-ui', t('Cotas de control', 'Control dimensions', '控制尺寸') + ' · ' +
          amount(m.primary.metres,'m') + ' / ' + amount(m.check.metres,'m') + ' · ' +
          t('desviación', 'deviation', '偏差') + ' ' + number(m.error*100) + ' %'],
        ['9px monospace', 'SHA-256 ' + r.hash],
      ];
      lines.forEach(([font,line], i) => {ctx.font=font;ctx.fillText(line,14,20+i*17,Math.max(1,base.width-28));});
      ctx.restore();
      const jpeg = await new Promise(resolve => image.toBlob(resolve, 'image/jpeg', 0.94));
      if (!jpeg) throw err('pdf');
      const output = X.fromJpeg(new Uint8Array(await jpeg.arrayBuffer()), [image.width,image.height], [base.width,base.height+pad/scale]);
      if (ownership !== scope() || !isCurrentSource(M.origin(app.project,item.id), item)) throw err('stale');
      const link = el('a', document.body, {href:URL.createObjectURL(output), download:'rubik-medicion-R'+r.number+'-hoja-'+m.page+'.pdf'});
      link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(link.href),4000);
    } finally { await loaded.destroy(); }
  }

  window.FloorPlanPdfMeasurementUI = {open, budgetQuantities, labelFor(item) {
    const record = M.origin(app.project, item.id);
    return isCurrentSource(record,item) ? legend(record.revision,record.measurement) : null;
  }, async download(item) {
    try { await marked(item); return null; } catch (error) { return errorText(error); }
  }};
})();
