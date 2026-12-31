/* "Subir plano": one picker and drag & drop. The format is detected from the bytes and routed to the existing
   project, ZIP and image flows; other formats are converted locally in the browser. Nothing is uploaded. */
(function(){
 const I=window.FloorPlanIntake,T=window.FloorPlanTracing,$=s=>document.querySelector(s);
 const tx=(es,en)=>L3(es,en,en);
 const traceUI=()=>window.FloorPlanTraceUI,app=()=>window.FloorPlanApp;
 const say=(message,ms=6000)=>toast(message,ms);
 const loaded=new Map(),base=document.baseURI;
 const script=src=>{if(!loaded.has(src))loaded.set(src,new Promise((ok,ko)=>{const s=document.createElement('script');s.src=new URL(src,base).href;s.onload=ok;s.onerror=()=>{loaded.delete(src);ko(Error(tx('No se pudo cargar el conversor local ('+src+'). Revisa la conexión y vuelve a intentarlo.','The local converter ('+src+') could not be loaded. Check the connection and try again.')));};document.head.append(s);}));return loaded.get(src);};
 function pickIfcLevel(levels){
  return new Promise(resolve=>{
   const d=document.createElement('dialog');
   d.className='mod-inspector mod-elevation';d.setAttribute('aria-label',tx('Elegir cota IFC','Choose IFC elevation'));
   const title=document.createElement('h2');title.textContent=tx('Elegir cota IFC','Choose IFC elevation');d.append(title);
   const label=document.createElement('label'),select=document.createElement('select');
   label.textContent=tx('Cotas estimadas de arranque de muros. Elige una o importa el edificio completo. Revisa los huecos.','Estimated elevations where walls start. Choose one or import the whole building. Review the openings.');
   select.id='ifcElevation';
   for(const l of levels)select.add(new Option((l.base/1000).toLocaleString(tx('es','en'))+' m · '+l.count+tx(' muros',' walls'),String(l.key)));
   select.value=String(levels.reduce((a,b)=>a.count>=b.count?a:b).key);
   label.append(select);d.append(label);
   const max=window.FloorPlanBuilding?.LIMITS?.levels??2,all=levels.length<=max;
   if(!all){const note=document.createElement('p');note.className='muted';note.textContent=tx(`El archivo tiene ${levels.length} cotas y un edificio admite ${max} plantas. Importa cada cota por separado.`,`The file has ${levels.length} elevations and a building supports ${max} levels. Import each elevation separately.`);d.append(note);}
   for(const [text,value] of [[tx('Cancelar','Cancel'),''],[tx('Importar cota','Import elevation'),'ok'],...(all?[[tx('Importar todas las cotas','Import all elevations'),'all']]:[])]){
    const b=document.createElement('button');b.type='button';b.className=value?'btn mod-confirm':'btn';b.textContent=text;
    b.onclick=()=>d.close(value);d.append(b);
   }
   d.onclose=()=>{d.remove();resolve(d.returnValue==='all'?'all':d.returnValue==='ok'?Number(select.value):null);};
   document.body.append(d);d.showModal();select.focus();
  });
 }
 async function webIfc(){const W=await import(new URL('vendor/web-ifc/web-ifc-api.js',base).href),api=new W.IfcAPI();api.SetWasmPath(new URL('vendor/web-ifc/',base).href,true);await api.Init();return {W,api};}
 async function pdfjs(){const lib=await import(new URL('vendor/pdfjs/pdf.min.mjs',base).href);lib.GlobalWorkerOptions.workerSrc=new URL('vendor/pdfjs/pdf.worker.min.mjs',base).href;return lib;}
 const stem=name=>(name||'plano').replace(/\.[^.]*$/,'').slice(0,120).trim()||'plano';
 const decodeText=bytes=>{try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{return new TextDecoder('windows-1252').decode(bytes);}};
 const canvasBlob=(canvas,type,quality)=>new Promise(ok=>canvas.toBlob(ok,type,quality));

 // Draws any decoded source on a white canvas within the app raster limits and encodes it under 15 MiB.
 async function rasterFile(source,width,height,name){
  const fit=I.fitRaster(width,height),canvas=document.createElement('canvas');canvas.width=fit.width;canvas.height=fit.height;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,fit.width,fit.height);ctx.drawImage(source,0,0,fit.width,fit.height);
  let blob=await canvasBlob(canvas,'image/png'),type='png';
  for(const quality of [.92,.8,.65]){if(blob&&blob.size<=T.LIMITS.bytes)break;blob=await canvasBlob(canvas,'image/jpeg',quality);type='jpg';}
  if(!blob||blob.size>T.LIMITS.bytes)throw Error(tx('La imagen convertida sigue superando 15 MiB. Exporta una versión más ligera.','The converted image is still over 15 MiB. Export a lighter version.'));
  return {file:new File([blob],`${stem(name)}.${type}`,{type:blob.type}),fit};
 }
 async function bitmap(blob){try{return await createImageBitmap(blob,{imageOrientation:'from-image'});}catch{throw Error(tx('No se pudo decodificar la imagen. Puede estar dañada o usar una variante no compatible.','The image could not be decoded. It may be damaged or use an unsupported variant.'));}}
 function pickPdfPage(total,name){
  const dialog=$('#uploadPdfPage'),input=$('#uploadPdfNumber');input.max=total;input.value=1;$('#uploadPdfInfo').textContent=tx(`«${name}» tiene ${total} páginas. Elige la que contiene la planta.`,`«${name}» has ${total} pages. Choose the one with the floor plan.`);
  return new Promise(resolve=>{dialog.addEventListener('close',()=>{const n=Math.round(Number(input.value));resolve(dialog.returnValue==='ok'&&n>=1&&n<=total?n:null);},{once:true});dialog.returnValue='';dialog.showModal();});
 }

 function pickPdfMode(detected,count){
  const dialog=$('#uploadPdfMode'),input=$('#uploadPdfScale');input.value=detected||100;
  $('#uploadPdfModeInfo').textContent=tx(`La página contiene ${count} trazos vectoriales. Puedes importar los muros, puertas, ventanas y estancias con medidas (escala ${detected?`1:${detected} detectada en el plano`:'no indicada en el plano: compruébala'}) o usarla como imagen para calibrar a mano.`,`The page contains ${count} vector strokes. You can import walls, doors, windows and rooms with dimensions (scale ${detected?`1:${detected} detected on the plan`:'not stated on the plan: check it'}) or use it as an image and calibrate by hand.`);
  return new Promise(resolve=>{dialog.addEventListener('close',()=>{const scale=Math.round(Number(input.value));resolve(dialog.returnValue==='vector'?(scale>=1&&scale<=1000?{mode:'vector',scale}:{mode:'raster'}):dialog.returnValue==='raster'?{mode:'raster'}:null);},{once:true});dialog.returnValue='';dialog.showModal();});
 }
 // The join reader leaves ordinary RoomPlan import unchanged, including its multi-room handling.
 async function readJoinScan(file){
  if(file.size>I.LIMITS.uploadBytes)throw Error(tx('El archivo supera 200 MB. Exporta una planta más ligera.','The file is over 200 MB. Export a lighter plan.'));
  let bytes;
  try{bytes=new Uint8Array(await file.arrayBuffer());}
  catch{throw Error(tx('El navegador no ha podido leer el archivo. Guarda una copia en este dispositivo y selecciónala.','The browser could not read the file. Save a copy on this device and select it.'));}
  if(I.sniff(bytes,file.name)!=='json')throw Error(tx('Este archivo no es un RoomPlan en JSON.','This file is not a RoomPlan JSON.'));
  let value;
  try{value=JSON.parse(decodeText(bytes));}catch{throw Error(tx('El JSON está incompleto o dañado.','The JSON is incomplete or damaged.'));}
  if(I.classifyJson(value)!=='roomplan')throw Error(tx('El JSON no contiene un escaneo RoomPlan.','The JSON does not contain a RoomPlan scan.'));
  const surfaces=['walls','doors','windows','openings'].flatMap(key=>Array.isArray(value[key])?value[key]:[]);
  const stories=new Set(surfaces.map(surface=>surface?.story).filter(story=>story!==undefined));
  if((Array.isArray(value.rooms)&&value.rooms.length>1)||stories.size>1)throw Error(tx('El archivo contiene varias plantas. Exporta una planta por archivo.','The file contains several levels. Export one level per file.'));
  let converted;
  try{converted=I.roomPlanToProject(value,{name:stem(file.name)});}
  catch{throw Error(tx('No se pudo reconstruir la planta de este escaneo.','The plan of this scan could not be rebuilt.'));}
  const {project,report}=converted,notes=[];
  if(Array.isArray(value.objects)&&value.objects.length)notes.push(tx('Los objetos detectados no se importan.','Detected objects are not imported.'));
  if(report.skippedOpenings)notes.push(tx('Huecos sin muro cercano: ','Openings with no wall nearby: ')+report.skippedOpenings+'.');
  return {file,project,notes};
 }
 async function joinSource(file){
  try{return await readJoinScan(file);}
  catch(error){return {file,error:error.message+tx(' Elige otro archivo RoomPlan en JSON. La planta actual no ha cambiado.',' Choose another RoomPlan JSON file. The current plan has not changed.')};}
 }
 const svgNode=(name,attrs)=>{
  const node=document.createElementNS('http://www.w3.org/2000/svg',name);
  for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
  return node;
 };
 function drawRoomPlanJoin(preview,target,result){
  preview.replaceChildren();preview.toggleAttribute('hidden',!result?.view);
  if(!result?.view)return;
  const {addedWalls,targetReference,reference}=result.view;
  const fixed=target.walls.filter(w=>w.status!=='demolished'),walls=[...fixed,...addedWalls];
  const points=walls.flatMap(w=>[w.start,w.end]),xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y,margin=Math.max(w,h)*.06+100;
  preview.setAttribute('viewBox',[x-margin,y-margin,w+2*margin,h+2*margin].join(' '));
  const draw=(list,color)=>list.forEach(wall=>preview.append(svgNode('line',{
   x1:wall.start.x,y1:wall.start.y,x2:wall.end.x,y2:wall.end.y,stroke:color,'stroke-width':wall.thicknessMm
  })));
  draw(fixed,'#344351');draw(addedWalls,'#b24c25');
  const clashes=result.state==='overlap';
  preview.setAttribute('aria-label',clashes?tx('Vista previa bloqueada. La trama señala el escaneo en conflicto y el contorno discontinuo los elementos afectados de la planta.','Preview blocked. The hatch marks the conflicting scan and the dashed outline the affected items of the plan.'):tx('Vista previa de la planta y del escaneo alineado','Preview of the plan and the aligned scan'));
  if(clashes){
   // User-space spacing follows the drawing scale, keeping the pattern legible at each zoom.
   const spacing=Math.max(w,h)*.030,stroke=spacing/5;
   const pattern=svgNode('pattern',{id:'roomPlanConflictHatch',width:spacing,height:spacing,patternUnits:'userSpaceOnUse'});
   pattern.append(svgNode('path',{d:'M '+(-spacing/2)+' '+spacing/2+' L '+spacing/2+' '+(-spacing/2)+' M 0 '+spacing+' L '+spacing+' 0 M '+spacing/2+' '+(spacing*1.5)+' L '+(spacing*1.5)+' '+spacing/2,stroke:'#a3261b','stroke-width':stroke}));
   const defs=svgNode('defs',{});defs.append(pattern);preview.append(defs);
   for(const conflict of result.conflicts){
    for(const [side,rings] of [['fixed',conflict.fixed],['moving',conflict.moving]])for(const ring of rings){
     preview.append(svgNode('polygon',{
      points:ring.map(p=>p.x+','+p.y).join(' '),
      fill:side==='moving'?'url(#roomPlanConflictHatch)':'none',stroke:'#a3261b','stroke-width':2,
      'stroke-dasharray':side==='fixed'?'5 3':'none','vector-effect':'non-scaling-stroke','data-conflict':side
     }));
    }
   }
  }
  const markerSize=Math.max(w,h)*.08;
  for(const [p,letter,color,direction] of [[targetReference,'A','#344351',1],[reference,'B','#b24c25',-1]]){
   const r=Math.max(45,margin*.16),x=p.x+direction*(r+markerSize/3);
   preview.append(svgNode('circle',{cx:p.x,cy:p.y,r,fill:color,stroke:'#fff','stroke-width':2,'vector-effect':'non-scaling-stroke'}));
   const mark=svgNode('text',{x,y:p.y,'text-anchor':direction>0?'start':'end','dominant-baseline':'middle','font-size':markerSize,'font-weight':700,fill:color,stroke:'#fff','stroke-width':r/2,'paint-order':'stroke'});
   mark.textContent=letter;preview.append(mark);
  }
 }
 let replaceJoinScan=null;
 function previewRoomPlan(initial,session,actions){
  const A=window.FloorPlanScanAlignment,target=app().project;
  const dialog=$('#roomPlanJoinDialog'),fixed=$('#roomPlanFixedDoor'),moving=$('#roomPlanMovingDoor');
  const preview=$('#roomPlanJoinPreview'),status=$('#roomPlanJoinStatus'),apply=$('#roomPlanJoinApply');
  const replace=$('#roomPlanReplace'),independent=$('#roomPlanIndependent'),tryPair=$('#roomPlanTryPair');
  const label=app().levelContext?.levelName||nm(target.name);
  $('#roomPlanJoinFloor').textContent=tx('Destino: ','Target: ')+label+tx('. A = plano actual. B = escaneo naranja. Medidas estimadas.','. A = current plan. B = orange scan. Estimated dimensions.');
  const reason={wall:tx('Necesita un muro recto y presente en la planta.','It needs a straight wall that is present on the plan.'),interior:tx('Comunica varias estancias.','It connects several rooms.'),unbounded:tx('No limita con una estancia cerrada.','It does not border an enclosed room.')};
  let source,review,eligible,selection,suggestion,searchState,generation=0,busy=false,problem=null;
  const pair=()=>({targetId:fixed.value,movingId:moving.value});
  const inspect=(ids,details=true)=>{
   try{return review.inspect(ids,{details});}catch{return {state:'failed'};}
  };
  function doorOptions(select,choices){
   select.replaceChildren();
   const labels=[];
   for(const [i,choice] of choices.entries()){
    const {door,rooms,center}=choice;
    const names=rooms.map(room=>roomDisplay(room)).join(' / ');
    const text=tx('Puerta ','Door ')+(i+1)+' · '+(names?names+' · ':'')+door.widthMm+' mm'+(center?' · ('+Math.round(center.x)+', '+Math.round(center.y)+')':'');
    const option=new Option(text+(choice.reason?tx(' · no elegible',' · not eligible'):''),door.id);
    option.disabled=!!choice.reason;select.append(option);
    if(choice.reason)labels.push(text+': '+reason[choice.reason]);
   }
   const first=[...select.options].find(option=>!option.disabled);
   if(first)select.value=first.value;
   else select.prepend(new Option(tx('Sin puertas elegibles','No eligible doors'),'',true,true));
   select.disabled=!first||busy;
   return labels;
  }
  function showStatus(){
   const valid=selection?.state==='compatible'&&!busy&&!problem?.blocks;
   apply.disabled=!valid;apply.classList.toggle('primary',valid);
   apply.textContent=valid?tx('Unir a esta planta','Join to this level'):tx('Unión no disponible','Join not available');
   tryPair.hidden=valid||busy||!suggestion||!!problem?.blocks;
   independent.hidden=valid||busy||!source||!!problem?.blocks;
   replace.disabled=busy;
   let tone='blocked',heading,message;
   if(busy){tone='info';heading=tx('Leyendo el escaneo','Reading the scan');message=tx('La planta actual se conserva.','The current plan is kept.');}
   else if(problem){tone='error';heading=problem.title;message=problem.message;}
   else if(!selection){heading=tx('No hay puertas elegibles','There are no eligible doors');message=tx('Revisa A y B en «Cómo elegir las puertas». Usa un escaneo con una puerta al borde de una estancia cerrada, o impórtalo por separado. La planta actual no ha cambiado.','Check A and B in «How to choose the doors». Use a scan with a door at the edge of an enclosed room, or import it separately. The current plan has not changed.');}
   else if(selection.state==='overlap'){
    heading=tx('Estas puertas hacen que los planos se solapen','These doors make the plans overlap');
    message=tx('Las marcas muestran los muros o estancias afectados. Elige otra pareja o importa el escaneo por separado. La planta actual no ha cambiado.','The marks show the affected walls or rooms. Choose another pair or import the scan separately. The current plan has not changed.');
    if(searchState==='running')message+=tx(' Estamos comprobando las otras parejas.',' Checking the other pairs.');
    if(searchState==='none'){heading=tx('Ninguna pareja compatible','No compatible pair');message=tx('Las puertas disponibles producen solapamiento al intentar unir estos planos. La vista previa marca el solapamiento. Prueba otro escaneo o impórtalo por separado. La planta actual no ha cambiado.','The available doors cause an overlap when joining these plans. The preview marks the overlap. Try another scan or import it separately. The current plan has not changed.');}
    if(searchState==='unconfirmed')message+=tx(' Algunas parejas no se pudieron comprobar.',' Some pairs could not be checked.');
   }else if(selection.state==='scale'){
    heading=tx('La escala del destino impide unir esta planta','The target scale prevents joining this plan');message=tx('Añadir medidas estimadas cambiaría el estado de la escala. Importa el escaneo por separado para conservar las medidas actuales. La planta no ha cambiado.','Adding estimated dimensions would change the scale status. Import the scan separately to keep the current dimensions. The plan has not changed.');
   }else if(valid){
    tone='info';heading=tx('Pareja compatible','Compatible pair');message=tx('Distancia entre ejes de muro: ','Distance between wall axes: ')+selection.view.gapMm+tx(' mm. Diferencia de ancho entre puertas: ',' mm. Width difference between doors: ')+selection.view.widthDifferenceMm+tx(' mm. Revisa la vista previa antes de unir.',' mm. Check the preview before joining.');
   }else{
    heading=['none','unconfirmed'].includes(searchState)?tx('Ninguna pareja se pudo confirmar','No pair could be confirmed'):tx('Esta pareja no se pudo comprobar','This pair could not be checked');
    message=tx('Prueba otra pareja, elige otro escaneo o impórtalo por separado. La planta actual no ha cambiado.','Try another pair, choose another scan or import it separately. The current plan has not changed.');
   }
   status.dataset.tone=tone;
   $('#roomPlanJoinState').textContent=heading;$('#roomPlanJoinMessage').textContent=message;
   $('#roomPlanConflictLegend').hidden=selection?.state!=='overlap';
  }
  function update(){
   const ids=pair();
   selection=ids.targetId&&ids.movingId?inspect(ids):null;
   drawRoomPlanJoin(preview,target,selection);showStatus();
  }
  async function search(){
   if(selection?.state==='compatible'){suggestion=pair();return;}
   if(!selection||selection.state==='scale')return;
   const token=generation,checked=pair();
   let unconfirmed=selection.state==='failed';
   searchState='running';showStatus();
   await new Promise(resolve=>setTimeout(resolve,0));
   let deadline=performance.now()+12;
   for(const targetId of eligible.target)for(const movingId of eligible.scan){
    if(token!==generation||!dialog.open)return;
    if(targetId===checked.targetId&&movingId===checked.movingId)continue;
    const ids={targetId,movingId};
    const state=inspect(ids,false).state;
    if(state==='failed')unconfirmed=true;
    if(state==='compatible'){
     suggestion=ids;searchState='found';showStatus();return;
    }
    if(performance.now()>deadline){
     await new Promise(resolve=>setTimeout(resolve,0));
     deadline=performance.now()+12;
    }
   }
   if(token===generation&&dialog.open){searchState=unconfirmed?'unconfirmed':'none';showStatus();}
  }
  function showSource(next){
   source=next?.project?next:null;
   review=null;
   problem=next?.error?{title:tx('No se pudo leer el escaneo','The scan could not be read'),message:next.error}:null;
   if(source){
    try{review=A.review(target,source.project);}
    catch{problem={title:tx('No se pudo comprobar la planta','The plan could not be checked'),message:tx('Prueba otro escaneo o impórtalo por separado. La planta actual no ha cambiado.','Try another scan or import it separately. The current plan has not changed.')};}
   }
   suggestion=null;searchState=null;
   const count=choices=>choices.filter(choice=>!choice.reason).map(choice=>choice.door.id);
   eligible={target:count(review?.targetDoors||[]),scan:count(review?.scanDoors||[])};
   const rejected=[...doorOptions(fixed,review?.targetDoors||[]).map(text=>'A · '+text),...doorOptions(moving,review?.scanDoors||[]).map(text=>'B · '+text)];
   const list=$('#roomPlanRejectedDoors');
   list.replaceChildren(...rejected.map(text=>{const li=document.createElement('li');li.textContent=text;return li;}));list.hidden=!rejected.length;
   $('#roomPlanDoorEligibility').textContent=review?tx('Puertas elegibles: A ','Eligible doors: A ')+eligible.target.length+tx(' de ',' of ')+review.targetDoors.length+' · B '+eligible.scan.length+tx(' de ',' of ')+review.scanDoors.length+'.':tx('Selecciona un escaneo RoomPlan para comprobar sus puertas.','Select a RoomPlan scan to check its doors.');
   $('#roomPlanJoinFile').textContent=source?(tx('Escaneo: ','Scan: ')+source.file.name+'. '+source.notes.join(' ')):(tx('Archivo: ','File: ')+(next?.file?.name||tx('sin seleccionar','not selected')));
   update();
  }
  replaceJoinScan=async file=>{
   if(busy)return;
   const token=++generation;
   busy=true;fixed.disabled=moving.disabled=true;showStatus();
   const next=await joinSource(file);
   if(token!==generation||!dialog.open)return;
   busy=false;
   if(next.error&&source){
    fixed.disabled=!eligible.target.length;moving.disabled=!eligible.scan.length;
    problem={title:tx('El archivo nuevo no se pudo abrir','The new file could not be opened'),message:next.error+tx(' Puedes seguir con el escaneo anterior, que sigue seleccionado.',' You can continue with the previous scan, which is still selected.')};
    searchState=null;showStatus();search();return;
   }
   showSource(next);search();
  };
  fixed.onchange=moving.onchange=()=>{if(!problem?.blocks)problem=null;update();if(searchState===null)search();};
  replace.onclick=()=>joinInput.click();
  tryPair.onclick=()=>{
   if(!suggestion)return;
   fixed.value=suggestion.targetId;moving.value=suggestion.movingId;problem=null;update();apply.focus();
  };
  function finish(kind){
   if(busy||!source||problem?.blocks)return;
   if(!app().fileImportCurrent(session)){
    problem={title:tx('Cambió la planta abierta','The open level changed'),message:tx('Cancela y abre de nuevo la unión en la planta correcta. La unión no ha cambiado tus datos.','Cancel and open the join again on the right level. The join has not changed your data.'),blocks:true};showStatus();return;
   }
   try{
    if(kind==='join'&&selection?.state==='compatible'){
     const next=A.propose(target,source.project,pair());
     if(next.canApply&&actions.join(next.project)){dialog.close('join');return;}
    }else if(kind==='independent'&&actions.independent(source)){dialog.close('independent');return;}
   }catch{ /* Keep the scan and let the user retry through the same action. */ }
   problem={title:tx('No se pudo guardar','It could not be saved'),message:tx('Comprueba el espacio del navegador y vuelve a intentarlo, o cancela. El escaneo sigue seleccionado.','Check the browser storage and try again, or cancel. The scan is still selected.')};
   showStatus();
  }
  apply.onclick=()=>finish('join');independent.onclick=()=>finish('independent');
  showSource(initial);
  return new Promise(resolve=>{
   dialog.addEventListener('close',()=>{
    ++generation;replaceJoinScan=null;fixed.onchange=moving.onchange=null;
    resolve(dialog.returnValue);
   },{once:true});
   dialog.returnValue='cancel';dialog.showModal();if(!selection)replace.focus();search();
  });
 }
 const converters={
  async pdf(bytes,name,kind,session){
   const lib=await pdfjs(),task=lib.getDocument({data:bytes.slice(),isEvalSupported:false});let doc;try{doc=await task.promise;}catch{await task.destroy();throw Error(tx('No se pudo abrir el PDF. Puede estar protegido con contraseña o dañado.','The PDF could not be opened. It may be password-protected or damaged.'));}
   try{
    if(!app().fileImportCurrent(session))return null;
    const number=doc.numPages>1?await pickPdfPage(doc.numPages,name):1;if(!number)return null;
    const page=await doc.getPage(number),vec=I.pdfVectorExtract(await page.getOperatorList(),lib.OPS),count=vec.rects.length*4+vec.heavy.length;
    if(!app().fileImportCurrent(session))return null;
    if(count>=8){
     const text=await page.getTextContent();if(!app().fileImportCurrent(session))return null;
     const labels=text.items.filter(t=>t.str&&t.str.trim()).map(t=>({text:t.str,point:{x:t.transform[4],y:t.transform[5]}})),choice=await pickPdfMode(I.pdfScaleFromText(labels.map(l=>l.text)),count);
     if(!choice)return null;
     if(choice.mode==='vector'){try{return {...I.pdfToProject(vec,{name:stem(name),scale:choice.scale,labels}),page:number,pages:doc.numPages};}catch(e){say(`${e.message} ${tx('Se importa como imagen.','It is imported as an image.')}`,8000);}}
    }
    const unit=page.getViewport({scale:1}),dpi=300,fit=I.fitRaster(unit.width*dpi/72,unit.height*dpi/72),scale=dpi/72*fit.factor,viewport=page.getViewport({scale});
    const canvas=document.createElement('canvas');canvas.width=Math.floor(viewport.width);canvas.height=Math.floor(viewport.height);const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
    await page.render({canvasContext:ctx,viewport,background:'#ffffff'}).promise;
    const out=await rasterFile(canvas,canvas.width,canvas.height,name);
    return {...out,detail:tx(`PDF página ${number} de ${doc.numPages} a ${Math.round(dpi*fit.factor)} ppp (${canvas.width}×${canvas.height} px)`,`PDF page ${number} of ${doc.numPages} at ${Math.round(dpi*fit.factor)} dpi (${canvas.width}×${canvas.height} px)`)};
   }finally{await task.destroy();}
  },
  async heic(bytes,name){
   await script('vendor/heic2any/heic2any.min.js');let out;
   try{out=await window.heic2any({blob:new Blob([bytes],{type:'image/heic'}),toType:'image/png'});}catch{throw Error(tx('No se pudo decodificar el HEIC/HEIF. Exporta una copia JPG desde el dispositivo.','The HEIC/HEIF could not be decoded. Export a JPG copy from the device.'));}
   const image=await bitmap(Array.isArray(out)?out[0]:out);try{const r=await rasterFile(image,image.width,image.height,name);return {...r,detail:`${tx('HEIC convertido','HEIC converted')} (${r.fit.width}×${r.fit.height} px)`};}finally{image.close();}
  },
  async tiff(bytes,name){
   await script('vendor/pako/pako.min.js');await script('vendor/utif/UTIF.js');
   const U=window.UTIF,buffer=bytes.slice().buffer,ifds=U.decode(buffer).filter(f=>f.t256&&f.t257);if(!ifds.length)throw Error(tx('TIFF sin imagen legible.','TIFF without a readable image.'));
   const ifd=ifds[0];if(ifd.t256[0]*ifd.t257[0]>150e6)throw Error(tx('TIFF demasiado grande para convertirlo en el navegador (más de 150 megapíxeles).','TIFF too large to convert in the browser (over 150 megapixels).'));
   U.decodeImage(buffer,ifd);const rgba=U.toRGBA8(ifd),w=ifd.width,h=ifd.height,full=document.createElement('canvas');full.width=w;full.height=h;full.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba.buffer,rgba.byteOffset,w*h*4),w,h),0,0);
   const r=await rasterFile(full,w,h,name);return {...r,detail:`${tx('TIFF convertido','TIFF converted')} (${w}×${h} → ${r.fit.width}×${r.fit.height} px)`};
  },
  async svg(bytes,name){
   const url=URL.createObjectURL(new Blob([bytes],{type:'image/svg+xml'}));
   try{
    const img=new Image();img.decoding='async';img.src=url;try{await img.decode();}catch{throw Error(tx('SVG no válido o con referencias externas no admitidas.','Invalid SVG or with external references that are not supported.'));}
    const w=img.naturalWidth||2000,h=img.naturalHeight||Math.round(2000*.75),k=4000/Math.max(w,h),r=await rasterFile(img,Math.round(w*k),Math.round(h*k),name);
    return {...r,detail:`${tx('SVG rasterizado','SVG rasterised')} (${r.fit.width}×${r.fit.height} px)`};
   }finally{URL.revokeObjectURL(url);}
  },
  // Native PNG/JPEG/WebP keep their original bytes when the existing validation accepts them as they are.
  async raster(bytes,name,kind){
   const mediaType={png:'image/png',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif',bmp:'image/bmp',avif:'image/avif'}[kind];
   if(['png','jpeg','webp'].includes(kind)){
    try{const info=T.imageInfo(bytes,mediaType,`plano.${kind==='jpeg'?'jpg':kind}`);if(T.orientationAngle(info)!==undefined)return {file:new File([bytes],`${stem(name)}.${kind==='jpeg'?'jpg':kind}`,{type:mediaType}),detail:null};}
    catch(e){if(!/8000 px|15 MiB|EXIF|Orientación/.test(e.message))throw e;}
   }
   const image=await bitmap(new Blob([bytes],{type:mediaType}));
   try{const r=await rasterFile(image,image.width,image.height,name),reduced=r.fit.factor<1;return {...r,detail:reduced?`${I.LABELS[kind]} ${tx('reducido de','reduced from')} ${image.width}×${image.height} ${tx('a','to')} ${r.fit.width}×${r.fit.height} px`:`${I.LABELS[kind]} ${tx('normalizado a','normalised to')} ${r.file.type==='image/png'?'PNG':'JPG'} (${tx('orientación aplicada','orientation applied')})`};}finally{image.close();}
  }
 };

 // «29 muros, 1 puerta, 2 ventanas y 8 estancias», en el idioma visible.
 const plural=(n,es,en)=>`${n} ${tx(es[n===1?0:1],en[n===1?0:1])}`;
 const counts=(o,walls,rooms,note='')=>`${plural(walls,['muro','muros'],['wall','walls'])}${note}, ${plural(o.door,['puerta','puertas'],['door','doors'])}, ${plural(o.window,['ventana','ventanas'],['window','windows'])}${o.opening?`, ${plural(o.opening,['hueco','huecos'],['opening','openings'])}`:''} ${tx('y','and')} ${plural(rooms,['estancia','estancias'],['room','rooms'])}`;
 const review=()=>tx(' Revisa el resultado.',' Review the result.');
 let active=null;
 const cancelButton=$('#uploadCancel');
 function setBusy(value){document.body.classList.toggle('uploading',value);cancelButton.hidden=!value;}
 // H-17 · lo exterior que cuenta como superficie útil y lo exterior que el archivo rotula pero no cierra con muros.
 const exteriorNote=x=>{if(!x)return '';const q=l=>l.map(n=>`«${n}»`).join(', ');return (x.counted.length?tx(` ${q(x.counted)} ${x.counted.length===1?'cuenta':'cuentan'} como superficie útil: si no debe, desmárcalo en su panel.`,` ${q(x.counted)} ${x.counted.length===1?'counts':'count'} as usable area: if it should not, untick it in its panel.`):'')+(x.missing.length?tx(` Sin crear, porque los muros no lo cierran: ${q(x.missing)}.`,` Not created, because no walls enclose it: ${q(x.missing)}.`):'');};
 function cancelDialogs(){active=null;setBusy(false);for(const id of ['uploadPdfPage','uploadPdfMode','roomPlanJoinDialog']){const dialog=$('#'+id);if(dialog.open){dialog.returnValue='cancel';dialog.close();}}}
 function cancel(){app().cancelFileImport();say(tx('Importación cancelada. El proyecto actual se conserva.','Import cancelled. The current project is kept.'));}
 async function upload(file,{join=false}={}){
  if(active&&app().fileImportCurrent(active)){say(tx('Ya se está procesando un plano. Puedes cancelar la importación.','A plan is already being processed. You can cancel the import.'));return;}
  if(!file)return;
  if(!join&&file.size>Math.max(I.LIMITS.uploadBytes,T.LIMITS.packageBytes)){say(tx('El archivo supera el límite de importación. Exporta una versión más ligera.','The file is over the import limit. Export a lighter version.'));return;}
  const session=app().beginFileImport(),current=()=>app().fileImportCurrent(session);active=session;setBusy(true);
  const adopt=(project,name)=>traceUI().adoptProject(project,name,{transaction:session,origin:'import'});
  try{
   if(join){
    const initial=await joinSource(file);
    await script('js/scan-alignment.js');if(!current())return;
    const result=await previewRoomPlan(initial,session,{
     join:next=>app().applyRoomPlanJoin(next,session),
     independent:source=>adopt(source.project,stem(source.file.name))
    });
    if(result==='join'){
     const previous=$('#toast');previous.classList.remove('show');previous.textContent='';
     $('#roomPlanUndoJoin').focus({preventScroll:true});
    }else if(result==='independent')say(tx('Escaneo importado como proyecto independiente. La planta original se conserva.','Scan imported as a separate project. The original plan is kept.'),9000);
    else if(current()){
     say(tx('Unión cancelada. El proyecto no ha cambiado.','Join cancelled. The project has not changed.'));
     const join = $('#roomPlanJoinQuick');
     (join.closest('details:not([open])')?.querySelector(':scope > summary') || join).focus();
    }
    return;
   }
   const bytes=new Uint8Array(await file.arrayBuffer()),kind=I.sniff(bytes,file.name);
   if(!current())return;
   if(kind==='zip'){if(await traceUI().importZip(file,{transaction:session}))say(tx('Proyecto ZIP importado.','ZIP project imported.'));return;}
   if(file.size>I.LIMITS.uploadBytes)throw Error(tx('El archivo supera 200 MB. Exporta una versión más ligera del plano.','The file is over 200 MB. Export a lighter version of the plan.'));
   if(kind==='json'){
    let value;try{value=JSON.parse(decodeText(bytes));}catch{throw Error(tx('El archivo JSON no es válido o está incompleto.','The JSON file is not valid or is incomplete.'));}
    const type=I.classifyJson(value);
    if(type==='roomplan'){const {project,report}=I.roomPlanToProject(value,{name:stem(file.name)});if(adopt(project,stem(file.name)))say(tx(`Escaneo RoomPlan importado: ${report.walls} muros, ${report.openings} puertas, ventanas o huecos y ${report.rooms} ${report.rooms===1?'estancia':'estancias'}${report.skippedOpenings?`; ${report.skippedOpenings} huecos sin muro cercano`:''}. Revisa las medidas.`,`RoomPlan scan imported: ${report.walls} walls, ${report.openings} doors, windows or openings and ${report.rooms} ${report.rooms===1?'room':'rooms'}${report.skippedOpenings?`; ${report.skippedOpenings} openings with no wall nearby`:''}. Review the dimensions.`),9000);return;}
    if(type==='geojson')throw Error(I.GUIDANCE.geojson);
    await app().importProjectFile(file,{fromUpload:true,transaction:session});return;
   }
   if(kind==='dxf'){
    await script('vendor/dxf-parser/dxf-parser.js');if(!current())return;
    const {project,report}=await I.dxfFromText(decodeText(bytes),{name:stem(file.name),parse:text=>new window.DxfParser().parseSync(text)});
    if(!current()||!adopt(project,stem(file.name)))return;
    window.RubikModInspector?.record('DXF',report);
    const o=report.openings;
    const notice=report.editedRubik?tx('DXF de RUBIK modificado o sin verificación. Se reconstruyó desde las capas de muros, sin usar la capa auxiliar. ','RUBIK DXF modified or not verified. It was rebuilt from the wall layers, without using the auxiliary layer. '):'';
    say(notice+`${tx('DXF importado en','DXF imported in')} ${report.units}${report.assumedUnits?tx(' (el archivo no declara unidades)',' (the file does not state its units)'):''}: ${counts(o,report.walls,report.rooms,tx(` (${report.paired} con grosor medido)`,` (${report.paired} with measured thickness)`))}${report.layerFilter?'':tx('; no hay capa de muros, se usaron todas las líneas','; there is no wall layer, all lines were used')}${report.unplaced?tx(`; ${report.unplaced} elementos sin muro cercano`,`; ${report.unplaced} items with no wall nearby`):''}${report.omittedRooms?tx(`; ${report.omittedRooms} estancias omitidas por su contorno`,`; ${report.omittedRooms} rooms left out because of their outline`):''}.${exteriorNote(report.exteriors)}${review()}`,12000);return;
   }
   if(kind==='ifc'){
    say(tx('Procesando IFC (BIM)…','Processing IFC (BIM)…'),60000);const {W,api}=await webIfc();let model;
    try{if(!current())return;model=I.ifcExtract(api,W,bytes);}catch(e){throw Error(tx('No se pudo leer el IFC','The IFC could not be read')+(e?.message?`: ${e.message}`:'')+tx('. Exporta IFC2x3 o IFC4 desde tu programa BIM.','. Export IFC2x3 or IFC4 from your BIM program.'));}finally{api.Dispose?.();}
    const levels=I.ifcLevels(model);
    const levelKey=levels.length>1?await pickIfcLevel(levels):undefined;
    if(levelKey===null||!current()){if(current())say(tx('Importación cancelada.','Import cancelled.'));return;}
    if(levelKey==='all'){
     const B=window.FloorPlanBuilding,name=stem(file.name);
     const floors=levels.map(l=>I.ifcToProject(model,{name,levelKey:l.key}));
     const total=I.ifcSummary(floors.map(f=>f.report)),losses=I.ifcLosses(total);
     if((total.approximateShapes||total.tallWalls||total.omittedWalls||total.unplaced||total.omittedRooms)&&!window.confirm(losses+tx(' ¿Continuar?',' Continue?')))return;
     // H-10: el IFC de RUBIK conserva el nombre de cada planta. Un nombre en chino no se enseña en español ni en inglés: queda la cota.
     const first=floors[0],label=f=>{const own=levels[floors.indexOf(f)]?.name;return own&&own.length<=120&&!/[\u3400-\u9fff\uf900-\ufaff]/.test(own)?own:tx('Cota ','Level ')+(f.report.baseMm/1000).toLocaleString(tx('es','en-GB'))+' m';};
     let building=B.create(first.project,{name,levelName:label(first)});
     for(const f of floors.slice(1))building=B.addLevel(building,f.project,{
      name:label(f),elevationMm:Math.round(f.report.baseMm-first.report.baseMm),
      offsetMm:{x:f.origin.x-first.origin.x,y:f.origin.y-first.origin.y}
     });
     if(current()&&window.FloorPlanBuildingUI.importBuilding(building,name,session)){window.RubikModInspector?.record('IFC',total);if(losses)say(`${tx('IFC importado','IFC imported')}: ${floors.length} ${tx('plantas','levels')}. ${losses}${review()}`,10000);}
     return;
    }
    const {project,report}=I.ifcToProject(model,{name:stem(file.name),levelKey});if(!adopt(project,stem(file.name)))return;
    window.RubikModInspector?.record('IFC',I.ifcSummary([report]));
    const o=report.openings;
    const losses=I.ifcLosses(report);say(`${tx('IFC importado','IFC imported')}: ${counts(o,report.walls,report.rooms)} (${report.roomsFrom==='IfcSpace'?tx('de los espacios IfcSpace','from the IfcSpace spaces'):tx('deducidas de los muros','worked out from the walls')})${report.storeys>1?tx(`. Cota importada ${report.baseMm/1000} m de ${report.storeys} cotas estimadas`,`. Elevation imported: ${report.baseMm/1000} m, one of ${report.storeys} estimated elevations`):''}.${losses?' '+losses:''}${review()}`,10000);return;
   }
   const convert=kind==='pdf'?converters.pdf:kind==='heic'?converters.heic:kind==='tiff'?converters.tiff:kind==='svg'?converters.svg:['png','jpeg','webp','gif','bmp','avif'].includes(kind)?converters.raster:null;
   if(kind==='dwg'){const v=I.dwgVersion(bytes);throw Error(`DWG${v?` (AutoCAD ${v})`:''}: ${tx('este formato cerrado no se puede abrir en el navegador. En AutoCAD usa «Guardar como › DXF» (o el conversor gratuito ODA File Converter) y sube el DXF: se importarán muros, puertas, ventanas y estancias con sus medidas.','this closed format cannot be opened in the browser. In AutoCAD use «Save as › DXF» (or the free ODA File Converter) and upload the DXF: walls, doors, windows and rooms will be imported with their dimensions.')}`);}
   if(!convert)throw Error(I.GUIDANCE[kind]||I.GUIDANCE.unknown);
   say(`${tx('Procesando','Processing')} ${I.LABELS[kind]}…`,60000);
   const out=await convert(bytes,file.name,kind,session);if(!current())return;if(!out){say(tx('Subida cancelada.','Upload cancelled.'));return;}
   if(out.project){if(!adopt(out.project,stem(file.name)))return;const r=out.report,o=r.openings;say(`${tx(`PDF vectorial (página ${out.page} de ${out.pages}, escala 1:${r.scale})`,`Vector PDF (page ${out.page} of ${out.pages}, scale 1:${r.scale})`)}: ${counts(o,r.walls,r.rooms)}${r.omittedRooms?`; ${plural(r.omittedRooms,['estancia omitida','estancias omitidas'],['room','rooms'])} ${tx('por su contorno','left out because of the outline')}`:''}.${exteriorNote(r.exteriors)}${review()}`,12000);return;}
   const image=await traceUI().addImage(out.file,true,stem(file.name),{transaction:session});
   if(image)say(`${out.detail?out.detail+'. ':''}${window.FloorPlanBuildingUI?.takeAdoptedLevel()?tx('Plano cargado como nueva planta del edificio','Plan loaded as a new building level'):tx('Plano cargado como nuevo proyecto','Plan loaded as a new project')}. ${tx('Calibra con una cota conocida antes de trazar.','Calibrate with a known dimension before tracing.')}`,9000);
  }catch(err){if(current())say(window.FloorPlanImportRefusal?.(err)||err.message||String(err),9000);}   // H-14: ZIP con muros curvos sin activar
  finally{if(active===session){active=null;setBusy(false);}}
 }

 const input=$('#uploadIn');
 input.accept=['.pdf','.png','.jpg','.jpeg','.jfif','.webp','.heic','.heif','.tif','.tiff','.bmp','.gif','.avif','.svg','.dxf','.dwg','.ifc','.json','.zip','.usdz','application/pdf','image/*','application/json','application/zip'].join(',');
 const pick=()=>input.click();
 $('#uploadPlanBtn').onclick=pick;
 $('#importImage').onclick=()=>{document.querySelector('details.menu').open=false;pick();};
 cancelButton.onclick=cancel;
 input.onchange=e=>{const file=e.target.files[0];e.target.value='';upload(file);};
 const joinInput=$('#roomPlanJoinIn');
 const pickJoin=()=>joinInput.click();
 $('#roomPlanJoinQuick').onclick=pickJoin;
 $('#joinRoomPlan').onclick=()=>{document.querySelector('details.menu').open=false;pickJoin();};
 joinInput.onchange=e=>{const file=e.target.files[0];e.target.value='';if(file&&replaceJoinScan)replaceJoinScan(file);else upload(file,{join:true});};

 const overlay=$('#dropOverlay');let depth=0;
 const hasFiles=e=>[...(e.dataTransfer?.types||[])].includes('Files');
 addEventListener('dragenter',e=>{if(!hasFiles(e))return;e.preventDefault();depth++;overlay.classList.add('show');});
 addEventListener('dragover',e=>{if(!hasFiles(e))return;e.preventDefault();e.dataTransfer.dropEffect='copy';});
 addEventListener('dragleave',e=>{if(!hasFiles(e))return;depth=Math.max(0,depth-1);if(!depth)overlay.classList.remove('show');});
 addEventListener('drop',e=>{if(!hasFiles(e))return;e.preventDefault();depth=0;overlay.classList.remove('show');const files=[...e.dataTransfer.files];if(files.length>1)say(tx('Se sube un plano cada vez: se usará el primer archivo.','One plan is uploaded at a time: the first file will be used.'));upload(files[0]);});

 addEventListener('keydown',e=>{if(e.key==='Escape'&&active&&!$('#uploadPdfMode').open&&!$('#uploadPdfPage').open&&!$('#roomPlanJoinDialog').open)cancel();});
 window.FloorPlanUpload={upload,pick,pickJoin,cancel,cancelDialogs};
})();
