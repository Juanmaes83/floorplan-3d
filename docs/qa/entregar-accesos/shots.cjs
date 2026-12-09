'use strict';
// AE-5 · capturas dirigidas: fichas cambiadas del índice, catálogo nuevo, Home «Todas las herramientas» y detalle abierto desde la Home.
// Uso: node shots.cjs <out> <escritorio|vertical|horizontal> <es|en>   (UX07_ROOT para servir otro árbol)
const R='/home/user/floorplan-3d/tests/';const K=require(R+'ux07/kit.cjs'),three=require(R+'helpers/three-module.cjs');
const fs=require('node:fs'),path=require('node:path');
const out=process.argv[2],dev=process.argv[3]||'escritorio',lang=process.argv[4]||'es';fs.mkdirSync(out,{recursive:true});
const V={escritorio:{width:1440,height:900},vertical:{width:390,height:844},horizontal:{width:844,height:390}}[dev];const touch=dev!=='escritorio';
const name=n=>path.join(out,`${dev}-${lang}-${n}.png`);
(async()=>{const env=await K.start({authority:true});const ctx=await env.browser.newContext({viewport:V,isMobile:touch,hasTouch:touch,deviceScaleFactor:touch?2:1});const p=await ctx.newPage();p.setDefaultTimeout(90000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('https://cdn.jsdelivr.net/**',async r=>{try{await r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:await three(r.request().url(),()=>Promise.reject(Error('x')))});}catch{await r.abort();}});
 await p.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
 await p.goto(env.base);await p.locator('#welcomeCase').waitFor();await p.waitForTimeout(600);
 // Home · Todas las herramientas: grupo Presentar y Ejemplos
 const todas=p.locator('#welcomeDialog .studio-todas').first();
 if(await todas.count()){await todas.scrollIntoViewIfNeeded();await todas.click();await p.locator('#studioTodas[open]').waitFor();await p.waitForTimeout(300);
  for(const cat of ['presentar','ejemplos']){const s=p.locator(`#studioTodas section[data-cat="${cat}"]`);if(await s.count()){await s.scrollIntoViewIfNeeded();await s.screenshot({path:name('home-'+cat)});}}
  await p.keyboard.press('Escape');}
 await p.locator('#welcomeExample').click();await p.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');
 await p.locator('#workArea-deliver').click();await p.locator('#perlaCatToggle').waitFor();await p.waitForTimeout(1500);
 for(const code of ['R1','P12','P11','P5','P7','P10','P4','P13','P8']){const c=p.locator(`#professionalWorkspace .professional-index [data-entrega-code="${code}"]`);if(await c.count()){await c.scrollIntoViewIfNeeded();await p.waitForTimeout(150);await c.screenshot({path:name('ficha-'+code)});}}
 // Detalle de R1 (qué recibe, formato, siguiente paso)
 await p.evaluate(()=>window.FloorPlanPerlaEstado?.openCard('R1'));await p.waitForTimeout(700);
 const panel=p.locator('#professionalWorkspace .mesa .panel');if(await panel.isVisible())await panel.screenshot({path:name('detalle-R1')});
 await p.keyboard.press('Escape');await p.waitForTimeout(300);
 // Catálogo: grupos imágenes y animaciones, y herramientas
 await p.evaluate(()=>FloorPlanProfessionalUI.open('deliver'));await p.waitForTimeout(800);
 await p.locator('#perlaCatToggle').click();await p.waitForSelector('#perlaCatalog .perla-cat-item');await p.waitForTimeout(800);
 for(const id of ['imagenes','fachada','paleta','peliculas','gestos','historia','villa','foto']){const it=p.locator(`#perlaCatalog [data-cat-id="${id}"]`);if(await it.count()){await it.scrollIntoViewIfNeeded();await p.waitForTimeout(250);await it.screenshot({path:name('cat-'+id)});}}
 const txt=await p.evaluate(()=>document.body.innerText);const cjk=/[\u3400-\u9fff]/.test(txt);
 fs.writeFileSync(name('shots').replace('.png','.json'),JSON.stringify({dev,lang,errors,cjk},null,1));
 console.log(dev,lang,'errors',errors.length,'cjk',cjk);await ctx.close();await env.stop();process.exit(0);})().catch(e=>{console.error(e);process.exit(1);});
