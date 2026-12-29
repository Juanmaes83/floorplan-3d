const {chromium}=require('playwright'),D=process.cwd()+'/tools/mod-qa/casa-almendro/';
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader']}),g=await b.newPage({viewport:{width:1440,height:900}});const errs=[];g.on('pageerror',e=>errs.push(e.message));
await g.goto('http://127.0.0.1:8123/index.html');await g.waitForFunction(()=>window.FloorPlanBuildingUI&&window.app?.project||window.FloorPlanBuildingUI,null,{timeout:40000});await g.waitForTimeout(1500);
await g.setInputFiles('#uploadIn',D+'planos/planta-baja.dxf');await g.waitForTimeout(4000);await g.screenshot({path:process.argv[2]+'/dxf.png'});
console.log(await g.evaluate(()=>[...document.querySelectorAll('[role=status],.toast,#toast')].map(e=>e.textContent.trim()).filter(Boolean).slice(0,3).join(' | ')));
await g.setInputFiles('#fileIn',D+'casa-almendro.json');await g.waitForFunction(()=>FloorPlanBuildingUI.context?.levels===2,null,{timeout:20000});
for(const l of await g.evaluate(()=>FloorPlanBuildingUI.building.levels.map(l=>l.id))){await g.evaluate(i=>FloorPlanBuildingUI.selectLevel(i),l);await g.waitForTimeout(800);
 await g.evaluate(()=>[...document.querySelectorAll('button')].find(b=>/^Verificar proyecto/.test(b.textContent.trim())).click());await g.waitForTimeout(600);
 console.log(l,await g.evaluate(()=>[...document.querySelectorAll('#verifyDialog .pd-group')].map(x=>x.dataset.code+' '+x.innerText.replace(/\n/g,' / ').slice(0,150))));await g.evaluate(()=>verifyDialog.close());}
console.log('errores',errs);await b.close();})().catch(e=>{console.error(e);process.exit(1)});
