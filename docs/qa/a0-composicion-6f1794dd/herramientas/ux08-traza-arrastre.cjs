'use strict';
/* UX-08 · traza del arrastre táctil de «cotas en vivo» (solo prueba; no cambia el producto ni las pruebas).
   Repite los pasos 1–4 de tests/ux08-live-dimensions.browser.test.cjs (cama del ejemplo, zoom 0,12, toque CDP real, un
   movimiento de +14/+6 px cada 60 ms, lectura de cotas y núcleo en el mismo turno) y registra, con el mismo reloj
   (milisegundos de época en Node y en la página):
   - sent: cuándo Node envía cada touchMove y a qué punto, y cuándo responde CDP;
   - received: cada touchmove y pointermove que llega a la página (punto y momento);
   - applied: la posición del mueble justo después de que el editor procesa ese pointermove;
   - drawn: cada vez que cambian las cifras dibujadas (#gSel text[data-mm]);
   - read: la lectura de la prueba (cifras dibujadas y del núcleo) y la posición del mueble en ese momento.
   Uso: node ux08-traza-arrastre.cjs [ancho]x[alto] [salida.json] — con UX08_CPU_THROTTLE=<n> el renderizador va n veces
   más lento (Emulation.setCPUThrottlingRate), para provocar el caso de una máquina cargada. UX08_SYNC=1 sincroniza cada
   lectura con la llegada del pointermove enviado, como hace la prueba corregida. Necesita CHROME o el Chromium de
   Playwright; el servidor estático sirve el directorio de trabajo. */
const fs=require('node:fs/promises'),path=require('node:path'),{createServer}=require('node:http'),{chromium}=require('playwright');
const root=process.cwd(),[vw,vh]=(process.argv[2]||'820x1180').split('x').map(Number),out=process.argv[3]||null;
const THROTTLE=+process.env.UX08_CPU_THROTTLE||1,SYNC=process.env.UX08_SYNC==='1';
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
(async()=>{
 const server=createServer(async(req,res)=>{try{const p=new URL(req.url,'http://local').pathname,file=path.resolve(root,'.'+(p==='/'?'/index.html':decodeURIComponent(p)));if(!file.startsWith(root+path.sep))throw Error('path');
  res.setHeader('Content-Type',TYPES[path.extname(file)]||'application/octet-stream');res.end(await fs.readFile(file));}catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const context=await browser.newContext({viewport:{width:vw,height:vh},isMobile:true,hasTouch:true}),page=await context.newPage();
 await page.route('https://cdn.jsdelivr.net/**',r=>r.abort());
 await page.goto(url);await require(path.join(root,'tests/editor-fixture.cjs'))(page);
 const cdp=await context.newCDPSession(page);
 const id=await page.evaluate(()=>project.objects.find(o=>o.type==='bed'&&FloorPlanLiveDimensions.measure(geometry,getF(o.id)).status==='ok').id);
 await page.evaluate(([fid,s])=>{const f=getF(fid),r=document.querySelector('#plan').getBoundingClientRect();view.s=s;view.x0=f.cx-r.width/2/s;view.y0=f.cy-r.height/2/s;applyView();},[id,0.12]);
 await page.evaluate(fid=>select({kind:'furn',id:fid}),id);await page.waitForTimeout(200);
 // Instrumentación de la página: llegada de eventos (captura) y posición aplicada (después del editor, en burbuja).
 await page.evaluate(fid=>{const now=()=>performance.timeOrigin+performance.now(),T=window.__ux08={received:[],applied:[],drawn:[]};
  addEventListener('touchmove',e=>T.received.push({t:now(),type:'touchmove',x:Math.round(e.touches[0]?.clientX),y:Math.round(e.touches[0]?.clientY)}),{capture:true,passive:true});
  addEventListener('pointermove',e=>T.received.push({t:now(),type:'pointermove',x:Math.round(e.clientX),y:Math.round(e.clientY)}),true);
  addEventListener('pointermove',e=>{const f=getF(fid);T.applied.push({t:now(),x:Math.round(e.clientX),y:Math.round(e.clientY),cx:f.cx,cy:f.cy});});
  const dims=()=>JSON.stringify(Object.fromEntries([...document.querySelectorAll('#gSel [data-live-dims="ok"] text[data-mm]')].map(t=>[t.dataset.side,+t.dataset.mm])));
  let last=dims();new MutationObserver(()=>{const d=dims();if(d!==last){last=d;T.drawn.push({t:now(),dims:JSON.parse(d)});}}).observe(document.querySelector('#gSel'),{subtree:true,childList:true,attributes:true,characterData:true});},id);
 if(THROTTLE>1)await cdp.send('Emulation.setCPUThrottlingRate',{rate:THROTTLE});
 const at=await page.evaluate(fid=>{const f=getF(fid),m=new DOMPoint(f.cx,f.cy).matrixTransform(document.querySelector('#plan').getScreenCTM());return{x:m.x,y:m.y};},id);
 const sent=[],read=[];
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:at.x,y:at.y,id:1}]});
 for(let i=1;i<=4;i++){const p={x:at.x+i*14,y:at.y+i*6},t0=Date.now();
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:p.x,y:p.y,id:1}]});sent.push({step:i,t:t0,acked:Date.now(),x:Math.round(p.x),y:Math.round(p.y)});
  await page.waitForTimeout(60);
  if(SYNC)await page.waitForFunction(([x,y])=>window.__ux08.received.some(r=>r.type==='pointermove'&&Math.abs(r.x-x)<=1&&Math.abs(r.y-y)<=1),[p.x,p.y]);
  read.push({step:i,...await page.evaluate(fid=>({t:performance.timeOrigin+performance.now(),got:Object.fromEntries([...document.querySelectorAll('#gSel [data-live-dims="ok"] text[data-mm]')].map(t=>[t.dataset.side,+t.dataset.mm])),
   want:Object.fromEntries(FloorPlanLiveDimensions.measure(geometry,getF(fid),{prefer:{top:.25}}).sides.map(s=>[s.side,s.mm])),cx:getF(fid).cx,cy:getF(fid).cy}),id)});}
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(300);
 if(THROTTLE>1)await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
 const T=await page.evaluate(()=>window.__ux08),seen=read.map(r=>JSON.stringify(r.got));
 const steps=sent.map(s=>{const r=read.find(x=>x.step===s.step),rec=T.received.find(e=>e.type==='pointermove'&&Math.abs(e.x-s.x)<=1&&Math.abs(e.y-s.y)<=1);
  return{step:s.step,sentAt:0,ackedAfter:s.acked-s.t,pointermoveAfter:rec?Math.round(rec.t-s.t):null,readAfter:Math.round(r.t-s.t),readBeforeEvent:!rec||rec.t>r.t,got:r.got,matchesCore:JSON.stringify(r.got)===JSON.stringify(Object.fromEntries(Object.keys(r.got).map(k=>[k,r.want[k]])))};});
 const result={viewport:`${vw}x${vh}`,throttle:THROTTLE,sync:SYNC,distinctReadings:new Set(seen).size,steps,sent,read,...T};
 console.log(JSON.stringify({viewport:result.viewport,throttle:THROTTLE,sync:SYNC,distinctReadings:result.distinctReadings,steps}));
 if(out)await fs.writeFile(out,JSON.stringify(result,null,1));
 await browser.close();await new Promise(r=>server.close(r));
})().catch(e=>{console.error(e);process.exit(1);});
