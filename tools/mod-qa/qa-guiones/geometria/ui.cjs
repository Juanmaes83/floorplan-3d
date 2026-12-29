const {run,compare}=require('./lib.cjs'),fs=require('fs');const D=__dirname+'/ifc/';
const box=[[0,0,6000,0],[6000,0,6000,4000],[6000,4000,0,4000],[0,4000,0,0]],room=[[[50,50],[5950,50],[5950,3950],[50,3950]]];
run(async page=>{
 const st=()=>page.evaluate(()=>({t:document.querySelector('#toast').textContent,levels:FloorPlanBuildingUI.snapshot()?.levels.length||1,w:FloorPlanApp.project.walls.length,o:FloorPlanApp.project.openings.map(o=>[o.kind,o.offsetMm,o.widthMm,o.sillHeightMm,o.heightMm].join('/')).join(' '),r:FloorPlanApp.project.rooms.length}));
 page.on('dialog',async d=>{console.log('  confirm:',d.message().slice(0,200));await d.accept();});
 const up=async(f,all)=>{const id=await page.evaluate(()=>{document.querySelector('#toast').textContent='';return FloorPlanApp.project.id;});await page.setInputFiles('#uploadIn',f);if(all){await page.waitForSelector('#ifcElevation');await page.getByText(all,{exact:true}).click();}
  await page.waitForFunction(()=>!document.body.classList.contains('uploading')&&!/^(Procesando|Leyendo|$)/.test(document.querySelector('#toast').textContent),null,{timeout:20000}).catch(()=>console.log('  (sin aviso final)'));await page.waitForTimeout(500);return st();};
 console.log('4 plantas todas',await up(D+'cota2750.ifc','Importar todas las cotas'));
 await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 console.log('multiplanta todas',await up(D+'multiplanta.ifc','Importar todas las cotas'));
 console.log('ventanal',await up(D+'ventanal.ifc'));console.log('separados',await up(D+'separados.ifc'));
 // Exportación real por botón, tras editar hueco de altura total en extremo
 const adopt=c=>page.evaluate(c=>FloorPlanTraceUI.adoptProject(Q.proj(c),'QA',{origin:'project'}),c);
 const exp=async n=>{await page.evaluate(()=>RubikAssistantUI.open());const [d]=await Promise.all([page.waitForEvent('download'),page.click('#modIfcExport')]);await d.saveAs('/tmp/claude-0/s/600793450675/scratchpad/'+n);await page.evaluate(()=>RubikAssistantUI.close());return '/tmp/claude-0/s/600793450675/scratchpad/'+n;};
 await adopt({walls:box,openings:[[0,'opening',0,1000,0,2700]],rooms:room});let f=await exp('qa-a.ifc');console.log('propio: hueco altura total al inicio',await up(f));
 console.log('   muro',await page.evaluate(()=>JSON.stringify(FloorPlanApp.project.walls[0].start)+JSON.stringify(FloorPlanApp.project.walls[0].end)));
 await adopt({walls:[...box,[2000,2000,3000,2000]],openings:[[4,'window',0,1000,900,1800]],rooms:room});f=await exp('qa-b.ifc');console.log('propio: ventana hasta arriba y ancho completo',await up(f));
 // Edición de muro con ventana (Plano propio)
 await adopt({walls:box,openings:[[0,'window',4000,1200,900,1200]],rooms:room});
 await page.evaluate(()=>document.querySelector('#traceBtn').click());await page.waitForTimeout(300);
 console.log('editores:',await page.evaluate(()=>[...document.querySelectorAll('#tracePanel button,#tracePanel select')].map(b=>b.id||b.textContent).slice(0,60).join('|')));
 await page.screenshot({path:__dirname+'/trace.png'});
});
