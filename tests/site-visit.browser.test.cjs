'use strict';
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
const close=p=>p.locator('#siteVisitDialog .sv-head button').click();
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
  await p.waitForFunction(async key=>!(await RubikSiteVisitStore.has(key)),JSON.stringify(next));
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
