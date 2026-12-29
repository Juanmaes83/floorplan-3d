require('./manual.cjs').run(async(open)=>{
 const p=await open(1440,900),m=()=>p.evaluate(()=>({m3d:document.body.classList.contains('m3d'),stage3d:document.querySelector('#stage').className,on:[...document.querySelectorAll('[data-view]')].filter(b=>b.checkVisibility()).map(b=>b.dataset.view+':'+(b.classList.contains('on')||b.getAttribute('aria-pressed'))),n:FloorPlanApp.project.name,r:FloorPlanApp.project.rooms.length}));
 const v=(x)=>p.locator(`[data-view="${x}"]`).filter({visible:true}).first().click({noWaitAfter:true});
 for(const [nombre,seq,gap] of [['3d,2d a 0 ms',['3d','2d'],0],['3d,2d a 300 ms',['3d','2d'],300],['3d,2d a 1200',['3d','2d'],1200],['3d,2d,3d',['3d','2d','3d'],100],['2d final',['2d'],0]]){
  if((await m()).m3d&&nombre!=='2d final'){await v('2d');await p.waitForTimeout(3000);}
  for(const s of seq){await v(s);await p.waitForTimeout(gap);}await p.waitForTimeout(4000);console.log(nombre,JSON.stringify(await m()),p.errs.splice(0).join());await p.shot('rapido-'+nombre.replace(/\W/g,'-'));}
 // desde cero y cancelar con proyecto abierto
 const lib=()=>p.evaluate(async()=>{const k=Object.keys(localStorage).filter(k=>/proj|librar/i.test(k)).map(k=>k+':'+localStorage[k].length);return k.join(' ; ');});
 console.log('antes',JSON.stringify(await m()),await lib());
 for(let i=0;i<2;i++){await p.locator('#welcomeBtn').click({noWaitAfter:true});await p.waitForTimeout(600);await p.locator('#welcomeBlank').click({noWaitAfter:true});await p.waitForTimeout(600);await p.keyboard.press('Escape');await p.waitForTimeout(600);console.log('cancelado',JSON.stringify(await m()),await p.evaluate(()=>document.querySelector('dialog[open]')?.id),await lib());
  await p.shot('cancelar-'+i);const r=p.locator('#welcomeReturn').filter({visible:true});console.log('texto volver:',await r.count()?await r.innerText():'no hay');if(await r.count())await r.click({noWaitAfter:true});await p.waitForTimeout(600);console.log('tras volver',JSON.stringify(await m()));}
});
