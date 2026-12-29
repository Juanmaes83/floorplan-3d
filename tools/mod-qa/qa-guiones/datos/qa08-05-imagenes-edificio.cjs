const {LIB,STORE,BUD,diff,boot,proj,ls,toasts,reload,run}=require('./lib-qa08.cjs');
const fs=require('fs');const {build}=require('../../tests/fixtures/building-fixture.cjs');
const L=p=>p.evaluate(()=>library.list().map(e=>e.name));
const keys=p=>p.evaluate(()=>FloorPlanImages.keys());
const dl=async(p,fn)=>{const [d]=await Promise.all([p.waitForEvent('download'),p.evaluate(fn)]);return fs.readFileSync(await d.path());};
const impZip=(p,buf,n)=>p.evaluate(async([b,n])=>{const f=new File([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],n,{type:'application/zip'});try{const r=await FloorPlanTraceUI.importZip(f);return {ok:!!r};}catch(e){return e.message;}},[buf.toString('base64'),n]);
const norm=b=>JSON.parse(JSON.stringify(b,(k,v)=>k==='storage'?undefined:v));
run(async env=>{
 let p=await boot(env,{example:true});
 // Imagen: añadir a proyecto nuevo
 const png=fs.readFileSync('tests/fixtures/manual-plan.png').toString('base64');
 await p.evaluate(async b=>{const f=new File([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],'plano.png',{type:'image/png'});await FloorPlanTraceUI.addImage(f,true,'Con imagen');},png);
 console.log('1 imagen',await keys(p),(await proj(p)).sourceImages.length);
 const a=await proj(p);await reload(p);console.log('  recarga difs',diff(a,await proj(p)),'imágenes',(await keys(p)).length,await p.evaluate(()=>FloorPlanTraceUI.imageReady(project.sourceImages[0].id)));
 const zip=await dl(p,()=>FloorPlanTraceUI.exportZip());
 // duplicar y borrar el original
 await p.evaluate(()=>{switchProject(library.duplicate(library.activeId(),'Copia con imagen'));const o=library.list().find(e=>/Con imagen/i.test(e.name)&&e.id!==library.activeId());library.remove(o.id);});
 await p.evaluate(()=>FloorPlanTraceUI.cleanup());console.log('2 borrado el original; imagen compartida viva:',(await keys(p)).length,await L(p));
 // quitar imagen + undo tras limpieza
 await p.evaluate(()=>mutate(()=>{project.sourceImages=[];}));await p.evaluate(()=>FloorPlanTraceUI.cleanup());const k1=(await keys(p)).length;await p.evaluate(()=>undo());console.log('3 quitar imagen+limpieza+deshacer: bytes tras limpiar',k1,'refs',(await proj(p)).sourceImages.length,'bytes',(await keys(p)).length);
 console.log('4 zip importado',await impZip(p,zip,'copia.zip'),diff(norm(a),norm(await proj(p))),await toasts(p));
 // Edificio
 const f=build();const bj=JSON.parse(JSON.stringify(f.building));
 const r=await p.evaluate(async t=>!!await FloorPlanApp.importProjectFile(new File([t],'ed.json',{type:'application/json'})),JSON.stringify(bj));
 let b=await p.evaluate(()=>library.building());console.log('5 edificio importado',r,diff(bj,b),(await toasts(p)).slice(-1));
 await p.evaluate(()=>{mutate(()=>{project.rooms[0].name='PB edit';});const b=library.building();FloorPlanBuildingUI.presentLevel(b.levels[1].id);mutate(()=>{project.rooms[0].name='P1 edit';});FloorPlanBuildingUI.presentLevel(b.levels[0].id);});
 b=await p.evaluate(()=>library.building());await reload(p);const b2=await p.evaluate(()=>library.building());console.log('  editar 2 plantas + recarga',diff(b,b2),b2.levels.map(l=>l.project.rooms[0].name));
 const j=JSON.parse(await dl(p,()=>FloorPlanBuildingUI.exportBuildingJson()));console.log('  export JSON == guardado',diff(b2,j));
 await p.evaluate(async([u,g])=>{const B=s=>new Blob([Uint8Array.from(atob(s),c=>c.charCodeAt(0))]);await FloorPlanImages.put([['images/img_fixture-upper.jpg',B(u)],...library.building().levels[0].project.sourceImages.map(i=>[i.storage.ref||i.id,B(g)])]);},[f.bytesFor('img_fixture-upper').toString('base64'),f.bytesFor('x').toString('base64')]); const bz=await dl(p,()=>FloorPlanBuildingUI.exportBuildingZip());console.log('  import ZIP edificio',await impZip(p,bz,'ed.zip'),diff(norm(b2),norm(await p.evaluate(()=>library.building()))));
 // Deshacer por planta tras cambiar de planta
 console.log('  undo por planta',await p.evaluate(()=>{const b=library.building();const s=snap();mutate(()=>{project.rooms[0].name='X1';});FloorPlanBuildingUI.presentLevel(b.levels[1].id);mutate(()=>{project.rooms[0].name='X2';});FloorPlanBuildingUI.presentLevel(b.levels[0].id);undo();const a=JSON.parse(s).rooms[0].name===project.rooms[0].name;FloorPlanBuildingUI.presentLevel(b.levels[1].id);return {a,otra:project.rooms[0].name};}));
 // Variantes
 await p.evaluate(()=>{switchProject(library.variant(project));mutate(()=>{project.rooms[0].name='Var 1';});});const vb=await p.evaluate(()=>library.building());await reload(p);console.log('6 variante edificio + recarga',diff(vb,await p.evaluate(()=>library.building())),(await p.evaluate(()=>library.list().at(-1))));
 console.log('  borrar original conserva variante:',await p.evaluate(()=>{const v=library.list().at(-1);library.remove(v.variantOf);return library.list().find(e=>e.id===v.id);}));
 // Cierre brusco durante guardados continuos
 const q=await boot(env,{context:p.context()});await q.evaluate(()=>{window.__n=0;setInterval(()=>{for(let i=0;i<5;i++)mutate(()=>{project.objects[0]?project.objects[0].position.x++:project.updatedAt=project.updatedAt;});},0);});await q.waitForTimeout(900);await q.close({runBeforeUnload:false});
 const raw=await ls(p,LIB);let ok=true;try{JSON.parse(raw);}catch{ok=false;}await reload(p);console.log('7 cierre durante guardado: JSON íntegro',ok,'biblioteca abre',await p.evaluate(()=>!!library));
 console.log(p.errors);
});
