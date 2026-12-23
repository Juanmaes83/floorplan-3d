// Examen Casa Almendro · §6 «Muros curvos e inclinados» con casa-almendro-curva.json (formato 2.x).
//  - integrado: el estado real (Preview y local por defecto). Debe abrirse, verse en 2D y 3D, medirse, exportarse y avisar
//    con claridad de que no se puede editar.
//  - activo: SOLO en local (127.0.0.1), con globalThis.RUBIK_OP07_STATE='active' puesto por esta prueba en la página.
//    Curvar, inclinar, dividir, guardar, recargar, presupuestar y exportar DXF. No se activa nada en el código.
// Uso: URL_=<url> OUT=<carpeta> NODE_PATH=<playwright> node tools/mod-qa/casa-almendro/curvas.cjs integrado|activo
'use strict';
const pw=require('playwright'),fs=require('fs'),path=require('path');
const MODO=process.argv[2],U=process.env.URL_||'http://127.0.0.1:8123/';
if(!['integrado','activo'].includes(MODO))throw Error('modo: integrado | activo');
if(MODO==='activo'&&!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(U))throw Error('el modo activo solo se prueba en local');
const OUT=path.join(process.env.OUT||'.','curvas',MODO+(process.env.ETIQUETA?'-'+process.env.ETIQUETA:''));fs.mkdirSync(OUT,{recursive:true});
const ARCHIVO=path.join(__dirname,'casa-almendro-curva.json'),CURVO='wal_almendro-baja-11',INCLINADO='wal_almendro-baja-arco-8';
const CJK=/[\u3400-\u9fff\uf900-\ufaff]/;
const rows=[];let n=0;
const fila=(que,estado,dato)=>{rows.push({n:++n,que,estado,dato});console.log(estado.toUpperCase().padEnd(13)+que+(dato!==undefined?' · '+JSON.stringify(dato).slice(0,260):''));};
const ok=(que,cond,dato)=>fila(que,cond?'pasa':'falla',dato);
(async()=>{
 const b=await pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const c=await b.newContext({viewport:{width:1440,height:900},locale:'es-ES',acceptDownloads:true}),errs=[];
 if(MODO==='activo')await c.addInitScript(()=>{globalThis.RUBIK_OP07_STATE='active';});
 const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
 const shot=f=>p.screenshot({path:path.join(OUT,f)});
 const toasts=[];await p.exposeFunction('__toast',t=>toasts.push(t));
 const abrir=async()=>{await p.waitForSelector('html[data-editor-ready=true]',{timeout:90000});await p.waitForTimeout(1200);
  await p.evaluate(()=>{const t=document.getElementById('toast');if(t&&!t.__obs){t.__obs=1;new MutationObserver(()=>{const s=t.textContent.trim();if(s)__toast(s);}).observe(t,{childList:true,characterData:true,subtree:true});}});};
 const cerrar=()=>p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
 const estado=()=>p.evaluate(([cv,inc])=>{const P=FloorPlanApp.project,w=P.walls;return {op07:FloorPlanCore.op07State(),activo:FloorPlanCore.wallFeaturesActive(),plantas:FloorPlanApp.levelContext?.levels||null,
  id:P.id,nombre:window.FloorPlanDisplayName?FloorPlanDisplayName(P.name,'project'):'(sin traductor)',formato:P.schemaVersion,muros:w.length,curvo:!!w.find(x=>x.id===cv)?.curve,inclinado:w.find(x=>x.id===inc)?.heightEndMm??null,guardado:document.querySelector('#perlaSaved')?.innerText.trim()};},[CURVO,INCLINADO]);
 const util=()=>p.evaluate(()=>{const t=document.body.innerText.match(/Superficie útil\s*([\d.,]+)\s*m²/);return t?t[1]:null;});
 try{
  await p.goto(U);await abrir();await cerrar();
  const antes=await estado();
  ok(`Estado de la función: ${MODO==='activo'?'activa por la prueba (solo en local)':'sin activar (como en la Preview)'}`,MODO==='activo'?antes.op07==='active'&&antes.activo:antes.op07==='integrated'&&!antes.activo,{op07:antes.op07,activo:antes.activo});
  toasts.length=0;await p.setInputFiles('#uploadIn',ARCHIVO);await p.waitForTimeout(5000);
  const tras=await estado(),abre=tras.plantas===2&&/^2\./.test(tras.formato)&&tras.curvo;
  ok('Subir casa-almendro-curva.json: se abre con sus 2 plantas, la fachada curva y el muro inclinado',abre,{plantas:tras.plantas,formato:tras.formato,curvo:tras.curvo,inclinado:tras.inclinado,aviso:toasts.slice(-1)[0]});
  await shot('01-tras-subir.png');
  if(!abre){
   const aviso=toasts.find(t=>/curvos e inclinados/.test(t))||'';
   ok('Lo guardado no cambia al rechazarlo',tras.id===antes.id&&tras.muros===antes.muros,{mismoProyecto:tras.id===antes.id,muros:[antes.muros,tras.muros],nombreVisible:tras.nombre});
   fila('El aviso es claro y coherente con lo que pasa',/rechazad/i.test(aviso)&&/puedes abrir y consultar/.test(aviso)?'falla':aviso?'pasa':'falla',{aviso,nota:/puedes abrir y consultar/.test(aviso)?'dice que se puede abrir y consultar, pero el archivo no se ha abierto':undefined});
   // Otra puerta de entrada: Exportar diseño › Importar JSON (la misma función por dentro).
   toasts.length=0;await p.evaluate(()=>{document.querySelector('details.menu')?.setAttribute('open','');});
   const fc=p.waitForEvent('filechooser',{timeout:8000}).catch(()=>null);await p.evaluate(()=>document.querySelector('#importJson')?.click());const ch=await fc;
   if(ch){await ch.setFiles(ARCHIVO);await p.waitForTimeout(4000);const t2=await estado();ok('Por «Importar JSON» tampoco se abre (misma respuesta)',!(t2.plantas===2&&t2.curvo)&&toasts.some(t=>/curvos e inclinados/.test(t)),{aviso:toasts.slice(-1)[0]});}
   else fila('Por «Importar JSON»','no ejecutado',{motivo:'no apareció el selector de archivos'});
   for(const q of ['Verlo en 2D y en 3D','Medirlo','Exportarlo'])fila(q,'no ejecutado',{motivo:'el archivo no se abre'});
  }else{
   // 2D: la fachada curva se dibuja curva (muchos vértices) y el muro inclinado está.
   // Un muro curvo se dibuja como una sucesión de tramos (un polígono por tramo) con la misma marca de muro.
   const pol=await p.evaluate(id=>document.querySelectorAll(`#gWalls [data-wall="${id}"]`).length,CURVO);
   ok('Plano 2D: la fachada curva se dibuja como curva',pol>3,{tramos:pol});
   const m1=await util();ok('Medir: el panel da la superficie útil de la planta',!!m1,{util:m1});
   await p.getByRole('button',{name:'Escena 3D'}).first().click();await p.waitForTimeout(4000);
   const s3=await p.evaluate(async([cv,inc])=>{const d=JSON.stringify(await View3D.captureScene());return {curvo:d.split(cv).length-1,inclinado:d.split(inc).length-1};},[CURVO,INCLINADO]);
   ok('Escena 3D: el muro curvo y el inclinado están en la escena',s3.curvo>0&&s3.inclinado>0,s3);await shot('02-3d.png');
   await p.getByRole('button',{name:'Plano 2D'}).first().click();await p.waitForTimeout(1500);
   if(MODO==='activo'){
    // Tres muros rectos distintos, sin huecos, de la planta baja: uno se curva, otro se inclina y otro se divide.
    const cand=await p.evaluate(()=>{const P=FloorPlanApp.project;return P.walls.filter(w=>!w.curve&&w.heightEndMm===undefined&&w.status!=='demolished'&&!P.openings.some(o=>o.wallId===w.id)&&!/arco|baranda/.test(w.id))
     .map(w=>({id:w.id,l:Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y)})).sort((a,b)=>b.l-a.l).slice(0,3).map(w=>w.id);});
    const [A,B,C]=cand;
    // Pulsar el muro en el plano como una persona; si el toque cae en otra cosa (un mueble encima), se reintenta en otro
    // punto del muro. Se anota qué se seleccionó de verdad.
    const pulsados=[];
    const elegir=async id=>{await p.keyboard.press('Escape');await p.waitForTimeout(300);
     for(const f of [0.5,0.3,0.7,0.15,0.85]){const pt=await p.evaluate(([id,f])=>{const e=document.querySelector(`#gWalls [data-wall="${id}"]`),q=e.getAttribute('points').trim().split(/\s+/).map(s=>s.split(',').map(Number));
       const a=[(q[0][0]+q[3][0])/2,(q[0][1]+q[3][1])/2],b=[(q[1][0]+q[2][0])/2,(q[1][1]+q[2][1])/2],s=e.ownerSVGElement.createSVGPoint();s.x=a[0]+(b[0]-a[0])*f;s.y=a[1]+(b[1]-a[1])*f;
       const r=s.matrixTransform(e.getScreenCTM());return {x:r.x,y:r.y};},[id,f]);
      await p.mouse.click(pt.x,pt.y);await p.waitForTimeout(500);const sel=await p.evaluate(()=>ui.sel);pulsados.push({id,f,sel:sel?.kind+':'+sel?.id});
      if(sel?.kind==='wall'&&sel.id===id&&await p.locator('#wallShape').count())return;await p.keyboard.press('Escape');}
     throw Error('no se pudo seleccionar '+id+' pulsando el plano: '+JSON.stringify(pulsados.slice(-5)));};
    const preciso=async()=>{if(!await p.locator('#wallShapePrecise[open]').count())await p.locator('#wallShapePrecise > summary').click();};
    const muro=id=>p.evaluate(id=>{const w=FloorPlanApp.project.walls.find(x=>x.id===id);return w?{curve:w.curve||null,h:w.heightMm,hEnd:w.heightEndMm??null}:null;},id);
    await elegir(A);await p.locator('#wallShape [data-shape="curve"]').click();await preciso();await p.fill('#wallSagitta','400');await p.click('#wallApplyShape');await p.waitForTimeout(800);
    const a=await muro(A);ok('Curvar un muro recto (flecha 400 mm, desde «Forma del muro»)',!!a?.curve,{muro:A,curva:a?.curve,aviso:await p.locator('#wallShapeStatus').textContent().catch(()=>null)});
    await elegir(B);await preciso();await p.fill('#wallEndHeight','2000');await p.click('#wallApplyShape');await p.waitForTimeout(800);
    const bb=await muro(B);ok('Inclinar un muro (altura al final 2000 mm)',bb?.hEnd===2000,{muro:B,alto:bb?.h,altoFinal:bb?.hEnd});
    const ids=()=>p.evaluate(()=>FloorPlanApp.project.walls.map(w=>w.id)),ids0=await ids(),nm0=ids0.length;
    await elegir(C);await preciso();await p.click('#wallSplit');await p.waitForTimeout(800);
    const ids1=await ids(),nm1=ids1.length,nuevos=ids1.filter(i=>!ids0.includes(i));
    // Dividir conserva el muro original (primer tramo) y crea el segundo tramo con un id nuevo.
    ok('Dividir un muro en dos',nm1===nm0+1&&nuevos.length===1&&!!(await muro(C)),{antes:nm0,despues:nm1,tramoNuevo:nuevos[0]});
    await p.keyboard.press('Control+z');await p.waitForTimeout(600);const nz=await p.evaluate(()=>FloorPlanApp.project.walls.length);
    await p.keyboard.press('Control+Shift+z');await p.waitForTimeout(600);const nr=await p.evaluate(()=>FloorPlanApp.project.walls.length);
    ok('Deshacer y rehacer la división',nz===nm0&&nr===nm1,{deshacer:nz,rehacer:nr});
    await shot('03-curvar-inclinar-dividir.png');
    await p.keyboard.press('Escape');await p.waitForTimeout(600);const m2=await util();fila('Medir tras curvar: la superficie útil se recalcula',m2&&m2!==m1?'pasa':'falla',{antes:m1,despues:m2});
    await p.waitForFunction(()=>/Guardado/.test(document.querySelector('#perlaSaved')?.innerText||''),null,{timeout:15000}).catch(()=>{});
    const g=await estado();ok('Se guarda (aviso «Guardado»)',/Guardado/.test(g.guardado||''),{aviso:g.guardado,formato:g.formato});
    await p.reload();await abrir();await cerrar();
    const r=await estado(),ra=await muro(A),rb=await muro(B),nRel=r.muros;
    ok('Recargar: siguen la curva, la inclinación y la división',!!ra?.curve&&rb?.hEnd===2000&&nRel===nm1&&r.curvo&&r.inclinado===900,{curva:!!ra?.curve,inclinado:rb?.hEnd,muros:nRel,fachada:r.curvo,arco:r.inclinado});
    // Presupuestar: partidas de muros con estas formas.
    await p.click('#workArea-budget').catch(async()=>{await p.evaluate(()=>document.getElementById('workArea-budget')?.click());});await p.waitForTimeout(1200);
    await p.locator('#professionalWorkspace [data-route="budget-edit"]').first().click();await p.waitForTimeout(2500);
    const B_=await p.evaluate(()=>{const B=FloorPlanBudgetUI.budget;return {partidas:B.items.length,muros:B.items.filter(i=>/muro|tabique|fachada|pared|alicat|revoco|pintura/i.test(i.description||'')).map(i=>`${i.description}: ${i.quantity?.value} ${i.quantity?.unit||''}`).slice(0,8)};});
    ok('Presupuestar: el presupuesto se abre con partidas',B_.partidas>0,B_);await shot('04-presupuesto.png');await cerrar();
    await p.click('#workArea-design').catch(()=>{});await p.waitForTimeout(1200);
    const [dl]=await Promise.all([p.waitForEvent('download',{timeout:30000}),p.evaluate(()=>document.getElementById('exportDxf').click())]);
    const f=path.join(OUT,'planta-curva.dxf');await dl.saveAs(f);const t=fs.readFileSync(f,'utf8');
    const polys=t.split(/\n\s*LWPOLYLINE\s*\n/).length-1,arcs=t.split(/\n\s*ARC\s*\n/).length-1,big=Math.max(0,...t.split(/\n\s*LWPOLYLINE\s*\n/).slice(1).map(s=>(s.split(/\n\s*0\s*\n/)[0].match(/\n\s*10\s*\n/g)||[]).length));
    ok('Exportar DXF: el archivo lleva el muro curvo (polilínea con muchos vértices o arco) y no lleva chino',(big>8||arcs>0)&&!CJK.test(t),{bytes:t.length,polilineas:polys,arcos:arcs,maxVertices:big});
   }else{
    // Integrado y abierto: medir, exportar y aviso de que no se puede editar.
    const [dl]=await Promise.all([p.waitForEvent('download',{timeout:30000}),p.evaluate(()=>document.getElementById('exportDxf').click())]);ok('Exportar DXF',!!dl);
    await p.locator(`#gWalls [data-wall="${CURVO}"]`).first().click({force:true});await p.waitForTimeout(800);
    ok('Al elegir el muro curvo no se ofrece editar su forma',!(await p.locator('#wallShape').count()));
   }
  }
  await p.evaluate(()=>setLang('en'));await p.waitForTimeout(800);ok('En inglés, sin chino a la vista',!CJK.test(await p.evaluate(()=>document.body.innerText)));await p.evaluate(()=>setLang('es'));
  ok('Sin errores de página',!errs.length,errs.slice(0,3));
 }catch(e){fila('Error del guion','falla',{error:String(e.message||e).split('\n')[0]});await shot('error.png').catch(()=>{});}
 const json=JSON.stringify(rows,null,1);if(CJK.test(json))throw Error('el resultado lleva caracteres chinos: no se escribe');fs.writeFileSync(path.join(OUT,'resultado.json'),json);await b.close();process.exit(rows.some(r=>r.estado==='falla')?1:0);
})();
