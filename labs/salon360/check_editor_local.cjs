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
    async function select(dialog){
      const panel=p.locator(dialog+' [data-room-comparison]');
      await panel.locator('summary').first().click();
      const fields=panel.locator('select');
      await fields.first().selectOption(room);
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
    await p.click('#workArea-deliver',{timeout:5000});
    await p.click('#professionalWorkspace [data-route=render-flow]',{timeout:5000});
    await select('#renderFlowDialog');
    assert.equal(s.production(),prod);
    assert.equal(await p.evaluate(()=>JSON.stringify(FloorPlanApp.project)),before);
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
