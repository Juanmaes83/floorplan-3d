'use strict';
/* EX-01 y EX-03 sobre el SHA del árbol · node scripts/qa/aceptacion-piloto/ex01-ex03.cjs <salida>
   EX-01: la entrada E3 sin `labelAt` (opcional en FloorPlanProjectV1) → ¿rótulo 2D por estancia? Se compara con la misma entrada con `labelAt`.
   EX-03: separador decimal en ES de los rótulos 2D y 3D frente a Analizar. Escribe ex01-ex03.json y capturas. */
const fs=require('node:fs'),path=require('node:path');const ROOT=path.resolve(__dirname,'..','..','..');
const K=require(path.join(ROOT,'tests/nav3d/kit.cjs')),enterFullEditor=require(path.join(ROOT,'tests/editor-fixture.cjs'));
const OUT=path.resolve(process.argv[2]||'ex01-ex03');fs.mkdirSync(OUT,{recursive:true});const LIB='rubik-sota-project-library-v1';
const input=JSON.parse(fs.readFileSync(path.join(ROOT,'docs/qa/examen-cinco/entradas/E3-reforma-parcial.json'),'utf8'));
const sin=JSON.parse(JSON.stringify(input));for(const r of sin.rooms)delete r.labelAt;
(async()=>{const env=await K.start();const res={};try{
 for(const [tag,proj] of [['con-labelAt',input],['sin-labelAt',sin]]){
  const ctx=await env.browser.newContext({viewport:{width:1440,height:900}});const page=await ctx.newPage();const w=K.watch(page,env.base);
  await page.addInitScript(()=>{try{localStorage.setItem('rubik-professional-audience-v1','renovation');}catch{}});await page.route('https://cdn.jsdelivr.net/**',r=>r.abort());
  await page.goto(env.base);await enterFullEditor(page);const before=await page.evaluate(k=>JSON.parse(localStorage.getItem(k))?.activeId||null,LIB);
  await page.locator('#uploadIn').setInputFiles({name:`E3-${tag}.json`,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(proj))});
  await page.waitForFunction(([k,id])=>JSON.parse(localStorage.getItem(k))?.activeId!==id,[LIB,before],{timeout:60000});await page.waitForTimeout(900);
  const labels=await page.evaluate(()=>[...document.querySelectorAll('#gLabels [data-room-label] text')].map(t=>t.textContent.trim()).filter(Boolean));
  await page.screenshot({path:path.join(OUT,`EX-01-E3-${tag}-2d.png`)});
  const r={rooms:proj.rooms.filter(x=>x.counted!==false).map(x=>x.name),labels};
  if(tag==='con-labelAt'){// EX-03: 2D, Analizar y 3D en ES
   await page.locator('#workArea-analyze').click();await page.waitForTimeout(1200);const ana=await page.locator('#professionalWorkspace').innerText();
   r.analizar=(ana.match(/\d+[.,]\d+\s*m²/g)||[]).slice(0,4);await page.locator('#workArea-design').click().catch(()=>{});
   await page.locator('#viewSeg .btn[data-view="3d"]').click();await page.waitForFunction(()=>FloorPlanApp.viewMode==='3d'&&window.View3D&&!View3D.lifecycleMetrics?.animating,null,{timeout:60000});await page.waitForTimeout(1500);
   r.rotulos3d=await page.evaluate(()=>[...document.querySelectorAll('.room-label, .label3d, [data-room-label3d], .css2d-label, .nav3d-room-label')].map(n=>n.textContent.trim()).filter(t=>/m²|m2/.test(t)).slice(0,6));
   await page.screenshot({path:path.join(OUT,'EX-03-E3-3d.png')});}
  r.errores=w.errors.length;res[tag]=r;await ctx.close();}
}finally{await env.stop();}
 const m2=s=>s.filter(x=>/m²$/.test(x));const sinRot=res['sin-labelAt'],con=res['con-labelAt'];
 const out={sha:require('node:child_process').execSync('git rev-parse HEAD',{cwd:ROOT}).toString().trim(),
  'EX-01':{esperado:'nombre y superficie de cada estancia en 2D',con_labelAt:m2(con.labels),sin_labelAt:m2(sinRot.labels),reproduce:m2(sinRot.labels).length<m2(con.labels).length},
  'EX-03':{rotulos2d:m2(con.labels),analizar:con.analizar,rotulos3d:con.rotulos3d,reproduce:m2(con.labels).some(x=>/\d\.\d/.test(x))&&con.analizar.some(x=>/\d,\d/.test(x))},errores:{con:con.errores,sin:sinRot.errores}};
 fs.writeFileSync(path.join(OUT,'ex01-ex03.json'),JSON.stringify(out,null,1)+'\n');console.log(JSON.stringify(out,null,1));})();
