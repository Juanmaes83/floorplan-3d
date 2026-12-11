'use strict';
// Mide la barra superior de BP-DP abierta desde Entregar (proyecto de ejemplo). uso: node medir-barra.cjs <raíz del repo> [salida-capturas]
const fs=require('fs'),path=require('path'),{createServer}=require('http'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]),shots=process.argv[3];
const T={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.html':'text/html','.wasm':'application/wasm','.glb':'model/gltf-binary','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'};
(async()=>{const srv=createServer((q,r)=>{try{const p=new URL(q.url,'http://l').pathname,f=path.join(root,p==='/'?'index.html':p);const d=fs.readFileSync(f);r.setHeader('Content-Type',T[path.extname(f)]||'application/octet-stream');r.end(d);}catch{r.statusCode=404;r.end();}});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${srv.address().port}/`;
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--enable-unsafe-swiftshader']});
for(const vp of [{w:390,h:844,t:1},{w:844,h:390,t:1},{w:820,h:1180,t:1},{w:1440,h:900,t:0}])for(const mod of ['blueprint','despiece']){
 const c=await b.newContext({viewport:{width:vp.w,height:vp.h},isMobile:!!vp.t,hasTouch:!!vp.t,reducedMotion:'reduce'});const p=await c.newPage();
 await p.goto(url+'?bpdp=blueprint,despiece');await p.waitForFunction(()=>window.FloorPlanApp&&document.getElementById('welcomeExample')&&window.BpdpEntregar);
 await p.evaluate(()=>document.getElementById('welcomeExample').click());await p.waitForFunction(()=>!document.querySelector('#welcomeDialog[open]'));
 await p.evaluate(()=>document.querySelector('button[data-view="3d"]').click());await p.waitForFunction(()=>{const m=View3D.lifecycleMetrics;return document.getElementById("stage")?.classList.contains("is3d")&&m&&!m.animating&&!m.flying&&!m.pendingAssets;},null,{timeout:240000});await p.evaluate(m=>{BpdpEntregar.abrir(m).catch(e=>{window.__bpdpErr=String(e);});},mod);await p.waitForFunction(()=>!!window.BPDP?.studio,null,{timeout:240000});await p.waitForTimeout(800);
 const out=async()=>p.evaluate(()=>{const top=document.querySelector('.bpdp-host .top')||document.querySelector('.top');const vw=innerWidth,vh=innerHeight;
  const kids=[...top.children].map(e=>{const r=e.getBoundingClientRect();return {k:(e.dataset?.a||e.className||e.tagName).toString().slice(0,14),x:Math.round(r.left),r:Math.round(r.right),y:Math.round(r.top),w:Math.round(r.width)};});
  const btn=a=>{const e=top.querySelector(`[data-a="${a}"]`);if(!e)return null;const r=e.getBoundingClientRect();const cx=r.left+r.width/2,cy=r.top+r.height/2;const inv=r.left>=0&&r.right<=vw&&r.top>=0&&r.bottom<=vh;const hit=inv&&(document.elementFromPoint(cx,cy)===e||e.contains(document.elementFromPoint(cx,cy)));return {inv,hit};};
  const host=top.parentElement;return {vw,vh,topH:getComputedStyle(host).getPropertyValue('--top-h'),dockH:getComputedStyle(host).getPropertyValue('--dock-h'),kids,back:btn('back'),video:btn('video'),sheet:btn('sheet'),layers:btn('layers')};});
 const a=await out();await p.evaluate(()=>{const t=document.querySelector('.bpdp-host .top')||document.querySelector('.top');t.querySelector('[data-a="layers"]').click();});await p.waitForTimeout(400);const d=await out();
 const drawer=await p.evaluate(()=>{const e=document.querySelector('.bpdp-host .drawer')||document.querySelector('.drawer');const r=e.getBoundingClientRect(),bd=e.querySelector('.body')?.getBoundingClientRect();return {t:Math.round(r.top),b:Math.round(r.bottom),bodyH:bd?Math.round(bd.height):null,rows:e.querySelectorAll('[data-layer]').length};});
 if(shots){fs.mkdirSync(shots,{recursive:true});await p.screenshot({path:path.join(shots,`${mod}-${vp.w}x${vp.h}-capas.png`)});}
 console.log(`${mod} ${vp.w}x${vp.h} top-h ${a.topH} dock-h ${a.dockH} | cerrado volver ${JSON.stringify(a.back)} video ${JSON.stringify(a.video)} lamina ${JSON.stringify(a.sheet)} | capas abiertas volver ${JSON.stringify(d.back)} video ${JSON.stringify(d.video)} lamina ${JSON.stringify(d.sheet)} | cajon ${JSON.stringify(drawer)}`);
 console.log('   ',a.kids.map(k=>`${k.k}[${k.x}-${k.r}@${k.y}]`).join(' '));
 await c.close();}
await b.close();srv.close();})();
