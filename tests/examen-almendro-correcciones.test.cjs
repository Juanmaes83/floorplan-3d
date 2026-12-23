// Fallos encontrados al preparar el examen de Casa Almendro (tools/mod-qa/casa-almendro/EXAMEN.md).
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const I=require('../js/plan-intake.js'),V=require('../js/project-verify-core.js'),T=require('../js/tracing-core.js'),Dxf=require('../vendor/dxf-parser/dxf-parser.js');
const dir=path.join(__dirname,'../tools/mod-qa/casa-almendro'),house=JSON.parse(fs.readFileSync(dir+'/casa-almendro.json','utf8'));
const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a.x*b.y-b.x*a.y;},0)/2e6),plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const load=n=>I.dxfToProject(new Dxf().parseSync(fs.readFileSync(`${dir}/planos/planta-${n}.dxf`,'latin1')),{name:n});
['baja','alta'].forEach((name,i)=>test(`DXF externo con un rectángulo por tramo y ventanas en líneas: planta ${name} completa`,()=>{
 const {project,report}=load(name),source=house.levels[i].project,windows=source.openings.filter(o=>o.kind==='window'||o.kind==='sliding-door').length;
 assert.equal(project.walls.length,source.walls.length);assert.equal(project.openings.length,source.openings.length);
 assert.deepEqual([report.openings.window,report.openings.door,report.unplaced],[windows,source.openings.filter(o=>o.kind==='door').length,0]);
 // El porche y el patio están abiertos por un lado: sin muros que los cierren no son estancias.
 const closed=source.rooms.filter(r=>!/Porche|Patio/.test(r.name));assert.equal(project.rooms.length,closed.length);
 for(const r of closed){const found=project.rooms.find(x=>x.name===plain(r.name));assert.ok(found,r.name);assert.ok(Math.abs(area(found.polygon)-area(r.polygon))<0.3,r.name);}
}));
test('dos trozos de muro no se unen saltándose otro que está entre ellos',()=>{
 const w=(x0,x1)=>({a:{x:x0,y:0},b:{x:x1,y:0},thickness:200,paired:true});
 const {walls}=I.assemble([w(0,1000),w(2600,4000),w(1800,2200)],{});
 assert.deepEqual(walls.flatMap(x=>x.openings).map(o=>Math.round(Math.abs(o.p2.x-o.p1.x))),[800]);
});
test('W2 no se dispara en la esquina entrante de una estancia en L bien dibujada',()=>{
 for(const l of house.levels){const names=T.warnings(l.project).filter(w=>w.code==='W2').map(w=>l.project.rooms.find(r=>r.id===w.id).name);
  assert.deepEqual(names.filter(n=>!/Porche|Patio/.test(n)),[]);}
});
test('W2 no exige muro en los lados abiertos de un porche o un patio',()=>{
 const p=house.levels[0].project,open=p.rooms.filter(r=>/Porche|Patio/.test(r.name));assert.equal(open.length,2);
 assert.ok(!T.warnings(p).some(w=>w.code==='W2'&&open.some(r=>r.id===w.id)));
});
test('W2 sigue avisando si el contorno se separa del muro',()=>{
 const p=structuredClone(house.levels[1].project),r=p.rooms.find(x=>x.name==='Vestidor');r.polygon=r.polygon.map(q=>({x:q.x+60,y:q.y}));
 assert.ok(T.warnings(p).some(w=>w.code==='W2'&&w.id===r.id));
});
test('Verificar la planta alta de un edificio reconoce la llegada por escalera',()=>{
 const upper=house.levels[1],codes=(input)=>V.verify(upper.project,input).findings.map(f=>f.code);
 assert.ok(codes({}).includes('no-entrance'),'sola, sin edificio, sí falta la entrada');
 assert.ok(!codes({building:house,levelId:upper.id}).some(c=>c==='no-entrance'||c==='room-unreachable'));
 assert.ok(codes({building:{...house,stairs:[]},levelId:upper.id}).includes('no-entrance'),'sin escalera se sigue avisando');
});
// H-15 · lectura del PDF vectorial.
const PdfIntake=require('../js/plan-intake.js');
const OPS={save:1,restore:2,transform:3,setLineWidth:4,constructPath:5,fill:6,stroke:7,setFillRGBColor:8,setFillGray:9,setFillCMYKColor:10,setFillColorN:11,fillStroke:12};
const rect=(x,y,w,h)=>[0,x,y,1,x+w,y,1,x+w,y+h,1,x,y+h,4];
const run=(...ops)=>PdfIntake.pdfVectorExtract({fnArray:ops.map(o=>o[0]),argsArray:ops.map(o=>o[1])},OPS);
const trazo=(op,d)=>[5,[op,[d]]],n=v=>v.rects.length+v.heavy.length;
const muros=[...Array(10)].flatMap((_,i)=>rect(i*60,(i%3)*90,50,4));
test('H-15 · diez muros rellenos en un solo trazo no se toman por una línea discontinua',()=>{assert.equal(run([8,['#333333']],trazo(6,muros)).heavy.length,40);});
test('H-15 · una línea discontinua impresa como relleno no es un muro',()=>{const v=run([8,['#333333']],trazo(6,[...Array(20)].flatMap((_,i)=>rect(i*8,0,5,.4))));assert.equal(n(v),0);});
test('H-15 · un relleno blanco no es un muro; con tramado después del blanco, sí',()=>{
 assert.equal(n(run([8,['#ffffff']],trazo(6,rect(0,0,200,6)))),0);assert.equal(n(run([8,['#ffffff']],trazo(12,rect(0,0,200,6)))),1);
 assert.equal(n(run([8,['#ffffff']],[11,['trama']],trazo(6,rect(0,0,200,6)))),1);assert.equal(n(run(trazo(6,rect(0,0,200,6)))),1);});
