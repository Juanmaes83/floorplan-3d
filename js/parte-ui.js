/* Auditoría UI-UX 14/12/2026 · corte 7.1 · Parte móvil de la primera visita (interfaz).
   Cinco pasos fijos: 1 Dónde y qué · 2 Evidencias · 3 Formulario del perfil · 4 Previsualizar · 5 Guardar y enviar.
   Captura dentro de RUBIK (decisión 7): foto y vídeo con getUserMedia y vista previa en vivo; audio con RubikVoiceRecorder.
   Vídeo de 30 a 60 s con contador (decisión 6); medidor de luz en vivo y rechazo de vídeos y fotos oscuros, con el motivo.
   Subir del carrete sigue disponible. El borrador se guarda solo en este navegador (IndexedDB) a cada cambio: si se cierra
   el navegador, el trabajo sigue ahí. «Enviar» comparte o descarga el parte como una página autónoma (la misma vista previa),
   que el siguiente abre sin conexión. Nada sale del navegador sin pulsar «Enviar». El parte nunca toca el plano ni el presupuesto. */
(function(){
 'use strict';
 const C=window.RubikParteCore;if(!C)return;
 const tx=(es,en)=>typeof L3==='function'?L3(es,en,en):es;
 const lang=()=>typeof LANG==='string'&&LANG==='en'?'en':'es';
 const L=pair=>Array.isArray(pair)?tx(pair[0],pair[1]):tx(pair.es,pair.en);
 const el=(parent,tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;parent?.append(n);return n;};
 const button=(parent,label,fn,cls)=>{const b=el(parent,'button',label,cls);b.type='button';if(fn)b.onclick=fn;return b;};
 const clock=s=>{s=Math.max(0,Math.floor(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
 const display=v=>typeof window.FloorPlanDisplayName==='function'?window.FloorPlanDisplayName(v):v;
 const entryKey=()=>window.FloorPlanApp?.entryId||'sin-proyecto';

 // ---------- almacén local (IndexedDB). Los archivos se guardan como bytes: algunas sesiones WebKit rechazan Blob.
 const DB='rubik-partes',STORE='partes';
 function db(){return new Promise((ok,fail)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE,{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error);});}
 async function tx2(mode,fn){const d=await db();try{return await new Promise((ok,fail)=>{const t=d.transaction(STORE,mode),s=t.objectStore(STORE);let out;Promise.resolve(fn(s)).then(v=>{out=v;});t.oncomplete=()=>ok(out);t.onerror=t.onabort=()=>fail(t.error||Error('write'));});}finally{d.close();}}
 const req=r=>new Promise((ok,fail)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error);});
 async function encode(parte){const evidences=[];for(const e of parte.evidences)evidences.push({...e,blob:undefined,type:e.blob.type,bytes:await e.blob.arrayBuffer()});return {...parte,evidences};}
 const decode=row=>row&&{...row,evidences:(row.evidences||[]).map(e=>({...e,bytes:undefined,blob:new Blob([e.bytes],{type:e.type})}))};
 const store={
  async put(parte){const row=await encode(parte);return tx2('readwrite',s=>{s.put(row);});},
  async list(entry){return tx2('readonly',async s=>(await req(s.getAll())).filter(r=>r.entry===entry).map(decode).sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt))));},
  async remove(id){return tx2('readwrite',s=>{s.delete(id);});}
 };

 // ---------- luz: brillo medio de un fotograma reducido (no se guarda nada del fotograma).
 const probe=document.createElement('canvas');probe.width=32;probe.height=18;
 function frameLight(source,w,h){try{const g=probe.getContext('2d',{willReadFrequently:true});g.drawImage(source,0,0,32,18);return C.luminance(g.getImageData(0,0,32,18).data);}catch{return null;}}
 const lightText=v=>v==null?'':{dark:tx('Poca luz: enciende una luz o usa la linterna.','Too dark: switch on a light or use the torch.'),dim:tx('Luz justa: acércate a una ventana o enciende una luz.','Low light: move near a window or switch on a light.'),ok:tx('Luz correcta.','Light OK.')}[C.light(v)];
 const REASON={
  dark:()=>tx('No se acepta: la imagen está demasiado oscura y el siguiente no vería el problema. Enciende una luz o usa la linterna y repite.','Not accepted: the image is too dark for the next person to see the problem. Switch on a light or use the torch and try again.'),
  short:s=>tx(`No se acepta: el vídeo dura ${clock(s)} y debe durar al menos ${C.VIDEO.min} s. Repite y graba un poco más.`,`Not accepted: the video lasts ${clock(s)} and must last at least ${C.VIDEO.min} s. Try again and record a bit longer.`),
  long:s=>tx(`No se acepta: el vídeo dura ${clock(s)} y el máximo es ${C.VIDEO.max} s. Recórtalo o graba otro aquí.`,`Not accepted: the video lasts ${clock(s)} and the maximum is ${C.VIDEO.max} s. Trim it or record another one here.`),
  file:()=>tx('No se puede usar este archivo: elige una foto, un vídeo o un audio de hasta 40 MB que el navegador pueda abrir.','This file cannot be used: choose a photo, video or audio up to 40 MB that the browser can open.'),
  full:()=>tx(`Máximo ${C.LIMITS.evidences} evidencias por parte.`,`Maximum ${C.LIMITS.evidences} pieces of evidence per report.`)
 };
 function cameraError(e){const kind=window.RubikVoiceRecorder?.diagnose(e,'permission')||'device';
  return kind==='permission'?tx('No se pudo abrir la cámara: el navegador no tiene permiso. Permítelo en los ajustes del sitio (icono junto a la dirección) y vuelve a pulsar, o sube una foto del carrete.','Could not open the camera: the browser has no permission. Allow it in the site settings (icon next to the address) and press again, or upload from your camera roll.')
   :tx('No se pudo abrir la cámara: no se encuentra o la está usando otra aplicación. Ciérrala y vuelve a pulsar, o sube una foto del carrete.','Could not open the camera: it is missing or in use by another app. Close it and press again, or upload from your camera roll.');}

 const STEPS=[['Dónde y qué','Where and what'],['Evidencias','Evidence'],['Formulario','Form'],['Previsualizar','Preview'],['Guardar y enviar','Save and send']];
 const KIND={photo:['Foto','Photo'],video:['Vídeo','Video'],audio:['Audio','Audio']};
 let dialog=null,cleanup=[];
 const stopAll=()=>{for(const fn of cleanup.splice(0))try{fn();}catch{}};

 async function open({profile,parteId}={}){
  if(dialog?.isConnected)return dialog;
  const entry=entryKey(),saved=await store.list(entry).catch(()=>[]);
  let parte=saved.find(p=>p.id===parteId)||saved.find(p=>!p.sentAt)||null;
  const fresh=()=>C.normalize({id:crypto.randomUUID(),profile:profile||(()=>{try{return localStorage.getItem('rubik-professional-audience-v1');}catch{return '';}})()||'renovation',createdAt:new Date().toISOString()});
  parte=parte?{...C.normalize(parte),evidences:parte.evidences,sentAt:parte.sentAt||null}:fresh();
  let step=1,timer=null,lastSaved=null,busy=false;
  dialog=el(document.body,'dialog',null,'sv parte-dialog');dialog.id='parteDialog';dialog.setAttribute('aria-labelledby','parteTitle');
  const head=el(dialog,'header',null,'sv-head parte-head');const title=el(head,'h2',tx('Parte de visita','Visit report'));title.id='parteTitle';title.tabIndex=-1;
  button(head,tx('Cerrar','Close'),()=>dialog.close()).id='parteClose';
  const nav=el(dialog,'nav',null,'parte-steps');nav.setAttribute('aria-label',tx('Pasos del parte','Report steps'));
  const body=el(dialog,'div',null,'sv-body parte-body');
  const foot=el(dialog,'footer',null,'sv-foot parte-foot');
  const saveState=el(dialog,'p',null,'parte-saved');saveState.setAttribute('role','status');saveState.id='parteSaved';
  const hide=()=>{if(timer)flush();};window.addEventListener('pagehide',hide);document.addEventListener('visibilitychange',hide);
  dialog.onclose=()=>{stopAll();clearTimeout(timer);flush();window.removeEventListener('pagehide',hide);document.removeEventListener('visibilitychange',hide);dialog.remove();dialog=null;};
  dialog.oncancel=e=>{if(busy){e.preventDefault();}};
  const profileOf=()=>C.byId(parte.profile);
  function stepDone(n){const rows=C.checklist(parte).rows.filter(r=>r.step===n);return n>=4?C.checklist(parte).complete:rows.every(r=>r.done);}
  // Los botones de paso se crean una vez y se actualizan en su sitio: si se rehicieran al salir de un campo (evento «change»),
  // el toque o clic que provocó ese «change» caería sobre un botón ya retirado y se perdería (hallado en la prueba de 7.3).
  function paintNav(){for(const [i,label] of STEPS.entries()){const n=i+1;let b=nav.children[i];
   if(!b){b=button(nav,null,()=>go(n),'parte-step');b.dataset.step=n;el(b,'span',String(n),'parte-step-n').setAttribute('aria-hidden','true');el(b,'span',L(label),'parte-step-label');}
   const done=n<=3?stepDone(n):n===5?!!parte.sentAt:C.checklist(parte).complete;b.dataset.state=done?'done':n===step?'current':'todo';
   if(n===step)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
   b.setAttribute('aria-label',n+' · '+L(label)+(n<=3?' · '+(done?tx('completo','complete'):tx('falta','missing')):''));}}
  // Guardado a cada cambio (con un pequeño retardo) en este navegador.
  // data-pending: 1 mientras hay cambios sin escribir. Las evidencias (fotos, vídeo, audio) se escriben al momento.
  function changed(now){parte.updatedAt=new Date().toISOString();saveState.dataset.pending='1';clearTimeout(timer);if(now)flush();else timer=setTimeout(flush,300);paintNav();}
  async function flush(){clearTimeout(timer);timer=null;const at=parte.updatedAt;try{await store.put({...parte,entry});lastSaved=new Date();if(parte.updatedAt===at)saveState.dataset.pending='0';if(saveState.isConnected)saveState.textContent=tx('Guardado en este navegador · ','Saved in this browser · ')+lastSaved.toLocaleTimeString(lang()==='en'?'en-GB':'es-ES',{hour:'2-digit',minute:'2-digit'});}
   catch{if(saveState.isConnected)saveState.textContent=tx('No se pudo guardar en este navegador. No cierres la página: comprueba el espacio libre.','Could not save in this browser. Do not close the page: check free storage.');}}
  function go(n){stopAll();step=Math.min(5,Math.max(1,n));body.replaceChildren();foot.replaceChildren();body.scrollTop=0;paintNav();
   [where,evidence,form,preview,send][step-1]();title.focus({preventScroll:true});}
  function footer(primaryLabel,primaryFn,{back=true}={}){if(back&&step>1)button(foot,tx('Atrás','Back'),()=>go(step-1)).id='parteBack';
   if(primaryLabel){const p=button(foot,primaryLabel,primaryFn,'sv-main');p.id='partePrimary';return p;}}
  function field(parent,label,input){const w=el(parent,'label',null,'sv-field parte-field');el(w,'span',label);w.append(input);return input;}

  // 1 · Dónde y qué
  function where(){
   el(body,'p',tx('Rellena lo básico. Los pasos en rojo dicen qué falta; nada se envía hasta el paso 5.','Fill in the basics. Steps in red show what is missing; nothing is sent until step 5.'),'parte-lead');
   const sel=field(body,tx('Perfil del parte','Report profile'),document.createElement('select'));sel.name='profile';
   for(const p of C.PROFILES){const op=el(sel,'option',tx(p.es,p.en)+' · '+L(p.title));op.value=p.id;}sel.value=parte.profile;
   sel.onchange=()=>{parte=C.normalize({...parte,profile:sel.value,fields:{}});parte.evidences=parte.evidences||[];changed();go(1);};
   const p=profileOf();
   const w=field(body,L(p.where),document.createElement('input'));w.name='where';w.value=parte.where;w.maxLength=C.LIMITS.short;w.required=true;
   const rooms=(window.FloorPlanApp?.project?.rooms||[]).filter(r=>r.id&&r.name);
   if(rooms.length){const r=field(body,tx('Estancia del plano (opcional)','Room on the plan (optional)'),document.createElement('select'));r.name='roomId';el(r,'option',tx('Sin vincular','Not linked')).value='';
    for(const room of rooms)el(r,'option',display(room.name)).value=room.id;r.value=rooms.some(x=>x.id===parte.roomId)?parte.roomId:'';r.onchange=()=>{parte.roomId=r.value;changed();};}
   const q=field(body,L(p.what),document.createElement('input'));q.name='what';q.value=parte.what;q.maxLength=C.LIMITS.short;q.required=true;
   const a=field(body,tx('Quién hace el parte','Who writes the report'),document.createElement('input'));a.name='author';a.value=parte.author;a.maxLength=C.LIMITS.short;a.autocomplete='name';
   for(const [input,key] of [[w,'where'],[q,'what'],[a,'author']])input.oninput=()=>{parte[key]=input.value;changed();};
   footer(tx('Siguiente: evidencias','Next: evidence'),()=>go(2),{back:false});
  }

  // 2 · Evidencias: foto y vídeo con la cámara, audio, o subir del carrete.
  function evidence(){
   el(body,'p',tx('Captura aquí mismo, sin salir de RUBIK. El vídeo dura de 30 a 60 s. Si hay poca luz, no se acepta y se dice por qué.','Capture right here, without leaving RUBIK. Videos last 30 to 60 s. If it is too dark, it is not accepted and you are told why.'),'parte-lead');
   const tools=el(body,'div',null,'parte-capture-tools');tools.setAttribute('role','group');tools.setAttribute('aria-label',tx('Capturar','Capture'));
   const panel=el(body,'section',null,'parte-capture');panel.hidden=true;panel.setAttribute('aria-live','polite');
   const list=el(body,'ul',null,'parte-evidences');list.setAttribute('aria-label',tx('Evidencias del parte','Report evidence'));
   const status=el(body,'p',null,'parte-status');status.setAttribute('role','status');
   const pick=el(body,'input');pick.type='file';pick.accept='image/*,video/*,audio/*';pick.multiple=true;pick.hidden=true;pick.name='roll';
   const full=()=>parte.evidences.length>=C.LIMITS.evidences;
   const kinds=[['photo',tx('Foto','Photo'),()=>camera('photo')],['video',tx('Grabar vídeo','Record video'),()=>camera('video')],['audio',tx('Grabar audio','Record audio'),audio]];
   for(const [id,label,fn] of kinds){const b=button(tools,label,()=>{if(full()){status.textContent=REASON.full();return;}status.textContent='';fn();},'parte-big');b.id='parteCapture-'+id;}
   button(tools,tx('Subir del carrete','Upload from camera roll'),()=>pick.click(),'parte-roll').id='parteRoll';
   function add(e){parte.evidences.push({id:crypto.randomUUID(),at:new Date().toISOString(),...e});changed(true);paint();status.textContent=tx(`${L(KIND[e.kind])} añadida al parte.`,`${L(KIND[e.kind])} added to the report.`);}
   function paint(){list.replaceChildren();if(!parte.evidences.length){el(list,'li',tx('Aún no hay evidencias.','No evidence yet.'),'parte-empty');return;}
    for(const e of parte.evidences){const li=el(list,'li',null,'parte-evidence');li.dataset.kind=e.kind;const url=URL.createObjectURL(e.blob);cleanup.push(()=>URL.revokeObjectURL(url));
     if(e.kind==='photo'){const i=el(li,'img');i.src=url;i.alt=tx('Foto del parte','Report photo');}
     else{const m=el(li,e.kind);m.src=url;m.controls=true;m.preload='metadata';if(e.kind==='video')m.playsInline=true;m.setAttribute('aria-label',L(KIND[e.kind]));}
     const meta=el(li,'span',L(KIND[e.kind])+(e.seconds?' · '+clock(e.seconds):'')+(e.light!=null?' · '+tx('luz','light')+' '+Math.round(e.light):''),'parte-evidence-meta');
     button(li,tx('Quitar','Remove'),()=>{parte.evidences=parte.evidences.filter(x=>x.id!==e.id);changed(true);paint();},'sv-subtle').setAttribute('aria-label',tx('Quitar ','Remove ')+meta.textContent);}}
   paint();
   // Una sola acción vino por pantalla: con la captura abierta, «Siguiente» del pie pasa a neutro.
   const quiet=on=>foot.querySelector('#partePrimary')?.classList.toggle('sv-main',!on);
   function close(){stopAll();panel.hidden=true;panel.replaceChildren();for(const b of tools.querySelectorAll('button'))b.disabled=false;busy=false;quiet(false);}
   function opening(){stopAll();panel.replaceChildren();panel.hidden=false;quiet(true);for(const b of tools.querySelectorAll('button'))b.disabled=true;cleanup.push(()=>{panel.hidden=true;});panel.scrollIntoView?.({block:'nearest'});}
   async function camera(kind){
    opening();const state=el(panel,'p',tx('Abriendo la cámara…','Opening the camera…'),'parte-capture-state');state.setAttribute('role','status');
    let stream;try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:kind==='video'});}
    catch(e){state.textContent=cameraError(e);state.dataset.error='1';button(panel,tx('Cerrar','Close'),close,'sv-subtle');for(const b of tools.querySelectorAll('button'))b.disabled=false;quiet(false);return;}
    if(!dialog?.isConnected){stream.getTracks().forEach(t=>t.stop());return;}
    cleanup.push(()=>stream.getTracks().forEach(t=>t.stop()));
    const live=el(panel,'video',null,'parte-live');live.muted=true;live.playsInline=true;live.autoplay=true;live.srcObject=stream;live.setAttribute('aria-label',tx('Vista previa de la cámara','Camera preview'));
    try{await live.play();}catch{}
    const meter=el(panel,'p',null,'parte-light');meter.setAttribute('aria-live','polite');
    const sample=()=>{const v=live.videoWidth?frameLight(live):null;if(v!=null){meter.dataset.light=C.light(v);meter.textContent=lightText(v);}return v;};
    const tick=setInterval(sample,500);cleanup.push(()=>clearInterval(tick));sample();
    const row=el(panel,'div',null,'parte-capture-actions');
    if(kind==='photo'){
     state.textContent=tx('Encuadra el problema y pulsa «Tomar foto».','Frame the problem and press «Take photo».');
     const shoot=button(row,tx('Tomar foto','Take photo'),async()=>{
      const w=live.videoWidth||1280,h=live.videoHeight||720,c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(live,0,0,w,h);
      const lum=frameLight(c),blob=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.86));stopAll();
      review('photo',blob,{light:lum},C.acceptPhoto({light:lum}));},'sv-main parte-big');shoot.id='parteShoot';
     button(row,tx('Cancelar','Cancel'),close,'sv-subtle');shoot.focus();
    }else{
     state.textContent=tx(`Pulsa «Grabar». El vídeo debe durar de ${C.VIDEO.min} a ${C.VIDEO.max} s; a los ${C.VIDEO.max} s se para solo.`,`Press «Record». The video must last ${C.VIDEO.min} to ${C.VIDEO.max} s; it stops by itself at ${C.VIDEO.max} s.`);
     const counter=el(panel,'p',null,'parte-counter');counter.setAttribute('aria-live','off');counter.id='parteCounter';
     const rec=button(row,tx('Grabar','Record'),start,'sv-main parte-big');rec.id='parteRecordVideo';
     const cancel=button(row,tx('Cancelar','Cancel'),close,'sv-subtle');rec.focus();
     let mr=null,t0=0,chunks=[],lums=[],ticker=null;
     function start(){
      if(mr){stop();return;}
      const type=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(x=>window.MediaRecorder?.isTypeSupported?.(x))||'';
      try{mr=new MediaRecorder(stream,type?{mimeType:type}:undefined);}catch{state.textContent=tx('Este navegador no graba vídeo aquí. Sube un vídeo del carrete.','This browser cannot record video here. Upload a video from your camera roll.');return;}
      busy=true;chunks=[];lums=[];mr.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};mr.onstop=done;mr.start(1000);t0=performance.now();
      rec.textContent=tx('Parar','Stop');cancel.disabled=true;
      const step=()=>{const s=(performance.now()-t0)/1000,v=C.videoState(s),l=sample();if(l!=null)lums.push(l);
       counter.textContent=clock(s)+' · '+(v.usable?tx(`ya se puede usar · se para solo en ${v.left} s`,`can be used now · stops by itself in ${v.left} s`):tx(`faltan ${v.missing} s para poder usarlo`,`${v.missing} s left before it can be used`));
       counter.dataset.usable=String(v.usable);if(v.stop)stop();};
      step();ticker=setInterval(step,250);cleanup.push(()=>{clearInterval(ticker);if(mr?.state==='recording'){mr.onstop=null;mr.stop();}});
     }
     function stop(){clearInterval(ticker);if(mr?.state==='recording')mr.stop();}
     function done(){const seconds=(performance.now()-t0)/1000,blob=new Blob(chunks,{type:mr.mimeType||chunks[0]?.type||'video/webm'});
      const lum=lums.length?lums.reduce((a,b)=>a+b,0)/lums.length:null;mr=null;busy=false;stopAll();
      review('video',blob,{seconds,light:lum},C.acceptVideo({seconds,light:lum}));}
    }
   }
   function review(kind,blob,meta,verdict){
    opening();const url=URL.createObjectURL(blob);cleanup.push(()=>URL.revokeObjectURL(url));
    const m=el(panel,kind==='photo'?'img':'video',null,'parte-review');m.src=url;if(kind==='photo')m.alt=tx('Foto tomada','Photo taken');else{m.controls=true;m.playsInline=true;m.setAttribute('aria-label',tx('Vídeo grabado','Recorded video'));}
    const msg=el(panel,'p',null,'parte-verdict');msg.setAttribute('role',verdict.ok?'status':'alert');msg.dataset.ok=String(verdict.ok);
    msg.textContent=verdict.ok?(kind==='photo'?tx('Foto lista. ¿La usas o la repites?','Photo ready. Use it or take it again?'):tx(`Vídeo listo · ${clock(meta.seconds)}. ¿Lo usas o lo repites?`,`Video ready · ${clock(meta.seconds)}. Use it or record it again?`)):REASON[verdict.reason](meta.seconds);
    const row=el(panel,'div',null,'parte-capture-actions');
    const again=button(row,tx('Repetir','Try again'),()=>camera(kind),verdict.ok?'':'sv-main');again.id='parteAgain';
    if(verdict.ok){const use=button(row,kind==='photo'?tx('Usar foto','Use photo'):tx('Usar vídeo','Use video'),()=>{close();add({kind,blob,...meta});},'sv-main');use.id='parteUse';use.focus();}else again.focus();
    button(row,tx('Cancelar','Cancel'),close,'sv-subtle');
   }
   function audio(){
    opening();el(panel,'p',tx('Graba una nota de voz y pulsa «Guardar» para añadirla al parte.','Record a voice note and press «Save» to add it to the report.'),'parte-capture-state');
    const voice=window.RubikVoiceRecorder.mount(panel,{t:tx,el:(p,tag,text,cls)=>el(p,tag,text,cls),button:(p,label,fn,cls)=>button(p,label,fn,cls),recordId:'parteRecordAudio',
     shareName:'RUBIK-'+tx('parte-audio','report-audio'),saveHint:tx('Añade el audio al parte.','Adds the audio to the report.'),
     onBusy:on=>{busy=on;},onSave:()=>{const blob=voice.blob,seconds=voice.seconds;close();add({kind:'audio',blob,seconds});}});
    cleanup.push(()=>voice.dispose());button(panel,tx('Cancelar','Cancel'),close,'sv-subtle');voice.mic.focus();
   }
   // Carrete: las fotos y los vídeos pasan el mismo control de luz y de duración.
   pick.onchange=async()=>{const files=[...pick.files];pick.value='';for(const f of files){if(full()){status.textContent=REASON.full();break;}
    try{const r=await inspect(f);if(!r.ok){status.textContent=REASON[r.reason](r.seconds);status.dataset.error='1';continue;}status.dataset.error='';add(r.evidence);}catch{status.textContent=REASON.file();status.dataset.error='1';}}};
   footer(tx('Siguiente: formulario','Next: form'),()=>go(3));
  }
  async function inspect(file){
   if(!file.size||file.size>C.LIMITS.bytes)return {ok:false,reason:'file'};
   if(file.type.startsWith('image/')){const bmp=await createImageBitmap(file);const lum=frameLight(bmp);bmp.close?.();const v=C.acceptPhoto({light:lum});return v.ok?{ok:true,evidence:{kind:'photo',blob:file,light:lum,name:file.name}}:{...v};}
   const kind=file.type.startsWith('video/')?'video':file.type.startsWith('audio/')?'audio':null;if(!kind)return {ok:false,reason:'file'};
   const url=URL.createObjectURL(file),m=document.createElement(kind);m.muted=true;m.preload='auto';m.src=url;
   try{await new Promise((ok,fail)=>{m.onloadedmetadata=ok;m.onerror=fail;setTimeout(fail,10000);});
    let seconds=m.duration;if(!Number.isFinite(seconds)){m.currentTime=1e7;await new Promise(ok=>{m.ondurationchange=ok;setTimeout(ok,1500);});seconds=m.duration;}
    if(kind==='audio')return {ok:true,evidence:{kind,blob:file,seconds:Number.isFinite(seconds)?seconds:0,name:file.name}};
    const lums=[];for(const at of [.2,.5,.8]){m.currentTime=seconds*at;await new Promise(ok=>{m.onseeked=ok;setTimeout(ok,1500);});const v=frameLight(m);if(v!=null)lums.push(v);}
    const light=lums.length?lums.reduce((a,b)=>a+b,0)/lums.length:null,v=C.acceptVideo({seconds,light});
    return v.ok?{ok:true,evidence:{kind,blob:file,seconds,light,name:file.name}}:{...v,seconds};}
   finally{URL.revokeObjectURL(url);}
  }

  // 3 · Formulario del perfil (contenido de partida, a revisar con Juanma).
  function form(){
   const p=profileOf();el(body,'h3',L(p.title),'parte-form-title');
   el(body,'p',tx('Los campos con * hacen falta para enviar.','Fields marked * are needed to send.'),'parte-lead');
   for(const f of p.fields){const label=L(f.label)+(f.required?' *':'');
    if(f.type==='multi'){const fs=el(body,'fieldset',null,'parte-multi');el(fs,'legend',label);fs.dataset.field=f.id;
     for(const op of f.options){const w=el(fs,'label',null,'sv-check');const c=el(w,'input');c.type='checkbox';c.value=op.id;c.name=f.id;c.checked=(parte.fields[f.id]||[]).includes(op.id);el(w,'span',L(op));
      c.onchange=()=>{const cur=new Set(parte.fields[f.id]||[]);c.checked?cur.add(op.id):cur.delete(op.id);parte.fields[f.id]=f.options.map(x=>x.id).filter(x=>cur.has(x));changed();};}
     continue;}
    let input;if(f.type==='select'){input=document.createElement('select');el(input,'option',tx('Elige…','Choose…')).value='';for(const op of f.options)el(input,'option',L(op)).value=op.id;}
    else if(f.type==='textarea'){input=document.createElement('textarea');input.rows=3;input.maxLength=C.LIMITS.text;}
    else{input=document.createElement('input');input.type='text';if(f.type==='number')input.inputMode='decimal';input.maxLength=C.LIMITS.short;}
    if(f.placeholder)input.placeholder=L(f.placeholder);input.name=f.id;input.value=parte.fields[f.id]||'';field(body,label,input);
    input.oninput=input.onchange=()=>{parte.fields[f.id]=input.value;changed();};}
   footer(tx('Siguiente: previsualizar','Next: preview'),()=>{parte=Object.assign(C.normalize(parte),{evidences:parte.evidences,sentAt:parte.sentAt||null});changed();go(4);});
  }

  // 4 · Previsualizar: la misma vista que recibe el siguiente.
  function preview(){
   el(body,'p',tx('Así lo verá quien lo reciba. Revisa que se entiende sin estar allí.','This is how the next person will see it. Check that it is clear without being there.'),'parte-lead');
   const box=el(body,'article',null,'parte-preview');renderParte(box,parte,{lang:lang(),media:'dom'});
   footer(tx('Siguiente: guardar y enviar','Next: save and send'),()=>go(5));
  }

  // 5 · Guardar y enviar, con la lista de comprobación ANTES de enviar.
  function send(){
   const check=C.checklist(parte);
   el(body,'h3',check.complete?tx('Todo listo para enviar','Everything ready to send'):tx(`Faltan ${check.missing.length} cosas antes de enviar`,`${check.missing.length} things missing before sending`),'parte-check-title');
   const ul=el(body,'ul',null,'parte-checklist');ul.setAttribute('aria-label',tx('Lista de comprobación','Checklist'));
   for(const r of check.rows){const li=el(ul,'li',null,'parte-check');li.dataset.done=String(r.done);
    // Semáforo: color + icono + texto (nunca solo color).
    el(li,'span',r.done?'✓':'!','parte-check-icon').setAttribute('aria-hidden','true');
    const text=el(li,'span',tx(r.es,r.en)+' · '+(r.done?tx('completo','complete'):tx('falta','missing')),'parte-check-text');
    if(!r.done){const b=button(li,tx('Completar','Complete'),()=>go(r.step),'parte-fix');b.setAttribute('aria-label',tx('Completar: ','Complete: ')+tx(r.es,r.en)+' · '+tx('paso ','step ')+r.step);}}
   const result=el(body,'p',null,'parte-result');result.setAttribute('role','status');result.id='parteResult';
   if(parte.sentAt)result.textContent=tx('Enviado el ','Sent on ')+new Date(parte.sentAt).toLocaleString(lang()==='en'?'en-GB':'es-ES');
   el(body,'p',tx('Enviar prepara una página con todo el parte (texto, fotos, vídeo y audio) que se abre sin conexión. Se comparte con el menú del móvil o se descarga. Antes de pulsar, no sale nada de este navegador.','Sending prepares a page with the whole report (text, photos, video and audio) that opens offline. It is shared with the phone menu or downloaded. Until you press it, nothing leaves this browser.'),'parte-lead');
   button(foot,tx('Atrás','Back'),()=>go(4)).id='parteBack';
   const save=button(foot,tx('Guardar borrador','Save draft'),async()=>{await flush();result.textContent=saveState.textContent;},check.complete?'':'sv-main');save.id='parteSaveDraft';
   const sendBtn=button(foot,tx('Enviar parte','Send report'),async()=>{
    sendBtn.disabled=true;try{const file=await exportFile(parte);let how='download';
     try{if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:tx('Parte de visita','Visit report')});how='share';}}catch(e){if(e?.name==='AbortError'){result.textContent=tx('Envío cancelado. No se ha enviado nada.','Sending cancelled. Nothing was sent.');return;}}
     if(how==='download'){const a=el(body,'a');a.download=file.name;a.href=URL.createObjectURL(file);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
     parte.sentAt=new Date().toISOString();await flush();paintNav();
     result.textContent=how==='share'?tx('Parte enviado y guardado en este navegador.','Report sent and saved in this browser.'):tx(`Parte guardado y descargado (${file.name}). Envíalo por tu canal habitual.`,`Report saved and downloaded (${file.name}). Send it through your usual channel.`);}
    catch{result.textContent=tx('No se pudo preparar el parte. Sigue guardado en este navegador.','Could not prepare the report. It is still saved in this browser.');}
    finally{sendBtn.disabled=!C.checklist(parte).complete;}},check.complete?'sv-main':'');
   sendBtn.id='parteSend';sendBtn.disabled=!check.complete;
   if(!check.complete)sendBtn.setAttribute('aria-describedby','parteSendWhy'),el(body,'p',tx('«Enviar parte» se activa cuando no falta nada.','«Send report» turns on when nothing is missing.'),'parte-lead').id='parteSendWhy';
   // Corte 7.2 · del parte al expediente: cadena de oficios, semáforo, validación del cliente y calendario.
   if(window.RubikParteExpedienteUI){const ex=button(body,tx('Expediente: quién sigue, validación y calendario','Case file: who is next, validation and calendar'),async()=>{await flush();const p={...parte};dialog.close();window.RubikParteExpedienteUI.open({parte:p,entry});},'parte-exp-open');ex.id='parteExpediente';}
   const fresh2=button(foot,tx('Nuevo parte','New report'),async()=>{await flush();parte=fresh();changed();go(1);},'sv-subtle');fresh2.id='parteNew';
  }
  paintNav();dialog.showModal();go(1);
  if(parte.updatedAt)saveState.textContent=tx('Borrador recuperado de este navegador.','Draft restored from this browser.');
  return dialog;
 }

 // Vista del parte: la misma en la previsualización (DOM) y en el archivo que se envía (HTML autónomo).
 function renderParte(box,parte,{lang,media}){
  const T=(es,en)=>lang==='en'?en:es,p=C.byId(parte.profile);
  const h=el(box,'header',null,'parte-doc-head');el(h,'p',(p?T(p.es,p.en):'')+' · '+(p?T(...p.title):''),'parte-doc-kind');el(h,'h1',parte.what||T('Sin título','Untitled'));
  const dl=el(box,'dl',null,'parte-doc-data');const row=(k,v)=>{if(!v)return;el(dl,'dt',k);el(dl,'dd',v);};
  const room=(window.FloorPlanApp?.project?.rooms||[]).find(r=>r.id===parte.roomId);
  row(p?T(...p.where):T('Dónde','Where'),parte.where);row(T('Estancia del plano','Room on the plan'),room?display(room.name):'');row(T('Hecho por','Report by'),parte.author);
  row(T('Fecha','Date'),parte.updatedAt?new Date(parte.updatedAt).toLocaleString(lang==='en'?'en-GB':'es-ES'):'');
  if(p)for(const f of p.fields)row(T(...f.label),C.valueText(f,parte.fields[f.id],lang));
  const ev=el(box,'section',null,'parte-doc-evidence');el(ev,'h2',T('Evidencias','Evidence')+' ('+parte.evidences.length+')');
  for(const e of parte.evidences){const fig=el(ev,'figure');const src=media==='dom'?URL.createObjectURL(e.blob):e.dataUrl;
   const m=el(fig,e.kind==='photo'?'img':e.kind);m.src=src;if(e.kind==='photo')m.alt=T('Foto del parte','Report photo');else{m.controls=true;m.preload='metadata';if(e.kind==='video')m.playsInline=true;}
   el(fig,'figcaption',T(...KIND[e.kind])+(e.seconds?' · '+clock(e.seconds):''));}
  el(box,'p',T('Parte preparado con RUBIK SOTA. No modifica el plano ni el presupuesto: propone, y el profesional acepta o descarta.','Report prepared with RUBIK SOTA. It does not change the plan or the budget: it proposes, and the professional accepts or discards.'),'parte-doc-foot');
  return box;
 }
 const dataUrl=blob=>new Promise((ok,fail)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=fail;r.readAsDataURL(blob);});
 async function exportFile(parte){
  const l=lang(),evidences=[];for(const e of parte.evidences)evidences.push({...e,dataUrl:await dataUrl(e.blob)});
  const doc=document.implementation.createHTMLDocument('');const main=doc.createElement('main');doc.body.append(main);
  renderParte(main,{...parte,evidences},{lang:l,media:'data'});
  const title=(l==='en'?'Visit report':'Parte de visita')+' · '+(parte.what||'');
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const html=`<!doctype html><html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; media-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${esc(title)}</title><style>body{margin:0;background:#f3f5f5;color:#252a2c;font:16px/1.5 system-ui,sans-serif}main{max-width:820px;margin:auto;padding:20px}
.parte-doc-kind{margin:0;color:#783B4B;font-weight:650}h1{margin:4px 0 14px;font-size:clamp(24px,5vw,34px);line-height:1.2}dl{display:grid;grid-template-columns:minmax(120px,30%) 1fr;gap:6px 14px;background:#fff;border:1px solid #d5dadb;border-radius:10px;padding:14px}
dt{font-weight:600;color:#4c5457}dd{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}h2{font-size:20px;margin:20px 0 10px}figure{margin:0 0 14px;background:#fff;border:1px solid #d5dadb;border-radius:10px;padding:10px}
img,video,audio{display:block;width:100%;max-height:70vh;object-fit:contain;border-radius:6px}figcaption{margin-top:6px;color:#4c5457;font-size:14px}.parte-doc-foot{color:#4c5457;font-size:13px}
@media(max-width:560px){dl{grid-template-columns:1fr}}</style></head><body>${main.outerHTML}</body></html>`;
  const name=(l==='en'?'RUBIK-visit-report-':'RUBIK-parte-')+new Date().toISOString().slice(0,10)+'.html';
  return new File([html],name,{type:'text/html'});
 }
 window.RubikParte=Object.freeze({open,store,exportFile});
})();
