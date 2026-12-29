const {LIB,STORE,BUD,diff,boot,proj,ls,toasts,reload,run}=require('./lib-qa08.cjs');
run(async env=>{
 let p=await boot(env,{example:true});
 const open=async()=>{await p.evaluate(()=>FloorPlanBudgetUI.open());await p.waitForTimeout(400);};
 const price=v=>p.evaluate(v=>{let b=structuredClone(FloorPlanBudgetUI.budget);b.items=b.items.map((x,i)=>i<3?FloorPlanBudget.setManualPrice(x,{unitPrice:v,label:'Precio propio',asOf:null}):x);try{FloorPlanBudgetUI.commit(b);return 'ok';}catch(e){return e.message;}},v);
 await open();console.log('precio ejemplo',await price(77.5));await p.evaluate(()=>document.querySelector('#budgetDialog').close());
 await p.evaluate(()=>{switchProject(library.create('Cliente B'));});await open();console.log('precio B',await price(33.3));await p.evaluate(()=>document.querySelector('#budgetDialog').close());
 const good=await ls(p,BUD),sum=raw=>{try{return Object.fromEntries(Object.entries(JSON.parse(raw)).map(([k,b])=>[k,b.items.filter(i=>i.unitPrice!=null).length+' precios']));}catch{return 'ILEGIBLE '+raw.length;}};
 console.log('antes',sum(good));
 // a) truncado
 await p.evaluate(([k,v])=>localStorage.setItem(k,v),[BUD,good.slice(0,-30)]);await reload(p);await open();
 console.log('a) truncado, solo ABRIR presupuesto ->',sum(await ls(p,BUD)),'estado',await p.evaluate(()=>document.querySelector('#budgetStatus')?.textContent),await toasts(p),[...await p.evaluate(()=>[...document.querySelectorAll('#budgetDialog [role=alert],#budgetDialog .budget-warn')].map(e=>e.textContent.slice(0,150)))]);
 // b) un presupuesto de otra versión
 const o=JSON.parse(good);const id=(await proj(p)).id;o[id].schemaVersion='1.2.0';
 await p.evaluate(([k,v])=>localStorage.setItem(k,v),[BUD,JSON.stringify(o)]);await reload(p);await open();
 console.log('b) versión futura, solo ABRIR ->',sum(await ls(p,BUD)),JSON.parse(await ls(p,BUD))[id].schemaVersion,'estado',await p.evaluate(()=>document.querySelector('#budgetStatus')?.textContent),await toasts(p));
 // c) duplicar bifurca, borrar conserva/limpia
 await p.evaluate(([k,v])=>localStorage.setItem(k,v),[BUD,good]);await reload(p);
 await p.evaluate(()=>switchProject(library.duplicate(library.activeId(),'Copia B')));console.log('c) tras duplicar',sum(await ls(p,BUD)));
 console.log('   nombre del proyecto en la copia:',(await proj(p)).name);
 await p.evaluate(()=>{switchProject(library.remove(library.activeId()));});console.log('   tras borrar la copia',sum(await ls(p,BUD)));
 // d) home en español con proyecto creado desde plantilla
 await p.evaluate(()=>switchProject(library.create('Reforma García')));const q=await boot(env,{context:p.context()});await q.waitForTimeout(400);
 console.log('d) project.name tras «Crear» con nombre «Reforma García»:',(await proj(p)).name,'| Home:',await q.evaluate(()=>[document.documentElement.lang,document.querySelector('#welcomeDialog')?.open,(document.querySelector('#welcomeDialog')?.innerText.match(/[^\n]*[\u4e00-\u9fff]+[^\n]*/g)||[]).join('|')]));
 await q.screenshot({path:'output/qa/qa08-home-nombre.png'});
 console.log(p.errors);
});
