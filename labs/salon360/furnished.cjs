'use strict';
// Synthetic fixtures only. No project uploads or persistent changes.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const kit = require('../../tests/ux07/kit.cjs');
const source = require('../../docs/contracts/examples/floorplan-project-v1.example.json');

function project(wide) {
  const p = structuredClone(source);
  const swatch=process.env.P12_SWATCH==='1';
  p.id = wide ? 'prj_wide' : 'prj_compact';
  p.name = wide ? 'Apartamento amplio' : 'Apartamento compacto';
  p.sourceImages = [];
  p.measurements = [];
  p.scale = {confidence:'estimated',method:'template'};
  delete p.objects[1].assetRef;
  p.objects[1].position.y = 3300;
  if (process.env.P12_NARROW==='1') {
    p.id='prj_narrow';
    p.name='Estudio estrecho';
    p.walls=p.walls.slice(0,4);
    for(const w of p.walls)for(const v of [w.start,w.end]){
      if(v.x)v.x=2880;
      if(v.y)v.y=6000;
    }
    p.rooms=p.rooms.slice(0,1);
    p.rooms[0].polygon=[{x:120,y:120},{x:2760,y:120},{x:2760,y:5880},{x:120,y:5880}];
    p.rooms[0].labelAt={x:1440,y:3000};
    p.openings=p.openings.slice(0,2);
    p.openings[1].offsetMm=2400;
    p.objects=p.objects.slice(0,2);
    p.objects[0].position={x:1440,y:1200};
    p.objects[1].position={x:2250,y:4050};
    p.objects[1].rotationDeg=90;
  } else if (wide) {
    // Stretch only the living area. Translate the entire bathroom with the east wall.
    const shift = point => { if (point.x >= 4100) point.x += 1600; };
    for (const w of p.walls) { shift(w.start); shift(w.end); }
    for (const room of p.rooms) { room.polygon.forEach(shift); if(room.labelAt) shift(room.labelAt); }
    for (const item of p.objects) shift(item.position);
    p.objects[0].position.x = 4550;
    p.objects[1].position.x = 1750;
  }
  if(swatch){
    assert.equal(p.id,'prj_narrow','Use P12_NARROW=1 for the synthetic swatch');
    p.id='prj_swatch';
  }
  return p;
}

async function exportPair(env,wide,dir) {
  const context = await env.browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*',r=>r.request().url().startsWith(env.base)?r.continue():r.abort());
    await page.goto(env.base);
    await require('../../tests/editor-fixture.cjs')(page);
    const p = project(wide);
    await page.evaluate(p=>{
      for (const id of ['mat_wood','mat_walnut']) {
        const mat = FloorPlanApp.project.materials.find(m=>m.id===id);
        if (!mat) throw Error('Missing finish '+id);
        const copy=structuredClone(mat);
        if(p.id==='prj_swatch')copy.appearance.repeatMm={x:900,y:450};
        p.materials.push(copy);
      }
      FloorPlanApp.importProject(p);
    },p);
    await page.waitForFunction(id=>FloorPlanApp.project.name===id,p.name,{timeout:5000});
    await page.locator('[data-view="3d"]').click();
    await page.waitForFunction(()=>document.querySelector('#stage').classList.contains('is3d') && !document.body.classList.contains('busy'));
    for (const finish of ['mat_wood','mat_walnut']) {
      const encoded = await page.evaluate(async finish=>{
        const variant=structuredClone(FloorPlanApp.project);
        variant.rooms.find(r=>r.id==='rom_living').floorMaterialId=finish;
        FloorPlanApp.importProject(variant);
        const snapshot=JSON.stringify(FloorPlanApp.project);
        const {doc}=await View3D.captureScene({textures:true,stableFrames:20});
        const images=new Map();
        const swatch=variant.id==='prj_swatch';
        const living=doc.meshes.find(m=>m.entity.id==='rom_living' && m.material.map);
        let digest=null;
        for(const t of doc.texturesTransport.textures){
          const c=document.createElement('canvas');
          c.width=t.width;c.height=t.height;
          c.getContext('2d').drawImage(t.source.image,0,0);
          const replace=swatch && t.id===living.material.map.texture;
          if(replace){
            const ctx=c.getContext('2d');
            ctx.fillStyle=finish==='mat_wood'?'#bc7056':'#397775';
            ctx.fillRect(0,0,c.width,c.height);
            ctx.fillStyle='#efe4cb';
            ctx.fillRect(0,0,c.width,c.height/50);
            ctx.fillRect(0,0,c.width/100,c.height);
            ctx.fillRect(c.width/8,c.height/4,c.width/8,c.height/4);
          }
          const bytes=new Uint8Array(await (await new Promise(r=>c.toBlob(r,'image/png'))).arrayBuffer());
          if(replace)digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
          images.set(t.id,bytes);
        }
        let transport=doc;
        if(swatch){
          const map=living.material.map;
          if(doc.meshes.filter(m=>m.material.map?.texture===map.texture).length!==1)
            throw Error('Swatch cannot replace a shared map');
          const repeat=variant.materials.find(m=>m.id===finish).appearance.repeatMm;
          const tileMetres=[repeat.x/1000,repeat.y/1000];
          const [sx,sy]=map.tileMetres;
          if(sx!==1.8||sy!==.36)throw Error('Review procedural floor scale');
          // Only the isolated synthetic map. Preserve the glTF vertical origin.
          const adjusted={...living,material:{...living.material,map:{...map,tileMetres}},
            uvs:living.uvs.map(([u,v])=>[u*sx/tileMetres[0],1-(1-v)*sy/tileMetres[1]])};
          transport={...doc,meshes:doc.meshes.map(m=>m===living?adjusted:m)};
        }
        const glb=RubikSceneCapture.toGLB(transport,{textures:true,images});
        if(JSON.stringify(FloorPlanApp.project)!==snapshot) throw Error('Capture mutated project');
        let data='';
        for(let i=0;i<glb.length;i+=32768)data+=String.fromCharCode(...glb.subarray(i,i+32768));
        return {base64:btoa(data),digest};
      },finish);
      const data=Buffer.from(encoded.base64,'base64');
      if(p.id==='prj_swatch'){
        assert.match(encoded.digest,/^[0-9a-f]{64}$/);
        fs.writeFileSync(path.join(dir,p.id+'-'+finish+'.sha256'),encoded.digest,{flag:'wx'});
      }
      fs.writeFileSync(path.join(dir,p.id+'-'+finish+'.glb'),data,{flag:'wx'});
      console.log(p.id,finish,data.length);
    }
    assert.deepEqual(errors,[]);
  } finally { await context.close(); }
}

(async()=>{
  const dir=process.cwd();
  assert.equal(fs.readdirSync(dir).length,0,'Use a new empty directory');
  const env=await kit.start();
  try {
    for(const wide of process.env.P12_NARROW==='1'?[false]:[false,true]) await exportPair(env,wide,dir);
  } finally { await env.stop(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
