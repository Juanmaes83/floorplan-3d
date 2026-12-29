// Comprueba los parches propuestos SIN tocar el producto: se aplican al vuelo sobre lo servido. PARCHE=0 → código actual.
const {LIB,STORE,BUD,diff,boot,proj,ls,toasts,reload,run}=require('./lib-qa08.cjs');const fs=require('fs');const ON=process.env.PARCHE!=='0';
const rep=(s,a,b)=>{if(s.split(a).length!==2)throw Error('ancla no única: '+a.slice(0,60));return s.replace(a,()=>b);};
const P={'index.html':s=>{s=rep(s,"const b = snap(); project = defaultState(); ui.sel = null;","const b = snap(); project = {...defaultState(), id:project.id, name:project.name, createdAt:project.createdAt}; ui.sel = null;");
  s=rep(s,"      const id=$('#projectList').value,name=$('#projectName').value;","      if(!save())throw Error(L3('El proyecto abierto tiene cambios sin guardar: descarga una copia (JSON) o libera espacio antes de continuar.','The open project has unsaved changes: download a copy (JSON) or free up space first.','当前项目有未保存的更改。'));\n      const id=$('#projectList').value,name=$('#projectName').value;");return s;},
 'js/project-library.js':s=>rep(s,"function commit(next,forks){","function commit(next,forks){if(storage.getItem(KEY)!==stored)throw Error('Otra pestaña de RUBIK ha guardado cambios. Descarga una copia de este proyecto y recarga la página.');"),
 'js/budget-ui.js':s=>rep(s,"  if(app.identityMigration?.failed)return true;","  if(app.identityMigration?.failed)return true;\n  {const raw=app.storage.getItem(BUDGETS);if(raw!==null)try{const v=JSON.parse(raw);if(!v||typeof v!=='object'||Array.isArray(v))return true;const own=v[app.project.id];if(own)B.parseBudget(JSON.stringify(own));}catch{return true;}}")};
run(async env=>{
 const context=await env.browser.newContext({viewport:{width:1440,height:900}});
 if(ON)await context.route(u=>['/','/index.html',...Object.keys(P).map(k=>'/'+k)].includes(new URL(u).pathname),r=>{const k=new URL(r.request().url()).pathname.slice(1)||'index.html';r.fulfill({contentType:k.endsWith('.js')?'text/javascript':'text/html',body:P[k](fs.readFileSync(k,'utf8'))});});
 const p=await boot(env,{context,example:true}),res={};
 const setPrice=v=>p.evaluate(v=>{FloorPlanBudgetUI.open();let b=structuredClone(FloorPlanBudgetUI.budget);b.items=b.items.map((x,i)=>i<3?FloorPlanBudget.setManualPrice(x,{unitPrice:v,label:'Precio propio',asOf:null}):x);FloorPlanBudgetUI.commit(b);document.querySelector('#budgetDialog').close();},v);
 const prices=()=>p.evaluate(()=>FloorPlanBudgetUI.current()?.budget.items.map(i=>i.unitPrice).filter(x=>x!=null));
 await setPrice(77.5);await p.evaluate(()=>{switchProject(library.create('Cliente B'));});await setPrice(33.3);
 await p.evaluate(()=>document.querySelector('#reset').click());await reload(p);res['restablecer conserva los precios de B']=(await prices()).join()==='33.3,33.3,33.3';
 const good=await ls(p,BUD);const o=JSON.parse(good);o[(await proj(p)).id].schemaVersion='1.2.0';
 for(const [n,v]of [['truncado',good.slice(0,-30)],['versión futura',JSON.stringify(o)]]){await p.evaluate(([k,v])=>localStorage.setItem(k,v),[BUD,v]);await reload(p);await p.evaluate(()=>{FloorPlanBudgetUI.open();document.querySelector('#budgetDialog').close();});res['presupuesto '+n+' no se sobrescribe al abrir']=(await ls(p,BUD))===v;}
 await p.evaluate(([k,v])=>localStorage.setItem(k,v),[BUD,good]);await reload(p);
 const q=await boot(env,{context});await p.evaluate(()=>{switchProject(library.create('Nuevo de la pestaña 1'));});await q.evaluate(()=>mutate(()=>{project.objects[0].position.x+=10;}));
 res['dos pestañas: el proyecto de la 1 sobrevive']=(await ls(p,LIB)).includes('Nuevo de la pestaña 1');console.log('aviso en la 2:',await toasts(q),await q.evaluate(()=>document.querySelector('#perlaSaved')?.textContent));await q.close();await reload(p);
 res['abrir no descarta cambios sin guardar']=await p.evaluate(()=>{let s='x'.repeat(1024*1024),i=0;while(s.length>0){try{localStorage.setItem('fill'+i++,s);}catch{s=s.slice(0,Math.floor(s.length/2));}}mutate(()=>{for(let i=0;i<9;i++)project.objects.push(Core.object('sofa','S'+i,3000,3000,2000,900));});const n=project.objects.length;listProjects();document.querySelector('#projectOpen').click();return project.objects.length===n;});
 console.log(ON?'CON PARCHE':'SIN PARCHE',res,p.errors);
});
