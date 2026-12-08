/* Elegir una estancia en Blueprint 3D y Despiece 3D: qué piezas del modelo pertenecen a ella.
 * Solo geometría del proyecto (no inventa nada): suelo y techo de la estancia; muros cuyo eje corre por su contorno (a menos
 * de medio espesor + 8 cm); huecos cuyo centro cae en ese contorno; muebles cuyo punto de apoyo está dentro; y, para las
 * piezas sin entidad de planta (estructura y acabados de la escena sintética), las que tienen su centro dentro del contorno
 * en el mismo nivel. Los nombres que se muestran pasan por los nombres visibles del paquete (nunca el nombre en bruto). */
const MARGIN = 80;
const dSeg = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L)) : 0; return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };
const inside = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; };
const edgeDist = (p, poly) => Math.min(...poly.map((a, i) => dSeg(p, a, poly[(i + 1) % poly.length])));
const area = poly => Math.abs(poly.reduce((s, a, i) => { const b = poly[(i + 1) % poly.length]; return s + a.x * b.y - b.x * a.y; }, 0)) / 2;

export function roomsOf(pkg) {
  const P = pkg.project, names = pkg.displayNames || {}, synthetic = pkg.scenario === 'synthetic', levels = new Map((P.levels || []).map(l => [l.id, l.name]));
  const CJK = /[぀-ヿ㐀-鿿豈-﫿가-힯]/;
  return (P.rooms || []).filter(r => Array.isArray(r.polygon) && r.polygon.length >= 3 && area(r.polygon) > 0).map(r => {
    let name = names[r.id] || (synthetic && r.name && !CJK.test(r.name) ? r.name : '') || 'Estancia';
    if (synthetic && r.levelId && levels.get(r.levelId)) name += ' · ' + levels.get(r.levelId);
    return { id: r.id, name, levelId: r.levelId || null, areaM2: Math.round(area(r.polygon) / 1e5) / 10 }; });
}

export function roomKeys(M, pkg, roomId) {
  const P = pkg.project, room = (P.rooms || []).find(r => r.id === roomId); if (!room) return new Set();
  const poly = room.polygon, o = pkg.frame?.originPlanMm || { x: 0, y: 0 }, lvl = room.levelId || null;
  const walls = new Map((P.walls || []).map(w => [w.id, w])), openings = new Map((P.openings || []).map(x => [x.id, x])), objects = new Map((P.objects || []).map(x => [x.id, x]));
  const levelOk = c => !lvl || !c.level || c.level === lvl;
  const wallIn = w => { if (lvl && w.levelId && w.levelId !== lvl) return false; const tol = (w.thicknessMm || 0) / 2 + MARGIN, L = Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y), n = Math.max(2, Math.ceil(L / 250));
    let near = 0; for (let i = 0; i <= n; i++) { const t = i / n, p = { x: w.start.x + t * (w.end.x - w.start.x), y: w.start.y + t * (w.end.y - w.start.y) }; if (edgeDist(p, poly) <= tol) near++; }
    return near >= 2 && near * L / n >= 300; };
  const openingIn = x => { const w = walls.get(x.wallId); if (!w || !wallIn(w)) return false; const L = Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y) || 1, t = ((x.offsetMm || 0) + (x.widthMm || 0) / 2) / L;
    const p = { x: w.start.x + t * (w.end.x - w.start.x), y: w.start.y + t * (w.end.y - w.start.y) }; return edgeDist(p, poly) <= (w.thicknessMm || 0) / 2 + MARGIN; };
  const keys = new Set();
  for (const c of M.components) {
    const id = c.entityId;
    if (id === roomId) { keys.add(c.key); continue; }
    if (id && walls.has(id)) { if (wallIn(walls.get(id))) keys.add(c.key); continue; }
    if (id && openings.has(id)) { if (openingIn(openings.get(id))) keys.add(c.key); continue; }
    if (id && objects.has(id)) { const ob = objects.get(id); if (ob.position && inside(ob.position, poly)) keys.add(c.key); continue; }
    if (id && (P.rooms || []).some(r => r.id === id)) continue;   // otra estancia
    // Piezas sin entidad de planta (estructura, acabados, luminarias): su centro en planta, dentro del contorno y en el mismo nivel.
    const p = { x: c.center[0] * 1000 + o.x, y: c.center[2] * 1000 + o.y };
    if (levelOk(c) && inside(p, poly) && !['foundation', 'roof', 'roof-structure', 'roof-finish'].includes(c.system)) keys.add(c.key);
  }
  return keys;
}

/** Caja (en coordenadas de la escena) de las piezas de la estancia. */
export function boxOf(M, keys, Box) { const b = new Box(); for (const k of keys) { const c = M.byKey.get(k); if (!c) continue; b.expandByPoint({ x: c.bounds.min[0], y: c.bounds.min[1], z: c.bounds.min[2] }); b.expandByPoint({ x: c.bounds.max[0], y: c.bounds.max[1], z: c.bounds.max[2] }); } return b; }

/** Bloque HTML del selector (para el cajón de Capas de ambos visores). */
export function pickerHtml(rooms, current, esc) {
  return `<h3 id="bpdpRoomTitle">Estancia</h3><p class="note">Muestra solo una estancia: su suelo, techo, muros, huecos y muebles.</p>
   <div class="bpdp-rooms" role="group" aria-labelledby="bpdpRoomTitle"><button type="button" class="btn" data-room="" aria-pressed="${!current}">Toda la vivienda</button>${rooms.map(r => `<button type="button" class="btn" data-room="${esc(r.id)}" aria-pressed="${current === r.id}">${esc(r.name)}</button>`).join('')}</div>`;
}
