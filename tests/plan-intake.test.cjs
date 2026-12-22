const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const I=require('../js/plan-intake.js'),C=require('../js/project-core.js'),DxfParser=require('../vendor/dxf-parser/dxf-parser.js');
const fx=name=>new Uint8Array(fs.readFileSync(__dirname+'/fixtures/intake/'+name)),root=name=>new Uint8Array(fs.readFileSync(__dirname+'/fixtures/'+name));

test('format detection uses content, never the file extension',()=>{
 const cases=[['plan-one-page.pdf','pdf'],['plan.heic','heic'],['plan.tif','tiff'],['plan.bmp','bmp'],['plan.gif','gif'],['plan.svg','svg'],['vivienda-mm.dxf','dxf'],['plan.dwg','dwg'],['plan.ifc','ifc'],['roomplan-capturedroom.json','json'],['plan-mirrored.jpg','jpeg'],['plan-exif.png','png']];
 for(const [file,kind]of cases){assert.equal(I.sniff(fx(file),file),kind,file);assert.equal(I.sniff(fx(file),'renamed.txt'),kind,file+' renamed');}
 assert.equal(I.sniff(root('manual-plan.webp'),'plano'),'webp');assert.equal(I.sniff(root('manual-plan.jpg'),'plano.jfif'),'jpeg');
 assert.equal(I.sniff(new TextEncoder().encode('﻿  {"schema":"x"}')),'json');
 assert.equal(I.sniff(new Uint8Array([0x50,0x4b,3,4,0,0]),'scan.usdz'),'usdz');assert.equal(I.sniff(new Uint8Array([0x50,0x4b,3,4,0,0]),'p.zip'),'zip');
 assert.equal(I.sniff(new Uint8Array(0)),'unknown');assert.equal(I.sniff(new TextEncoder().encode('hola')),'unknown');
 for(const kind of ['dwg','usdz','unknown','dxf-binary'])assert.ok(I.GUIDANCE[kind].length>20,kind);
});
test('large scans are reduced uniformly within the side and pixel limits',()=>{
 assert.deepEqual(I.fitRaster(1600,1200),{factor:1,width:1600,height:1200});
 const a1=I.fitRaster(7016,9933);assert.ok(a1.height<=8000&&a1.width*a1.height<=I.LIMITS.rasterPixels&&a1.height>7000);const a3=I.fitRaster(4961,7016);assert.equal(a3.factor,1);const wide=I.fitRaster(9000,600);assert.equal(wide.width,8000);assert.ok(Math.abs(a1.width/a1.height-7016/9933)<1e-3);
 const square=I.fitRaster(7900,7900);assert.ok(square.width*square.height<=I.LIMITS.rasterPixels);
 assert.throws(()=>I.fitRaster(0,10),/no válidas/);
});
test('DXF double-line walls become wall axes with measured thickness in mm',()=>{
 const dxf=new DxfParser().parseSync(new TextDecoder().decode(fx('vivienda-mm.dxf'))),{project,report}=I.dxfToProject(dxf,{name:'Vivienda'});
 C.validate(project);assert.equal(project.name,'Vivienda');assert.equal(report.walls,5);assert.equal(report.paired,5);assert.ok(report.layerFilter);assert.deepEqual(report.inserts,{doors:1,windows:0});
 const lengths=project.walls.map(w=>Math.round(Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y))).sort((a,b)=>a-b);
 assert.deepEqual(lengths,[2900,2900,2900,3900,3900],'the partition is extended to the axes of the walls it meets');assert.deepEqual(project.walls.map(w=>w.thicknessMm).sort(),[100,100,100,100,80]);
 assert.ok(project.walls.every(w=>w.source.method==='imported'&&w.source.review==='unreviewed'));
 assert.equal(project.scale.confidence,'estimated');assert.match(project.scale.note,/DXF \(mm\)/);
 assert.equal(report.rooms,2,'two rooms either side of the partition');
});
test('DXF doors and windows land on their wall and rooms take interior faces and text labels',()=>{
 const dxf=new DxfParser().parseSync(new TextDecoder().decode(fx('vivienda-dos-estancias.dxf'))),{project,report}=I.dxfToProject(dxf,{name:'Dos estancias'});C.validate(project);
 assert.equal(report.walls,5);assert.deepEqual(report.openings,{door:2,window:1,opening:0});assert.equal(report.unplaced,0);
 const byKind=k=>project.openings.filter(o=>o.kind===k).map(o=>o.widthMm).sort((a,b)=>a-b);assert.deepEqual(byKind('door'),[800,900]);assert.deepEqual(byKind('window'),[1200]);
 const wallOf=o=>project.walls.find(w=>w.id===o.wallId);assert.equal(wallOf(project.openings.find(o=>o.widthMm===800)).thicknessMm,100,'interior door sits on the partition');
 assert.ok(project.openings.every(o=>o.source.method==='imported'));
 const rooms=Object.fromEntries(project.rooms.map(r=>{const xs=r.polygon.map(p=>p.x),ys=r.polygon.map(p=>p.y);return [r.name,[Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)]];}));
 assert.deepEqual(rooms,{'SALÓN':[3800,2600],'DORMITORIO':[2900,2600]},'interior faces of the drawn walls, area label text ignored');
});
test('DXF units scale to mm and unsupported or empty drawings are rejected with guidance',()=>{
 const doc=(units,entities)=>({header:units===undefined?{}:{$INSUNITS:units},entities});
 const line=(layer,a,b)=>({type:'LINE',layer,vertices:[{x:a[0],y:a[1]},{x:b[0],y:b[1]}]});
 const metres=I.dxfToProject(doc(6,[line('0',[0,0],[4,0])])).project.walls[0];assert.equal(metres.end.x-metres.start.x,4000);
 const cm=I.dxfToProject(doc(5,[line('0',[0,0],[400,0])])).project.walls[0];assert.equal(cm.end.x-cm.start.x,4000);
 assert.equal(I.dxfToProject(doc(undefined,[line('0',[0,0],[4000,0])])).report.assumedUnits,true);
 assert.throws(()=>I.dxfToProject(doc(3,[line('0',[0,0],[1,0])])),/Unidades DXF no admitidas/);
 assert.throws(()=>I.dxfToProject(doc(4,[])),/No se encontraron líneas/);
 assert.throws(()=>I.dxfToProject(doc(6,[line('0',[0,0],[500,0])])),/200 m/);
 assert.equal(I.dxfToProject(doc(4,[line('MUROS',[0,0],[4000,0]),line('COTAS',[0,500],[4000,500])])).report.walls,1);
});
test('RoomPlan CapturedRoom JSON becomes walls and openings on the nearest wall',()=>{
 const room=JSON.parse(new TextDecoder().decode(fx('roomplan-capturedroom.json')));assert.equal(I.classifyJson(room),'roomplan');
 const {project,report}=I.roomPlanToProject(room,{name:'Escaneo'});C.validate(project);
 assert.equal(report.walls,4);assert.equal(report.openings,2);assert.equal(report.skippedOpenings,0);
 const lengths=project.walls.map(w=>Math.round(Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y))).sort((a,b)=>a-b);assert.deepEqual(lengths,[3000,3000,4000,4000]);
 assert.deepEqual(project.openings.map(o=>[o.kind,o.widthMm]).sort(),[['door',900],['window',1200]]);
 assert.equal(I.classifyJson({type:'FeatureCollection',features:[]}),'geojson');assert.equal(I.classifyJson(C.initial()),'project');
 assert.throws(()=>I.roomPlanToProject({walls:[{transform:new Array(16).fill(0),dimensions:[0,0,0]}]}),/muros válidos/);
});
const json=name=>JSON.parse(new TextDecoder().decode(fx(name)));
const sizes=project=>Object.fromEntries(project.rooms.map(r=>{const xs=r.polygon.map(p=>p.x),ys=r.polygon.map(p=>p.y);return [r.name,[Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)]];}));
const widths=(project,kind)=>project.openings.filter(o=>o.kind===kind).map(o=>o.widthMm).sort((a,b)=>a-b);
test('IFC walls take the minimum-area footprint; openings come from IfcOpeningElement with real sill; rooms from IfcSpace',()=>{
 const {project,report}=I.ifcToProject(json('vivienda-ifc-extract.json'),{name:'BIM'});C.validate(project);
 assert.equal(report.walls,5);assert.equal(report.roomsFrom,'IfcSpace');assert.equal(report.storeys,1);assert.equal(report.unplaced,0);
 assert.deepEqual(project.walls.map(w=>w.thicknessMm).sort(),[100,200,200,200,200]);assert.ok(project.walls.every(w=>w.heightMm===2700&&w.status==='existing'));
 assert.deepEqual(widths(project,'door'),[800,900]);const win=project.openings.find(o=>o.kind==='window');assert.deepEqual([win.widthMm,win.heightMm,win.sillHeightMm],[1200,1200,900]);
 assert.deepEqual(sizes(project),{'Salón':[3800,2600],'Dormitorio':[2900,2600]});
 assert.throws(()=>I.ifcToProject({walls:[],openings:[],spaces:[]}),/no contiene muros/);
});
test('vector PDF: filled walls, swing arcs and glazing lines give walls, doors, windows and named rooms at the printed scale',()=>{
 const {vec,labels}=json('plano-vectorial-extract.json');assert.equal(I.pdfScaleFromText(labels.map(l=>l.text)),50);
 const {project,report}=I.pdfToProject(vec,{name:'PDF',scale:50,labels});C.validate(project);
 assert.equal(report.walls,5);assert.deepEqual(report.openings,{door:2,window:1,opening:0});assert.equal(project.scale.declaredRatio,'1:50');
 assert.deepEqual(widths(project,'door'),[800,900]);assert.deepEqual(widths(project,'window'),[1200]);
 assert.deepEqual(sizes(project),{SALON:[3800,2600],DORMITORIO:[2900,2600]});
 const doubled=I.pdfToProject(vec,{scale:100,labels});assert.deepEqual(Object.values(sizes(doubled.project))[0],[7600,5200],'the declared scale drives every measure');
 assert.equal(I.pdfScaleFromText(['ESCALA 1:50','Detalle 1:20']),null,'two different scales are ambiguous');assert.equal(I.pdfScaleFromText(['E 1/100']),100);assert.equal(I.pdfScaleFromText(['ref 11:50']),null);
 assert.throws(()=>I.pdfToProject(vec,{labels}),/escala/);
});
test('RoomPlan: flat and nested transforms agree; parentIdentifier places openings; sections name rooms',()=>{
 const flat=I.roomPlanToProject(json('roomplan-real-structure.json')),nested=I.roomPlanToProject(json('roomplan-nested-transform.json'));
 for(const r of [flat,nested]){C.validate(r.project);assert.equal(r.report.walls,5);assert.equal(r.report.openings,3);assert.equal(r.report.skippedOpenings,0);assert.deepEqual(r.report.roomNames.sort(),['Dormitorio','Salón']);}
 assert.deepEqual(sizes(nested.project),sizes(flat.project));
 const win=flat.project.openings.find(o=>o.kind==='window');assert.deepEqual([win.widthMm,win.heightMm,win.sillHeightMm],[1200,1200,900]);
 const room=json('roomplan-real-structure.json'),partition=room.walls[4].identifier,door=flat.project.openings.find(o=>o.widthMm===800);assert.equal(room.doors[1].parentIdentifier,partition);
 assert.equal(flat.project.walls.find(w=>w.id===door.wallId).start.x,flat.project.walls.find(w=>w.id===door.wallId).end.x,'interior door on the vertical partition');
 assert.equal(I.classifyJson(json('roomplan-nested-transform.json')),'roomplan');
});
test('raster bands: thick dark strokes become walls, thin strokes crossing a gap are ignored',()=>{
 const W=200,H=120,data=new Uint8ClampedArray(W*H*4).fill(255),dark=(x0,y0,x1,y1)=>{for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*W+x)*4;data[i]=data[i+1]=data[i+2]=20;}};
 dark(10,10,90,20);dark(110,10,190,20);for(const y of [12,15,18])dark(90,y,110,y+1);dark(10,10,20,110);dark(10,100,190,110);dark(180,10,190,110);dark(30,50,80,51);
 const bands=I.rasterWallBands({width:W,height:H,data},{minThick:3,maxThick:30,minLength:15});
 const horiz=bands.filter(b=>b.a.y===b.b.y).map(b=>[b.a.x,b.b.x,b.thickness]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
 assert.deepEqual(horiz,[[10,90,10],[10,190,10],[110,190,10]],'top wall split at the glazed gap; thin lines ignored');
 assert.equal(bands.filter(b=>b.a.x===b.b.x).length,2);
 const flat=new Uint8ClampedArray(W*H*4).fill(255);assert.deepEqual(I.rasterWallBands({width:W,height:H,data:flat}),[]);
});
test('DWG versions are named in the guidance',()=>{
 assert.equal(I.dwgVersion(fx('plan.dwg')),'2018 o posterior');assert.equal(I.dwgVersion(new TextEncoder().encode('AC1015xx')),'2000–2002');assert.equal(I.dwgVersion(new TextEncoder().encode('ZZZZZZ')),null);
});

