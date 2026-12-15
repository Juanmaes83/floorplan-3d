'use strict';
// A single trusted source per ephemeral editor. No public page or listening editor server.
const fs=require('node:fs'),path=require('node:path');
const {spawn}=require('node:child_process');
const {createInterface}=require('node:readline');
const {once}=require('node:events');
const {chromium}=require('playwright');
const {prepare,routeEditor}=require('./project_capture.cjs');
const assert=require('node:assert/strict');

async function launch(file,output,blender,{test=false}={}){
  if(fs.statSync(file).size>4*1024**2)throw Error('Size limit');
  const bytes=fs.readFileSync(file);
  const first=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)).rooms?.[0]?.id;
  const source=prepare(bytes,first);
  const core=require('../../js/project-core').initial();
  const browser=await chromium.launch({headless:test,executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']});
  let delivery, service, production, chosen, opening=false;
  async function close(){
    if(service&&service.exitCode===null)service.kill();
    await browser.close();
  }
  try{
    const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1440,height:900}});
    await routeEditor(page);
    await page.goto('http://127.0.0.1/index.html');
    await require('../../tests/editor-fixture.cjs')(page);
    await page.evaluate(p=>FloorPlanApp.importProject(p),source);
    const snapshot=()=>page.evaluate(()=>JSON.stringify([FloorPlanApp.entryId,FloorPlanApp.project]));
    const original=await snapshot();
    if(JSON.parse(original)[1].id!==source.id)throw Error('Import failed');
    await page.exposeBinding('rubikLocalFilm',async({frame},room,a,b)=>{
      if(opening||frame!==page.mainFrame()||!/^http:\/\/127\.0\.0\.1\/index\.html(#.*)?$/.test(frame.url())
        ||typeof room!=='string'||!/^rom_[a-zA-Z0-9_-]{1,80}$/.test(room)
        ||!source.rooms.some(r=>r.id===room&&r.counted!==false&&!['terrace','balcony'].includes(r.family))||a!=='mat_wood'||b!=='mat_walnut')return false;
      opening=true;
      try{
        for(const id of [a,b]){
          const material=source.materials.find(m=>m.id===id);
          const preset=core.materials.find(m=>m.id===id);
          if(!material||!require('node:util').isDeepStrictEqual(material.appearance,preset.appearance))return false;
        }
        if(original!==await snapshot()||!bytes.equals(fs.readFileSync(file)))return false;
        if(service&&service.exitCode===null){
          if(chosen!==room)return false;
          if(production&&!production.isClosed()){await production.bringToFront();return true}
          // Restart the console only. A surviving worker keeps its own lock.
          const stopped=once(service,'exit');service.kill();await stopped;
        }
        chosen=room;
        const folder=path.join(output,room);
        service=spawn('python',['-B',path.join(__dirname,'servicio.py'),file,folder,
          '--room',room,'--expected-project-sha',require('node:crypto').createHash('sha256').update(bytes).digest('hex'),'--port','0','--blender',blender],{stdio:['ignore','pipe','inherit']});
        const lines=createInterface({input:service.stdout})[Symbol.asyncIterator]();
        const url=(await lines.next()).value;
        assert.match(url,/^http:\/\/127\.0\.0\.1:\d+$/);
        const key=(await lines.next()).value.split(' ').pop();
        if(delivery)await delivery.close();
        production=await browser.newPage({acceptDownloads:true});
        delivery=await require('./local_delivery.cjs').localDelivery(browser,production,url,
          async()=>original===await snapshot()&&bytes.equals(fs.readFileSync(file)));
        production.on('download',async download=>{
          try{
            const name=download.suggestedFilename();
            if(!['salon.mp4','salon-preview.mp4','Salon360.html'].includes(name))return;
            const target=fs.mkdtempSync(path.join(output,'descarga-'));
            await download.saveAs(path.join(target,name));
            console.log('Descarga local guardada en',target);
          }catch{console.error('No se pudo guardar la copia. Conserva la carpeta de producción.')}
        });
        const title=await page.evaluate(id=>View3D.options360().rooms.find(([r])=>r===id)?.[1],room);
        await production.addInitScript(label=>{
          document.addEventListener('DOMContentLoaded',()=>{
            if(document.querySelector('#start'))document.querySelector('h1').textContent=label+' · 360°';
          });
        },title||'Estancia');
        await production.goto(url);
        await production.fill('input',key);
        await production.click('button');
        await production.waitForSelector('#start');
        await production.bringToFront();
        return true;
      }finally{opening=false}
    });
    await page.evaluate(()=>window.FloorPlanMoodboardUI.open());
    browser.on('disconnected',()=>{if(delivery)void delivery.close();if(service&&service.exitCode===null)service.kill()});
    return {page,close,production:()=>production,client:()=>delivery?.client()};
  }catch(e){await close();throw e}
}
module.exports={launch};
if(require.main===module){
  const [file,out,blender]=process.argv.slice(2).map(p=>path.resolve(p));
  launch(file,out,blender).then(session=>{
    console.log('Sesión de prueba temporal. Una estancia por sesión. Los cambios en el editor no se guardan.');
    session.page.on('close',()=>session.close());
  }).catch(()=>{console.error('No se pudo abrir la planta. Comprueba el JSON y las dependencias del piloto.');process.exitCode=1});
}
