'use strict';
const {hasta}=require('./espera.cjs');
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const engine=process.env.VISIT_ENGINE||'chromium';
const runner=require('playwright')[engine];
const fs=require('node:fs/promises'),path=require('node:path');
const {createServer}=require('node:http');
const out=process.env.VISIT_OUT;
let browser,server,url;
before(async()=>{
  const base=path.resolve(__dirname,'..');
  server=createServer(async(req,res)=>{
    try{
      const p=new URL(req.url,'http://localhost').pathname;
      const file=path.resolve(base,'.'+(p==='/'?'/index.html':p));
      if(!file.startsWith(base+path.sep))throw Error();
      const bytes=await fs.readFile(file);
      res.setHeader('content-type',({'.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.css':'text/css','.html':'text/html','.json':'application/json','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'application/octet-stream');
      res.end(bytes);
    }catch{res.writeHead(404);res.end();}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  url=process.env.VISIT_BASE?new URL('/',process.env.VISIT_BASE).href:'http://127.0.0.1:'+server.address().port+'/';
  browser=await runner.launch({executablePath:engine==='chromium'?process.env.CHROME||undefined:undefined});
});
after(async()=>{await browser?.close();server.closeAllConnections();server.close();});
async function open(t,mobile=false,lang='es'){
  const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:950},isMobile:mobile&&engine!=='firefox',hasTouch:mobile});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(20000);
  p.on('pageerror',e=>{errors.push(e.message);console.log(String(e));});
  await ctx.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await ctx.addInitScript(l=>localStorage.setItem('rubik-sota-floorplan-lang',l),lang);
  await p.goto(url);await p.locator('#welcomeDialog[open]').waitFor();
  t.after(async()=>{if(out && !t.passed)await p.screenshot({path:path.join(out,'error-'+lang+Number(mobile)+'.png')});await ctx.close();assert.deepEqual(errors,[]);});
  return p;
}
async function shot(p,n) {
  const box=p.locator('#siteVisitDialog[open]');
  await box.waitFor();
  assert.ok(!/[\u3400-\u9fff]/.test(await box.innerText()));
  assert.ok(await box.evaluate(d=>d.scrollWidth<=d.clientWidth+1&&d.querySelector('.sv-body').scrollWidth<=d.querySelector('.sv-body').clientWidth+1),'no horizontal clipping');
  assert.ok(await box.evaluate(d=>[...d.querySelectorAll('.sv-head button,.sv-foot button')].every(b=>{
    const rect=b.getBoundingClientRect();
    const x=rect.x+rect.width/2;
    return rect.height>=44 && [rect.top+2,rect.bottom-2].every(y=>b.contains(document.elementFromPoint(x,y)));
  })),'fixed actions must be visible and unobstructed');
  assert.ok(await box.evaluate(d=>[...d.querySelectorAll('.sv-head button,.sv-state')].every(b=>b.scrollWidth<=b.clientWidth+1&&b.clientHeight<60)),'short labels stay intact');
  if(out)await p.screenshot({path:path.join(out,n+'.png')});
}
async function begin(p){
  await p.locator('#welcomeAudience-renovation').click();
  await p.locator('#welcomeVisit').scrollIntoViewIfNeeded();
  if(out)await p.screenshot({path:path.join(out,'00-home-'+p.viewportSize().width+'.png')});
  await p.locator('#welcomeVisit').click();
  await p.locator('#svUseCurrent').waitFor();
}
async function fill(p,room='Cocina') {
  await p.locator('#svForm [name=room]').fill(room);
  await p.locator('#svForm [name=author]').fill('QA · Datos de prueba');
  await p.locator('#svForm [name=notes]').fill('Nota interna de prueba');
}
const scope=p=>p.evaluate(()=>[FloorPlanApp.entryId,FloorPlanApp.project.id]);
const shotProject=p=>p.evaluate(()=>JSON.stringify(FloorPlanApp.project));
const stored=p=>p.evaluate(()=>RubikSiteVisitStore.read(RubikSiteVisitCore.scope(FloorPlanApp.entryId,FloorPlanApp.project.id)));
async function close(p){
  const dialog=p.locator('#siteVisitDialog');
  await dialog.locator('.sv-head button').click();
  // open() guards against duplicate dialogs until the async close event removes the old one.
  await dialog.waitFor({state:'detached'});
}
const wait=p=>p.locator('#svReport').waitFor();
test('SC · Home → blank project → two radiators → resume → PDF → project isolation',async t=>{
  const p=await open(t),original=await scope(p);
  await begin(p);
  await p.locator('[name=projectName]').fill('Ensayo local · Sin plano');
  await p.locator('#svCreate').click();
  await p.locator('#svForm').waitFor();
  const next=await scope(p);assert.notEqual(original[0],next[0]);
  assert.equal(await p.evaluate(()=>FloorPlanApp.project.rooms.length),0);
  const baseline=await shotProject(p);
  await fill(p);
  const f=p.locator('#svForm');
  for(const [id,value] of Object.entries({openingWidth:'122',openingHeight:'101',reveal:'13,5',width:'90',height:'60',depth:'7'})){
    await f.locator('[name='+id+']').fill(value);
    await f.locator('[name='+id+'Source]').selectOption('manual');
    await f.locator('[name='+id+'Check]').check();
  }
  const bytes=await p.evaluate(()=>{
    const c=document.createElement('canvas');c.width=480;c.height=240;const g=c.getContext('2d');
    g.fillStyle='#edf2f2';g.fillRect(0,0,480,240);g.strokeRect(40,40,400,160);
    g.strokeRect(88,86,304,98);g.fillStyle='#124450';g.font='20px sans-serif';g.fillText('Croquis de prueba',130,140);return c.toDataURL().split(',')[1];
  });
  await f.locator('[name=sketch]').setInputFiles({name:'qa.png',mimeType:'image/png',buffer:Buffer.from(bytes,'base64')});
  await f.locator('img').waitFor();await f.locator('[name=widthSource]').selectOption('sketch');await f.locator('[name=widthCheck]').check();
  await p.locator('#svSave').click();await wait(p);
  assert.equal((await stored(p)).items[0].values.reveal.mm,135);
  await p.locator('#svAdd').click();await fill(p);await f.locator('[name=noOpening]').check();
  await p.locator('#svSave').click();await wait(p);await shot(p,'01-review');
  assert.equal(await shotProject(p),baseline);
  await close(p);
  await p.goto(url+'#editor');await p.reload();
  await p.locator('#workArea-analyze').click();
  await p.locator('[data-route=site-visit]:visible').first().click();await wait(p);
  assert.equal(await p.locator('.sv-row').count(),2);
  const reopened=await p.evaluate(async()=>{
    const r=await RubikSiteVisitStore.read(RubikSiteVisitCore.scope(FloorPlanApp.entryId,FloorPlanApp.project.id));
    const blob=r.items[0].files.sketch.blob;
    return [blob.type,Array.from(new Uint8Array(await blob.arrayBuffer()))];
  });
  assert.equal(reopened[0],'image/png');assert.deepEqual(Buffer.from(reopened[1]),Buffer.from(bytes,'base64'));
  assert.deepEqual(await p.locator('.sv-row').evaluateAll(rows=>rows.map(r=>r.dataset.state)),['verified','draft']);
  await p.locator('#svReport').click();
  assert.equal(await p.locator('.sv-media input:checked').count(),0);
  await p.locator('.sv-media input').check();await shot(p,'02-report');
  const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#svDownload').click()]);
  const pdf=await fs.readFile(await download.path());
  assert.equal(pdf.subarray(0,5).toString(),'%PDF-');assert.match(pdf.toString('latin1'),/\/Count 2\b/);
  if(out)await fs.writeFile(path.join(out,'visita-qa.pdf'),pdf);
  await p.evaluate(id=>FloorPlanApp.openEntry(id),original[0]);
  await p.locator('#siteVisitDialog').waitFor({state:'detached'});
  assert.equal((await stored(p)).items.length,0);
  await p.evaluate(id=>FloorPlanApp.openEntry(id),next[0]);
  assert.equal((await stored(p)).items.length,2);
  await p.evaluate(()=>{FloorPlanApp.project.defaults.siteVisitQa='plan changed';});
  await p.evaluate(()=>RubikSiteVisit.open('report'));
  assert.ok(await p.locator('#svDownload').isDisabled());
  await close(p);
  await p.evaluate(()=>{delete FloorPlanApp.project.defaults.siteVisitQa;});
  await p.evaluate(id=>FloorPlanApp.openEntry(id),original[0]);
  await p.evaluate(()=>document.querySelector('#projectsBtn').click());
  await p.locator('#projectList').selectOption(next[0]);
  p.once('dialog',d=>d.accept());await p.locator('#projectDelete').click();
  await hasta(p,async key=>!(await RubikSiteVisitStore.has(key)),JSON.stringify(next));
  assert.deepEqual(await scope(p),original);
});
test('SC · mobile, field validation, source history, unsaved edits and stale writes',async t=>{
  const p=await open(t,true);
  await begin(p);await p.locator('#svUseCurrent').tap();await fill(p);
  await shot(p,'03b-mobile-measures');
  await p.locator('.sv-body').evaluate(b=>b.scrollTop=0);
  await shot(p,'03-mobile');
  const f=p.locator('#svForm');
  await f.locator('[name=width]').fill('90');
  await p.locator('#svSave').tap();
  assert.ok(await f.locator('[name=widthSource]').evaluate(e=>!e.validity.valid));
  await f.locator('[name=widthSource]').selectOption('manual');
  await f.locator('[name=width]').fill('-4');await p.locator('#svSave').tap();
  assert.equal((await stored(p)).sequence,0);
  await f.locator('[name=width]').fill('40');await f.locator('[name=widthCheck]').check();
  await p.locator('#svSave').tap();await wait(p);await p.locator('.sv-row').tap();
  await f.locator('[name=width]').fill('41');assert.ok(!await f.locator('[name=widthCheck]').isChecked());
  await p.locator('#svSave').tap();await p.locator('.sv-error').waitFor();
  assert.equal((await stored(p)).sequence,1);
  await f.locator('[name=reason]').fill('Segunda medición');await p.locator('#svSave').tap();await wait(p);
  assert.equal((await stored(p)).items[0].history[0].values.width.raw,'40');
  await p.locator('.sv-row').tap();await f.locator('[name=notes]').fill('Nuevo borrador');
  const other=await p.context().newPage();
  other.setDefaultTimeout(20000);
  await other.goto(url+'#editor');
  await other.locator('#workArea-analyze').click();
  await other.locator('[data-route=site-visit]:visible').first().click();await wait(other);
  await other.locator('.sv-row').click();await other.locator('[name=notes]').fill('Nota de la segunda pestaña');
  await other.locator('#svSave').click();await wait(other);
  assert.equal((await stored(p)).items[0].notes,'Nota de la segunda pestaña');
  await other.close();
  await p.locator('#svSave').tap();await p.locator('.sv-error').waitFor();
  assert.match(await p.locator('.sv-error').innerText(),/otra ventana/);
  assert.equal(await f.locator('[name=notes]').inputValue(),'Nuevo borrador');
});
test('SC · English keyboard search and Entregar catalogue open the same local report',async t=>{
  const p=await open(t,false,'en');
  const q=p.locator('#welcomeActionInput');
  await q.fill('site visit');await q.press('Enter');
  await p.locator('#svUseCurrent').click();await fill(p,'Test room');
  await p.locator('#svSave').click();await wait(p);await close(p);
  await p.goto(url+'#editor');
  const before=await p.evaluate(()=>JSON.stringify(FloorPlanBudgetUI.summary()));
  await p.locator('#workArea-budget').click();
  await p.locator('[data-route=budget-site-visit]:visible').first().click();
  await p.locator('#svDownload').waitFor();await close(p);
  assert.equal(await p.evaluate(()=>JSON.stringify(FloorPlanBudgetUI.summary())),before);
  await p.locator('#workArea-deliver').click();await p.locator('#perlaCatToggle').click();
  await p.locator('#perlaCatalog [data-cat-id="site-visit"] .perla-cat-action').click();
  await p.locator('#svDownload').waitFor();assert.equal(await p.locator('#svTitle').innerText(),'Site visit report');
  await close(p);
  await p.locator('#perlaCatToggle').click();
  await p.locator('[data-route=evolution-site-visit]').first().waitFor({state:'attached'});
  await p.locator('[data-entrega-code="P4"] .perla-card-selector').first().click();
  await p.locator('[data-perla-mirror=evolution-site-visit]:visible').first().click();
  await p.locator('#svReport').waitFor();
  assert.equal(await p.evaluate(()=>JSON.stringify(FloorPlanBudgetUI.summary())),before);
  await shot(p,'04-english');
});
test('SC · landscape phone, privacy defaults, attachment rejection and deletion',async t=>{
  const p=await open(t,true);
  await begin(p);await p.locator('#svUseCurrent').tap();
  await p.setViewportSize({width:844,height:390});
  const f=p.locator('#svForm');
  await fill(p,'Baño de prueba');
  await f.locator('[name=photo]').setInputFiles({name:'invalid.png',mimeType:'image/png',buffer:Buffer.from('QA')});
  await p.locator('.sv-error').waitFor();
  assert.equal((await stored(p)).sequence,0);
  await f.locator('[name=depth]').fill('8');
  await f.locator('[name=depthSource]').selectOption('photo');
  await p.locator('#svSave').tap();await p.locator('.sv-error').waitFor();
  assert.match(await p.locator('.sv-error').innerText(),/Adjunta/);
  assert.equal((await stored(p)).sequence,0);
  await f.locator('[name=depthSource]').selectOption('manual');
  await shot(p,'05-landscape');
  await p.locator('#svSave').tap();await wait(p);
  await p.setViewportSize({width:320,height:640});
  await shot(p,'06-narrow');
  await p.locator('#svReport').tap();await shot(p,'07-narrow-report');
  assert.match(await p.locator('.sv-alert').innerText(),/Borrador/);
  await p.locator('.sv-foot button').first().tap();
  p.once('dialog',d=>d.accept());await p.locator('#siteVisitDialog .sv-subtle').tap();
  await p.locator('#svUseCurrent').waitFor();
  assert.equal((await stored(p)).items.length,0);
});
test('SC · no visit data for an unstarted project, A0 blocks stale writers',async t=>{
  const p=await open(t);
  await p.goto(url+'#editor');
  await p.locator('#workArea-deliver').click();await p.locator('#perlaCatToggle').click();
  await p.locator('#perlaCatalog [data-cat-id="site-visit"] .perla-cat-action').click();
  await p.locator('#svAdd').waitFor();
  assert.equal(await p.locator('#svDownload').count(),0);
  await p.locator('#svAdd').click();await fill(p);
  await p.locator('#svSave').click();await wait(p);
  const existing=await stored(p);
  const refused=await p.evaluate(async()=>{
    const s=RubikSiteVisitStore,epoch=FloorPlanSchemaEpoch;
    const k=RubikSiteVisitCore.scope(FloorPlanApp.entryId,FloorPlanApp.project.id);
    const r=await s.read(k);
    const marker=localStorage.getItem(epoch.KEY);
    const result=[];
    try {
      localStorage.setItem(epoch.KEY,JSON.stringify({epoch:epoch.CURRENT+1}));
      for (const op of [()=>s.write({...r,sequence:r.sequence+1},r,()=>true),()=>s.remove(r,()=>true),()=>s.removeEntry(FloorPlanApp.entryId)]) {
        try{await op();result.push('changed');}catch(e){result.push(e.code);}
      }
    }finally{if(marker===null)localStorage.removeItem(epoch.KEY);else localStorage.setItem(epoch.KEY,marker);}
    return result;
  });
  assert.deepEqual(refused,Array(3).fill('schema-outdated'));
  assert.deepEqual(await stored(p),existing);
});

function voice(){
  const data=Buffer.alloc(8044,128);
  data.write('RIFF',0);data.writeUInt32LE(8036,4);data.write('WAVEfmt ',8);
  data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(1,22);
  data.writeUInt32LE(8000,24);data.writeUInt32LE(8000,28);data.writeUInt16LE(1,32);
  data.writeUInt16LE(8,34);data.write('data',36);data.writeUInt32LE(8000,40);
  return {name:'private-project.wav',mimeType:'audio/wav',buffer:data};
}
test('SC · exterior without plan link, original audio, opt-in and cancelled sharing',async t=>{
  const p=await open(t,true);
  await begin(p);
  const initial=await shotProject(p);
  await p.locator('#svNote').tap();
  const form=p.locator('#svNoteForm');
  await form.locator('[name=zone]').selectOption('outside');
  await form.locator('[name=room]').fill('Patio exterior');
  await form.locator('[name=author]').fill('Equipo de prueba');
  await p.locator('#svSaveNote').tap();
  assert.match(await p.locator('.sv-notice').innerText(),/Escribe/);
  await form.locator('textarea').fill('Revisar el encuentro con el muro');
  await form.locator('[name=highlight]').check();
  await form.locator('[name=audio]').setInputFiles({...voice(),buffer:Buffer.from('bad')});
  await p.locator('.sv-error').waitFor();
  await form.locator('[name=audio]').setInputFiles(voice());
  await form.locator('audio').waitFor();
  await shot(p,'08-note');
  await p.locator('#svSaveNote').tap();
  await p.locator('.sv-note').waitFor();
  assert.equal((await stored(p)).notes[0].roomId,null);
  assert.equal(await shotProject(p),initial);
  await close(p);
  await p.goto(url+'#editor');await p.reload();
  await p.locator('#workArea-analyze').click();
  await p.locator('[data-route=site-visit]:visible').first().click();
  await p.locator('.sv-note summary').tap();
  await p.locator('.sv-note details p').first().waitFor();
  assert.match(await p.locator('.sv-note').innerText(),/DESTACADA.*|Destacada/);
  assert.match(await p.locator('.sv-note').innerText(),/sin vincular/);
  assert.match(await p.locator('.sv-note').innerText(),/sin confirmar/i);
  assert.equal(await p.locator('#svReport').count(),0);
  await shot(p,'09-context');
  await p.evaluate(()=>{
    window.sent=[];
    Object.defineProperties(navigator,{canShare:{value:()=>true},share:{value:async data=>{
      sent.push({text:data.text||'',names:data.files?.map(f=>f.name)});
      throw new DOMException('cancel','AbortError');
    }}});
  });
  await p.locator('.sv-share').tap();
  assert.ok(await p.locator('#svShare').isDisabled());
  await p.locator('[name=includeText]').check();
  assert.equal(await p.evaluate(()=>sent.length),0);
  await p.locator('#svShare').tap();
  await p.getByText('Envío cancelado').waitFor();
  assert.deepEqual(await p.evaluate(()=>sent[0].text),'Revisar el encuentro con el muro');
  assert.equal(await p.evaluate(()=>sent[0].names),undefined);
  await p.locator('[name=includeText]').uncheck();
  await p.locator('[name=includeAudio]').check();
  await p.locator('#svShare').tap();await p.getByText('Envío cancelado').waitFor();
  assert.deepEqual(await p.evaluate(()=>sent[1]),{text:'',names:['RUBIK-audio.wav']});
  await shot(p,'10-share');
  const [file]=await Promise.all([p.waitForEvent('download'),p.getByText('Descargar selección').tap()]);
  assert.deepEqual(await fs.readFile(await file.path()),voice().buffer);
});
test('SC · linked room uses its ID, keeps budget unchanged, private text download',async t=>{
  const p=await open(t,false,'en');
  await begin(p);
  const budget=await p.evaluate(()=>JSON.stringify(FloorPlanBudgetUI.summary()));
  await p.locator('#svNote').click();
  const id=await p.evaluate(()=>FloorPlanApp.project.rooms[0].id);
  await p.locator('#svNoteForm [name=roomId]').selectOption(id);
  await p.locator('#svNoteForm [name=author]').fill('QA');
  await p.locator('#svNoteForm textarea').fill('Check finish');
  await p.locator('#svSaveNote').click();
  await p.locator('.sv-note summary').click();await p.locator('.sv-note details p').first().waitFor();
  assert.equal((await stored(p)).notes[0].roomId,id);
  assert.match(await p.locator('.sv-note').innerText(),/Linked room/);
  assert.equal(await p.evaluate(()=>JSON.stringify(FloorPlanBudgetUI.summary())),budget);
  await shot(p,'11-room');
  await p.locator('.sv-share').click();
  await p.locator('[name=includeText]').check();
  const [file]=await Promise.all([p.waitForEvent('download'),p.getByText('Download selection').click()]);
  assert.equal(await fs.readFile(await file.path(),'utf8'),'Check finish');
});
test('SC · synthetic voice only, microphone denied, stopped and released on exit',async t=>{
  const p=await open(t);
  await begin(p);
  await p.evaluate(()=>{
    let attempt=0;
    Object.defineProperty(navigator,'mediaDevices',{value:{async getUserMedia(){
      if(++attempt===1)throw new DOMException('Denied','NotAllowedError');
      const ac=window.ac=new AudioContext(),source=ac.createOscillator(),dest=ac.createMediaStreamDestination();
      source.connect(dest);source.start();await ac.resume();
      return window.fixtureStream=dest.stream;
    }}});
  });
  await p.locator('#svNote').click();
  await p.locator('#svNoteForm [name=room]').fill('Zona de prueba');
  await p.locator('#svNoteForm [name=author]').fill('QA');
  const mic=p.locator('#svRecord');
  if(!await p.evaluate(()=>!!window.MediaRecorder)){
    assert.ok(await mic.isHidden());
    await p.getByText('Grabación no disponible.',{exact:false}).waitFor();
    assert.ok(await p.getByText('Adjuntar audio',{exact:true}).isEnabled());
    t.diagnostic('MediaRecorder unavailable. Attachment and text fallback verified.');
    return;
  }
  await mic.click();await p.getByText('No se pudo grabar.',{exact:false}).waitFor();
  await mic.click();await p.getByText('Grabando voz…').waitFor();
  assert.ok(await p.locator('#svSaveNote').isDisabled());
  await p.waitForFunction(()=>window.ac.currentTime>0.85);
  await mic.click();
  await p.locator('#svNoteForm audio').waitFor();
  assert.equal(await p.evaluate(()=>fixtureStream.active),false);
  await p.locator('#svSaveNote').click();
  await p.locator('.sv-note audio').waitFor();
  assert.equal((await stored(p)).notes[0].text,'');
  await p.locator('#svNote').click();
  await mic.click();await p.getByText('Grabando voz…').waitFor();
  p.once('dialog',d=>d.accept());await close(p);
  await p.waitForFunction(()=>!window.fixtureStream.active);
  assert.equal((await stored(p)).notes.length,1);
});
if(engine==='chromium')test('SC · visit opens Material board and real Render at the linked camera, without submitting AI',async t=>{
  const p=await open(t);
  await p.goto(url+'#editor');
  await p.locator('#workArea-analyze').click();
  await p.locator('[data-route=site-visit]:visible').first().click();
  await p.locator('#svNote').click();
  const id=await p.evaluate(()=>FloorPlanProjectViews.plan().stops.find(s=>s.kind==='room').roomId);
  await p.locator('#svNoteForm [name=roomId]').selectOption(id);
  await p.locator('#svNoteForm [name=author]').fill('QA');
  await p.locator('#svNoteForm textarea').fill('Revisar el acabado');
  await p.locator('#svSaveNote').click();
  await p.locator('.sv-note summary').click();
  await p.getByText('Material board del proyecto',{exact:true}).click();
  const area=p.locator('#moodboardDialog [data-room-comparison] select');
  await area.first().waitFor();
  assert.equal(await area.first().inputValue(),id);
  assert.equal(await area.nth(2).inputValue(),'');
  assert.equal(await p.locator('#moodboardDialog [data-room-comparison] button.primary').first().isDisabled(),true);
  await p.locator('#moodboardClose').click();
  await p.getByText('Render · preparar vista para IA',{exact:true}).click();
  await p.waitForFunction(()=>RubikRenderFlow.state.selected&&!RubikRenderFlow.state.busy,null,{timeout:90000});
  const result=await p.evaluate(()=>RubikRenderFlow.state);
  assert.equal(result.origin,'visit');
  assert.equal(result.cards.find(c=>c.key===result.selected.key).roomId,id);
  assert.equal(result.output,'capture');
  assert.equal(await p.locator('#renderFlowDialog [data-room-comparison] select').first().inputValue(),id);
  await p.locator('#renderFlowClose').click();
  await p.locator('.sv-note summary').waitFor();
});
test('SC · visit price uses the saved, reviewed project material only',async t=>{
  const p=await open(t);
  await p.locator('#welcomeExample').click();
  const result=await p.evaluate(()=>{
    const api=FloorPlanBudgetUI,B=FloorPlanBudget,room=FloorPlanApp.project.rooms.find(r=>r.id==='rom_living');
    FloorPlanApp.project.scale.confidence='real';
    const before=api.visitFloorCost(room.id);
    const {budget}=api.current(),items=budget.items;
    const index=items.findIndex(i=>i.id==='floor:'+room.floorMaterialId);
    items[index]=B.setManualPrice({...items[index],wastePercent:5},{unitPrice:30,label:'Precio de prueba QA',asOf:'2026-12-13'});
    api.commit(budget);const pending=api.visitFloorCost(room.id);
    items[index]=B.markReviewed(items[index],{reviewedAt:new Date().toISOString()});
    api.commit(budget);
    const saved=JSON.stringify(api.current().budget);
    const reviewed=api.visitFloorCost(room.id),unknown=api.visitFloorCost('unknown');
    return {before,pending,reviewed,unknown,source:room.floorMaterialId,status:FloorPlanQuantities.room(FloorPlanApp.project,room).floor.status,
      unchanged:saved===JSON.stringify(api.current().budget)};
  });
  assert.equal(result.before,null);assert.equal(result.pending,null);assert.equal(result.unknown,null);
  assert.ok(result.unchanged);
  assert.equal(result.status,'measured');
  if(result.reviewed){
    assert.equal(result.reviewed.materialId,result.source);
    assert.equal(result.reviewed.unitPrice,30);
    assert.deepEqual(result.reviewed.source,{kind:'manual',label:'Precio de prueba QA',asOf:'2026-12-13'});
    await p.evaluate(()=>FloorPlanMoodboardUI.open({visitRoomId:'rom_living'}));
    await p.locator('#mbZoneProducts').click();
    const review=p.locator('.sv-review');
    await review.locator(':scope > summary').click();
    await review.getByText('Cantidad medida',{exact:false}).waitFor();
    assert.match(await review.innerText(),/Precio de prueba QA.*2026-12-13/);
    assert.match(await review.innerText(),/sin IVA · suelo completo/);
    assert.equal(result.reviewed.net,Math.round(result.reviewed.area*1.05*30*100)/100);
  }else assert.fail('Expected a reviewed price for a measured floor');
});

test('SC · wall and detailed area stay distinct and never use the price or area of the floor',async t=>{
  const p=await open(t,true);
  await begin(p);
  const initial=await shotProject(p);
  const roomId=await p.evaluate(()=>FloorPlanApp.project.rooms.find(r=>FloorPlanQuantities.room(FloorPlanApp.project,r).wallFaces.segments.some(s=>!s.curved)).id);
  for(const kind of ['wall-1','detail']){
    await p.locator('#svNote').tap();
    const f=p.locator('#svNoteForm');
    await f.locator('[name=roomId]').selectOption(roomId);
    await f.locator('[name=surface]').selectOption(kind);
    if(kind==='detail')await f.locator('[name=detail]').fill('Franja del lavabo');
    else{
      await f.locator('.sv-surface svg').waitFor();
      await f.locator('.sv-surface').scrollIntoViewIfNeeded();
      await shot(p,'12-wall');
    }
    await f.locator('[name=author]').fill('QA');
    await f.locator('textarea').fill('Revisar acabado');
    await p.locator('#svSaveNote').tap();
    const note=p.locator('.sv-note').first();
    await note.locator('summary').tap();
    await note.locator('details p').first().waitFor();
    assert.doesNotMatch(await note.innerText(),/Suelo de la estancia|€|Suelo ·/);
    if(kind==='detail'){
      assert.match(await note.innerText(),/Franja del lavabo/);
      assert.match(await note.innerText(),/Superficie sin confirmar/);
      assert.doesNotMatch(await note.innerText(),/m²/);
    }else{
      const ref=(await stored(p)).notes[0].surface;
      assert.equal(ref.kind,'wall');
      assert.ok(await p.evaluate(({roomId,ref})=>FloorPlanQuantities.room(FloorPlanApp.project,roomId).wallFaces.segments
        .some(s=>s.wallId===ref.wallId&&s.face===ref.face),{roomId,ref}));
    }
  }
  assert.equal(await shotProject(p),initial);
  await p.locator('.sv-share').first().tap();
  assert.equal(await p.locator('[name=includeSurface]').isChecked(),false);
  await p.locator('[name=includeText]').check();
  assert.doesNotMatch(await p.locator('.sv-alert').innerText(),/Franja/);
  await p.locator('[name=includeSurface]').check();
  assert.match(await p.locator('.sv-alert').innerText(),/Franja del lavabo/);
});
test('Inventory · exterior, checked request, protected handoff and original after replacement',async t=>{
  const p=await open(t,true);
  await begin(p);await p.locator('#svUseCurrent').click();
  await fill(p,'Patio');
  const f=p.locator('#svForm');
  await f.locator('[name=kind]').selectOption('door');
  await f.locator('[name=zone]').selectOption('outside');
  await f.locator('[name=label]').fill('QA exterior');
  await f.locator('[name=noOpening]').check();
  const bytes=await p.evaluate(()=>document.createElement('canvas').toDataURL().split(',')[1]);
  await f.locator('[name=photo]').setInputFiles({name:'qa.png',mimeType:'image/png',buffer:Buffer.from(bytes,'base64')});
  await f.locator('img').waitFor();
  for(const name of ['width','height','depth']){
    await f.locator('[name='+name+']').fill('13,5');
    await f.locator('[name='+name+'Source]').selectOption('manual');
    await f.locator('[name='+name+'Check]').check();
  }
  await p.locator('#svSave').click();await wait(p);
  await p.locator('.sv-row').click();
  await f.getByText('Quitar',{exact:true}).click();
  await f.locator('[name=reason]').fill('QA');
  await p.locator('#svSave').click();await wait(p);
  await p.locator('#svAdd').click();await fill(p);
  await p.locator('#svSave').click();await wait(p);
  await p.locator('#svReport').click();
  await p.locator('#svQuote').check();
  await p.locator('[name=scope]').fill('QA · Renovar puerta exterior');
  assert(await p.locator('#svDownload').isDisabled());
  assert(await p.locator('[name=quoteItem]').last().isDisabled());
  await p.locator('[name=quoteItem]').first().check();
  await shot(p,'11-quote');
  const get=async sel=>{
    const [download]=await Promise.all([p.waitForEvent('download'),p.locator(sel).click()]);
    return fs.readFile(await download.path());
  };
  const pdf=await get('#svDownload');
  assert.match(pdf.toString('latin1'),/\/Count 1\b/);
  if(out)await fs.writeFile(path.join(out,'request.pdf'),pdf);
  await p.locator('.sv-foot button').first().click();await wait(p);
  await p.getByText('Trasladar visita',{exact:true}).click();
  await p.locator('#svBackup').click();
  const packet=await get('.sv-card a[download$=".rubikvisit"]');
  assert(!packet.includes('QA exterior'));
  const code=await p.locator('[name=transferKey]').inputValue();
  const seq=(await stored(p)).sequence;
  p.once('dialog',d=>d.accept());
  await p.getByText('Eliminar visita y sus adjuntos',{exact:true}).click();
  await p.getByText('Restaurar visita',{exact:true}).click();
  await p.locator('[name=packet]').setInputFiles({name:'file.rubikvisit',mimeType:'application/octet-stream',buffer:packet});
  await p.locator('[name=transferKey]').fill('x'.repeat(44));
  await p.locator('#svRestore').click();await p.locator('.sv-error').waitFor();
  assert.equal((await stored(p)).sequence,0);
  await p.locator('[name=transferKey]').fill(code);await p.locator('#svRestore').click();await wait(p);
  const restored=await stored(p);
  assert.equal(restored.sequence,seq);assert.equal(restored.items[0].kind,'door');
  await p.locator('.sv-row').first().click();await p.locator('#svForm details summary').click();
  assert.deepEqual(await get('#svForm details a'),Buffer.from(bytes,'base64'));
});
test('Visit · a proposed band stays separate from the room and its price',async t=>{
  const p=await open(t,true);
  await begin(p);
  const id=await p.evaluate(()=>{
    const model=FloorPlanApp.project;
    model.scale.confidence='real'; // synthetic test plan
    return model.rooms.find(r=>RubikVisitSurfaces.targets(model,r.id,FloorPlanQuantities)
      .some(o=>o.wall&&!o.curved&&o.area!==null&&o.wall.heightEndMm===undefined))?.id;
  });
  assert.ok(id);
  await close(p);await p.evaluate(()=>RubikSiteVisit.open('review'));
  const original=await shotProject(p);
  await p.locator('#svNote').tap();
  const f=p.locator('#svNoteForm');
  await f.locator('[name=roomId]').selectOption(id);
  const choice=await f.locator('option[value^="band-"]').first().getAttribute('value');
  await f.locator('[name=surface]').selectOption(choice);
  await f.locator('[name=author]').fill('QA');
  await f.locator('textarea').fill('Revisar con cliente');
  await f.locator('[name=lowCm]').fill('0');
  await f.locator('[name=highCm]').fill('99999');
  await p.locator('#svSaveNote').tap();
  assert.equal((await stored(p)).sequence,0);
  await f.locator('[name=highCm]').fill('120,5');
  await f.getByText('Franja neta propuesta',{exact:false}).waitFor();
  await f.locator('fieldset').first().scrollIntoViewIfNeeded();
  await shot(p,'13-band');
  const breakdown=f.locator('.sv-balance');
  await breakdown.locator('summary').tap();
  await breakdown.scrollIntoViewIfNeeded();
  await shot(p,'15-balance');
  assert.match(await breakdown.innerText(),/Encima · 120,5/);
  assert.doesNotMatch(await breakdown.innerText(),/Debajo/);
  const values=await breakdown.locator('strong').evaluateAll(nodes=>nodes.map(n=>parseFloat(n.innerText.replace(',','.'))));
  assert.ok(Math.abs(values[0]-values[1]-values[2])<0.000002);
  await f.locator('[name=startCm]').fill('2');
  assert.equal(await breakdown.count(),0);
  await f.locator('[name=endCm]').fill('12');
  await breakdown.locator('summary').tap();
  assert.match(await breakdown.innerText(),/Antes del tramo/);
  await breakdown.scrollIntoViewIfNeeded();
  await shot(p,'16-partial');
  await p.locator('#svSaveNote').tap();
  const note=p.locator('.sv-note').first();
  await note.locator('summary').tap();
  await note.getByText('Franja neta propuesta',{exact:false}).waitFor();
  assert.doesNotMatch(await note.innerText(),/€|Cara neta de esta estancia/);
  const ref=(await stored(p)).notes[0].surface;
  assert.equal(ref.kind,'band');assert.equal(ref.highCm,'120,5');assert.equal(ref.startCm,'2');assert.equal(ref.endCm,'12');
  await p.locator('.sv-share').first().tap();
  await p.locator('[name=includeText]').check();
  assert.doesNotMatch(await p.locator('.sv-alert').innerText(),/120,5|m²/);
  await p.locator('[name=includeSurface]').check();
  assert.match(await p.locator('.sv-alert').innerText(),/120,5 cm.*Área neta propuesta.*m²/);
  await close(p);await p.evaluate(()=>RubikSiteVisit.open('review'));
  for(const [x,y] of [[12,18],[10,15]]){
    await p.locator('#svNote').tap();
    await f.locator('[name=roomId]').selectOption(id);
    await f.locator('[name=surface]').selectOption(choice);
    await f.locator('[name=author]').fill('QA');
    await f.locator('textarea').fill('Tramo '+x);
    for(const [name,value] of Object.entries({lowCm:0,highCm:120,startCm:x,endCm:y}))await f.locator('[name='+name+']').fill(String(value));
    await p.locator('#svSaveNote').tap();
    await note.locator('summary').first().tap();
    const compare=note.locator('.sv-compare');
    const check=compare.locator('input').first();
    assert.equal(await check.isChecked(),false);
    await check.check();
    assert.match(await compare.locator('p').innerText(),x===12?/Asignado.*Resto/:/se solapan/);
    await compare.scrollIntoViewIfNeeded();
    await shot(p,'17-group-'+x);
    const saveGroup=compare.locator('button');
    assert.equal(await saveGroup.isDisabled(),x!==12);
    if(x===12){
      const slot=compare.locator('select');
      await slot.selectOption('B');
      assert.equal(await check.isChecked(),false);
      await check.check();
      await saveGroup.tap();
      await compare.waitFor({state:'hidden'});
      await close(p);await p.evaluate(()=>RubikSiteVisit.open('review'));
      await note.locator('summary').first().tap();
      assert.equal(await check.isChecked(),false);
      await slot.selectOption('B');
      assert.equal(await check.isChecked(),true);
      assert.equal(await saveGroup.isDisabled(),true);
      assert.match(await compare.locator('p').innerText(),/Asignado.*Resto/);
      await compare.scrollIntoViewIfNeeded();
      await shot(p,'18-saved-group');
      if(engine==='chromium'){
        const mobile=p.viewportSize();
        await p.setViewportSize({width:1440,height:900});
        await compare.scrollIntoViewIfNeeded();
        await shot(p,'19-group-wide');
        await p.setViewportSize(mobile);
      }
      await slot.selectOption('A');
    }
    await check.uncheck();
    assert.equal(await compare.locator('p').innerText(),'');
  }
  assert.equal(await shotProject(p),original);
});
test('Inventory · linked wall, missing field shortcut, private details and confirmed-only CSV and PDF',async t=>{
  const p=await open(t,true);
  await begin(p);await p.locator('#svUseCurrent').click();
  const id=await p.evaluate(()=>FloorPlanApp.project.rooms.find(r=>RubikVisitSurfaces.targets(FloorPlanApp.project,r.id,FloorPlanQuantities).some(o=>o.wall&&!o.curved)).id);
  await fill(p);const form=p.locator('#svForm');
  await form.locator('[name=planRoom]').selectOption(id);
  await form.locator('[name=planWall]').selectOption('1');
  await form.locator('.sv-surface svg').waitFor();
  await form.locator('[name=connections]').fill('QA-private');
  await form.locator('[name=noOpening]').check();
  for(const [key,value] of [['width','87,61'],['height','46,53']]){
    await form.locator('[name='+key+']').fill(value);
    await form.locator('[name='+key+'Source]').selectOption('manual');
  }
  await form.locator('[name=heightCheck]').check();
  await p.locator('#svSave').tap();await wait(p);
  const item=(await stored(p)).items[0];
  assert.equal(item.roomId,id);assert.ok(item.wall.wallId);
  await p.locator('#svPending summary').tap();
  await p.locator('#svPending').scrollIntoViewIfNeeded();
  await shot(p,'14-pending');
  await p.locator('[data-pending=depth]').tap();
  assert.equal(await p.evaluate(()=>document.activeElement.name),'depth');
  assert.equal(await form.locator('[name=planWall]').inputValue(),'1');
  await p.locator('.sv-foot button').first().tap();await wait(p);
  const [csv]=await Promise.all([p.waitForEvent('download'),p.locator('#svCsv').tap()]);
  const rows=await fs.readFile(await csv.path(),'utf8');
  assert.match(rows,/46,53/);assert.doesNotMatch(rows,/87,61|QA-private/);
  await p.locator('#svReport').tap();
  await p.evaluate(()=>{
    const draw=CanvasRenderingContext2D.prototype.fillText;window.drawn=[];
    CanvasRenderingContext2D.prototype.fillText=function(...args){window.drawn.push(args[0]);return draw.apply(this,args);};
  });
  const [file]=await Promise.all([p.waitForEvent('download'),p.locator('#svDownload').tap()]);
  assert.equal(await file.failure(),null);
  const lines=await p.evaluate(()=>window.drawn.join(' '));
  assert.match(lines,/46,53/);assert.doesNotMatch(lines,/87,61|QA-private/);
  await close(p);await p.goto(url+'#editor');
  await p.locator('#perlaProjectMenu > summary').tap();
  await p.locator('#pmInventory').tap();
  await wait(p);assert.equal(await p.locator('.sv-row').count(),1);
});

test('B1 · separate shower and floor, keep prices absent, save adjacent zones and block overlap',async t=>{
 const p=await open(t,true);await begin(p);
 const id=await p.evaluate(()=>{
   const model=FloorPlanApp.project;
   model.scale.confidence='real';
   return model.rooms.find(r=>FloorPlanQuantities.floorZones(model,r.id,[{x0:0,y0:0,x1:1200,y1:800}])?.status==='ok')?.id;
 });
 assert.ok(id);
 await close(p);await p.evaluate(()=>RubikSiteVisit.open('review'));
 const before=await shotProject(p);
 const f=p.locator('#svNoteForm'),note=p.locator('.sv-note').first();
 for(const [x,right,use] of [[0,80,'shower'],[80,120,'other'],[75,110,'other']]){
   await p.locator('#svNote').tap();
   await f.locator('[name=roomId]').selectOption(id);
   await f.locator('[name=surface]').selectOption('floorZone');
   await f.locator('[name=floorUse]').selectOption(use);
   await f.locator('[name=author]').fill('QA');
   await f.locator('textarea').fill('QA '+x);
   for(const [key,value] of Object.entries({leftCm:x,rightCm:right,topCm:0,bottomCm:80}))await f.locator('[name='+key+']').fill(String(value));
   assert.match(await f.innerText(),/Resto del suelo/);
   if(x===0){
     assert.match(await f.innerText(),/Ducha propuesta · 0,64 m²/);
     await f.locator('svg').scrollIntoViewIfNeeded();await shot(p,'20-shower');
   }
   await p.locator('#svSaveNote').tap();
   await note.locator('summary').first().tap();
   await note.getByText('Resto del suelo',{exact:false}).waitFor();
   assert.doesNotMatch(await note.innerText(),/€|Partida revisada/);
   if(!x)continue;
   const panel=note.locator('.sv-compare');
   await panel.locator('input').first().check();
   assert.match(await panel.innerText(),x===80?/Asignado 0,96 m²/:/se solapan/);
   assert.equal(await panel.locator('button').isDisabled(),x!==80);
   if(x===80){
    await panel.locator('button').tap();await panel.waitFor({state:'hidden'});
    await close(p);await p.evaluate(()=>RubikSiteVisit.open('review'));
    await note.locator('summary').first().tap();
    assert.equal(await panel.locator('input').first().isChecked(),true);
    if(engine==='chromium')await p.setViewportSize({width:1440,height:900});
    await panel.scrollIntoViewIfNeeded();await shot(p,'21-floor-group');
    if(engine==='chromium')await p.setViewportSize({width:390,height:844});
   }
 }
 assert.equal(await shotProject(p),before);
});

test('B2 · exact catalogue variant stays on one proposed zone, stale references never remap',async t=>{
 const p=await open(t,true);await begin(p);
 const id=await p.evaluate(()=>{
   const model=FloorPlanApp.project;
   model.scale.confidence='real';
   return model.rooms.find(r=>FloorPlanQuantities.floorZones(model,r.id,[{x0:0,y0:0,x1:1200,y1:800}])?.status==='ok')?.id;
 });
 const fixture=JSON.parse(await fs.readFile(path.join(__dirname,'../assets/cat-ia/fixtures/pilot-collection.json'),'utf8'));
 const seed=async data=>p.evaluate(raw=>{
   const C=RubikCatalogProduct,studioId=window.RubikCatalogUI?.studioId||'local';
   const c=C.importCollection(C.createCatalog({catalogId:'piloto-sintetico-qa',studioId}),raw,{today:'2026-11-14'}).catalog;
   C.saveCatalog(localStorage,c);
 },data);
 await seed(fixture);
 const reopen=async()=>{await close(p);await p.evaluate(()=>RubikSiteVisit.open('review'));};
 await reopen();
 const before=await shotProject(p);
 for(const left of [0,60]){
   await p.locator('#svNote').tap();
   const f=p.locator('#svNoteForm');
   await f.locator('[name=roomId]').selectOption(id);
   await f.locator('[name=surface]').selectOption('floorZone');
   await f.locator('[name=author]').fill('QA');
   await f.locator('textarea').fill('QA '+left);
   for(const [key,value] of Object.entries({leftCm:left,rightCm:left+60,topCm:0,bottomCm:80}))await f.locator('[name='+key+']').fill(String(value));
   await p.locator('#svSaveNote').tap();await p.locator('#svNote').waitFor();
 }
 const notes=p.locator('.sv-note'),box=notes.first().locator('.sv-product');
 const show=async()=>{await notes.first().locator('summary').first().tap();await box.locator(':scope > summary').tap();};
 await show();
 const select=box.locator('select');
 const walnut=await select.locator('option').filter({hasText:'QA-LUMEN-160-NG'}).getAttribute('value');
 await select.selectOption(walnut);
 await box.getByText('Guardar referencia').tap();await box.waitFor({state:'hidden'});
 await reopen();await show();
 assert.match(await box.locator(':scope > summary').innerText(),/QA-LUMEN-160-NG/);
 assert.equal(await select.inputValue(),walnut);
 assert.doesNotMatch(await box.innerText(),/690|€/);
 await box.scrollIntoViewIfNeeded();await shot(p,'22-product');
 if(engine==='chromium'){
  await p.setViewportSize({width:1440,height:900});
  await box.scrollIntoViewIfNeeded();await shot(p,'23-product-desktop');
 }
 await notes.first().getByText('Material board del proyecto',{exact:true}).tap();
 await p.locator('#mbZoneProducts').tap();
 const zones=p.locator('.sv-zones'),list=zones.locator('select').nth(1),selected=zones.locator('.sv-product');
 await zones.locator('polygon[data-index="1"]').tap();
 assert.match(await selected.locator('summary').first().innerText(),/QA-LUMEN-160-NG/);
 await selected.locator('.sv-sheet summary').tap();
 const sheet=selected.locator('.sv-sheet');await sheet.locator('dl').waitFor({timeout:3000});
 assert.match(await sheet.innerText(),/1600 mm/);
 assert.match(await sheet.innerText(),/Tarifa sintética QA/);
 await sheet.locator('.sv-supplier > summary').tap();
 const evidence=sheet.locator('.sv-supplier');
 await evidence.getByLabel('Enlace HTTPS a la ficha').fill('http://example.test/qa');
 await evidence.getByText('Guardar evidencia comercial',{exact:true}).tap();
 assert.match(await evidence.getByRole('status').innerText(),/enlace HTTPS válido/);
 await evidence.getByLabel('Enlace HTTPS a la ficha').fill('https://example.test/qa');
 await evidence.getByLabel('Emisor de la oferta').fill('Proveedor sintético QA');
 await evidence.getByText('Guardar evidencia comercial',{exact:true}).tap();
 assert.match(await evidence.getByRole('status').innerText(),/emisor, documento y fecha/);
 const csvImport=evidence.locator('.sv-offer-import');
 await csvImport.locator(':scope > summary').tap();
 await csvImport.locator('input[type=file]').setInputFiles({
  name:'oferta-qa.csv',mimeType:'text/csv',
  buffer:Buffer.from('campo;valor\nofferRef;OF-QA-001\nissued;2026-12-13\nexpires;2026-12-13\namount;19,99')
 });
 await csvImport.getByText('Copiar filas seleccionadas',{exact:true}).waitFor();
 assert.equal(await evidence.getByLabel('Documento de oferta',{exact:true}).inputValue(),'');
 assert.equal(await csvImport.locator('input:checked').count(),0);
 for(const id of ['Documento de oferta','Fecha de emisión','Válida hasta']){
  await csvImport.locator('label').filter({hasText:id+' ·'}).locator('input[type=checkbox]').check();
 }
 await csvImport.getByText('Copiar filas seleccionadas',{exact:true}).scrollIntoViewIfNeeded();
 await shot(p,'32-b4-csv');
 await csvImport.getByText('Copiar filas seleccionadas',{exact:true}).tap();
 assert.equal(await evidence.getByLabel('Importe según oferta',{exact:true}).inputValue(),'');
 const xlsx=await p.evaluate(async()=>{
  const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const entries=new Map([
   ['xl/workbook.xml','<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Oferta" sheetId="1" r:id="rId1"/></sheets></workbook>'],
   ['xl/_rels/workbook.xml.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],
   ['xl/worksheets/sheet1.xml','<worksheet xmlns="'+ns+'"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>campo</t></is></c><c r="B1" t="inlineStr"><is><t>valor</t></is></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>scope</t></is></c><c r="B2" t="inlineStr"><is><t>Solo suministro QA</t></is></c></row></sheetData></worksheet>']
  ]);
  const blob=FloorPlanPackage.zip(new Map([...entries].map(([key,value])=>[key,new TextEncoder().encode(value)])),{check:n=>n});
  return Array.from(new Uint8Array(await blob.arrayBuffer()));
 });
 await csvImport.locator('input[type=file]').setInputFiles({
  name:'oferta-qa.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(xlsx)
 });
 const scopeSuggestion=csvImport.getByRole('checkbox',{name:'Alcance de la oferta · Solo suministro QA'});
 await scopeSuggestion.waitFor();
 assert.equal(await evidence.getByLabel('Alcance de la oferta',{exact:true}).inputValue(),'');
 await scopeSuggestion.check();
 await shot(p,'34-b4-xlsx');
 await csvImport.getByText('Copiar filas seleccionadas',{exact:true}).tap();
 assert.equal(await evidence.getByLabel('Alcance de la oferta',{exact:true}).inputValue(),'Solo suministro QA');
 await csvImport.locator(':scope > summary').tap();
 const upload=evidence.getByLabel('PDF de la oferta');
 await upload.setInputFiles({name:'invalid.pdf',mimeType:'application/pdf',buffer:Buffer.from('QA inválido')});
 await evidence.getByText('Guardar evidencia comercial',{exact:true}).tap();
 await evidence.getByRole('status').filter({hasText:'PDF de hasta 10 MB'}).waitFor();
 const quoteStream='BT /F1 14 Tf 50 720 Td (Documento de oferta: OF-QA-001) Tj 0 -24 Td (Importe segun oferta: 19,99) Tj ET';
 const pdfObjects=[
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  '<< /Length '+quoteStream.length+' >>\nstream\n'+quoteStream+'\nendstream'
 ];
 let quotePdf='%PDF-1.4\n';
 const offsets=pdfObjects.map((obj,index)=>{
  const offset=quotePdf.length;
  quotePdf+=(index+1)+' 0 obj\n'+obj+'\nendobj\n';return offset;
 });
 const startXref=quotePdf.length;
 quotePdf+='xref\n0 6\n0000000000 65535 f \n'+offsets.map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+
  'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+startXref+'\n%%EOF\n';
 await upload.setInputFiles({name:'oferta-qa.pdf',mimeType:'application/pdf',buffer:Buffer.from(quotePdf)});
 await csvImport.locator(':scope > summary').tap();
 await csvImport.getByText('Leer texto del PDF de oferta adjunto',{exact:true}).tap();
 const pdfSuggestion=csvImport.getByText('Importe según oferta · 19,99 · página 1',{exact:true});
 await pdfSuggestion.waitFor({timeout:15000});
 assert.equal(await csvImport.locator('input:checked').count(),0);
 await pdfSuggestion.scrollIntoViewIfNeeded();
 await shot(p,'33-b4-pdf-text');
 await csvImport.locator(':scope > summary').tap();
 await evidence.getByText('Guardar evidencia comercial',{exact:true}).tap();
 await evidence.getByRole('status').filter({hasText:'Evidencia local registrada'}).waitFor();
 await sheet.locator(':scope > summary').tap();
 await sheet.locator(':scope > summary').tap();
 await evidence.locator(':scope > summary').tap();
 assert.equal(await evidence.getByLabel('Documento de oferta').inputValue(),'OF-QA-001');
 assert.equal(await evidence.getByLabel('Importe según oferta').inputValue(),'');
 assert.equal(await evidence.getByRole('link',{name:'Descargar PDF guardado'}).getAttribute('download'),'offerPdf.pdf');
 const copied=await p.evaluate(async()=>{
  const C=RubikSiteVisitCore,S=RubikSiteVisitStore;
  const key=C.scope(FloorPlanApp.entryId,FloorPlanApp.project.id);
  const record=await S.read(key);
  const note=record.notes.find(n=>n.files.offerPdf);
  const packet=await S.backup(record,note.revision);
  const restored=await S.restore(packet.blob,packet.code,C.read(undefined,key),note.revision);
  const result=restored.notes.find(n=>n.id===note.id);
  const digest=async blob=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))).join(',');
  return result.commercialEvidence.values.offerRef==='OF-QA-001'&&
    await digest(result.files.offerPdf.blob)===await digest(note.files.offerPdf.blob);
 });
 assert.equal(copied,true);
 await evidence.getByRole('status').scrollIntoViewIfNeeded();
 await shot(p,'31-b4-evidence');
 await sheet.locator('.sv-supplier > summary').tap();
 await sheet.locator(':scope > summary').evaluate(node=>node.scrollIntoView({block:'start'}));
 const plot=zones.locator('.sv-axon');
 const visibleZone=async()=>assert.ok(await plot.evaluate(node=>{
  const r=node.getBoundingClientRect(),b=node.closest('.sv-body').getBoundingClientRect();
  return r.top>=b.top-1&&r.bottom<=b.bottom+1;
 }));
 await visibleZone();await shot(p,'25-catalogue');
 await zones.getByText('Reducir vista').tap();
 assert.equal(await selected.locator('select').inputValue(),walnut);
 await zones.getByText('Ampliar vista').tap();
 assert.equal(await list.evaluate(n=>n.selectedIndex),1);
 await list.selectOption({index:0});
 assert.equal(await selected.locator('select').inputValue(),'');
 await list.selectOption({index:1});
 assert.equal(await selected.locator('select').inputValue(),walnut);
 const review=zones.locator('.sv-review');
 await review.locator('summary').tap();
 await review.getByText('Precio pendiente').waitFor({timeout:3000});
 assert.doesNotMatch(await review.innerText(),/€/);
 const coverage=review.locator('.sv-coverage');
 await coverage.locator('summary').tap();
 await coverage.getByLabel('Tipo de intervención').selectOption('basin');
 await coverage.getByLabel('Grifería',{exact:true}).selectOption('included');
 await coverage.getByText('Guardar revisión de cobertura',{exact:true}).tap();
 assert.match(await coverage.getByRole('status').innerText(),/Indica el documento/);
 await coverage.getByLabel('Referencia del documento revisado').fill('Ficha sintética QA');
 await coverage.getByLabel('¿La grifería incluye la válvula?').selectOption('included');
 await coverage.getByLabel('Válvula',{exact:true}).selectOption('included');
 await coverage.getByText('Guardar revisión de cobertura',{exact:true}).tap();
 assert.match(await coverage.getByRole('status').innerText(),/Posible duplicidad/);
 await coverage.getByRole('status').scrollIntoViewIfNeeded();
 await shot(p,'30-b3-coverage');
 await review.locator(':scope > summary').tap();
 const colour=zones.locator('.sv-colour input');
 await colour.fill('#ba7051');
 await zones.getByText('Girar 3D').tap();
 assert.equal(await zones.locator('polygon.selected').first().evaluate(n=>n.style.fill),'rgb(186, 112, 81)');
 await zones.locator('.sv-colour').scrollIntoViewIfNeeded();await shot(p,'27-colour');assert.equal(await zones.locator('svg circle:not([data-element-index])').count(),1);
 await zones.getByText('Guardar propuesta de color').tap();
 await zones.getByText('Propuesta local guardada', {exact:false}).waitFor();
 await zones.getByText('Quitar prueba').tap();
 await list.selectOption({index:0});
 await list.selectOption({index:1});
 await zones.getByText('Ver color guardado').tap();
 assert.equal(await zones.locator('.sv-colour input').inputValue(),'#ba7051');
 await zones.getByText('Quitar prueba').tap();
 assert.equal(await selected.locator('select').inputValue(),walnut);
 await zones.locator('svg').scrollIntoViewIfNeeded();await shot(p,'24-axon');
 await list.selectOption({index:2});
 await selected.locator('select').selectOption(walnut);
 await selected.getByText('Crear nota para esta superficie').tap();
 const form=p.locator('#svNoteForm');
 assert.equal(await form.locator('[name=surface]').inputValue(),'floor');
 await form.locator('[name=author]').fill('QA');
 await form.locator('textarea').fill('QA vista 3D');
 await p.locator('#svSaveNote').tap();
 await p.locator('#svNote').waitFor();
 const latest=(await stored(p)).notes.at(-1);
 assert.equal(latest.catalogRef.variantId,'nogal');
 assert.equal(latest.surface.kind,'floor');
 await show();
 await notes.nth(2).locator('summary').first().tap();
 assert.match(await notes.nth(2).locator('.sv-product > summary').innerText(),/Vincular producto/);
 fixture.products[1].displayName='QA variante modificada';
 await seed(fixture);await reopen();await show();
 assert.equal(await select.inputValue(),'');
 assert.match(await box.innerText(),/versión guardada/);
 await box.getByText('Desvincular').tap();await box.waitFor({state:'hidden'});
 await reopen();await show();assert.match(await box.innerText(),/Vincular producto/);
 assert.equal(await shotProject(p),before);
});

