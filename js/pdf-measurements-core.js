(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FloorPlanPdfMeasurements = api;
})(globalThis, function () {
  'use strict';

  const KEY = 'x-pdf-measurements';
  const CHAPTER = 'pdf-measurements';
  const UNITS = Object.freeze({area: 'm2', line: 'm', count: 'unit'});
  const LIMIT = 0.02;
  const HASH = /^[a-f0-9]{64}$/;
  const assetKey = hash => 'pdf-measurements/' + hash;
  const empty = project => ({version: 1, projectId: project.id, revisions: [], measurements: [], bindings: []});
  const invalid = code => { throw Object.assign(new Error(code), {code}); };
  const length = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const bounds = (a, b, p) => [0, 1].every(i => p[i] >= Math.min(a[i], b[i]) && p[i] <= Math.max(a[i], b[i]));

  function intersects(a, b, c, d) {
    const abC = cross(a, b, c), abD = cross(a, b, d), cdA = cross(c, d, a), cdB = cross(c, d, b);
    return (abC * abD < 0 && cdA * cdB < 0)
      || (abC === 0 && bounds(a, b, c)) || (abD === 0 && bounds(a, b, d))
      || (cdA === 0 && bounds(c, d, a)) || (cdB === 0 && bounds(c, d, b));
  }

  function sharedLength(a, b, c, d) {
    if (Math.abs(cross(a, b, c)) > 1e-8 || Math.abs(cross(a, b, d)) > 1e-8) return false;
    const axis = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? 0 : 1;
    const end = Math.min(Math.max(a[axis], b[axis]), Math.max(c[axis], d[axis]));
    const start = Math.max(Math.min(a[axis], b[axis]), Math.min(c[axis], d[axis]));
    return end - start > 1e-6;
  }

  function points(list, size, min, max = 80) {
    if (!Array.isArray(list) || list.length < min || list.length > max) invalid('points');
    const keys = new Set();
    return list.map(point => {
      if (!Array.isArray(point) || point.length !== 2 ||
        !point.every((v, i) => Number.isFinite(v) && v >= 0 && v <= size[i])) invalid('points');
      const snapped = point.map(v => Math.round(v * 1000) / 1000);
      if (keys.has(snapped.join(','))) invalid('duplicate-points');
      keys.add(snapped.join(','));
      return snapped;
    });
  }

  function calibration(primary, check, size) {
    const refs = [primary, check].map(ref => {
      if (!Number.isFinite(ref?.metres) || ref.metres <= 0 || ref.metres > 10000) invalid('calibration');
      const ends = points(ref.points, size, 2, 2);
      const distance = length(...ends);
      if (distance < 10) invalid('calibration');
      return {ends, distance, metres: ref.metres};
    });
    const [a, b] = refs;
    const v = ref => ref.ends[0].map((x, i) => ref.ends[1][i] - x);
    const [u, w] = refs.map(v);
    if (Math.abs(u[0] * w[0] + u[1] * w[1]) / (a.distance * b.distance) > 0.9) invalid('orthogonal');
    const scale = a.metres / a.distance;
    const error = Math.abs(b.distance * scale / b.metres - 1);
    if (error - LIMIT > 1e-12) invalid('incompatible-scale');
    return {primary: {points: a.ends, metres: a.metres}, check: {points: b.ends, metres: b.metres}, scale, error};
  }

  function edges(path, close) {
    return (close ? path : path.slice(0, -1)).map((a, i) => [a, path[(i + 1) % path.length]]);
  }

  function ringArea(path) {
    const segments = edges(path, true);
    for (let i = 0; i < segments.length; i++) {
      for (let j = i + 1; j < segments.length; j++) {
        const neighbours = j === i + 1 || (i === 0 && j === segments.length - 1);
        const [a, b] = segments[i], [c, d] = segments[j];
        if (neighbours ? sharedLength(a, b, c, d) : intersects(a, b, c, d)) invalid('polygon');
      }
    }
    const area = Math.abs(segments.reduce((sum, [[x, y], [u, v]]) => sum + x*v - u*y, 0) / 2);
    if (area <= 0) invalid('polygon');
    return area;
  }

  function contains(ring, point) {
    const [x, y] = point;
    let inside = false;
    for (const [a, b] of edges(ring, true)) {
      if (cross(a, b, point) === 0 && bounds(a, b, point)) return false;
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
    }
    return inside;
  }

  function touch(a, b) {
    return edges(a, true).some(e => edges(b, true).some(f => intersects(...e, ...f)));
  }

  function measure(raw, scale, size) {
    if (!Object.hasOwn(UNITS, raw?.kind)) invalid('measure');
    const kind = raw.kind, path = points(raw.points, size, {area: 3, line: 2, count: 1}[kind]);
    if (!Array.isArray(raw.holes) || raw.holes.length > 12 || (kind !== 'area' && raw.holes.length)) invalid('deduction');
    const holes = raw.holes.map(hole => points(hole, size, 3));
    let value = path.length;
    if (kind === 'area') {
      value = ringArea(path);
      holes.forEach((hole, index) => {
        const area = ringArea(hole);
        if (!hole.every(point => contains(path, point)) || touch(path, hole)
          || holes.slice(0, index).some(other => touch(other, hole) || contains(other, hole[0]) || contains(hole, other[0]))) invalid('deduction');
        value -= area;
      });
      value *= scale ** 2;
    }
    if (kind === 'line') {
      const segments = edges(path, false);
      if (segments.some((e, i) => segments.slice(0, i).some(f => sharedLength(...e, ...f)))) invalid('line-overlap');
      value = segments.reduce((sum, e) => sum + length(...e), 0) * scale;
    }
    value = Math.round(value * 1000) / 1000;
    if (!Number.isFinite(value) || value <= 0) invalid('measure');
    return {kind, unit: UNITS[kind], points: path, holes, value};
  }

  function read(project) {
    const stored = project.extensions?.[KEY];
    if (!stored || stored.projectId !== project.id) return empty(project);
    if (stored.version !== 1 || !['revisions', 'measurements', 'bindings'].every(k => Array.isArray(stored[k]))) invalid('storage');
    return stored;
  }

  function addRevision(doc, {hash, pages, name, registration}) {
    if (!HASH.test(hash) || !Number.isSafeInteger(pages) || pages < 1 || pages > 60 || typeof name !== 'string') invalid('pdf');
    const existing = doc.revisions.find(revision => revision.hash === hash);
    if (existing) return existing;
    if (doc.revisions.length >= 12) invalid('revision-limit');
    const revision = {hash, assetKey: assetKey(hash), pages, name: name.slice(0, 160), number: doc.revisions.length + 1};
    if (registration) {
      const {hashes,matrix,residualPx} = registration;
      if (pages !== 1 || hashes?.length !== 2 || !hashes.every(value => HASH.test(value))
        || matrix?.length !== 6 || !matrix.every(Number.isFinite)
        || !Number.isFinite(residualPx) || residualPx < 0 || residualPx > 3) invalid('pdf');
      revision.registration = {hashes:hashes.slice(),matrix:matrix.slice(),residualPx};
    }
    doc.revisions.push(revision);
    return revision;
  }

  function prepare(doc, raw) {
    const revision = doc.revisions.find(r => r.hash === raw.hash && HASH.test(r.hash) && Number.isSafeInteger(r.number));
    if (!revision || !Number.isSafeInteger(raw.page) || raw.page < 1 || raw.page > revision.pages
      || !Array.isArray(raw.size) || raw.size.length !== 2 || !raw.size.every(v => Number.isFinite(v) && v >= 20 && v <= 20000)
      || ![0, 90, 180, 270].includes(raw.rotation)) invalid('origin');
    const refs = calibration(raw.primary, raw.check, raw.size);
    const measured = measure(raw, refs.scale, raw.size);
    return {hash: revision.hash, page: raw.page, size: raw.size.slice(), rotation: raw.rotation,
      primary: refs.primary, check: refs.check, error: refs.error, ...measured};
  }

  function record(doc, raw, id) {
    const value = prepare(doc, raw);
    const key = (arr, kind) => {
      const vertices = arr.map(p => p.join(','));
      if (kind === 'count') return vertices.sort().join(';');
      const canonical = path => {
        const first = kind === 'area' ? path.indexOf(path.slice().sort()[0]) : 0;
        return path.slice(first).concat(path.slice(0, first)).join(';');
      };
      return [canonical(vertices), canonical(vertices.reverse())].sort()[0];
    };
    const stableGeometry = m => JSON.stringify([key(m.points,m.kind), m.holes.map(h => key(h,'area')).sort(), m.value]);
    const match = doc.measurements.find(m => m.hash === value.hash && m.page === value.page && m.kind === value.kind
      && stableGeometry(m) === stableGeometry(value));
    if (match) return match;
    if (doc.measurements.length >= 160 || !/^pdf-[a-zA-Z0-9-]+$/.test(id)) invalid('measurement-limit');
    const saved = {...value, id};
    doc.measurements.push(saved);
    return saved;
  }

  function bind(doc, itemId, measurementId, unit, title, standalone = false) {
    const m = doc.measurements.find(row => row.id === measurementId);
    if (!m || m.unit !== unit || typeof itemId !== 'string' || itemId.length > 200) invalid('binding');
    if (doc.bindings.some(row => row.measurementId === measurementId && row.itemId !== itemId)) invalid('already-bound');
    const old = doc.bindings.findIndex(row => row.itemId === itemId);
    if (pendingClarification(doc, measurementId, itemId)) invalid('review-pending');
    const row = {itemId, measurementId, standalone: standalone || doc.bindings[old]?.standalone === true,
      ...(title ? {title: title.slice(0, 100)} : {})};
    if (old < 0) doc.bindings.push(row);
    else doc.bindings[old] = row;
    return row;
  }

  function origin(project, itemId) {
    try {
      const doc = read(project), binding = doc.bindings.find(row => row.itemId === itemId);
      if (!binding) return null;
      const m = doc.measurements.find(row => row.id === binding.measurementId);
      const measurement = {...prepare(doc, m), id: m.id};
      const revision = doc.revisions.find(row => row.hash === m.hash);
      return {binding, measurement, revision, room:measurementRoom(project,m)};
    } catch { return null; }
  }

  function comparisonMeasurements(doc, sheet) {
    const bound = new Set(doc.bindings.map(row => row.measurementId));
    return doc.measurements.filter(m => bound.has(m.id) && m.hash === sheet.hash && m.page === sheet.page)
      .map(m => ({...prepare(doc, m), id:m.id}));
  }

  function saveComparison(doc, {before, after, affected, method}) {
    const revision = sheet => doc.revisions.find(r => r.hash === sheet?.hash &&
      Number.isSafeInteger(sheet.page) && sheet.page > 0 && sheet.page <= r.pages);
    const first = revision(before), second = revision(after);
    if (!first || !second || second.number <= first.number || method !== 'visible-ink-v1' || !Array.isArray(affected)) invalid('comparison');
    const measurements = comparisonMeasurements(doc, before);
    const ids = new Set(measurements.map(m => m.id));
    if (affected.some(id => !ids.has(id))) invalid('comparison');
    const reports = doc.comparisons ?? [];
    if (!Array.isArray(reports)) invalid('storage');
    const sameSheet = (a,b) => a.hash === b.hash && a.page === b.page;
    const index = reports.findIndex(r => sameSheet(r.before,before) && sameSheet(r.after,after));
    if (index < 0 && reports.length >= 100) invalid('comparison-limit');
    const source = ({hash,page}) => ({hash,page});
    const report = {before:source(before), after:source(after), method, affected:[...new Set(affected)]};
    if (index >= 0) reports.splice(index,1);
    reports.push(report);
    doc.comparisons = reports;
    return report;
  }

  function comparisonNotice(project, source) {
    if (!source || source.projectId !== project.id) return null;
    const doc = read(project), reports = doc.comparisons;
    if (!Array.isArray(reports)) return null;
    const report = reports.findLast(r => r?.before?.hash === source.hash && r.before.page === source.page
      && Array.isArray(r.affected) && r.affected.includes(source.measurementId));
    const revision = doc.revisions.find(r => r.hash === report?.after?.hash);
    return revision ? {revision:revision.number, page:report.after.page} : null;
  }

  function reviewMarks(doc, hash, page) {
    return (doc.marks ?? []).filter(mark => mark.hash === hash && mark.page === page);
  }

  function reviewText(value, required = true) {
    const text = typeof value === 'string' ? value.trim().replace(/\s+/gu,' ') : '';
    if (text.length > 240 || (required && !text)) invalid('review-text');
    return text;
  }

  function addReviewMark(doc, raw, id) {
    const {hash, page, rotation, size, kind, measurementId} = raw;
    const source = doc.revisions.find(revision => revision.hash === hash);
    if (!source || !HASH.test(hash) || !Number.isSafeInteger(page) || page < 1 || page > source.pages ||
      ![0,90,180,270].includes(rotation) || !Array.isArray(size) || size.length !== 2 ||
      size.some(v => !Number.isFinite(v) || v < 20 || v > 20000) ||
      !['note','dimension','clarification'].includes(kind) || !/^pdf-[a-zA-Z0-9-]+$/.test(id)) invalid('review-mark');
    if (kind === 'clarification' &&
      !doc.measurements.some(m => m.id === measurementId && m.hash === hash && m.page === page)) invalid('review-target');
    const dimension = kind === 'dimension', count = dimension ? 2 : 1;
    const mark = {id, hash, page, rotation, size:[...size], kind, points:points(raw.points,size,count,count),
      text:reviewText(raw.text,!dimension)};
    if (dimension) {
      const refs = calibration(raw.primary,raw.check,size);
      mark.metres = length(...mark.points) * refs.scale;
    }
    if (kind === 'clarification') mark.measurementId = measurementId;
    doc.marks ??= [];
    if (doc.marks.length >= 320 || reviewMarks(doc,hash,page).length >= 32) invalid('review-limit');
    if (doc.marks.some(existing => existing.id === id)) invalid('review-mark');
    doc.marks.push(mark);
    return mark;
  }

  function resolveReviewMark(doc, source, id, answer) {
    const mark = reviewMarks(doc,source.hash,source.page).find(row => row.id === id);
    if (mark?.kind !== 'clarification' || mark.answer) invalid('review-mark');
    mark.answer = reviewText(answer);
    return mark;
  }

  function pendingClarification(doc, measurementId, itemId) {
    const bound = doc.bindings.find(binding => binding.itemId === itemId)?.measurementId;
    return (doc.marks ?? []).some(mark => mark.kind === 'clarification' && !mark.answer &&
      (mark.measurementId === measurementId || mark.measurementId === bound));
  }

  function annexMarks(doc, measurement) {
    return reviewMarks(doc,measurement.hash,measurement.page).filter(mark =>
      mark.rotation === measurement.rotation && mark.size.every((v,i) => Math.abs(v-measurement.size[i]) < 1e-6) &&
      (mark.kind !== 'clarification' || (mark.answer && mark.measurementId === measurement.id)));
  }

  function measurementRoom(project, measurement) {
    return (project.rooms ?? []).find(room => room.id === measurement.roomId) ?? null;
  }

  function assignRoom(project, doc, measurementId, roomId) {
    const m = doc.measurements.find(row => row.id === measurementId);
    if (!m || (roomId && !(project.rooms ?? []).some(room => room.id === roomId))) invalid('room-assignment');
    if (roomId) m.roomId = roomId;
    else delete m.roomId;
  }

  function breakdown(project, items) {
    const groups = new Map(), totals = new Map();
    const add = (sums,unit,value,budgetValue) => {
      const current = sums.get(unit) ?? {value:0,budgetValue:0};
      sums.set(unit,{value:current.value+value,budgetValue:current.budgetValue+budgetValue});
    };
    for (const item of items) {
      const q = item.quantity, source = q?.source?.pdf;
      if (source?.projectId !== project.id || !Number.isFinite(q.value) || !Number.isFinite(item.budgetQuantity)) continue;
      const record = origin(project,item.id);
      if (!record) continue;
      const {revision,measurement:m,room} = record;
      if (source.measurementId !== m.id || source.hash !== m.hash || source.page !== m.page ||
        source.revision !== revision.number || q.unit !== m.unit || q.value !== m.value) continue;
      const key = JSON.stringify([m.hash,m.page,room?.id ?? null]);
      if (!groups.has(key)) groups.set(key,{revision,page:m.page,room,items:[],totals:new Map()});
      const group = groups.get(key);
      const budgetValue = item.budgetQuantity;
      group.items.push({id:item.id,description:item.description,measurementId:m.id,unit:q.unit,value:q.value,budgetValue});
      add(group.totals,q.unit,q.value,budgetValue);
      add(totals,q.unit,q.value,budgetValue);
    }
    const subtotals = sums => [...sums].map(([unit,{value,budgetValue}]) =>
      ({unit,value:Number(value.toFixed(3)),budgetValue:Number(budgetValue.toFixed(3))}));
    return {
      groups:[...groups.values()].sort((a,b) => a.revision.number-b.revision.number || a.page-b.page)
        .map(group => ({...group,totals:subtotals(group.totals)})),
      totals:subtotals(totals),
    };
  }

  return {KEY, CHAPTER, UNITS, assetKey, read, addRevision, calibration, measure, record, bind, origin,
    comparisonMeasurements, saveComparison, comparisonNotice, reviewMarks, addReviewMark, resolveReviewMark, pendingClarification, annexMarks, measurementRoom, assignRoom, breakdown};
});
