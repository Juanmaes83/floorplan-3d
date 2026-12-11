'use strict';
// Run separately from the panel suite. Synthetic selection, no user data.
const assert=require('node:assert/strict');
const kit=require('../../../tests/ux07/kit.cjs'),three=require('../../../tests/helpers/three-module.cjs');
(async()=>{
 const env=await kit.start();
 try{
  const p=await env.browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  p.setDefaultTimeout(90000);
  await p.route('https://cdn.jsdelivr.net/**',async r=>{
   try{await r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:await three(r.request().url(),()=>Promise.reject())});}catch{await r.abort();}
  });
  await p.goto((process.env.HOME_BASE||env.base)+'?historia=vivienda');
  await p.click('#welcomeExample');
  await p.waitForFunction(()=>window.FloorPlanPresentation&&window.View3D?.presentationStoryBegin&&document.documentElement.dataset.editorReady==='true');
  const current=()=>p.evaluate(()=>({sel:ui.sel,model:JSON.stringify(FloorPlanApp.project),undo:undoStack.length,redo:redoStack.length}));
  await p.evaluate(()=>window.select({kind:'furn',id:'obj_template-001'}));
  const initial=await current();
  assert.equal(initial.sel.id,'obj_template-001');
  await p.locator('#presentationBtn:visible,#guidePresent:visible').first().click();
  await p.getByRole('button',{name:'Iniciar presentación'}).click();
  await p.waitForSelector('#presentationStoryPlay');
  for(const name of ['Ver maqueta','Entrar','Explorar'])await p.getByRole('button',{name,exact:true}).click();
  await p.waitForFunction(()=>!FloorPlanPresentation.story&&document.querySelector('#presentationOverlay').dataset.moving==='false'&&!View3D.lifecycleMetrics.flying);
  const pose=()=>p.evaluate(()=>View3D.presentationViewState().pose);
  const start=await pose();
  await p.mouse.move(720,450);await p.mouse.down();await p.mouse.move(721,450);
  await p.waitForTimeout(300);
  const first=await pose();
  const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
  const delta=dist(start.position,first.position),radius=dist(start.position,start.target);
  console.log(JSON.stringify({start,first,delta,radius}));
  assert.ok(delta>0&&delta/radius<.02);
  assert.ok(dist(start.target,first.target)<1e-5);
  assert.equal(start.fov,first.fov);
  await p.mouse.move(755,450,{steps:5});await p.mouse.up();
  assert.deepEqual(await current(),initial);
  await p.keyboard.press('Escape');
  await p.waitForFunction(()=>!FloorPlanPresentation.active);
  assert.deepEqual(await current(),initial);
  console.log('PASS');
 }finally{await env.stop();}
})().catch(err=>{console.error(err.message.slice(0,600));process.exitCode=1;});