test('B2 · standalone Material board opens a measured room before any visit',async t=>{
 const p=await open(t,true);await begin(p);await close(p);
 const id=await p.evaluate(()=>{
   const model=FloorPlanApp.project;
   model.scale.confidence='real';
   const room=model.rooms.find(r=>RubikVisitSurfaces.targets(model,r.id,FloorPlanQuantities)
     .some(o=>o.wall&&!o.curved&&o.area>0&&o.wall.heightEndMm===undefined));
   if(room){
    const materialId='qa-b2-plaster';
    model.materials.push({id:materialId,name:'Yeso QA',category:'wall',appearance:{color:'#ece5d7',preset:'surface-white-plaster-02'}});
    for(const target of RubikVisitSurfaces.targets(model,room.id,FloorPlanQuantities))if(target.wall)target.wall.surfaceMaterialId=materialId;
   }
   return room?.id;
 });
 assert.ok(id);
 if(process.env.VISIT_DETAIL){
  await p.waitForFunction(()=>window.FloorPlanAssetUI?.ready);
  await p.evaluate(id=>{
   const model=FloorPlanApp.project;
   const room=model.rooms.find(r=>r.id===id);
   const item=FloorPlanAssetUI.entries.find(e=>e.catalog==='rubik-sota-local'&&e.dimensionsMm&&e.type);
   if(!item)throw Error('Missing local asset fixture');
   const [point]=room.polygon;
   model.objects.push({id:'qa-external',type:item.type,name:item.name,roomId:id,position:{x:point.x+450,y:point.y+450},size:{widthMm:item.dimensionsMm.width,depthMm:item.dimensionsMm.depth,heightMm:item.dimensionsMm.height},rotationDeg:0,assetRef:{catalog:item.catalog,assetId:item.id,catalogRevision:item.revision}});
  },id);
 }
 const before=await shotProject(p);
 await p.evaluate(id=>FloorPlanMoodboardUI.open({visitRoomId:id}),id);
 await p.locator('#mbZoneProducts').tap();
 const zones=p.locator('.sv-zones'),room=zones.locator('select').first();
 await room.waitFor();
 assert.equal(await room.inputValue(),id);
 const index=Number(await zones.locator('polygon[data-index]:not([data-index="0"])').first().getAttribute('data-index'));
 const wall=zones.locator('polygon[data-index="'+index+'"]').first();
 const first=await wall.getAttribute('points');
 await zones.locator('select').nth(1).selectOption(String(index));
 await zones.getByText('Girar 3D').tap();
 assert.notEqual(await wall.getAttribute('points'),first);
 assert.equal(await wall.evaluate(n=>n.classList.contains('selected')),true);
 await zones.getByText('Preparando vista de la estancia…',{exact:true}).waitFor({state:'hidden'});
 await zones.locator('.sv-axon').scrollIntoViewIfNeeded();
 await shot(p,'26-wall');
 await zones.getByText('Ver en planta',{exact:true}).tap();
 assert.equal(await zones.locator('select').nth(1).inputValue(),String(index));
 await zones.getByText('Preparando vista de la estancia…',{exact:true}).waitFor({state:'hidden'});
 await shot(p,'29-plan');
 await zones.getByText('Ver en 3D',{exact:true}).tap();
 await zones.getByText('Preparando vista de la estancia…',{exact:true}).waitFor({state:'hidden'});
 if(engine==='chromium'){
  const img=zones.locator('.sv-axon image');
  if(process.env.VISIT_DETAIL||await img.count()){
   assert.ok(Number(await img.getAttribute('data-furniture',{timeout:2000}))>0);
   assert.equal(await img.getAttribute('data-texture'),'true');
   assert.ok(Number(await img.getAttribute('data-wall-textures'))>0);
   if(process.env.VISIT_DETAIL)assert.equal(await img.getAttribute('data-external'),'1');
   await p.setViewportSize({width:1440,height:960});
   await shot(p,'28-room');
  }
 }
 assert.equal(await shotProject(p),before);
 assert.equal((await stored(p)).sequence,0);
});

