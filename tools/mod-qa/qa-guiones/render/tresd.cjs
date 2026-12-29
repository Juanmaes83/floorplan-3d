/* QA-11: Blueprint/Despiece (lámina), escena GLB/ZIP, IFC. uso: node tresd.cjs <escenario> [lang] */
const {boot,run,OUT,to3D}=require('./lib.cjs');const fs=require('fs');const [,,esc='ejemplo',lang='es']=process.argv;const D=OUT+'/3d-'+esc+'-'+lang;fs.mkdirSync(D,{recursive:true});
run(async()=>{const {page,w,stop}=await boot({lang});
 if(esc==='demolido')await page.evaluate(()=>{const b=snap();project.walls.filter(w=>w.structure!=='load-bearing').slice(0,4).forEach(w=>w.status='demolished');commit(b);renderAll();});
 if(esc==='edificio'||esc==='escalera')await page.evaluate(b=>FloorPlanBuildingUI.importBuilding(b,'X',FloorPlanApp.beginFileImport()),JSON.parse(fs.readFileSync(OUT+(esc==='edificio'?'/edificio.json':'/edificio-escalera.json'))));
 if(esc==='vacio')await page.evaluate(()=>switchProject(library.importProject(project,FloorPlanRoomLayout.blank('Proyecto vacío'),'Proyecto vacío')));
 await page.waitForTimeout(500);await to3D(page);
 if(process.argv[4])await page.evaluate(()=>document.querySelector('#levelViewAll')?.click());
 fs.writeFileSync(D+'/muros.ifc',await page.evaluate(()=>{try{return RubikIfcExport(window.FloorPlanBuildingUI?.snapshot?.()?.levels||[{name:'Planta',project:FloorPlanApp.project,elevationMm:0,offsetMm:{x:0,y:0}}])}catch(e){return 'ERR '+e.message}}));
 for(const m of ['blueprint','despiece']){const r=await page.evaluate(async m=>{try{const r=await BpdpEntregar.preparar(m,'lamina');const b=new Uint8Array(await r.blob.arrayBuffer());let s='';for(let i=0;i<b.length;i+=30000)s+=String.fromCharCode(...b.subarray(i,i+30000));return {n:r.nombre,b:btoa(s),v:r.vigente}}catch(e){return {e:e.code+' '+e.message}}},m);
  if(r.b)fs.writeFileSync(`${D}/${m}.png`,Buffer.from(r.b,'base64'));console.log(m,r.n||r.e,r.v);}
 const z=await page.evaluate(async()=>{RubikSceneExport.open();await RubikSceneExport.prepare().catch(e=>e.message);const b=await RubikSceneExport.bytes();if(!b)return {st:RubikSceneExport.state,t:document.querySelector('dialog[open]')?.innerText};let s='';for(let i=0;i<b.length;i+=30000)s+=String.fromCharCode(...b.subarray(i,i+30000));return {b:btoa(s),n:RubikSceneExport.result.name}});
 if(z.b)fs.writeFileSync(D+'/escena.zip',Buffer.from(z.b,'base64'));console.log('escena',z.n||JSON.stringify(z));
 console.log(w);await stop();});
