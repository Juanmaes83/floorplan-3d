(function () {
  'use strict';
  const app = window.FloorPlanApp;
  const t = (es, en, zh) => ({ es, en, zh })[LANG] || es;
  const labels = () => ({
    'door-opening-width': t('Ancho de puerta', 'Door opening width', '门洞宽度'),
    'passage-opening-height': t('Altura de paso', 'Opening height', '通行高度'),
    'declared-room-height': t('Altura libre declarada', 'Declared clear height', '已声明净高'),
    'bedroom-area': t('Superficie de dormitorio', 'Bedroom area', '卧室面积'),
    'stair-width': t('Ancho de escalera', 'Stair width', '楼梯宽度'),
    'stair-headroom': t('Altura sobre escalera', 'Stair headroom', '楼梯净高')
  });
  function append(tag, parent, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    parent.append(node);
    return node;
  }
  const dialog = append('dialog', document.body, '', 'brand-dialog');
  dialog.id = 'planAnalysisDialog';
  dialog.setAttribute('aria-labelledby', 'planAnalysisTitle');
  let opener;
  dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));


  // Nombre reconocible de una puerta: tipo y estancias a ambos lados de su hueco (nunca el id interno).
  function openingName(src, id) {
    const proj = src.levels ? (src.levels.find(l => l.project?.openings?.some(o => o.id === id))?.project || app.project) : src;
    const o = proj.openings?.find(x => x.id === id), w = o && proj.walls?.find(x => x.id === o.wallId);
    const kind = o?.kind === 'sliding-door' ? t('Puerta corredera', 'Sliding door', '推拉门') : o?.kind === 'opening' ? t('Hueco de paso', 'Opening', '洞口') : t('Puerta', 'Door', '门');
    if (!o || !w) return kind;
    const L = Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y) || 1, f = (o.offsetMm + o.widthMm / 2) / L, cx = w.start.x + (w.end.x - w.start.x) * f, cy = w.start.y + (w.end.y - w.start.y) * f;
    const nx = -(w.end.y - w.start.y) / L, ny = (w.end.x - w.start.x) / L, d = (w.thicknessMm || 120) / 2 + 150;
    const inside = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = Array.isArray(poly[i]) ? poly[i] : [poly[i].x, poly[i].y], [xj, yj] = Array.isArray(poly[j]) ? poly[j] : [poly[j].x, poly[j].y]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
    const roomAt = (x, y) => proj.rooms?.find(r => inside(r.polygon || r.poly || [], x, y));
    const sides = [roomAt(cx + nx * d, cy + ny * d), roomAt(cx - nx * d, cy - ny * d)].filter(Boolean).map(r => window.FloorPlanDisplayName(r.name, r.family));
    const uniq = [...new Set(sides)];
    return uniq.length === 2 ? t(`${kind} entre ${uniq[0]} y ${uniq[1]}`, `${kind} between ${uniq[0]} and ${uniq[1]}`, `${uniq[0]}与${uniq[1]}之间的${kind}`) : uniq.length === 1 ? t(`${kind} de ${uniq[0]}`, `${kind} of ${uniq[0]}`, `${uniq[0]}的${kind}`) : kind;
  }
  // «Ver en el plano»: cierra el análisis, abre Diseñar en 2D, selecciona el elemento y lo centra en pantalla.
  async function show(sel, pt) {
    dialog.close(); window.FloorPlanProfessionalUI?.close?.(); if (app.viewMode !== '2d' && typeof setView === 'function') await setView('2d');
    if (typeof select === 'function') select(sel);
    if (pt && typeof view === 'object' && typeof applyView === 'function') { const svgEl = document.querySelector('#plan'); view.x0 = pt.x - svgEl.clientWidth / 2 / view.s; view.y0 = pt.y - svgEl.clientHeight / 2 / view.s; applyView(); }
  }
  function locate(id) { const p = app.project, o = p.openings.find(x => x.id === id), w = o && p.walls.find(x => x.id === o.wallId);
    let pt = null; if (w) { const L = Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y) || 1, f = (o.offsetMm + o.widthMm / 2) / L; pt = { x: w.start.x + (w.end.x - w.start.x) * f, y: w.start.y + (w.end.y - w.start.y) * f }; }
    show({ kind: 'opening', id }, pt); }
  function locatePiece(id) { const o = app.project.objects?.find(x => x.id === id); show({ kind: 'furn', id }, o?.position ? { x: o.position.x, y: o.position.y } : null); }
  function locateWall(id) { const w = app.project.walls.find(x => x.id === id); show({ kind: 'wall', id }, w ? { x: (w.start.x + w.end.x) / 2, y: (w.start.y + w.end.y) / 2 } : null); }
  function locateRoom(id) { const r = app.project.rooms.find(x => x.id === id), poly = (r?.polygon || []).map(q => Array.isArray(q) ? q : [q.x, q.y]);
    const pt = poly.length ? { x: poly.reduce((a, q) => a + q[0], 0) / poly.length, y: poly.reduce((a, q) => a + q[1], 0) / poly.length } : null; show({ kind: 'room', id }, pt); }

  // Con un edificio abierto se comprueba el edificio entero (plantas y escaleras); `app.levelContext` solo resume la planta
  // activa (cuenta las plantas, no las trae), así que el edificio llega de FloorPlanBuildingUI.building.
  function source() {
    const building = app.levelContext && window.FloorPlanBuildingUI?.building;
    return building ? { levels: building.levels, stairs: building.stairs, site: FloorPlanBuildingUI.site } : app.project;
  }

  // PSC-05 · Última comprobación de cada proyecto (solo en memoria), para decir qué ha cambiado desde entonces.
  const last = new Map();
  // Lo que impide usar la vivienda, antes que nada: sin entrada, estancias a las que no se llega y puertas que no abren.
  const NO_ACCESS = ['W_NO_ENTRANCE', 'W_ROOM_UNREACHABLE', 'W_ROOM_DISCONNECTED'], LEAF_MIN_DEG = 30;
  function stuckDoors(s) {
    return (s.levels || [{ id: null, project: s }]).flatMap(({ id, project }) => window.FloorPlanLayoutReview.review(project).findings
      .filter(f => f.code === 'puerta' && f.measurementDeg < LEAF_MIN_DEG).map(f => ({ code: 'LEAF_STUCK', ids: f.objects, levelId: id, degrees: f.measurementDeg })));
  }

  function open(kind, savedDate) {
    if (dialog.open) return;
    opener = document.activeElement;
    dialog.replaceChildren();
    const head = append('div', dialog, '', 'brand-head');
    const title = append('h2', head, kind === 'sun' ? t('Sol directo por estancia', 'Direct sun by room', '各房间直射阳光')
      : t('Comprobar el plano', 'Check the plan', '检查平面图'));
    title.id = 'planAnalysisTitle';
    const close = append('button', head, t('Cerrar', 'Close', '关闭'), 'btn');
    close.type = 'button';
    close.onclick = () => dialog.close();
    const form = append('form', dialog);
    const label = append('label', form, kind === 'sun' ? t('Fecha del estudio', 'Study date', '分析日期')
      : t('Retranqueo de referencia (m)', 'Reference setback (m)', '参考退界距离（米）'), 'brand-field');
    const input = append('input', label);
    input.id = 'planAnalysisInput';
    if (kind === 'sun') {
      input.type = 'date';
      input.required = true;
      const local = new Date();
      input.value = [local.getFullYear(), local.getMonth() + 1, local.getDate()].map(n => String(n).padStart(2, '0')).join('-');
    } else {
      input.type = 'number';
      input.step = 'any';
      input.min = '0';
    }
    const actions = append('div', form, '', 'brand-actions');
    append('button', actions, t('Calcular', 'Calculate', '计算'), 'btn primary').type = 'submit';
    const note = kind === 'sun'
      ? t('Estimación cada 15 minutos en el centro de las ventanas exteriores. Considera los muros modelados.',
        'Estimates at external window centres every 15 minutes. Includes modeled walls.', '每 15 分钟估算外窗中心的直射阳光，考虑已建模墙体。')
      : t('Comprobaciones orientativas. Introduce un retranqueo de referencia para comparar la huella con la parcela.',
        'Indicative checks. Enter a reference setback to compare the footprint with the parcel outline.', '检查仅供参考。输入参考退界距离以与地块边界比较。');
    append('p', dialog, note, 'brand-lead');
    const output = append('div', dialog);
    output.id = 'planAnalysisResults';
    output.setAttribute('aria-live', 'polite');
    const before = last.get(app.project.id);

    function evaluate() {
      const s = source();
      const format = new Intl.NumberFormat(LANG === 'zh' ? 'zh-CN' : LANG, { maximumFractionDigits: 2 });
      const labelOf = (id, levelId) => {
        const level = s.levels?.find(l => l.id === levelId);
        const room = (level?.project || s).rooms?.find(r => r.id === id);
        return [level && window.FloorPlanDisplayName(level.name), room ? window.FloorPlanDisplayName(room.name, room.family) : id].filter(Boolean).join(' · ');
      };
      output.replaceChildren();
      if (kind === 'sun') {
        const result = FloorPlanSunDrone.directSun(s, input.value);
        if (result.status !== 'indicative') {
          const clock = ['non-standard-local-day', 'nonexistent-time', 'ambiguous-time'].includes(result.reason);
          append('p', output, clock ? t('Elige un día sin cambio de hora.', 'Choose a day without a clock change.', '请选择没有时钟调整的日期。')
            : t('Revisa la ubicación, la zona horaria y el norte en Orientación.', 'Check location, time zone and north in Orientation.', '请在朝向中检查位置、时区和北向。'));
          if(!clock){
            const configure=append('button',output,t('Configurar y volver al cálculo','Configure and return','配置后返回'),'btn primary');
            configure.type='button';configure.onclick=()=>{const date=input.value;dialog.close();window.FloorPlanSolarUI.open({resume:()=>open('sun',date)})};
          }
          return;
        }
        const list = append('ul', output);
        for (const room of result.rooms) {const li=append('li', list, labelOf(room.roomId, room.levelId) + ' · ' +
          (room.directHours === null ? t('Sin ventana exterior identificada', 'No exterior window identified', '未识别到外窗') : format.format(room.directHours) + ' h'));
          if(app.project.rooms.some(r=>r.id===room.roomId)&&(!room.levelId||!app.levelContext||app.levelContext.levelId===room.levelId)){
            const locate=append('button',li,t('Ver en el plano','Show on plan','在平面图中查看'),'btn');
            locate.type='button';locate.onclick=()=>locateRoom(room.roomId);
          }
        }
        return;
      }
      const result = FloorPlanValidation.inspectPlan(s, { setbackMm: input.valueAsNumber * 1000 });
      if (result.surfaces.areaM2 !== null) append('p', output,
        t('Superficie útil', 'Net area', '使用面积') + ' · ' + format.format(result.surfaces.areaM2) + ' m² · ' +
        (result.surfaces.status === 'estimated' ? t('estimada', 'estimated', '估算') : t('escala confirmada', 'confirmed scale', '比例已确认')));
      // §5.3 · Resultados separados: puertas, alturas libres y retranqueo; cada uno dice de dónde sale su valor.
      const names = labels(), groups = { door: [], height: [], other: [] };
      for (const row of result.findings) (/opening/.test(row.kind) ? groups.door : row.kind === 'declared-room-height' ? groups.height : groups.other).push(row);
      const section = (id, title) => { const sec = append('section', output, '', 'plan-check-group'); sec.dataset.group = id; append('h3', sec, title); return sec; };
      const mm = v => format.format(v) + ' mm';
      // Puertas: nombre reconocible (estancias a ambos lados) y «Ver en el plano».
      const pending=result.findings.filter(r=>r.status==='review').length, missingCount=result.findings.filter(r=>r.status==='insufficient-data').length;
      append('b',output,t('Revisar','Review','待检查')+' · '+pending+'  /  '+t('Faltan datos','Missing data','缺少数据')+' · '+missingCount);
      const filter=append('input',output);filter.type='search';filter.placeholder=t('Filtrar por estancia o puerta','Filter by room or door','按房间或门筛选');filter.setAttribute('aria-label',filter.placeholder);
      filter.oninput=()=>{for(const li of output.querySelectorAll('li,.ana-low'))li.hidden=!li.textContent.toLowerCase().includes(filter.value.trim().toLowerCase());const missing=output.querySelector('#planCheckMissingHeights');if(missing)missing.open=!!filter.value};
      const firstSec = append('section', output, '', 'plan-check-group'); firstSec.id = 'planCheckFirst'; append('h3', firstSec, t('Lo primero', 'First of all', '首要问题'));
      const doorsSec = section('doors', t('Puertas', 'Doors', '门'));
      const doors = groups.door.filter(r => r.status !== 'pass');
      if (!doors.length) append('p', doorsSec, groups.door.length ? t('Todas las puertas alcanzan la referencia orientativa.', 'All doors reach the indicative reference.', '所有门均达到参考值。') : t('No hay puertas que comprobar.', 'No doors to check.', '没有需要检查的门。'), 'brand-lead');
      const doorList = append('ul', doorsSec, '', 'plan-check-list');
      for (const row of doors) {
        const li = append('li', doorList); li.dataset.opening = row.id;
        append('b', li, openingName(s, row.id) + ' · ' + names[row.kind]);
        if (row.status === 'insufficient-data') append('span', li, ' · ' + t('Sin datos suficientes', 'Insufficient data', '数据不足'));
        else {
          const diff = row.reference - row.measured;
          append('span', li, ' · ' + t(`${mm(row.measured)} en el plano · referencia orientativa interna ${mm(row.reference)} · ${diff > 0 ? 'faltan ' + mm(diff) : 'cumple la referencia'}`,
            `${mm(row.measured)} on the plan · internal indicative reference ${mm(row.reference)} · ${diff > 0 ? mm(diff) + ' short' : 'meets the reference'}`, `平面图 ${mm(row.measured)} · 内部参考 ${mm(row.reference)}`));
        }
        const go = append('button', li, t('Ver en el plano', 'View on the plan', '在平面图中查看'), 'btn'); go.type = 'button'; go.dataset.locate = row.id; go.onclick = () => locate(row.id);
      }
      append('p', doorsSec, t('El ancho es el hueco dibujado en el plano. La referencia de 900 mm es una pauta interna de RUBIK para orientar el diseño: no es una validación normativa ni sustituye a la normativa aplicable.',
        'The width is the opening drawn on the plan. The 900 mm reference is an internal RUBIK guideline to orient the design: it is not a code compliance check.', '宽度为平面图中绘制的洞口。900 mm 为 RUBIK 内部参考，并非规范校核。'), 'brand-lead plan-check-origin');
      // SCULPT AL-02/AL-03/AL-04/AL-05 · Criterios adaptados de ArchLang (MIT, Chan Meng): una sección por familia (puertas y
      // huecos; mobiliario y holguras; estancias y cerramiento; circulación y accesos), con su causa, corrección, referencia y origen.
      const Rules = window.FloorPlanRulesCore, rules = result.rules || [];
      function ruleSection(id, family, title, empty, nameOf, go) {
        const rows = rules.filter(r => r.family === family);
        const rSec = section(id, title);
        if (!rows.length) append('p', rSec, empty, 'brand-lead');
        // Un grupo desplegable por tipo de aviso: título y número; dentro, causa, corrección, referencia y cada caso.
        const byCode = new Map();
        for (const row of rows) { if (!byCode.has(row.code)) byCode.set(row.code, []); byCode.get(row.code).push(row); }
        for (const [code, list] of byCode) {
          const entry = Rules.CATALOG[code];
          const det = append('details', rSec, '', 'plan-check-rule'); det.dataset.rule = code;
          append('summary', det, Rules.pick(entry.title, LANG) + ' · ' + list.length);
          append('p', det, Rules.pick(entry.cause, LANG) + ' ' + Rules.pick(entry.fix, LANG), 'brand-lead');
          // Referencia: una por grupo; si el valor cambia con el tipo de pieza (fondo libre), se listan los valores de esa fuente.
          const refs = list.map(r => r.reference).filter(Boolean), ref = refs[0];
          if (ref) {
            const values = [...new Set(refs.filter(r => r.source === ref.source).map(r => r.value))].sort((a, b) => a - b);
            append('p', det, t('Referencia', 'Reference', '参考') + ': ' + values.map(v => format.format(v) + (ref.unit === 'mm' ? ' mm' : ref.unit === 'm²' ? ' m²' : '')).join(', ') + ' · ' + ref.source, 'brand-lead');
          }
          const ul = append('ul', det, '', 'plan-check-list');
          for (const row of list) {
            const li = append('li', ul); li.dataset.rule = code;
            append('b', li, nameOf(row));
            append('span', li, ' · ' + Rules.pick(row.message, LANG) + ' ');
            const btn = append('button', li, t('Ver en el plano', 'View on the plan', '在平面图中查看'), 'btn'); btn.type = 'button'; btn.dataset.locate = row.ids[0];
            btn.onclick = () => go(row);
          }
        }
        const unmeasured = (result.rulesSkipped || []).filter(x => (x.family || 'openings') === family && (x.reason === 'curved-wall' || x.reason === 'incomplete')).length;
        if (unmeasured) append('p', rSec, family === 'furniture'
          ? t(`${unmeasured} ${unmeasured === 1 ? 'mueble no se revisa' : 'muebles no se revisan'}: datos incompletos.`, `${unmeasured} ${unmeasured === 1 ? 'piece is' : 'pieces are'} not checked: incomplete data.`, `${unmeasured} 件家具未检查：数据不完整。`)
          : t(`${unmeasured} ${unmeasured === 1 ? 'elemento no se revisa' : 'elementos no se revisan'}: muros curvos o datos incompletos.`, `${unmeasured} ${unmeasured === 1 ? 'element is' : 'elements are'} not checked: curved walls or incomplete data.`, `${unmeasured} 个元素未检查：弧形墙或数据不完整。`), 'brand-lead');
        append('p', rSec, t('Comprobaciones orientativas de geometría, no de cumplimiento normativo. ', 'Indicative geometry checks, not a code compliance check. ', '仅为几何参考检查，并非规范校核。') + Rules.attribution(LANG), 'brand-lead plan-check-origin');
        return rSec;
      }
      if (Rules) {
        ruleSection('openings-rules', 'openings', t('Puertas y huecos en el plano', 'Doors and openings on the plan', '平面图中的门和洞口'),
          t('No se han encontrado conflictos de puertas y huecos.', 'No door or opening conflicts found.', '未发现门和洞口冲突。'),
          row => row.code === 'W_WET_ROOM_DOOR' ? labelOf(row.ids[0], row.levelId) : openingName(s, row.ids[0]),
          row => row.code === 'W_WET_ROOM_DOOR' ? locateRoom(row.ids[0]) : locate(row.ids[0]));
        // Muebles: nombre visible por el embudo de nombres (nunca el nombre guardado en bruto) y «Ver en el plano» lo selecciona.
        const pieceName = row => {
          const level = s.levels?.find(l => l.id === row.levelId), o = (level?.project || s).objects?.find(x => x.id === row.ids[0]);
          return o ? window.FloorPlanDisplayName(o.name, o.type) : t('Mueble', 'Piece', '家具');
        };
        ruleSection('furniture-rules', 'furniture', t('Muebles y holguras en el plano', 'Furniture and clearances on the plan', '平面图中的家具与净空'),
          t('No se han encontrado conflictos de muebles y holguras.', 'No furniture or clearance conflicts found.', '未发现家具与净空冲突。'),
          pieceName, row => locatePiece(row.ids[0]));
        // SCULPT AL-04 · Estancias y cerramiento: estancias por su nombre visible (una o dos), muros por su tipo y largo.
        const levelProject = row => s.levels?.find(l => l.id === row.levelId)?.project || s;
        const wallName = (w, row) => {
          const kind = { exterior: t('Muro exterior', 'Exterior wall', '外墙'), 'load-bearing': t('Muro de carga', 'Load-bearing wall', '承重墙'),
            partition: t('Tabique', 'Partition', '隔墙'), low: t('Murete', 'Low wall', '矮墙') }[w.structure] || t('Muro', 'Wall', '墙');
          const level = s.levels?.find(l => l.id === row.levelId), m = format.format(Math.round(Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y) / 10) / 100);
          return [level && window.FloorPlanDisplayName(level.name), kind + ' ' + t(`de ${m} m`, `${m} m long`, `${m} 米`)].filter(Boolean).join(' · ');
        };
        const roomsName = row => {
          const p = levelProject(row), roomIds = row.ids.filter(id => p.rooms?.some(r => r.id === id));
          if (roomIds.length) return roomIds.map(id => labelOf(id, row.levelId)).join(' / ');
          const w = p.walls?.find(x => x.id === row.ids[0]);
          return w ? wallName(w, row) : t('Elemento', 'Element', '元素');
        };
        ruleSection('rooms-rules', 'rooms', t('Estancias y cerramiento en el plano', 'Rooms and enclosure on the plan', '平面图中的房间与围合'),
          t('No se han encontrado conflictos de estancias ni de cerramiento.', 'No room or enclosure conflicts found.', '未发现房间或围合冲突。'),
          roomsName, row => { const p = levelProject(row), id = row.ids.find(x => p.rooms?.some(r => r.id === x)); if (id) locateRoom(id); else locateWall(row.ids[0]); });
        // SCULPT AL-05 · Circulación y accesos: lo que limita (puerta, mueble o muro) y las estancias afectadas por su nombre
        // visible; una planta sin entrada, por su nombre. «Ver en el plano» lleva a lo primero que se puede corregir.
        const kindOf = row => {
          const p = levelProject(row), id = row.ids[0];
          if (p.rooms?.some(r => r.id === id)) return 'room';
          if (p.openings?.some(o => o.id === id)) return 'opening';
          if (p.objects?.some(o => o.id === id)) return 'object';
          if (p.walls?.some(w => w.id === id)) return 'wall';
          return s.levels?.some(l => l.id === id) ? 'level' : 'room';
        };
        // La planta se nombra una vez, delante; las estancias van sin repetirla.
        const circulationName = row => {
          const p = levelProject(row), kind = kindOf(row), level = s.levels?.find(l => l.id === row.levelId);
          const rooms = row.ids.map(id => p.rooms?.find(r => r.id === id)).filter(Boolean).map(r => window.FloorPlanDisplayName(r.name, r.family));
          const list = rooms.length > 3 ? rooms.slice(0, 3).join(' / ') + ' ' + t(`y ${rooms.length - 3} más`, `and ${rooms.length - 3} more`, `等 ${rooms.length} 个`) : rooms.join(' / ');
          if (kind === 'level') return window.FloorPlanDisplayName(level?.name) || t('Planta', 'Level', '楼层');
          const head = kind === 'room' ? '' : kind === 'opening' ? openingName(s, row.ids[0]) : kind === 'object' ? pieceName(row)
            : (w => w ? wallName(w, row).split(' · ').pop() : t('Muro', 'Wall', '墙'))(p.walls.find(x => x.id === row.ids[0]));
          const what = head && list ? head + ' → ' + list : head || list;
          return [level && window.FloorPlanDisplayName(level.name), what].filter(Boolean).join(' · ');
        };
        const circulationGo = row => {
          const p = levelProject(row), kind = kindOf(row);
          if (kind === 'opening') return locate(row.ids[0]);
          if (kind === 'object') return locatePiece(row.ids[0]);
          if (kind === 'wall') return locateWall(row.ids[0]);
          const id = kind === 'level' ? p.rooms?.[0]?.id : row.ids[0];
          if (id) locateRoom(id);
        };
        const cSec = ruleSection('circulation-rules', 'circulation', t('Circulación y accesos en el plano', 'Circulation and access on the plan', '平面图中的通行与出入'),
          t('No se han encontrado problemas de circulación ni de accesos.', 'No circulation or access problems found.', '未发现通行或出入问题。'),
          circulationName, circulationGo);
        // PSC-05 · Resumen inicial: lo que impide usar la vivienda y lo que cambió desde la comprobación anterior.
        const stuck = stuckDoors(s), grave = [...rules.filter(r => NO_ACCESS.includes(r.code)), ...stuck];
        const graveName = row => row.code === 'LEAF_STUCK' ? openingName(s, row.ids[0]) : circulationName(row);
        const graveText = row => row.code === 'LEAF_STUCK' ? t(`solo abre ${row.degrees}°: choca con «${pieceName({ ...row, ids: [row.ids[1]] })}»`, `opens only ${row.degrees}°: it hits «${pieceName({ ...row, ids: [row.ids[1]] })}»`, `只能打开 ${row.degrees}°：碰到「${pieceName({ ...row, ids: [row.ids[1]] })}」`)
          : Rules.pick(row.message, LANG);
        if (!grave.length) append('p', firstSec, t('Nada de lo comprobado impide entrar, llegar a cada estancia o abrir las puertas.', 'Nothing checked prevents entering, reaching every room or opening the doors.', '已检查内容中没有妨碍进入、到达各房间或开门的问题。'), 'brand-lead');
        else {
          append('p', firstSec, t('Impide usar la vivienda tal como está dibujada:', 'It prevents using the home as drawn:', '按当前图纸会妨碍使用：'));
          const ul = append('ul', firstSec, '', 'plan-check-list');
          for (const row of grave) {
            const li = append('li', ul); li.dataset.first = row.code;
            append('b', li, graveName(row)); append('span', li, ' · ' + graveText(row) + ' ');
            const go = append('button', li, t('Ver en el plano', 'View on the plan', '在平面图中查看'), 'btn'); go.type = 'button'; go.onclick = () => row.code === 'LEAF_STUCK' ? locate(row.ids[0]) : circulationGo(row);
          }
        }
        // Un paso estrecho es el mismo aviso mientras lo limite el mismo elemento, aunque cambien las estancias afectadas.
        const keyOf = r => [r.code || r.kind, r.levelId || '', ...(r.family === 'circulation' ? r.ids.slice(0, 1) : r.ids || [r.id])].join('|');
        // Cada aviso con la familia (o la referencia) que lo mide, para saber después si se ha podido volver a medir.
        const now = new Map([...rules, ...stuck, ...result.findings.filter(r => r.status === 'review')].map(r => [keyOf(r), (r.ids || [r.id]).map(id => (r.family || (r.code ? 'openings' : r.kind)) + '|' + id)]));
        const blind = new Set([...(result.rulesSkipped || []).map(x => (x.family || 'openings') + '|' + x.id), ...result.findings.filter(r => r.status === 'insufficient-data').map(r => r.kind + '|' + r.id)]);
        if (before) {
          // «Resuelto» solo si se ha vuelto a medir: lo que ahora no tiene datos o no se puede medir se dice aparte.
          const added = [...now.keys()].filter(k => !before.now.has(k)).length, gone = [...before.now].filter(([k]) => !now.has(k)), lost = gone.filter(([, by]) => by.some(x => blind.has(x) && !before.blind.has(x))).length, solved = gone.length - lost;
          append('p', firstSec, t('Desde la comprobación anterior', 'Since the previous check', '自上次检查以来') + ': ' + (added || gone.length
            ? [t(`${added} ${added === 1 ? 'aviso nuevo' : 'avisos nuevos'}`, `${added} new`, `新增 ${added} 项`), t(`${solved} ${solved === 1 ? 'resuelto' : 'resueltos'}`, `${solved} solved`, `已解决 ${solved} 项`), ...(lost ? [t(`${lost} que ya no se ${lost === 1 ? 'puede' : 'pueden'} medir`, `${lost} no longer measurable`, `${lost} 项无法再测量`)] : [])].join(' · ')
            : t('sin cambios', 'no changes', '无变化')) + '.', 'brand-lead').id = 'planCheckSince';
        }
        last.set(app.project.id, { now, blind });
        // PSC-03 · Un muro nuevo o retirado deja estancias por actualizar: se dice aquí y se resuelve en su propuesta.
        const Walls = window.RubikRoomsFromWallsUI, pending = Walls ? Walls.pending() : [];
        if (pending.length) {
          const p = append('p', firstSec, t('Las estancias no siguen a los muros', 'Rooms do not follow the walls', '房间与墙体不一致') + ': ' + pending.slice(0, 3).map(Walls.title).join('; ') + (pending.length > 3 ? '…' : '') + ' '); p.id = 'planCheckRooms';
          const go = append('button', p, t('Revisar estancias', 'Review rooms', '检查房间'), 'btn'); go.type = 'button'; go.onclick = () => { dialog.close(); Walls.open(); };
        }
        if ((result.rulesSkipped || []).some(x => x.family === 'circulation' && x.reason === 'budget'))
          append('p', cSec, t('El plano es demasiado grande para medir anchos de paso, rodeos y suelo libre (más de 400 000 celdas de 50 mm por planta).',
            'The plan is too large to measure passage widths, detours and clear floor (over 400,000 cells of 50 mm per level).', '平面图过大，无法测量通道宽度、绕行和空地（每层超过 400,000 个 50 mm 网格）。'), 'brand-lead');
      }
      // Alturas libres: resumen agrupado, lista desplegable y dónde se declara.
      const hSec = section('heights', t('Alturas libres', 'Clear heights', '净高'));
      const missing = groups.height.filter(r => r.status === 'insufficient-data'), low = groups.height.filter(r => r.status === 'review');
      if (missing.length) {
        const det = append('details', hSec, '', 'plan-check-missing'); det.id = 'planCheckMissingHeights';
        append('summary', det, t(`Falta la altura libre en ${missing.length} ${missing.length === 1 ? 'espacio' : 'espacios'}`, `Clear height missing in ${missing.length} ${missing.length === 1 ? 'space' : 'spaces'}`, `${missing.length} 个空间缺少净高`));
        const ul = append('ul', det, '', 'plan-check-list');
        for (const row of missing) { const li = append('li', ul); append('span', li, labelOf(row.id, row.levelId) + ' '); const go = append('button', li, t('Ver estancia', 'View room', '查看房间'), 'btn'); go.type = 'button'; go.onclick = () => locateRoom(row.id); }
        append('p', det, t('Dónde se declara: la altura libre llega con los datos verticales del proyecto (referencias de techo importadas). RUBIK todavía no tiene un campo para escribirla a mano; «Ver estancia» abre la estancia en el plano.',
          'Where it is declared: clear height comes with the project vertical data (imported ceiling references). RUBIK has no manual field yet; «View room» opens the room on the plan.', '净高来自项目的竖向数据（导入的天花参考），RUBIK 暂无手动字段。'), 'brand-lead');
      }
      for (const row of low) append('p', hSec, labelOf(row.id, row.levelId) + ' · ' + mm(row.measured) + ' / ' + t('referencia', 'reference', '参考') + ' ' + mm(row.reference),'ana-low');
      if (!missing.length && !low.length) append('p', hSec, t('Alturas declaradas dentro de la referencia.', 'Declared heights within the reference.', '已声明净高符合参考。'), 'brand-lead');
      // Retranqueo: qué distancia se compara y qué falta primero.
      const sSec = section('setback', t('Retranqueo', 'Setback', '退界'));
      append('p', sSec, t('Se compara la distancia más corta entre el contorno exterior del edificio y el límite de la parcela con el retranqueo que indiques.', 'The shortest distance between the building outline and the parcel boundary is compared with the setback you enter.', '比较建筑外轮廓到地块边界的最短距离与你输入的退界。'), 'brand-lead');
      const site = s.site || window.FloorPlanBuildingUI?.site || app.project.site || {}, setback = result.setback;
      if (!site.parcel || !site.buildingPlacement) {
        append('p', sSec, !site.parcel ? t('Falta la parcela.', 'The parcel is missing.', '缺少地块。') : t('Falta colocar el edificio en la parcela.', 'The building is not placed on the parcel.', '建筑尚未定位。'));
        const go = append('button', sSec, t('Configurar emplazamiento', 'Configure site', '配置场地'), 'btn primary'); go.type = 'button'; go.id = 'planCheckSite'; go.onclick = () => { dialog.close(); window.FloorPlanTerritoryUI?.open(); };
      } else if (setback.reason === 'setback-reference') { append('p', sSec, t('Escribe arriba el retranqueo de referencia (m) y pulsa «Calcular».', 'Enter the reference setback (m) above and press «Calculate».', '在上方输入参考退界（米）并计算。')); input.focus(); }
      else append('p', sSec, setback.reason === 'outside-parcel' ? t('La huella modelada sale de la parcela.', 'The modeled footprint goes beyond the parcel.', '模型轮廓超出地块。')
        : setback.status === 'insufficient-data' ? t('Falta la huella del edificio.', 'The building footprint is missing.', '缺少建筑轮廓。')
        : format.format(setback.measuredMm / 1000) + ' m · ' + (setback.status === 'review' ? t('revisar retranqueo', 'review setback', '检查退界') : t('dentro de la referencia', 'within reference', '符合参考距离')));
      if (groups.other.length) { const oSec = section('other', t('Otras comprobaciones', 'Other checks', '其他检查')); const ul = append('ul', oSec, '', 'plan-check-list');
        for (const row of groups.other) append('li', ul, names[row.kind] + ' · ' + labelOf(row.id, row.levelId) + ' · ' + (row.status === 'insufficient-data' ? t('Sin datos suficientes', 'Insufficient data', '数据不足') : format.format(row.measured) + ' ' + row.unit + ' / ' + format.format(row.reference) + ' ' + row.unit)); }
    }
    form.onsubmit = event => { event.preventDefault(); evaluate(); };
    if(kind==='sun'&&savedDate)input.value=savedDate;
    evaluate();
    dialog.showModal();
    input.focus();
  }
  window.FloorPlanPlanAnalysisUI = { open, locateRoom };
})();
