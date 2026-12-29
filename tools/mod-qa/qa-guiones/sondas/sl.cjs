process.chdir(process.argv[2]);
(async()=>{const kit=await require(process.argv[2]+'/tests/ux07/kit.cjs').start();const p=await kit.browser.newPage({viewport:{width:1440,height:900}});await p.goto(kit.base);await p.click('html[data-editor-ready=true] #welcomeExample');await p.waitForTimeout(800);
const a=await p.evaluate(()=>JSON.stringify(FloorPlanApp.project));await p.evaluate(()=>FloorPlanProfessionalUI.open('deliver'));await p.waitForTimeout(500);
const b=p.locator('[data-route="story-layers"]').filter({visible:true}).first();console.log('texto',await b.innerText());await b.click();await p.waitForTimeout(1200);
const c=await p.evaluate(()=>JSON.stringify(FloorPlanApp.project));const A=JSON.parse(a),C=JSON.parse(c);for(const k of new Set([...Object.keys(A),...Object.keys(C)]))if(JSON.stringify(A[k])!==JSON.stringify(C[k]))console.log(k,JSON.stringify(A[k])?.slice(0,200),'=>',JSON.stringify(C[k])?.slice(0,200));
console.log('toast',await p.evaluate(()=>document.querySelector('#toast')?.innerText));await kit.stop();})()