test('B2 · the example bathroom has four wall groups and a selectable canvas before calibration', async t=>{
  const p=await open(t);
  await p.locator('#welcomeExample').click();
  await p.evaluate(()=>FloorPlanMoodboardUI.open({visitRoomId:'rom_mbath'}));
  await p.locator('#mbZoneProducts').click();
  const zones=p.locator('.sv-zones'), list=zones.locator('.sv-inspector select').first();
  await list.waitFor();
  assert.equal(await list.locator('optgroup[label^="Pared en planta"]').count(),4);
  assert.equal(await list.locator('optgroup[label^="Pared en planta"] option').count(),10);
  const polygon=zones.locator('.sv-axon polygon[data-index="4"]').first();
  await polygon.waitFor();
  await polygon.evaluate(node=>node.dispatchEvent(new MouseEvent('click',{bubbles:true})));
  assert.equal(await list.inputValue(),'4');
  assert.match(await zones.locator('.sv-inspector').innerText(),/Medidas sin confirmar/);
  await zones.getByRole('button',{name:'Ver en planta',exact:true}).click();
  assert.equal(await list.inputValue(),'4');
  await zones.locator('.sv-plan-wall.selected').first().waitFor({state:'attached'});
});

test('B2 · partial living room, bedroom and hall walls and return from review',async t=>{
  const p=await open(t,true);
  await p.locator('#welcomeExample').click();
  await p.evaluate(()=>FloorPlanMoodboardUI.open({visitRoomId:'rom_living'}));
  await p.locator('#mbZoneProducts').tap();
  const zones=p.locator('.sv-zones'), room=zones.locator('select').first();
  for(const id of ['rom_living','rom_child','rom_hall']){
    await room.selectOption(id);
    const wall=zones.locator('.sv-axon polygon[data-index="1"]').first();
    await wall.waitFor({state:'attached'});
    await wall.evaluate(node=>node.dispatchEvent(new MouseEvent('click',{bubbles:true})));
    assert.equal(await zones.locator('.sv-inspector select').first().inputValue(),'1');
    assert.match(await zones.locator('.sv-inspector').innerText(),/Superficie sin confirmar/);
  }
  await zones.getByRole('button',{name:'Ver en planta',exact:true}).tap();
  await p.getByRole('button',{name:'Revisar visita',exact:true}).tap();
  await p.getByRole('button',{name:'Volver a Productos por zona'}).tap();
  assert.equal(await room.inputValue(),'rom_hall');
  assert.equal(await zones.locator('.sv-inspector select').first().inputValue(),'1');
  await zones.getByRole('button',{name:'Ver en 3D',exact:true}).waitFor();
  await p.getByRole('button',{name:'Volver a Material board'}).tap();
  await p.locator('#mbZoneProducts').waitFor();
});

