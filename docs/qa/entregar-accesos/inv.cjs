'use strict';
// AE-0/AE-4 · Inventario de Entregar por superficie: índice de fichas, catálogo «Todos los documentos y entregables»,
// D5 (catálogo E3) y «Todas las herramientas de RUBIK» de la Home. Escribe <out>/<dev>-<lang>.json y capturas.
// Uso: node inv.cjs <out> <escritorio|vertical|horizontal> <es|en>   (UX07_ROOT para servir otro árbol)
const R='/home/user/floorplan-3d/tests/';const K=require(R+'ux07/kit.cjs'),three=require(R+'helpers/three-module.cjs');
const fs=require('node:fs'),path=require('node:path');
const out=process.argv[2],dev=process.argv[3]||'escritorio',lang=process.argv[4]||'es';fs.mkdirSync(out,{recursive:true});
const V={escritorio:{width:1440,height:900},vertical:{width:390,height:844},horizontal:{width:844,height:390}}[dev];const touch=dev!=='escritorio';
const shot=(p,name,opt={})=>p.screenshot({path:path.join(out,`${dev}-${lang}-${name}.png`),...opt});
(async()=>{const env=await K.start({authority:true});const ctx=await env.browser.newContext({viewport:V,isMobile:touch,hasTouch:touch});const p=await ctx.newPage();p.setDefaultTimeout(90000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('https://cdn.jsdelivr.net/**',async r=>{try{await r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:await three(r.request().url(),()=>Promise.reject(Error('x')))});}catch{await r.abort();}});
 await p.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
 await p.goto(env.base);await p.locator('#welcomeCase').waitFor();await p.waitForTimeout(600);
 const res={dev,lang,errors};
 // Home: «Todas las herramientas de RUBIK»
 await shot(p,'home');
 const todas=p.locator('#welcomeDialog .studio-todas').first();
 if(await todas.count()){await todas.scrollIntoViewIfNeeded();await todas.click();await p.locator('#studioTodas[open]').waitFor();await p.waitForTimeout(300);
  res.home=await p.evaluate(()=>[...document.querySelectorAll('#studioTodas .studio-todas-item')].map(r=>({id:r.dataset.cap,cat:r.closest('section')?.dataset.cat,name:r.querySelector('b')?.textContent.trim(),state:r.querySelector('.studio-chip')?.textContent.trim(),action:r.querySelector('button')?.textContent.trim()||r.querySelector('.studio-todas-sin')?.textContent.trim()})));
  await shot(p,'home-todas');await p.keyboard.press('Escape');}
 res.homeDeliverables=await p.evaluate(()=>[...document.querySelectorAll('#welcomeDeliverables .deliverable')].map(d=>({code:d.dataset.entregaCode,name:d.querySelector('h3,h4,strong')?.textContent.trim(),action:[...d.querySelectorAll('button')].map(b=>b.textContent.trim()).join(' | ')})));
 // Editor de ejemplo → Entregar
 await p.locator('#welcomeExample').click();await p.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');
 await p.locator('#workArea-deliver').click();await p.locator('#perlaCatToggle').waitFor();await p.waitForTimeout(1500);
 await shot(p,'entregar');
 res.index=await p.evaluate(()=>[...document.querySelectorAll('#professionalWorkspace .professional-index [data-entrega-code]')].map(c=>{const vis=b=>b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden';
  const go=[...c.querySelectorAll('button')].find(b=>b.classList.contains('perla-go')&&vis(b));
  return {code:c.dataset.entregaCode,module:c.dataset.module,group:c.closest('[data-group]')?.dataset.group,title:c.querySelector('h3')?.textContent.trim(),pill:c.querySelector('.perla-pill')?.textContent.trim(),tone:c.dataset.perlaPill,desc:c.querySelector('.perla-desc')?.textContent.trim(),
   primary:go?.textContent.trim()||null,primaryRoute:go?.dataset.route||null,actions:[...c.querySelectorAll('button[data-route]')].map(b=>b.textContent.trim()+' →'+b.dataset.route)};}));
 res.outsideIndex=await p.evaluate(()=>[...document.querySelectorAll('#professionalWorkspace .professional-card')].filter(c=>!c.closest('.professional-index')&&c.getClientRects().length).map(c=>({module:c.dataset.module,title:c.querySelector('h3')?.textContent.trim(),actions:[...c.querySelectorAll('button')].map(b=>b.textContent.trim()).slice(0,6)})));
 // Índice completo (página entera del área con scroll)
 await p.evaluate(()=>{const w=document.getElementById('professionalWorkspace');w.querySelector('.professional-index')?.scrollIntoView({block:'start'});});await p.waitForTimeout(400);await shot(p,'indice');
 // Catálogo
 const toggle=p.locator('#perlaCatToggle');if(touch)await toggle.tap();else await toggle.click();await p.locator('#perlaCatalog .perla-cat-body').waitFor();await p.waitForTimeout(500);
 res.catalogCount=await p.locator('#perlaCatalog .perla-cat-count').textContent();
 res.catalog=await p.evaluate(()=>[...document.querySelectorAll('#perlaCatalog .perla-cat-item')].map(it=>({id:it.dataset.catId,kind:it.dataset.kind,group:it.closest('.perla-cat-group')?.dataset.catGroup,name:it.querySelector('h5')?.textContent.trim(),state:it.querySelector('.perla-pill')?.textContent.trim(),tone:it.dataset.sem,
  format:it.querySelector('.perla-cat-format')?.textContent.trim(),req:it.querySelector('.perla-cat-req')?.textContent.trim()||null,need:it.querySelector('.perla-cat-need')?.textContent.trim()||null,action:it.querySelector('.perla-cat-action')?.textContent.trim(),disabled:it.querySelector('.perla-cat-action')?.disabled})));
 await p.locator('#perlaCatalog').evaluate(n=>n.scrollIntoView({block:'start'}));await p.waitForTimeout(300);await shot(p,'catalogo');
 // D5 (catálogo E3, sin abrir el diálogo)
 res.d5=await p.evaluate(()=>{try{return (window.RubikE3Entregables?.catalogo?.()||[]).map(i=>({id:i.id,name:typeof i.nombre==='string'?i.nombre:JSON.stringify(i.nombre||i.titulo||''),available:!!i.disponible}));}catch(e){return {error:e.message};}});
 fs.writeFileSync(path.join(out,`${dev}-${lang}.json`),JSON.stringify(res,null,1));
 console.log(dev,lang,'index',res.index.length,'catalog',res.catalog.length,'home',res.home?.length,'d5',Array.isArray(res.d5)?res.d5.length:res.d5,'errors',errors.length);
 await ctx.close();await env.stop();})().catch(e=>{console.error(e);process.exit(1);});
