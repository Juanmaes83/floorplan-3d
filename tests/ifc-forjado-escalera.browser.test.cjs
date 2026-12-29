'use strict';
// IFC-FORJADOS-ESCALERA · Forjado de las plantas superiores, hueco y escalera en el IFC, medidos con web-ifc (un lector ajeno al exportador).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{start}=require('./ux07/kit.cjs');
const HOUSE=JSON.parse(fs.readFileSync(path.join(__dirname,'../tools/mod-qa/casa-almendro/casa-almendro.json'),'utf8'));
let kit,p;const errors=[];
test.before(async()=>{kit=await start();p=await kit.browser.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(kit.base);await p.waitForSelector('html[data-editor-ready=true]');
 await p.evaluate(async()=>{const W=await import(new URL('vendor/web-ifc/web-ifc-api.js',location.href).href),api=new W.IfcAPI();api.SetWasmPath(new URL('vendor/web-ifc/',location.href).href,true);await api.Init();
  // Volumen y caja de cada pieza, en mm y con la altura en z.
  window.medir=text=>{const m=api.OpenModel(new TextEncoder().encode(text)),out=[],T={slab:W.IFCSLAB,stair:W.IFCSTAIR,flight:W.IFCSTAIRFLIGHT,hole:W.IFCOPENINGELEMENT,wall:W.IFCWALL};
   const list=t=>{const v=api.GetLineIDsWithType(m,t);return Array.from({length:v.size()},(_,i)=>v.get(i));};
   for(const kind of ['slab','flight'])for(const id of list(T[kind])){const mesh=api.GetFlatMesh(m,id);let volume=0;const lo=[1/0,1/0,1/0],hi=[-1/0,-1/0,-1/0];
    for(let g=0;g<mesh.geometries.size();g++){const pg=mesh.geometries.get(g),geo=api.GetGeometry(m,pg.geometryExpressID),v=api.GetVertexArray(geo.GetVertexData(),geo.GetVertexDataSize()),ix=api.GetIndexArray(geo.GetIndexData(),geo.GetIndexDataSize()),M=pg.flatTransformation;
     const at=i=>{const x=v[i*6],y=v[i*6+1],zz=v[i*6+2],w=[0,1,2].map(r=>M[r]*x+M[4+r]*y+M[8+r]*zz+M[12+r]);return [w[0]*1000,-w[2]*1000,w[1]*1000];};
     for(let i=0;i<ix.length;i+=3){const [a,b,c]=[at(ix[i]),at(ix[i+1]),at(ix[i+2])];for(const q of [a,b,c])q.forEach((n,k)=>{lo[k]=Math.min(lo[k],n);hi[k]=Math.max(hi[k],n);});
      volume+=(a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;}}
    const line=api.GetLine(m,id);out.push({kind,volume:Math.abs(volume)/1e9,lo:lo.map(Math.round),hi:hi.map(Math.round),risers:line.NumberOfRisers?.value,riser:line.RiserHeight?.value});}
   const counts=Object.fromEntries(Object.entries(T).map(([k,t])=>[k,list(t).length]));api.CloseModel(m);return {counts,parts:out};};
  window.leer=text=>{const I=FloorPlanIntake,m=I.ifcExtract(api,W,new TextEncoder().encode(text)),l=I.ifcLevels(m),r=l.map(v=>I.ifcToProject(m,{levelKey:v.key}));return {levels:l.length,projects:r.map(x=>x.project),losses:I.ifcLosses(r.map(x=>x.report))};};});});
test.after(()=>kit?.stop());
const write=b=>p.evaluate(b=>RubikIfcExport(b.levels,b.stairs),b),measure=t=>p.evaluate(t=>medir(t),t),near=(a,b,tol,m)=>assert.ok(Math.abs(a-b)<=tol,`${m}: ${a} ≠ ${b}`);
const ids=t=>[...t.matchAll(/^#\d+=(IFC\w+)\('([0-3][\w$]{21})'/gm)].map(m=>m[1]+' '+m[2]);
// Edificio pequeño: dos estancias contiguas (con y sin muro entre ellas) y una escalera de 1000×3000.
const small=(edit=()=>{})=>{const b=structuredClone(HOUSE),room=b.levels[1].project.rooms[0],box=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
 b.levels[1].project.rooms=[[0,0,4000,5000],[4000,0,4000,5000]].map((q,i)=>({...room,id:'rom_forjado0'+i,polygon:box(...q)}));
 b.stairs=[{...b.stairs[0],startMm:{x:2000,y:1000},rotationDeg:90,widthMm:1000,runLengthMm:3000,risers:15}];edit(b);return b;};

test('Casa Almendro: un forjado de 115,22 m² con su hueco y una escalera de 17 peldaños en su sitio',async()=>{
 const t=await write(HOUSE),{counts,parts:[slab,flight]}=await measure(t);
 assert.deepEqual([counts.slab,counts.stair,counts.flight],[1,1,1]);
 near(slab.volume,34.566,.01,'volumen del forjado');assert.deepEqual([slab.lo[2],slab.hi[2]],[2700,3000]);
 const s=HOUSE.stairs[0];assert.deepEqual([flight.risers,Math.round(flight.riser*10)/10],[17,176.5]);
 assert.deepEqual(flight.lo,[s.startMm.x-500,-(s.startMm.y+4250),0]);assert.deepEqual(flight.hi,[s.startMm.x+500,-s.startMm.y,3000]);
 near(flight.volume,1*4.25*3*(18/17)/2,.001,'volumen escalonado');
 // Lo que ya salía sigue igual: mismas piezas e identificadores que sin forjado ni escalera.
 const plain=ids(await p.evaluate(b=>RubikIfcExport(b.levels.map(({slabThicknessMm,...l})=>l)),HOUSE)),all=new Set(ids(t));for(const id of plain)assert.ok(all.has(id),id);
 assert.doesNotMatch(t,/Pset_SlabCommon/);assert.match(t,/'VisualOnly',\$,IFCBOOLEAN\(\.T\.\)/);
});
test('dos exportaciones dan los mismos identificadores, sin repetir ninguno',async()=>{const [a,b]=[ids(await write(HOUSE)),ids(await write(HOUSE))];assert.deepEqual(a,b);assert.equal(new Set(a.map(v=>v.split(' ')[1])).size,a.length);});
test('una sola planta no cambia: sin forjado ni escalera',async()=>{const t=await write({levels:[HOUSE.levels[0]],stairs:[]});assert.doesNotMatch(t,/IFCSLAB|IFCSTAIR/);});
test('al volver a importarlo no aparecen huecos falsos y se avisa del forjado y la escalera',async()=>{const r=await p.evaluate(t=>leer(t),await write(HOUSE));
 assert.equal(r.levels,2);assert.equal(r.losses,'No se importan: 1 forjado, 1 escalera. Conserva el IFC original.');
 HOUSE.levels.forEach((l,i)=>assert.deepEqual([r.projects[i].walls.length,r.projects[i].openings.length,r.projects[i].rooms.length],[l.project.walls.length,l.project.openings.length,l.project.rooms.length]));});
for(const [name,edit,volume] of [
 ['hueco dentro de una estancia',()=>{},(40-3)*.3],
 ['hueco que cruza dos estancias',b=>{b.stairs[0].startMm.x=4000;},(40-3)*.3],
 ['hueco pegado al borde',b=>{b.stairs[0].startMm.x=500;},(40-3)*.3],
 ['hueco que se sale por el borde',b=>{b.stairs[0].startMm.x=0;},(40-1.5)*.3],
 ['escalera girada 30°',b=>{b.stairs[0].rotationDeg=30;b.stairs[0].startMm={x:2500,y:1000};},(40-3)*.3],
 ['planta desplazada',b=>{b.levels[1].offsetMm={x:500,y:300};},(40-3)*.3],
 ['edificio sin escalera',b=>{b.stairs=[];},40*.3],
 ['escalera fuera de las estancias',b=>{b.stairs[0].startMm.x=20000;},40*.3]
])test(name,async()=>{const b=small(edit),{counts,parts}=await measure(await write(b)),slab=parts.find(x=>x.kind==='slab');near(slab.volume,volume,.003,'volumen');assert.equal(counts.stair,b.stairs.length);
 const o=b.levels[1].offsetMm;assert.deepEqual([slab.lo[0],slab.hi[0],slab.lo[1],slab.hi[1]],[o.x,o.x+8000,-(o.y+5000),-o.y]);
 if(b.stairs.length){const fp=await p.evaluate(s=>FloorPlanBuilding.stairFootprint(s),b.stairs[0]),f=parts.find(x=>x.kind==='flight');near(f.lo[0],Math.min(...fp.map(v=>v.x)),1,'x');near(f.hi[1],-Math.min(...fp.map(v=>v.y)),1,'y');near(f.lo[1],-Math.max(...fp.map(v=>v.y)),1,'y');}});
test('canto 0 o planta sin estancias: sin forjado, la escalera sigue',async()=>{for(const edit of [b=>{b.levels[1].slabThicknessMm=0;},b=>{b.levels[1].project.rooms=[];}]){const {counts}=await measure(await write(small(edit)));assert.deepEqual([counts.slab,counts.stair],[0,1]);}});
test('el botón exporta el edificio abierto con su escalera',async()=>{
 await p.setInputFiles('#uploadIn',path.join(__dirname,'../tools/mod-qa/casa-almendro/casa-almendro.json'));await p.waitForFunction(()=>FloorPlanApp?.levelContext?.levels===2);
 await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();RubikAssistantUI.open();});
 const [d]=await Promise.all([p.waitForEvent('download'),p.click('#modIfcExport')]),t=fs.readFileSync(await d.path(),'utf8');assert.equal((t.match(/=IFCSLAB\(/g)||[]).length,1);assert.equal((t.match(/=IFCSTAIR\(/g)||[]).length,1);
 if(process.env.IFC_OUT)fs.writeFileSync(process.env.IFC_OUT,t);assert.deepEqual(errors,[]);});
