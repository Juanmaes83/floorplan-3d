'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const K=require('./ux07/kit.cjs'),three=require('./helpers/three-module.cjs');
const dir=process.env.HOME_SHOTS;
if(dir)fs.mkdirSync(dir,{recursive:true});
let env;
test.before(async()=>{env=await K.start();});
test.after(async()=>env?.stop());
const frames=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
const source=p=>p.evaluate(async()=>{
 const a=FloorPlanApp,m=a.project;
 const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
 return {project:m.id,level:a.levelContext?.levelId??null,revision:await hash(FloorPlanGuide.revision(m)),model:await hash(JSON.stringify(m)),
  materials:await hash(JSON.stringify(m.materials)),areas:a.geometry.rooms.map(r=>[r.id,FloorPlanPresentationCore.area(r.poly)]),selection:ui.sel};
});
function sameCamera(a,b){
 for(const k of ['position','quaternion','target','fov','aspect']){
  const v=[].concat(b[k]);
  assert.ok([].concat(a[k]).every((x,i)=>Math.abs(x-v[i])<1e-5),k+JSON.stringify([a,b]));
 }
}
for(const [width,height,reduced] of [[1440,900,false],[390,844,true],[844,390,false],[1440,900,true]]){
 const mobile=width<1000,id=width+'-'+(reduced?'reduce':'normal');
 test(id,{timeout:420000},async t=>{
  const ctx=await env.browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:reduced?'reduce':'no-preference'});
  t.after(()=>ctx.close());
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(75000);p.on('pageerror',e=>errors.push(e.message));
  if(process.env.THREE_LOCAL_DIR)await p.route('https://cdn.jsdelivr.net/**',async r=>{
   try{await r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:await three(r.request().url(),()=>Promise.reject())});}catch{await r.abort();}
  });
  const press=async sel=>{const b=p.locator(sel).first();if(mobile)await b.tap();else await b.press('Enter');};
  const save=async name=>{
   await frames(p);
   const item=await p.evaluate(()=>({story:FloorPlanPresentation.story,pose:FloorPlanPresentation.active?View3D.presentationViewState().pose:null,
    room:FloorPlanPresentation.plan?.stops[1]?.roomId,phase:View3D.presentationStoryInfo?.phase,caption:document.querySelector('#presentationStoryCaption')?.innerText,
    cjk:/[㐀-鿿]/.test(document.body.innerText),overflow:document.documentElement.scrollWidth>innerWidth+1}));
   assert.ok(!item.cjk&&!item.overflow);
   item.source=await source(p);assert.deepEqual(item.source,initial);
   if(dir){const out=path.join(dir,id+'-'+name);fs.writeFileSync(out+'.json',JSON.stringify(item,null,2));await p.screenshot({path:out+'.jpg',quality:90});}
   return item;
  };
  await p.goto((process.env.HOME_BASE||env.base)+'?historia=vivienda');
  await p.locator('#welcomeExample').click();
  await p.waitForFunction(()=>window.FloorPlanPresentation&&window.View3D?.presentationStoryBegin&&document.documentElement.dataset.editorReady==='true');
  const initial=await source(p);
  assert.equal(initial.project,'prj_reference-home');
  const open=async()=>{await press('#presentationBtn:visible,#guidePresent:visible');await p.waitForSelector('#presentationConfig[open]');};
  await open();
  assert.ok(await p.isChecked('#presentationStoryOption'));
  const start=()=>p.getByRole('button',{name:'Iniciar presentación'}).click();
  await start();
  const rest=async step=>p.waitForFunction(n=>{
   const s=FloorPlanPresentation.story;
   return s&&!s.playing&&!s.busy&&(n===0?s.P===0:n===1?s.scene===1&&s.local<1e-6:s.P===1);
  },step);
  await rest(0);
  const a=await save('01-plano');assert.equal(a.room,'rom_master');
  const advance=async (button,step)=>{
   await press('#presentationStory'+button);
   if(reduced)assert.ok(!await p.evaluate(()=>FloorPlanPresentation.story?.playing));
   await rest(step);
  };
  const seek=async v=>{await p.evaluate(v=>{const s=document.querySelector('#presentationStorySlider');s.value=v;s.dispatchEvent(new Event('input',{bubbles:true}));},v);await frames(p);};
  if(!reduced){await seek(347);await save('02-cambio');await seek(0);}
  await advance('Play',1);const b=await save('03-maqueta');
  await advance('Play',2);const c=await save('04-estancia');
  await advance('Plan',1);sameCamera(b.pose,(await save('05-retroceso')).pose);
  await advance('Plan',0);sameCamera(a.pose,(await save('06-reinicio')).pose);
  if(mobile)await advance('Next',1);
  else{await p.keyboard.press('ArrowRight');await rest(1);await p.keyboard.press('ArrowLeft');await rest(0);}
  await seek(1000);await rest(2);sameCamera(c.pose,(await save('07-salto')).pose);
  await press('#presentationStoryPlay');
  await p.waitForFunction(()=>!FloorPlanPresentation.story&&document.querySelector('#presentationOverlay').dataset.moving==='false'&&!View3D.lifecycleMetrics.flying);
  const control=await save('08-control');
  assert.ok(await p.evaluate(()=>View3D.presentationStoryInfo.orbitEnabled&&View3D.presentationClipInfo.materialsWithPlanes===0));
  sameCamera(c.pose,control.pose);
  if(mobile)await p.touchscreen.tap(width/2,height/2);
  else{await p.mouse.move(width/2,height/2);await p.mouse.down();await p.mouse.up();}
  sameCamera(control.pose,(await save('09-orbita')).pose);
  const leave=async()=>{await press('#presentationClose');await p.waitForFunction(()=>!FloorPlanPresentation.active&&!View3D.lifecycleMetrics.animating&&!document.querySelector('#stage').classList.contains('animating'));};
  await leave();await save('10-editor');
  assert.equal(await p.evaluate(()=>View3D.presentationStoryInfo.active),false);
  if(reduced&&!mobile){
   await open();await p.uncheck('.presentation-room-row input:checked');
   await p.getByText('Ver solo la vista general',{exact:true}).click();
   await p.waitForFunction(()=>FloorPlanPresentation.active&&FloorPlanPresentation.plan.stops.length===1);
   await leave();
   await open();await p.check('.presentation-room-row input[value="rom_living"]');await start();await rest(0);await seek(350);
   await press('#presentationStopPicker');await p.locator('#presentationStopMenu .presentation-stops button').last().click();
   await p.waitForFunction(()=>!FloorPlanPresentation.story&&FloorPlanPresentation.current?.roomId==='rom_living');
   await leave();assert.deepEqual(await source(p),initial);
  }
  assert.deepEqual(errors,[]);
 });
}

test('planta vacía · salida segura',async t=>{
 const p=await env.browser.newPage();
 t.after(()=>p.close());
 await p.goto(env.base+'?historia=vivienda');
 // Un proyecto vacío elegido a propósito («Nuevo proyecto» → «Plano vacío»); cancelar «Crear desde cero» ya no lo deja.
 await p.click('#welcomeExample');await p.evaluate(()=>FloorPlanRoomUI.createBlankProject('Vacía'));await p.waitForSelector('#roomDesignName');
 await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>FloorPlanApp.project.rooms.length),0);
 await p.evaluate(()=>FloorPlanPresentation.open());
 await p.getByText(/Primero crea una estancia con muros/).waitFor();
 assert.equal(await p.evaluate(()=>FloorPlanPresentation.active),false);
});
