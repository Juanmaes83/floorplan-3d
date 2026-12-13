'use strict';
const {chromium}=require('playwright');
const {routeEditor}=require('./project_capture.cjs');
const {extract}=require('./project_level.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']});
 try{
   const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1440,height:900}});
   await routeEditor(page);
   await page.goto('http://127.0.0.1/index.html');
   await require('../../tests/editor-fixture.cjs')(page);
   const p=extract(Buffer.from(JSON.stringify(require('../../assets/delivery/examples/villa-linde.json'))),'lvl_linde-aprobada-b','rom_linde-b-12');
   await page.evaluate(p=>FloorPlanApp.importProject(p),p);
   await page.click('[data-view="3d"]');
   await page.waitForFunction(()=>document.querySelector('#stage').classList.contains('is3d')&&!document.body.classList.contains('busy'));
   const rows=await page.evaluate(async()=>{
     const before=JSON.stringify(FloorPlanApp.project);
     const {doc}=await View3D.captureScene({stableFrames:20});
     if(before!==JSON.stringify(FloorPlanApp.project))throw Error('Project changed');
     return doc.meshes.filter(m=>m.entity.id==='obj_linde-b-49').map(({bounds:b})=>b.max.map((v,i)=>+(v-b.min[i]).toFixed(4)));
   });
   console.log(rows.filter(r=>Math.max(...r)>.4).slice(0,12));
   assert(rows.some(([x,y,z])=>x<.04&&y>.8&&z>1.4));
   assert(rows.some(([x,y,z])=>x<.05&&y>.44&&y<.49&&z<.1));
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