test('H-15 · una puerta dibujada contra la esquina cierra las estancias; el mismo hueco sin puerta no se cierra',()=>{
 const w=(ax,ay,bx,by)=>({a:{x:ax,y:ay},b:{x:bx,y:by},thickness:100,paired:true});
 const casa=()=>[w(0,0,8000,0),w(8000,0,8000,4000),w(8000,4000,0,4000),w(0,4000,0,0),w(4000,0,4000,3100)];
 const puerta={kind:'door',weak:true,points:[{x:4000,y:3950},{x:4000,y:3100},{x:3150,y:3950}]};
 const con=PdfIntake.assemble(casa(),{hints:[puerta]}),sin=PdfIntake.assemble(casa(),{hints:[]});
 assert.equal(con.rooms.length,2);assert.equal(con.walls.flatMap(x=>x.openings).filter(x=>x.kind==='door').length,1);
 assert.equal(sin.rooms.length,1);assert.equal(sin.walls.flatMap(x=>x.openings).length,0);
});
test('H-15 · un quiebro de 0,1 mm entre dos muros no hace perder la estancia',()=>{
 const w=(ax,ay,bx,by)=>({a:{x:ax,y:ay},b:{x:bx,y:by},thickness:250,paired:true});
 const {rooms}=PdfIntake.assemble([w(0,0,6000,0),w(6000,0,5999.9,120),w(5999.9,120,5999.9,5000),w(5999.9,5000,0,5000),w(0,5000,0,0)]);
 assert.equal(rooms.length,1);assert.equal(rooms[0].polygon.length,4);
});
test('H-17 · un nombre exterior se reconoce por cómo empieza; «Salón con terraza» sigue siendo un salón',()=>{
 const C=require('../js/project-core.js');
 assert.equal(C.roomFamilyFromName('Terraza sobre el salón'),'terrace');assert.equal(C.roomFamilyFromName('Balcón del dormitorio'),'balcony');
 assert.equal(C.roomFamilyFromName('Salón con terraza'),'living');assert.equal(C.roomFamilyFromName('Baño del dormitorio'),'bedroom');
 for(const n of ['Terraza sobre el salón','Porche','Patio del almendro','Jardín','Balcón','Garden'])assert.equal(C.exteriorName(n),true,n);
 for(const n of ['Salón con terraza','Dormitorio con balcón','Cocina','Patiño','Estancia 3','',null])assert.equal(C.exteriorName(n),false,String(n));
});
