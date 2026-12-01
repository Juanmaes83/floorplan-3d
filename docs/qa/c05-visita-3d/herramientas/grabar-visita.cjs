'use strict';
/* C-05 · Grabación del recorrido continuo de la visita 3D del cliente (Playwright + Chromium), para revisión humana.
   Uso: CHROME=<chromium> node docs/qa/c05-visita-3d/herramientas/grabar-visita.cjs <carpeta-de-salida>
   Produce, en la carpeta de salida:
   - movil-390x844.webm: Entregar → «Revisar como cliente» → Explorar la vivienda → joystick (avance corto, giro, parar al
     soltar y al cancelar) → delante de una puerta (colocación programática, marcada en capitulos.json) → cruzarla con el
     joystick → capa abierta + Atrás (la cierra) → Atrás (portada, misma revisión) → Explorar (mismo punto) → Salir.
   - escritorio-1440x900.webm: cursor libre → «Activar mirada con el ratón» → caminar → Esc (pausa) → clic fuera (sigue en
     pausa) → Ocultar/Ver plano → Reanudar (mismo encuadre) → Esc → Salir de la visita.
   - capitulos.json: segundo de inicio de cada paso en cada vídeo.
   Cada vídeo une la página del editor (hasta abrir la visita) con la ventana de la visita, con ffmpeg. */
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const ROOT=path.resolve(__dirname,'..','..','..','..');
const K=require(path.join(ROOT,'tests/ux07/kit.cjs')),{accion}=require(path.join(ROOT,'tests/helpers-perla-entregar.cjs'));
const OUT=path.resolve(process.argv[2]||'c05-video');fs.mkdirSync(OUT,{recursive:true});
const CJK=/[㐀-鿿]/,chapters={};

async function session(name,ctxOpts,walk){
 const env=await K.start({authority:true}),tmp=fs.mkdtempSync(path.join(OUT,'.tmp-'));
 const ctx=await env.browser.newContext({...ctxOpts,recordVideo:{dir:tmp,size:ctxOpts.viewport}});
 const t0=Date.now(),marks=[],mark=label=>{marks.push({s:+((Date.now()-t0)/1000).toFixed(1),paso:label});console.log(name,marks.at(-1).s,label);};
 const page=await ctx.newPage();const w=K.watch(page,env.base);
 let popAt=0,pop;
 try{
  await page.goto(env.base);await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');
  if(await page.locator('#welcomeDialog').evaluate(d=>d.open).catch(()=>false))await page.keyboard.press('Escape');
  mark('Editor: proyecto de ejemplo');await page.waitForTimeout(800);
  await page.evaluate(()=>FloorPlanProfessionalUI.open('deliver'));mark('Entregar');await page.waitForTimeout(1500);
  const b=await accion(page,'#delivery3dPreview');await b.scrollIntoViewIfNeeded();await page.waitForTimeout(600);
  mark('Revisar como cliente');[pop]=await Promise.all([ctx.waitForEvent('page'),ctxOpts.hasTouch?b.tap():b.click()]);popAt=(Date.now()-t0)/1000;
  const pw=K.watch(pop,env.base);await pop.waitForSelector('#deliveryWalk',{timeout:60000});
  await walk({pop,mark});
  const text=await pop.evaluate(()=>document.body.innerText+document.title);if(CJK.test(text))throw Error('texto en chino visible');
  const errs=[...w.errors,...pw.errors].filter(e=>!/module script.*MIME type/.test(e));if(errs.length)throw Error('errores: '+errs.join(' | '));
 }finally{await ctx.close();await env.stop();}
 // Une: editor hasta abrir la visita + ventana de la visita.
 const vids=fs.readdirSync(tmp).filter(f=>f.endsWith('.webm')).map(f=>path.join(tmp,f)).sort((a,b)=>fs.statSync(a).birthtimeMs-fs.statSync(b).birthtimeMs);
 const [ed,vi]=vids.length>1?[vids[0],vids[1]]:[null,vids[0]];const out=path.join(OUT,name+'.webm');
 const {width,height}=ctxOpts.viewport,scale=`scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=25`;
 if(ed)execFileSync('ffmpeg',['-y','-loglevel','error','-t',String(popAt+.3),'-i',ed,'-i',vi,'-filter_complex',`[0:v]${scale}[a];[1:v]${scale}[b];[a][b]concat=n=2:v=1[v]`,'-map','[v]','-c:v','libvpx-vp9','-b:v','1.2M','-deadline','realtime','-cpu-used','8',out]);
 else fs.copyFileSync(vi,out);
 fs.rmSync(tmp,{recursive:true,force:true});
 // Los pasos de la ventana de la visita se desplazan: el vídeo de la visita empieza al abrirse (popAt).
 chapters[name+'.webm']=marks;
 const dur=+execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',out]).toString().trim();
 console.log(name,'→',out,dur.toFixed(1)+' s');
}

