/* QA-06: acabado en suelo/pared por el diálogo real, comprobación en malla 3D, deshacer/rehacer/recarga, demolición, noche, cortes. */
const {boot,run,OUT}=require('./lib.cjs');
const wait=(p,ms)=>p.waitForTimeout(ms);
run(async()=>{const {page,w,stop}=await boot();
 await page.evaluate(()=>setLang('es'));
 const apply=async(kind,room,surface,wallId)=>{await page.evaluate(([k,r,wa])=>FloorPlanSurfaceUI.open({kind:k,id:r,wallId:wa}),[kind,room,wallId]);await page.locator('#surfaceCards button').first().waitFor();
  const ids=await page.evaluate(()=>[...document.querySelectorAll('[data-surface]')].map(b=>b.dataset.surface));const id=surface||ids[0];
  await page.click(`[data-surface="${id}"]`);await page.click('#surfaceApply');return {id,open:await page.evaluate(()=>surfaceDialog.open),err:await page.evaluate(()=>document.querySelector('#surfaceError')?.textContent)};};
 console.log('suelo',await apply('floor','rom_master','surface-marble-01'));
 const wid=await page.evaluate(()=>FloorPlanApp.project.walls.find(w=>w.structure!=='load-bearing').id);
 const wids=await page.evaluate(()=>{const p=FloorPlanApp.project;return p.walls.filter(w=>w.status!=='demolished').map(w=>w.id)});
 console.log('pared',await apply('wall','rom_master',null,wids[0]));
 await page.evaluate(()=>setView('3d'));await wait(page,3500);
 const state=()=>page.evaluate(()=>{const p=FloorPlanApp.project;const W=p.walls.filter(w=>w.surfaceMaterialId).map(w=>w.id);return {floor:p.rooms.find(r=>r.id==='rom_master').floorMaterialId,wall:W,metrics:View3D.surfaceMetrics.map?.(m=>[m.id,m.state,m.map?.repeat]),wallMeshes:(typeof View3D.wallMeshes==='function'?View3D.wallMeshes():View3D.wallMeshes)?.filter?.(m=>W.includes(m.wallId||m.userData?.wallId)).length}});
 console.log('3d',JSON.stringify(await state()));
 await page.screenshot({path:OUT+'/m6-3d.png'});
 for(const [n,f] of [['undo',()=>undo()],['undo2',()=>undo()],['redo',()=>redo()],['redo2',()=>redo()]]){await page.evaluate(f);await wait(page,1200);console.log(n,JSON.stringify(await state()));}
 // noche
 await page.evaluate(()=>{document.querySelector('#night3d,#nightBtn,[data-night]')?.click()});
 console.log(await page.evaluate(()=>[...document.querySelectorAll('#view3d button,#view3d select,#view3d input,#view3d summary')].map(b=>b.id||b.textContent.trim()).join('|')));
 console.log(w);
 await page.reload();await page.waitForFunction(()=>window.FloorPlanApp?.project&&window.View3D);await wait(page,1500);
 console.log('recarga',JSON.stringify(await state()), await page.evaluate(()=>[document.body.className,document.querySelector('#welcomeExample')?.checkVisibility()]));
 await stop();});
