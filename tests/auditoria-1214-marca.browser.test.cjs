'use strict';
// Auditoría UI-UX 14/12/2026 · corte 8: la marca se introduce una vez y firma todos los trabajos.
// - La primera marca guardada pasa a ser la predeterminada («Usar en todos mis trabajos» marcado de partida).
// - Un proyecto nuevo sale firmado sin tocar nada; un cambio de teléfono llega a la siguiente entrega.
// - «Sin marca» elegido a propósito se respeta aunque cambie la predeterminada.
// - «Usar en todos mis trabajos» en otra marca la convierte en predeterminada.
// - Gancho de la Home #welcomeBrandHook en ES/EN y en sus dos estados; teclado (escritorio) y toque (móvil); sin chino.
// Datos sintéticos: «Estudio QA», teléfonos de prueba. Nada sale del navegador.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{createServer}=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),SHOTS=process.env.QA_SHOTS||'';let server,browser,url;
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.mp4':'video/mp4','.glb':'model/gltf-binary','.wasm':'application/wasm'};
before(async()=>{server=createServer((req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://l').pathname),file=path.resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));if(!file.startsWith(root+path.sep))throw 0;const body=fs.readFileSync(file);res.writeHead(200,{'content-type':TYPES[path.extname(file)]||'application/octet-stream'});res.end(body);}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}/`;
 browser=await chromium.launch({executablePath:process.env.CHROME||undefined});if(SHOTS)fs.mkdirSync(SHOTS,{recursive:true});});
after(async()=>{await browser?.close();await new Promise(r=>server?.close(r));});

const CJK=/[㐀-鿿豈-﫿]/;
const VIEWS={escritorio:{width:1440,height:900},movil:{width:390,height:844}};
const T={
 es:{hook:'Personaliza tu trabajo y eleva tu marca profesional ante todos tus clientes',empty:'Aún no has configurado tu marca.',setUp:'Configurar mi marca',edit:'Editar mi marca',
  set:n=>`Tu marca: ${n} · firma todos tus trabajos`,badge:'Predeterminada · en todos tus trabajos',useAll:n=>`Usar «${n}» en todos mis trabajos`,editP:n=>`Editar «${n}»`,noBrand:'Este proyecto va sin marca a propósito.'},
 en:{hook:'Personalise your work and raise your professional brand with every client',empty:'You have not set up your brand yet.',setUp:'Set up my brand',edit:'Edit my brand',
  set:n=>`Your brand: ${n} · signs all your projects`,badge:'Default · on all your projects',useAll:n=>`Use «${n}» on all my projects`,editP:n=>`Edit «${n}»`,noBrand:'This project has no brand on purpose.'}};

async function boot(t,{view,lang}){
 const touch=view==='movil',context=await browser.newContext({viewport:VIEWS[view],isMobile:touch,hasTouch:touch,locale:lang==='en'?'en-GB':'es-ES'});t.after(()=>context.close());
 await context.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);page.on('dialog',d=>d.accept());
 await page.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
 await page.goto(url);await page.locator('#welcomeDialog[open]').waitFor();
 t.after(()=>assert.deepEqual(errors,[]));return page;}
async function press(page,locator){await locator.scrollIntoViewIfNeeded();if(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches))await locator.tap();else await locator.click();}
const shot=async(page,name)=>{if(SHOTS)await page.screenshot({path:path.join(SHOTS,name+'.png')});};
const noCjk=async(page,sel)=>{const txt=await page.locator(sel).evaluate(n=>n.innerText);assert.ok(!CJK.test(txt),'sin chino visible en '+sel+': '+txt.match(CJK));};
const snap=page=>page.evaluate(()=>{const s=FloorPlanBrandUI.snapshot();return s?{name:s.profile.name,phone:s.profile.phone}:null;});
async function saveBrand(page,{name,phone}){await page.locator('#brand-name').fill(name);if(phone!==undefined)await page.locator('#brand-phone').fill(phone);await press(page,page.locator('#brandSave'));
 await page.waitForFunction(n=>FloorPlanBrand.readProfiles(FloorPlanBrandUI.store).profiles.some(p=>p.name===n),name);}
async function closeBrand(page){await press(page,page.locator('#brandClose'));await page.waitForFunction(()=>!document.getElementById('brandDialog').open);}

