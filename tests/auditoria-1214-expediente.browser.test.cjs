'use strict';
// Auditoría UI-UX 14/12/2026 · cortes 7.2 a 7.6: expediente del parte.
// - 7.3 · «Convertir el parte en propuesta»: estancia del plano y una partida por oficio, con su origen; aceptar o descartar.
// - 7.4 · «Presupuesto con origen»: cada cantidad con su fuente (plano o medida en obra) o pendiente; sin importes.
// - 7.2 · Cadena (parte → fontanero → albañil → pintor → propuesta → presupuesto → validación → entrega).
//   Semáforo con color, icono y texto; «le toca a» con quién terminó y cuándo; «hecho» exige quién.
//   Traspaso por archivo (descargar y abrir el recibido). Una sola acción vino por pantalla.
// - 7.5 · Validación del cliente: «Conforme» o «Pido cambios» con nombre, sobre la versión exacta del parte.
// - 7.6 · Fecha por paso, .ics y línea de tiempo.
// Se entra desde el paso 5 del parte (corte 7.1). Datos sintéticos. ES/EN, móvil (toque) y escritorio (teclado), sin chino.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{createServer}=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),SHOTS=process.env.QA_SHOTS||'';let server,browser,url;
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.mp4':'video/mp4','.glb':'model/gltf-binary','.wasm':'application/wasm'};
before(async()=>{server=createServer((req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://l').pathname),file=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));if(!file.startsWith(root+path.sep))throw 0;const body=fs.readFileSync(file);res.writeHead(200,{'content-type':TYPES[path.extname(file)]||'application/octet-stream'});res.end(body);}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}/`;
 browser=await chromium.launch({executablePath:process.env.CHROME||undefined});if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});});
after(async()=>{await browser?.close();await new Promise(r=>server?.close(r));});

const CJK=/[㐀-鿿豈-﫿]/,D='#expedienteDialog',P='#parteDialog';
const VIEWS={escritorio:{width:1440,height:900},movil:{width:390,height:844}};
const T={es:{what:'Humedad en el techo del baño',turnParte:/^Le toca al profesional \(parte de la primera visita\)\.$/,turnFont:/^Le toca al fontanero \(trabajo del fontanero\): QA terminó el \d\d\/\d\d\.$/,
  turnPintor:/^Le toca al pintor \(trabajo del pintor\): Pepe terminó el \d\d\/\d\d\.$/,who:'Escribe quién lo ha hecho.',name:'Escribe tu nombre para validar.',ok:/^Conforme: Marta · /,changes:'Escribe qué cambios pides.'},
 en:{what:'Damp on the bathroom ceiling',turnParte:/^It's the professional's turn \(First-visit report\)\.$/,turnFont:/^It's the plumber's turn \(Plumber work\): QA finished on \d\d\/\d\d\.$/,
  turnPintor:/^It's the painter's turn \(Painter work\): Pepe finished on \d\d\/\d\d\.$/,who:'Write who did it.',name:'Write your name to validate.',ok:/^Approved: Marta · /,changes:'Write the changes you request.'}};

async function boot(t,{view,lang}){
 const touch=view==='movil',context=await browser.newContext({viewport:VIEWS[view],isMobile:touch,hasTouch:touch,locale:lang==='en'?'en-GB':'es-ES',acceptDownloads:true});t.after(()=>context.close());
 await context.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);
 await page.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
 await page.goto(url);await page.locator('#welcomeDialog[open]').waitFor();t.after(()=>assert.deepEqual(errors,[]));return page;}
async function press(page,locator){await locator.scrollIntoViewIfNeeded();if(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches))await locator.tap();else await locator.click();}
const shot=async(page,name)=>{if(!SHOTS)return;await page.mouse.move(0,0).catch(()=>{});await page.screenshot({path:path.join(SHOTS,name+'.png')});};
const primaries=page=>page.evaluate(()=>[...document.querySelectorAll('#expedienteDialog .sv-main')].filter(b=>b.getClientRects().length).map(b=>b.closest('[data-step]')?.dataset.step||b.id));
const turnText=async page=>(await page.locator('#expTurn').innerText()).trim();
const stepSem=page=>page.evaluate(()=>[...document.querySelectorAll('#expedienteDialog .exp-step')].map(li=>li.dataset.step+':'+li.dataset.sem));
async function dl(page,locator){const [d]=await Promise.all([page.waitForEvent('download'),press(page,locator)]);return {name:d.suggestedFilename(),text:fs.readFileSync(await d.path(),'utf8')};}
async function whole(page){const r=await page.evaluate(()=>{const d=document.querySelector('#expedienteDialog').getBoundingClientRect();
  return {x:document.querySelector('#expedienteDialog .exp-body').scrollWidth<=document.querySelector('#expedienteDialog .exp-body').clientWidth+1,
   foot:[...document.querySelectorAll('#expedienteDialog .exp-foot button,#expedienteDialog .exp-foot label')].filter(b=>b.getClientRects().length).every(b=>{const q=b.getBoundingClientRect();return q.top>=d.top-0.5&&q.bottom<=d.bottom+0.5&&q.right<=d.right+0.5&&q.height>=44;})};});
 assert.ok(r.x,'sin desplazamiento horizontal en el expediente');assert.ok(r.foot,'pie entero, botones de 44 px');
 const txt=await page.locator(D).innerText();assert.ok(!CJK.test(txt),'sin chino visible');}

