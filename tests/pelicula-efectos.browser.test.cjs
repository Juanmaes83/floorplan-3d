// «Tu proyecto cobra vida» · Entregar → Vídeo junto a P1. Home solo muestra ejemplos con vídeo y portada publicados.
// Escritorio y móvil, ES y EN: orden, selector (ratón y teclado), requisitos sobre el proyecto real, previa ligera del guion,
// estimación honesta, confirmar/cancelar sin iniciar nada, sin desbordes y sin chino visible.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{createServer}=require('node:http'),{chromium}=require('playwright');
const {accion}=require('./helpers-perla-entregar.cjs');
const root=path.resolve(__dirname,'..');let server,browser,url;
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.mp4':'video/mp4','.glb':'model/gltf-binary','.wasm':'application/wasm'};
const CJK=/[㐀-鿿豈-﫿]/;
before(async()=>{server=createServer(async(req,res)=>{try{const p=decodeURIComponent(new URL(req.url,'http://l').pathname),f=path.resolve(root,'.'+(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))throw 0;res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');res.end(await fs.readFile(f));}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}/`;
 browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});});
after(async()=>{await browser?.close();await new Promise(r=>server.close(r));});
for(const vp of [{width:1440,height:900,tag:'escritorio'},{width:390,height:844,tag:'movil'}])for(const lang of ['es','en'])
test(`Home y Entregar · ${vp.tag} · ${lang}`,{timeout:180000},async t=>{
 const ctx=await browser.newContext({viewport:{width:vp.width,height:vp.height},isMobile:vp.width<1100,hasTouch:vp.width<1100});t.after(()=>ctx.close());
 const page=await ctx.newPage(),errors=[];page.setDefaultTimeout(30000);page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=r.request().url();return u.startsWith(url)||u.startsWith('blob:')||u.startsWith('data:')?r.continue():r.abort();});
 await page.addInitScript(l=>{try{localStorage.setItem('rubik-sota-floorplan-lang',l);}catch{}},lang);
 await page.goto(url);
 if(lang==='en')await page.evaluate(()=>window.setLang?.('en'));
 await page.waitForFunction(()=>window.RubikPeliculaEfectos);
 assert.equal(await page.locator('#peliculaEfectosHome').count(),0,'Home espera a que se publique un caso con vídeo y portada');
 await page.locator('#welcomeExample').click();await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');
 await page.locator('#workArea-deliver').click();
 await (await accion(page,'#peliculaEfectosOpen')).click();
 await page.waitForSelector('#peliculaEfectosDialog[open]');
 const names=lang==='en'?['Piece by piece','Open model','From the landscape']:['Pieza a pieza','Maqueta abierta','Desde el paisaje'];
 for(const [i,id] of ['pieza-a-pieza','maqueta-abierta','desde-el-paisaje'].entries())assert.equal((await page.locator('#peliculaDlgTab-'+id).textContent()).trim(),names[i]);
 await page.locator('#peliculaDlgTab-desde-el-paisaje').click();
 // Corte 4 (auditoría 14/12): Entregar se ordena por tareas. Las películas van en «Presentar la propuesta» (con P1), tras el Despiece (P9).
 assert.deepEqual(await page.evaluate(()=>{const c=document.querySelector('#peliculaEfectosCard'),g=c?.closest('[data-group]');
  return [g?.dataset.group,!!g?.querySelector('[data-module=presentation]'),c?.previousElementSibling?.dataset.module];}),['experience',true,'bpdp-despiece'],'Entregar: con P1 en «Presentar la propuesta», tras P9');
 assert.equal(await page.locator('#peliculaReq [data-req="site"]').getAttribute('class'),'missing');
 {const falta=await page.locator('#peliculaReq [data-req="site"]').innerText();// qué falta, con palabras (no «parcel», «terrain.session»…)
  assert.match(falta,lang==='en'?/Missing: the parcel/:/Falta: la parcela/,falta);assert.doesNotMatch(falta,lang==='en'?/\.session|buildingPlacement|northOffsetDeg/:/\b(parcel|terrain|orthophoto)\b|\.session|buildingPlacement|northOffsetDeg/,falta);}assert.equal(await page.locator('#peliculaConfirm').isDisabled(),true,'sin emplazamiento no se prepara');
 await page.locator('#peliculaDlgTab-maqueta-abierta').click();assert.equal(await page.locator('#peliculaConfirm').isDisabled(),false);
 assert.match(await page.locator('#peliculaEstimate').textContent(),lang==='en'?/Estimate not available/:/Estimación no disponible/);
 await page.locator('#peliculaPreviewPlay').click();await page.waitForFunction(()=>document.querySelector('#peliculaPreview')?.dataset.played==='false');
 await page.locator('#peliculaConfirm').click();assert.equal(await page.evaluate(()=>document.querySelector('#peliculaEfectosDialog').dataset.state),'confirm');
 const mu=page.locator('#peliculaMuestra');assert.equal(await mu.getAttribute('data-frames'),'312-587','muestra de Maqueta abierta: mobiliario → entrada (13–24,5 s)');assert.match(await mu.innerText(),/rodar\.sh muestra|rodar\.sh muestra/);
 await page.locator('#peliculaCancel').click();assert.equal(await page.evaluate(()=>document.querySelector('#peliculaEfectosDialog').dataset.state),'choose','cancelar no inicia nada');
 assert.equal(await page.evaluate(()=>window.RubikPeliculaEfectos._last||null),null,'nada preparado tras cancelar');
 assert.equal(await page.evaluate(()=>{const d=document.querySelector('#peliculaEfectosDialog').getBoundingClientRect();return d.left>=0&&d.right<=innerWidth+1;}),true,'sin desborde');
 assert.doesNotMatch(await page.evaluate(()=>document.body.innerText),CJK);assert.deepEqual(errors,[]);
 await page.locator('#peliculaEfectosClose').click();
 await page.locator('#peliculaEfectosExample').click();
 const demo=page.locator('#peliculaEfectosDialog[data-state="example"]');
 await demo.waitFor();
 const video=demo.locator('video');
 assert.match(await video.getAttribute('src'),/desde-el-paisaje\.mp4$/);
 if(await video.evaluate(v=>!!v.canPlayType('video/mp4; codecs="avc1.64001f"'))){
  await page.waitForFunction(()=>document.querySelector('#peliculaEfectosDialog video')?.duration===25);
 }
 await demo.locator('#peliculaExamplePrepare').click();
 assert.equal(await page.locator('#peliculaDlgTab-desde-el-paisaje').getAttribute('aria-checked'),'true');
 assert.equal(await page.locator('#peliculaConfirm').isDisabled(),true);
 await page.locator('#peliculaEfectosClose').click();

 const original=await page.evaluate(()=>FloorPlanApp.entryId);
 await (await accion(page,'[data-route="villa-linde"]')).click();
 await page.waitForFunction(()=>FloorPlanApp.levelContext?.levels===2&&FloorPlanProfessionalUI.area==='deliver');
 assert.equal(await page.evaluate(id=>library.list().some(entry=>entry.id===id),original),true,'el ejemplo conserva el proyecto anterior');
 assert.match(await page.locator('#professionalWorkspace').innerText(),/Villa Linde/);
 assert.doesNotMatch(await page.evaluate(()=>document.body.innerText),CJK);
 assert.deepEqual(errors,[]);
});
