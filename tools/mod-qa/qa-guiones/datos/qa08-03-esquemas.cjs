const {LIB,STORE,BUD,diff,boot,proj,ls,toasts,reload,run}=require('./lib-qa08.cjs');
const fs=require('fs');
const chip=p=>p.evaluate(()=>document.querySelector('#perlaSaved')?.textContent);
const imp=(p,o,n='x.json')=>p.evaluate(async([t,n])=>{window.__t.length=0;const r=await FloorPlanApp.importProjectFile(new File([t],n,{type:'application/json'}));return {ok:!!r,toasts:window.__t.slice()};},[typeof o==='string'?o:JSON.stringify(o),n]);
run(async env=>{
 let p=await boot(env,{example:true});const base=await proj(p);
 // Esquemas 1.0..1.12: importar, recargar, editar, recargar, exportar
 const MM=(process.env.MINORES||"").split(",").filter(Boolean).map(Number);for(const m of MM){const v=JSON.parse(JSON.stringify(base));v.schemaVersion=`1.${m}.0`;v.id='prj_old-'+m;v.name='Antiguo '+m;
  if(m<3){for(const o of v.objects)delete o.catalogRef;} if(m<6){for(const r of v.rooms)delete r.family;} if(m<5)for(const w of v.walls)delete w.structureSource;
  v.extensions={...(v.extensions||{}),'x-tercero':{dato:[1,{a:'á'}]}};if(m>0)v.campoFuturo={k:1};
  const r=await imp(p,v);if(!r.ok){console.log(v.schemaVersion,'NO importa',r.toasts);continue;}
  const d1=diff(v,await proj(p));await reload(p);const d2=diff(v,await proj(p));
  await p.evaluate(()=>mutate(()=>{project.objects[0].position.x+=7;}));await reload(p);const d3=diff(v,await proj(p));
  console.log(v.schemaVersion,'import',d1,'recarga',d2,'edición',d3);}
 // heredado huxing
 if(process.env.EJEMPLOS)for(const f of ['floorplan-project-v1.example.json','floorplan-project-v1.f1b.example.json','floorplan-project-v1.f3.example.json','floorplan-project-v1.surfaces.example.json']){const t=JSON.parse(fs.readFileSync('docs/contracts/examples/'+f));const r=await imp(p,t);await reload(p);const d=diff(t,await proj(p));console.log(f,r.ok,r.toasts,d);}
 // 2.x
 const v2=JSON.parse(JSON.stringify(base));v2.schemaVersion='2.0.0';v2.id='prj_casa-2x-qa';v2.name='Casa 2x';v2.walls[0].heightEndMm=v2.walls[0].heightMm-500;
 const r=await imp(p,v2,'casa2x.json');console.log('2.x importar',r,'activo',(await proj(p)).name,'en almacén',(await ls(p,LIB)).includes('prj_casa-2x-qa'));
 // 2.x ya guardado en la biblioteca (inyectado, como si lo hubiera creado otra versión)
 await p.evaluate(([k,o])=>{const l=JSON.parse(localStorage.getItem(k));l.entries.push({id:'prj_e2',name:'Casa 2x',project:o});l.activeId='prj_e2';localStorage.setItem(k,JSON.stringify(l));},[LIB,v2]);
 await reload(p);console.log('2.x guardado: abre',diff(v2,await proj(p)),await toasts(p));
 await p.evaluate(()=>{window.__t.length=0;mutate(()=>{project.objects[0].position.x+=500;project.rooms[0].name='EDIT 2x';});});
 console.log(' editar 2.x -> toasts',await toasts(p),'chip',await chip(p),'en pantalla',(await proj(p)).rooms[0].name,'guardado',(await ls(p,LIB)).includes('EDIT 2x'));
 const o=await p.evaluate(()=>{window.__t.length=0;const id=library.list()[0].id;listProjects();document.querySelector('#projectList').value=id;document.querySelector('#projectOpen').click();return {err:document.querySelector('#projectError').textContent,act:project.name,t:window.__t.slice()};});
 console.log(' abrir otro proyecto',o,'chip',await chip(p));
 await p.evaluate(()=>mutate(()=>{project.rooms[0].name='Edit 1x con 2x vecino';}));console.log(' editar 1.x con 2.x en biblioteca guardado:',(await ls(p,LIB)).includes('Edit 1x con 2x vecino'),await toasts(p));
 const e2=JSON.parse(await ls(p,LIB)).entries.find(e=>e.id==='prj_e2');console.log(' 2.x intacto',diff(v2,e2.project));
 for(const act of ['Rename','Duplicate','Delete']){const x=await p.evaluate(act=>{window.__t.length=0;listProjects();document.querySelector('#projectList').value='prj_e2';document.querySelector('#projectName').value='Casa 2x '+act;document.querySelector('#project'+act).click();return {err:document.querySelector('#projectError').textContent,list:library.list().map(e=>e.name).filter(n=>/2x/.test(n)),t:window.__t.slice()};},act);console.log(' ',act,x);}
 console.log('errores',p.errors);
});
