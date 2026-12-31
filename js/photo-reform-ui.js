/* FOT-01 «Reformar desde fotografía» · interfaz. Entradas: «Entregar» → tarjeta «Imágenes» y menú «Archivo».
   No es «Desde una imagen» (eso importa o calca un PLANO): aquí se prepara una propuesta visual ilustrativa sobre una
   foto. Recorrido: elegir foto → validar (formato real, tamaño, dimensiones, decodificación) → original sin metadatos →
   intención (opciones cerradas) → qué se enviaría → proveedor real BLOQUEADO (GOV-05 / IMG-04) → consentimiento →
   alternativas con el adaptador SIMULADO (local, sin red, sin coste) → comparar antes/después → descartar.
   El resultado simulado lleva SIEMPRE el rótulo «SIMULACIÓN · no generada por IA» (también dentro de la imagen) y no se
   puede descargar. Nada se guarda: la foto y los resultados viven en memoria mientras el diálogo está abierto. El
   proyecto no se toca. */
(function(){
 'use strict';
 const T=(es,en)=>typeof FloorPlanText==='function'?FloorPlanText(es,en):es;
 const C=window.RubikPhotoReformCore;if(!C)return;
 const $=s=>document.querySelector(s);
 // El diálogo se construye una vez al cargar: un texto dado como función se vuelve a escribir al cambiar de idioma.
 const live=[],put=f=>{f();live.push(f);};
 const el=(tag,attrs={},parent,text)=>{const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs))if(typeof v==='function')put(()=>n.setAttribute(k,v()));else if(v!==undefined&&v!==null&&v!==false)n.setAttribute(k,v===true?'':v);if(typeof text==='function')put(()=>{n.textContent=text();});else if(text!==undefined)n.textContent=text;parent?.append(n);return n;};
 const lazyImg=(parent,attrs,before)=>{let img=null;return {get node(){return img;},set(src){if(!src){img?.remove();img=null;return;}if(!img){img=el('img',{...attrs,alt:typeof attrs.alt==='function'?attrs.alt():attrs.alt});parent.insertBefore(img,before()||null);}img.src=src;}};};
 // Estado del proveedor real en ESTE despliegue: ninguno configurado ni autorizado; gobierno pendiente.
 // Configuración del proveedor de ESTE despliegue (sin proveedor): del contrato v1, no de constantes sueltas.
 const P=window.RubikPhotoReformProvider,CFG=P?P.config():{configured:false,authorized:false,governance:{gov05:false,img04:false}};
 const PROVIDER=Object.freeze({configured:CFG.configured,authorized:CFG.authorized}),GOVERNANCE=CFG.governance;

 const dlg=el('dialog',{id:'photoReformDialog',class:'photo-reform-dialog','aria-labelledby':'photoReformTitle'},document.body);
 const wrap=el('div',{class:'photo-reform'},dlg);
 const head=el('div',{class:'photo-reform-head'},wrap);
 el('h2',{id:'photoReformTitle'},head,()=>T('Reformar desde fotografía','Renovate from a photo'));
 const closeBtn=el('button',{type:'button',class:'btn',id:'photoReformClose'},head,()=>T('Cerrar','Close'));
 el('p',{class:'photo-reform-truth'},wrap,()=>T('Propuesta visual ILUSTRATIVA sobre una foto: no mide, no cambia tu proyecto y no sustituye al plano. Para importar o calcar un plano usa «Subir plano» o «Desde una imagen».','ILLUSTRATIVE visual proposal on a photo: it does not measure, does not change your project and does not replace the plan. To import or trace a plan use «Upload plan» or «From an image».'));
 // 1 · Foto
 const s1=el('section',{class:'photo-reform-step','aria-labelledby':'pr1'},wrap);el('h3',{id:'pr1'},s1,()=>T('1 · Fotografía','1 · Photo'));
 const file=el('input',{type:'file',id:'photoReformFile',accept:'image/jpeg,image/png,image/webp','aria-describedby':'photoReformFileHelp photoReformFileError'},s1);
 el('small',{id:'photoReformFileHelp'},s1,()=>T('JPEG, PNG o WebP · hasta 10 MB · lado menor ≥ 320 px. Se eliminan los metadatos (EXIF, ubicación) y no se guarda.','JPEG, PNG or WebP · up to 10 MB · shorter side ≥ 320 px. Metadata (EXIF, location) is removed and it is not saved.'));
 const fileErr=el('p',{id:'photoReformFileError',class:'photo-reform-error',role:'alert'},s1);
 const original=el('figure',{class:'photo-reform-original',id:'photoReformOriginal',hidden:true},s1);const originalImg=lazyImg(original,{alt:()=>T('Fotografía original (copia sin metadatos)','Original photo (copy without metadata)')},()=>original.firstChild);const originalCap=el('figcaption',{},original);
 // 2 · Intención
 const s2=el('section',{class:'photo-reform-step','aria-labelledby':'pr2'},wrap);el('h3',{id:'pr2'},s2,()=>T('2 · Intención de reforma','2 · Renovation intent'));
 const intentSel=el('select',{id:'photoReformIntent','aria-label':()=>T('Intención de reforma','Renovation intent')},s2);el('option',{value:''},intentSel,()=>T('Elige qué quieres ver…','Choose what you want to see…'));for(const i of C.INTENTS)el('option',{value:i.id},intentSel,()=>i.label);
 const finishSel=el('select',{id:'photoReformFinish','aria-label':()=>T('Acabado','Finish'),hidden:true},s2);
 const altSel=el('select',{id:'photoReformAlternatives','aria-label':()=>T('Número de alternativas','Number of alternatives')},s2);for(let n=1;n<=3;n++)el('option',{value:String(n)},altSel,()=>T(`${n} alternativa${n>1?'s':''}`,`${n} alternative${n>1?'s':''}`));
 // 3 · Qué se enviaría
 const s3=el('section',{class:'photo-reform-step','aria-labelledby':'pr3'},wrap);el('h3',{id:'pr3'},s3,()=>T('3 · Qué se enviaría a un proveedor','3 · What would be sent to a provider'));
 const sends=el('ul',{id:'photoReformSends'},s3);el('p',{class:'photo-reform-never-title'},s3,()=>T('Nunca se envía:','Never sent:'));const never=el('ul',{id:'photoReformNever'},s3);
 // 4 · Proveedor y consentimiento
 const s4=el('section',{class:'photo-reform-step','aria-labelledby':'pr4'},wrap);el('h3',{id:'pr4'},s4,()=>T('4 · Proveedor y consentimiento','4 · Provider and consent'));
 const provider=el('div',{class:'photo-reform-provider',id:'photoReformProvider',role:'note'},s4);el('strong',{},provider,()=>T('Proveedor real: BLOQUEADO','Real provider: BLOCKED'));const blockList=el('ul',{},provider);
 const why=()=>C.gate({mode:'real',consent:true,provider:PROVIDER,governance:GOVERNANCE}).reasons;why().forEach((_,k)=>el('li',{},blockList,()=>why()[k]));
 el('p',{},provider,()=>T('No se envía ninguna foto, no se usan credenciales y no hay gasto.','No photo is sent, no credentials are used and there is no spending.'));
 el('p',{class:'photo-reform-ready',id:'photoReformReady'},provider,()=>T('Integración preparada y probada SIN ACTIVAR (contrato de proveedor v1): activarla requiere tu autorización expresa del proveedor y del gasto, y cerrar GOV-05 e IMG-04.','Integration ready and tested but NOT ACTIVE (provider contract v1): activating it requires your express authorisation of the provider and the spending, and closing GOV-05 and IMG-04.'));
 const access=P?.mountBetaAccess(s4,()=>refresh());
 const consentLabel=el('label',{class:'photo-reform-consent'},s4);const consent=el('input',{type:'checkbox',id:'photoReformConsent'},consentLabel);
 const consentText=consentLabel.appendChild(document.createTextNode(''));put(()=>{consentText.data=T(' Entiendo que el resultado es una imagen ilustrativa, no medible, y doy mi consentimiento para procesar esta foto.',' I understand that the result is an illustrative image, not measurable, and I give my consent to process this photo.');});
 const scenario=el('select',{id:'photoReformScenario','aria-label':()=>T('Escenario de la simulación','Simulation scenario')},s4);for(const [v,t] of [['ok',()=>T('Simulación: respuesta correcta','Simulation: correct response')],['error',()=>T('Simulación: el proveedor devuelve un error','Simulation: the provider returns an error')],['slow',()=>T('Simulación: respuesta lenta (para probar «Cancelar»)','Simulation: slow response (to try «Cancel»)')]])el('option',{value:v},scenario,t);
 const row=el('div',{class:'photo-reform-actions'},s4);
 const realBtn=el('button',{type:'button',class:'btn',id:'photoReformReal',disabled:true,'aria-describedby':'photoReformProvider'},row,()=>T('Generar con proveedor real','Generate with a real provider'));
 const simBtn=el('button',{type:'button',class:'btn primary',id:'photoReformSimulate'},row,()=>T('Probar con simulación','Try with a simulation'));
 const cancelBtn=el('button',{type:'button',class:'btn',id:'photoReformCancel',hidden:true},row,()=>T('Cancelar','Cancel'));
 const status=el('p',{id:'photoReformStatus',class:'photo-reform-status',role:'status','aria-live':'polite'},s4);
 // 5 · Resultado
 const s5=el('section',{class:'photo-reform-step',id:'photoReformResults','aria-labelledby':'pr5',hidden:true},wrap);el('h3',{id:'pr5'},s5,()=>T('5 · Resultado y comparación','5 · Result and comparison'));
 const altList=el('div',{class:'photo-reform-alts',id:'photoReformAlts'},s5);
 const compare=el('figure',{class:'photo-reform-compare',id:'photoReformCompare',hidden:true},s5);
 const cmpBase=lazyImg(compare,{alt:'Original',class:'photo-reform-cmp-base'},()=>compare.firstChild),cmpTop=lazyImg(compare,{alt:()=>T('Resultado simulado','Simulated result'),class:'photo-reform-cmp-top'},()=>cmpBase.node?.nextSibling);
 // Sin resultado que comparar no queda nada a la vista: ni deslizador, ni nota de un resultado anterior, ni descarga.
 const hideCompare=()=>{compare.hidden=true;cmpBase.set(null);cmpTop.set(null);slider.hidden=true;resultNote.textContent='';dlBtn.disabled=true;acceptBtn.hidden=true;};
 el('span',{class:'photo-reform-tag photo-reform-tag-before'},compare,'Original');const cmpTag=el('span',{class:'photo-reform-tag photo-reform-tag-after',id:'photoReformCmpTag'},compare,()=>T('SIMULACIÓN','SIMULATION'));
 const slider=el('input',{type:'range',min:'0',max:'100',value:'50',id:'photoReformSlider','aria-label':()=>T('Comparar original y resultado','Compare original and result')},s5);
 const resultNote=el('p',{id:'photoReformResultNote',class:'photo-reform-result-note'},s5);
 const rrow=el('div',{class:'photo-reform-actions'},s5);
 const dlBtn=el('button',{type:'button',class:'btn',id:'photoReformDownload',disabled:true},rrow,()=>T('Descargar','Download'));
 const acceptBtn=el('button',{type:'button',class:'btn',id:'photoReformAccept',hidden:true},rrow,()=>T('Aceptar propuesta','Accept proposal'));
 const discardBtn=el('button',{type:'button',class:'btn',id:'photoReformDiscard'},rrow,()=>T('Descartar','Discard'));
 el('small',{id:'photoReformDownloadWhy'},s5,()=>T('La descarga solo se habilitará con un proveedor autorizado: una simulación no es una propuesta para entregar.','The download will only be enabled with an authorised provider: a simulation is not a proposal to deliver.'));
 // 6 · Registro de la sesión (trazabilidad): qué se hizo y cuándo, sin imágenes ni nombres de archivo. Solo en memoria.
 const traceBox=el('details',{class:'photo-reform-trace',id:'photoReformTrace'},wrap);el('summary',{},traceBox,()=>T('Registro de esta sesión (sin imágenes)','Log of this session (without images)'));
 const traceList=el('ol',{id:'photoReformTraceList'},traceBox);
 const traceDl=el('button',{type:'button',class:'btn',id:'photoReformTraceDownload'},traceBox,()=>T('Descargar registro (JSON)','Download log (JSON)'));
 el('small',{},traceBox,()=>T('Solo eventos y opciones cerradas: nunca la foto, su nombre, metadatos ni texto libre. Se borra al cerrar.','Only events and closed options: never the photo, its name, metadata or free text. It is erased on closing.'));

 let image=null,origUrl=null,results=[],runState=null,abort=null,selected=0,log=[];
 const TXT={'photo-accepted':()=>T('Foto aceptada (copia sin metadatos)','Photo accepted (copy without metadata)'),'photo-rejected':()=>T('Foto rechazada','Photo rejected'),'intent-set':()=>T('Intención elegida','Intent chosen'),'gate-blocked':()=>T('Proveedor real bloqueado','Real provider blocked'),
  'consent-missing':()=>T('Falta el consentimiento','Consent missing'),'run-started':()=>T('Inicio','Start'),'item-done':()=>T('Alternativa lista','Alternative ready'),'item-error':'Error','run-cancelled':()=>T('Cancelado','Cancelled'),'run-finished':()=>T('Terminado','Finished'),'discarded':()=>T('Resultado descartado','Result discarded')};
 function note(event,data){try{log=C.trace(log,event,data);}catch{return;}
  const e=log[log.length-1],li=el('li',{'data-event':e.event},traceList);
  li.textContent=`${e.at.slice(11,19)} · ${typeof TXT[e.event]==='function'?TXT[e.event]():TXT[e.event]}${Object.entries(e).filter(([k])=>k!=='at'&&k!=='event').map(([k,v])=>` · ${k}: ${v}`).join('')}`;}
 traceDl.onclick=()=>{const doc={contract:'rubik-photo-reform-trace/1',generatedAt:new Date().toISOString(),note:T('Sin imágenes, nombres de archivo, metadatos ni texto libre.','Without images, file names, metadata or free text.'),entries:log};
  const url=URL.createObjectURL(new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}));const a=el('a',{href:url,download:'rubik-reforma-foto-registro.json'},document.body);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const revoke=()=>{if(origUrl)URL.revokeObjectURL(origUrl);origUrl=null;for(const r of results)if(r.url)URL.revokeObjectURL(r.url);results=[];};
 function reset(){abort?.abort();access?.reset();abort=null;revoke();image=null;runState=null;file.value='';fileErr.textContent='';original.hidden=true;originalImg.set(null);originalCap.textContent='';intentSel.value='';finishSel.hidden=true;finishSel.replaceChildren();altSel.value='1';consent.checked=false;scenario.value='ok';status.textContent='';log=[];traceList.replaceChildren();s5.hidden=true;altList.replaceChildren();cmpTag.textContent=T('SIMULACIÓN','SIMULATION');hideCompare();simBtn.hidden=false;cancelBtn.hidden=true;refresh();}
 function refresh(){
  const r=C.request({image,intent:intentSel.value,finish:finishSel.hidden?null:finishSel.value,alternatives:altSel.value});
  sends.replaceChildren();never.replaceChildren();
  const sum=r.ok?r.summary:{sends:[T('Nada todavía: elige una foto válida y una intención.','Nothing yet: choose a valid photo and an intent.')],never:[T('El proyecto, sus planos, medidas o datos','The project, its plans, measurements or data'),T('El nombre del archivo','The file name'),T('Los metadatos de la foto (EXIF, GPS, cámara)','The photo metadata (EXIF, GPS, camera)'),T('Texto libre','Free text')]};
  for(const t of sum.sends)el('li',{},sends,t);for(const t of sum.never)el('li',{},never,t);
  simBtn.disabled=!r.ok||runState?.status==='running';
  realBtn.disabled=!access?.ready||!r.ok||!consent.checked||runState?.status==='running';
  provider.hidden=!!access?.ready;
  return r;
 }
 const noteIntent=()=>{if(intentSel.value)note('intent-set',{intent:intentSel.value,finish:finishSel.hidden?null:finishSel.value,alternatives:+altSel.value});};
 intentSel.onchange=()=>{const i=C.INTENTS.find(x=>x.id===intentSel.value);finishSel.replaceChildren();finishSel.hidden=!i?.finishes.length;if(i?.finishes.length){for(const f of i.finishes)el('option',{value:f.id},finishSel,f.label);}refresh();noteIntent();};
 finishSel.onchange=altSel.onchange=()=>{refresh();noteIntent();};
 file.onchange=async()=>{
  fileErr.textContent='';file.removeAttribute('aria-invalid');revoke();image=null;original.hidden=true;s5.hidden=true;refresh();
  const f=file.files?.[0];if(!f)return;
  const chk=C.checkFile({size:f.size,head:new Uint8Array(await f.slice(0,16).arrayBuffer())});
  if(!chk.ok){note('photo-rejected',{reason:chk.reason});fileErr.textContent=chk.message;file.setAttribute('aria-invalid','true');file.value='';return;}
  let bmp;try{bmp=await createImageBitmap(f);}catch{bmp=null;}
  const dims=C.checkDimensions(bmp?.width,bmp?.height);
  if(!dims.ok){bmp?.close?.();note('photo-rejected',{reason:dims.reason});fileErr.textContent=dims.message;file.setAttribute('aria-invalid','true');file.value='';return;}
  // Copia de trabajo sin metadatos: se dibuja el píxel, no el archivo.
  const c=document.createElement('canvas');c.width=dims.work.w;c.height=dims.work.h;c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);bmp.close?.();
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.88));
  image={mediaType:'image/jpeg',width:c.width,height:c.height,bytes:blob.size,canvas:c,blob};origUrl=URL.createObjectURL(blob);note('photo-accepted',{widthPx:c.width,heightPx:c.height});
  originalImg.set(origUrl);originalCap.textContent=T(`Original · ${c.width}×${c.height} px · sin metadatos`,`Original · ${c.width}×${c.height} px · without metadata`);original.hidden=false;refresh();
 };
 consent.onchange=()=>{refresh();if(consent.checked&&status.dataset.missing){status.textContent='';delete status.dataset.missing;}};

 // Adaptador SIMULADO: transforma la propia foto en el navegador. No llama a nada fuera y no tiene coste.
 const FINISH_COLOR={'light-oak':'#c9a77a',walnut:'#6b4a33',microcement:'#b9b4ab','grey-porcelain':'#9a9c9e',white:'#f4f4f2','warm-white':'#f3eadb',sage:'#9fb39a',sand:'#d8c3a0'};
 function simulate(req,index,signal,scn){
  return new Promise((resolve,reject)=>{
   const wait=scn==='slow'?2500:500;const t=setTimeout(()=>{
    if(scn==='error'&&index===Math.min(1,req.alternatives-1)){reject(Error(T('El proveedor (simulado) ha devuelto un error: no se ha generado ninguna imagen y no hay coste.','The (simulated) provider has returned an error: no image has been generated and there is no cost.')));return;}
    const src=image.canvas,c=document.createElement('canvas');c.width=src.width;c.height=src.height;const x=c.getContext('2d');
    const k=.25+index*.15;
    x.filter=req.intent==='light'?`brightness(${1.1+index*.06}) contrast(1.05) saturate(.92)`:req.intent==='warm'?`sepia(${.2+index*.12}) saturate(1.15)`:'none';
    x.drawImage(src,0,0);x.filter='none';
    if(req.finish&&FINISH_COLOR[req.finish]){x.globalAlpha=k;x.globalCompositeOperation='multiply';x.fillStyle=FINISH_COLOR[req.finish];
     if(req.intent==='floor')x.fillRect(0,c.height*.62,c.width,c.height*.38);else x.fillRect(0,0,c.width,c.height*.62);x.globalAlpha=1;x.globalCompositeOperation='source-over';}
    // Rótulo dentro de la imagen: aunque se recorte o se capture, sigue diciendo que es una simulación.
    const fs=Math.max(14,Math.round(c.width/26));x.save();x.font=`700 ${fs}px sans-serif`;x.fillStyle='rgba(176,0,32,.85)';x.fillRect(0,0,c.width,fs*1.8);x.fillStyle='#fff';x.textBaseline='middle';x.fillText(T('SIMULACIÓN · no generada por IA','SIMULATION · not AI-generated'),fs*.6,fs*.9);
    x.translate(c.width/2,c.height/2);x.rotate(-Math.PI/7);x.globalAlpha=.22;x.font=`800 ${fs*2.2}px sans-serif`;x.textAlign='center';x.fillStyle='#b00020';for(let y=-2;y<=2;y++)x.fillText(T('SIMULACIÓN','SIMULATION'),0,y*fs*4);x.restore();
    c.toBlob(b=>resolve({kind:'simulated',blob:b}),'image/jpeg',.88);
   },wait);
   signal.addEventListener('abort',()=>{clearTimeout(t);reject(Object.assign(Error('cancelado'),{name:'AbortError'}));},{once:true});
  });
 }
 // El adaptador simulado cumple la MISMA interfaz que el adaptador HTTP del contrato v1 (run → onItem por alternativa).
 const simulatedAdapter=Object.freeze({id:'simulated-local',kind:'simulated',
  async run(req,_blob,{signal,onItem,scenario:scn='ok'}){for(let i=0;i<req.alternatives;i++){const out=await simulate(req,i,signal,scn);onItem(i,{kind:'simulated',blob:out.blob});}return {ok:true};}});
 function renderAlts(){
  altList.replaceChildren();
  for(const it of runState.items){const card=el('figure',{class:'photo-reform-alt','data-status':it.status,'data-index':String(it.index)},altList);
   const r=results[it.index];
   if(r?.url){const b=el('button',{type:'button',class:'photo-reform-alt-pick','aria-pressed':String(selected===it.index),'aria-label':T(`Comparar alternativa ${it.index+1} (simulación)`,`Compare alternative ${it.index+1} (simulation)`)},card);el('img',{src:r.url,alt:T(`Alternativa ${it.index+1} · SIMULACIÓN`,`Alternative ${it.index+1} · SIMULATION`)},b);b.onclick=()=>{selected=it.index;showCompare();renderAlts();};}
   el('figcaption',{},card,T(`Alternativa ${it.index+1} · ${({pending:'en espera',running:'preparando…',done:it.result?.badge,error:'error',cancelled:'cancelada',skipped:'no generada'})[it.status]||it.status}`,`Alternative ${it.index+1} · ${({pending:'waiting',running:'preparing…',done:it.result?.badge,error:'error',cancelled:'cancelled',skipped:'not generated'})[it.status]||it.status}`));}
 }
 function showCompare(){const r=results[selected];if(!r?.url){hideCompare();return;}cmpBase.set(origUrl);cmpTop.set(r.url);compare.hidden=false;slider.hidden=false;cmpTag.textContent=r.label.badge;compare.style.setProperty('--cut',slider.value+'%');
  resultNote.textContent=T(`${r.label.badge}. Imagen ilustrativa, no medible. ${r.label.costText}`,`${r.label.badge}. Illustrative image, not measurable. ${r.label.costText}`);acceptBtn.hidden=!r.label.downloadable||!!r.accepted;dlBtn.disabled=!r.label.downloadable||!r.accepted;}
 slider.oninput=()=>compare.style.setProperty('--cut',slider.value+'%');
 // El adaptador real solo se crearía si la puerta lo permite; en este despliegue nunca (botón desactivado y puerta cerrada).
 realBtn.onclick=async()=>{
  const request=refresh();
  if(access?.ready&&request.ok&&consent.checked)await runWith(access.adapter(),request);
 };
 async function runWith(adapter,r,scn){
  for(const x of results)if(x.url)URL.revokeObjectURL(x.url);results=[];selected=0;hideCompare();
  abort=new AbortController();const sig=abort.signal,mode=adapter.kind==='simulated'?'simulated':'real';
  runState=C.start(C.run(r.request.alternatives));s5.hidden=false;simBtn.hidden=true;realBtn.disabled=true;cancelBtn.hidden=false;
  status.textContent=mode==='simulated'?T('Simulación en curso (local, sin envíos ni coste)…','Simulation in progress (local, nothing sent and no cost)…'):T('Generando con el proveedor…','Generating with the provider…');renderAlts();
  note('run-started',{mode,adapter:adapter.id,intent:r.request.intent,finish:r.request.finish??null,alternatives:r.request.alternatives});
  const current=()=>runState?.items.findIndex(x=>x.status==='running')??-1;
  try{
   const out=await adapter.run(r.request,image.blob,{signal:sig,scenario:scn,onItem:(i,res)=>{
    if(!runState||sig.aborted)return;
    const blob=res.blob||new Blob([res.bytes],{type:res.mediaType});
    runState=C.itemDone(runState,i,{kind:res.kind,provider:res.provider,cost:res.cost});if(runState.items[i]?.status!=='done')return;
    results[i]={url:URL.createObjectURL(blob),label:runState.items[i].result,mediaType:blob.type,blob};note('item-done',{index:i,costKnown:!!res.cost});
    if(i===0)showCompare();renderAlts();}});
   if(runState&&out?.ok===false){const k=current();runState=C.itemError(runState,Math.max(0,k),out.message);note('item-error',{index:Math.max(0,k),reason:out.reason});status.textContent=out.message;}
   else if(runState?.status==='running'){const k=current();runState=C.itemError(runState,k,T('El proveedor ha devuelto menos alternativas de las pedidas.','The provider has returned fewer alternatives than requested.'));note('item-error',{index:k,reason:'missing-alternatives'});status.textContent=runState.error;}
  }catch(e){
   if(runState){
    if(e?.name==='AbortError'){runState=C.cancel(runState);note('run-cancelled',{mode});status.textContent=mode==='real'?T('Cancelado. Una solicitud ya iniciada puede haber generado coste.','Cancelled. A request already started may have incurred a cost.'):T('Cancelado: no se ha generado nada más y no hay coste.','Cancelled: nothing else has been generated and there is no cost.');}
    else{const k=current();runState=C.itemError(runState,Math.max(0,k),e.message);note('item-error',{index:Math.max(0,k),reason:'provider-error'});status.textContent=e.message;}
   }
  }
  if(!runState){simBtn.hidden=false;cancelBtn.hidden=true;return;} // descartado o cerrado a mitad: no queda nada que mostrar
  renderAlts();abort=null;simBtn.hidden=false;cancelBtn.hidden=true;refresh();
  if(runState.status==='done'){note('run-finished',{mode,alternatives:results.filter(Boolean).length});
   status.textContent=mode==='simulated'?T(`Simulación terminada: ${results.filter(Boolean).length} alternativa(s), rotuladas como SIMULACIÓN. No se ha llamado a ningún proveedor.`,`Simulation finished: ${results.filter(Boolean).length} alternative(s), labelled as SIMULATION. No provider has been called.`):T(`Listo: ${results.filter(Boolean).length} alternativa(s) generadas por el proveedor.`,`Done: ${results.filter(Boolean).length} alternative(s) generated by the provider.`);}
  dlg.dataset.run=runState.status;
 }
 simBtn.onclick=async()=>{
  const r=refresh();if(!r.ok){status.textContent=r.message;return;}
  const g=C.gate({mode:'simulated',consent:consent.checked});
  if(!g.allowed){note('consent-missing',{mode:'simulated'});status.textContent=T('No se procesa: ','Not processed: ')+g.reasons.join(' ');status.dataset.missing='consent';consent.focus();return;}
  await runWith(simulatedAdapter,r,scenario.value);
 };
 cancelBtn.onclick=()=>abort?.abort();
 discardBtn.onclick=()=>{abort?.abort();abort=null;for(const x of results)if(x.url)URL.revokeObjectURL(x.url);results=[];runState=null;s5.hidden=true;hideCompare();altList.replaceChildren();note('discarded',{});status.textContent=T('Resultado descartado. La foto original sigue solo en esta ventana.','Result discarded. The original photo is still only in this window.');};
 // Solo para resultados GENERADOS por un proveedor autorizado (label.downloadable); una simulación nunca se descarga.
 acceptBtn.onclick=()=>{const r=results[selected];if(!r?.label.downloadable)return;r.accepted=true;showCompare();};
 dlBtn.onclick=async()=>{
  const r=results[selected];
  if(!r?.accepted||!r.label.downloadable)return;
  try{await P.downloadIllustration(r.blob,'rubik-propuesta-ilustrativa-'+(selected+1));}
  catch(error){status.textContent=error.message;}
 };
 // Cleanup is SYNCHRONOUS on close: the dialog's «close» event fires in a later task, so between close() and that event the
 // hidden dialog still held the photo <img> (seen in CI). «Cerrar» resets first; Escape fires «cancel» synchronously before
 // closing; the «close» listener stays as a safety net (reset is idempotent).
 closeBtn.onclick=()=>{reset();dlg.close();};
 dlg.addEventListener('cancel',reset);
 dlg.addEventListener('close',reset);
 // §10: un caso de Entregar → Imágenes abre el flujo con la intención (y el acabado) ya elegidos; la persona puede cambiarlos.
 function open(opts){reset();dlg.showModal();if(opts?.intent&&C.INTENTS.some(i=>i.id===opts.intent)){intentSel.value=opts.intent;intentSel.onchange();if(opts.finish&&[...finishSel.options].some(o=>o.value===opts.finish)){finishSel.value=opts.finish;finishSel.onchange?.();}dlg.dataset.case=opts.case||'';}else delete dlg.dataset.case;file.focus();}

 // ── Entradas ────────────────────────────────────────────────────────────────────────────────────────────────────
 const entryButton=id=>{const b=el('button',{type:'button',class:'btn photo-reform-open',id},undefined,'Reformar desde fotografía');b.dataset.es='Reformar desde fotografía';b.dataset.en='Renovate from a photo';b.dataset.zh='从照片改造';b.textContent=L3(b.dataset.es,b.dataset.en,b.dataset.zh);b.onclick=open;return b;};
 // Menú «Archivo» del editor.
 // §9 · Crea un proyecto desde una foto: va al menú de proyecto si existe (cabecera PERLA); si no, al menú de siempre.
 const menu=document.querySelector('#perlaProjectMenu .perla-pm-more')||document.querySelector('details.menu .menu-pop');
 if(menu){const b=entryButton('photoReformMenu');b.addEventListener('click',()=>{b.closest('details').open=false;});menu.append(b);}
 // Tarjeta «Imágenes» de «Entregar» (se vuelve a pintar al cambiar de área: se añade si falta).
 // §10 · dos casos con ejemplo PROPIO (vistas reales del 3D de RUBIK, proyecto de ejemplo) y acceso al flujo real con la
 // intención equivalente. El ejemplo no es una foto procesada: se dice. Con la foto de la persona, hoy las alternativas son
 // una SIMULACIÓN local (proveedor real bloqueado, GOV-05/IMG-04).
 const CASES=[
  {id:'photoReformRealEstate',case:'inmobiliaria',intent:'light',img:['salon-original','salon-despejado'],
   t:['Inmobiliaria · la estancia más luminosa y ordenada','Real estate · a brighter, tidier room','房产 · 更明亮整洁的房间'],
   b:['Original · salón con muebles (3D de RUBIK)','Original · living room furnished (RUBIK 3D)','原始 · 有家具的客厅（RUBIK 三维）'],
   a:['Alternativa ilustrativa · salón despejado (3D de RUBIK)','Illustrative alternative · living room cleared (RUBIK 3D)','示意方案 · 清空的客厅（RUBIK 三维）'],
   how:['Con tu foto, RUBIK aplica «Más luz y orden»: aclara y ordena la imagen. Hoy no retira muebles de una fotografía.','With your photo, RUBIK applies «More light and order»: it brightens and tidies the image. It does not remove furniture from a photo today.','使用您的照片时，RUBIK 应用「更多光线与整洁」：提亮并整理画面。目前不会从照片中移除家具。'],
   rev:['Qué revisar con el cliente: luz y sensación de amplitud (no medidas ni coste).','Review with the client: light and sense of space (not measurements or cost).','与客户核对：光线与空间感（不含尺寸或费用）。']},
  {id:'photoReformInterior',case:'interiorismo',intent:'floor',finish:'light-oak',img:['salon-original','salon-suelo'],
   t:['Interiorismo y reformas · cambio de acabado','Interior design and renovation · finish change','室内设计与翻新 · 更换饰面'],
   b:['Original · suelo porcelánico 80×80 (3D de RUBIK)','Original · 80×80 porcelain floor (RUBIK 3D)','原始 · 80×80 瓷砖地面（RUBIK 三维）'],
   a:['Alternativa ilustrativa · suelo de roble (3D de RUBIK)','Illustrative alternative · oak floor (RUBIK 3D)','示意方案 · 橡木地面（RUBIK 三维）'],
   how:['Con tu foto: «Cambiar el suelo · Roble claro» (puedes elegir otro suelo o pintar las paredes).','With your photo: «Change the floor · Light oak» (you can pick another floor or paint the walls).','使用您的照片：「更换地面 · 浅色橡木」（也可选择其他地面或粉刷墙面）。'],
   rev:['Qué revisar con el cliente: tono y continuidad del acabado (no medidas ni coste).','Review with the client: tone and continuity of the finish (not measurements or cost).','与客户核对：饰面的色调与连续性（不含尺寸或费用）。']}];
 const T3=a=>L3(a[0],a[1],a[2]);
 const caseBlock=c=>{const w=el('section',{class:'photo-reform-case','data-case':c.case});el('h4',{},w,T3(c.t));
  const fig=el('div',{class:'photo-reform-pair'},w);
  for(const [k,cap,cls] of [[c.img[0],c.b,'is-before'],[c.img[1],c.a,'is-after']]){const f=el('figure',{class:cls,'data-img':k,'data-alt':T3(cap)},fig);el('figcaption',{},f,T3(cap));}
  el('p',{class:'photo-reform-badge'},w,L3('Ejemplo hecho con el 3D de RUBIK, no con una foto procesada.','Example made with the RUBIK 3D view, not a processed photo.','示例由 RUBIK 三维视图制作，并非处理过的照片。'));
  el('p',{},w,T3(c.how));el('p',{class:'photo-reform-review'},w,T3(c.rev));
  el('button',{type:'button',class:'btn photo-reform-case-go',id:c.id,'data-case-go':c.case},w,L3('Probar con tu foto','Try it with your photo','用您的照片试试'));
  el('small',{},w,L3('Con tu foto, hoy las alternativas son una SIMULACIÓN rotulada (no generada por IA) y no se envía nada.','With your photo, alternatives are a labelled SIMULATION today (not AI-generated) and nothing is sent.','使用您的照片时，目前的方案为带标注的模拟（非 AI 生成），不会发送任何内容。'));return w;};
 // Delegación: el botón funciona en la tarjeta y en su copia dentro de la ficha de Entregar.
 document.addEventListener('click',e=>{const b=e.target.closest('[data-case-go]');if(!b)return;const c=CASES.find(x=>x.case===b.dataset.caseGo);if(c)open({intent:c.intent,finish:c.finish,case:c.case});});
 const addToCard=()=>{const card=document.querySelector('.professional-card[data-module="images"]');if(card&&!card.querySelector('#photoReformCard')){const b=entryButton('photoReformCard');const wrap=el('div',{class:'photo-reform-card-entry'});
  const d=el('details',{class:'photo-reform-showcase',id:'photoReformShowcase','data-panel-extra':''},wrap);el('summary',{},d,L3('Reformar desde fotografía · dos casos con ejemplo','Renovate from a photo · two cases with examples','从照片改造 · 两个示例'));
  for(const c of CASES)d.append(caseBlock(c));wrap.append(b);el('small',{},wrap,L3('Propuesta visual ilustrativa sobre una foto (simulación; sin envíos).','Illustrative visual proposal on a photo (simulation; nothing sent).','基于照片的示意视觉方案（模拟；不发送）。'));card.append(wrap);}};
 // La tarjeta guarda solo la referencia (data-img): sus imágenes de ejemplo se crean en la ficha abierta, nunca en la tarjeta
 // (Project-First A1: «Imágenes» no muestra miniaturas que parezcan vistas preparadas antes de pulsar).
 const hydrate=()=>{for(const f of document.querySelectorAll('.photo-reform-pair figure[data-img]')){if(f.closest('.professional-card')||f.querySelector('img'))continue;
  const i=document.createElement('img');Object.assign(i,{src:'assets/photo-reform/'+f.dataset.img+'.webp',alt:f.dataset.alt||'',loading:'eager',width:640,height:360});f.prepend(i);}};
 let queued=false;new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;addToCard();hydrate();});}).observe(document.body,{childList:true,subtree:true});addToCard();hydrate();
 document.addEventListener('rubik:languagechange',()=>{for(const f of live)f();refresh();});
 window.RubikPhotoReform={open,get state(){return runState&&structuredClone({status:runState.status,items:runState.items.map(i=>({index:i.index,status:i.status,kind:i.result?.kind||null}))});}};
})();
