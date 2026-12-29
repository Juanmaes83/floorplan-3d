const {LIB,STORE,BUD,diff,boot,proj,ls,toasts,reload,run}=require('./lib-qa08.cjs');
const vis=p=>p.evaluate(()=>[...document.querySelectorAll('[role=alert],[role=status],dialog[open]')].filter(e=>e.getClientRects().length&&e.textContent.trim()).map(e=>(e.id||e.className)+':'+e.textContent.trim().slice(0,160)));
run(async env=>{
 // Semilla: biblioteca real con 3 proyectos
 let p=await boot(env,{example:true});
 await p.evaluate(()=>{library.create('Cliente A');switchProject(library.create('Cliente B'));mutate(()=>{project.rooms[0].name='B editado';});});
 const good=await ls(p,LIB);console.log('entradas',JSON.parse(good).entries.map(e=>e.name));
 // 1. dos pestañas
 const q=await boot(env,{context:p.context()});
 await p.evaluate(()=>{switchProject(library.create('Proyecto nuevo pestaña 1'));mutate(()=>{project.rooms[0].name='TRABAJO PESTAÑA 1';});});
 await q.waitForTimeout(500);
 console.log('2 pestañas: aviso en la 2 tras guardar la 1:',await toasts(q),await vis(q));
 await q.evaluate(()=>{window.__t.length=0;mutate(()=>{project.objects[0].position.x+=10;});});
 const after=JSON.parse(await ls(p,LIB));
 console.log('2 pestañas: entradas tras editar en la 2:',after.entries.map(e=>e.name),'TRABAJO conservado:',JSON.stringify(after).includes('TRABAJO PESTAÑA 1'));
 console.log('  toasts 1',await toasts(p),'toasts 2',await toasts(q),'indicador 1:',await p.evaluate(()=>document.querySelector('#perlaSaved')?.textContent),'2:',await q.evaluate(()=>document.querySelector('#perlaSaved')?.textContent));
 await reload(p);console.log('  tras recargar la 1:',await p.evaluate(()=>library.list().map(e=>e.name)));
 await q.close();
 // 2. bibliotecas dañadas
 const cases={truncada:good.slice(0,-200),
  unaEntradaInvalida:(()=>{const l=JSON.parse(good);l.entries[0].project.walls[0].thicknessMm='x';return JSON.stringify(l);})(),
  versionFutura:(()=>{const l=JSON.parse(good);l.entries[0].project.schemaVersion='3.0.0';return JSON.stringify(l);})()};
 for(const [n,raw]of Object.entries(cases)){
  await p.evaluate(([k,v,s])=>{localStorage.setItem(k,v);localStorage.removeItem(s);},[LIB,raw,STORE]);await reload(p);
  console.log('---',n,'toasts',await toasts(p),'\n  proyecto mostrado',(await proj(p)).name,'library',await p.evaluate(()=>!!library));
  await p.evaluate(()=>document.querySelector('#welcomeExample')?.click());await p.waitForTimeout(600);
  await p.evaluate(()=>{window.__t.length=0;document.querySelector('#projectsBtn').click();});await p.waitForTimeout(200);console.log('  botón Proyectos ->',await toasts(p));
  await p.evaluate(()=>mutate(()=>{project.rooms[0].name='edit tras daño';}));
  console.log('  bruto intacto',raw===await ls(p,LIB),'indicador',await p.evaluate(()=>document.querySelector('#perlaSaved')?.textContent),'STORE',!!(await ls(p,STORE)));
  await reload(p);await p.waitForTimeout(300);console.log('  tras otra recarga',(await proj(p)).rooms[0].name,await toasts(p));
 }
 // 3. STORE dañado + biblioteca dañada
 await p.evaluate(([k,s])=>{localStorage.setItem(k,'{');localStorage.setItem(s,'{"proyecto original');},[LIB,STORE]);await reload(p);console.log('--- ambos dañados',await toasts(p));
 await p.evaluate(()=>mutate(()=>{project.rooms[0].name='z';}));console.log('  STORE "original retained"?',(await ls(p,STORE)).slice(0,40));
 console.log('errores',p.errors);
});
