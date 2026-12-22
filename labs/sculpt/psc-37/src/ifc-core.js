/* SCULPT PSC-37 · IFC4 de ida y vuelta con identidad estable (núcleo puro: sin DOM, sin red).
 *
 * Principio del donante (pascalorg/editor: packages/ifc-converter/src/export/guid.ts, door-operation.ts,
 * scene-to-ifc.ts; MIT), reimplementado para FloorPlanProjectV1:
 *  · el GlobalId de cada elemento se DERIVA de su id (hash de 128 bits → 22 caracteres IFC): exportar dos veces el
 *    mismo proyecto da los mismos GUID y el mismo fichero;
 *  · un GUID que llegó con una importación se REUTILIZA al volver a exportar (registro de GUID), y si dos elementos
 *    reclaman el mismo, el segundo recibe uno derivado: nunca hay dos iguales;
 *  · puertas y ventanas llevan geometría y su forma de abrir (IfcDoorTypeOperationEnum) sale del giro guardado.
 *
 * Diferencias para RUBIK:
 *  · el hash es SHA-256 (síncrono, propio) recortado a 128 bits con marca de UUID v5; la semilla incluye el id del
 *    proyecto, porque los id de RUBIK («wal_norte») no son únicos entre proyectos;
 *  · la fecha de la cabecera es la de la última modificación del proyecto, no la hora de exportar;
 *  · lo que no se puede exportar bien (muro curvo, muro inclinado) se OMITE y SE DICE, en lugar de cancelar todo;
 *  · fase de obra: «final» (lo que queda tras la obra) o «todo» con el estado en Pset_WallCommon.Status;
 *  · no se exportan forjados (IfcSlab): RUBIK no guarda su grosor y no se inventa;
 *  · nada de ubicación: IfcSite sin latitud, longitud ni dirección.
 *
 * Unidades: mm en el fichero (IfcSIUnit MILLI METRE). Plano de RUBIK con y hacia abajo → IFC con Y hacia arriba (Y = −y).
 * UMD: window.RubikIfcLab / module.exports. */