test('IFC elevation selection separates close levels and preserves window sills',()=>{
 const model=json('vivienda-ifc-extract.json');
 for(const k of ['walls','spaces','openings']){
  model[k].push(...model[k].map(e=>({...e,minH:e.minH+2500,maxH:e.maxH+2500})));
 }
 const levels=I.ifcLevels(model);
 assert.equal(levels.length,2);
 for(const l of levels){
  const {project,report}=I.ifcToProject(model,{levelKey:l.key});
  C.validate(project);assert.equal(report.baseMm,l.base);assert.equal(project.walls.length,5);
  assert.equal(project.rooms.length,2);assert.equal(project.openings.length,3);
  assert.equal(project.openings.find(o=>o.kind==='window').sillHeightMm,900);
 }
 assert.throws(()=>I.ifcToProject(model,{levelKey:100}),/desconocida/);
});
// ---- CIERRE-18 · SUP-01/02/03 (supervisión de Codex) ----
test('SUP-01: el comparador IFC detecta desplazamientos, huecos cambiados de muro, estancias movidas y pérdidas',()=>{
 const {compare}=require('./helpers/ifc-compare.cjs'),base=[{elevationMm:0,offsetMm:{x:0,y:0},project:C.initial()},{elevationMm:3000,offsetMm:{x:500,y:300},project:C.initial()}];
 assert.deepEqual(compare(base,structuredClone(base)),[]);
 const moved=structuredClone(base);for(const l of moved){for(const w of l.project.walls)for(const p of [w.start,w.end]){p.x+=700;p.y-=400;}for(const r of l.project.rooms)for(const q of r.polygon){q.x+=700;q.y-=400;}}
 assert.deepEqual(compare(base,moved),[],'mover el edificio entero no es una diferencia');
 const alter={
  'pared 500 mm':b=>{const w=b[0].project.walls[3];w.start.x+=500;w.end.x+=500;},
  'planta alta 500 mm':b=>{b[1].offsetMm.x+=500;},'cota':b=>{b[1].elevationMm+=200;},
  'hueco en otro muro':b=>{const p=b[0].project,o=p.openings[0];o.wallId=p.walls.find(w=>w.id!==o.wallId&&!p.openings.some(v=>v.wallId===w.id)).id;},
  'hueco desplazado':b=>{b[0].project.openings[0].offsetMm+=50;},'tipo de hueco':b=>{const o=b[0].project.openings[0];o.kind=o.kind==='window'?'door':'window';},
  'hueco perdido':b=>{b[0].project.openings.pop();},'estancia movida':b=>{for(const q of b[0].project.rooms[0].polygon)q.x+=500;},
  'vértice de estancia':b=>{b[0].project.rooms[0].polygon[0].x+=20;},'estancia perdida':b=>{b[0].project.rooms.pop();},'altura':b=>{b[0].project.walls[0].heightMm+=100;}};
 for(const [name,change] of Object.entries(alter)){const b=structuredClone(base);change(b);assert.notDeepEqual(compare(base,b),[],name+' debe detectarse');}
});
const box=(express,x0,y0,x1,y1,minH,maxH)=>({express,minH,maxH,points:[{x:x0,y:y0},{x:x1,y:y0},{x:x1,y:y1},{x:x0,y:y1}]});
const twoFloors=()=>{const walls=[],openings=[];[0,3000].forEach((h,f)=>{const n=f*10;walls.push(box(n+1,0,0,6000,200,h,h+2700),box(n+2,0,3800,6000,4000,h,h+2700),box(n+3,0,0,200,4000,h,h+2700),box(n+4,5800,0,6000,4000,h,h+2700));
  openings.push({host:n+1,kind:'window',...box(0,2000,0,3200,200,h+900,h+2100)});});return {walls,openings,spaces:[],lostWalls:0,ignored:{slabs:2}};};
