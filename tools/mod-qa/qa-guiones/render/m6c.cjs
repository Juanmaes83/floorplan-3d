const {boot,run,OUT,to3D,to2D}=require('./lib.cjs');const fs=require('fs');
run(async()=>{const {page,w,stop}=await boot();
 fs.writeFileSync(OUT+'/ejemplo.json',await page.evaluate(()=>JSON.stringify(project)));
 require('child_process').execSync('node '+__dirname+'/mkb.cjs',{stdio:'inherit'});
 const save=(n,u)=>fs.writeFileSync(`${OUT}/${n}.png`,Buffer.from(u.split(',')[1],'base64'));
 await to3D(page);
 // 1 sección abierta y captura
 await page.click('#modelCut summary');await page.waitForTimeout(800);
 await page.screenshot({path:OUT+'/m6c-cut-screen.png'});
 const canvas=await page.evaluate(()=>document.querySelector('#view3d,#stage canvas')&&[...document.querySelectorAll('#stage canvas')][0].toDataURL());
 save('m6c-cut-canvas',canvas);
 const [dl]=await Promise.all([page.waitForEvent('download'),page.evaluate(()=>exportPNG())]);await dl.saveAs(OUT+'/m6c-cut-export.png');console.log('nombre',dl.suggestedFilename());
 save('m6c-cut-delivery',await page.evaluate(()=>View3D.deliveryShot({width:1280,height:800}).dataUrl));
 await page.evaluate(()=>stopCut?.()).catch(()=>page.click('#stopCut'));
 // 2 noche
 await page.click('text="Noche"');await page.waitForTimeout(900);await page.screenshot({path:OUT+'/m6c-night.png'});await page.click('text="Noche"');
 // 3 edificio
 await page.evaluate(b=>FloorPlanBuildingUI.importBuilding(b,'Edificio QA',FloorPlanApp.beginFileImport()),JSON.parse(fs.readFileSync(OUT+'/edificio.json')));
 await page.waitForTimeout(4000);console.log('view',await page.evaluate(()=>[viewMode,library.isBuilding(),JSON.stringify(View3D.levelInspect())]));
 await page.evaluate(()=>document.querySelector('#levelViewAll')?.click());await page.waitForTimeout(3000);
 await page.screenshot({path:OUT+'/m6c-b3d.png'});
 await to2D(page);await page.waitForTimeout(500);
 await page.evaluate(()=>FloorPlanBuildingUI.selectLevel?.(library.building().levels[1].id)??document.querySelectorAll('#levelBar [data-level]')[1].click());await page.waitForTimeout(800);
 await page.screenshot({path:OUT+'/m6c-b2d.png'});
 const [d2]=await Promise.all([page.waitForEvent('download'),page.evaluate(()=>exportPNG())]);await d2.saveAs(OUT+'/m6c-b2d-export.png');console.log(d2.suggestedFilename());
 console.log(w);await stop();});
