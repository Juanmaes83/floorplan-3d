'use strict';
/* C-05 · G7 · vídeo breve de las transiciones de la visita del cliente en el teléfono (Playwright + Chromium, 390×844 táctil):
   Explorar la vivienda → Empezar → avanzar → mirar hacia abajo → Atrás (portada) → toque inmediato en «Explorar la vivienda»
   (la salida anterior aún está terminando) → Empezar → el mismo punto y el mismo encuadre, inclinación incluida.
   Uso: CHROME=<chromium> node docs/qa/c05-visita-3d/herramientas/grabar-g7.cjs <carpeta-de-salida>
   Produce g7-movil-390x844.mp4 (H.264) y g7-capitulos.json (segundo de cada paso y la cámara medida antes y después).
   Los rótulos de cada paso son una capa de la grabación (sin eventos de puntero); no forman parte del producto. */
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const ROOT=path.resolve(__dirname,'..','..','..','..');
const K=require(path.join(ROOT,'tests/ux07/kit.cjs')),{accion}=require(path.join(ROOT,'tests/helpers-perla-entregar.cjs'));
const OUT=path.resolve(process.argv[2]||'c05-g7-video');fs.mkdirSync(OUT,{recursive:true});
const CJK=/[㐀-鿿]/;
const touch=async(p,fn)=>{const cdp=await p.context().newCDPSession(p);try{await fn(cdp);}finally{await cdp.detach();}};
const tapAt=(p,{x,y})=>touch(p,async c=>{await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:5}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});});
const camera=p=>p.evaluate(()=>{const c=View3D.cameraState,[x,y,z,w]=c.quaternion;return {position:c.position.map(v=>+v.toFixed(4)),quaternion:c.quaternion.map(v=>+v.toFixed(5)),pitchDeg:+(Math.asin(Math.max(-1,Math.min(1,-2*(y*z-w*x))))*180/Math.PI).toFixed(2)};});
async function caption(p,text){await p.evaluate(t=>{let n=document.getElementById('g7Caption');
 if(!n){n=document.createElement('div');n.id='g7Caption';n.setAttribute('aria-hidden','true');
  n.style.cssText='position:fixed;left:8px;right:8px;top:calc(50% - 22px);z-index:2147483647;pointer-events:none;padding:8px 12px;border-radius:10px;background:rgba(15,18,22,.82);color:#fff;font:600 15px/1.3 system-ui,sans-serif;text-align:center';document.body.append(n);}
 n.textContent=t;},text);}
(async()=>{
 const env=await K.start({authority:true}),tmp=fs.mkdtempSync(path.join(OUT,'.tmp-'));
 const vp={width:390,height:844},ctx=await env.browser.newContext({viewport:vp,isMobile:true,hasTouch:true,recordVideo:{dir:tmp,size:vp}});
 const marks=[];let t0=0,pop;const mark=l=>{marks.push({s:+((Date.now()-t0)/1000).toFixed(1),paso:l});console.log(marks.at(-1).s,l);};
 const result={};
 try{
  const page=await ctx.newPage();await page.goto(env.base);await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');
  if(await page.locator('#welcomeDialog').evaluate(d=>d.open).catch(()=>false))await page.keyboard.press('Escape');
  await page.evaluate(()=>FloorPlanProfessionalUI.open('deliver'));
  const b=await accion(page,'#delivery3dPreview');[pop]=await Promise.all([ctx.waitForEvent('page'),b.tap()]);t0=Date.now();
  const w=K.watch(pop,env.base);await pop.waitForSelector('#deliveryWalk',{timeout:60000});
  const r=await pop.locator('#deliveryWalk').boundingBox(),btn={x:r.x+r.width/2,y:r.y+r.height/2};
  mark('Portada de la visita');await caption(pop,'Portada: «Explorar la vivienda»');await pop.waitForTimeout(1500);
  await pop.evaluate(()=>document.getElementById('g7Caption')?.remove());await pop.locator('#deliveryWalk').tap();
  await pop.locator('#walkStart').waitFor({state:'visible',timeout:60000});mark('Tarjeta de entrada');await pop.waitForTimeout(900);
  await pop.locator('#walkStart').tap();await pop.waitForFunction(()=>document.getElementById('joy')?.style.display==='block');
  mark('Dentro: avanzar con el joystick');await caption(pop,'Avanzar con el joystick');
  const j=await pop.locator('#joy').boundingBox();await touch(pop,async c=>{const cx=j.x+j.width/2,cy=j.y+j.height/2;
   await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:7}]});for(let i=1;i<=4;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx,y:cy-12*i,id:7}]});
   await pop.waitForTimeout(1200);await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});});
  mark('Mirar hacia abajo deslizando');await caption(pop,'Mirar hacia abajo (deslizar)');
  const at=await pop.evaluate(()=>{for(const fy of [.3,.4,.5])for(const fx of [.5,.35,.65]){const x=innerWidth*fx,y=innerHeight*fy,e=document.elementFromPoint(x,y);if(e?.tagName==='CANVAS')return {x,y};}return null;});
  await pop.evaluate(()=>document.getElementById('g7Caption')?.remove());
  await touch(pop,async c=>{await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:at.x,y:at.y,id:6}]});for(let i=1;i<=10;i++){await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:at.x,y:at.y-11*i,id:6}]});await pop.waitForTimeout(40);}await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});});
  await pop.waitForTimeout(400);result.antes=await camera(pop);await caption(pop,`Encuadre antes de salir · inclinación ${result.antes.pitchDeg}°`);await pop.waitForTimeout(1600);
  mark('Atrás → portada');await pop.evaluate(()=>document.getElementById('g7Caption')?.remove());
  await pop.goBack();await tapAt(pop,btn);mark('Toque inmediato en «Explorar la vivienda»');
  await pop.locator('#walkStart').waitFor({state:'visible',timeout:60000});mark('«Empezar» al primer toque');
  await caption(pop,'Atrás y toque inmediato: «Empezar» aparece al primer toque');await pop.waitForTimeout(1600);
  await pop.evaluate(()=>document.getElementById('g7Caption')?.remove());await pop.locator('#walkStart').tap();
  await pop.waitForFunction(()=>document.getElementById('joy')?.style.display==='block');await pop.waitForTimeout(300);
  result.despues=await camera(pop);mark('Retoma: mismo punto y mismo encuadre');
  await caption(pop,`Retoma con el mismo encuadre · inclinación ${result.despues.pitchDeg}°`);await pop.waitForTimeout(2200);
  await pop.evaluate(()=>document.getElementById('g7Caption')?.remove());
  const text=await pop.evaluate(()=>document.body.innerText+document.title);if(CJK.test(text))throw Error('texto en chino visible');
  const errs=w.errors.filter(e=>!/module script.*MIME type/.test(e));if(errs.length)throw Error('errores: '+errs.join(' | '));
 }finally{await ctx.close();await env.stop();}
 const vid=await pop.video().path(),mp4=path.join(OUT,'g7-movil-390x844.mp4');
 execFileSync('ffmpeg',['-y','-loglevel','error','-i',vid,'-vf','fps=25,format=yuv420p','-c:v','libx264','-preset','medium','-crf','28','-movflags','+faststart',mp4]);
 fs.rmSync(tmp,{recursive:true,force:true});
 fs.writeFileSync(path.join(OUT,'g7-capitulos.json'),JSON.stringify({video:'g7-movil-390x844.mp4',navegador:'Chromium (Playwright), táctil emulado 390×844',pasos:marks,camara:result},null,1)+'\n');
 console.log(JSON.stringify(result));
})().catch(e=>{console.error(e);process.exit(1);});