test('B2 · all example rooms render linked walls and model elements can be named',async t=>{
  const p=await open(t);
  await p.locator('#welcomeExample').click();
  await p.evaluate(()=>FloorPlanMoodboardUI.open({visitRoomId:'rom_living'}));
  await p.locator('#mbZoneProducts').click();
  const zones=p.locator('.sv-zones'), room=zones.locator('select').first();
  await room.waitFor();
  const ids=await room.locator('option').evaluateAll(options=>options.map(o=>o.value));
  assert.equal(ids.length,13);
  for(const id of ids){
    await room.selectOption(id);
    assert.ok(await zones.locator('polygon[data-index="0"]').count(),id+' needs a floor');
    assert.ok(await zones.locator('polygon[data-index]:not([data-index="0"])').count(),id+' needs linked walls');
  }
  await room.selectOption('rom_living');
  const marker=zones.locator('[data-element-index]').first();
  const index=await marker.getAttribute('data-element-index');
  await marker.evaluate(node=>node.dispatchEvent(new MouseEvent('click',{bubbles:true})));
  assert.equal(await zones.locator('.sv-inspector select').first().inputValue(),index);
  await zones.locator('[name=zoneName]').fill('Elemento de prueba');
  await zones.getByRole('button',{name:'Guardar nombre',exact:true}).click();
  assert.equal(await zones.locator('.sv-axon').getAttribute('data-zone'),'Elemento de prueba');
  await room.selectOption('rom_hall');
  await room.selectOption('rom_living');
  assert.equal(await zones.locator('option').filter({hasText:'Elemento de prueba'}).count(),1);
});

