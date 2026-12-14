// AE-1…AE-4 · Accesos de Entregar entre superficies (Documento Maestro #339, auditoría de visibilidad en Entregar).
// La MISMA capacidad tiene el mismo estado, la misma acción y el mismo destino en el índice de Entregar, en su catálogo
// («Ver todos los documentos y entregables») y en la Home («Todas las herramientas»). Cada salida dice qué recibe el cliente.
// Recorridos por intención con ratón/teclado (1440×900) y toque (390×844 y 844×390), en ES y EN; nunca chino visible.
// ACCESOS_BASE=<url> repite todo en una Preview publicada (p. ej. la de Vercel del SHA candidato).
'use strict';
const {test,before,after}=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{createServer}=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..');let server,browser,url;
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.mp4':'video/mp4'};
before(async()=>{server=createServer((req,res)=>{try{const u=decodeURIComponent(new URL(req.url,'http://l').pathname),file=path.resolve(root,'.'+(u==='/'?'/index.html':u));if(!file.startsWith(root+path.sep))throw 0;const body=fs.readFileSync(file);res.setHeader('Content-Type',TYPES[path.extname(file)]||'application/octet-stream');res.end(body);}catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}/`;browser=await chromium.launch({executablePath:process.env.CHROME||undefined});});
after(async()=>{await browser?.close();await new Promise(r=>server?.close(r));});

const CJK=/[\u3400-\u9fff\uf900-\ufaff]/;
const L={es:{recibe:/^Tu cliente recibe: |^Tu cliente vive |^Para ti: /,estados:['Listo','Se prepara','Requiere','Ejemplo','En ensayo','Simulación'],
  r1:'Preparar imágenes para el cliente',p12:'Elegir efecto',p11:'Abrir presentación con gestos',p13:'Abrir copia del chalet',facade:'Fachada y acceso',view:'Render por vista',palette:'Crear paleta desde una referencia',clientView:'Ver como cliente'},
 en:{recibe:/^Your client receives: |^Your client gets |^For you: /,estados:['Ready','Prepared on demand','Requires','Example','In trial','Simulation'],
  r1:'Prepare images for the client',p12:'Choose effect',p11:'Open gesture presentation',p13:'Open a copy of the house',facade:'Façade and access',view:'Render by view',palette:'Create a palette from a reference',clientView:'View as client'}};

async function boot(viewport,touch,lang){
 const context=await browser.newContext({viewport,isMobile:touch,hasTouch:touch});const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://cdn.jsdelivr.net/**',r=>r.abort());
 await page.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
 await page.goto(process.env.ACCESOS_BASE||url);await page.locator('#welcomeExample').click();await page.waitForTimeout(900);
 await page.evaluate(()=>FloorPlanProfessionalUI.open('deliver'));await page.waitForFunction(()=>document.querySelector('#professionalWorkspace [data-entrega-code="P13"][data-perla-estado]'));
 return {context,page,errors};}
const cards=page=>page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#professionalWorkspace .professional-index [data-entrega-code]')].map(c=>[c.dataset.entregaCode,{
 group:c.closest('[data-group]')?.dataset.group,title:c.querySelector('h3')?.textContent.trim(),pill:c.dataset.perlaPill,estado:c.dataset.perlaEstado,
 chip:c.querySelector('.perla-estado')?.textContent,chipShown:!!c.querySelector('.perla-estado')?.checkVisibility(),state:c.querySelector('.perla-pill')?.textContent.trim(),
 recibe:c.querySelector('.perla-recibe')?.checkVisibility()?c.querySelector('.perla-recibe').textContent:'',
 go:[...c.querySelectorAll('.perla-go')].filter(b=>b.checkVisibility()).map(b=>({t:b.textContent.trim(),r:b.dataset.route||''}))}])));
async function catalog(page){await page.locator('#perlaCatToggle').click();await page.waitForSelector('#perlaCatalog .perla-cat-item');
 return page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#perlaCatalog .perla-cat-item')].map(i=>[i.dataset.catId,{group:i.closest('[data-cat-group]')?.dataset.catGroup,kind:i.dataset.kind,estado:i.dataset.estado,
  name:i.querySelector('h5').textContent,recibe:i.querySelector('.perla-cat-recibe')?.textContent||'',action:i.querySelector('.perla-cat-action').textContent.trim(),disabled:i.querySelector('.perla-cat-action').disabled,pic:!!i.querySelector('.perla-cat-thumb img')}])));}

for(const lang of ['es','en'])
test(`AE · índice, catálogo y Home dicen lo mismo de cada capacidad (${lang})`,{timeout:240000},async t=>{
 const {context,page,errors}=await boot({width:1440,height:900},false,lang);t.after(()=>context.close());const T=L[lang];
 const ix=await cards(page);
 // AE-1 · accesos: P12 «Elegir efecto», P11 «Abrir presentación con gestos», P13 en herramientas, R1 en el índice con sus dos destinos.
 assert.deepEqual(ix.P12.go.map(g=>g.r),['pelicula-efectos','pelicula-example'],'P12: elegir efecto y, debajo, el ejemplo');assert.equal(ix.P12.go[0].t,T.p12);
 assert.deepEqual(ix.P11.go.map(g=>g.r),['gesture-presentation']);assert.equal(ix.P11.go[0].t,T.p11);
 assert.equal(ix.P13.group,'tools','Villa Linde es un ejemplo de trabajo, no una salida');assert.equal(ix.P13.go[0].r,'villa-linde');assert.equal(ix.P13.go[0].t,T.p13);
 assert.equal(ix.R1.title,T.r1);assert.equal(ix.R1.group,'experience');assert.deepEqual(ix.R1.go.map(g=>g.r),['render-flow','render-facade']);assert.deepEqual(ix.R1.go.map(g=>g.t),[T.view,T.facade]);
 assert.ok(ix.P10.go.some(g=>g.r==='story-layers'),'P10 abre la Historia del cambio');
 // AE-2 · resultado visible: qué recibe el cliente en P5, R1, P10, P4, P7, P12, P11; P5 y P7 enseñan sus varias acciones.
 for(const code of ['P5','R1','P10','P4','P7','P12','P11','P13'])assert.match(ix[code].recibe,T.recibe,code+' dice qué recibe el cliente');
 assert.deepEqual(ix.P5.go.map(g=>g.r),['moodboard','moodboard-palette']);assert.equal(ix.P5.go[1].t,T.palette);
 assert.deepEqual(ix.P7.go.map(g=>g.r).sort(),['client-file','client-link','client-renovation','client-view'].sort());assert.ok(ix.P7.go.some(g=>g.t===T.clientView));
 // Estados comunes: una palabra de un vocabulario cerrado; P11 en ensayo, P12 y P13 ejemplos; P8/P9/T1 sin 3D «Requiere».
 for(const [code,c] of Object.entries(ix))assert.ok(T.estados.includes(c.chip),code+' estado conocido: '+c.chip);
 assert.equal(ix.P11.estado,'trial');assert.equal(ix.P12.estado,'example');assert.equal(ix.P13.estado,'example');
 for(const code of ['P8','P9','T1'])assert.equal(ix[code].estado,'req',code+' sin la vista 3D requiere');
 // El estado no repite su palabra («Requiere · Requiere la vista 3D…»).
 for(const [code,c] of Object.entries(ix))if(c.chipShown)assert.ok(!c.state.toLowerCase().startsWith(c.chip.toLowerCase()),code+' no repite el estado');
 // Catálogo: las capacidades que faltaban, con el MISMO estado que su ficha y su acción real.
 const cat=await catalog(page);const E=await page.evaluate(()=>FloorPlanPerlaEstado.CODE_OF);
 for(const id of ['peliculas','gestos','villa','historia','imagenes','fachada','paleta','foto'])assert.ok(cat[id],'el catálogo lista '+id);
 for(const [id,code] of Object.entries(E))if(cat[id]&&ix[code])assert.equal(cat[id].estado,ix[code].estado,`${id} (catálogo) y ${code} (índice) comparten estado`);
 assert.equal(cat.peliculas.action,T.p12);assert.equal(cat.gestos.action,T.p11);assert.equal(cat.villa.action,T.p13);assert.equal(cat.villa.group,'tools');assert.equal(cat.villa.kind,'acceso');
 assert.equal(cat.fachada.action,lang==='es'?'Preparar fachada':'Prepare façade');assert.equal(cat.paleta.action,T.palette);assert.equal(cat.foto.estado,'simulation');
 for(const id of ['peliculas','gestos','historia','imagenes','fachada','paleta','evolucion','archivo-cliente','enlace','moodboard'])assert.match(cat[id].recibe,T.recibe,id+' dice qué recibe el cliente');
 for(const id of ['peliculas','gestos','villa','historia','imagenes','fachada','paleta'])assert.equal(cat[id].pic,true,id+' con portada real');
 // Home «Todas las herramientas»: películas, gestos, Blueprint, Despiece y Villa Linde con el estado de Entregar y acceso a su ficha.
 const home=await page.evaluate(()=>Object.fromEntries(RubikStudioHero.capacidades().filter(c=>c.id.startsWith('deliver-')).map(c=>[c.id,c])));
 assert.deepEqual(Object.keys(home).sort(),['deliver-blueprint','deliver-exploded','deliver-films','deliver-gestures','deliver-villa']);
 assert.equal(home['deliver-films'].estado,ix.P12.estado);assert.equal(home['deliver-gestures'].estado,ix.P11.estado);assert.equal(home['deliver-villa'].estado,ix.P13.estado);
 assert.equal(home['deliver-villa'].fase,'ejemplos');
 const vis=await page.evaluate(()=>document.body.innerText);assert.ok(!CJK.test(vis),'sin chino visible en '+lang);
 assert.deepEqual(errors,[]);
});

// AE-4 · por intención: desde el catálogo y desde la Home se llega a la misma ficha y a la misma acción real.
for(const [name,viewport,touch] of [['escritorio',{width:1440,height:900},false],['vertical',{width:390,height:844},true],['horizontal',{width:844,height:390},true]])
test(`AE · recorridos por intención · ${name}`,{timeout:300000},async t=>{
 const lang=name==='vertical'?'en':'es';const T=L[lang];
 const {context,page,errors}=await boot(viewport,touch,lang);t.after(()=>context.close());
 const tap=async loc=>{await loc.scrollIntoViewIfNeeded();if(touch)await loc.tap();else await loc.click();};
 // 1. «Quiero enseñar cómo encaja pieza a pieza» → catálogo «Películas del proyecto» → Elegir efecto abre el selector de efectos.
 await page.locator('#perlaCatToggle').click();await page.waitForSelector('#perlaCatalog [data-cat-id="peliculas"]');
 await tap(page.locator('#perlaCatalog [data-cat-id="peliculas"] .perla-cat-action'));
 await page.waitForFunction(()=>[...document.querySelectorAll('dialog[open]')].some(d=>d.checkVisibility()),null,{timeout:15000});
 const fx=await page.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.innerText).join(' '));assert.match(fx,lang==='es'?/Pieza a pieza/:/Piece by piece/,'el selector ofrece Pieza a pieza');
 await page.keyboard.press('Escape');await page.waitForTimeout(500);
 // 2. «Fachada» → índice R1 «Fachada y acceso» abre Render en la parada de fachada.
 await page.evaluate(()=>FloorPlanProfessionalUI.open('deliver'));await page.waitForTimeout(700);
 const fac=page.locator('#professionalWorkspace [data-route="render-facade"]');
 if(touch)await tap(fac);else{await fac.focus();await page.keyboard.press('Enter');}
 await page.waitForFunction(()=>window.RubikRenderFlow?.state?.open,null,{timeout:20000});
 assert.equal(await page.evaluate(()=>!!window.RubikRenderFlow.state.open),true,'Fachada y acceso abre Render');
 await page.keyboard.press('Escape');await page.waitForTimeout(800);
 // 3. «Paleta» → ruta del Material board abre el tablero con «Crear paleta» enfocado.
 await page.evaluate(()=>FloorPlanProfessionalUI.ir('moodboard-palette'));
 await page.waitForFunction(()=>document.activeElement?.id==='paletteOpen',null,{timeout:15000});
 await page.keyboard.press('Escape');await page.waitForTimeout(600);
 // 4. «Chalet de ejemplo» desde la Home → Entregar con la ficha P13 abierta en su detalle (estado y acción).
 await page.evaluate(()=>{const c=RubikStudioHero.capacidades().find(x=>x.id==='deliver-villa');return window.__ae=c;});
 const opened=await page.evaluate(async()=>{const c=window.__ae;const C=RubikStudioHero;
  // misma función que el botón «Abrir» de la Home (abrirAcceso), por la ruta pública: se reproduce con el diálogo real
  C.catalogo(document.body);const row=document.querySelector('#studioTodas [data-cap="deliver-villa"]');row.querySelector('button').click();
  for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,120));const p=document.querySelector('#perlaPanelT');if(p&&p.checkVisibility())return p.textContent;}return '';});
 assert.match(opened,lang==='es'?/chalet de dos plantas/:/two-storey house/,'la Home abre la ficha de Villa Linde en Entregar');
 const sig=await page.evaluate(()=>[...document.querySelectorAll('#professionalWorkspace .panel dt')].map(d=>d.textContent));
 assert.ok(sig.includes(lang==='es'?'Tu cliente recibe':'Your client receives')&&sig.includes(lang==='es'?'Siguiente paso':'Next step'),'el detalle dice qué recibe y el siguiente paso: '+sig.join(','));
 const vis=await page.evaluate(()=>document.body.innerText);assert.ok(!CJK.test(vis),'sin chino visible');
 assert.deepEqual(errors,[]);
});