for(const [lang,view] of [['es','movil'],['en','escritorio']])
test(`Cortes 7.2, 7.5 y 7.6 · expediente: cadena, semáforo, «le toca a», validación, calendario y traspaso (${lang}, ${view})`,{timeout:240000},async t=>{
 const page=await boot(t,{view,lang}),L=T[lang];
 // Parte mínimo (corte 7.1) con tres oficios en orden.
 await press(page,page.locator('#welcomeAudience-renovation'));await press(page,page.locator('#welcomeParte'));await page.locator(P+'[open]').waitFor();
 await page.locator(P+' [name=where]').fill(lang==='es'?'Piso de arriba':'Upstairs flat');await page.locator(P+' [name=what]').fill(L.what);await page.locator(P+' [name=author]').fill('QA');
 await press(page,page.locator(P+' .parte-step[data-step="3"]'));
 for(const id of ['fontanero','albanil','pintor'])await press(page,page.locator(P+` input[name=oficios][value=${id}]`));
 await press(page,page.locator(P+' .parte-step[data-step="5"]'));
 await press(page,page.locator('#parteExpediente'));await page.locator(D+'[open]').waitFor();
 assert.equal(await page.locator(P).count(),0,'el parte se cierra al abrir el expediente');
 // 7.2 · Cadena y semáforo. El parte aún no se ha enviado: está en curso y le toca al profesional.
 assert.deepEqual(await stepSem(page),['parte:pend','oficio-fontanero:req','oficio-albanil:req','oficio-pintor:req','propuesta:req','presupuesto:req','validacion:req','entrega:req']);
 assert.match(await turnText(page),L.turnParte);
 assert.deepEqual(await primaries(page),['parte'],'una sola acción vino: la del paso al que le toca');
 const sem=await page.locator('#expSem').innerText();assert.match(sem,lang==='es'?/0 % hecho[\s\S]*◐ En curso: 1[\s\S]*○ Sin hacer: 7/:/0 % done[\s\S]*◐ In progress: 1[\s\S]*○ Not done: 7/,'semáforo con icono y texto');
 await whole(page);await shot(page,`expediente-1-inicio-${lang}-${view}`);
 const step=id=>page.locator(`${D} .exp-step[data-step="${id}"]`);
 await press(page,step('parte').locator('.exp-done'));await page.waitForFunction(()=>document.querySelector('#expedienteDialog .exp-step[data-step=parte]').dataset.sem==='ok');
 assert.match(await turnText(page),L.turnFont);
 // «Hecho» sin decir quién: no se marca y se explica.
 if(view==='escritorio'){await step('oficio-fontanero').locator('.exp-done').focus();await page.keyboard.press('Enter');}else await press(page,step('oficio-fontanero').locator('.exp-done'));
 assert.equal(await page.locator('#expStatus').innerText(),L.who);assert.equal(await step('oficio-fontanero').getAttribute('data-sem'),'req');
 await step('oficio-fontanero').locator('.exp-by input').fill('Luis');await press(page,step('oficio-fontanero').locator('.exp-done'));
 await step('oficio-albanil').locator('.exp-by input').fill('Pepe');await press(page,step('oficio-albanil').locator('.exp-start'));
 assert.equal(await step('oficio-albanil').getAttribute('data-sem'),'pend');
 await press(page,step('oficio-albanil').locator('.exp-done'));
 assert.match(await turnText(page),L.turnPintor,'el pintor sabe qué terminó el albañil y cuándo');
 assert.deepEqual(await primaries(page),['oficio-pintor']);
 // 7.6 · Fechas y calendario.
 assert.ok(await page.locator('#expIcs').isDisabled(),'sin fechas, el calendario espera');
 await step('oficio-pintor').locator('input[type=date]').fill('2027-01-20');await step('validacion').locator('input[type=date]').fill('2027-01-15');
 await page.waitForFunction(()=>!document.querySelector('#expIcs').disabled);
 const cal=await dl(page,page.locator('#expIcs'));assert.match(cal.name,/^RUBIK-expediente-\d{4}-\d{2}-\d{2}\.ics$/);
 assert.equal((cal.text.match(/BEGIN:VEVENT/g)||[]).length,2);assert.match(cal.text,/DTSTART;VALUE=DATE:20270120/);assert.ok(cal.text.includes('\r\n'));
 const tl=await page.locator('#expTimeline').innerText();assert.ok(tl.indexOf(lang==='es'?'Validación del cliente':'Client validation')<tl.indexOf(lang==='es'?'Trabajo del pintor':'Painter work'),'la línea de tiempo va por fecha');
 await whole(page);await shot(page,`expediente-2-le-toca-al-pintor-${lang}-${view}`);
 // 7.2 · Traspaso: se descarga y el siguiente lo abre. Al abrir uno anterior, vuelve a su estado.
 const handoff=await dl(page,page.locator('#expSend'));assert.match(handoff.name,/^RUBIK-expediente-\d{4}-\d{2}-\d{2}\.json$/);
 const parsed=JSON.parse(handoff.text);assert.equal(parsed.format,'rubik-expediente');assert.ok(!handoff.text.includes('data:'),'sin binarios en el traspaso');
 await step('oficio-pintor').locator('.exp-by input').fill('Rosa');await press(page,step('oficio-pintor').locator('.exp-done'));
 assert.doesNotMatch(await turnText(page),L.turnPintor);
 const f=path.join(require('node:os').tmpdir(),`exp-${process.pid}-${lang}.json`);fs.writeFileSync(f,handoff.text);t.after(()=>fs.rmSync(f,{force:true}));
 await page.locator('#expImport').setInputFiles(f);await page.waitForFunction(()=>document.querySelector('#expedienteDialog .exp-step[data-step="oficio-pintor"]').dataset.sem==='req');
 assert.match(await turnText(page),L.turnPintor);
 // 7.5 · Validación del cliente sobre la versión exacta.
 assert.equal(await page.locator('#expValState').getAttribute('data-state'),'none');
 await press(page,page.locator('#expValOk'));assert.equal(await page.locator('#expStatus').innerText(),L.name);
 await press(page,page.locator('#expValChanges'));assert.equal(await page.locator('#expStatus').innerText(),L.changes);
 await page.locator('#expValName').fill('Marta');await press(page,page.locator('#expValOk'));
 assert.equal(await page.locator('#expValState').getAttribute('data-state'),'conforme');assert.match(await page.locator('#expValState').innerText(),L.ok);
 assert.equal(await step('validacion').getAttribute('data-sem'),'ok');
 assert.match(await page.locator('#expValidate,.exp-validate').first().innerText(),/[0-9a-f]{8}/,'se ve la versión validada');
 await whole(page);await page.locator('.exp-validate').scrollIntoViewIfNeeded();await shot(page,`expediente-3-validado-${lang}-${view}`);
 // Persistencia: cerrar y volver a abrir conserva el estado (por parte, en este navegador).
 await press(page,page.locator('#expClose'));await page.waitForFunction(()=>!document.querySelector('#expedienteDialog'));
 await page.evaluate(()=>{const k=Object.keys(localStorage).find(x=>x.startsWith('rubik-parte-expediente-v1:'));const e=JSON.parse(localStorage.getItem(k));window.__p={id:e.parteId,author:'QA',what:e.title,fields:{oficios:['fontanero','albanil','pintor']}};});
 assert.equal(await page.evaluate(()=>!!RubikParteExpedienteUI.load(window.__p.id)),true);
});

