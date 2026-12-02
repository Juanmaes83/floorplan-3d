'use strict';
/* C-05 · Sonda del aviso «Esc · Pausar y mostrar controles» (fallo de CI en ade32c17, visita-3d-controles:38).
   Reproduce el caso de escritorio 1440×900 de §5.1 y registra, con performance.now() de la página:
   - «lockElement»: primer fotograma en que document.pointerLockElement existe (lo que espera la prueba);
   - «pointerlockchange»: el evento del navegador, que es el que dispara el «lock» de PointerLockControls;
   - «hint.hidden»: cada cambio del atributo hidden del aviso (MutationObserver);
   - «hint.visible»: cada cambio de visibilidad real del aviso, muestreada en cada fotograma mientras dura la captura;
   - «atLock»: el estado del aviso en el instante exacto en que se cumple waitForFunction(pointerLockElement) (lo que lee la línea 38);
   - «readIsVisible»: la lectura de Playwright justo después, como en la línea 38.
   Después mantiene la captura (W + ratón), pulsa Escape y comprueba pausa, controles y pose.
   Uso: CHROME=<chromium> node docs/qa/c05-visita-3d/herramientas/sonda-aviso-captura.cjs <salida> [repeticiones] [cpu]
   cpu = factor de ralentización de la CPU por CDP (1 = sin ralentizar). Con TRACE=1 guarda una traza de Playwright. */
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..','..','..','..');
const K=require(path.join(ROOT,'tests/ux07/kit.cjs')),{accion}=require(path.join(ROOT,'tests/helpers-perla-entregar.cjs'));
const OUT=path.resolve(process.argv[2]||'sonda'),N=+(process.argv[3]||5),CPU=+(process.argv[4]||1);fs.mkdirSync(OUT,{recursive:true});
const INIT=()=>{const t0=performance.now(),log=window.__lk=[];const at=()=>+(performance.now()).toFixed(1),push=(k,v)=>log.push({t:at(),k,v});
 document.addEventListener('pointerlockchange',()=>push('pointerlockchange',!!document.pointerLockElement),true);
 const vis=e=>!!e&&!e.hidden&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'&&+getComputedStyle(e).opacity>0;
 addEventListener('DOMContentLoaded',()=>{const h=document.getElementById('walkLockHint');if(!h)return;
  new MutationObserver(()=>push('hint.hidden',h.hidden)).observe(h,{attributes:true,attributeFilter:['hidden']});
  let lv=null,ll=null;const tick=()=>{const l=!!document.pointerLockElement,v=vis(h);if(l!==ll){push('lockElement',l);ll=l;}if(v!==lv){push('hint.visible',v);lv=v;}requestAnimationFrame(tick);};requestAnimationFrame(tick);});};