const pose=p=>p.evaluate(()=>View3D.walkPose());
async function stick(p,fx,fy,ms,end='touchEnd'){
 const cdp=await p.context().newCDPSession(p),j=await p.locator('#joy').boundingBox(),k=await p.locator('#joy i').boundingBox();
 const R=Math.max(1,(j.width-k.width)/2),cx=j.x+j.width/2,cy=j.y+j.height/2;
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx,y:cy,id:7}]});
 for(let i=1;i<=6;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx+fx*R*i/6,y:cy+fy*R*i/6,id:7}]});await p.waitForTimeout(30);}
 await p.waitForTimeout(ms);await cdp.send('Input.dispatchTouchEvent',{type:end,touchPoints:[]});await cdp.detach();}
const roomNow=p=>p.evaluate(()=>{const q=View3D.walkPose(),inside=(v,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>v[1])!==(b[1]>v[1])&&v[0]<(b[0]-a[0])*(v[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};return geometry.rooms.find(r=>inside([q.x,q.y],r.poly))?.id||null;});

async function movil({pop,mark}){
 await pop.waitForTimeout(1200);mark('Portada de la visita');
 await pop.locator('#deliveryWalk').tap();await pop.locator('#walkStart').waitFor({state:'visible',timeout:60000});await pop.waitForTimeout(1200);
 mark('Explorar la vivienda: tarjeta de entrada');await pop.locator('#walkStart').tap();
 await pop.waitForFunction(()=>document.getElementById('joy')?.style.display==='block',null,{timeout:60000});await pop.waitForTimeout(1500);
 mark('Joystick: avance corto (40 %)');await stick(pop,0,-.4,1500);await pop.waitForTimeout(800);
 mark('Joystick: giro a la derecha (sin desplazarse)');await stick(pop,1,0,1000);await pop.waitForTimeout(800);
 mark('Joystick: giro a la izquierda');await stick(pop,-1,0,1000);await pop.waitForTimeout(800);
 mark('Joystick: avanzar y soltar (para)');await stick(pop,0,-1,900);await pop.waitForTimeout(1000);
 mark('Joystick: avanzar y cancelar el gesto (para)');await stick(pop,0,-1,700,'touchCancel');await pop.waitForTimeout(1000);
 mark('Colocación programática a 0,6 m de una puerta abatible');
 const plan=await pop.evaluate(()=>{const inside=(q,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>q[1])!==(b[1]>q[1])&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
  const roomAt=q=>geometry.rooms.find(r=>inside(q,r.poly))?.id||null;
  for(const d of geometry.doors){const m=[d.h[0]+d.c[0]*d.len/2,d.h[1]+d.c[1]*d.len/2],o=d.o;
   for(const s of [1,-1]){const a=[m[0]+o[0]*600*s,m[1]+o[1]*600*s],b=[m[0]-o[0]*900*s,m[1]-o[1]*900*s],from=roomAt(a),to=roomAt(b);
    if(from&&to&&from!==to&&View3D.setWalkPose({x:a[0],y:a[1],dx:-o[0]*s,dy:-o[1]*s}))return {from,to};}}return null;});
 if(!plan)throw Error('sin puerta');await pop.waitForTimeout(1500);
 mark('Cruzar la puerta con el joystick');let crossed=false;for(let i=0;i<8&&!crossed;i++){await stick(pop,0,-.75,900);crossed=(await roomNow(pop))===plan.to;}
 if(!crossed)throw Error('no cruza la puerta');await pop.waitForTimeout(1200);
 mark('Ver plano / Ocultar plano');const tg=pop.locator('#deliveryMapToggle');if(await tg.isVisible()){await tg.tap();await pop.waitForTimeout(1200);await tg.tap();await pop.waitForTimeout(1000);}
 const rev=await pop.evaluate(()=>FloorPlanDeliveryClient.snapshot.revision),here=await pose(pop);
 mark('Capa abierta → Atrás del sistema (Escape) la cierra sin salir');
 await pop.evaluate(()=>{const d=document.createElement('dialog');d.id='c05Layer';d.style.cssText='padding:20px;border-radius:12px;border:0;font:15px system-ui';d.textContent='Capa abierta (ejemplo)';document.body.append(d);d.showModal();});
 await pop.waitForTimeout(1300);await pop.keyboard.press('Escape');await pop.waitForTimeout(1200);
 if(await pop.evaluate(()=>FloorPlanDeliveryClient.mode)!=='walk')throw Error('salió de la visita al cerrar la capa');
 mark('Atrás: vuelve a la portada (misma revisión)');await pop.goBack();await pop.waitForFunction(()=>FloorPlanDeliveryClient.mode==='gate');await pop.waitForTimeout(1500);
 if(await pop.evaluate(()=>FloorPlanDeliveryClient.snapshot.revision)!==rev)throw Error('cambió la revisión');
 mark('Explorar la vivienda: retoma en el mismo punto');await pop.locator('#deliveryWalk').tap();await pop.locator('#walkStart').waitFor({state:'visible'});await pop.waitForTimeout(800);
 await pop.locator('#walkStart').tap();await pop.waitForFunction(()=>document.getElementById('joy')?.style.display==='block');await pop.waitForTimeout(1500);
 const back=await pose(pop);if(Math.hypot(back.x-here.x,back.y-here.y)>5)throw Error('no retoma la posición');
 mark('Salir de la visita');await pop.locator('#deliveryExit').tap();await pop.waitForFunction(()=>FloorPlanDeliveryClient.mode==='gate');await pop.waitForTimeout(1500);
}

async function escritorio({pop,mark}){
 await pop.waitForTimeout(1200);mark('Portada de la visita');
 await pop.click('#deliveryWalk');await pop.locator('#walkStart').waitFor({state:'visible',timeout:60000});await pop.waitForTimeout(1500);
 mark('Cursor libre: «Activar mirada con el ratón»');await pop.mouse.move(900,500,{steps:10});await pop.waitForTimeout(800);
 await pop.click('#walkStart');await pop.waitForFunction(()=>!!document.pointerLockElement);await pop.waitForTimeout(1200);
 mark('Mirada con el ratón y caminar (W)');await pop.mouse.move(700,450);await pop.mouse.move(780,440,{steps:12});
 await pop.keyboard.down('KeyW');await pop.waitForTimeout(1200);await pop.keyboard.up('KeyW');await pop.waitForTimeout(600);
 const p1=JSON.stringify(await pose(pop));
 mark('Esc: pausa y controles');await pop.keyboard.press('Escape');await pop.waitForFunction(()=>!document.pointerLockElement);await pop.waitForTimeout(1500);
 mark('Clic fuera de Reanudar: sigue en pausa');await pop.mouse.click(1100,640);await pop.waitForTimeout(1200);
 if(await pop.evaluate(()=>!!document.pointerLockElement))throw Error('recapturó');
 mark('Ocultar plano / Ver plano al primer clic');const tg=pop.locator('#deliveryMapToggle');await tg.click();await pop.waitForTimeout(1000);await tg.click();await pop.waitForTimeout(1000);
 mark('Reanudar recorrido: mismo encuadre');await pop.click('#walkStart');await pop.waitForFunction(()=>!!document.pointerLockElement);await pop.waitForTimeout(1200);
 if(JSON.stringify(await pose(pop))!==p1)throw Error('reanudar cambió el encuadre');
 await pop.keyboard.press('Escape');await pop.waitForFunction(()=>!document.pointerLockElement);await pop.waitForTimeout(800);
 mark('Salir de la visita');await pop.click('#deliveryExit');await pop.waitForFunction(()=>!document.documentElement.classList.contains('delivery-in-visit'));await pop.waitForTimeout(1500);
}

(async()=>{
 await session('movil-390x844',{viewport:{width:390,height:844},isMobile:true,hasTouch:true},movil);
 await session('escritorio-1440x900',{viewport:{width:1440,height:900}},escritorio);
 fs.writeFileSync(path.join(OUT,'capitulos.json'),JSON.stringify(chapters,null,1)+'\n');console.log('OK');
})().catch(e=>{console.error(e);process.exit(1);});
