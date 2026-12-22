'use strict';
// QA-05/09 · Ida y vuelta real de IFC y DXF con los casos que fallaban (tools/mod-qa/QA-05-09.md).
const test=require('node:test'),assert=require('node:assert/strict'),{start}=require('./ux07/kit.cjs'),{compare}=require('./helpers/ifc-compare.cjs');
let kit,p;test.before(async()=>{kit=await start();p=await kit.browser.newPage();await p.goto(kit.base);await p.click('html[data-editor-ready=true] #welcomeExample');
 await p.evaluate(async()=>{for(const s of ['vendor/dxf-parser/dxf-parser.js'])await new Promise((r,j)=>{const e=document.createElement('script');e.src=s;e.onload=r;e.onerror=j;document.head.append(e);});await import('./vendor/g02-dxf/dxf-tools.js');await import('./js/dxf-export.js');await import('./js/ifc-export.js');});});
test.after(()=>kit.stop());
// Caja de 6×4 m con los huecos indicados en el muro inferior.
const house=(openings,{height=2700,rooms=true}={})=>p.evaluate(([openings,height,rooms])=>{const P=structuredClone(FloorPlanApp.project);P.walls=[[0,0,6000,0],[6000,0,6000,4000],[6000,4000,0,4000],[0,4000,0,0]].map(([a,b,c,d],i)=>({id:'wal_qa000000'+i,start:{x:a+1000,y:b+1000},end:{x:c+1000,y:d+1000},thicknessMm:150,heightMm:height,structure:'unknown',status:'existing',source:{method:'manual',review:'unreviewed'}}));
 P.openings=openings.map((o,i)=>({id:'opn_qa000000'+i,wallId:'wal_qa000000'+(o.wall||0),kind:o.kind,offsetMm:o.at,widthMm:o.w,sillHeightMm:o.sill||0,heightMm:o.h,...(o.kind==='door'?{swing:{hinge:'start',side:'left'}}:{}),source:{method:'manual',review:'unreviewed'}}));
 P.rooms=rooms?[{...P.rooms[0],id:'rom_qa000000',name:'客厅',polygon:[{x:1075,y:1075},{x:6925,y:1075},{x:6925,y:4925},{x:1075,y:4925}],labelAt:{x:4000,y:3000}}]:[];P.objects=[];P.measurements=[];delete P.extensions;FloorPlanCore.validate(P);return P;},[openings,height,rooms]);
const lvl=(name,project,e=0,x=0,y=0)=>({name,project,elevationMm:e,offsetMm:{x,y}});
const viaIfc=levels=>p.evaluate(async levels=>{const text=RubikIfcExport(levels),I=FloorPlanIntake;
 if(!window.__ifc){const W=await import(new URL('vendor/web-ifc/web-ifc-api.js',location.href).href),api=new W.IfcAPI();api.SetWasmPath(new URL('vendor/web-ifc/',location.href).href,true);await api.Init();window.__ifc=api;window.WebIFC=W;}
 const m=I.ifcExtract(__ifc,WebIFC,new TextEncoder().encode(text)),out=I.ifcLevels(m).map(l=>I.ifcToProject(m,{levelKey:l.key}));return {text,levels:out.map(f=>({project:f.project,elevationMm:f.report.baseMm,offsetMm:{x:f.origin.x,y:f.origin.y}})),losses:I.ifcLosses(out.map(f=>f.report))};},levels);
const viaDxf=project=>p.evaluate(async project=>{const text=await FloorPlanDxfExport.exportLevel(project,{language:'es',preserveHeights:true}),r=await FloorPlanIntake.dxfFromText(text,{name:'x',parse:t=>new DxfParser().parseSync(t)});return {text,project:r.project,report:r.report};},project);
const CASES={'paso hasta el techo al inicio del muro':[{kind:'opening',at:0,w:1000,h:2700}],'ventana de pared a pared hasta el techo':[{kind:'window',at:0,w:6000,sill:900,h:1800}],'puerta que ocupa todo el muro':[{kind:'door',at:0,w:4000,h:2700,wall:1}],
 'ventanal de 4 m, corredera y puertas en los cuatro muros':[{kind:'window',at:1000,w:4000,h:2300},...[1,2,3].map(wall=>({kind:'door',at:200,w:900,h:2100,wall})),{kind:'sliding-door',at:2000,w:1600,h:2100,wall:2}]};
for(const [name,openings] of Object.entries(CASES))test('IFC y DXF: '+name,async()=>{const a=await house(openings),before=[lvl('Planta',a)],opt={names:false};
 const i=await viaIfc(before);assert.deepEqual(compare(before,i.levels,opt),[]);assert.doesNotMatch(i.losses,/hueco|omitid/);
 const d=await viaDxf(a);assert.deepEqual(compare(before,[lvl('Planta',d.project)],opt),[]);assert.equal(d.report.unplaced,0);});
test('IFC: dos plantas próximas o sin muros no se mezclan',async()=>{const a=await house([{kind:'door',at:500,w:900,h:2100}],{height:2300});
 for(const e of [200,2500]){const before=[lvl('Baja',a),lvl('Alta',a,e,700,300)],r=await viaIfc(before);assert.deepEqual(compare(before,r.levels,{names:false}),[],'cota '+e);}
 const empty=structuredClone(a);for(const w of empty.walls)w.status='demolished';empty.openings=[];const r=await viaIfc([lvl('Baja',a),lvl('Alta',empty,2500)]);assert.equal(r.levels.length,1);assert.equal(r.levels[0].project.rooms.length,1);assert.match(r.losses,/1 estancia omitida/);});
test('los archivos exportados no llevan nombres en chino y conservan los emojis',async()=>{const a=await house([]);a.name='主卧室';
 const i=await p.evaluate(l=>{l[0].project.walls[0].name='主卧室';return RubikIfcExport(l);},[lvl('一层 🏠',a)]),d=(await viaDxf(a)).text;assert.doesNotMatch(i,/\\X2\\[4-9][0-9A-F]{3}\\X0/);assert.doesNotMatch(d,/[\u3400-\u9fff]|\\U\+[4-9]/);
 const e=await p.evaluate(l=>RubikIfcExport(l),[lvl('Casa 🏠',a)]);assert.match(e,/\\X4\\0001F3E0\\X0\\/);});
test('acortar un muro con ventana lo explica sin códigos internos y no cambia el proyecto',async()=>{
 await p.evaluate(P=>FloorPlanTraceUI.adoptProject(P,'QA',{origin:'project'}),await house([{kind:'window',at:4000,w:1200,sill:900,h:1200}]));
 await p.evaluate(()=>document.querySelector('#traceBtn').click());await p.evaluate(()=>document.querySelector('#traceEdit').click());const at=await p.evaluate(()=>{const w=FloorPlanApp.project.walls[0],r=document.querySelector('#plan').getBoundingClientRect();return {x:r.left+(w.start.x+1000-view.x0)*view.s,y:r.top+(w.start.y-view.y0)*view.s};});await p.mouse.click(at.x,at.y);
 await p.waitForTimeout(400);await p.waitForSelector('#traceEditSave',{timeout:8000});const before=await p.evaluate(()=>JSON.stringify(FloorPlanApp.project.walls));
 await p.fill('#traceEdit-end-x','4000');await p.click('#traceEditSave');
 const t=await p.locator('#toast').textContent();assert.match(t,/fuera del muro.*No se ha aplicado el cambio/);assert.doesNotMatch(t,/opn_|wal_|opening/);assert.equal(await p.evaluate(()=>JSON.stringify(FloorPlanApp.project.walls)),before);});
