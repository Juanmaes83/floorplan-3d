/* QA-01: recorrido real: en chino se crea una copia/proyecto y estancias, después se cambia a español y se busca chino visible (incluidas opciones de select). */
const kit=require('../../tests/ux07/kit.cjs');(async()=>{const env=await kit.start();const c=await env.browser.newContext({viewport:{width:1440,height:900}});const p=await c.newPage();p.on('pageerror',e=>console.log('PE',e.message));p.on('dialog',d=>{console.log('DLG',d.message().slice(0,80));d.accept()});
await p.addInitScript(()=>{if(!localStorage.getItem('rubik-sota-floorplan-lang'))localStorage.setItem('rubik-sota-floorplan-lang','zh')});await p.goto(env.base);await p.click('#welcomeExample');await p.waitForTimeout(2500);
const copy=await p.evaluate(()=>{const b=document.querySelector('.perla-copy');b?.click();return b?.innerText});await p.waitForTimeout(2500);
const st=()=>p.evaluate(()=>({lang:LANG,name:FloorPlanApp.project.name,mats:FloorPlanApp.project.materials.filter(m=>/[\u3400-\u9fff]/.test(m.name)).map(m=>m.category+':'+m.name),lib:Object.keys(localStorage)}));
console.log('copia:',copy,JSON.stringify(await st()));
/* pared con acabado de la biblioteca, en chino */
console.log('superficies',await p.evaluate(()=>Object.keys(window.FloorPlanSurfaces||window.FloorPlanSurfaceCatalog||{}).join()));
await p.evaluate(()=>setLang('es'));await p.waitForTimeout(1500);
const scan=l=>p.evaluate(()=>{const cjk=/[\u3400-\u9fff]/,o=[];for(const e of document.querySelectorAll('body *')){if(['SCRIPT','STYLE','TEMPLATE'].includes(e.tagName))continue;const vis=e.tagName==='OPTION'?e.closest('select')?.checkVisibility():e.checkVisibility();if(!vis)continue;for(const n of e.childNodes)if(n.nodeType===3&&cjk.test(n.data))o.push((e.id||e.className?.baseVal||e.className||e.parentElement?.id||e.tagName)+': '+n.data.trim().slice(0,50));for(const a of ['aria-label','title','placeholder'])if(cjk.test(e.getAttribute(a)||''))o.push(a+'@'+(e.id||e.className)+': '+e.getAttribute(a).slice(0,60));if('value' in e&&cjk.test(String(e.value||''))&&e.tagName!=='OPTION'&&e.tagName!=='SELECT')o.push('valor@'+(e.id||e.name)+': '+e.value.slice(0,40));}return [...new Set(o)];}).then(r=>console.log(l,JSON.stringify(r)));
await scan('diseñar es');await p.evaluate(()=>document.querySelectorAll('#panel details, details').forEach(d=>d.open=true));await scan('detalles abiertos');
await p.evaluate(()=>document.querySelector('#projectsBtn')?.click());await p.waitForTimeout(700);await scan('proyectos');await p.keyboard.press('Escape');
for(const a of ['studio','analyze','budget','deliver']){await p.evaluate(a=>document.getElementById('workArea-'+a).click(),a);await p.waitForTimeout(900);await scan(a);}
await p.evaluate(()=>document.querySelector('#welcomeBtn')?.click());await p.waitForTimeout(1200);await scan('inicio');
await p.reload();await p.waitForTimeout(2500);await scan('recarga');
await p.evaluate(()=>window.FloorPlanLevels?.open?.()||document.querySelector('#levelsBtn')?.click());await p.waitForTimeout(500);await scan('plantas');
await env.stop();})().catch(e=>{console.error(e);process.exit(1)});
