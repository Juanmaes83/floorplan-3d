'use strict';
// PSC-37 · Lo que otro programa BIM necesita de un IFC de RUBIK (y al revés): identidad estable, giro de las puertas, uso y estado de los muros.
const test=require('node:test'),assert=require('node:assert/strict'),{start}=require('./ux07/kit.cjs');
let kit,p;test.before(async()=>{kit=await start();p=await kit.browser.newPage();await p.goto(kit.base);await p.click('html[data-editor-ready=true] #welcomeExample');
 await p.evaluate(async()=>{const W=await import(new URL('vendor/web-ifc/web-ifc-api.js',location.href).href),api=new W.IfcAPI();api.SetWasmPath(new URL('vendor/web-ifc/',location.href).href,true);await api.Init();
  window.leer=text=>{const I=FloorPlanIntake,m=I.ifcExtract(api,W,new TextEncoder().encode(text)),f=I.ifcToProject(m,{levelKey:I.ifcLevels(m)[0].key});return {project:f.project,losses:I.ifcLosses(f.report)};};
  window.escribir=project=>RubikIfcExport([{name:'Planta',project,elevationMm:0,offsetMm:{x:0,y:0}}]);});});
test.after(()=>kit.stop());
// Caja de 6×4 m (un muro oblicuo) con las cuatro formas de abrir una puerta en cada muro.
const house=()=>p.evaluate(()=>{const P=structuredClone(FloorPlanApp.project),at=[[1000,1000],[9000,1000],[10000,7000],[1000,7000]],kinds=['load-bearing','exterior','partition','low'];
 P.walls=at.map((a,i)=>{const b=at[(i+1)%4];return {id:'wal_psc3700'+i,start:{x:a[0],y:a[1]},end:{x:b[0],y:b[1]},thicknessMm:150,heightMm:2700,structure:kinds[i],...(i?{}:{structureSource:'professional'}),status:i%2?'new':'existing',source:{method:'manual',review:'unreviewed'}};});
 P.openings=P.walls.flatMap((w,i)=>[['start','left'],['start','right'],['end','left'],['end','right']].map(([hinge,side],k)=>({id:'opn_psc37'+i+k+'0',wallId:w.id,kind:'door',offsetMm:300+k*1300,widthMm:820,sillHeightMm:0,heightMm:2030,swing:{hinge,side},...(i===1&&k===2?{isEntrance:true}:{}),source:{method:'manual',review:'unreviewed'}})));
 P.openings.push({id:'opn_psc37w00',wallId:'wal_psc37001',kind:'window',offsetMm:5500,widthMm:400,sillHeightMm:900,heightMm:1200,source:{method:'manual',review:'unreviewed'}});
 P.rooms=[{...P.rooms[0],id:'rom_psc37000',name:'Cocina',family:'kitchen',countsTowardArea:false,polygon:[{x:1100,y:1100},{x:8900,y:1100},{x:9800,y:6900},{x:1100,y:6900}],labelAt:{x:4000,y:4000}}];P.objects=[];P.measurements=[];delete P.extensions;FloorPlanCore.validate(P);return P;});
