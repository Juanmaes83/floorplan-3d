(function () {
  'use strict';
  const M = window.FloorPlanPdfMeasurements, app = window.FloorPlanApp, B = window.FloorPlanBudget;
  if (!M || !app || !B || window.RUBIK_DELIVERY) return;
  const X = window.FloorPlanPdfMeasurementExport, C = window.FloorPlanPdfRevisionCompare;
  const t = (es, en, zh) => typeof LANG === 'string' && LANG === 'en' ? en : typeof LANG === 'string' && LANG === 'zh' ? zh : es;
  const safeName = name => window.FloorPlanDisplayName?.(name) || String(name).replace(/[\u3400-\u9fff]/g, '');
  const unit = id => ({m2: 'm²', m: 'm', unit: t('ud', 'pcs', '件')})[id];
  const number = value => new Intl.NumberFormat(t('es-ES', 'en-GB', 'zh-CN'), {maximumFractionDigits: 3}).format(value);
  const amount = (value, id) => number(value) + ' ' + unit(id);
  const kindLabel = kind => ({
    area: t('Superficie', 'Area', '面积'), line: t('Longitud', 'Length', '长度'), count: t('Recuento', 'Count', '计数'),
  })[kind];
  const provenance = (revision, page) => 'R' + revision.number + ' · ' + t('Hoja ', 'Sheet ', '页 ') + page;
  const reviewName = kind => ({
    note:t('Nota','Note','备注'), dimension:t('Cota de comprobación','Check dimension','校核尺寸'),
    clarification:t('Aclaración','Clarification','澄清'),
  })[kind];
  const reviewKinds = ['note','dimension','clarification'];
  const reviewMode = () => reviewKinds.includes(tool.value);
  const reviewLine = m => reviewName(m.kind) + (m.kind === 'dimension' ? ' · ' + amount(m.metres,'m') : '');
  const reviewText = value => String(value || '').replace(typeof LANG === 'string' && LANG === 'zh'
    ? /[\u0000-\u001f]/g : /[\u0000-\u001f\u3400-\u9fff\uf900-\ufaff\u{20000}-\u{323af}]/gu,' ').trim();
  const noRoom = () => t('Sin estancia asignada','No room assigned','未分配房间');
  const roomName = room => room ? (window.FloorPlanDisplayName?.(room.name,'room') || safeName(room.name)
    || t('Estancia','Room','房间')) : noRoom();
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
    comparison: () => t('Elige dos revisiones en orden y confirma que las hojas corresponden.', 'Choose two revisions in order and confirm that the sheets correspond.', '按顺序选择两个修订并确认图纸对应。'),
    'comparison-frame': () => t('Las hojas tienen distinto encuadre, escala de página o rotación. Requieren registro previo.', 'The sheets have different page bounds, scale or rotation. Register them before comparing.', '图纸的范围、比例或旋转不同，请先配准。'),
    'comparison-limit': () => t('Este proyecto ha alcanzado el límite de comparaciones guardadas.', 'This project has reached its saved comparison limit.', '此项目已达到保存比较的上限。'),
    'review-text': () => t('Escribe un texto de hasta 240 caracteres.', 'Enter up to 240 characters.', '请输入不超过 240 个字符的文本。'),
    'review-target': () => t('Vincula la aclaración a una medición de esta hoja.', 'Link the clarification to a measurement on this sheet.', '请将澄清关联到本页测量。'),
    'review-limit': () => t('Se ha alcanzado el límite de marcas de esta hoja o proyecto.', 'This sheet or project has reached its mark limit.', '已达到此页或项目的标记上限。'),
    'review-mark': () => t('La marca ya no está disponible en esta hoja.', 'This mark is no longer available on this sheet.', '该标记已不在此页。'),
    'review-pending': () => t('Hay una aclaración pendiente en la medición propuesta o en la que justifica la partida. Resuélvela en su hoja de origen.', 'The proposed or applied measurement has a pending clarification. Resolve it on its source sheet.', '建议或已应用的测量有待澄清项。请回到源图纸处理。'),
    'room-assignment': () => t('Selecciona una estancia del plano activo.', 'Choose a room from the active plan.', '请选择当前平面的房间。'),
    storage: () => t('No se pudieron guardar o verificar los datos de medición.', 'Measurement data could not be saved or verified.', '无法保存或验证测量数据。'),
  };
  const errorText = error => errors[error?.code]?.() || (error?.name==='QuotaExceededError'?t('Sin espacio local para el PDF. Libera espacio y vuelve a adjuntar.','Insufficient storage for PDF. Free space and retry.','本地空间不足，请释放空间后重试。'):error?.name==='NotReadableError'?t('No se puede leer el archivo. Vuelve a seleccionarlo.','File unreadable. Select it again.','无法读取文件，请重新选择。'):errors.storage());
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
  const compareOpen = button(sourceRow, '', openComparison, 'pdfComparisonOpen');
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
  const noteText = el('textarea',null,{maxLength:240,rows:2,id:'pdfReviewText'});
  const noteLabel = el('label',side);
  const noteTarget = el('select',null,{id:'pdfReviewTarget'});
  const targetLabel = el('label',side);
  const hint = el('p', side);
  const drawingActions = el('div', side, {className: 'pdfm-row'});
  const finish = button(drawingActions, '', event => run(() => finishTrace(event)), 'pdfMeasurementFinish');
  const undo = button(drawingActions, '', () => { draft.pop(); drawOverlay(); update(); }, 'pdfMeasurementUndoPoint');
  const clear = button(drawingActions, '', () => { draft = []; drawOverlay(); update(); }, 'pdfMeasurementClearPoints');
  const snapToggle = el('input', null, {type: 'checkbox', id: 'pdfMeasurementSnap', checked: true});
  const snapLabel = el('label', side);
  const savedHeading = el('h3', side);
  const rows = el('ul', side, {className: 'pdfm-traces'});
  const marksHeading = el('h3',side);
  const marksList = el('ul',side,{className:'pdfm-review-list',id:'pdfReviewMarks'});
  const form = el('div', side, {className: 'pdfm-binding'});
  const roomControls = el('div',form,{className:'pdfm-row'});
  const roomSelect = el('select',null,{id:'pdfMeasurementRoom'});
  const roomLabel = el('label',roomControls);
  const roomSave = button(roomControls,'',event => {
    const measurementId = selected, roomId = roomSelect.value;
    run(async () => {
      await write(signature(app.project),event,(d,project) => M.assignRoom(project,d,measurementId,roomId));
      setStatus(t('Estancia de la medición actualizada.','Measurement room updated.','测量房间已更新。'));
    });
  },'pdfMeasurementRoomSave');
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

  const compareDialog = el('dialog', document.body, {className:'ai-render-dialog pdfm-dialog', id:'pdfComparisonDialog'});
  const compareHead = el('div', compareDialog, {className:'ai-render-head'});
  const compareTitle = el('h2', compareHead, {id:'pdfComparisonTitle'});
  compareDialog.setAttribute('aria-labelledby', compareTitle.id);
  const compareClose = button(compareHead, '', () => compareDialog.close());
  const compareControls = el('div', compareDialog, {className:'pdfm-row'});
  const handles = ['Before','After'].map(part => ({
    revLabel: el('label',compareControls), rev: el('select',null,{id:'pdfComparison'+part+'Revision'}),
    pageLabel: el('label',compareControls), page: el('select',null,{id:'pdfComparison'+part+'Page'}),
  }));
  const compareStatus = el('p', compareDialog, {className:'pdfm-status', id:'pdfComparisonStatus'});
  compareStatus.setAttribute('role','status');
  const viewControls = el('div', compareDialog, {className:'pdfm-row'});
  const compareZoomButton = button(viewControls, '', () => setComparisonZoom(previews.dataset.zoom !== 'true'), 'pdfComparisonZoom');
  const previews = el('div', compareDialog, {className:'pdfm-comparison'});
  const previewSheets = handles.map(() => {
    const figure = el('figure',previews);
    const frame = el('div',figure,{className:'pdfm-comparison-frame'});
    return {frame,image:el('canvas',frame),caption:el('figcaption',figure)};
  });
  const compareActions = el('div', compareDialog, {className:'pdfm-row'});
  const aligned = el('input',null,{type:'checkbox', id:'pdfComparisonAligned'});
  const alignLabel = el('label',compareActions);
  const compareRun = button(compareActions, '', () => {
    try { compareInk(); }
    catch (error) {
      comparisonResult = null;
      compareSave.disabled = true;
      comparisonStatus(errorText(error),true);
    }
  }, 'pdfComparisonRun');
  const compareRows = el('ul', compareDialog, {id:'pdfComparisonResults'});
  const compareSave = button(compareDialog, '', saveComparison, 'pdfComparisonSave');
  compareSave.classList.add('primary');
  let comparisonTicket = 0, comparisonInput, comparisonResult, comparisonBusy = false;

  let owner, returnTo, focusFrom, session = 0, rendering = 0, busy = false, rendered = false, task, pdf, viewport, snap = [];
  let activeHash, pageNo = 1, primary, check, config, draft = [], outer = null, holes = [], selected;

  const inspection = window.FloorPlanPdfInspectionUI?.create({
    el, button, t, sourceRow,
    state: () => ({open:dialog.open, owner:scope(), hash:activeHash, page:pageNo,
      revision:byHash(activeHash)?.number, busy, rendered}),
    openPdf: async hash => documentTask(await sourceBytes(byHash(hash))),
    reveal: hit => run(async () => {
      if (activeHash !== hit.hash || pageNo !== hit.page) await showPage(hit.hash, hit.page, null);
      drawOverlay();
      svg.querySelector('[data-pdf-citation]')?.scrollIntoView({block:'center', inline:'center'});
    }),
    count: (points, source) => {
      if (!rendered || busy || !config || draft.length || outer || source.owner !== scope()
        || source.hash !== activeHash || source.page !== pageNo) return false;
      tool.value = 'count';
      draft = points;
      drawOverlay(); update();
      setStatus(t('Recuento en borrador. Guarda la medición para poder vincularla.', 'Draft count. Save the measurement before linking it.', '计数草稿。保存测量后可关联。'));
      return true;
    },
    attach: (file,event,registration) => run(() => attach(file,event,registration)),
  });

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
    compareOpen.textContent = t('Comparar revisiones', 'Compare revisions', '比较修订');
    labelText(revLabel, revisions, t('Revisión del PDF', 'PDF revision', 'PDF 修订'));
    labelText(pageLabel, pages, t('Hoja', 'Sheet', '页'));
    labelText(zoomLabel, zoom, t('Zoom del plano', 'Plan zoom', '图纸缩放'));
    optionList(zoom, [['1', '100 %'], ['2', '200 %'], ['3', '300 %']], '1');
    labelText(toolLabel, tool, t('Acción en el plano', 'Plan action', '图纸操作'));
    labelText(metresLabel, metres, t('Cota en metros', 'Known distance in metres', '已知距离（米）'));
    labelText(noteLabel,noteText,t('Texto de la marca','Mark text','标记文字'));
    labelText(targetLabel,noteTarget,t('Medición que requiere aclaración','Measurement requiring clarification','待澄清的测量'));
    marksHeading.textContent = t('Marcas de revisión','Review marks','审阅标记');
    labelText(snapLabel, snapToggle, t('Ajustar a extremos vectoriales', 'Snap to vector endpoints', '吸附到矢量端点'));
    labelText(roomLabel,roomSelect,t('Estancia de la medición','Measurement room','测量所属房间'));
    roomSave.textContent = t('Guardar estancia','Save room','保存房间');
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
      ...reviewKinds.map(k => [k, reviewName(k)]),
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
    compareOpen.hidden = !C || doc().revisions.length < 2;
    compareOpen.disabled = busy;
    inspection?.update();
    zoomLabel.hidden = !rendered;
    viewer.hidden = !rendered;
    side.hidden = !revision;
    snapLabel.hidden = !snap.length;
    metresLabel.hidden = !['primary', 'check'].includes(tool.value);
    noteLabel.hidden = !reviewMode();
    targetLabel.hidden = tool.value !== 'clarification';
    noteText.disabled = noteTarget.disabled = busy || !rendered;
    if (!targetLabel.hidden) {
      optionList(noteTarget,[['',t('Elige una medición','Choose a measurement','选择测量')],...currentRecords().map((m,i) =>
        [m.id, (i+1)+'. '+kindLabel(m.kind)+' · '+amount(m.value,m.unit)])],noteTarget.value);
    }
    revisions.disabled = pages.disabled = zoom.disabled = input.disabled = upload.disabled = busy;
    tool.disabled = busy || !rendered;
    const recordingArea = tool.value === 'area' && !outer;
    finish.textContent = tool.value === 'primary' || tool.value === 'check' ? t('Guardar cota', 'Save reference', '保存参考尺寸')
      : recordingArea ? t('Cerrar contorno', 'Close outline', '闭合轮廓')
        : tool.value === 'hole' ? t('Añadir deducción', 'Add deduction', '添加扣除') : t('Guardar medición', 'Save measurement', '保存测量');
    finish.disabled = busy || !rendered || (draft.length === 0 && !(tool.value === 'area' && outer));
    if (reviewMode()) {
      finish.textContent = t('Guardar marca','Save mark','保存标记');
      updateReviewInput();
    }
    undo.disabled = clear.disabled = busy || !draft.length;
    const descriptions = {
      primary: t('Marca los dos extremos de una cota e indica su distancia.', 'Mark both endpoints and enter the distance.', '标记尺寸的两个端点并输入距离。'),
      check: t('Comprueba la escala con una cota en otra dirección.', 'Check the scale in another direction.', '用另一个方向的尺寸检查比例。'),
      area: outer ? t('Guarda la superficie o usa Deducción para añadir huecos.', 'Save the area or use Deduction to add holes.', '保存面积或使用扣除添加孔洞。')
        : t('Marca los vértices del contorno en orden.', 'Mark the outline vertices in order.', '按顺序标记轮廓顶点。'),
      line: t('Marca los extremos y cambios de dirección.', 'Mark endpoints and bends.', '标记端点和转角。'),
      count: t('Marca una vez el centro de cada elemento.', 'Mark each element once.', '每个元素仅标记一次。'),
      hole: t('Dibuja el hueco dentro del contorno.', 'Draw the hole inside the outline.', '在轮廓内绘制孔洞。'),
      note:t('Marca un punto. La nota queda en el proyecto.','Mark one point. The note stays in the project.','标记一点，备注保存在项目中。'),
      dimension:t('Con la escala comprobada, marca dos extremos. La cota es informativa.','With the scale verified, mark two endpoints. This dimension is informational.','核实比例后标记两端。此尺寸仅供参考。'),
      clarification:t('Marca un punto y elige qué medición queda pendiente.','Mark a point and choose which measurement needs review.','标记一点并选择待澄清的测量。'),
    };
    hint.textContent = (revision?provenance(revision,pageNo)+' · '+(!config?t('Escala pendiente','Scale pending','待校准')+' · ':''):'')+(config ? t('Escala verificada', 'Scale verified', '比例已核实') + ' · ' + number(config.error*100) + ' %. ' : '') + descriptions[tool.value];
    renderSaved();
    renderReviewMarks();
  }
  function renderReviewMarks() {
    const marks = M.reviewMarks(doc(),activeHash,pageNo);
    marksHeading.hidden = marksList.hidden = marks.length === 0;
    marksList.replaceChildren(...marks.map((m,i) => {
      const row = el('li',null);
      row.dataset.reviewMark = m.id;
      text('strong',row,(i+1)+'. '+reviewLine(m));
      if (m.text) text('p',row,reviewText(m.text));
      if (m.kind === 'clarification') {
        text('p',row,m.answer ? t('Resuelta','Resolved','已解决') : t('Pendiente de aclaración','Clarification pending','待澄清'));
        if (m.answer) text('p',row,reviewText(m.answer));
        else {
          const details = el('details',row);
          text('summary',details,t('Resolver aclaración','Resolve clarification','解决澄清'));
          const answer = el('textarea',null,{maxLength:240,rows:2});
          label(details,t('Respuesta','Resolution','答复'),answer);
          const save = button(details,t('Guardar resolución','Save resolution','保存答复'),event => {
            const response = answer.value;
            run(async () => {
              await write(signature(app.project),event,d => M.resolveReviewMark(d,m,m.id,response));
              setStatus(t('Aclaración resuelta.','Clarification resolved.','澄清已解决。'));
            });
          });
          save.disabled = true;
          answer.disabled = busy;
          answer.oninput = () => {save.disabled = busy || !answer.value.trim();};
        }
      }
      return row;
    }));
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
    const rooms = app.project.rooms ?? [];
    const assigned = M.measurementRoom(app.project,m)?.id || '';
    optionList(roomSelect,[['',noRoom()],...rooms.map(room => [room.id,roomName(room)])],assigned);
    roomSelect.disabled = busy || !rendered;
    roomSave.disabled = true;
    roomSelect.onchange = () => {roomSave.disabled = busy || roomSelect.value === assigned;};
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
    const pending = M.pendingClarification(doc(),selected,item.value);
    apply.disabled = busy || !rendered || pending || !item.value || (item.value === 'new' && !newName.value.trim());
    bindingInfo.textContent = pending ? errors['review-pending']() : item.value && item.value !== 'new'
      ? t('Sustituye la cantidad de esta partida. Se conservan el precio y su fuente.',
        'Replace the quantity of this item. Its price and price source are kept.', '替换该预算项的数量，保留其价格和价格来源。')
      : t('La cantidad entra revisada. El precio se prepara en Presupuestar.', 'The quantity is reviewed. Set the price in Budget.', '数量已审核。请在预算中设置价格。');
  }
  const updateReviewInput = () => {
    const dimension = tool.value === 'dimension';
    finish.disabled = busy || !rendered || draft.length !== (dimension ? 2 : 1)
      || (dimension ? !config : !noteText.value.trim()) || (tool.value === 'clarification' && !noteTarget.value);
  };
  noteText.oninput = noteTarget.onchange = updateReviewInput;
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
        result = change(next,project);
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
  async function attach(file, event, registration) {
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
      if (!byHash(hash)) await write(previous, event, d => M.addRevision(d, {hash, pages: pageCount, name: file.name, registration}));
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
    noteText.value = noteTarget.value = '';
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
  tool.onchange = () => { draft = []; noteText.value = noteTarget.value = ''; drawOverlay(); update(); };

  function comparisonStatus(message, bad = false) {
    compareStatus.textContent = message;
    compareStatus.dataset.error = String(bad);
  }

  function compareReferences() {
    return handles.map(({rev,page}) => ({hash:rev.value,page:Number(page.value)}));
  }

  function updateComparePages(handle, page) {
    const revision = byHash(handle.rev.value);
    const count = revision?.pages || 0;
    optionList(handle.page, Array.from({length:count}, (_,i) => [String(i+1),String(i+1)]),
      String(Math.max(1,Math.min(count,page))));
  }

  function setComparisonZoom(zoomed) {
    previews.dataset.zoom = String(zoomed);
    compareZoomButton.setAttribute('aria-pressed',String(zoomed));
    compareZoomButton.textContent = t('Ampliar hojas','Zoom sheets','放大图纸');
    previewSheets.forEach(({frame}) => frame.scrollTo(0,0));
  }

  function openComparison() {
    if (busy || compareDialog.open) return;
    const revisions = doc().revisions, active = byHash(activeHash);
    const base = active && active !== revisions.at(-1) ? active : revisions.at(-2);
    const next = revisions.at(-1);
    if (!base || !next) return;
    compareTitle.textContent = compareOpen.textContent;
    compareClose.textContent = close.textContent;
    compareRun.textContent = t('Detectar cambios', 'Detect changes', '检测变化');
    compareSave.textContent = t('Guardar comparación', 'Save comparison', '保存比较');
    labelText(alignLabel,aligned,t('Estas hojas muestran la misma planta y están alineadas.',
      'These sheets show the same plan and are aligned.', '这些图纸显示同一平面并已对齐。'));
    handles.forEach((handle,i) => {
      labelText(handle.revLabel,handle.rev,i ? t('Revisión nueva','New revision','新修订') : t('Revisión anterior','Earlier revision','旧修订'));
      labelText(handle.pageLabel,handle.page,i ? t('Hoja nueva','New sheet','新图纸') : t('Hoja anterior','Earlier sheet','旧图纸'));
      optionList(handle.rev,revisions.map(r => [r.hash,'R'+r.number+' · '+safeName(r.name)]),(i ? next : base).hash);
      updateComparePages(handle,pageNo);
      handle.rev.onchange = () => {updateComparePages(handle,Number(handle.page.value)); prepareComparison();};
      handle.page.onchange = prepareComparison;
    });
    compareDialog.showModal();
    prepareComparison();
  }

  function makeCanvas(width,height) {
    return el('canvas',null,{width,height});
  }

  async function renderComparisonSheet(ref) {
    const {loaded} = await documentTask(await sourceBytes(byHash(ref.hash)));
    try {
      const pdf = await loaded.promise, page = await pdf.getPage(ref.page);
      const vp = page.getViewport({scale:1});
      if (![vp.width,vp.height].every(v => v >= 20 && v <= 20000)) throw err('pdf');
      const display = page.getViewport({scale:Math.min(3,C.MAX_SIDE / Math.max(vp.width,vp.height))});
      const image = makeCanvas(Math.ceil(display.width),Math.ceil(display.height));
      await page.render({canvasContext:image.getContext('2d',{willReadFrequently:true}),viewport:display,background:'#fff'}).promise;
      return {image, frame:{view:page.view,rotate:page.rotate,userUnit:page.userUnit}, size:[vp.width,vp.height]};
    } finally { await loaded.destroy(); }
  }

  function showCompareSheet(index, image, ref, rects, cols) {
    const {image:target,caption} = previewSheets[index], ctx = target.getContext('2d');
    target.width = image.width; target.height = image.height;
    ctx.drawImage(image,0,0);
    ctx.fillStyle = index ? '#00836373' : '#bb275173';
    rects?.forEach((value,i) => {
      if (value) ctx.fillRect(i % cols * C.TILE,Math.floor(i / cols) * C.TILE,C.TILE,C.TILE);
    });
    caption.textContent = provenance(byHash(ref.hash),ref.page) + ' · ' + (index
      ? t('Añadido en verde','Added in green','绿色为新增') : t('Retirado en rosa','Removed in pink','粉色为移除'));
    target.setAttribute('aria-label',caption.textContent);
  }

  async function prepareComparison() {
    const ticket = ++comparisonTicket, refs = compareReferences(), version = signature(app.project);
    const current = () => ticket === comparisonTicket && compareDialog.open && owner === scope();
    const [before,after] = refs;
    comparisonInput = comparisonResult = null;
    previews.hidden = viewControls.hidden = true;
    setComparisonZoom(false);
    compareRows.replaceChildren();
    aligned.checked = false;
    aligned.disabled = compareRun.disabled = compareSave.disabled = true;
    if (byHash(before.hash)?.number >= byHash(after.hash)?.number) return comparisonStatus(errors.comparison(),true);
    comparisonStatus(t('Preparando las dos hojas…','Preparing both sheets…','正在准备两张图纸…'));
    try {
      const first = await renderComparisonSheet(before);
      if (!current()) return;
      const second = await renderComparisonSheet(after);
      if (!current()) return;
      showCompareSheet(0,first.image,before);
      showCompareSheet(1,second.image,after);
      previews.hidden = viewControls.hidden = false;
      if (!C.sameFrame(first.frame,second.frame)) throw err('comparison-frame');
      comparisonInput = {first,second,before,after,version};
      aligned.disabled = false;
      comparisonStatus(t('Comprueba ambas hojas antes de detectar cambios.','Check both sheets before detecting changes.','检测变化前请检查两张图纸。'));
    } catch (error) {
      if (current()) comparisonStatus(errorText(error),true);
    }
  }

  aligned.onchange = () => {
    compareRun.disabled = !aligned.checked || !comparisonInput;
    compareSave.disabled = !aligned.checked || !comparisonResult;
  };

  function compareInk() {
    if (!comparisonInput || !aligned.checked || comparisonBusy) return;
    const {first,second,before,after,version} = comparisonInput;
    if (owner !== scope() || signature(app.project) !== version) return comparisonStatus(errors.stale(),true);
    const {width,height} = first.image;
    const pixels = image => image.getContext('2d').getImageData(0,0,width,height).data;
    const result = C.differences(pixels(first.image),pixels(second.image),width,height);
    const measurements = M.comparisonMeasurements(doc(),before);
    const affected = C.affected(result,first.size,width,height,measurements,makeCanvas);
    showCompareSheet(0,first.image,before,result.removed,result.cols);
    showCompareSheet(1,second.image,after,result.added,result.cols);
    compareRows.replaceChildren(...measurements.map(m => {
      const binding = doc().bindings.find(row => row.measurementId === m.id);
      const message = affected.includes(m.id) ? t('Revisar medición','Review measurement','请复查测量')
        : t('Sin cambio detectado en el trazado','No visible change detected on trace','轨迹未检测到可见变化');
      return text('li',null,(binding?.title ? safeName(binding.title) : kindLabel(m.kind)) + ' · ' + amount(m.value,m.unit) + ' · ' + message);
    }));
    comparisonResult = {before,after,method:C.METHOD,affected};
    compareSave.disabled = false;
    const summary = measurements.length
      ? affected.length + ' / ' + measurements.length + ' ' + t('mediciones para revisar.','measurements to review.','个测量待复查。')
      : t('La hoja anterior no tiene mediciones aplicadas.','The earlier sheet has no applied measurements.','旧图纸没有已应用的测量。');
    comparisonStatus(summary + ' ' + t('Se conservan las cantidades y precios aplicados.','Applied quantities and prices are preserved.','已应用的数量与价格保持不变。'));
  }

  async function saveComparison(event) {
    if (!comparisonResult || !aligned.checked || comparisonBusy) return;
    const ticket = comparisonTicket;
    comparisonBusy = true;
    const controls = [compareClose,aligned,compareRun,compareSave,...handles.flatMap(h => [h.rev,h.page])];
    controls.forEach(control => {control.disabled = true;});
    try {
      await write(comparisonInput.version,event,d => M.saveComparison(d,comparisonResult));
      if (compareDialog.open && ticket === comparisonTicket) {
        compareDialog.close();
        setStatus(t('Comparación guardada. Consulta los avisos en Presupuestar.','Comparison saved. Check notices in Budget.','比较已保存，请在预算中查看提示。'));
      }
    } catch (error) {
      if (compareDialog.open && ticket === comparisonTicket) comparisonStatus(errorText(error),true);
    } finally {
      comparisonBusy = false;
      controls.forEach(control => {control.disabled = false;});
    }
  }

  compareDialog.addEventListener('cancel',event => { if (comparisonBusy) event.preventDefault(); });
  compareDialog.addEventListener('close',() => {
    if (compareDialog.open) return;
    comparisonTicket++;
    comparisonInput = comparisonResult = null;
    if (dialog.open) compareOpen.focus({preventScroll:true});
  });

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
    M.reviewMarks(doc(),activeHash,pageNo).forEach((m,i) => {
      drawShape(m.kind,m.points,false,'#374f9c');
      const [x,y] = m.points[0];
      mark('circle',{cx:x,cy:y,r:6,fill:'#374f9c'});
      mark('text',{x,y:y+2.2,fill:'#fff','font-size':6,'text-anchor':'middle','pointer-events':'none'});
      svg.lastElementChild.textContent = String(i+1);
    });
    drawShape(tool.value, draft, false, '#a15820');
    inspection?.overlay(activeHash,pageNo,svg);
  }
  svg.onclick = event => {
    const max = reviewMode() ? (tool.value === 'dimension' ? 2 : 1) : 80;
    if (!rendered || busy || draft.length >= max) return;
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
    if (reviewMode()) {
      const raw = {hash:activeHash,page:pageNo,...viewport,kind:mode,text:noteText.value,
        measurementId:noteTarget.value,points:draft,primary,check};
      await write(signature(app.project),event,d => M.addReviewMark(d,raw,id()));
      noteText.value = noteTarget.value = '';
      setStatus(t('Marca guardada en esta hoja.','Mark saved on this sheet.','标记已保存到此页。'));
    } else if (mode === 'primary' || mode === 'check') {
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
    if (compareDialog.open) compareDialog.close();
    inspection?.reset();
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
  function reviewAnnexOptions(item) {
    const record = M.origin(app.project,item.id);
    return isCurrentSource(record,item) ? M.annexMarks(doc(),record.measurement) : [];
  }

  function openReviewAnnex(item, trigger) {
    const projectScope = scope();
    const available = reviewAnnexOptions(item);
    if (!available.length) return;
    const annex = el('dialog',document.body,{id:'pdfReviewAnnexDialog',className:'ai-render-dialog pdfm-dialog pdfm-annex'});
    const head = el('div',annex,{className:'ai-render-head'});
    const title = text('h2',head,t('Anexo de revisión del plano','Plan review annex','图纸审阅附录'));
    title.id = 'pdfReviewAnnexTitle';
    annex.setAttribute('aria-labelledby',title.id);
    button(head,t('Cancelar','Cancel','取消'),() => annex.close());
    text('p',annex,t('Selecciona qué marcas incluir en el PDF para entregar. El plano marcado habitual se descarga por separado.',
      'Choose the marks to include in the delivery PDF. The standard marked plan is a separate download.',
      '选择要包含在交付 PDF 中的标记。普通标注图纸需单独下载。'));
    const options = el('div',annex,{className:'pdfm-annex-options'});
    const list = available.map(m => {
      const row = el('label',options);
      const input = el('input',row,{type:'checkbox',value:m.id});
      const hint = [reviewLine(m),reviewText(m.text),reviewText(m.answer)].filter(Boolean).join(' · ');
      text('span',row,hint);
      return input;
    });
    const status = text('p',annex,'');
    status.setAttribute('role','status');
    let waiting = false;
    const save = button(annex,t('Descargar selección en PDF','Download selected marks as PDF','下载所选标记 PDF'),async () => {
      const selected = list.filter(input => input.checked).map(input => input.value);
      if (waiting || !selected.length) return;
      waiting = save.disabled = true;
      list.forEach(input => {input.disabled = true;});
      status.textContent = t('Preparando PDF…','Preparing PDF…','正在准备 PDF…');
      try {
        await marked(item,selected,() => annex.open && scope() === projectScope);
        if (annex.open) annex.close();
      } catch (error) {
        if (annex.open) status.textContent = errorText(error);
      } finally {
        waiting = save.disabled = false;
        list.forEach(input => {input.disabled = false;});
      }
    },'pdfReviewAnnexDownload');
    save.classList.add('primary');
    save.disabled = true;
    options.onchange = () => {save.disabled = !list.some(input => input.checked);};
    const switchProject = () => annex.close();
    window.addEventListener('floorplan-project-switched',switchProject);
    annex.addEventListener('close',() => {
      window.removeEventListener('floorplan-project-switched',switchProject);
      annex.remove();
      if (trigger?.isConnected) trigger.focus({preventScroll:true});
    },{once:true});
    annex.showModal();
  }

  // Draw only the selected numbers on the original sheet, in the same point coordinate system as the trace.
  function drawSharedMarks(ctx, marks, bounds) {
    ctx.strokeStyle = ctx.fillStyle = '#374f9c';
    marks.forEach((m,i) => {
      const [[x,y],end] = m.points;
      if (end) {
        ctx.setLineDash([4,3]);
        ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(...end); ctx.stroke();
        ctx.setLineDash([]);
      }
      const bx = Math.min(bounds[0]-9,Math.max(9,x)), by = Math.min(bounds[1]-9,Math.max(9,y));
      if (bx !== x || by !== y) {
        ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(bx,by); ctx.stroke();
      }
      ctx.fillStyle = '#374f9c';
      ctx.beginPath(); ctx.arc(bx,by,8,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 9px system-ui';
      ctx.fillText(String(i+1),bx,by);
    });
  }

  function reviewAnnexPages(r,m,marks) {
    const pages = [];
    let ctx, y;
    function page() {
      const canvas = makeCanvas(1190,1684);
      pages.push(canvas);
      ctx = canvas.getContext('2d');
      ctx.scale(2,2);
      ctx.fillStyle = '#fff'; ctx.fillRect(0,0,595,842);
      ctx.fillStyle = '#153f44';
      ctx.font = 'bold 18px system-ui';
      ctx.fillText(t('Marcas de revisión seleccionadas','Selected review marks','所选审阅标记'),36,53);
      ctx.font = '11px system-ui';
      ctx.fillText(provenance(r,m.page),36,74);
      ctx.font = '9px monospace';
      ctx.fillText('SHA-256 '+r.hash,36,90);
      y = 124;
    }
    function lines(input) {
      const result = [];
      let line = '';
      for (const word of input.split(/\s+/u)) {
        const joined = line ? line+' '+word : word;
        if (ctx.measureText(joined).width <= 520) {line = joined; continue;}
        if (line) result.push(line);
        line = '';
        for (const letter of word) {
          if (ctx.measureText(line+letter).width > 520) {result.push(line); line = '';}
          line += letter;
        }
      }
      if (line) result.push(line);
      return result;
    }
    page();
    marks.forEach((mark,i) => {
      ctx.font = '11px system-ui';
      const body = [reviewText(mark.text),mark.answer ? t('Resolución: ','Resolution: ','答复：')+reviewText(mark.answer) : '']
        .filter(Boolean).flatMap(lines);
      if (y + 22 + body.length*17 > 800) page();
      ctx.fillStyle = '#374f9c';
      ctx.font = 'bold 12px system-ui';
      ctx.fillText((i+1)+'. '+reviewLine(mark),36,y);
      ctx.fillStyle = '#18292d'; ctx.font = '11px system-ui';
      for (const line of body) {y += 17; ctx.fillText(line,40,y);}
      y += 30;
    });
    return pages;
  }

  async function jpegPage(image,size) {
    const jpeg = await new Promise(resolve => image.toBlob(resolve,'image/jpeg',0.94));
    if (!jpeg) throw err('pdf');
    return {jpeg:new Uint8Array(await jpeg.arrayBuffer()),pixels:[image.width,image.height],size};
  }

  async function marked(item, selectedMarks = [], permitted = () => true) {
    const ownership = scope(), record = M.origin(app.project, item.id);
    if (!isCurrentSource(record, item)) throw err('stale');
    const {revision:r, measurement:m} = record;
    const selectMarks = () => reviewAnnexOptions(item).filter(mark => selectedMarks.includes(mark.id));
    const marks = selectedMarks.length ? selectMarks() : [];
    if (marks.length !== selectedMarks.length) throw err('stale');
    const marksSignature = JSON.stringify(marks);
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
      if (marks.length) drawSharedMarks(ctx,marks,m.size);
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
      const pages = [await jpegPage(image,[base.width,base.height+pad/scale])];
      if (marks.length) for (const annex of reviewAnnexPages(r,m,marks)) pages.push(await jpegPage(annex,[595,842]));
      const output = X.fromJpegs(pages);
      if (!permitted() || ownership !== scope() || !isCurrentSource(M.origin(app.project,item.id), item)
        || (marks.length && JSON.stringify(selectMarks()) !== marksSignature)) throw err('stale');
      const link = el('a', document.body, {href:URL.createObjectURL(output),
        download:'rubik-medicion-R'+r.number+'-hoja-'+m.page+(marks.length ? '-anexo.pdf' : '.pdf')});
      link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(link.href),4000);
    } finally { await loaded.destroy(); }
  }

  function renderBreakdown(parent,lines,{collapsed = false} = {}) {
    const data = M.breakdown(app.project,lines);
    if (!data.groups.length) return;
    const title = t('Mediciones PDF por hoja y estancia','PDF measurements by sheet and room','按图纸和房间的 PDF 测量');
    const panel = el(collapsed ? 'details' : 'section',parent,{className:'pdfm-breakdown'});
    text(collapsed ? 'summary' : 'h2',panel,title);
    const scroll = el('div',panel,{className:'pdfm-breakdown-table'});
    const table = el('table',scroll);
    table.setAttribute('aria-label',title);
    const headers = el('tr',el('thead',table));
    const labels = [t('Hoja y estancia','Sheet and room','图纸和房间'),t('Partida','Budget item','预算项'),
      t('Medición aplicada','Applied measurement','已应用测量'),t('Con merma','With waste','含损耗')];
    for (const label of labels) text('th',headers,label).scope = 'col';
    const subtotal = (row, entries) => {
      for (const key of ['value','budgetValue'])
        text('td',row,entries.map(item => amount(item[key],item.unit)).join(' · ')).className = 'pdfm-breakdown-num';
    };
    for (const {revision,page,room,items,totals} of data.groups) {
      const rows = el('tbody',table);
      const group = el('tr',rows);
      const heading = text('th',group,provenance(revision,page)+' · '+roomName(room));
      heading.colSpan = 2;
      heading.scope = 'rowgroup';
      subtotal(group,totals);
      for (const line of items) {
        const row = el('tr',rows);
        row.dataset.pdfBreakdownItem = line.id;
        text('td',row,'');
        text('th',row,safeName(line.description)).scope = 'row';
        subtotal(row,[line]);
      }
    }
    const totals = el('tr',el('tfoot',table));
    const label = text('th',totals,t('Total por unidad','Total by unit','按单位合计'));
    label.scope = 'row';
    label.colSpan = 2;
    subtotal(totals,data.totals);
  }

  window.FloorPlanPdfMeasurementUI = {open, budgetQuantities, openReviewAnnex, renderBreakdown,
    hasReviewAnnex:item => reviewAnnexOptions(item).length > 0, labelFor(item) {
    const record = M.origin(app.project, item.id);
    return isCurrentSource(record,item) ? legend(record.revision,record.measurement) : null;
  }, async download(item) {
    try { await marked(item); return null; } catch (error) { return errorText(error); }
  }};
})();
