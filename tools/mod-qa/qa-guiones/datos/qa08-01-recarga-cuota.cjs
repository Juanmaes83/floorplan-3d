const {LIB,STORE,diff,boot,proj,ls,toasts,reload,run}=require('./lib-qa08.cjs');
run(async env=>{
 let p=await boot(env,{example:true});
 console.log('keys tras abrir ejemplo',await p.evaluate(()=>Object.keys(localStorage)));
 // A. edición y recarga inmediata
 await p.evaluate(()=>mutate(()=>{project.objects[0].position.x+=333;project.rooms[0].name='Salón QA';project.walls[3].status='demolished';}));
 const before=await proj(p);await reload(p);console.log('A recarga inmediata difs:',diff(before,await proj(p)));
 console.log('undo tras recarga',await p.evaluate(()=>{const b=snap();undo();return {len:undoStack.length,igual:b===snap()}}),await toasts(p));
 // B. 200 ediciones, deshacer todo, rehacer todo
 const r=await p.evaluate(()=>{const s0=snap();const states=[];for(let i=0;i<200;i++){states.push(snap());mutate(()=>{project.objects[i%project.objects.length].position.x+=1;});}const end=snap();let n=0;while(undoStack.length){undo();n++;}const back=snap()===states[50];while(redoStack.length)redo();return {n,back,redo:snap()===end,stored:localStorage.getItem('rubik-sota-project-library-v1').includes(JSON.stringify(project.objects))};});
 console.log('B undo/redo',r);
 // C. cuota llena
 await p.evaluate(()=>{window.__t.length=0;let s='x'.repeat(1024*1024),i=0;while(s.length>0){try{localStorage.setItem('fill'+i++,s);}catch{s=s.slice(0,Math.floor(s.length/2));}}});
 const stored=await ls(p,LIB);
 const c=await p.evaluate(()=>{mutate(()=>{for(let i=0;i<20;i++)project.objects.push(Core.object('sofa','Sofá QA '+i,3000,3000,2000,900));});return {n:project.objects.length,dirtyUI:[...document.querySelectorAll('[role=alert],[role=status]')].filter(e=>e.offsetParent&&e.textContent.trim()).map(e=>e.id+':'+e.textContent.trim().slice(0,100))};});
 console.log('C cuota: en pantalla',c,'almacen intacto',stored===await ls(p,LIB),'toasts',await toasts(p));
 await p.waitForTimeout(7000);
 console.log('C señal 7 s después:',await p.evaluate(()=>{const t=document.querySelector('#toast');return {toastVisible:getComputedStyle(t).opacity,txt:t.textContent,save:[...document.querySelectorAll('*')].filter(e=>!e.children.length&&e.offsetParent&&/guardad|sin guardar|saved/i.test(e.textContent)).map(e=>e.textContent.trim().slice(0,80))};}));
 // C2 abrir/renombrar con cambios sin guardar
 const n1=(await proj(p)).objects.length;
 const ren=await p.evaluate(()=>{listProjects();const a=project.objects.length;document.querySelector('#projectName').value='X';document.querySelector('#projectOpen').click();return {antes:a,despues:project.objects.length,err:document.querySelector('#projectError').textContent,toasts:window.__t};});
 console.log('C2 «Abrir» el propio proyecto con cambios sin guardar',ren);
 await p.evaluate(()=>mutate(()=>{for(let i=0;i<20;i++)project.objects.push(Core.object('sofa','Sofá QA '+i,3000,3000,2000,900));}));
 p.dialogs=[];await reload(p);console.log('C3 recarga con cambios sin guardar: dialogs',p.dialogs,'objetos',(await proj(p)).objects.length,'de',n1);
 console.log('errores',p.errors);
});
