/* Edificio con escalera (fixture del repo): PNG 2D de la planta alta; acabado por diálogo + recarga; ventana de sección al cambiar de planta. */
const {boot,run,OUT,to3D,to2D}=require('./lib.cjs');const fs=require('fs');
const F=require('../../tests/fixtures/building-fixture.cjs').build().building;for(const l of F.levels){l.project.sourceImages=[];l.project.scale={confidence:'estimated',method:'declared-ratio',declaredRatio:'1:100',note:'QA'};}
fs.writeFileSync(OUT+'/edificio-escalera.json',JSON.stringify(F));
run(async()=>{const {page,w,stop}=await boot();
 await page.evaluate(b=>FloorPlanBuildingUI.importBuilding(b,'X',FloorPlanApp.beginFileImport()),F);await page.waitForTimeout(1200);
 for(const i of [0,1]){await page.evaluate(i=>document.querySelectorAll('#levelBar [data-level]')[i].click(),i);await page.waitForTimeout(500);
  await page.screenshot({path:`${OUT}/m6d-l${i}.png`});
  const [d]=await Promise.all([page.waitForEvent('download'),page.evaluate(()=>exportPNG())]);await d.saveAs(`${OUT}/m6d-l${i}-export.png`);}
 await page.waitForFunction(()=>FloorPlanSurfaces.entries.length);
 await page.evaluate(()=>FloorPlanSurfaceUI.open({kind:'floor',id:project.rooms[0].id}));await page.click('[data-surface="surface-marble-01"]');await page.click('#surfaceApply');
 console.log('tras aplicar',await page.evaluate(()=>[surfaceDialog.open,document.querySelector('#surfaceError')?.textContent,project.rooms[0].floorMaterialId,library.isBuilding(),library.building().levels.map(l=>l.project.rooms[0].floorMaterialId)]));
 await page.evaluate(()=>undo());console.log('undo',await page.evaluate(()=>library.building().levels.map(l=>l.project.rooms[0].floorMaterialId)));await page.evaluate(()=>redo());
 await page.reload();await page.waitForFunction(()=>window.FloorPlanApp?.project&&window.View3D);await page.waitForTimeout(800);
 console.log('recarga',await page.evaluate(()=>[library.isBuilding(),library.building()?.levels.map(l=>l.project.rooms[0].floorMaterialId),project.rooms[0].floorMaterialId,document.querySelector('#projectTitle,#title,.project-name')?.textContent]));
 await to3D(page);await page.evaluate(()=>document.querySelector('#levelViewAll')?.click());await page.waitForTimeout(1500);await page.screenshot({path:OUT+'/m6d-3d.png'});
 console.log(w);await stop();});