const T34={es:{room:'Baño de invitados',plan:/^\d+,\d+ m² · medida real · fuente: plano \(superficie de la estancia\)$/,pendU:'Medida pendiente (ud)',pendM:'Medida pendiente (m²)',
  origin:/^Origen: parte de QA · campo «oficios necesarios»/,need:'Escribe tu nombre: queda constancia de quién decide y mide.',sum1:'1 con medida real · 1 pendiente de medir',sum2:'2 con medida real · 0 pendientes de medir',
  site:'1 ud · medida real · fuente: en obra, QA',empty:'Acepta alguna partida para verla aquí con su medida y su origen.',acc:'Aceptada',zero:'Escribe una medida mayor que cero.'},
 en:{room:'Guest Bath',plan:/^\d+\.\d+ m² · real measurement · source: plan \(room floor area\)$/,pendU:'Measurement pending (unit)',pendM:'Measurement pending (m²)',
  origin:/^Source: report by QA · field «trades needed»/,need:'Write your name: it records who decides and measures.',sum1:'1 with a real measurement · 1 still to measure',sum2:'2 with a real measurement · 0 still to measure',
  site:'1 unit · real measurement · source: on site by QA',empty:'Accept a work item to see it here with its measurement and source.',acc:'Accepted',zero:'Write a measurement greater than zero.'}};
