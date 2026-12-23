'use strict';
// H-08 del examen Casa Almendro: con una red lenta la página se enseña antes de traducirse. El HTML de partida tiene que
// estar ya en español; el chino viaja en data-zh y solo aparece si se elige ese idioma.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{start}=require('./ux07/kit.cjs');
const CJK=/[㐀-鿿豈-﫿]/;let kit;test.before(async()=>{kit=await start();});test.after(()=>kit.stop());
test('el HTML de partida no lleva chino fuera de data-zh',()=>{const s=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
 const body=s.slice(s.indexOf('<body>')).replace(/<script\b[\s\S]*?<\/script>/g,'').replace(/<style\b[\s\S]*?<\/style>/g,'').replace(/<!--[\s\S]*?-->/g,'').replace(/\sdata-zh[\w-]*="[^"]*"/g,'');
 assert.deepEqual(body.split('\n').filter(l=>CJK.test(l)).map(l=>l.trim().slice(0,120)),[]);});
for(const width of [1440,390])test(`red lenta: ni un carácter chino a la vista mientras carga (${width} px)`,async()=>{
 const c=await kit.browser.newContext({viewport:{width,height:844}}),p=await c.newPage();let release;const gate=new Promise(r=>release=r);
 await p.route('**/js/project-schema.js*',async r=>{await gate;await r.continue();});
 await p.goto(kit.base,{waitUntil:'commit'});await p.waitForFunction(()=>document.body&&document.querySelector('#uploadPlanBtn')&&getComputedStyle(document.querySelector('#uploadPlanBtn')).visibility==='visible',null,{timeout:15000});
 const seen=await p.evaluate(()=>({text:document.body.innerText,titles:[...document.querySelectorAll('[title]')].map(e=>e.title).join('\n'),ready:document.documentElement.classList.contains('lang-ready')}));
 assert.equal(seen.ready,false,'se mira antes de traducir');assert.ok(seen.text.length>50);assert.doesNotMatch(seen.text,CJK);assert.doesNotMatch(seen.titles,CJK);
 release();await p.waitForSelector('html[data-editor-ready=true]');await c.close();});
test('el chino sigue disponible y los tres idiomas vuelven a su texto',async()=>{const c=await kit.browser.newContext(),p=await c.newPage();await p.goto(kit.base);await p.waitForSelector('html[data-editor-ready=true]');
 const read=()=>p.evaluate(()=>['[data-tool="select"]','#legalLink','#zoomIn'].map(s=>{const e=document.querySelector(s);return s==='#zoomIn'?e.title:e.textContent;}));
 const es=await read();assert.deepEqual(es,['Seleccionar','Legal y uso',es[2]]);assert.doesNotMatch(es[2],CJK);
 await p.evaluate(()=>setLang('zh'));const zh=await read();assert.ok(zh.every(t=>CJK.test(t)),zh.join());await p.evaluate(()=>setLang('en'));assert.deepEqual((await read()).slice(0,2),['Select','Legal & use']);
 await p.evaluate(()=>setLang('es'));assert.deepEqual(await read(),es);await c.close();});