for(const mobile of [false,true])test('Auditoría 14/12 · una obra sin inventario puede iniciar la solicitud '+(mobile?'móvil':'escritorio'),async t=>{
  const p=await open(t,mobile);
  await p.locator('#welcomeExample').click();
  await p.locator('#workArea-budget').click();
  await p.getByRole('button',{name:'Solicitar oferta',exact:true}).click();
  const visit=p.locator('#siteVisitDialog');
  await visit.getByText('Inventario vacío',{exact:true}).waitFor();
  await visit.getByRole('button',{name:'Añadir elemento',exact:true}).waitFor();
});

// Auditoría 14/12 · corte 1 · B3 y B4 desde su ENTRADA en Presupuestar: «Revisar partidas y fichas por zona» abre el
// selector de zonas en la estancia de la nota, «Revisar partida» muestra cantidad y precio (o su pendiente) y la ficha
// comercial de la variante vinculada da paso a «Ficha de fabricante y oferta». El presupuesto sigue siendo uno solo.
test('Auditoría 14/12 · B3/B4 desde Presupuestar: partida y ficha de la zona sin duplicar el presupuesto',async t=>{
 const p=await open(t,true);await begin(p);
 const id=await p.evaluate(()=>{
   const model=FloorPlanApp.project;model.scale.confidence='real';
   return model.rooms.find(r=>FloorPlanQuantities.floorZones(model,r.id,[{x0:0,y0:0,x1:1200,y1:800}])?.status==='ok')?.id;
 });
 assert.ok(id);
 const fixture=JSON.parse(await fs.readFile(path.join(__dirname,'../assets/cat-ia/fixtures/pilot-collection.json'),'utf8'));
 await p.evaluate(raw=>{const C=RubikCatalogProduct,studioId=window.RubikCatalogUI?.studioId||'local';
   C.saveCatalog(localStorage,C.importCollection(C.createCatalog({catalogId:'piloto-sintetico-qa',studioId}),raw,{today:'2026-11-14'}).catalog);},fixture);
 await close(p);await p.evaluate(()=>RubikSiteVisit.open('review'));
 await p.locator('#svNote').tap();
 const f=p.locator('#svNoteForm');
 await f.locator('[name=roomId]').selectOption(id);await f.locator('[name=surface]').selectOption('floorZone');
 await f.locator('[name=author]').fill('QA');await f.locator('textarea').fill('QA B3/B4');
 for(const [key,value] of Object.entries({leftCm:0,rightCm:60,topCm:0,bottomCm:80}))await f.locator('[name='+key+']').fill(String(value));
 await p.locator('#svSaveNote').tap();await p.locator('#svNote').waitFor();
 const note=p.locator('.sv-note').first(),box=note.locator('.sv-product');
 await note.locator('summary').first().tap();await box.locator(':scope > summary').tap();
 const variant=await box.locator('select').locator('option').filter({hasText:'QA-LUMEN-160-NG'}).getAttribute('value');
 await box.locator('select').selectOption(variant);await box.getByText('Guardar referencia').tap();await box.waitFor({state:'hidden'});
 await close(p);
 const lines=()=>p.evaluate(()=>window.FloorPlanBudgetUI.summary().lines.length);
 const before=await lines();
 // Entrada de B3/B4 en Presupuestar (la visita se abrió desde Inicio; al cerrarla se vuelve allí y se sale al editor).
 await p.evaluate(()=>{document.getElementById('welcomeDialog')?.close();FloorPlanProfessionalUI.open('budget');});
 const entry=p.locator('#professionalWorkspace [data-route="budget-zone-products"]:visible').first();await entry.scrollIntoViewIfNeeded();await entry.tap();
 const dialog=p.locator('#siteVisitDialog[open]');await dialog.waitFor();
 const zones=dialog.locator('.sv-zones');await zones.waitFor();
 await zones.locator('select').first().selectOption(id);
 // B3 · Revisar partida: cantidad medida y precio o su pendiente, sin inventar importes.
 const review=zones.locator('details.sv-review');await review.locator('summary').tap();
 const rv=await review.innerText();
 assert.match(rv,/Cantidad medida · [\d.,]+ m²|Cantidad pendiente/);assert.match(rv,/Precio pendiente|Estimación del presupuesto guardado/);
 // B4 · la variante vinculada abre su ficha y la ficha de fabricante y oferta.
 const product=zones.locator('details.sv-product');if(!await product.evaluate(d=>d.open))await product.locator(':scope > summary').tap();
 assert.match(await product.locator(':scope > summary').innerText(),/Producto vinculado · QA-LUMEN-160-NG/);
 await product.locator('details.sv-sheet > summary').tap();
 const supplier=product.locator('details.sv-supplier');await supplier.waitFor();
 assert.equal((await supplier.locator(':scope > summary').innerText()).trim(),'Ficha de fabricante y oferta');
 await shot(p,'auditoria-b3-b4');
 await close(p);
 assert.equal(await lines(),before,'revisar la zona no crea partidas ni otro presupuesto');
});
