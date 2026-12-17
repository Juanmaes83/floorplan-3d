const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 for(const [width,height] of [[1440,900],[390,844],[844,390]]){
 const dir='output/mod5/'+width,size={width,height};
 fs.mkdirSync(dir,{recursive:true});
 const ctx=await browser.newContext({viewport:size,isMobile:width<1000,hasTouch:width<1000,locale:'es-ES',recordVideo:{dir,size}});
 const p=await ctx.newPage();p.setDefaultTimeout(7500);
 p.on('pageerror',e=>console.log(e.message));
 try{
 await p.goto('http://127.0.0.1:8155/');await p.click('#welcomeExample');
 await p.waitForFunction(()=>window.FloorPlanMoodboardUI);
 await p.evaluate(()=>FloorPlanMoodboardUI.open());
 const panel=p.locator('.mb-alternatives'),cmp=p.locator('.mb-compare');
 const button=name=>panel.getByRole('button',{name,exact:true});
 await panel.locator('summary').first().click();
 await button('Crear opciones A, B y C').click();
 await button('Opción A').click();
 await p.locator('.mb-alternatives[open]').waitFor();
 const save=()=>button('Guardar revisión de esta opción').click();
 await save();
 await panel.locator('.mb-revisions details').first().waitFor();
 await p.evaluate(()=>{FloorPlanApp.applyOwnFurniture(project=>{project.objects.pop();project.objects[0].position.x+=125;return {ok:true,project};});});
 await save();
 await panel.locator('.mb-revisions details').nth(1).waitFor();
 await cmp.locator('summary').first().click();
 await cmp.locator('[data-side="0"]').last().click();await cmp.locator('[data-side="1"]').first().click();
 await p.waitForTimeout(300);
 const shot=name=>p.screenshot({path:dir+'/'+name+'.png'});
 await shot('timeline');await button('Comparar').click();
 await cmp.locator('[data-type=removed]').first().click();
 assert.ok(await cmp.locator('.rev-hit').count());await shot('locate');
 await cmp.locator('[data-type=modified]').first().click();
 await cmp.locator('[data-side="0"]').first().click();await cmp.locator('[data-side="1"]').last().click();
 await button('Comparar').click();await cmp.locator('[data-type=added]').first().click();
 await button('3D · Misma cámara').click();
 await cmp.locator('.rev-pair canvas').nth(1).waitFor();
 await cmp.locator('.rev-pair').scrollIntoViewIfNeeded();await shot('pair');
 assert.ok(await p.evaluate(()=>{const d=document.querySelector('#moodboardDialog');return d.scrollWidth<=d.clientWidth+2;}));
 p.once('dialog',d=>d.accept());await button('Restaurar copia').last().click();
 await cmp.locator('.rev-strip>div').nth(2).waitFor();
 assert.ok(await p.evaluate(async()=>{
 const s=RubikSculptRevisionStore,rows=await s.list(FloorPlanApp.entryId),copy=await s.get(rows[0].id);
 return copy.restoredFrom===rows[2].id&&copy.project===(await s.get(rows[2].id)).project&&JSON.parse(copy.project).objects.length===FloorPlanApp.project.objects.length+1;
 }));
 console.log('PASS',width);
 }catch(e){console.log(width,e.stack.slice(0,320),await p.locator('.mb-compare').first().textContent({timeout:300}).catch(()=>''));process.exitCode=1;await p.screenshot({path:dir+'/err.png'});break;}
 finally{await ctx.close();}
 }
 await browser.close();
})();
