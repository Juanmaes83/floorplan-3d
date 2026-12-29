/* QA-10: renderAll frente a tamaño; y con labelAnchor sin las zonas que no tocan la caja de la estancia. ¿Mismo SVG? Además lámina y recarga. */
const {boot,run}=require('./lib.cjs');const fs=require('fs');
const src=fs.readFileSync(__dirname+'/big.cjs','utf8');const gen=src.slice(src.indexOf('LIM=>{'),src.indexOf(',[+process.argv[2]'));
run(async()=>{const {page,w,stop}=await boot();
 for(const lim of [[60,40],[130,80],[320,230],[840,520]]){await page.evaluate(`(${gen})(${JSON.stringify(lim)})`);
 console.log(lim.join('/'),await page.evaluate(()=>{const time=()=>{const t=performance.now();renderAll();return Math.round(performance.now()-t);};renderAll();const a=time(),s=document.querySelector('#gLabels')?.outerHTML;
  const B=globalThis.FloorPlanBuildingCore||globalThis.BuildingCore||globalThis.FloorPlanBuilding;if(!B)return 'sin núcleo '+Object.keys(window).filter(k=>/build/i.test(k));
  window.__o??=B.labelAnchor;let patched=true;const o=window.__o;const f=(poly,at,box,zones,opt={})=>{const m=opt.margin??100,xs=poly.map(v=>v.x),ys=poly.map(v=>v.y),x0=Math.min(...xs,at.x-box.left)-m,x1=Math.max(...xs,at.x+box.right)+m,y0=Math.min(...ys,at.y-box.above)-m,y1=Math.max(...ys,at.y+box.below)+m;const near=z=>z.some(v=>v.x>=x0)&&z.some(v=>v.x<=x1)&&z.some(v=>v.y>=y0)&&z.some(v=>v.y<=y1);return o(poly,at,box,zones.filter(near),{...opt,prefer:(opt.prefer||[]).map(g=>g.filter(near))});};
  try{B.labelAnchor=f;patched=B.labelAnchor===f;}catch(e){patched=false}
  if(!patched)return 'congelado: '+a;const b=time(),s2=document.querySelector('#gLabels')?.outerHTML;B.labelAnchor=o;return JSON.stringify({ahora:a,filtrado:b,mismoSVG:s===s2,len:s?.length});}));}
 await page.click('#openSheet').catch(async()=>page.evaluate(()=>document.getElementById('openSheet').click()));await page.waitForTimeout(1500);console.log('lámina svg',await page.evaluate(()=>{const n=document.querySelector('#sheetDialog svg')?.outerHTML.length;document.querySelector('#sheetDialog').close();return n;}));
 await page.waitForTimeout(3000);const h=await page.evaluate(()=>JSON.stringify(project));await page.reload();await page.waitForFunction(()=>window.FloorPlanApp?.project,null,{timeout:120000});await page.waitForTimeout(3000);
 console.log('recarga igual',h===await page.evaluate(()=>JSON.stringify(project)),await page.evaluate(()=>[project.walls.length,project.objects.length]));console.log(w);await stop();});