async function once(env,i,trace){
 const ctx=await env.browser.newContext({viewport:{width:1440,height:900}});await ctx.addInitScript(INIT);
 if(trace)await ctx.tracing.start({screenshots:true,snapshots:false});
 const page=await ctx.newPage();const res={run:i,cpu:CPU};
 try{
  await page.goto(env.base);await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');
  if(await page.locator('#welcomeDialog').evaluate(d=>d.open).catch(()=>false))await page.keyboard.press('Escape');
  await page.evaluate(()=>FloorPlanProfessionalUI.open('deliver'));
  const b=await accion(page,'#delivery3dPreview');const [pop]=await Promise.all([ctx.waitForEvent('page'),b.click()]);
  if(CPU>1){const c=await ctx.newCDPSession(pop);await c.send('Emulation.setCPUThrottlingRate',{rate:CPU});}
  await pop.waitForSelector('#deliveryWalk',{timeout:120000});await pop.click('#deliveryWalk');
  await pop.waitForFunction(()=>window.View3D?.walkPose?.()&&document.getElementById('walkOverlay').offsetParent!==null,null,{timeout:120000});
  // Igual que la prueba (líneas 37-38): clic, esperar pointerLockElement y leer al momento.
  // El estado del aviso se toma DENTRO de la condición que espera la prueba, en el instante en que se cumple.
  await pop.click('#walkStart');
  const atLock=await (await pop.waitForFunction(()=>{if(!document.pointerLockElement)return false;const h=document.getElementById('walkLockHint');
   return {t:+performance.now().toFixed(1),hidden:h.hidden,visible:h.getClientRects().length>0,locked:document.body.dataset.walkLock==='on'};})).jsonValue();
  res.atLock=atLock;const tRead=atLock.t;
  res.text=await pop.locator('#walkLockHint').innerText();res.readIsVisible=await pop.locator('#walkLockHint').isVisible();
  // Mientras dura la captura: muestras durante 3 s, con W y ratón como la prueba.
  const p1=await pop.evaluate(()=>JSON.stringify(View3D.walkPose()));
  const samples=[];for(let k=0;k<15;k++){if(k===3){await pop.mouse.move(700,450);await pop.mouse.move(760,430,{steps:6});await pop.keyboard.down('KeyW');}if(k===6)await pop.keyboard.up('KeyW');
   samples.push(await pop.locator('#walkLockHint').isVisible());await pop.waitForTimeout(200);}
  res.visibleWhileLocked=samples;
  const pLocked=await pop.evaluate(()=>JSON.stringify(View3D.walkPose()));
  await pop.keyboard.press('Escape');await pop.waitForFunction(()=>!document.pointerLockElement&&document.getElementById('walkOverlay').classList.contains('paused'));
  res.pause={title:await pop.locator('#walkTitle').innerText(),button:await pop.locator('#walkStart').innerText(),hintHidden:await pop.locator('#walkLockHint').isHidden(),
   poseKept:(await pop.evaluate(()=>JSON.stringify(View3D.walkPose())))===pLocked,moved:pLocked!==p1};
  const tg=pop.locator('#deliveryMapToggle'),t0=await tg.innerText();await tg.click();await pop.waitForTimeout(200);res.pause.controlResponds=(await tg.innerText())!==t0;await tg.click();
  res.pause.notRelocked=!(await pop.evaluate(()=>!!document.pointerLockElement));
  const log=await pop.evaluate(()=>window.__lk);res.tRead=tRead;
  const first=(k,v)=>log.find(e=>e.k===k&&e.v===v);
  const lockEl=first('lockElement',true),plc=first('pointerlockchange',true),shown=first('hint.hidden',false),vis=first('hint.visible',true);
  res.timeline={lockElement:lockEl?.t,pointerlockchange:plc?.t,hintUnhidden:shown?.t,hintVisible:vis?.t,testRead:tRead};
  res.hintHiddenDuringLock=log.filter(e=>e.k==='hint.visible'&&e.v===false&&vis&&e.t>vis.t&&e.t<(log.find(x=>x.k==='pointerlockchange'&&x.v===false)?.t??Infinity)).length;
  res.log=log;
  if(trace)await ctx.tracing.stop({path:path.join(OUT,`traza-${i}.zip`)});
 }finally{await ctx.close();}
 return res;}
(async()=>{const env=await K.start({authority:true});const all=[];
 try{for(let i=1;i<=N;i++){const r=await once(env,i,process.env.TRACE==='1'&&i===1);all.push(r);
  console.log(JSON.stringify({run:r.run,cpu:r.cpu,atLock:r.atLock,readIsVisible:r.readIsVisible,timeline:r.timeline,visibleWhileLocked:r.visibleWhileLocked.every(Boolean),hintHiddenDuringLock:r.hintHiddenDuringLock,pause:r.pause}));}}
 finally{await env.stop();}
 fs.writeFileSync(path.join(OUT,`sonda-cpu${CPU}.json`),JSON.stringify(all,null,1)+'\n');})().catch(e=>{console.error(e);process.exit(1);});