const ids=text=>[...text.matchAll(/^#\d+=(IFC\w+)\('([0-3][\w$]{21})'/gm)].map(m=>m[1]+' '+m[2]);
const facts=q=>q.walls.map(w=>({w:[w.structure,w.structureSource,w.status],o:q.openings.filter(o=>o.wallId===w.id).sort((a,b)=>a.offsetMm-b.offsetMm).map(o=>[o.kind,o.swing?.hinge,o.swing?.side,!!o.isEntrance])}));
const travel=project=>p.evaluate(project=>{const text=escribir(project),r=leer(text);return {text,...r,again:escribir(r.project)};},project);

test('exportar dos veces da los mismos identificadores, sin repetir ninguno',async()=>{const a=await house(),[x,y]=await p.evaluate(P=>[escribir(P),escribir(P)],a);
 assert.deepEqual(ids(x),ids(y));assert.equal(new Set(ids(x).map(v=>v.split(' ')[1])).size,ids(x).length);
 // Mover un muro y borrar otro no cambia la identidad de los demás.
 const b=structuredClone(a);b.walls[0].heightMm=2800;b.openings=b.openings.filter(o=>o.wallId!=='wal_psc37003');b.walls.pop();const z=new Set(ids(await p.evaluate(P=>escribir(P),b)));
 for(const id of ids(x).filter(v=>v.startsWith('IFCWALL ')).slice(0,3))assert.ok(z.has(id));});
test('la ida y vuelta conserva identidad, giro de cada puerta, entrada, uso y estado de los muros y uso de la estancia',async()=>{const a=await house(),r=await travel(a);
 assert.deepEqual(facts(r.project),facts(a));assert.equal(r.losses,'');assert.deepEqual([r.project.rooms[0].family,r.project.rooms[0].countsTowardArea],['kitchen',false]);
 const own=t=>ids(t).filter(v=>/^IFC(PROJECT|BUILDING|BUILDINGSTOREY|WALL|DOOR|WINDOW|OPENINGELEMENT|SPACE) /.test(v)).sort();assert.deepEqual(own(r.again),own(r.text));});
test('corregir en RUBIK manda sobre lo que traía el archivo',async()=>{const r=await travel(await house());
 const text=await p.evaluate(P=>{P.walls[0].structure='partition';P.walls[0].status='new';return escribir(P);},r.project),back=await p.evaluate(t=>leer(t).project,text);
 assert.deepEqual([back.walls[0].structure,back.walls[0].status],['partition','new']);assert.equal((text.match(/'Pset_WallCommon'/g)||[]).length,4);});
test('una puerta sin giro declarado vuelve sin giro; un archivo que no lo dice avisa',async()=>{const a=await house();delete a.openings[0].swing;const r=await travel(a);
 assert.deepEqual(facts(r.project),facts(a));
 const vague=r.text.replace(/\.SINGLE_SWING_(LEFT|RIGHT)\./g,'$').replace("'RUBIK',$,$,$,$,(","'Otro',$,$,$,$,(");const v=await p.evaluate(t=>leer(t),vague);assert.match(v.losses,/15 puertas sin sentido de apertura en el archivo: se dibujan con uno provisional/);});
test('un IFC de otro programa conserva muro de carga, estado y giro; no se deduce lo que no dice',async()=>{const a=await house(),r=await travel(a);
 const other=r.text.replace(/(IFCPROJECT\('[^']+',\$,)'RUBIK'/,"$1'Otro'").replace(/'Rubik_Wall'/g,"'Otro_Set'");assert.notEqual(other,r.text);const v=(await p.evaluate(t=>leer(t),other)).project;
 const kind=v.walls.map(w=>w.structure+'/'+(w.structureSource||'-')).sort();assert.deepEqual(kind,['load-bearing/imported','partition/imported','unknown/-','unknown/-']);
 assert.deepEqual(v.walls.map(w=>w.status).sort(),['existing','existing','new','new']);
 // Mismo giro en el plano aunque el muro venga dibujado al revés.
 const seen=q=>q.openings.filter(o=>o.kind==='door').map(o=>{const w=q.walls.find(x=>x.id===o.wallId),l=Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y),u=[(w.end.x-w.start.x)/l,(w.end.y-w.start.y)/l],d=o.offsetMm+(o.swing.hinge==='end'?o.widthMm:0),s=o.swing.side==='left'?1:-1,x0=Math.min(...q.walls.map(z=>z.start.x)),y0=Math.min(...q.walls.map(z=>z.start.y));return [(w.start.x-x0+u[0]*d)/50,(w.start.y-y0+u[1]*d)/50,s*u[1],-s*u[0]].map(n=>Math.round(n)+0).join();}).sort();
 assert.deepEqual(seen(v),seen(a));});
