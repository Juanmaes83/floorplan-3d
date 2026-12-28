/* F1b UI integrates the existing editor/history/renderers; persistent data never live here. */
(function(){
 const T=FloorPlanTracing,P=FloorPlanPackage,I=FloorPlanImages,A=FloorPlanWallAssist,R=FloorPlanRawWallExport;
 let mode='navigate',points=[],editing=null,shown=false,lastId=library?.activeId(),lastRoot=project.id,operation=0,distanceMode,selectedImage;
 const urls=new Map(),loading=new Set();
 let layoutClearanceMm=null,layoutActive=null;
 let rawSession=null,rawExportReason='Analiza una imagen calibrada antes de exportar.',exportSerial;
 function invalidateRaw(reason){rawSession=null;rawExportReason=reason;const b=$('#assistRawExport');if(b){b.disabled=true;b.title=reason;}if(rawDialog.open){rawDialog.close();rawForm.reset();}}
 const rawDialog=document.createElement('dialog');rawDialog.id='rawExportDialog';rawDialog.setAttribute('aria-labelledby','rawExportTitle');
 const rawTitle=document.createElement('h2');rawTitle.id='rawExportTitle';rawTitle.textContent='Exportar sugerencias para evaluación';rawDialog.append(rawTitle);
 const rawNote=document.createElement('p');rawNote.textContent='Descarga privada voluntaria. No incluye imagen ni proyecto. Referencias ausentes: no es una evaluación. No compartas archivos reales en GitHub/Vercel.';rawDialog.append(rawNote);
 const rawDetails=document.createElement('p');rawDetails.id='rawExportDetails';rawDetails.style.overflowWrap='anywhere';rawDialog.append(rawDetails);
 const rawForm=document.createElement('form');rawForm.autocomplete='off';rawDialog.append(rawForm);const rawFields={};
 for(const [key,text,options]of [['dataset_id','Revisión del conjunto (eval_NNN)',null],['case_id','ID opaco del caso (case_NNN)',null],['type','Tipo de plano',[['digital','Exportación digital'],['scan','Escaneo'],['photo','Foto']]],['data_kind','Origen de los datos',[['synthetic','Fixture sintética'],['real','Datos reales privados']]]]){
  const label=document.createElement('label');label.textContent=text;const input=document.createElement(options?'select':'input');input.id='raw-'+key;input.required=true;
  if(options){const empty=document.createElement('option');empty.value='';empty.textContent='Selecciona explícitamente';input.append(empty);for(const [value,name]of options){const o=document.createElement('option');o.value=value;o.textContent=name;input.append(o);}}else{input.type='text';input.maxLength=8;input.pattern=key==='dataset_id'?'eval_[0-9]{3}':'case_[0-9]{3}';input.autocomplete='off';}
  label.append(input);rawForm.append(label);rawFields[key]=input;
 }
 const rawSave=document.createElement('button');rawSave.id='rawExportSave';rawSave.className='btn primary';rawSave.textContent='Descargar instantánea cruda';rawForm.append(rawSave);
 const rawCancel=document.createElement('button');rawCancel.id='rawExportCancel';rawCancel.type='button';rawCancel.className='btn';rawCancel.textContent='Cancelar';rawCancel.onclick=()=>{rawDialog.close();rawForm.reset();};rawForm.append(rawCancel);
 const rawError=document.createElement('p');rawError.id='rawExportError';rawError.setAttribute('role','alert');rawForm.append(rawError);document.body.append(rawDialog);rawDialog.addEventListener('cancel',()=>rawForm.reset());
 function openRawExport(){checkAssist();if(!rawSession||!candidates.length)throw Error(rawExportReason);exportSerial=assistSerial;rawForm.reset();rawError.textContent='';rawDetails.textContent=`${rawSession.predictions.length} segmentos crudos · image-aligned-mm · ${rawSession.scale_applied.mm_per_pixel} mm/píxel · escala ${rawSession.scale_applied.confidence} · detector ${rawSession.detector_commit}`;rawDialog.showModal();rawFields.dataset_id.focus();}
 rawForm.onsubmit=e=>{e.preventDefault();try{checkAssist();if(!rawSession||exportSerial!==assistSerial||!candidates.length)throw Error('La sesión cambió. Vuelve a analizar y exporta antes de revisar.');const record=R.build(rawSession,Object.fromEntries(Object.entries(rawFields).map(([k,input])=>[k,input.value])));download('sugerencias-crudas-evaluacion.json',new Blob([JSON.stringify(record,null,2)],{type:'application/json'}));rawDialog.close();rawForm.reset();status('Instantánea privada descargada. Añade referencias solo en una copia local; F2 sigue sin validar.');}catch(err){rawError.textContent=err.message;}};

 let candidates=[],assistKey=null,assistSerial=0,analyzing=false,correcting=null;
 function referenceKey(){return JSON.stringify([library?.activeId(),project.id,image(),project.scale]);}
 function clearAssist(){invalidateRaw('La sesión cambió o se canceló; vuelve a analizar.');$('#assistRawExport')?.remove();assistSerial++;analyzing=false;candidates=[];assistKey=null;correcting=null;if(assistDialog.open)assistDialog.close();$('#gAssist').replaceChildren();$('#assistCandidates')?.replaceChildren();}
 function checkAssist(){if(assistKey!==null&&assistKey!==referenceKey())clearAssist();}
 function drawAssist(){const g=$('#gAssist');g.replaceChildren();candidates.forEach((c,n)=>{const line=document.createElementNS(svg.namespaceURI,'line');for(const [key,value]of Object.entries({x1:c.start.x,y1:c.start.y,x2:c.end.x,y2:c.end.y,stroke:'#7c3aed','stroke-width':3/view.s,'stroke-dasharray':`${8/view.s} ${5/view.s}`}))line.setAttribute(key,value);g.append(line);const label=document.createElementNS(svg.namespaceURI,'text');label.setAttribute('x',(c.start.x+c.end.x)/2);label.setAttribute('y',(c.start.y+c.end.y)/2-8/view.s);label.setAttribute('font-size',14/view.s);label.setAttribute('fill','#7c3aed');label.textContent=`S${n+1}`;g.append(label);});}
 async function analyze(){let bitmap,serial;try{
  if(is3D())await setView('2d');cancel();const selected=image();if(!selected)throw Error('Importa una imagen local primero.');const im=Core.clone(selected);
  if(!im?.placement||im.storage.kind!=='local-browser')throw Error('Importa y coloca una imagen local primero.');
  serial=++assistSerial;const key=referenceKey(),initial=snap();assistKey=key;analyzing=true;render();status('Analizando localmente; puedes cancelar y seguir trazando manualmente.');
  const blob=await I.get(im.storage.ref||im.id);if(!blob)throw Error('Imagen local no disponible. Importa su ZIP.');
  const bytes=new Uint8Array(await blob.arrayBuffer()),info=T.imageInfo(bytes,im.mediaType);if(info.widthPx!==im.widthPx||info.heightPx!==im.heightPx)throw Error('La referencia no coincide con la imagen local.');
  bitmap=await createImageBitmap(new Blob([T.renderBytes(bytes,info)],{type:im.mediaType}));
  const factor=Math.min(1,A.MAX_SIDE/Math.max(im.widthPx,im.heightPx)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(im.widthPx*factor));canvas.height=Math.max(1,Math.round(im.heightPx*factor));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('No se puede procesar esta imagen localmente.');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  // Yield once so cancel/manual controls remain usable before bounded CPU work.
  await new Promise(resolve=>requestAnimationFrame(resolve));
  if(serial!==assistSerial||key!==referenceKey()||initial!==snap())return;
  const result=A.detect(ctx.getImageData(0,0,canvas.width,canvas.height));
  try{rawSession=R.capture(result,im,canvas.width,canvas.height,project.scale);rawExportReason='';}catch(err){invalidateRaw(err.message);}
  candidates=result.map(c=>A.toWorld(c,im,canvas.width,canvas.height));analyzing=false;render();status(candidates.length?`${candidates.length} sugerencias experimentales. Revisa cada segmento; no son muros confirmados.`:'Sin candidatos. Continúa con el trazado manual.');
 }catch(e){if(serial===undefined||serial===assistSerial){clearAssist();render();report(e);}}finally{bitmap?.close();if(serial===assistSerial&&analyzing){analyzing=false;render();}}}
 function acceptCandidate(c,start=c.start,end=c.end){checkAssist();if(!candidates.includes(c))throw Error('La sugerencia ya no está disponible. Vuelve a analizar.');apply(p=>A.accept(p,c,start,end));invalidateRaw('Ya hay revisión humana. Vuelve a analizar para una nueva instantánea cruda.');candidates=candidates.filter(x=>x!==c);render();status('Muro aceptado con revisión humana y procedencia experimental. La escala no ha cambiado.');}
 const assistDialog=document.createElement('dialog');assistDialog.id='assistCorrection';assistDialog.setAttribute('aria-labelledby','assistCorrectionTitle');
 const heading=document.createElement('h2');heading.id='assistCorrectionTitle';heading.textContent='Corregir sugerencia experimental';assistDialog.append(heading);
 const description=document.createElement('p');description.textContent='Revisa los extremos en mm. Guardar confirma solo este muro; no confirma escala ni exactitud.';assistDialog.append(description);
 const assistForm=document.createElement('form');assistDialog.append(assistForm);const correctionInputs={};
 for(const [key,label]of [['startX','Inicio X'],['startY','Inicio Y'],['endX','Fin X'],['endY','Fin Y']]){const l=document.createElement('label');l.textContent=label+' (mm)';l.style.display='block';const input=document.createElement('input');input.type='number';input.required=true;input.step='1';input.min='-1000000';input.max='1000000';input.id='assist-'+key;input.style.cssText='width:100%;padding:8px;font-size:16px';l.append(input);assistForm.append(l);correctionInputs[key]=input;}
 const correctionSave=document.createElement('button');correctionSave.id='assistCorrectionSave';correctionSave.className='btn primary';correctionSave.textContent='Aceptar muro corregido';assistForm.append(correctionSave);
 const correctionCancel=document.createElement('button');correctionCancel.id='assistCorrectionCancel';correctionCancel.type='button';correctionCancel.className='btn';correctionCancel.textContent='Cancelar';correctionCancel.onclick=()=>{correcting=null;assistDialog.close();};assistForm.append(correctionCancel);
 const correctionError=document.createElement('p');correctionError.id='assistCorrectionError';correctionError.setAttribute('role','alert');assistForm.append(correctionError);document.body.append(assistDialog);
 assistForm.onsubmit=e=>{e.preventDefault();try{const c=correcting;acceptCandidate(c,{x:Number(correctionInputs.startX.value),y:Number(correctionInputs.startY.value)},{x:Number(correctionInputs.endX.value),y:Number(correctionInputs.endY.value)});correcting=null;assistDialog.close();}catch(err){correctionError.textContent=err.message;}};
 // Whole-plan detection: thick dark bands → walls, gaps → openings, enclosed faces → rooms. Calibrated, empty plans only.
 let detecting=false;
 async function detectPlan(){let bitmap;const entry=library?.activeId(),initial=snap(),route=window.FloorPlanGuideUI?.captureImport(),valid=()=>entry===library?.activeId()&&initial===snap()&&(!route||FloorPlanGuideUI.importRouteCurrent(route));try{
  const X=window.FloorPlanIntake,im=image();if(!im?.placement||im.storage.kind!=='local-browser')throw Error('Importa y coloca una imagen local primero.');
  if(project.scale.confidence==='pending')throw Error('Calibra la escala con una cota conocida antes de detectar muros: sin escala, las medidas no serían reales.');
  if(project.walls.length||project.rooms.length)throw Error('Este plano ya tiene muros o estancias. La detección automática solo se aplica a un plano vacío (usa «Nuevo desde imagen»).');
  if(is3D())await setView('2d');cancel();detecting=true;render();status('Detectando muros, huecos y estancias localmente…');
  const current=project.id,blob=await I.get(im.storage.ref||im.id);if(!blob)throw Error('Imagen local no disponible. Importa su ZIP.');
  const bytes=new Uint8Array(await blob.arrayBuffer()),info=T.imageInfo(bytes,im.mediaType);bitmap=await createImageBitmap(new Blob([T.renderBytes(bytes,info)],{type:im.mediaType}));
  const factor=Math.min(1,2000/Math.max(im.widthPx,im.heightPx)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(im.widthPx*factor));canvas.height=Math.max(1,Math.round(im.heightPx*factor));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  await new Promise(r=>setTimeout(r));if(!valid()||current!==project.id)return;
  const mmPx=im.placement.mmPerPixel/factor,bands=X.rasterWallBands(ctx.getImageData(0,0,canvas.width,canvas.height),{minThick:Math.max(2,Math.round(50/mmPx)),maxThick:Math.max(3,Math.round(600/mmPx)),minLength:Math.max(10,Math.round(300/mmPx))});
  const world=q=>T.imageToWorld(im,{x:q.x/factor,y:q.y/factor}),walls=bands.map(b=>({a:world(b.a),b:world(b.b),thickness:b.thickness*mmPx,paired:true}));
  if(walls.length<3)throw Error('No se detectaron muros claros (bandas oscuras de grosor uniforme). Traza a mano o usa «Sugerir muros localmente».');
  const assembled=X.assemble(walls,{}),built=X.buildProject({name:project.name,walls:assembled.walls,rooms:assembled.rooms,map:q=>q,scale:{confidence:'pending',method:'none'}}).project,mark=x=>({...x,source:{method:'suggested',review:'unreviewed'}});
  if(!valid()||current!==project.id)return;
  apply(p=>{p.walls.push(...built.walls.map(mark));p.openings.push(...built.openings.map(mark));p.rooms.push(...built.rooms.map(r=>({...mark(r),floorMaterialId:p.materials.find(m=>m.category==='floor').id})));});
  const msg=`Propuesta detectada: ${built.walls.length} muros, ${built.openings.length} huecos y ${built.rooms.length} estancias. Revisa cada elemento; puedes deshacerlo.`;status(msg);toast(msg,9000);
 }catch(e){report(e);}finally{bitmap?.close();detecting=false;render();}}
 function detectPanel(panel){const section=document.createElement('section');section.id='planDetect';const h=document.createElement('h4');h.textContent='Plano completo · detección experimental';section.append(h);const note=document.createElement('p');note.textContent='Con la escala calibrada, propone muros (bandas oscuras gruesas), huecos y estancias de todo el plano. Es una propuesta: revísala y corrígela.';section.append(note);
  const b=document.createElement('button');b.id='detectPlan';b.className='btn';b.textContent=detecting?'Detectando…':'Detectar muros y estancias';b.disabled=detecting;b.onclick=detectPlan;section.append(b);panel.append(section);}
 function assistPanel(panel){const section=document.createElement('section');section.id='wallAssist';const h=document.createElement('h4');h.textContent='Muros · asistencia experimental';section.append(h);const note=document.createElement('p');note.textContent='Solo líneas horizontales/verticales. Cada sugerencia requiere revisión humana. No detecta habitaciones ni huecos.';section.append(note);
  const button=(id,text,fn,container=section)=>{const b=document.createElement('button');b.id=id;b.className='btn';b.textContent=text;b.onclick=()=>{try{fn();}catch(e){report(e);}};container.append(b);return b;};
  button('assistAnalyze',analyzing?'Analizando…':'Sugerir muros localmente',analyze).disabled=analyzing;
  button('assistCancel','Descartar todas / cancelar',()=>{clearAssist();render();status('Sugerencias descartadas. La geometría se conserva.');});
  if(candidates.length){const b=button('assistRawExport','Exportar sugerencias para evaluación',openRawExport);b.disabled=!rawSession;b.title=rawExportReason;if(!rawSession){const reason=document.createElement('p');reason.id='rawExportUnavailable';reason.textContent=rawExportReason;section.append(reason);}}
  const list=document.createElement('div');list.id='assistCandidates';list.style.cssText='max-height:240px;overflow:auto';section.append(list);
  candidates.forEach((c,n)=>{const row=document.createElement('div');row.style.cssText='margin:8px 0;border-top:1px solid var(--line)';const title=document.createElement('p');title.textContent=`S${n+1} · (${c.start.x}, ${c.start.y}) → (${c.end.x}, ${c.end.y}) mm · sin confirmar`;row.append(title);
   button(`assistAccept-${c.id}`,`Aceptar S${n+1}`,()=>acceptCandidate(c),row);
   button(`assistCorrect-${c.id}`,`Corregir S${n+1}`,()=>{correcting=c;correctionError.textContent='';for(const [key,value]of Object.entries({startX:c.start.x,startY:c.start.y,endX:c.end.x,endY:c.end.y}))correctionInputs[key].value=value;assistDialog.showModal();correctionInputs.startX.focus();},row);
   button(`assistReject-${c.id}`,`Rechazar S${n+1}`,()=>{invalidateRaw('Ya hay revisión humana. Vuelve a analizar para exportar.');candidates=candidates.filter(x=>x!==c);render();status('Sugerencia rechazada. La geometría se conserva.');},row);list.append(row);
  });panel.append(section);
 }

 const image=()=>project.sourceImages?.find(i=>i.id===selectedImage)||project.sourceImages?.[0];
 function viewChanged(){$('#traceStatus').hidden=is3D();$('#tip').hidden=!is3D()&&!!$('#traceStatus').textContent;}
 const status=text=>{$('#traceStatus').dataset.hint='';$('#traceStatus').textContent=text;$('#traceStatus').title=text;viewChanged();};
 // The default hint of the global status bar follows the language (any other message is the tool's own, shown as emitted).
 const navHint=()=>L3('Navegar: arrastra para desplazar; dos dedos o rueda para ampliar. Medidas orientativas.','Navigate: drag to pan; two fingers or the wheel to zoom. Indicative dimensions.','浏览：拖动平移；双指或滚轮缩放。尺寸仅供参考。');
 const navStatus=()=>{status(navHint());$('#traceStatus').dataset.hint='nav';};
 document.addEventListener('rubik:languagechange',()=>{const n=$('#traceStatus');if(n.dataset.hint==='nav'){n.textContent=n.title=navHint();}});
 // Validation errors carry a path and an internal ID: say what happened in words. The project has not changed.
 function plain(e){const text=e?.message||String(e),m=/^\/(\w+)(?:\/([\w-]+))?[^:]*: (.+)$/s.exec(text);if(!m)return text;
  const what=m[2]?describeTarget(m[2]):'',keep=L3('No se ha aplicado el cambio.','The change was not applied.','未应用更改。');
  const why={'opening extends beyond wall':L3('Un hueco quedaría fuera del muro','An opening would fall outside the wall','洞口将超出墙体'),'opening exceeds wall height':L3('Un hueco sería más alto que el muro','An opening would be taller than the wall','洞口将高于墙体'),'zero-length wall':L3('El muro quedaría sin longitud','The wall would have no length','墙体长度将为零'),
   'self-intersection':L3('El contorno de la estancia se cruzaría consigo mismo','The room outline would cross itself','房间轮廓将自相交'),'overlapping edges':L3('Dos lados de la estancia se superpondrían','Two room edges would overlap','房间两条边将重叠'),'repeated vertex':L3('Dos vértices de la estancia coincidirían','Two room vertices would coincide','房间两个顶点将重合'),'zero-area polygon':L3('La estancia quedaría sin superficie','The room would have no area','房间面积将为零')}[m[3]]
   ||(/^(minimum|maximum|must|number|expected)/.test(m[3])?L3('El valor no es válido','The value is not valid','数值无效'):L3('El resultado no sería válido','The result would not be valid','结果无效'));
  return `${why}${what&&LANG==='es'&&what!=='Elemento'?` (${what})`:''}. ${keep}`;}
 function report(e){const text=plain(e);toast(text,6000);status(text);}
 function apply(fn){let next=Core.clone(project);const before=snap();fn(next);next=window.RubikCeilingEditor?.reconcile(next)||next; // R02-A: retira el techo de una estancia eliminada en este mismo paso
  next.updatedAt=new Date(Math.max(Date.now(),Date.parse(next.createdAt))).toISOString();Core.validate(next);storage.setItem(STORE,JSON.stringify(next));project=next;undoStack.push(before);if(undoStack.length>150)undoStack.shift();redoStack.length=0;refreshProject();renderAll();return next;}
 async function decode(bytes,info){let bitmap;try{bitmap=await createImageBitmap(new Blob([T.renderBytes(bytes,info)],{type:info.mediaType}));}catch{throw Error('La imagen está corrupta o no se pudo decodificar.');}try{if(bitmap.width!==info.widthPx||bitmap.height!==info.heightPx)throw Error('Dimensiones de imagen incoherentes.');}finally{bitmap.close();}}
 function urlsClear(){for(const entry of urls.values())URL.revokeObjectURL(entry.url);urls.clear();}
 // Every level of every building counts: an image is only removed when no stored project references it.
 // F0.2: an image is only deleted if it stays unreferenced for a grace period (FloorPlanImages.collect), and «referenced»
 // includes what is stored now (another tab may have saved since this one loaded) and the project on screen.
 if(!window.RUBIK_DELIVERY)I.holdTab?.();
 async function cleanup(){if(window.RUBIK_DELIVERY||new URLSearchParams(location.search).get('demo')==='dibujo-vivo')return;try{
  await persistence.requireSaved();const refs=ps=>ps.flatMap(p=>(p?.sourceImages||[]).map(i=>i.storage?.ref||i.id));
  // `live` runs once the lock is held, so it reads the stored library fresh; the tab's own copy and the project on screen also count.
  const live=async()=>{
   const local=library.projects();
   if(!persistence.session)local.push(...FloorPlanLibrary.load(originalStorage,FloorPlanCore.initial()).projects());
   return new Set(refs([...local,project]));
  };
  const {removed}=await I.collect({live,storage:originalStorage});const gone=new Set(removed);for(const [key,value]of urls)if(gone.has(key)){URL.revokeObjectURL(value.url);urls.delete(key);}}catch(e){report(Error('El proyecto se guardó; no se pudo limpiar el almacenamiento de imágenes. '+e.message));}}
 function cancel(){clearAssist();mode='navigate';points=[];drawPoints();navStatus();}
 async function start(next){try{if(is3D())await setView('2d');editing=null;ui.sel=null;setTool('select');mode=next;points=[];
  if(next==='wall'){
   chain=[];lastPointer=null;
   const length=$('#modLength'),angle=$('#modAngle');
   if(length)length.value='';
   if(angle)angle.value='0';
  }
  closeDrawers();status({wall:'Muro: toca dos extremos. Ajuste opcional a 45°/90°.',room:'Estancia: toca sus vértices y luego pulsa «Cerrar estancia».',calibrate:'Calibrar: toca dos puntos de una cota conocida.',verify:'Verificar: toca dos puntos de una segunda cota independiente.',door:'Puerta: toca un muro. Ancho inicial 800 mm.',window:'Ventana: toca un muro. Ancho inicial 800 mm.',edit:'Editar: toca un muro, hueco o estancia. Usa el panel para modificar o eliminar.'}[next]||'Navegar');drawPoints();}catch(e){report(e);}}
 function drawPoints(){drawAssist();const g=$('#gTrace');g.replaceChildren();for(const p of points){const world=['calibrate','verify'].includes(mode)&&image()?T.imageToWorld(image(),p):p,node=document.createElementNS(svg.namespaceURI,'circle');node.setAttribute('cx',world.x);node.setAttribute('cy',world.y);node.setAttribute('r',8/view.s);node.setAttribute('fill','#b5653a');g.append(node);}if(points.length>1&&['wall','room'].includes(mode)){const n=document.createElementNS(svg.namespaceURI,'polyline');n.setAttribute('points',points.map(p=>`${p.x},${p.y}`).join(' '));n.setAttribute('fill','none');n.setAttribute('stroke','#b5653a');n.setAttribute('stroke-width',2/view.s);g.append(n);}}
 async function drawImages(){const g=$('#gSource');g.replaceChildren();for(const im of project.sourceImages||[]){if(!im.placement||im.visible===false)continue;if(im.storage.kind!=='local-browser'){status('La imagen referenciada no está en este navegador. Importa el ZIP para recuperarla.');continue;}const key=im.storage.ref||im.id;
   if(!urls.has(key)){if(im.storage.kind!=='local-browser'||loading.has(key))continue;loading.add(key);const current=project.id;try{const blob=await I.get(key);if(!blob){status('Imagen local no disponible. Importa su ZIP para recuperarla.');continue;}const bytes=new Uint8Array(await blob.arrayBuffer()),info=T.imageInfo(bytes,im.mediaType);if(info.widthPx!==im.widthPx||info.heightPx!==im.heightPx)throw Error('La imagen local no coincide con las dimensiones de su referencia.');await decode(bytes,info);if(current!==project.id)continue;urls.set(key,{url:URL.createObjectURL(new Blob([T.renderBytes(bytes,info)],{type:info.mediaType}))});queueMicrotask(()=>{drawImages();window.dispatchEvent(new Event('floorplan-images-ready'));});}catch(e){report(e);}finally{loading.delete(key);}continue;}
   const n=document.createElementNS(svg.namespaceURI,'image');n.setAttribute('href',urls.get(key).url);n.setAttribute('width',im.widthPx);n.setAttribute('height',im.heightPx);n.setAttribute('opacity',im.opacity??.55);const pl=im.placement;n.setAttribute('transform',`translate(${pl.originMm.x} ${pl.originMm.y}) rotate(${pl.rotationDeg}) scale(${pl.mmPerPixel})`);g.append(n);
  }}
 function render(){if(lastId!==library?.activeId()||lastRoot!==project.id){lastId=library?.activeId();lastRoot=project.id;operation++;layoutActive=null;mode='navigate';points=[];editing=null;selectedImage=undefined;urlsClear();navStatus();}checkAssist();drawImages();drawPoints();$('#scaleConfidence').textContent=L3('Medidas orientativas · escala '+({pending:'pendiente',estimated:'estimada',real:'confirmada por la persona'}[project.scale.confidence]),'Indicative dimensions · scale '+({pending:'pending',estimated:'estimated',real:'confirmed by the person'}[project.scale.confidence]),'尺寸仅供参考 · 比例'+({pending:'待定',estimated:'为估算值',real:'已由用户确认'}[project.scale.confidence]));if(!shown){drawReview(null);return;}
  const panel=$('#tracePanel');panel.hidden=false;panel.replaceChildren();
  // Shared panel pattern: «Cerrar» first in a fixed head, then the tools grouped by task (all start open).
  const head=document.createElement('div');head.className='panel-head';panel.append(head);
  const title=document.createElement('h3');title.textContent='Plano propio · trazado manual';
  const groups={};for(const [key,text]of [['scale','Imagen y escala'],['draw','Dibujar'],['review','Revisar y editar'],['image','Imagen de referencia'],['file','Archivo']]){const d=document.createElement('details');d.className='panel-group';d.dataset.group='trace-'+key;d.open=traceOpen[key]??true;d.ontoggle=()=>{traceOpen[key]=d.open;};const sm=document.createElement('summary');sm.textContent=text;const body=document.createElement('div');body.className='panel-group-body';d.append(sm,body);panel.append(d);groups[key]=body;}
  const note=document.createElement('p');note.className='muted panel-context';note.textContent=`Medidas orientativas · Escala: ${project.scale.confidence==='real'?'confirmada por la persona':project.scale.confidence==='estimated'?'estimada':'pendiente'}`;const privacy=document.createElement('p');privacy.className='muted';privacy.textContent='El ZIP incluye las imágenes originales y sus metadatos. Revisa sus datos personales antes de compartirlo.';
  const actions=document.createElement('div');actions.className='actions';
  for(const [id,text,fn]of [['traceNew','Nuevo desde imagen',()=>openImage(true)],['traceAddImage','Añadir imagen',()=>openImage(false)],['traceCalibrate','Calibrar',()=>start('calibrate')],['traceVerify','Segunda cota',()=>start('verify')],['traceConfirm','Confirmar escala',()=>{try{apply(T.confirm);status('Escala confirmada por la persona. Las medidas siguen siendo orientativas.');}catch(e){report(e);}}],['traceWall','Muro',()=>start('wall')],['traceDoor','Puerta',()=>start('door')],['traceWindow','Ventana',()=>start('window')],['traceRoom','Estancia',()=>start('room')],['traceUndoPoint','Quitar último punto',()=>{points.pop();drawPoints();}],['traceCloseRoom','Cerrar estancia',()=>{try{if(mode!=='room'||points.length<3)throw Error('Marca al menos tres vértices.');const polygon=points;apply(p=>T.room(p,polygon));points=[];drawPoints();status('Estancia guardada. Revisa su contorno.');}catch(e){report(e);}}],['traceEdit','Seleccionar/editar',()=>start('edit')],['traceNavigate','Navegar/cancelar',cancel],['traceExport','Exportar ZIP',async()=>{try{download('proyecto-plano.zip',await P.encode(project,I.get));}catch(e){report(e);}}],['traceImport','Importar ZIP',()=>$('#traceZipFile').click()],['traceHidePanel','Cerrar herramientas',()=>{cancel();editing=null;shown=false;panel.hidden=true;layoutActive=null;drawReview(null);drawer(null);renderPanel();}]] ){
   const b=document.createElement('button');b.id=id;b.className='btn';b.textContent=text;b.onclick=fn;actions.append(b);
  }
  const into=(key,ids)=>{const row=document.createElement('div');row.className='actions';for(const id of ids)row.append(actions.querySelector('#'+id));groups[key].append(row);};
  const steps=document.createElement('p');steps.className='ana-note';steps.textContent=typeof LANG!=='undefined'&&LANG==='en'?'1. Add an image · 2. Mark two points · 3. Enter distance and verify':typeof LANG!=='undefined'&&LANG==='zh'?'1. 添加图像 · 2. 标记两点 · 3. 输入距离并验证':'1. Añade la imagen · 2. Marca dos puntos · 3. Indica la distancia y comprueba la escala';groups.scale.append(steps);
  into('scale',['traceNew','traceAddImage','traceCalibrate','traceVerify','traceConfirm']);into('draw',['traceWall','traceDoor','traceWindow','traceRoom','traceUndoPoint','traceCloseRoom']);if(window.RubikRoomsFromWallsUI&&project.walls.length){const b=document.createElement('button');b.id='traceRoomsFromWalls';b.className='btn';b.textContent=L3('Estancias desde los muros…','Rooms from walls…','由墙体生成房间…');b.onclick=()=>{cancel();RubikRoomsFromWallsUI.open();};groups.draw.append(b);}into('review',['traceEdit','traceNavigate']);into('file',['traceExport','traceImport']);groups.file.append(privacy);
  const hide=actions.querySelector('#traceHidePanel');hide.className='btn panel-back';hide.setAttribute('data-panel-back','');hide.textContent='← Cerrar herramientas';head.append(hide,title,note);
  assistPanel(panel);detectPanel(panel);
  const snapLabel=document.createElement('label'),snapInput=document.createElement('input');snapInput.id='traceSnap';snapInput.type='checkbox';snapInput.checked=snapEnabled;snapInput.onchange=()=>snapEnabled=snapInput.checked;snapLabel.append(snapInput,document.createTextNode(' Ajustar extremos y ángulos 45°/90°'));groups.draw.append(snapLabel);
  // H-22: con la cota de calibración girada y sin muros todavía, se propone enderezar la imagen (no se hace sin la persona).
  // El texto no depende del ajuste: desde H-20 el imán de ángulo solo actúa a menos de 5°, y el aviso sale hasta 15° y con el ajuste apagado.
  {const tl=T.tilt(project),en=typeof LANG!=='undefined'&&LANG==='en';if(tl&&Math.abs(tl.deg)>=0.25&&Math.abs(tl.deg)<=15&&!project.walls.length){const box=document.createElement('div');box.className='room-suggest';box.id='traceTilt';const g=Math.abs(tl.deg).toFixed(1).replace('.',en?'.':',');
   const msg=document.createElement('p');msg.textContent=en?`The calibration dimension is turned ${g}° in the plan: the photo is not straight. Straighten it before drawing, so walls come out straight without drifting from the image.`:`La cota de calibración está girada ${g}° en el plano: la foto no está recta. Enderézala antes de trazar, para que los muros salgan rectos sin separarse de la imagen.`;
   const go=document.createElement('button');go.className='btn';go.id='traceStraighten';go.textContent=en?'Straighten the image':'Enderezar la imagen';go.onclick=()=>{try{apply(p=>T.straighten(p));render();status(en?`Image turned ${g}°. Calibration and second dimension still hold.`:`Imagen girada ${g}°. La calibración y la segunda cota siguen valiendo.`);}catch(e){report(e);}};
   box.append(msg,go);groups.scale.append(box);}}
  const c=project.scale.calibration,v=project.scale.verification;if(c){const text=document.createElement('p');text.id='traceScaleSummary';text.textContent=`Calibración: ${c.knownLengthMm} mm (${c.mmPerPixel.toFixed(4).replace('.',',')} mm por píxel). `+(v?`Segunda cota: mide ${v.measuredLengthMm} mm, indicada ${v.knownLengthMm} mm (${T.verificationText(v)}): ${v.status==='consistent'?'concuerda; puedes confirmar la escala.':'no concuerda; repítela o recalibra.'}`:'Falta la segunda cota para poder confirmar la escala.');groups.scale.append(text);}
  if(project.sourceImages?.length){const label=document.createElement('label');label.textContent='Imagen de referencia';const selector=document.createElement('select');selector.id='traceImageSelect';for(const [i,im]of project.sourceImages.entries()){const o=document.createElement('option');o.value=im.id;o.textContent=`Imagen ${i+1} · ${im.widthPx} × ${im.heightPx} px`;selector.append(o);}selector.value=image().id;selector.onchange=()=>{cancel();selectedImage=selector.value;render();};label.append(selector);groups.image.append(label);
   const im=image();if(!im.placement){const place=document.createElement('button');place.className='btn';place.id='tracePlaceImage';place.textContent='Colocar imagen sin transformación';place.onclick=()=>{try{apply(p=>{p.sourceImages.find(i=>i.id===im.id).placement={originMm:{x:0,y:0},rotationDeg:0,mmPerPixel:10};});fitView();}catch(e){report(e);}};groups.image.append(place);}
   for(const [id,labelText,type,value,fn]of [['traceVisible','Mostrar imagen','checkbox',im.visible!==false,(p,val)=>p.sourceImages.find(i=>i.id===im.id).visible=val],['traceOpacity','Opacidad (0–1)','number',im.opacity??.55,(p,val)=>p.sourceImages.find(i=>i.id===im.id).opacity=val],['traceImageX','Origen X (mm)','number',im.placement?.originMm.x??0,(p,val)=>p.sourceImages.find(i=>i.id===im.id).placement.originMm.x=val],['traceImageY','Origen Y (mm)','number',im.placement?.originMm.y??0,(p,val)=>p.sourceImages.find(i=>i.id===im.id).placement.originMm.y=val],['traceImageRotation','Giro (−180 a 180°)','number',im.placement?.rotationDeg??0,(p,val)=>p.sourceImages.find(i=>i.id===im.id).placement.rotationDeg=val]]){
    const l=document.createElement('label');l.textContent=labelText;const input=document.createElement('input');input.id=id;input.type=type;if(type==='checkbox')input.checked=value;else{input.value=value;input.step=id==='traceOpacity'?'.05':'1';}input.onchange=()=>{try{apply(p=>{if(id.startsWith('traceImage'))p.sourceImages.find(i=>i.id===im.id).placement??={originMm:{x:0,y:0},rotationDeg:0,mmPerPixel:10};fn(p,type==='checkbox'?input.checked:Number(input.value));});}catch(e){report(e);render();}};l.append(input);groups.image.append(l);
   }
   const del=document.createElement('button');del.className='btn danger';del.id='traceRemoveImage';del.textContent='Eliminar imagen';del.onclick=async()=>{if(!confirm('¿Eliminar la imagen de referencia? La geometría se conserva; exporta el ZIP antes si necesitas una copia.'))return;try{apply(p=>{p.sourceImages=p.sourceImages.filter(i=>i.id!==im.id);if(p.scale.calibration?.sourceImageId===im.id)p.scale={confidence:'pending',method:'none'};});undoStack.length=redoStack.length=0;await cleanup();}catch(e){report(e);}};groups.image.append(del);
  }
  const warnings=document.createElement('div');warnings.id='traceWarnings';warnings.setAttribute('aria-label','Avisos de revisión');for(const w of T.warnings(project)){const b=document.createElement('button');b.className='btn';b.dataset.target=w.id;b.textContent=`${describeTarget(w.id)}: ${w.message} (${w.code})`;b.onclick=()=>locate(w.id);warnings.append(b);}if(!warnings.childNodes.length)warnings.textContent='Sin avisos W1–W4. Las medidas siguen siendo orientativas.';groups.review.append(warnings);
  for(const body of Object.values(groups))if(!body.childNodes.length)body.parentElement.hidden=true;
  layoutPanel(panel);
 }
 // Phase A layout review: read-only, recomputed on every render; the threshold lives only in memory and never in the project.
 function layoutPanel(panel){const L=window.FloorPlanLayoutReview;if(!L)return;
  const box=document.createElement('section');box.id='layoutReview';box.setAttribute('aria-label','Revisión de distribución');panel.append(box);
  const title=document.createElement('h3');title.textContent='Revisión de distribución · solo lectura';box.append(title);
  const note=document.createElement('p');note.textContent='Revisa huellas de muebles en planta y el barrido de puertas. No mueve ni guarda nada. No evalúa altura, recorridos completos, normativa ni accesibilidad.';box.append(note);
  const label=document.createElement('label');label.textContent='Holgura mínima entre muebles (mm, opcional) ';const input=document.createElement('input');input.id='layoutReviewClearance';input.type='number';input.min='1';input.step='1';input.inputMode='numeric';input.value=layoutClearanceMm??'';
  input.onchange=()=>{const v=input.value.trim(),n=v===''?null:Number(v);if(n!==null&&!(Number.isFinite(n)&&n>0)){report(Error('La holgura mínima debe ser un número de milímetros mayor que 0.'));input.value=layoutClearanceMm??'';return;}const next=n===null?null:Math.round(n);if(next===layoutClearanceMm)return;layoutClearanceMm=next;render();};
  label.append(input);box.append(label);
  let result;try{result=L.review(project,{clearanceMm:layoutClearanceMm,label:o=>typeof nm==='function'?nm(o.name):o.name,stairConflicts:window.FloorPlanBuildingUI?.conflicts()||[]});}catch(e){layoutActive=null;drawReview(null);const error=document.createElement('p');error.id='layoutReviewStatus';error.textContent='No se pudo revisar: '+(e.message||e);box.append(error);return;}
  const state={checked:'comprobado',partial:'parcial',insufficient_evidence:'evidencia insuficiente'};
  const summary=document.createElement('p');summary.id='layoutReviewStatus';summary.dataset.status=result.status;
  summary.textContent=`Estado: ${state[result.status]} · Solapes: ${state[result.checks.solapes.status]} · Holgura: ${state[result.checks.holgura.status]} · Puertas: ${state[result.checks.puertas.status]}`+[result.checks.holgura.reason,result.checks.puertas.status!=='checked'?result.checks.puertas.reason:null].filter(Boolean).map(r=>' · '+r).join('')+(result.scaleConfidence!=='real'?' · Escala no confirmada: distancias orientativas (W4).':'');box.append(summary);
  const list=document.createElement('div');list.id='layoutReviewFindings';box.append(list);
  const kinds={solape:'Solape',holgura:'Holgura',puerta:'Puerta',escalera:'Mueble sobre escalera (BW5)'};
  const active=result.findings.find(f=>findingKey(f)===layoutActive);if(!active)layoutActive=null;drawReview(active||null);
  for(const f of result.findings){const b=document.createElement('button');b.className='btn';b.dataset.code=f.code;b.dataset.key=findingKey(f);b.setAttribute('aria-pressed',String(f===active));b.textContent=`${kinds[f.code]} · ${f.objects.map(describeTarget).join(' + ')}: ${f.message}`;b.title=`${f.method}. ${f.limitation}`;b.onclick=()=>{layoutActive=findingKey(f);locate(f.code==='puerta'?f.objects[1]:f.objects[0]);render();};list.append(b);}
  if(active){const caption=document.createElement('p');caption.id='layoutReviewActive';caption.textContent='Resaltado en el plano · '+reviewCaption(active);box.append(caption);const clear=document.createElement('button');clear.className='btn';clear.id='layoutReviewClearHighlight';clear.textContent='Quitar resaltado del plano';clear.onclick=()=>{layoutActive=null;render();};box.append(clear);}
  if(!result.findings.length)list.textContent='Sin hallazgos con los datos y el método actuales.';
  const limits=document.createElement('details');limits.id='layoutReviewLimits';const sum=document.createElement('summary');sum.textContent=`Exclusiones, omisiones y límites (${result.excluded.length+result.skipped.length+result.unsupported.length})`;limits.append(sum);
  const ul=document.createElement('ul');for(const text of [...result.excluded.map(e=>`Excluido ${e.objects.map(describeTarget).join(' + ')}: ${e.reason}`),...result.skipped.map(e=>`Sin evaluar ${describeTarget(e.id)}: ${e.reason}`),...result.unsupported.map(e=>`No comprobado (${e.check}): ${e.reason}`)]){const li=document.createElement('li');li.textContent=text;ul.append(li);}limits.append(ul);box.append(limits);
 }

 const findingKey=f=>f.code+':'+f.objects.join('+');
 const reviewCaption=f=>f.code==='escalera'?`Mueble sobre escalera (BW5): ${f.measurementMm} mm de penetración (${f.objects.join(' sobre ')})`:f.code==='solape'?`Solape de huellas: ${f.measurementMm} mm de penetración (${f.objects.join(' + ')})`:f.code==='holgura'?`Holgura: ${f.measurementMm} mm < umbral ${f.thresholdMm} mm (${f.objects.join(' + ')})`:`Puerta ${f.objects[0]}: la hoja alcanza ${f.objects[1]} a ≈${f.measurementDeg}° de 90°`;
 // Draws only the exact evidence computed by FloorPlanLayoutReview, in plan millimetres (same viewBox as the plan).
 function drawReview(f){const g=$('#gReview');if(!g)return;g.replaceChildren();delete g.dataset.finding;if(!f||!f.evidence)return;g.dataset.finding=findingKey(f);
  const ns=svg.namespaceURI,e=f.evidence,red='#d0103a',pts=P=>P.map(v=>`${v.x},${v.y}`).join(' ');
  const el=(tag,attrs,cls)=>{const n=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,v);n.setAttribute('vector-effect','non-scaling-stroke');if(cls)n.setAttribute('class',cls);g.append(n);return n;};
  const outline=P=>el('polygon',{points:pts(P),fill:'none',stroke:red,'stroke-width':2,'stroke-dasharray':'6 4'},'review-footprint');
  // No text is drawn on the plan (it would cover room and furniture labels); the measurement is given as an accessible title
  // here and as visible text in the review panel.
  const title=document.createElementNS(ns,'title');title.textContent=reviewCaption(f);g.append(title);
  if(e.kind==='overlap'){e.footprints.forEach(outline);if(e.polygon.length>=3)el('polygon',{points:pts(e.polygon),fill:red,'fill-opacity':.45,stroke:red,'stroke-width':2},'review-overlap');}
  else if(e.kind==='clearance'){e.footprints.forEach(outline);el('line',{x1:e.a.x,y1:e.a.y,x2:e.b.x,y2:e.b.y,stroke:red,'stroke-width':4,'stroke-linecap':'round'},'review-gap');for(const p of [e.a,e.b])el('circle',{cx:p.x,cy:p.y,r:35,fill:red},'review-gap-end');}
  else if(e.kind==='door'){const h=e.hinge,R=e.radiusMm,at=d=>{const r=d*Math.PI/180;return {x:h.x+R*(Math.cos(r)*e.closed.x+Math.sin(r)*e.open.x),y:h.y+R*(Math.cos(r)*e.closed.y+Math.sin(r)*e.open.y)};};
   const sweep=e.closed.x*e.open.y-e.closed.y*e.open.x>0?1:0,c=at(0),o=at(90),tip=e.leaf[1];
   el('path',{d:`M${h.x} ${h.y}L${c.x} ${c.y}A${R} ${R} 0 0 ${sweep} ${o.x} ${o.y}Z`,fill:red,'fill-opacity':.12,stroke:red,'stroke-width':1.5,'stroke-dasharray':'5 3'},'review-door-sweep');
   el('path',{d:`M${h.x} ${h.y}L${tip.x} ${tip.y}A${R} ${R} 0 0 ${sweep} ${o.x} ${o.y}Z`,fill:red,'fill-opacity':.35,stroke:'none'},'review-door-blocked');
   outline(e.footprint);el('line',{x1:h.x,y1:h.y,x2:tip.x,y2:tip.y,stroke:red,'stroke-width':4,'stroke-linecap':'round'},'review-door-leaf');}
 }
 function focusPoint(point){view.x0=point.x-svg.clientWidth/2/view.s;view.y0=point.y-svg.clientHeight/2/view.s;applyView();drawPoints();}
 function locate(id){const groups=[['wall',project.walls],['opening',project.openings],['room',project.rooms]];for(const [kind,list]of groups)if(list.some(e=>e.id===id)){editing={kind,id};ui.sel=null;renderPanel();drawer('panel',true);const e=list.find(e=>e.id===id);const w=kind==='opening'?project.walls.find(w=>w.id===e.wallId):e;const point=kind==='room'?{x:e.polygon.reduce((n,p)=>n+p.x,0)/e.polygon.length,y:e.polygon.reduce((n,p)=>n+p.y,0)/e.polygon.length}:kind==='opening'?{x:w.start.x+(w.end.x-w.start.x)*(e.offsetMm+e.widthMm/2)/Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y),y:w.start.y+(w.end.y-w.start.y)*(e.offsetMm+e.widthMm/2)/Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y)}:{x:(w.start.x+w.end.x)/2,y:(w.start.y+w.end.y)/2};focusPoint(point);return;}const obj=project.objects.find(o=>o.id===id);if(obj){select({kind:'furn',id});drawer('panel',true);focusPoint(obj.position);}else toast('Revisa la calibración y la segunda cota.',5000);}
 // What a warning or an edit refers to, in words: never the internal ID.
 function describeTarget(id){const len=w=>(Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y)/1000).toFixed(2).replace('.',',');const show=n=>typeof nm==='function'?nm(n):n;
  const w=project.walls.find(e=>e.id===id);if(w)return `Muro de ${len(w)} m`;
  const o=project.openings.find(e=>e.id===id);if(o)return `${window.FloorPlanOpenings?.LABEL[o.kind]||'Hueco'} de ${o.widthMm} mm`;
  const r=project.rooms.find(e=>e.id===id);if(r)return `Estancia «${show(r.name)}»`;
  const ob=(project.objects||[]).find(e=>e.id===id);if(ob)return `«${show(ob.name)}»`;if(/^st[a-z]*_/.test(id))return 'Escalera';
  const i=(project.sourceImages||[]).findIndex(e=>e.id===id);if(i>=0)return `Imagen ${i+1}`;
  return id===project.id?'Proyecto':'Elemento';}
 // While editing, the edit view goes above the tools so its head and «Volver» are at the top; afterwards the usual order returns.
 function editPanel(){if(!editing){const root=$('#panel'),tools=$('#tracePanel');if(root.previousElementSibling!==tools)root.parentElement.insertBefore(tools,root);return false;}const {kind,id}=editing,e=(kind==='wall'?project.walls:kind==='opening'?project.openings:project.rooms).find(e=>e.id===id);if(!e){editing=null;return false;}const root=$('#panel');root.replaceChildren();const aside=root.parentElement;if(aside.firstElementChild!==root){aside.insertBefore(root,aside.firstElementChild);aside.scrollTop=0;}const view=document.createElement('div');view.className='panel-view';root.append(view);
  const head=document.createElement('div');head.className='panel-head';view.append(head);const panel=document.createElement('div');panel.className='panel-body';view.append(panel);
  const title=document.createElement('h3');title.textContent=`Editar ${kind==='wall'?'muro':kind==='opening'?'hueco':'estancia'}`;const context=document.createElement('p');context.className='muted panel-context';context.textContent=`${describeTarget(id)} · revisión: ${e.source?.review==='confirmed'?'confirmada':'sin revisar'}`;
  const fields=kind==='wall'?[['start.x','Inicio X (mm)'],['start.y','Inicio Y (mm)'],['end.x','Fin X (mm)'],['end.y','Fin Y (mm)'],['thicknessMm','Grosor (mm)'],['heightMm','Altura (mm)']]:kind==='opening'?[['offsetMm','Distancia desde inicio del muro (mm)'],['widthMm','Ancho (mm)'],['heightMm','Altura (mm)'],['sillHeightMm','Antepecho (mm)']]:[['name','Nombre de estancia']];
  const form=document.createElement('form');panel.append(form);const inputs=[];for(const [path,text]of fields){const label=document.createElement('label');label.textContent=text;label.style.display='block';const input=document.createElement('input');input.id='traceEdit-'+path.replace('.','-');input.type=path==='name'?'text':'number';input.required=true;input.style.width='100%';input.style.padding='8px';input.style.fontSize='16px';input.value=path.split('.').reduce((o,k)=>o[k],e);label.append(input);form.append(label);inputs.push([path,input]);}
  // Declared wall type: the same block and binding as the wall panel (index.html), stored through this editor's apply.
  if(kind==='wall'){const box=document.createElement('div');SafeDOM.markup(box,wallStructureBlock(e));form.append(box);
   bindWallStructure(box,(structure,source)=>{try{apply(p=>{const n=Core.declareWallStructure(p,id,structure,source);p.walls=n.walls;p.schemaVersion=n.schemaVersion;});status('Tipo declarado del muro actualizado (dato orientativo).');}catch(error){report(error);}});}
  let polygon;if(kind==='room'){const label=document.createElement('label');label.textContent='Vértices X,Y en mm (uno por línea)';polygon=document.createElement('textarea');polygon.id='traceEditPolygon';polygon.style.width='100%';polygon.rows=6;polygon.value=e.polygon.map(p=>`${p.x},${p.y}`).join('\n');label.append(polygon);form.append(label);}
  const footer=document.createElement('div');footer.className='panel-foot actions';const foot=document.createElement('div');foot.className='panel-foot-row';footer.append(foot);view.append(footer);
  const saveButton=document.createElement('button');saveButton.className='btn primary';saveButton.textContent='Guardar geometría';saveButton.id='traceEditSave';form.append(saveButton);
  form.onsubmit=event=>{event.preventDefault();let reversed=0;try{apply(p=>{const target=(kind==='wall'?p.walls:kind==='opening'?p.openings:p.rooms).find(x=>x.id===id);for(const [path,input]of inputs){const keys=path.split('.'),owner=keys.length===2?target[keys[0]]:target;owner[keys.at(-1)]=path==='name'?input.value:Number(input.value);}if(polygon)target.polygon=polygon.value.split('\n').filter(l=>l.trim()).map(l=>{const a=l.split(',').map(Number);if(a.length!==2)throw Error('Cada vértice requiere X,Y.');return {x:a[0],y:a[1]};});target.source={method:target.source?.method==='suggested'?'suggested':'manual',review:'unreviewed'};if(kind==='opening')FloorPlanOpenings.assertGuard(project,p,id);if(kind==='wall')reversed=FloorPlanOpenings.wallEdited(project,p,id).length;});status(reversed?'Muro invertido: sus huecos conservan su posición y su sentido; revísalos.':'Geometría actualizada; revisa los avisos.');}catch(e){report(e);}};
  for(const [id,text,fn]of [['traceReviewed','Confirmar revisión de este elemento',()=>apply(p=>{const target=(kind==='wall'?p.walls:kind==='opening'?p.openings:p.rooms).find(e=>e.id===editing.id);target.source={method:target.source?.method||'manual',review:'confirmed'};})],['traceDeleteGeometry','Eliminar elemento',()=>{if(confirm('¿Eliminar este elemento? Al borrar un muro se eliminan también sus huecos.')){const target=editing;editing=null;apply(p=>T.remove(p,target.kind,target.id));}}],['traceEditBack','← Plano propio',()=>{editing=null;renderPanel();$('#tracePanel').scrollIntoView({block:'start'});}]]){const b=document.createElement('button');b.id=id;b.className='btn';b.textContent=text;b.onclick=()=>{try{fn();}catch(e){report(e);}};if(id==='traceEditBack'){b.className='btn panel-back';b.setAttribute('data-panel-back','');b.title='Volver a las herramientas de «Plano propio»';head.append(b,title,context);}else foot.append(b);}return true;
 }
 let snapEnabled=true,newImage=true,newProjectName='Plano desde imagen';
 const traceOpen={};   // open/closed groups of the «Plano propio» panel during the session
 $('#traceBtn').onclick=()=>{shown=true;render();drawer('panel',true);};

 let chain=[],lastPointer;
 const word=(a,b,c)=>LANG==='en'?b:LANG==='zh'?c:a;
 function segment(q){
  const a=points[0],side=Number($('#modSide')?.value||0),width=Number($('#modWidth')?.value||project.defaults.wallThicknessMm);
  if(!Number.isFinite(width)||width<20||width>1500)throw Error(word('Espesor 20–1500 mm','Thickness 20–1500 mm','厚度 20–1500 mm'));
  let x=q.x-a.x,y=q.y-a.y;
  if($('#modSquare')?.checked){if(Math.abs(x)>Math.abs(y))y=0;else x=0;}
  const d=Math.hypot(x,y);
  if(!Number.isFinite(d)||d<1)throw Error(word('Longitud inválida','Invalid length','长度无效'));
  const b={x:a.x+x,y:a.y+y},offset=p=>({x:p.x+y/d*side*width/2,y:p.y-x/d*side*width/2});
  return {a,b,start:offset(a),end:offset(b),width};
 }
 function join(u,v,p){
  const x=u.end.x-u.start.x,y=u.end.y-u.start.y,X=v.end.x-v.start.x,Y=v.end.y-v.start.y,D=x*Y-y*X;
  if(Math.abs(D)<1e-6){
   if(x*X+y*Y<=0||Math.hypot(u.end.x-v.start.x,u.end.y-v.start.y)>1)throw Error(word('Encuentro ambiguo','Ambiguous junction','连接不明确'));
   return;
  }
  const t=((v.start.x-u.start.x)*Y-(v.start.y-u.start.y)*X)/D;
  const pt={x:u.start.x+t*x,y:u.start.y+t*y};
  if(t<=0||(v.end.x-pt.x)*X+(v.end.y-pt.y)*Y<=0)throw Error(word('Revisa la esquina','Check corner','检查转角'));
  const shift=((v.start.x-pt.x)*X+(v.start.y-pt.y)*Y)/Math.hypot(X,Y);
  for(const o of p.openings)if(o.wallId===v.id)o.offsetMm+=shift;
  u.end={...pt};v.start=pt;
 }
 function snapWall(raw){
  const tolerance=10/view.s;
  if(snapEnabled){
   if(points.length&&chain.length>=2&&Math.hypot(raw.x-chain[0].a.x,raw.y-chain[0].a.y)<tolerance)return {...chain[0].a};
   const nearest=project.walls.filter(w=>w.status!=='demolished').map(w=>T.segmentPoint(raw,w.start,w.end)).sort((a,b)=>a.distance-b.distance)[0];
   if(nearest?.distance<tolerance&&nearest.t>0&&nearest.t<1&&!project.walls.some(w=>[w.start,w.end].some(v=>Math.hypot(raw.x-v.x,raw.y-v.y)<tolerance)))return nearest.point;
  }
  return T.snap(raw,points.at(-1),project.walls,snapEnabled,tolerance);
 }
 function wallPoint(q){
  if(!points.length){chain=[];points=[q];return;}
  if(chain.some(k=>!project.walls.some(w=>w.id===k.id))){chain=[];points=[q];return;}
  const s=segment(q),continuous=$('#modChain')?.checked,near=a=>Math.hypot(a.x-s.b.x,a.y-s.b.y)<1;
  const closing=continuous&&chain.length>=2&&near(chain[0].a);
  if(chain.some(k=>near(k.a))&&!closing)throw Error(word('Cierre ambiguo','Ambiguous closure','闭合不明确'));
  const turn=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  if(chain.slice(0,-1).some(k=>turn(k.a,k.b,s.a)*turn(k.a,k.b,s.b)<-1&&turn(s.a,s.b,k.a)*turn(s.a,s.b,k.b)<-1))
   throw Error(word('El trazado se cruza','Path crosses itself','路径相交'));
  const polygon=chain.map(k=>k.a).concat(s.a);
  const makeRoom=closing&&confirm(word('¿Crear estancia dentro de estos muros?','Create room inside these walls?','在墙内创建房间？'));
  apply(p=>{
   const w=T.wall(p,s.start,s.end);w.thicknessMm=s.width;s.id=w.id;
   const lookup=k=>p.walls.find(v=>v.id===k.id);
   if(chain.length)join(lookup(chain.at(-1)),w,p);
   if(closing)join(w,lookup(chain[0]),p);
   if(makeRoom){
    const walls=[...chain,s].map(lookup);
    const sign=Math.sign(polygon.reduce((n,a,i)=>{const b=polygon[(i+1)%polygon.length];return n+a.x*b.y-b.x*a.y;},0));
    const edges=walls.map(w=>{const x=w.end.x-w.start.x,y=w.end.y-w.start.y,k=sign*w.thicknessMm/2/Math.hypot(x,y),move=a=>({x:a.x-y*k,y:a.y+x*k});return {start:move(w.start),end:move(w.end)};});
    edges.forEach((v,i)=>join(edges.at(i-1),v,p));
    const poly=edges.map(e=>e.start);
    if(!p.rooms.some(r=>r.polygon.length===poly.length&&poly.every(a=>r.polygon.some(b=>Math.hypot(a.x-b.x,a.y-b.y)<1))))T.room(p,poly,word('Estancia','Room','房间'));
   }
  });
  if(continuous&&!closing){chain.push(s);points=[s.b];}else{points=[];chain=[];}
 }
 function preview(q){
  $('#modPreview')?.remove();if(mode!=='wall'||!points.length)return;
  try{const s=segment(q),line=document.createElementNS(svg.namespaceURI,'line');
   for(const [k,v] of Object.entries({id:'modPreview',x1:s.start.x,y1:s.start.y,x2:s.end.x,y2:s.end.y,stroke:'#783B4B','stroke-width':s.width,opacity:.55,'pointer-events':'none'}))line.setAttribute(k,v);
   $('#gTrace').append(line);
  }catch{}
 }
 svg.addEventListener('pointermove',e=>{if(mode==='wall'&&points.length)preview(lastPointer=snapWall(toMM(e)));});
 document.addEventListener('keydown',e=>{if(mode==='wall'&&points.length&&e.key==='Tab'&&!e.shiftKey&&!e.target.closest('#paletteWallBanner')&&$('#paletteWallBanner')?.offsetWidth){e.preventDefault();if($('#wallPrecision').hidden)$('#modPrecisionToggle').click();$('#modLength').focus();}});
 window.mountWallTools=(host,tx)=>{
  const form=document.createElement('form');form.id='wallPrecision';
  form.innerHTML='<select id="modSide"><option value="0">'+tx('Eje','Axis','轴线')+'</option><option value="1">'+tx('Izquierda','Left','左')+'</option><option value="-1">'+tx('Derecha','Right','右')+'</option></select><label><input id="modChain" type="checkbox">'+tx('Continuo','Chain','连续')+'</label><label><input id="modSquare" type="checkbox">90°</label><label>'+tx('Espesor','Width','厚度')+' <input id="modWidth" type="number" min="20" max="1500" value="'+project.defaults.wallThicknessMm+'"> mm</label><label>'+tx('Largo','Length','长度')+' <input required id="modLength" type="number" step="any" min=".001"> m</label><label><input id="modAngle" type="number" step="any" value="0">°</label><button class="btn primary">+ '+tx('Tramo','Segment','线段')+'</button><button type="button" class="btn" id="modUndo">↶ '+tx('Deshacer','Undo','撤销')+'</button>';
  const toggle=document.createElement('button');
  toggle.type='button';toggle.id='modPrecisionToggle';toggle.className='btn';
  toggle.setAttribute('aria-controls',form.id);
  toggle.textContent=tx('Precisión','Precision','精确绘制');
  const expand=open=>{form.hidden=!open;toggle.setAttribute('aria-expanded',String(open));};
  toggle.onclick=()=>expand(form.hidden);
  expand(!matchMedia('(max-width:900px), (max-height:500px)').matches);
  host.append(toggle,form);
  const target=()=>{const a=Number($('#modAngle').value)*Math.PI/180,d=1000*Number($('#modLength').value);return {x:points[0].x+d*Math.cos(a),y:points[0].y-d*Math.sin(a)};};
  form.oninput=()=>{if(points.length)preview($('#modLength').value?target():lastPointer);};
  form.onsubmit=e=>{e.preventDefault();if(!points.length)return status(tx('Marca el inicio','Pick start','选择起点'));try{wallPoint(target());drawPoints();$('#modLength').select();}catch(err){report(err);}};
  $('#modUndo').onclick=()=>{const prev=points.length&&chain.at(-1);undo();if(prev&&!project.walls.some(w=>w.id===prev.id)){chain.pop();points=[prev.a];drawPoints();}};
 };
 let tapping=null;
 // Capture only intentional drawing taps. Dragging in a trace mode never creates geometry.
 svg.addEventListener('pointerdown',e=>{if(mode==='navigate')return;if(e.button!==0)return;closeDrawers();if(tapping){tapping.cancel=true;e.stopImmediatePropagation();return;}tapping={id:e.pointerId,x:e.clientX,y:e.clientY,cancel:false};svg.setPointerCapture(e.pointerId);e.stopImmediatePropagation();},true);
 svg.addEventListener('pointermove',e=>{if(!tapping)return;if(Math.hypot(e.clientX-tapping.x,e.clientY-tapping.y)>10)tapping.cancel=true;e.stopImmediatePropagation();},true);
 svg.addEventListener('pointerup',e=>{if(!tapping||tapping.id!==e.pointerId)return;const tap=tapping;tapping=null;e.stopImmediatePropagation();if(tap.cancel)return;try{const world=toMM(e);
   if(['calibrate','verify'].includes(mode)){const im=image();if(!im?.placement)throw Error('Importa y selecciona una imagen primero.');points.push(T.worldToImage(im,world));if(points.length===2){distanceMode=mode;$('#traceKnown').value='';$('#traceDistanceError').textContent='';$('#tracePoints').textContent=points.map(p=>`(${p.x.toFixed(2)}, ${p.y.toFixed(2)}) px originales`).join(' → ');traceOpenTap={t:performance.now(),x:lastTap.x,y:lastTap.y};$('#traceDistance').showModal();$('#traceKnown').focus();}drawPoints();}
   else if(mode==='wall'||mode==='room'){if(mode==='room'&&points.length>=200)throw Error('Máximo 200 vértices por estancia.');const q=mode==='wall'?snapWall(world):T.snap(world,points.at(-1),project.walls,snapEnabled,10/view.s);if(mode==='wall')wallPoint(q);else points.push(q);drawPoints();}
   else if(mode==='door'||mode==='window'){const closest=project.walls.filter(w=>w.status!=='demolished').map(w=>({w,d:T.segmentPoint(world,w.start,w.end).distance})).sort((a,b)=>a.d-b.d)[0];if(!closest||closest.d>Math.max(closest.w.thicknessMm/2,16/view.s))throw Error('Toca cerca del muro que debe contener el hueco.');const before=project;apply(p=>{const o=T.opening(p,closest.w.id,world,mode);FloorPlanOpenings.assertGuard(before,p,o.id);});status('Hueco creado. Con «Seleccionar» puedes tocarlo en el plano y editarlo.');}
   else if(mode==='edit'){const opened=project.openings.map(o=>{const w=project.walls.find(w=>w.id===o.wallId),L=T.segmentPoint(world,w.start,w.end).t*T_SEG_LENGTH(w);return {o,w,L,d:T.segmentPoint(world,w.start,w.end).distance};}).find(x=>x.L>=x.o.offsetMm&&x.L<=x.o.offsetMm+x.o.widthMm&&x.d<=Math.max(x.w.thicknessMm/2,12/view.s));if(opened)locate(opened.o.id);else{const nearest=project.walls.map(w=>({w,d:T.segmentPoint(world,w.start,w.end).distance})).sort((a,b)=>a.d-b.d)[0];if(nearest&&nearest.d<=Math.max(nearest.w.thicknessMm/2,12/view.s))locate(nearest.w.id);else{const hit=e.target.closest('[data-room]');if(hit)locate(hit.dataset.room);else toast('No hay geometría en este punto.');}}}
  }catch(e){if(mode!=='wall')points=[];drawPoints();report(e);}},true);
 const T_SEG_LENGTH=w=>Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y);
 svg.addEventListener('pointercancel',()=>{tapping=null;},true);
 $('#traceDistanceCancel').onclick=()=>{points=[];drawPoints();$('#traceDistance').close();};$('#traceDistance').addEventListener('cancel',()=>{points=[];drawPoints();});
 $('#traceDistanceSave').onclick=()=>{try{const captured=points,im=image();apply(p=>distanceMode==='calibrate'?T.calibrate(p,im.id,captured[0],captured[1],Number($('#traceKnown').value)):T.verify(p,captured[0],captured[1],Number($('#traceKnown').value)));points=[];mode='navigate';$('#traceDistance').close();drawPoints();render();const v=project.scale.verification;status(distanceMode==='calibrate'?'Calibración guardada. Ahora mide una segunda cota independiente con «Segunda cota». La geometría en mm se conserva; revisa su correspondencia con la imagen.':v.status==='consistent'?`Segunda cota: ${v.measuredLengthMm} mm frente a ${v.knownLengthMm} mm indicados (${T.verificationText(v)}). Concuerda: ya puedes pulsar «Confirmar escala».`:`Segunda cota: ${v.measuredLengthMm} mm frente a ${v.knownLengthMm} mm indicados (${T.verificationText(v)}). No concuerda: la escala no se confirma; repite la medida con más zoom o recalibra.`);drawer('panel',true);}catch(e){$('#traceDistanceError').textContent=e.message;}};
 function openImage(createNew=true,name='Plano desde imagen'){newImage=createNew;newProjectName=name;$('#traceImageFile').click();}
 async function addImage(file,createNew,name=newProjectName,{transaction}={}){const session=transaction||FloorPlanApp.beginFileImport(),valid=()=>FloorPlanApp.fileImportCurrent(session),serial=++operation,current=project.id,initial=snap();let buffer;try{buffer=await file.arrayBuffer();}catch{throw Error('No se pudo leer la imagen. Vuelve a seleccionarla desde el dispositivo.');}if(!valid())return;const bytes=new Uint8Array(buffer),info=T.imageInfo(bytes,file.type,file.name);const rotation=T.orientationAngle(info);if(rotation===undefined)throw Error('El JPEG tiene orientación EXIF reflejada. Exporta una copia PNG con la orientación aplicada antes de importarlo.');await decode(bytes,info);const sha=await P.digest(bytes);if(!valid()||serial!==operation||current!==project.id||snap()!==initial)return;
  const next=createNew?T.blank(name):Core.clone(project);if((next.sourceImages||[]).length>=20)throw Error('Máximo 20 imágenes por proyecto.');Core.raiseVersion(next,info.mediaType==='image/webp'?'1.2.0':'1.1.0');const key=Core.id('img'),im={id:Core.id('img'),mediaType:info.mediaType,widthPx:info.widthPx,heightPx:info.heightPx,bytes:bytes.length,sha256:sha,storage:{kind:'local-browser',ref:key},placement:{originMm:{x:0,y:0},rotationDeg:rotation,mmPerPixel:10},visible:true,opacity:.55};(next.sourceImages||=[]).push(im);Core.validate(next);await I.put([[key,new Blob([bytes],{type:info.mediaType})]]);
  try{if(!valid()||serial!==operation||current!==project.id||snap()!==initial){await I.remove([key]);return;}if(createNew){project=FloorPlanApp.adoptImported(project,next,name,session);undoStack.length=redoStack.length=0;ui.sel=null;editing=null;FloorPlanApp.fileImportCompleted(session,'image');}else{apply(p=>{p.schemaVersion=next.schemaVersion;(p.sourceImages||=[]).push(im);});}selectedImage=im.id;refreshProject();renderAll();fitView();shown=true;render();drawer('panel',true);status('Imagen local preparada. Calibra antes de trazar; medidas orientativas.');window.dispatchEvent(new Event('floorplan-image-imported'));return im;}catch(e){await I.remove([key]);throw e;}
 }
 $('#traceImageFile').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{if(file.size>T.LIMITS.bytes)throw Error('La imagen supera 15 MiB.');await addImage(file,newImage);}catch(err){report(err);}};
 async function importZip(file,{transaction}={}){if(file.size>T.LIMITS.packageBytes)throw Error('El ZIP supera 320 MB.');const session=transaction||FloorPlanApp.beginFileImport(),valid=()=>FloorPlanApp.fileImportCurrent(session),serial=++operation,current=project.id,initial=snap(),buffer=await file.arrayBuffer();
  // A building package (building.json, manifest.json, levels/…) is detected by the 1.x reader refusing its paths.
  let entries;try{entries=await P.unzip(buffer);}catch(e){if(/Ruta ZIP no permitida: (building\.json|manifest\.json|levels\/)/.test(e.message))return window.FloorPlanBuildingUI.importZip(buffer,file.name.replace(/\.zip$/i,''),session);throw e;}
  const result=await P.validateEntries(entries,decode),pending=[];
  for(const {image,bytes}of result.images){const key=Core.id('img');image.storage={kind:'local-browser',ref:key};pending.push([key,new Blob([bytes],{type:image.mediaType})]);}Core.validate(result.project);if(!valid()||serial!==operation||current!==project.id||snap()!==initial)return;
  await I.put(pending);try{if(!valid()||serial!==operation||current!==project.id||snap()!==initial){await I.remove(pending.map(e=>e[0]));return;}const next=adoptProject(result.project,result.project.name||'Proyecto ZIP importado',{transaction:session,origin:'project'});if(!next){await I.remove(pending.map(e=>e[0]));return;}status('ZIP importado localmente. Revisa la escala y los avisos.');return next;}catch(e){await I.remove(pending.map(e=>e[0]));throw e;}
 }
 $('#traceZipFile').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(file)try{await importZip(file);}catch(err){report(err);}};
 // Toque que abre «Distancia conocida»: el clic que el navegador sintetiza al levantar el dedo cae en el MISMO punto del
 // toque y no debe pulsar lo que queda debajo en el diálogo recién abierto (p. ej. el acceso al asistente). Solo se ignora
 // ese clic (mismo punto, < 700 ms); cualquier otro clic del diálogo funciona al momento.
 let lastTap={x:NaN,y:NaN},traceOpenTap=null;addEventListener('pointerup',e=>{lastTap={x:e.clientX,y:e.clientY};},true);
 $('#traceDistance').addEventListener('click',e=>{const o=traceOpenTap;if(!o)return;traceOpenTap=null;if(performance.now()-o.t<700&&Math.hypot(e.clientX-o.x,e.clientY-o.y)<12){e.preventDefault();e.stopImmediatePropagation();}},true);
 addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#traceDistance').open&&!rawDialog.open){cancel();editing=null;renderPanel();}});
 // Adopts a project built by an importer (DXF, RoomPlan) as a new library entry; the current one is kept.
 function adoptProject(next,name,{transaction,origin='import'}={}){const session=transaction||FloorPlanApp.beginFileImport();Core.prepare(next);if(!FloorPlanApp.fileImportCurrent(session))return null;if(!library)throw Error('La colección local no está disponible.');project=FloorPlanApp.adoptImported(project,next,name,session);editing=null;ui.sel=null;ui.mA=ui.mCur=null;undoStack.length=redoStack.length=0;cancel();FloorPlanApp.fileImportCompleted(session,origin);refreshProject();
  // H-16 · un plano importado con medidas ya es editable: el panel de calcar solo se abre si hay una imagen que calibrar
  // (si no, tapa el plano en el móvil y el panel de la estancia en el ordenador). Sigue en «Plano propio».
  shown=!!project.sourceImages?.length;
  if(!shown){$('#tracePanel').hidden=true;drawer(null);}
  renderAll();fitView();render();if(shown)drawer('panel',true);return project;}
 // 'missing' when a referenced image is not stored in this browser, so the caller can fall back to JSON.
 async function exportZip(){if(library?.isBuilding()){await window.FloorPlanBuildingUI.exportBuildingZip();return 'zip';}try{for(const im of project.sourceImages||[])if(!await I.get(im.storage?.ref||im.id))return 'missing';download('proyecto-plano.zip',await P.encode(project,I.get));return 'zip';}catch(e){report(e);return false;}}
 function wallDraft(){
  if(mode!=='wall'||!points.length)return null;
  const values=Array.from(document.querySelectorAll('#wallPrecision input,#wallPrecision select'),n=>[n.id,n.type==='checkbox'?n.checked:n.value]);
  return structuredClone({chain,points,values,expanded:$('#modPrecisionToggle')?.getAttribute('aria-expanded')==='true'});
 }
 function resumeWall(draft){
  if(!draft||draft.chain.some(k=>!project.walls.some(w=>w.id===k.id)))return;
  setTool('select');mode='wall';({chain,points}=structuredClone(draft));
  window.FloorPlanBuildPalette?.showWallBanner();
  for(const [id,value] of draft.values){const n=document.getElementById(id);if(n)n[n.type==='checkbox'?'checked':'value']=value;}
  const toggle=$('#modPrecisionToggle');
  if(toggle&&typeof draft.expanded==='boolean'&&(toggle.getAttribute('aria-expanded')==='true')!==draft.expanded)toggle.click();
  drawPoints();
  const length=$('#modLength');
  if(length?.value)length.dispatchEvent(new Event('input',{bubbles:true}));
 }
 window.FloorPlanTraceUI={wallDraft,resumeWall,mode:()=>mode,openImage,addImage,adoptProject,exportZip,render,editPanel,cancel,cleanup,decode,importZip,viewChanged,start,imageReady(id){const im=project.sourceImages?.find(i=>i.id===id);return !!im&&urls.has(im.storage.ref||im.id);}};render();
})();
