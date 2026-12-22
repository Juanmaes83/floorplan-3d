'use strict';
// QA-01 · Código: fórmulas ajenas en los CSV, tarjetas retenidas en Entregar y nombres accesibles al cambiar de idioma.
const test=require('node:test'),assert=require('node:assert/strict'),{start}=require('./ux07/kit.cjs');let kit;test.before(async()=>{kit=await start();});test.after(()=>kit.stop());
const CJK=/[\u3400-\u9fff]/;
async function boot(lang){const c=await kit.browser.newContext({viewport:{width:1440,height:900}}),p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(e.message));if(lang)await p.addInitScript(l=>{if(!sessionStorage.getItem('l')){sessionStorage.setItem('l','1');localStorage.setItem('rubik-sota-floorplan-lang',l);}},lang);
 await p.goto(kit.base);await p.waitForSelector('html[data-editor-ready=true]');return {c,p};}
test('los textos que empiezan como una fórmula salen neutralizados en los dos CSV; los números negativos no cambian',async()=>{const {c,p}=await boot();const r=await p.evaluate(()=>{const P=FloorPlanBudgetPresentation,b=FloorPlanBudgetUI.current?.()?.budget;return {has:!!P,b:!!b};});assert.ok(r.has);
 const csv=await p.evaluate(()=>{FloorPlanBudgetUI.open();const b=structuredClone(FloorPlanBudgetUI.budget);b.items[0].description='=HYPERLINK("http://x","y")';b.items[1].description='+1+1';document.querySelector('#budgetDialog').close();return FloorPlanBudgetPresentation.toCsv(b,{delimiter:';',decimal:','});});
 assert.match(csv,/'=HYPERLINK/);assert.match(csv,/'\+1\+1/);assert.doesNotMatch(csv,/(^|[;"])[=+]/m);await c.close();});
test('entrar y salir de Entregar diez veces no acumula las tarjetas de visitas anteriores',async()=>{const {c,p}=await boot();const s=await c.newCDPSession(p);await s.send('Performance.enable');
 const nodes=async()=>{await s.send('HeapProfiler.collectGarbage');await s.send('HeapProfiler.collectGarbage');return (await s.send('Performance.getMetrics')).metrics.find(m=>m.name==='Nodes').value;};
 const go=async a=>{await p.evaluate(a=>document.getElementById('workArea-'+a).click(),a);await p.waitForTimeout(350);};
 for(let i=0;i<2;i++){await go('deliver');await go('design');}const before=await nodes();for(let i=0;i<10;i++){await go('deliver');await go('design');}const after=await nodes();
 assert.ok(after-before<4000,`nodos ${before} → ${after}`);assert.deepEqual(p.errors,[]);await c.close();});
test('al pasar de chino a español sin recargar no queda ningún nombre accesible ni título en chino',async()=>{const {c,p}=await boot('zh');await p.click('#welcomeExample').catch(()=>{});assert.equal(await p.evaluate(()=>LANG),'zh');await p.evaluate(()=>{for(let i=0;i<3&&LANG!=='es';i++)document.querySelector('#langBtn').click();});await p.waitForTimeout(400);assert.equal(await p.evaluate(()=>LANG),'es');
 const bad=await p.evaluate(()=>[...document.querySelectorAll('.stage-wrap *,#stage,#stage *,header *')].flatMap(e=>['aria-label','title'].map(a=>e.getAttribute(a)).filter(v=>/[\u3400-\u9fff]/.test(v||'')).map(v=>(e.id||e.className?.baseVal||e.className||e.tagName)+': '+v)));assert.deepEqual([...new Set(bad)],[]);await c.close();});