for(const [lang,view] of [['es','escritorio'],['en','movil'],['es','movil'],['en','escritorio']])
test(`Corte 8 · una marca, todos los trabajos: Home, predeterminada, proyecto nuevo firmado, teléfono, «Sin marca» y cambio de predeterminada (${lang}, ${view})`,{timeout:180000},async t=>{
 const page=await boot(t,{view,lang}),L=T[lang],hook=page.locator('#welcomeBrandHook'),open=page.locator('#welcomeBrandHookOpen');
 // 1 · Home sin marca: el gancho lo dice y ofrece configurarla.
 assert.equal(await hook.getAttribute('data-state'),'empty');
 assert.equal((await page.locator('#welcomeBrandHookTitle').innerText()).trim(),L.hook);
 assert.equal((await page.locator('#welcomeBrandHookState').innerText()).trim(),L.empty);
 assert.equal((await open.innerText()).trim(),L.setUp);
 await noCjk(page,'#welcomeBrandHook');await hook.scrollIntoViewIfNeeded();await shot(page,`marca-home-vacia-${lang}-${view}`);
 // Teclado en escritorio (foco + Intro), toque en móvil.
 if(view==='escritorio'){await open.focus();assert.equal(await open.evaluate(n=>n===document.activeElement),true);await page.keyboard.press('Enter');}else await press(page,open);
 await page.locator('#brandDialog[open]').waitFor();
 // 2 · La primera marca sale marcada para todos los trabajos y queda como predeterminada.
 assert.equal(await page.locator('#brandEverywhere').isChecked(),true,'la primera marca firma todo de partida');
 await saveBrand(page,{name:'Estudio QA',phone:'600 000 001'});
 await page.locator('#brandDialog .brand-default-badge').filter({hasText:L.badge}).waitFor();
 await noCjk(page,'#brandDialog');await shot(page,`marca-dialogo-predeterminada-${lang}-${view}`);

 await closeBrand(page);
 // 3 · El gancho cambia de estado con el evento, sin recargar.
 await page.waitForFunction(()=>document.getElementById('welcomeBrandHook').dataset.state==='set');
 assert.equal((await page.locator('#welcomeBrandHookState').innerText()).trim(),L.set('Estudio QA'));
 assert.equal((await open.innerText()).trim(),L.edit);
 await hook.scrollIntoViewIfNeeded();await shot(page,`marca-home-configurada-${lang}-${view}`);
 // 4 · Un proyecto nuevo sale firmado sin tocar nada.
 await press(page,page.locator('#welcomeExample'));await page.waitForFunction(()=>FloorPlanApp.entryId&&!document.getElementById('welcomeDialog').open);
 assert.deepEqual(await snap(page),{name:'Estudio QA',phone:'600 000 001'},'el proyecto nuevo sigue a la predeterminada');
 // 5 · Un cambio de teléfono llega a la siguiente entrega.
 await page.evaluate(()=>FloorPlanBrandUI.open());await page.locator('#brandDialog[open]').waitFor();
 await press(page,page.getByRole('button',{name:L.editP('Estudio QA'),exact:true}));
 await page.locator('#brand-phone').fill('600 000 002');await press(page,page.locator('#brandSave'));
 await page.waitForFunction(()=>FloorPlanBrandUI.snapshot()?.profile.phone==='600 000 002');
 // 6 · Una segunda marca no cambia la predeterminada salvo que se pida.
 await press(page,page.locator('#brandNew'));assert.equal(await page.locator('#brand-name').inputValue(),'','formulario de marca nueva');
 assert.equal(await page.locator('#brandEverywhere').isChecked(),false,'con una predeterminada, la nueva marca no se impone sola');
 await saveBrand(page,{name:'Estudio Dos',phone:'600 000 003'});
 assert.equal((await snap(page)).name,'Estudio QA');
 await closeBrand(page);
 // 7 · «Sin marca» explícito en este proyecto (Mi estudio → Firmar con) se respeta.
 await page.evaluate(()=>FloorPlanProfessionalUI.open('studio'));const sign=page.locator('#professionalWorkspace .brand-select').first();await sign.waitFor();
 await sign.selectOption('');await page.waitForFunction(()=>FloorPlanBrandUI.snapshot()===null);
 assert.equal((await page.locator('#professionalWorkspace .brand-sign-note').first().innerText()).trim(),L.noBrand);
 await noCjk(page,'#professionalWorkspace');await shot(page,`marca-sin-marca-${lang}-${view}`);
 // 8 · «Usar en todos mis trabajos» en la segunda marca: firma los proyectos que siguen a la predeterminada, no el «Sin marca».
 await page.evaluate(()=>FloorPlanBrandUI.open());await page.locator('#brandDialog[open]').waitFor();
 await press(page,page.getByRole('button',{name:L.useAll('Estudio Dos'),exact:true}));
 await page.locator('#brandDialog [data-default=true] strong').filter({hasText:'Estudio Dos'}).waitFor();
 assert.equal(await snap(page),null,'«Sin marca» elegido a propósito no cambia con la predeterminada');
 assert.equal(await page.evaluate(()=>FloorPlanBrand.delivery(FloorPlanBrandUI.store,'qa-otro-proyecto').profileId),
  await page.evaluate(()=>FloorPlanBrand.readProfiles(FloorPlanBrandUI.store).profiles.find(p=>p.name==='Estudio Dos').id),'otro proyecto sigue a la nueva predeterminada');
 // Ningún botón de la lista de marcas se sale del diálogo (en móvil, «Editar» quedaba cortado).
 assert.deepEqual(await page.evaluate(()=>{const d=document.getElementById('brandDialog').getBoundingClientRect();return [...document.querySelectorAll('#brandDialog .brand-item .btn')].filter(b=>{const q=b.getBoundingClientRect();return q.right>d.right+0.5||q.left<d.left-0.5;}).map(b=>b.textContent);}),[],'botones de la lista dentro del diálogo');
 await page.locator('#brandDialog .brand-list').scrollIntoViewIfNeeded();await shot(page,`marca-cambio-predeterminada-${lang}-${view}`);await closeBrand(page);
 // 9 · Volver a la predeterminada desde el selector deja el proyecto siguiéndola.
 await sign.selectOption({label:'Estudio Dos'});await page.waitForFunction(()=>FloorPlanBrandUI.snapshot()?.profile.name==='Estudio Dos');
 assert.equal(await page.evaluate(()=>FloorPlanBrand.delivery(FloorPlanBrandUI.store,FloorPlanApp.entryId).source),'default');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'sin desplazamiento horizontal');
});