(function (root, factory) {
  const node = typeof module === 'object' && module.exports;
  const deps = node ? {Core: require('../../../../js/project-core.js')} : {Core: root.FloorPlanCore};
  const api = factory(deps);
  if (node) module.exports = api; else root.RubikIfcLab = api;
})(typeof self !== 'undefined' ? self : globalThis, function (deps) {
  'use strict';
  const {Core} = deps;
  const KEY = 'x-psc37-ifc', VERSION = 1;
  const CJK = /[\u2E80-\u2FFF\u3000-\u303F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
  const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$';
  const GUID_RE = /^[0-3][0-9A-Za-z_$]{21}$/;
  const FAMILY = {living: 'Salón', dining: 'Comedor', kitchen: 'Cocina', bedroom: 'Dormitorio', bathroom: 'Baño', toilet: 'Aseo',
    office: 'Despacho', hallway: 'Pasillo', storage: 'Trastero', laundry: 'Lavadero', terrace: 'Terraza', balcony: 'Balcón',
    garage: 'Garaje', utility: 'Cuarto de instalaciones'};
  const STATUS = {existing: 'EXISTING', new: 'NEW', demolished: 'DEMOLISH'};
  const KIND = {door: 'Puerta', 'sliding-door': 'Corredera', window: 'Ventana', opening: 'Hueco de paso'};

  // ---------- SHA-256 (FIPS 180-4), síncrono, sobre UTF-8 ----------
  const K256 = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
    0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
    0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb,
    0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f,
    0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  function sha256(text) {
    const msg = new TextEncoder().encode(text), bits = msg.length * 8, n = ((msg.length + 9 + 63) >> 6) << 6;
    const buf = new Uint8Array(n); buf.set(msg); buf[msg.length] = 0x80;
    const dv = new DataView(buf.buffer); dv.setUint32(n - 4, bits >>> 0); dv.setUint32(n - 8, Math.floor(bits / 2 ** 32));
    const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    const W = new Uint32Array(64), rot = (x, r) => (x >>> r) | (x << (32 - r));
    for (let o = 0; o < n; o += 64) {
      for (let i = 0; i < 16; i++) W[i] = dv.getUint32(o + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rot(W[i - 15], 7) ^ rot(W[i - 15], 18) ^ (W[i - 15] >>> 3), s1 = rot(W[i - 2], 17) ^ rot(W[i - 2], 19) ^ (W[i - 2] >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K256[i] + W[i]) >>> 0;
        const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
    }
    const out = new Uint8Array(32), ov = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) ov.setUint32(i * 4, H[i]);
    return out;
  }
  const hex = bytes => [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');

  // ---------- GUID IFC: 128 bits en 22 caracteres (2 + 5×4 dígitos de base 64) ----------
  function compress(bytes) {
    const digits = (v, k) => { let s = ''; for (let i = 0; i < k; i++) { s = ALPHABET[v % 64] + s; v = Math.floor(v / 64); } return s; };
    let s = digits(bytes[0], 2);
    for (let i = 1; i < 16; i += 3) s += digits(bytes[i] * 65536 + bytes[i + 1] * 256 + bytes[i + 2], 4);
    return s;
  }
  function expand(guid) {
    if (!GUID_RE.test(guid)) throw Error('GUID IFC no válido.');
    const val = s => [...s].reduce((v, ch) => v * 64 + ALPHABET.indexOf(ch), 0), out = new Uint8Array(16);
    out[0] = val(guid.slice(0, 2));
    for (let i = 0; i < 5; i++) { const v = val(guid.slice(2 + i * 4, 6 + i * 4)); out[1 + i * 3] = (v >> 16) & 255; out[2 + i * 3] = (v >> 8) & 255; out[3 + i * 3] = v & 255; }
    return out;
  }
  function guidFromSeed(seed) {
    const b = sha256('rubik-ifc:' + seed).slice(0, 16);
    b[6] = (b[6] & 0x0f) | 0x50; b[8] = (b[8] & 0x3f) | 0x80;   // UUID v5 (por nombre), RFC 4122
    return compress(b);
  }
  function registry(preferred = {}) {
    const used = new Set(), given = new Map(), reused = [], derived = [];
    return {
      claim(seed, rubikId) {
        if (given.has(seed)) return given.get(seed);
        const want = rubikId && preferred[rubikId];
        let g;
        if (want && GUID_RE.test(want) && !used.has(want)) { g = want; reused.push(rubikId); }
        else { g = guidFromSeed(seed); for (let k = 1; used.has(g); k++) g = guidFromSeed(`${seed}#${k}`); if (rubikId) derived.push(rubikId); }
        used.add(g); given.set(seed, g); return g;
      },
      reused, derived, size: () => used.size,
    };
  }

  // ---------- nombres visibles: nunca chino ni id ----------
  const shown = s => (typeof s === 'string' && s.trim() && !CJK.test(s) ? s.trim() : null);
  const roomName = r => shown(r && r.name) || FAMILY[r && r.family] || 'Estancia';
  // «Muro exterior de Salón y Cocina», «Tabique entre Dormitorio y Salón»: las estancias a 100 mm de cada cara.
  function inside(q, ring) { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a.y > q.y) !== (b.y > q.y) && q.x < (b.x - a.x) * (q.y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; }
  function wallLabel(project, w) {
    const dx = w.end.x - w.start.x, dy = w.end.y - w.start.y, L = Math.hypot(dx, dy), n = {x: -dy / L, y: dx / L}, off = w.thicknessMm / 2 + 100;
    const look = s => { const f = []; for (const k of [0.25, 0.5, 0.75]) { const q = {x: w.start.x + dx * k + n.x * off * s, y: w.start.y + dy * k + n.y * off * s}; const r = (project.rooms || []).find(x => inside(q, x.polygon)); if (r && !f.includes(r)) f.push(r); } return f; };
    const a = look(1), b = look(-1), names = [...new Set([...a, ...b].map(roomName))], join = xs => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`;
    if (!names.length) return `${wallName(w)} suelto`;
    if (!a.length || !b.length) return `${wallName(w)} de ${join(names)}`;
    return names.length === 1 ? `${wallName(w)} dentro de ${names[0]}` : `${wallName(w)} entre ${join(names)}`;
  }
  const wallName = w => w.structure === 'exterior' ? 'Muro exterior' : w.structure === 'load-bearing' ? 'Muro de carga' : w.structure === 'low' ? 'Murete' : 'Tabique';

  // ---------- STEP (ISO 10303-21) ----------
  const real = x => { if (!Number.isFinite(x)) throw Error('Coordenada no válida.'); const v = Math.round(x * 1e4) / 1e4 || 0; return Number.isInteger(v) ? `${v}.` : String(v); };
  function str(s) {
    let out = '';
    for (const ch of String(s)) {
      const c = ch.codePointAt(0);
      if (ch === "'") out += "''"; else if (ch === '\\') out += '\\\\';
      else if (c >= 32 && c < 127) out += ch;
      else if (c <= 0xffff) out += `\\X2\\${c.toString(16).toUpperCase().padStart(4, '0')}\\X0\\`;
      else out += `\\X4\\${c.toString(16).toUpperCase().padStart(8, '0')}\\X0\\`;
    }
    return `'${out}'`;
  }
  const list = xs => `(${xs.join(',')})`;

  function isCurved(w) { return !!(w.curve && w.curve.control); }
  function sloped(w) { return w.heightEndMm != null && w.heightEndMm !== w.heightMm; }
  const area = poly => Math.abs(poly.reduce((s, a, i) => { const b = poly[(i + 1) % poly.length]; return s + a.x * b.y - b.x * a.y; }, 0)) / 2;

  /* Exporta el proyecto a IFC4. opciones:
   *   phase: 'final' (por defecto: existente + nuevo) | 'todo' (también lo demolido, con su estado)
   * Devuelve {text, report}. report dice qué se exportó, qué se omitió y por qué, y qué GUID se reutilizaron. */
  function exportIfc(project, options = {}) {
    Core.validate(project, {strict: true});
    const phase = options.phase === 'todo' ? 'todo' : 'final';
    const ext = (project.extensions && project.extensions[KEY]) || {};
    const reg = registry(ext.guids || {}), P = project.id, rows = [], skipped = [], exported = {walls: [], openings: [], rooms: []};
    const add = s => { rows.push(s); return `#${rows.length}`; };
    const seed = (kind, id, role = '') => `${P}:${kind}:${id}${role ? ':' + role : ''}`;
    const gid = (kind, id, role, rubikId) => `'${reg.claim(seed(kind, id, role), rubikId)}'`;
    const pt3 = (x, y, z) => add(`IFCCARTESIANPOINT(${list([real(x), real(y), real(z)])})`);
    const pt2 = (x, y) => add(`IFCCARTESIANPOINT(${list([real(x), real(y)])})`);
    const dir = (...v) => add(`IFCDIRECTION(${list(v.map(real))})`);
    const zUp = dir(0, 0, 1), origin3 = pt3(0, 0, 0), world = add(`IFCAXIS2PLACEMENT3D(${origin3},$,$)`);
    const ctx = add(`IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-05,${world},$)`);
    const body = add(`IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Body','Model',*,*,*,*,${ctx},$,.MODEL_VIEW.,$)`);
    const axisCtx = add(`IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Axis','Model',*,*,*,*,${ctx},$,.GRAPH_VIEW.,$)`);
    const units = add(`IFCUNITASSIGNMENT(${list([add('IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.)'), add('IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.)'),
      add('IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_METRE.)'), add('IFCSIUNIT(*,.PLANEANGLEUNIT.,$,.RADIAN.)')])})`);
    const name = shown(project.name) || 'Proyecto';
    const ifcProject = add(`IFCPROJECT(${gid('project', P)},$,${str(name)},$,$,$,$,(${ctx}),${units})`);
    const place = (rel, x, y, z, ux = 1, uy = 0) => add(`IFCLOCALPLACEMENT(${rel},${add(`IFCAXIS2PLACEMENT3D(${pt3(x, y, z)},${zUp},${dir(ux, uy, 0)})`)})`);
    const sitePl = place('$', 0, 0, 0), bldPl = place(sitePl, 0, 0, 0), stPl = place(bldPl, 0, 0, 0);
    const site = add(`IFCSITE(${gid('site', P)},$,'Parcela',$,$,${sitePl},$,$,.ELEMENT.,$,$,$,$,$)`);
    const bld = add(`IFCBUILDING(${gid('building', P)},$,${str(name)},$,$,${bldPl},$,$,.ELEMENT.,$,$,$)`);
    const storey = add(`IFCBUILDINGSTOREY(${gid('storey', P)},$,'Planta baja',$,$,${stPl},$,$,.ELEMENT.,0.)`);
    const rel = (kind, id, role) => gid(kind, id, role);
    add(`IFCRELAGGREGATES(${rel('rel', P, 'project-site')},$,$,$,${ifcProject},(${site}))`);
    add(`IFCRELAGGREGATES(${rel('rel', P, 'site-building')},$,$,$,${site},(${bld}))`);
    add(`IFCRELAGGREGATES(${rel('rel', P, 'building-storey')},$,$,$,${bld},(${storey}))`);
    const shape = (reps) => add(`IFCPRODUCTDEFINITIONSHAPE($,$,${list(reps)})`);
    const box = (cx, cy, dx, dy, h) => add(`IFCSHAPEREPRESENTATION(${body},'Body','SweptSolid',(${add(`IFCEXTRUDEDAREASOLID(${add(
      `IFCRECTANGLEPROFILEDEF(.AREA.,$,${add(`IFCAXIS2PLACEMENT2D(${pt2(cx, cy)},$)`)},${real(dx)},${real(dy)})`)},${world},${zUp},${real(h)})`)}))`);
    const pset = (kind, id, owner, psetName, props) => {
      const ps = add(`IFCPROPERTYSET(${rel('pset', id, psetName)},$,${str(psetName)},$,${list(props)})`);
      add(`IFCRELDEFINESBYPROPERTIES(${rel('rel', id, psetName)},$,$,$,(${owner}),${ps})`);
    };
    const prop = (n, v) => add(`IFCPROPERTYSINGLEVALUE(${str(n)},$,${v},$)`);
    const label = s => `IFCLABEL(${str(s)})`, bool = b => `IFCBOOLEAN(${b ? '.T.' : '.F.'})`;
    const contained = [], spaces = [];
    const walls = project.walls.filter(w => phase === 'todo' || w.status !== 'demolished');
    for (const w of project.walls) if (!walls.includes(w)) skipped.push({id: w.id, kind: 'wall', reason: 'demolished', text: `${wallName(w)} demolido: no está en la fase final.`});
    for (const w of walls) {
      if (isCurved(w)) { skipped.push({id: w.id, kind: 'wall', reason: 'curved', text: `${wallName(w)} curvo: este laboratorio solo exporta muros rectos.`}); continue; }
      if (sloped(w)) { skipped.push({id: w.id, kind: 'wall', reason: 'sloped', text: `${wallName(w)} inclinado (de ${w.heightMm} a ${w.heightEndMm} mm): este laboratorio solo exporta muros de altura uniforme.`}); continue; }
      const dx = w.end.x - w.start.x, dy = -(w.end.y - w.start.y), L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, t = w.thicknessMm;
      const pl = place(stPl, w.start.x, -w.start.y, 0, ux, uy);
      const axis = add(`IFCSHAPEREPRESENTATION(${axisCtx},'Axis','Curve2D',(${add(`IFCPOLYLINE((${pt2(0, 0)},${pt2(L, 0)}))`)}))`);
      const type = w.structure === 'partition' ? 'PARTITIONING' : w.structure === 'low' ? 'PARAPET' : ['exterior', 'load-bearing'].includes(w.structure) ? 'SOLIDWALL' : 'NOTDEFINED';
      const wall = add(`IFCWALL(${gid('wall', w.id, '', w.id)},$,${str(wallName(w))},$,$,${pl},${shape([axis, box(L / 2, 0, L, t, w.heightMm)])},${str(w.id)},.${type}.)`);
      contained.push(wall); exported.walls.push(w.id);
      const common = [prop('Reference', label(w.id)), add(`IFCPROPERTYENUMERATEDVALUE('Status',$,(${label(STATUS[w.status] || 'NOTKNOWN')}),$)`)];
      if (w.structure === 'exterior') common.push(prop('IsExternal', bool(true)));
      else if (['partition', 'low'].includes(w.structure)) common.push(prop('IsExternal', bool(false)));
      if (w.structure === 'load-bearing') common.push(prop('LoadBearing', bool(true))); else if (w.structure === 'partition') common.push(prop('LoadBearing', bool(false)));
      pset('wall', w.id, wall, 'Pset_WallCommon', common);
      for (const o of project.openings.filter(x => x.wallId === w.id)) {
        const opl = place(pl, o.offsetMm, 0, o.sillHeightMm);
        const hole = add(`IFCOPENINGELEMENT(${gid('opening', o.id, '', o.id)},$,${str(KIND[o.kind] || 'Hueco')},$,$,${opl},${shape([box(o.widthMm / 2, 0, o.widthMm, t + 20, o.heightMm)])},${str(o.id)},.OPENING.)`);
        add(`IFCRELVOIDSELEMENT(${rel('rel', o.id, 'voids')},$,$,$,${wall},${hole})`);
        exported.openings.push(o.id);
        if (o.kind === 'opening') continue;
        // Local de la hoja: x a lo largo del hueco, +Y hacia donde abre (convenio IFC4); LEFT = bisagra en el x local menor.
        let fx = 1, op = 'NOTDEFINED', udo = '$';
        if (o.kind === 'door' && o.swing) {
          const toLeft = o.swing.side === 'left';
          fx = toLeft ? 1 : -1;
          const hingeAtMin = (o.swing.hinge === 'start') === toLeft;
          op = hingeAtMin ? 'SINGLE_SWING_LEFT' : 'SINGLE_SWING_RIGHT';
        } else if (o.kind === 'sliding-door') { op = 'USERDEFINED'; udo = "'SLIDING'"; }
        const fpl = add(`IFCLOCALPLACEMENT(${opl},${add(`IFCAXIS2PLACEMENT3D(${pt3(o.widthMm / 2, 0, 0)},${zUp},${dir(fx, 0, 0)})`)})`);
        const leaf = o.kind === 'window' ? 60 : 40;
        const fill = o.kind === 'window'
          ? add(`IFCWINDOW(${gid('fill', o.id, '', o.id + '#fill')},$,'Ventana',$,$,${fpl},${shape([box(0, 0, o.widthMm, leaf, o.heightMm)])},${str(o.id)},${real(o.heightMm)},${real(o.widthMm)},.WINDOW.,.NOTDEFINED.,$)`)
          : add(`IFCDOOR(${gid('fill', o.id, '', o.id + '#fill')},$,${str(KIND[o.kind])},$,$,${fpl},${shape([box(0, 0, o.widthMm, leaf, o.heightMm)])},${str(o.id)},${real(o.heightMm)},${real(o.widthMm)},.DOOR.,.${op}.,${udo})`);
        add(`IFCRELFILLSELEMENT(${rel('rel', o.id, 'fills')},$,$,$,${hole},${fill})`);
        contained.push(fill);
        // IsExternal: la puerta está en un muro exterior (no es lo mismo que «puerta de entrada», que IFC no tiene).
        if (o.kind !== 'window') pset('fill', o.id, fill, 'Pset_DoorCommon', [prop('Reference', label(o.id)), prop('IsExternal', bool(w.structure === 'exterior'))]);
      }
    }
    const why = {demolished: 'demolido', curved: 'curvo', sloped: 'inclinado'};
    for (const o of project.openings) if (!exported.openings.includes(o.id)) {
      const host = skipped.find(s => s.id === o.wallId);
      skipped.push({id: o.id, kind: 'opening', reason: 'host', text: `${KIND[o.kind] || 'Hueco'} en el muro ${host ? why[host.reason] : 'que falta'}: no se exporta con él.`});
    }
    const H = (project.defaults && project.defaults.wallHeightMm) || 2700;
    for (const r of project.rooms) {
      const poly = r.polygon.map(q => pt2(q.x, -q.y));
      const prof = add(`IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,${add(`IFCPOLYLINE((${[...poly, poly[0]].join(',')}))`)})`);
      const rep = add(`IFCSHAPEREPRESENTATION(${body},'Body','SweptSolid',(${add(`IFCEXTRUDEDAREASOLID(${prof},${world},${zUp},${real(H)})`)}))`);
      // ObjectType: el uso de RUBIK (living, kitchen…), para recuperarlo al volver.
      const ot = r.family && r.family !== 'unspecified' ? str(r.family) : '$';
      const sp = add(`IFCSPACE(${gid('space', r.id, '', r.id)},$,${str(roomName(r))},$,${ot},${place(stPl, 0, 0, 0)},${shape([rep])},${str(roomName(r))},.ELEMENT.,.INTERNAL.,$)`);
      spaces.push(sp); exported.rooms.push(r.id);
      const q = add(`IFCQUANTITYAREA('NetFloorArea',$,$,${real(Math.round(area(r.polygon) / 1e4) / 100)},$)`);
      const eq = add(`IFCELEMENTQUANTITY(${rel('qto', r.id, 'space')},$,'Qto_SpaceBaseQuantities',$,$,(${q}))`);
      add(`IFCRELDEFINESBYPROPERTIES(${rel('rel', r.id, 'qto')},$,$,$,(${sp}),${eq})`);
      pset('space', r.id, sp, 'Pset_SpaceCommon', [prop('Reference', label(r.id)), prop('IsExternal', bool(false))]);
    }
    if (!contained.length) throw Error('No hay muros que exportar: no se ha generado el IFC.');
    add(`IFCRELCONTAINEDINSPATIALSTRUCTURE(${rel('rel', P, 'storey-elements')},$,$,$,${list(contained)},${storey})`);
    if (spaces.length) add(`IFCRELAGGREGATES(${rel('rel', P, 'storey-spaces')},$,$,$,${storey},${list(spaces)})`);
    const stamp = String(project.updatedAt || project.createdAt || '1970-01-01T00:00:00Z').slice(0, 19);
    const text = 'ISO-10303-21;\nHEADER;\n' +
      "FILE_DESCRIPTION(('ViewDefinition [ReferenceView_V1.2]'),'2;1');\n" +
      `FILE_NAME(${str((project.id || 'proyecto') + '.ifc')},${str(stamp)},(''),(''),'RUBIK SOTA laboratorio PSC-37','RUBIK SOTA','');\n` +
      "FILE_SCHEMA(('IFC4'));\nENDSEC;\nDATA;\n" + rows.map((r, i) => `#${i + 1}=${r};`).join('\n') + '\nENDSEC;\nEND-ISO-10303-21;\n';
    return {text, report: {phase, exported, skipped, guids: reg.size(), reused: reg.reused.slice(), derived: reg.derived.slice(), entities: rows.length, sha256: hex(sha256(text))}};
  }

  // ---------- lector STEP mínimo (para comprobar lo que se escribe; no es un lector IFC general) ----------
  function decode(s) {
    return s.replace(/''/g, "'").replace(/\\X2\\([0-9A-F]+)\\X0\\/g, (_, h) => h.match(/.{4}/g).map(c => String.fromCharCode(parseInt(c, 16))).join(''))
      .replace(/\\X4\\([0-9A-F]+)\\X0\\/g, (_, h) => h.match(/.{8}/g).map(c => String.fromCodePoint(parseInt(c, 16))).join('')).replace(/\\\\/g, '\\');
  }
  function parseArgs(src) {
    let i = 0;
    const ws = () => { while (/\s/.test(src[i])) i++; };
    const value = () => {
      ws();
      const c = src[i];
      if (c === '(') { i++; const out = []; ws(); if (src[i] === ')') { i++; return out; } for (;;) { out.push(value()); ws(); if (src[i] === ',') { i++; continue; } if (src[i] === ')') { i++; return out; } throw Error('STEP: lista mal cerrada.'); } }
      if (c === "'") { let j = i + 1, s = ''; for (;;) { if (src[j] === "'" && src[j + 1] === "'") { s += "''"; j += 2; continue; } if (src[j] === "'") break; s += src[j++]; } i = j + 1; return {str: decode(s)}; }
      if (c === '#') { const m = /^#(\d+)/.exec(src.slice(i)); i += m[0].length; return {ref: +m[1]}; }
      if (c === '.') { const j = src.indexOf('.', i + 1); const e = src.slice(i + 1, j); i = j + 1; return {enum: e}; }
      if (c === '$' || c === '*') { i++; return null; }
      const m = /^[A-Z][A-Z0-9_]*/.exec(src.slice(i));
      if (m) { i += m[0].length; ws(); if (src[i] !== '(') throw Error('STEP: tipo sin valor.'); i++; const v = value(); ws(); i++; return {type: m[0], value: v}; }
      const n = /^[-+]?\d+\.?\d*(?:E[-+]?\d+)?/i.exec(src.slice(i)); if (!n) throw Error(`STEP: valor no reconocido cerca de «${src.slice(i, i + 20)}».`); i += n[0].length; return Number(n[0]);
    };
    const v = value(); return v;
  }
  function parse(text) {
    const data = text.slice(text.indexOf('DATA;') + 5, text.lastIndexOf('ENDSEC;')), map = new Map();
    const re = /#(\d+)=([A-Z0-9_]+)(\((?:[^;']|'(?:[^']|'')*')*\));/g; let m;
    while ((m = re.exec(data))) map.set(+m[1], {id: +m[1], type: m[2], args: parseArgs(m[3])});
    return map;
  }
  const S = v => (v && v.str !== undefined ? v.str : null);

  // Comprobaciones de integridad de un IFC escrito por el laboratorio.
  function check(text) {
    const m = parse(text), problems = [], guids = new Map();
    for (const e of m.values()) {
      const visit = v => { if (Array.isArray(v)) v.forEach(visit); else if (v && v.ref && !m.has(v.ref)) problems.push(`#${e.id} apunta a #${v.ref}, que no existe.`); else if (v && v.value !== undefined) visit(v.value); };
      visit(e.args);
      const g = /^IFC(PROJECT|SITE|BUILDING|BUILDINGSTOREY|WALL|OPENINGELEMENT|DOOR|WINDOW|SPACE|REL[A-Z]+|PROPERTYSET|ELEMENTQUANTITY)$/.test(e.type) ? S(e.args[0]) : null;
      if (g !== null) { if (!GUID_RE.test(g)) problems.push(`#${e.id}: GUID mal formado.`); if (guids.has(g)) problems.push(`GUID repetido en #${guids.get(g)} y #${e.id}.`); guids.set(g, e.id); }
    }
    const count = t => [...m.values()].filter(e => e.type === t).length;
    return {ok: !problems.length, problems, entities: m.size, guids: guids.size,
      counts: Object.fromEntries(['IFCSITE', 'IFCBUILDINGSTOREY', 'IFCWALL', 'IFCOPENINGELEMENT', 'IFCDOOR', 'IFCWINDOW', 'IFCSPACE', 'IFCSLAB'].map(t => [t, count(t)]))};
  }

  // ---------- geometría del propio fichero, en los términos de web-ifc (para el importador del producto en Node) ----------
  // Placements: solo giros en el plano (eje z vertical), que es lo que escribe el laboratorio.
  function frames(m) {
    const memo = new Map();
    const of = id => {
      if (id == null) return {ox: 0, oy: 0, oz: 0, ux: 1, uy: 0};
      if (memo.has(id)) return memo.get(id);
      const lp = m.get(id), parent = of(lp.args[0] && lp.args[0].ref), ax = m.get(lp.args[1].ref);
      const loc = m.get(ax.args[0].ref).args[0], d = ax.args[2] ? m.get(ax.args[2].ref).args[0] : [1, 0, 0];
      const zx = ax.args[1] ? m.get(ax.args[1].ref).args[0] : [0, 0, 1];
      if (Math.abs(zx[2] - 1) > 1e-9) throw Error('Este lector solo entiende ejes verticales.');
      const len = Math.hypot(d[0], d[1]), lx = d[0] / len, ly = d[1] / len;
      const f = {ox: parent.ox + parent.ux * loc[0] - parent.uy * loc[1], oy: parent.oy + parent.uy * loc[0] + parent.ux * loc[1], oz: parent.oz + (loc[2] || 0),
        ux: parent.ux * lx - parent.uy * ly, uy: parent.uy * lx + parent.ux * ly};
      memo.set(id, f); return f;
    };
    return of;
  }
  // Huellas en planta con la convención de plan-intake.ifcExtract: mm, x = X, y = Y (sin invertir), h = Z.
  function footprints(text) {
    const m = parse(text), of = frames(m), out = [];
    const solidOf = e => { const shp = m.get(e.args[6].ref); for (const r of shp.args[2]) { const rep = m.get(r.ref); if (S(rep.args[1]) === 'Body') return m.get(rep.args[3][0].ref); } return null; };
    const corners = (e, f) => {
      const sol = solidOf(e), prof = m.get(sol.args[0].ref), depth = sol.args[3], pts = [];
      if (prof.type === 'IFCRECTANGLEPROFILEDEF') {
        const c = m.get(m.get(prof.args[2].ref).args[0].ref).args[0], X = prof.args[3] / 2, Y = prof.args[4] / 2;
        for (const [a, b] of [[-X, -Y], [X, -Y], [X, Y], [-X, Y]]) pts.push([c[0] + a, c[1] + b]);
      } else for (const r of m.get(prof.args[2].ref).args[0].slice(0, -1)) pts.push(m.get(r.ref).args[0]);
      const P = pts.map(([a, b]) => ({x: f.ox + f.ux * a - f.uy * b, y: f.oy + f.uy * a + f.ux * b}));
      return {points: P, minH: f.oz, maxH: f.oz + depth};
    };
    const fills = new Map();
    for (const e of m.values()) if (e.type === 'IFCRELFILLSELEMENT') fills.set(e.args[4].ref, m.get(e.args[5].ref).type);
    for (const e of m.values()) {
      if (!['IFCWALL', 'IFCOPENINGELEMENT', 'IFCSPACE', 'IFCDOOR', 'IFCWINDOW'].includes(e.type)) continue;
      const f = of(e.args[5].ref), g = corners(e, f);
      out.push({guid: S(e.args[0]), type: e.type, axis: {x: f.ux, y: f.uy}, tag: ['IFCWALL', 'IFCOPENINGELEMENT', 'IFCDOOR', 'IFCWINDOW'].includes(e.type) ? S(e.args[7]) : null,
        name: S(e.args[2]), longName: e.type === 'IFCSPACE' ? S(e.args[7]) : null, fill: fills.get(e.id) || null, operation: e.type === 'IFCDOOR' ? e.args[11] && e.args[11].enum : null, ...g});
    }
    return out;
  }
  // Lo que web-ifc + plan-intake.ifcExtract darían para este fichero (geometría de caja, sin restar huecos).
  function extractLike(text) {
    const fp = footprints(text), kind = t => (t === 'IFCDOOR' ? 'door' : t === 'IFCWINDOW' ? 'window' : 'opening');
    return {
      walls: fp.filter(e => e.type === 'IFCWALL').map(e => ({points: e.points, minH: e.minH, maxH: e.maxH})),
      openings: fp.filter(e => e.type === 'IFCOPENINGELEMENT').map(e => ({kind: kind(e.fill), points: e.points, minH: e.minH, maxH: e.maxH})),
      spaces: fp.filter(e => e.type === 'IFCSPACE').map(e => ({name: e.longName || e.name || '', polygon: e.points, minH: e.minH, maxH: e.maxH})),
    };
  }

  // ---------- emparejar lo importado con lo exportado ----------
  // Centro de una huella: centro del rectángulo orientado por su lado más largo (los vértices de un hueco restado no lo mueven).
  function center(points) {
    let best = null;
    for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) {
      const d = Math.hypot(points[j].x - points[i].x, points[j].y - points[i].y); if (!best || d > best.d) best = {d, a: points[i], b: points[j]};
    }
    const ux = (best.b.x - best.a.x) / best.d, uy = (best.b.y - best.a.y) / best.d;
    let lx = Math.min(...points.map(p => p.x)), hx = Math.max(...points.map(p => p.x)), ly = Math.min(...points.map(p => p.y)), hy = Math.max(...points.map(p => p.y));
    if (Math.abs(ux) > 1e-6 && Math.abs(uy) > 1e-6) { // oblicuo: proyección sobre su eje
      const t = points.map(p => p.x * ux + p.y * uy), n = points.map(p => -p.x * uy + p.y * ux), tc = (Math.min(...t) + Math.max(...t)) / 2, nc = (Math.min(...n) + Math.max(...n)) / 2;
      return {x: tc * ux - nc * uy, y: tc * uy + nc * ux};
    }
    return {x: (lx + hx) / 2, y: (ly + hy) / 2};
  }
  const centroid = poly => { let a = 0, x = 0, y = 0; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], k = p.x * q.y - q.x * p.y; a += k; x += (p.x + q.x) * k; y += (p.y + q.y) * k; }); return a ? {x: x / (3 * a), y: y / (3 * a)} : poly[0]; };
  // Puntos de RUBIK (y abajo) de lo que hay en un proyecto, para comparar.
  function places(p) {
    const out = [];
    for (const w of p.walls) out.push({kind: 'wall', id: w.id, at: {x: (w.start.x + w.end.x) / 2, y: (w.start.y + w.end.y) / 2}, item: w});
    for (const o of p.openings) {
      const w = p.walls.find(x => x.id === o.wallId); if (!w) continue;
      const L = Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y), f = (o.offsetMm + o.widthMm / 2) / L;
      out.push({kind: 'opening', id: o.id, at: {x: w.start.x + (w.end.x - w.start.x) * f, y: w.start.y + (w.end.y - w.start.y) * f}, item: o, wall: w});
    }
    for (const r of p.rooms) out.push({kind: 'space', id: r.id, at: centroid(r.polygon), item: r});
    return out;
  }
  // Empareja por cercanía tras alinear los centros de los muros (el importador desplaza el plano a su margen).
  function match(a, b, tol = 150) {
    const pa = places(a), pb = places(b), wa = pa.filter(x => x.kind === 'wall'), wb = pb.filter(x => x.kind === 'wall');
    const mean = xs => ({x: xs.reduce((s, q) => s + q.at.x, 0) / xs.length, y: xs.reduce((s, q) => s + q.at.y, 0) / xs.length});
    // Alineación robusta: esquina mínima de los extremos de muro.
    const minC = p => ({x: Math.min(...p.walls.flatMap(w => [w.start.x, w.end.x])), y: Math.min(...p.walls.flatMap(w => [w.start.y, w.end.y]))});
    const ca = minC(a), cb = minC(b), dx = cb.x - ca.x, dy = cb.y - ca.y; void mean; void wa; void wb;
    const pairs = [], used = new Set();
    for (const kind of ['wall', 'opening', 'space']) {
      const cand = [];
      for (const x of pa.filter(q => q.kind === kind)) for (const y of pb.filter(q => q.kind === kind)) {
        const d = Math.hypot(y.at.x - dx - x.at.x, y.at.y - dy - x.at.y); if (d <= tol) cand.push({x, y, d});
      }
      cand.sort((p, q) => p.d - q.d);
      const ux = new Set();
      for (const c of cand) { if (ux.has(c.x.id) || used.has(c.y.id)) continue; ux.add(c.x.id); used.add(c.y.id); pairs.push(c); }
    }
    return {pairs, shift: {x: dx, y: dy}, unmatchedA: pa.filter(x => !pairs.some(p => p.x === x)), unmatchedB: pb.filter(y => !pairs.some(p => p.y === y))};
  }

  // Bisagra y sentido de una puerta en coordenadas del plano (para comparar aunque el muro se haya invertido).
  function swingWorld(pl, o, shift = {x: 0, y: 0}) {
    if (!o.swing || !pl.wall) return null;
    const w = pl.wall, L = Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y), u = {x: (w.end.x - w.start.x) / L, y: (w.end.y - w.start.y) / L};
    const s = o.swing.hinge === 'start' ? o.offsetMm : o.offsetMm + o.widthMm, n = o.swing.side === 'right' ? {x: -u.y, y: u.x} : {x: u.y, y: -u.x};
    return {h: {x: w.start.x + u.x * s - shift.x, y: w.start.y + u.y * s - shift.y}, n};
  }
  /* Qué se conserva y qué se pierde de un proyecto a su reimportación.
   * Devuelve {rows, losses, summary}. losses: frases agrupadas por causa. */
  function compare(original, imported, options = {}) {
    const phase = options.phase === 'todo' ? 'todo' : 'final';
    const src = Core.clone(original);
    if (phase === 'final') { const gone = new Set(src.walls.filter(w => w.status === 'demolished').map(w => w.id)); src.walls = src.walls.filter(w => !gone.has(w.id)); src.openings = src.openings.filter(o => !gone.has(o.wallId)); }
    src.walls = src.walls.filter(w => !isCurved(w) && !sloped(w)); src.openings = src.openings.filter(o => src.walls.some(w => w.id === o.wallId));
    const mt = match(src, imported), rows = [], losses = new Map();
    const lose = (key, text, id) => { const l = losses.get(key) || {key, text, ids: []}; l.ids.push(id); losses.set(key, l); };
    const len = w => Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y);
    for (const {x, y} of mt.pairs) {
      if (x.kind === 'wall') {
        const a = x.item, b = y.item, d = {length: Math.round(len(b) - len(a)), thickness: b.thicknessMm - a.thicknessMm, height: b.heightMm - a.heightMm};
        rows.push({kind: 'wall', id: a.id, to: b.id, label: wallName(a), ...d, ok: Math.abs(d.length) <= 5 && Math.abs(d.thickness) <= 2 && Math.abs(d.height) <= 2});
        if (Math.abs(d.length) > 5) lose('wall-length', 'longitud de muro distinta', a.id);
        if (a.status !== b.status) lose('status', 'el estado de obra (nuevo/existente)', a.id);
        if (a.structure !== b.structure) lose('structure', 'el uso del muro (exterior, tabique…)', a.id);
        if (a.surfaceMaterialId && a.surfaceMaterialId !== b.surfaceMaterialId) lose('wall-material', 'el material de los muros', a.id);
      } else if (x.kind === 'opening') {
        const a = x.item, b = y.item, d = {width: b.widthMm - a.widthMm, height: b.heightMm - a.heightMm, sill: b.sillHeightMm - a.sillHeightMm};
        const sA = swingWorld(x, a), sB = swingWorld(y, b, mt.shift);
        const swingOk = a.kind !== 'door' ? !b.swing || b.kind !== 'door' : !sA ? !sB : !!sB && Math.hypot(sA.h.x - sB.h.x, sA.h.y - sB.h.y) < 30 && sA.n.x * sB.n.x + sA.n.y * sB.n.y > 0.5;
        rows.push({kind: 'opening', id: a.id, to: b.id, label: KIND[a.kind], toKind: b.kind, ...d, swingOk, ok: a.kind === b.kind && swingOk && Object.values(d).every(v => Math.abs(v) <= 2)});
        if (a.kind !== b.kind) lose(`kind:${a.kind}>${b.kind}`, `${KIND[a.kind].toLowerCase()} → ${(KIND[b.kind] || b.kind).toLowerCase()}`, a.id);
        const sw = swingWorld(x, a), sv = swingWorld(y, b, mt.shift);
        if (a.kind === 'door' && sw && !(sv && Math.hypot(sw.h.x - sv.h.x, sw.h.y - sv.h.y) < 30 && sw.n.x * sv.n.x + sw.n.y * sv.n.y > 0.5)) lose('swing', 'el giro de las puertas (bisagra y sentido)', a.id);
        if (!a.swing && b.swing) lose('swing-invented', 'giros que no estaban (bisagra A, lado 1, sin revisar)', a.id);
        if (a.isEntrance && !b.isEntrance) lose('entrance', 'cuál es la puerta de entrada', a.id);
        if (Object.values(d).some(v => Math.abs(v) > 2)) lose('opening-size', 'medidas de hueco distintas', a.id);
      } else {
        const a = x.item, b = y.item, da = Math.round((area(b.polygon) - area(a.polygon)) / 1e4) / 100;
        rows.push({kind: 'space', id: a.id, to: b.id, label: roomName(a), toName: roomName(b), area: da, ok: Math.abs(da) <= 0.01 && roomName(a) === roomName(b)});
        if (roomName(a) !== roomName(b)) lose('room-name', 'el nombre de la estancia', a.id);
        if (a.family && a.family !== b.family) lose('family', 'el uso de la estancia', a.id);
        if (a.floorMaterialId !== b.floorMaterialId) lose('floor', 'el suelo de cada estancia', a.id);
      }
    }
    for (const x of mt.unmatchedA) lose(`missing:${x.kind}`, x.kind === 'wall' ? 'muros que no vuelven' : x.kind === 'opening' ? 'huecos que no vuelven' : 'estancias que no vuelven', x.id);
    for (const y of mt.unmatchedB) lose(`extra:${y.kind}`, y.kind === 'wall' ? 'muros que aparecen de más' : y.kind === 'opening' ? 'huecos que aparecen de más' : 'estancias que aparecen de más', y.id);
    if ((src.objects || []).length && !(imported.objects || []).length) lose('objects', 'los muebles (IFC lleva arquitectura, no mobiliario en este corte)', `${src.objects.length}`);
    const n = k => rows.filter(r => r.kind === k).length, ok = k => rows.filter(r => r.kind === k && r.ok).length;
    return {rows, losses: [...losses.values()], shift: mt.shift,
      summary: {walls: [ok('wall'), n('wall'), src.walls.length], openings: [ok('opening'), n('opening'), src.openings.length], spaces: [ok('space'), n('space'), src.rooms.length]}};
  }

  /* Lo que dice un IFC de cada elemento, leído del texto STEP (cualquier IFC4 escrito con entidades estándar):
   * GlobalId → {type, tag, predefined, operation, userDefined, psets: {Pset_x: {Prop: valor}}}. */
  function semantics(text) {
    const m = parse(text), out = new Map();
    const val = v => (v == null ? null : v.value !== undefined ? (v.value && v.value.enum ? v.value.enum === 'T' : v.value && v.value.str !== undefined ? v.value.str : v.value) : v.str !== undefined ? v.str : v.enum !== undefined ? v.enum : v);
    for (const e of m.values()) {
      if (!/^IFC(WALL|WALLSTANDARDCASE|OPENINGELEMENT|DOOR|WINDOW|SPACE)$/.test(e.type)) continue;
      const g = S(e.args[0]); if (!g) continue;
      const tagged = e.type !== 'IFCSPACE';
      out.set(g, {id: e.id, type: e.type, tag: tagged ? S(e.args[7]) : null,
        predefined: e.type === 'IFCWALL' || e.type === 'IFCOPENINGELEMENT' ? e.args[8] && e.args[8].enum : e.type === 'IFCDOOR' || e.type === 'IFCWINDOW' ? e.args[10] && e.args[10].enum : null,
        objectType: S(e.args[4]), operation: e.type === 'IFCDOOR' ? e.args[11] && e.args[11].enum : null, userDefined: e.type === 'IFCDOOR' ? S(e.args[12]) : null, psets: {}});
    }
    const byId = new Map([...out.values()].map(s => [s.id, s]));
    for (const e of m.values()) {
      if (e.type !== 'IFCRELDEFINESBYPROPERTIES') continue;
      const ps = m.get(e.args[5].ref); if (!ps || ps.type !== 'IFCPROPERTYSET') continue;
      const props = {};
      for (const r of ps.args[4] || []) {
        const pr = m.get(r.ref); if (!pr) continue;
        if (pr.type === 'IFCPROPERTYSINGLEVALUE') props[S(pr.args[0])] = val(pr.args[2]);
        else if (pr.type === 'IFCPROPERTYENUMERATEDVALUE') props[S(pr.args[0])] = (pr.args[2] || []).map(val)[0] ?? null;
      }
      for (const o of e.args[4] || []) { const s = byId.get(o.ref); if (s) s.psets[S(ps.args[2])] = props; }
    }
    return out;
  }
  const STATUS_BACK = {EXISTING: 'existing', NEW: 'new', DEMOLISH: 'demolished'};

  /* Recupera en el proyecto importado lo que el IFC sí traía y el importador no lee:
   *  · el GlobalId de cada muro, hueco, hoja y estancia (extensión x-psc37-ifc), para reutilizarlo al volver a exportar;
   *  · el estado de obra (Pset_WallCommon.Status) y el uso del muro (IsExternal, LoadBearing, PredefinedType);
   *  · el giro de cada puerta (OperationType + ejes de la hoja) y las correderas.
   * elements: [{guid, type, points, axis?}] en la convención de web-ifc (x, y sin invertir, mm; axis = eje x de la hoja).
   * sem: semantics(text). Devuelve {project, adopted, unmatched, recovered: {status, structure, swing, sliding}}. */
  function adopt(imported, elements, sem = new Map()) {
    const p = Core.clone(imported), kindOf = t => (/^IFCWALL/.test(t) ? 'wall' : t === 'IFCOPENINGELEMENT' ? 'opening' : t === 'IFCSPACE' ? 'space' : null);
    const items = elements.filter(e => kindOf(e.type) && GUID_RE.test(e.guid || '')).map(e => ({...e, kind: kindOf(e.type), at: e.type === 'IFCSPACE' ? centroid(e.points) : center(e.points)}));
    const recovered = {status: 0, structure: 0, swing: 0, sliding: 0, unknownSwing: 0, family: 0};
    if (!items.length) return {project: p, adopted: 0, unmatched: 0, recovered};
    // Al plano de RUBIK: el importador invierte y (y = maxY − Y) y desplaza a su margen; se alinea por la esquina exterior de los muros.
    const W = items.filter(e => e.kind === 'wall'), maxY = Math.max(...W.flatMap(e => e.points.map(q => q.y))), minX = Math.min(...W.flatMap(e => e.points.map(q => q.x)));
    const minRubik = {x: Math.min(...p.walls.flatMap(w => [w.start.x - w.thicknessMm / 2, w.end.x - w.thicknessMm / 2])), y: Math.min(...p.walls.flatMap(w => [w.start.y - w.thicknessMm / 2, w.end.y - w.thicknessMm / 2]))};
    const map = q => ({x: q.x - minX + minRubik.x, y: maxY - q.y + minRubik.y});
    const here = places(p), guids = {}, taken = new Set(), hit = new Map();
    let adopted = 0;
    for (const kind of ['wall', 'opening', 'space']) {
      const cand = [];
      for (const e of items.filter(x => x.kind === kind)) for (const h of here.filter(x => x.kind === kind)) { const at = map(e.at), d = Math.hypot(at.x - h.at.x, at.y - h.at.y); if (d <= 200) cand.push({e, h, d}); }
      cand.sort((a, b) => a.d - b.d);
      for (const c of cand) { if (taken.has(c.e.guid) || guids[c.h.id]) continue; taken.add(c.e.guid); guids[c.h.id] = c.e.guid; hit.set(c.h.id, c); adopted++; }
    }
    // Hojas: la que llena cada hueco emparejado (IfcRelFillsElement, o la más cercana a su centro).
    const fills = elements.filter(e => (e.type === 'IFCDOOR' || e.type === 'IFCWINDOW') && GUID_RE.test(e.guid || ''));
    for (const o of p.openings) {
      const c = hit.get(o.id); if (!c) continue;
      let best = null;
      for (const f of fills) { if (taken.has(f.guid)) continue; const d = Math.hypot(center(f.points).x - c.e.at.x, center(f.points).y - c.e.at.y); if (d <= 200 && (!best || d < best.d)) best = {f, d}; }
      if (!best) continue;
      taken.add(best.f.guid); guids[o.id + '#fill'] = best.f.guid; adopted++;
      const s = sem.get(best.f.guid), w = p.walls.find(x => x.id === o.wallId);
      if (!s || best.f.type !== 'IFCDOOR' || !w) continue;
      if (s.operation === 'USERDEFINED' && /SLIDING/.test(s.userDefined || '')) { o.kind = 'sliding-door'; delete o.swing; recovered.sliding++; continue; }
      // Sin forma de abrir en el IFC: el giro que puso el importador es inventado y se quita (se dice, no se adivina).
      if ((!s.operation || s.operation === 'NOTDEFINED') && o.swing && o.source && o.source.review === 'unreviewed') { delete o.swing; recovered.unknownSwing++; continue; }
      if (!/^SINGLE_SWING_(LEFT|RIGHT)$/.test(s.operation || '') || !best.f.axis) continue;
      const L = Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y), u = {x: (w.end.x - w.start.x) / L, y: (w.end.y - w.start.y) / L};
      const ax = {x: best.f.axis.x, y: -best.f.axis.y}, n = {x: -best.f.axis.y, y: -best.f.axis.x};   // a RUBIK (y abajo): eje x y +Y local
      const hingeToMinX = s.operation === 'SINGLE_SWING_LEFT', towardStart = (hingeToMinX ? -1 : 1) * (ax.x * u.x + ax.y * u.y) < 0;
      const right = {x: -u.y, y: u.x};
      o.swing = {hinge: towardStart ? 'start' : 'end', side: n.x * right.x + n.y * right.y > 0 ? 'right' : 'left'};
      recovered.swing++;
    }
    for (const w of p.walls) {
      const s = guids[w.id] && sem.get(guids[w.id]); if (!s) continue;
      const c = s.psets.Pset_WallCommon || {};
      const st = STATUS_BACK[c.Status]; if (st && st !== w.status) { w.status = st; recovered.status++; }
      const structure = c.LoadBearing === true ? 'load-bearing' : c.IsExternal === true ? 'exterior' : s.predefined === 'PARTITIONING' || c.LoadBearing === false ? 'partition' : s.predefined === 'PARAPET' ? 'low' : null;
      if (structure && structure !== w.structure) { w.structure = structure; recovered.structure++; }
    }
    const FAM = new Set(Object.keys(FAMILY).concat(['other']));
    for (const r of p.rooms) {
      const s = guids[r.id] && sem.get(guids[r.id]); if (!s || !FAM.has(s.objectType)) continue;
      if (r.family !== s.objectType) { r.family = s.objectType; recovered.family++; }
    }
    p.extensions = {...(p.extensions || {}), [KEY]: {version: VERSION, guids}};
    Core.validate(p, {strict: true});
    return {project: p, adopted, unmatched: items.length + fills.length - adopted, recovered};
  }

  return {KEY, VERSION, GUID_RE, sha256, hex, compress, expand, guidFromSeed, registry, exportIfc, parse, check, footprints, extractLike, compare, adopt, semantics, match, roomName, wallName, wallLabel, center};
});
