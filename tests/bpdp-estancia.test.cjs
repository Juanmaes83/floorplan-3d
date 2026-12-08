// #48 · Elegir una estancia en Blueprint 3D y Despiece 3D: qué piezas le pertenecen (solo geometría del proyecto).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Model=require('../bpdp/runtime/model.js');
const load=s=>JSON.parse(fs.readFileSync(path.join(__dirname,'..','bpdp','data',s,'package.json'),'utf8'));
const CJK=/[぀-ヿ㐀-鿿豈-﫿가-힯]/;
let R;test.before(async()=>{R=await import('../bpdp/runtime/estancia.js');});

test('vivienda de ejemplo: cada estancia tiene suelo, techo, muros y sus muebles; nombres visibles sin chino',()=>{
 const pkg=load('rubik-real'),M=Model.build(pkg),rooms=R.roomsOf(pkg);
 assert.equal(rooms.length,pkg.project.rooms.length);
 assert.ok(rooms.every(r=>r.name&&!CJK.test(r.name)),rooms.map(r=>r.name).join('|'));
 const inside=(p,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)c=!c;}return c;};
 for(const r of rooms){
  const keys=R.roomKeys(M,pkg,r.id),room=pkg.project.rooms.find(x=>x.id===r.id),sys=[...keys].map(k=>M.byKey.get(k).system);
  assert.ok(keys.has(`floors:${r.id}`),`${r.name}: suelo`);
  assert.ok(sys.filter(s=>s==='walls').length>=2,`${r.name}: muros del contorno (${sys.filter(s=>s==='walls').length})`);
  assert.ok(keys.size<M.components.length/2,`${r.name}: no toda la vivienda (${keys.size}/${M.components.length})`);
  // Muebles: todos los que apoyan dentro y ninguno de fuera.
  const own=pkg.project.objects.filter(o=>inside(o.position,room.polygon)).map(o=>o.id),got=[...keys].map(k=>M.byKey.get(k)).filter(c=>c.system==='furniture').map(c=>c.entityId);
  assert.deepEqual(got.sort(),own.filter(id=>M.components.some(c=>c.entityId===id&&c.system==='furniture')).sort(),`${r.name}: muebles`);
  // Ningún suelo de otra estancia.
  assert.ok([...keys].every(k=>!k.startsWith('floors:')||k===`floors:${r.id}`));
 }
 // Los huecos elegidos son de muros elegidos.
 const k=R.roomKeys(M,pkg,rooms[0].id),walls=new Set([...k].map(x=>M.byKey.get(x)).filter(c=>c.system==='walls').map(c=>c.entityId));
 for(const c of [...k].map(x=>M.byKey.get(x)).filter(c=>c.system==='openings'))assert.ok(walls.has(c.entity.wallId));
 assert.equal(R.roomKeys(M,pkg,'no-existe').size,0);
});

test('escena sintética: la estancia se queda en su planta y no arrastra cimentación ni cubierta',()=>{
 const pkg=load('synthetic'),M=Model.build(pkg),rooms=R.roomsOf(pkg);
 assert.ok(rooms.length>=2&&rooms.every(r=>/ · /.test(r.name)),'la planta se nombra');
 for(const r of rooms){const keys=[...R.roomKeys(M,pkg,r.id)].map(k=>M.byKey.get(k));
  assert.ok(keys.length>0,r.name);
  assert.ok(keys.every(c=>!c.level||c.level===r.levelId),`${r.name}: solo su planta`);
  assert.ok(keys.every(c=>!['foundation','roof','roof-structure','roof-finish'].includes(c.system)),`${r.name}: sin cimentación ni cubierta`);
  assert.ok(keys.some(c=>c.system==='walls'||c.system==='envelope'||c.system==='partitions'),`${r.name}: cerramientos`);}
});

test('selector: «Toda la vivienda» y cada estancia, con estado pulsado y texto escapado',()=>{
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const html=R.pickerHtml([{id:'a',name:'Cocina'},{id:'b"x',name:'<Baño>'}],'a',esc);
 assert.match(html,/data-room="" aria-pressed="false">Toda la vivienda/);
 assert.match(html,/data-room="a" aria-pressed="true">Cocina/);
 assert.match(html,/data-room="b&quot;x" aria-pressed="false">&lt;Baño&gt;/);
});
