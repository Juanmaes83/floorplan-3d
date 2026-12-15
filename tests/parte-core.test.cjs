// Auditoría UI-UX 14/12/2026 · corte 7.1: núcleo del parte móvil (perfiles, reglas de vídeo y luz, lista de comprobación).
const {test}=require('node:test'),assert=require('node:assert/strict');
const C=require('../js/parte-core.js');
const CJK=/[㐀-鿿豈-﫿]/;

test('seis formularios, uno por profesión de la Home, en ES y EN sin chino',()=>{
 assert.deepEqual(C.PROFILES.map(p=>p.id),['renovation','interior','architecture','real-estate','developer','construction']);
 for(const p of C.PROFILES){
  assert.ok(p.fields.some(f=>f.required),'cada perfil tiene campos obligatorios: '+p.id);
  const texts=[p.es,p.en,...p.title,...p.where,...p.what,...p.fields.flatMap(f=>[...f.label,...(f.options||[]).flatMap(o=>[o.es,o.en])])];
  assert.ok(texts.every(t=>typeof t==='string'&&t.trim()&&!CJK.test(t)),p.id);
  assert.equal(new Set(p.fields.map(f=>f.id)).size,p.fields.length);
 }
});
test('vídeo de 30 a 60 s y control de luz para vídeo y foto',()=>{
 assert.deepEqual(C.videoState(12),{usable:false,missing:18,stop:false,left:48});
 assert.equal(C.videoState(30).usable,true);assert.equal(C.videoState(60).stop,true);
 assert.deepEqual(C.acceptVideo({seconds:29.5,light:120}),{ok:false,reason:'short'});
 assert.deepEqual(C.acceptVideo({seconds:62,light:120}),{ok:false,reason:'long'});
 assert.deepEqual(C.acceptVideo({seconds:45,light:20}),{ok:false,reason:'dark'});
 assert.deepEqual(C.acceptVideo({seconds:45,light:120}),{ok:true});
 assert.deepEqual(C.acceptPhoto({light:10}),{ok:false,reason:'dark'});assert.deepEqual(C.acceptPhoto({light:200}),{ok:true});
 assert.equal(C.light(10),'dark');assert.equal(C.light(50),'dim');assert.equal(C.light(150),'ok');
 const px=v=>new Uint8ClampedArray([v,v,v,255,v,v,v,255]);assert.equal(Math.round(C.luminance(px(100))),100);
});
test('lista de comprobación: verde lo completo, rojo lo que falta, con el paso donde completarlo',()=>{
 let c=C.checklist(C.normalize({profile:'renovation'}));
 assert.equal(c.complete,false);
 assert.deepEqual(c.missing.map(r=>[r.id,r.step]),[['where',1],['what',1],['author',1],['evidence',2],['field:falla',3],['field:oficios',3],['field:urgencia',3]]);
 c=C.checklist({...C.normalize({profile:'renovation',where:'Piso de arriba',what:'Humedad',author:'QA',fields:{falla:'humedad',oficios:['fontanero','pintor'],urgencia:'alta'}}),evidences:[{kind:'photo'}]});
 assert.equal(c.complete,true);assert.ok(c.rows.every(r=>r.done));
});
test('normaliza: valores fuera de la lista, números y textos largos no entran',()=>{
 const n=C.normalize({profile:'architecture',where:'x'.repeat(500),fields:{ocupantes:'3,5',estructura:'inventado',superficie:'-2',programa:'Salón\nCocina'}});
 assert.equal(n.where.length,C.LIMITS.short);assert.equal(n.fields.ocupantes,'3.5');assert.equal(n.fields.estructura,'');assert.equal(n.fields.superficie,'');
 assert.equal(C.normalize({profile:'nada'}).profile,'');
 const f=C.byId('renovation').fields.find(x=>x.id==='oficios');
 assert.equal(C.valueText(f,['fontanero','albanil','pintor'],'es'),'Fontanero → Albañil → Pintor');
 assert.equal(C.valueText(f,['fontanero','albanil','pintor'],'en'),'Plumber → Bricklayer → Painter');
});
