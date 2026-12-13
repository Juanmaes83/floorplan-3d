'use strict';
// Private operator bench. Only native, trusted single-floor snapshots. No file server.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require('playwright');
const core=require('../../js/project-core.js');
const root=path.resolve(__dirname,'../..');
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
function prepare(raw,room){
  if(!Buffer.isBuffer(raw)||!raw.length||raw.length>4*1024**2)throw Error('Project size');
  const p=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
  if(p?.schema!=='rubik-sota.floorplan-project'||p.rooms?.length>80||p.walls?.length>600||
     p.objects?.length>300||p.openings?.length>400||p.materials?.length>300)throw Error('Project limits');
  core.validate(p);
  if(p.site||Object.keys(p.extensions||{}).length||p.objects.some(o=>o.assetRef))
    throw Error('Unsupported site, extension or referenced asset');
  if(!p.rooms.some(r=>r.id===room))throw Error('Select an existing room');
  // Do not transport plans, notes or client metadata into the browser.
  for(const key of ['sourceImages','measurements'])p[key]=[];
  // The mesh coordinates are already in mm. Never claim verified measurements
  // on a rendering copy detached from its calibration image.
  if(p.scale.calibration)p.scale={confidence:'estimated',method:'declared-ratio'};
  delete p.app;
  p.name='Proyecto local';
  core.validate(p);
  return p;
}
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
  '.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
async function routeEditor(page){
    await page.route('**/*',async r=>{
      const u=new URL(r.request().url()),name=u.pathname.slice(1);
      const type=mime[path.extname(name)];
      if(u.origin!=='http://127.0.0.1'||!type||!/^([a-z0-9_-]+\/)*[a-z0-9_.-]+$/i.test(name)
        ||!fs.existsSync(path.join(root,name)))return r.abort();
      return r.fulfill({path:path.join(root,name),contentType:type});
    });
}
async function capture(raw,room){
  const project=prepare(raw,room);
  const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1440,height:900}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await routeEditor(page);
    await page.goto('http://127.0.0.1/index.html');
    await require('../../tests/editor-fixture.cjs')(page);
    await page.evaluate(p=>FloorPlanApp.importProject(p),project);
    await page.waitForFunction(id=>FloorPlanApp.project.id===id,project.id,{timeout:5000});
    await page.locator('[data-view="3d"]').click();
    await page.waitForFunction(()=>document.querySelector('#stage').classList.contains('is3d')&&!document.body.classList.contains('busy'));
    const manifest={revision:sha(raw),room,inputs:[]};
    for(const preset of ['wood','walnut']){
      const data=await page.evaluate(async ({room,preset})=>{
        const variant=structuredClone(FloorPlanApp.project);
        const id='mat_p12_'+preset;
        if(variant.materials.some(m=>m.id===id))throw Error('Reserved material');
        const material=structuredClone(FloorPlanCore.initial().materials.find(m=>m.appearance.preset===preset));
        material.id=id;
        material.name=preset==='wood'?'Roble':'Nogal';
        variant.materials.push(material);
        variant.rooms.find(r=>r.id===room).floorMaterialId=id;
        FloorPlanApp.importProject(variant);
        if(FloorPlanApp.project.rooms.find(r=>r.id===room).floorMaterialId!==id)throw Error('Material not applied');
        const snapshot=JSON.stringify(FloorPlanApp.project);
        const {doc}=await View3D.captureScene({textures:true,stableFrames:20});
        const target=doc.meshes.find(m=>m.entity.id===room&&m.entity.role==='room'&&m.material.map?.uv);
        if(!target||doc.meshes.length>12000)throw Error('Missing floor or too complex');
        const images=new Map();
        for(const t of doc.texturesTransport.textures){
          const c=document.createElement('canvas');
          c.width=t.width;c.height=t.height;
          c.getContext('2d').drawImage(t.source.image,0,0);
          images.set(t.id,new Uint8Array(await (await new Promise(r=>c.toBlob(r,'image/png'))).arrayBuffer()));
        }
        const glb=RubikSceneCapture.toGLB(doc,{textures:true,images});
        if(JSON.stringify(FloorPlanApp.project)!==snapshot||glb.length>32*1024**2)throw Error('Capture rejected');
        let encoded='';
        for(let i=0;i<glb.length;i+=32768)encoded+=String.fromCharCode(...glb.subarray(i,i+32768));
        return btoa(encoded);
      },{room,preset});
      const bytes=Buffer.from(data,'base64');
      if(errors.length)throw Error('Editor errors');
      fs.writeFileSync(preset+'.glb',bytes,{flag:'wx'});
      manifest.inputs.push(sha(bytes));
    }
    if(new Set(manifest.inputs).size!==2)throw Error('Duplicate captures');
    fs.writeFileSync('pair.json',JSON.stringify(manifest),{flag:'wx'});
  }finally{await browser.close()}
}
module.exports={prepare,routeEditor};
if(require.main===module)capture(fs.readFileSync(0),process.argv[2]).catch(e=>{console.error(e.message);process.exitCode=1});
