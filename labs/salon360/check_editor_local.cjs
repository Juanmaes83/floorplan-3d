'use strict';
const {launch}=require('./editor_local.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const [file,out,blender,room,mode]=process.argv.slice(2);
(async()=>{
  const s=await launch(file,out,blender,{test:true});
  try{
    const p=s.page;
    const before=await p.evaluate(()=>JSON.stringify(FloorPlanApp.project));
    const visit=process.argv.includes('--visit');
    if(visit){
      await p.click('#moodboardClose');
      await p.evaluate(()=>RubikSiteVisit.open('review'));
      await p.click('#svNote');
      await p.selectOption('#svNoteForm [name=roomId]',room);
      await p.selectOption('#svNoteForm [name=surface]','floor');
      await p.fill('#svNoteForm [name=author]','QA');
      await p.fill('#svNoteForm textarea','Revisar el pavimento');
      await p.click('#svSaveNote');
      await p.click('.sv-note summary');
      await p.locator('.sv-note').getByText('Material board del proyecto',{exact:true}).click();
    }
    async function select(dialog){
      const panel=p.locator(dialog+' [data-room-comparison]');
      const fields=panel.locator('select');
      if(visit&&dialog==='#moodboardDialog'){
        assert.equal(await fields.first().inputValue(),room);
        assert.equal(await fields.nth(2).inputValue(),'');
        assert(await panel.locator('[data-local-film]').isDisabled());
      }else{
        await panel.locator('summary').first().click();
        await fields.first().selectOption(room);
      }
      await fields.nth(1).selectOption('mat_walnut');
      const film=panel.locator('[data-local-film]');
      assert(await film.isDisabled());
      await fields.nth(1).selectOption('mat_wood');
      await fields.nth(2).selectOption('mat_walnut');
      assert(await film.isEnabled());
      await film.click();
      await panel.getByText('Producción local abierta.',{exact:false}).waitFor({timeout:8000});
      console.log('PASS',dialog);
    }
    await select('#moodboardDialog');
    const prod=s.production();
    await prod.waitForSelector(mode==='--reuse'?'#files':'text=Preparado');
    assert.match(await prod.textContent('h1'),/360°/);
    await p.keyboard.press('Escape');
    if(visit)await p.click('#siteVisitDialog .sv-head button');
    await p.click('#workArea-deliver',{timeout:5000});
    await p.click('#professionalWorkspace [data-route=render-flow]',{timeout:5000});
    await select('#renderFlowDialog');
    assert.equal(s.production(),prod);
    assert.equal(await p.evaluate(()=>JSON.stringify(FloorPlanApp.project)),before);
    const outdoor=JSON.parse(before).rooms.find(r=>['terrace','balcony'].includes(r.family));
    if(outdoor){
      assert.equal(await p.evaluate(id=>window.rubikLocalFilm(id,'mat_wood','mat_walnut'),outdoor.id),false);
      const panel=p.locator('#renderFlowDialog [data-room-comparison]');
      const rooms=panel.locator('select').first();
      if(await rooms.locator('option').evaluateAll((opts,id)=>opts.some(o=>o.value===id),outdoor.id)){
        await rooms.selectOption(outdoor.id);
        await panel.locator('select').nth(1).selectOption('mat_wood');
        await panel.locator('select').nth(2).selectOption('mat_walnut');
        assert(await panel.locator('[data-local-film]').isDisabled());
        await panel.getByText('La película local requiere un interior',{exact:false}).waitFor();
      }
      console.log('PASS outdoor eligibility');
    }
    assert.equal(await p.evaluate(()=>window.rubikLocalFilm('../bad','mat_wood','mat_walnut')),false);
    assert.equal(await p.evaluate(id=>window.rubikLocalFilm(id,'mat_walnut','mat_wood'),room),false);
    assert.equal(fs.readdirSync(path.join(out,room)).filter(x=>x.startsWith('attempt-')).length,mode==='--reuse'?1:0);
    if(mode==='--reuse'){
      const known=new Set(fs.readdirSync(out));
      const saved=prod.waitForEvent('download');
      await prod.click('a[href="/salon.mp4"]');
      const temp=await (await saved).path();
      for(let i=0;i<80;i++){
        const folder=fs.readdirSync(out).find(n=>n.startsWith('descarga-')&&!known.has(n));
        if(folder&&fs.existsSync(path.join(out,folder,'salon.mp4'))&&fs.readFileSync(temp).equals(fs.readFileSync(path.join(out,folder,'salon.mp4'))))break;
        if(i===79)throw Error('Missing local download');
        await new Promise(resolve=>setTimeout(resolve,100));
      }
      console.log('PASS saved original');
      await prod.click('#prepare');await prod.waitForSelector('#revoke');
      const client=s.client();
      assert(client);
      const event=client.waitForEvent('download');
      await client.click('button');
      assert.deepEqual(fs.readFileSync(await (await event).path()),fs.readFileSync(temp));
      assert.equal((await prod.request.get(client.url())).status(),404);
      await prod.click('#revoke');await prod.waitForSelector('#revoke',{state:'hidden'});
      await client.reload();await client.waitForSelector('text=Entrega no disponible');
      console.log('PASS P7 transfer, isolated recipient, identical original, revocation');
      await prod.evaluate(()=>{
        Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>false});
      });
      await prod.click('[data-file="salon-preview.mp4"]');
      await prod.waitForSelector('video');
      assert(await prod.isHidden('#share'));
      assert.match(await prod.innerText('#shareStatus'),/Descarga la versión 720p/);
      await prod.click('#clear');
      await prod.evaluate(()=>{
        Object.defineProperty(navigator,'canShare',{value:({files})=>files.length===1});
        Object.defineProperty(navigator,'share',{value:async data=>{
          window.shared=data;
          throw new DOMException('Test','AbortError');
        }});
      });
      await prod.click('[data-file="salon.mp4"]');
      await prod.waitForSelector('#share');
      await prod.waitForFunction(()=>document.querySelector('video').videoHeight===1440);
      assert.equal(await prod.evaluate(()=>window.shared),undefined);
      await prod.click('#share');
      const result=await prod.evaluate(async()=>{
        const f=shared.files[0];
        return [Object.keys(shared),f.name,f.type,Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer())))];
      });
      assert.deepEqual(result,[['files'],'RUBIK-1440p.mp4','video/mp4',Array.from(require('node:crypto').createHash('sha256').update(fs.readFileSync(temp)).digest())]);
      assert.match(await prod.innerText('#shareStatus'),/cancelada/);
      await prod.click('#clear');
      assert(await prod.isHidden('#share'));
      console.log('PASS MP4 review, 720p fallback, original SHA-256, simulated share cancellation');
    }
    if(mode==='--render'){
      await prod.click('#start');
      await prod.waitForFunction(()=>['Archivos verificados','Rodaje interrumpido'].some(t=>document.querySelector('#status').textContent.startsWith(t)),undefined,{timeout:1800000});
      assert.equal(await prod.textContent('#status'),'Archivos verificados');
      console.log('PASS verified film');
    }
    await p.evaluate(()=>{FloorPlanApp.project.name+=' edited'});
    assert.equal(await p.evaluate(id=>window.rubikLocalFilm(id,'mat_wood','mat_walnut'),room),false);
    console.log('PASS stale snapshot refused');
  }finally{await s.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
