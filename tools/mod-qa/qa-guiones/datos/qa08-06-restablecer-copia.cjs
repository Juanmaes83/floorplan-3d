const {LIB,STORE,BUD,diff,boot,proj,ls,toasts,reload,run}=require('./lib-qa08.cjs');
const fs=require('fs');const {build}=require('../../tests/fixtures/building-fixture.cjs');
const dl=async(p,fn)=>{const [d]=await Promise.all([p.waitForEvent('download'),p.evaluate(fn)]);return fs.readFileSync(await d.path(),'utf8');};
run(async env=>{
 let p=await boot(env,{example:true});
 const setPrice=async v=>{await p.evaluate(v=>{FloorPlanBudgetUI.open();let b=structuredClone(FloorPlanBudgetUI.budget);b.items=b.items.map((x,i)=>i<3?FloorPlanBudget.setManualPrice(x,{unitPrice:v,label:'Precio propio',asOf:null}):x);FloorPlanBudgetUI.commit(b);document.querySelector('#budgetDialog').close();},v);};
 const prices=()=>p.evaluate(()=>FloorPlanBudgetUI.current()?.budget.items.map(i=>i.unitPrice).filter(x=>x!=null));
 const st=()=>p.evaluate(()=>library.all().map(e=>e.name+' → '+e.project.id));
 await setPrice(77.5);await p.evaluate(()=>{switchProject(library.create('Cliente B'));});await setPrice(33.3);
 console.log('antes',await st(),'precios B',await prices());
 await p.evaluate(()=>document.querySelector('#reset').click());
 console.log('Restablecer (confirm):',p.dialogs?.at(-1));console.log('después',await st(),'precios que ve Cliente B',await prices());
 console.log('editar presupuesto tras restablecer:',await p.evaluate(()=>{try{FloorPlanBudgetUI.open();document.querySelector('#budgetDialog').close();return {ok:1,st:document.querySelector('#budgetStatus')?.textContent,txt:document.querySelector('#budgetDialog').innerText.match(/Presupuesto bloqueado[^\n]*/)?.[0]};}catch(e){return e.message;}}));
 await reload(p);console.log('tras recarga',await st(),'precios B',await prices(),await toasts(p));
 // Edificio: restablecer dos plantas
 const f=build();await p.evaluate(async t=>FloorPlanApp.importProjectFile(new File([t],'ed.json',{type:'application/json'})),JSON.stringify(f.building));
 for(const i of [0,1]){await p.evaluate(i=>{window.__t.length=0;FloorPlanBuildingUI.presentLevel(library.building().levels[i].id);document.querySelector('#reset').click();},i);console.log('edificio, restablecer planta',i,await toasts(p),(await p.evaluate(()=>library.building().levels.map(l=>l.project.id))),'pantalla',(await proj(p)).id,'chip',await p.evaluate(()=>document.querySelector('#perlaSaved')?.textContent));}
 await p.evaluate(()=>switchProject(library.open(library.list()[1].id)));
 // Renombrar y deshacer
 console.log('renombrar borra el historial:',await p.evaluate(()=>{mutate(()=>{project.objects.pop();});const a=undoStack.length;listProjects();document.querySelector('#projectName').value='Cliente B2';document.querySelector('#projectRename').click();return [a,undoStack.length];}));
 // Renombrar con cambios sin guardar (cuota llena)
 console.log('renombrar con cambios sin guardar:',await p.evaluate(()=>{let s='x'.repeat(1024*1024),i=0;while(s.length>0){try{localStorage.setItem('fill'+i++,s);}catch{s=s.slice(0,Math.floor(s.length/2));}}
  const n=project.objects.length;mutate(()=>{for(let i=0;i<9;i++)project.objects.push(Core.object('sofa','S'+i,3000,3000,2000,900));});const m=project.objects.length;listProjects();document.querySelector('#projectName').value='B';document.querySelector('#projectRename').click();return {guardados:n,pantalla:m,trasRenombrar:project.objects.length,err:document.querySelector('#projectError').textContent};}));
 await p.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.startsWith('fill'))localStorage.removeItem(k);});
 // Copia JSON a otro navegador
 await setPrice(12.5);const t=await dl(p,()=>document.querySelector('#exportJson').onclick(new Event('click')));console.log('export toasts',(await toasts(p)).slice(-1));
 const src=await proj(p);const q=await boot(env,{});await q.evaluate(async t=>FloorPlanApp.importProjectFile(new File([t],'c.json',{type:'application/json'})),t);
 console.log('copia JSON en otro navegador: proyecto',diff(src,await proj(q)),'precios',await q.evaluate(()=>FloorPlanBudgetUI.current().budget.items.filter(i=>i.unitPrice!=null).length),await toasts(q));
 console.log(p.errors,q.errors);
});