const allFloors=m=>I.ifcLevels(m).map(l=>I.ifcToProject(m,{levelKey:l.key}).report);
test('SUP-02: un muro omitido de todo el archivo se cuenta una sola vez aunque se importen varias plantas',()=>{
 const m=twoFloors();m.lostWalls=1;assert.match(I.ifcLosses(allFloors(m)),/1 muro omitido por su forma/);
 m.walls.push(box(30,0,0,5000,3000,3000,5700));assert.match(I.ifcLosses(allFloors(m)),/2 muros omitidos por su forma/,'los de una planta se suman a los del archivo');
 assert.equal(I.ifcLosses(allFloors(twoFloors())).includes('omitid'),false);
});
test('SUP-03: el informe multiplanta comunica los huecos sin colocar, también los que no pertenecen a ninguna cota',()=>{
 const none=allFloors(twoFloors());assert.equal(/hueco/.test(I.ifcLosses(none)),false);assert.deepEqual(none.map(r=>r.openings.window),[1,1]);
 const far=twoFloors();far.openings.push({kind:'door',...box(0,2500,1900,3400,2100,3000,5100)});assert.match(I.ifcLosses(allFloors(far)),/1 hueco sin colocar/);
 const high=twoFloors();high.walls=high.walls.slice(0,4);high.openings=[{kind:'window',...box(0,2000,0,3200,200,2650,2900)}];assert.match(I.ifcLosses(allFloors(high)),/1 hueco sin colocar/);
 const seam=twoFloors();seam.openings.push({kind:'window',...box(0,2500,1900,3400,2100,2800,3900)});assert.match(I.ifcLosses(allFloors(seam)),/1 hueco sin colocar/,'un hueco en el límite entre plantas no se cuenta dos veces');
});
