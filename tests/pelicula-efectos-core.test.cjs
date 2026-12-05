// «Tu proyecto cobra vida»: tres efectos con guion > 20 s, requisitos sobre datos reales y estimación honesta.
const {test}=require('node:test'),assert=require('node:assert/strict');
const E=require('../js/pelicula-efectos-core.js'),ref=require('../js/reference-project.js');
test('tres efectos con nombre ES/EN, qué explica, inicio, transición y final',()=>{
 assert.deepEqual(E.EFFECTS.map(e=>e.id),['pieza-a-pieza','maqueta-abierta','desde-el-paisaje']);
 for(const e of E.EFFECTS)for(const k of ['name','explains','chooseWhen','start','transition','end'])assert.ok(e[k].es&&e[k].en,e.id+' '+k);});
test('cada guion dura estrictamente más de 20 s, planos contiguos y fotogramas coherentes',()=>{
 for(const e of E.EFFECTS){const s=E.script(e.id);assert.ok(s.seconds>20,e.id);let t=0;for(const sh of s.shots){assert.equal(sh.seconds[0],t);t=sh.seconds[1];}assert.equal(s.frames,Math.round(s.seconds*24));assert.equal(s.shots.at(-1).frames[1],s.frames-1);}});
test('requisitos sobre el proyecto real: el ejemplo cumple Pieza a pieza y Maqueta abierta; Desde el paisaje pide emplazamiento',()=>{
 assert.equal(E.requirements('pieza-a-pieza',ref).ready,true);assert.equal(E.requirements('maqueta-abierta',ref).ready,true);
 const p=E.requirements('desde-el-paisaje',ref,{siteMissing:['parcel']});assert.equal(p.ready,false);
 assert.deepEqual(p.rows.filter(r=>!r.ok).map(r=>r.key),['site']);assert.deepEqual(p.rows.find(r=>r.key==='site').missing,['parcel']);
 assert.equal(E.requirements('desde-el-paisaje',ref,{siteMissing:[]}).ready,true,'con emplazamiento completo y la entrada marcada del ejemplo');
 const vacio={rooms:[],walls:[],openings:[]};assert.equal(E.requirements('pieza-a-pieza',vacio).ready,false);});
test('estimación: sin medición real dice «no disponible»; con medición da rango y factores',()=>{
 const s=E.script('maqueta-abierta'),p=E.PROFILES[0];assert.deepEqual(E.estimate(s,p,{}).available,false);
 const r=E.estimate(s,p,{'revision':30});assert.equal(r.seconds,720*30);assert.ok(r.low<r.seconds&&r.high>r.seconds);assert.equal(r.factors.at(-1).source,'measured');});
test('los perfiles son los del kit de rodaje (mismos id, resolución y muestras)',()=>{
 const py=require('node:fs').readFileSync(require('node:path').join(__dirname,'../scripts/interop/blender-rodaje.py'),'utf8');const m=JSON.parse(/^PROFILES = (\{.*\})$/m.exec(py)[1]);
 for(const p of E.PROFILES){assert.equal(m[p.id].res,p.res,p.id);assert.equal(m[p.id].samples,p.samples,p.id);}});
test('muestra: transición completa del propio guion, continua a 24 fps, reconocible (≥ 8 s) y más corta que la película',()=>{
 const esperado={'pieza-a-pieza':['walls','openings'],'maqueta-abierta':['furniture','enter'],'desde-el-paisaje':['access','door']};
 for(const e of E.EFFECTS){const s=E.script(e.id),m=s.sample;assert.deepEqual(m.shots,esperado[e.id],e.id);
  const a=s.shots.find(x=>x.id===m.shots[0]),b=s.shots.find(x=>x.id===m.shots.at(-1));assert.deepEqual(m.frames,[a.frames[0],b.frames[1]]);
  assert.ok(m.seconds[1]-m.seconds[0]>=8&&m.seconds[1]-m.seconds[0]<s.seconds,e.id);assert.equal(s.fps,24);}});
test('lo que falta del emplazamiento se dice con palabras, nunca con la clave interna (ES y EN)',()=>{
 const keys=['site','parcel','buildingPlacement.horizontal','buildingPlacement.vertical','northOffsetDeg','terrain','terrain.session','orthophoto','orthophoto.session','terrain.licence:no-export','orthophoto.licence:attribution-only','clave-nueva'];
 for(const k of keys){const l=E.missingLabel(k);for(const lang of ['es','en']){assert.ok(l[lang]&&l[lang].length>2,k+' '+lang);
  assert.doesNotMatch(l[lang],/buildingPlacement|northOffsetDeg|\.session|licence:|clave-nueva/,`${k} ${lang}: «${l[lang]}»`);}
  assert.doesNotMatch(l.es,/\b(parcel|terrain|orthophoto|site)\b/,`${k} es: «${l.es}»`);}
 assert.equal(E.missingLabel('parcel').es,'la parcela');assert.equal(E.missingLabel('parcel').en,'the parcel');
 assert.equal(E.missingLabel('clave-nueva').es,'un dato del emplazamiento','clave desconocida → genérico');
 // Mismo vocabulario que «Escena para Blender» (scene-export-ui.js · SITE_MISSING).
 const ui=require('node:fs').readFileSync(require('node:path').join(__dirname,'../js/scene-export-ui.js'),'utf8');
 for(const k of ['parcel','terrain','orthophoto','terrain.session','orthophoto.session','northOffsetDeg']){const l=E.missingLabel(k);assert.ok(ui.includes(`'${l.es}'`)&&ui.includes(`'${l.en}'`),k);}});