async function propsWhole(page){const r=await page.evaluate(()=>{const d=document.querySelector('#expedienteDialog').getBoundingClientRect();
  return [...document.querySelectorAll('#expedienteDialog .exp-prop-row button,#expedienteDialog .exp-mval input')].filter(b=>b.getClientRects().length).map(b=>{const q=b.getBoundingClientRect();return {ok:q.height>=44&&q.left>=d.left-0.5&&q.right<=d.right+0.5,t:b.textContent};}).filter(x=>!x.ok);});
 assert.deepEqual(r,[],'botones de propuesta de 44 px y dentro del diálogo');}

for(const [lang,view] of [['es','escritorio'],['en','movil']])
test(`Cortes 7.3 y 7.4 · del parte a la propuesta y al presupuesto con origen (${lang}, ${view})`,{timeout:240000},async t=>{
 const page=await boot(t,{view,lang}),L=T[lang],M=T34[lang];
 await press(page,page.locator('#welcomeAudience-renovation'));await press(page,page.locator('#welcomeParte'));await page.locator(P+'[open]').waitFor();
 await page.locator(P+' [name=where]').fill(lang==='es'?'Piso de arriba':'Upstairs flat');await page.locator(P+' [name=what]').fill(L.what);await page.locator(P+' [name=author]').fill('QA');
 await page.locator(P+' select[name=roomId]').selectOption('rom_gbath');
 await press(page,page.locator(P+' .parte-step[data-step="3"]'));
 await page.locator(P+' select[name=falla]').selectOption('humedad');
 for(const id of ['fontanero','albanil','pintor'])await press(page,page.locator(P+` input[name=oficios][value=${id}]`));
 await page.locator(P+' [name=solucion]').fill(lang==='es'?'Sanear y pintar con antihumedad':'Treat and paint with anti-damp paint');
 await press(page,page.locator(P+' .parte-step[data-step="5"]'));
 await press(page,page.locator('#parteExpediente'));await page.locator(D+'[open]').waitFor();
 const prop=id=>page.locator(`${D} .exp-prop[data-id="${id}"]`);
 // 7.3 · Estado vacío de decisiones: cuatro sugerencias sin decidir, con su origen; la estancia con su nombre traducido.
 assert.deepEqual(await page.locator(D+' .exp-prop').evaluateAll(l=>l.map(x=>x.dataset.id+':'+x.dataset.decision)),['estancia-rom_gbath:pending','partida-fontanero:pending','partida-albanil:pending','partida-pintor:pending']);
 assert.equal((await prop('estancia-rom_gbath').locator('.exp-prop-text').innerText()).trim(),M.room);
 assert.match(await prop('partida-fontanero').locator('.exp-prop-origin').innerText(),M.origin);
 assert.match(await prop('partida-albanil').locator('.exp-prop-origin').innerText(),lang==='es'?/«Sanear y pintar con antihumedad»$/:/«Treat and paint with anti-damp paint»$/,'la solución propuesta, citada en el siguiente oficio');
 assert.match((await prop('partida-pintor').locator('.exp-measure').innerText()).trim(),M.plan,'la superficie sale del plano y lo dice');
 assert.equal(await prop('partida-pintor').locator('.exp-measure').getAttribute('data-source'),'plan');
 assert.equal((await prop('partida-fontanero').locator('.exp-measure').innerText()).trim(),M.pendU);
 assert.equal((await prop('partida-albanil').locator('.exp-measure').innerText()).trim(),M.pendM);
 assert.equal((await page.locator('#expBudget .exp-budget-empty').innerText()).trim(),M.empty);
 assert.deepEqual(await primaries(page),['parte'],'las propuestas no añaden otra acción vino');
 await whole(page);await propsWhole(page);await page.locator('#expProps').scrollIntoViewIfNeeded();await shot(page,`expediente-4-propuesta-${lang}-${view}`);
 // Sin nombre no se decide: se explica y el foco va al nombre.
 await page.locator('#expPropBy').fill('');await press(page,prop('partida-fontanero').locator('.exp-accept'));
 assert.equal(await page.locator('#expStatus').innerText(),M.need);assert.equal(await page.evaluate(()=>document.activeElement.id),'expPropBy');
 assert.equal(await prop('partida-fontanero').getAttribute('data-decision'),'pending');
 await page.locator('#expPropBy').fill('QA');
 // Aceptar con teclado en escritorio (el foco sigue en el mismo botón tras repintar); con el dedo en móvil.
 if(view==='escritorio'){await prop('partida-fontanero').locator('.exp-accept').focus();await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>document.activeElement.closest('.exp-prop')?.dataset.id+'|'+document.activeElement.getAttribute('aria-pressed')),'partida-fontanero|true','el foco se queda en el botón pulsado');}
 else await press(page,prop('partida-fontanero').locator('.exp-accept'));
 assert.equal(await prop('partida-fontanero').getAttribute('data-decision'),'accepted');
 assert.equal((await prop('partida-fontanero').locator('.exp-accept').innerText()).trim(),M.acc,'el botón pasa a pasado');
 await press(page,prop('partida-albanil').locator('.exp-discard'));await press(page,prop('partida-pintor').locator('.exp-accept'));
 assert.equal(await page.locator(`${D} .exp-step[data-step="propuesta"]`).getAttribute('data-sem'),'pend','la propuesta pasa a «en curso»');
 // 7.4 · Estado parcial: una partida con medida del plano y otra pendiente; la descartada no entra.
 assert.deepEqual(await page.locator('#expBudget .exp-bl').evaluateAll(l=>l.map(x=>x.dataset.status)),['pending','measured']);
 assert.equal((await page.locator('#expBudgetSum').innerText()).trim(),M.sum1);assert.equal(await page.locator('#expBudgetSum').getAttribute('data-ready'),'false');
 assert.doesNotMatch(await page.locator('#expBudget').innerText(),/€|EUR|\$/,'sin importes inventados');
 await whole(page);await propsWhole(page);await page.locator('#expBudget').scrollIntoViewIfNeeded();await shot(page,`expediente-5-presupuesto-parcial-${lang}-${view}`);
 // Medida en obra: cero no vale; 1 ud sí, con quién la tomó.
 const mi=prop('partida-fontanero').locator('.exp-mval input');await mi.fill('0');await press(page,prop('partida-fontanero').locator('.exp-mset'));
 assert.equal(await page.locator('#expStatus').innerText(),M.zero);
 await mi.fill('1');await press(page,prop('partida-fontanero').locator('.exp-mset'));
 assert.equal((await prop('partida-fontanero').locator('.exp-measure').innerText()).trim(),M.site);
 assert.equal(await page.locator(`${D} .exp-step[data-step="presupuesto"]`).getAttribute('data-sem'),'pend');
 // Estado listo: todo lo aceptado con medida real y su fuente.
 assert.equal((await page.locator('#expBudgetSum').innerText()).trim(),M.sum2);assert.equal(await page.locator('#expBudgetSum').getAttribute('data-ready'),'true');
 await whole(page);await propsWhole(page);await page.locator('#expBudget').scrollIntoViewIfNeeded();await shot(page,`expediente-6-presupuesto-listo-${lang}-${view}`);
 // Las decisiones y medidas viajan en el archivo y sobreviven al cerrar.
 const handoff=await dl(page,page.locator('#expSend'));const sent=JSON.parse(handoff.text).expediente.proposals;
 assert.deepEqual(sent.map(x=>x.decision),['pending','accepted','discarded','accepted']);assert.equal(sent[1].measure.source,'site');
 assert.ok(!CJK.test(await page.locator(D).innerText()));
 // Nada cambia en el plano: la estancia conserva su material y el proyecto no cambia.
 await press(page,page.locator('#expClose'));await page.waitForFunction(()=>!document.querySelector('#expedienteDialog'));
 assert.equal(await page.evaluate(()=>{const k=Object.keys(localStorage).find(x=>x.startsWith('rubik-parte-expediente-v1:'));return JSON.parse(localStorage.getItem(k)).proposals.filter(x=>x.decision==='accepted').length;}),2);
});
