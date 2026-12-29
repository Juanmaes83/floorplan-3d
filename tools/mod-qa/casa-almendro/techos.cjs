// Examen Casa Almendro · §6 «Techos»: en el salón de la planta baja (que ya trae uno de cada), añadir, mover y quitar otra
// lámpara de techo, otro riel de cortina y otro aire acondicionado con la sección «Techo y elementos altos» del panel de la estancia (experimental),
// como lo haría una persona: referencia de altura, comprobar, confirmar y guardar. Deshacer/rehacer, 2D, 3D e idioma.
// Uso: URL_=http://127.0.0.1:8123/ OUT=<carpeta> NODE_PATH=<playwright> node tools/mod-qa/casa-almendro/techos.cjs
// Escribe OUT/techos/resultado.json y capturas. Sale con código 1 si algo falla.
'use strict';
const pw=require('playwright'),fs=require('fs'),path=require('path');
const K=require('../../../tests/r02a/editor-kit.cjs');
const DIR=__dirname,U=process.env.URL_||'http://127.0.0.1:8123/',OUT=path.join(process.env.OUT||'.','techos');fs.mkdirSync(OUT,{recursive:true});
const ROOM='rom_almendro-baja-salon',KEY='x-r02a-ceiling',CJK=/[\u3400-\u9fff\uf900-\ufaff]/;
const TIPOS=[['ceilinglight','lámpara de techo'],['curtaintrack','riel de cortina'],['acwall','aire acondicionado']];
const rows=[];let n=0;
const fila=(que,ok,dato)=>{rows.push({n:++n,que,estado:ok?'pasa':'falla',dato});console.log((ok?'PASA ':'FALLA')+' '+que+(dato!==undefined?' · '+JSON.stringify(dato).slice(0,200):''));};
(async()=>{
 const b=await pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const c=await b.newContext({viewport:{width:1440,height:900},locale:'es-ES'}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 const sec=()=>p.locator('section.r02a-ceiling');
 const todos=()=>p.evaluate(k=>(FloorPlanApp.project.extensions?.[k]?.items||[]).map(i=>({id:i.id,type:i.type,x:i.position.x,y:i.position.y,roomId:i.roomId})),KEY);
 const items=async()=>(await todos()).filter(i=>i.roomId===ROOM);
 // La fila de un elemento en la lista de la sección (la sección enumera los de esta estancia, en el orden del proyecto).
 const fila_de=async id=>(await items()).findIndex(i=>i.id===id);
 const shot=async f=>p.screenshot({path:path.join(OUT,f)});
 // Un punto donde el núcleo da «Revisable» para ese tipo (lo que haría una persona tanteando el plano).
 const libre=(type,evitar=[])=>p.evaluate(([room,type,evitar])=>{const P=FloorPlanApp.project,S=RubikCeilingSession,X=RubikCeilingContract,r=P.rooms.find(x=>x.id===room);
  const xs=r.polygon.map(q=>q.x),ys=r.polygon.map(q=>q.y),c=S.CATALOG[type],x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  // Rejilla de la estancia y, para riel y aire, puntos pegados a cada lado (a 60, 130 y 200 mm del borde), en las dos orientaciones.
  const pts=[];for(let i=1;i<14;i++)for(let j=1;j<14;j++)pts.push({x:x0+(x1-x0)*i/14,y:y0+(y1-y0)*j/14});
  for(const off of [60,130,200])for(let i=1;i<20;i++){const f=i/20;pts.push({x:x0+(x1-x0)*f,y:y0+off},{x:x0+(x1-x0)*f,y:y1-off},{x:x0+off,y:y0+(y1-y0)*f},{x:x1-off,y:y0+(y1-y0)*f});}
  for(const rot of [0,90])for(const q of pts){const pos={x:Math.round(q.x),y:Math.round(q.y)};
   if(evitar.some(e=>Math.hypot(e.x-pos.x,e.y-pos.y)<700))continue;
   const req={id:'cei_probe-1',type,position:pos,rotationDeg:rot,size:{widthMm:type==='curtaintrack'?1600:c.widthMm,depthMm:c.depthMm,heightMm:c.heightMm},dropMm:type==='acwall'?200:0,...(type==='curtaintrack'?{curtainLengthMm:2200}:{})}; // 2200: el valor que pone el formulario
   const ev=S.evaluate({project:P,ceiling:X.verticalFor(P,room)||{clearHeightMm:2600,reference:'finished-floor',source:'probe'},request:req,accepted:X.asRequests(P)});
   if(ev.ok&&ev.proposal.roomId===room&&ev.state==='candidate-reviewable'&&!ev.diff.relocated)return {...pos,rot,w:req.size.widthMm};}return null;},[ROOM,type,evitar]);
 const comprobarYGuardar=async()=>{await sec().locator('[data-r02a="check"]').click();const r=await sec().locator('.r02a-result').innerText();
  const bloqueado=await sec().locator('[data-r02a="save"]').isDisabled();await sec().locator('[data-f="confirmed"]').check();await sec().locator('[data-r02a="save"]').click();await p.waitForTimeout(400);return {r:r.split('\n')[0],sinConfirmarNoGuarda:bloqueado};};
 try{
  await p.goto(U,{waitUntil:'domcontentloaded',timeout:60000});await p.waitForSelector('html[data-editor-ready=true]',{timeout:60000});
  await p.setInputFiles('#uploadIn',path.join(DIR,'casa-almendro.json'));
  await p.waitForFunction(()=>window.FloorPlanApp?.levelContext?.levels===2,null,{timeout:30000});await p.waitForTimeout(1200);
  await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});
  await p.locator('button[data-level="lvl_almendro-baja"]').first().click();await p.waitForTimeout(800);
  await K.selectRoom(p,ROOM);await K.openSection(p);
  const texto=await sec().innerText();fila('Sección «Techo y elementos altos» con sus límites, sin chino',/No comprueba la altura de paso/.test(texto)&&!CJK.test(texto),texto.split('\n').slice(0,2).join(' · '));
  // La casa ya trae su referencia de altura (2700 mm desde suelo acabado, con su fuente): se comprueba que se ve y no se cambia.
  fila('Referencia de altura de la planta a la vista',/2700 mm/.test(await sec().locator('.r02a-ref').innerText().catch(()=>'')),await sec().locator('.r02a-ref').innerText().catch(()=>null));
  // La escena 3D, leída con la misma captura que usa la entrega a Blender: cuántas mallas de techo hay (rubik_role).
  const techo3d=async()=>{await p.evaluate(()=>setView('3d'));await p.waitForFunction(()=>FloorPlanApp.viewMode==='3d');await p.waitForTimeout(1800);
   const n=await p.evaluate(async()=>{const c=await View3D.captureScene();return (JSON.stringify(c.doc||c).match(/"ceiling-element"/g)||[]).length;});
   return n;};
  const aplano=async()=>{await p.evaluate(()=>setView('2d'));await p.waitForFunction(()=>FloorPlanApp.viewMode==='2d');await p.waitForTimeout(800);};
  const base3d=await techo3d();await aplano();
  const puestos=(await items()).map(i=>({x:i.x,y:i.y})),nuevos={},inicial=(await items()).length;
  for(const [type,nombre] of TIPOS){
   await K.selectRoom(p,ROOM);await K.openSection(p);
   const pos=await libre(type,puestos);if(!pos){fila(`Añadir ${nombre}: hay un sitio revisable`,false);continue;}
   const ids0=new Set((await items()).map(i=>i.id));
   await sec().locator('[data-f="type"]').selectOption(type);await sec().locator('[data-f="x"]').fill(String(pos.x));await sec().locator('[data-f="y"]').fill(String(pos.y));
   await sec().locator('[data-f="rot"]').fill(String(pos.rot));await sec().locator('[data-f="w"]').fill(String(pos.w));
   const g=await comprobarYGuardar();const nuevo=(await items()).find(i=>!ids0.has(i.id)&&i.type===type);if(nuevo)nuevos[type]=nuevo.id;
   fila(`Añadir ${nombre} (ya había uno; se añade otro)`,!!nuevo&&/^Revisable/.test(g.r)&&g.sinConfirmarNoGuarda,{...g,pos});puestos.push(pos);}
  await shot('01-plano-tres-elementos.png');
  fila('Seis elementos en el salón (tres que traía y tres nuevos), dibujados en el plano',(await items()).length===inicial+3&&await p.locator('#gCeiling [data-state]').count()>=inicial+3,{salon:(await items()).length,plano:await p.locator('#gCeiling [data-state]').count()});
  // Deshacer y rehacer: un paso.
  const antes=(await items()).length;await p.keyboard.press('Control+z');await p.waitForTimeout(300);const tras=(await items()).length;await p.keyboard.press('Control+Shift+z');await p.waitForTimeout(300);
  fila('Deshacer quita el último y rehacer lo devuelve',tras===antes-1&&(await items()).length===antes,{antes,tras});
  // Mover cada uno: editar su posición a otro sitio revisable y guardar.
  for(const [type,nombre] of TIPOS){
   await K.selectRoom(p,ROOM);await K.openSection(p);const id=nuevos[type],idx=await fila_de(id);if(idx<0){fila(`Mover ${nombre}`,false,'no está');continue;}
   const l=await items(),it=l[idx];await sec().locator('[data-r02a="edit"]').nth(idx).click();
   const pos=await libre(type,l.map(i=>({x:i.x,y:i.y})));if(!pos){fila(`Mover ${nombre}: otro sitio revisable`,false);continue;}
   await sec().locator('[data-f="x"]').fill(String(pos.x));await sec().locator('[data-f="y"]').fill(String(pos.y));await sec().locator('[data-f="rot"]').fill(String(pos.rot));
   const g=await comprobarYGuardar();const it2=(await items()).find(i=>i.id===id);
   fila(`Mover ${nombre}`,!!it2&&it2.x===pos.x&&it2.y===pos.y&&(await items()).length===l.length,{de:[it.x,it.y],a:[pos.x,pos.y],r:g.r});}
  await shot('02-plano-movidos.png');
  const con3d=await techo3d();await shot('04-3d.png');
  fila('Vista 3D: los tres nuevos aparecen en la escena',con3d>base3d,{antes:base3d,despues:con3d});
  await aplano();
  for(const [type,nombre] of TIPOS){await K.selectRoom(p,ROOM);await K.openSection(p);const id=nuevos[type],idx=await fila_de(id);
   if(idx<0){fila(`Quitar ${nombre}`,false,'no está');continue;}await sec().locator('[data-r02a="remove"]').nth(idx).click();await p.waitForTimeout(300);
   fila(`Quitar ${nombre}`,!(await items()).some(i=>i.id===id));}
  fila('Quedan los tres que traía la casa',(await items()).length===inicial,{salon:(await items()).length});
  await shot('05-sin-los-nuevos.png');
  const fin3d=await techo3d();fila('Vista 3D: vuelve a la casa de partida',fin3d===base3d,{antes:base3d,final:fin3d});await aplano();
  // Idioma: la sección en inglés sin chino.
  await p.evaluate(()=>window.setLang?.('en'));await p.waitForTimeout(600);await K.selectRoom(p,ROOM);await K.openSection(p);
  const en=await sec().innerText();fila('Sección en inglés, sin chino',/Ceiling and high items/.test(en)&&!CJK.test(en),en.split('\n')[0]);
  const visible=await p.evaluate(()=>document.body.innerText);fila('Página en inglés sin chino visible',!/[\u3400-\u9fff\uf900-\ufaff]/.test(visible));
 }catch(e){fila('error',false,e.message.split('\n')[0]);await shot('error.png').catch(()=>{});}
 fila('Sin errores de página',errs.length===0,errs.slice(0,3));
 fs.writeFileSync(path.join(OUT,'resultado.json'),JSON.stringify({filas:rows},null,1));await b.close();process.exit(rows.every(r=>r.estado==='pasa')?0:1);
})();
