/* P7: an offline delivery exposes the selected board and a revision identifier.
   The full snapshot and received responses stay in the private local archive. */
(function(){
 'use strict';
 const app=window.FloorPlanApp,store=window.RubikSculptRevisionStore;
 const t=(es,en)=>document.documentElement.lang==='en'?en:es;
 const MAX_AUDIO=1024*1024;
 const AUDIO=['audio/webm','audio/wav','audio/mpeg','audio/mp4','audio/ogg','audio/x-m4a'];
 const idOk=value=>typeof value==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
 const revOk=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
 const el=(parent,tag,value)=>{
  const node=document.createElement(tag);if(value!==undefined)node.textContent=value;parent?.append(node);return node;
 };
 const button=(parent,label,action)=>{
  const node=el(parent,'button',label);node.className='btn';node.type='button';node.onclick=action;return node;
 };
 const dataUrl=blob=>new Promise((resolve,reject)=>{
  const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);
 });
 function download(blob,name){
  const href=URL.createObjectURL(blob),a=el(document.body,'a');
  a.href=href;a.download=name;a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),3000);
 }
 function matchingAudio(bytes,mime){
  if(mime==='audio/wav')return bytes.startsWith('RIFF')&&bytes.slice(8,12)==='WAVE';
  if(mime==='audio/ogg')return bytes.startsWith('OggS');
  if(mime==='audio/webm')return bytes.startsWith('\x1a\x45\xdf\xa3');
  if(mime==='audio/mpeg')return bytes.startsWith('ID3')||bytes.charCodeAt(0)===255&&(bytes.charCodeAt(1)&224)===224;
  return bytes.slice(4,8)==='ftyp';
 }
 function parseReceipt(raw){
  const value=JSON.parse(raw);
  if(value?.version!==1||!idOk(value.id)||!idOk(value.capture)||!revOk(value.revision)||!['A','B','C'].includes(value.slot)||
    !['preference','change'].includes(value.kind)||typeof value.text!=='string'||value.text.length>1000)throw Error('invalid');
  let audio=null;
  if(value.audio!==null){
   const {mime,base64}=value.audio||{};
   if(!AUDIO.includes(mime)||typeof base64!=='string'||base64.length>Math.ceil(MAX_AUDIO/3)*4)throw Error('invalid');
   const bytes=atob(base64);
   if(!bytes.length||bytes.length>MAX_AUDIO||!matchingAudio(bytes,mime))throw Error('invalid');
   audio={mime,base64};
  }
  if(value.kind==='change'&&!value.text.trim()&&!audio)throw Error('invalid');
  return {version:1,id:value.id,capture:value.capture,revision:value.revision,slot:value.slot,kind:value.kind,text:value.text.trim(),audio};
 }
 // Fixed client script. Project data is never interpolated into executable code.
 function receiver(){
  const cfg=JSON.parse(document.getElementById('revision-data').textContent);
  const form=document.querySelector('form'),status=document.querySelector('[role=status]');
  const input=form.elements.audio,name=form.querySelector('[data-file]'),clear=form.querySelector('[data-clear]');
  const shown=()=>{const f=input.files[0];name.textContent=f?f.name+' · '+Math.max(1,Math.round(f.size/1024))+' KB':cfg.noFile;clear.hidden=!f;};
  form.querySelector('[data-pick]').addEventListener('click',()=>input.click());
  clear.addEventListener('click',()=>{input.value='';shown();});
  input.addEventListener('change',shown);
  form.addEventListener('submit',async event=>{
   event.preventDefault();
   const kind=event.submitter?.value;
   if(!['preference','change'].includes(kind))return;
   const text=form.elements.note.value.trim(),audioFile=form.elements.audio.files[0];
   if(kind==='change'&&!text&&!audioFile){status.textContent=cfg.need;return;}
   if(audioFile&&(!cfg.audioTypes.includes(audioFile.type)||audioFile.size<=0||audioFile.size>cfg.maxAudio)){
    status.textContent=cfg.audioError;return;
   }
   for(const node of form.querySelectorAll('button'))node.disabled=true;
   try{
    let audio=null;
    if(audioFile){
     const data=new Uint8Array(await audioFile.arrayBuffer());
     let binary='';
     for(let i=0;i<data.length;i+=16384)binary+=String.fromCharCode(...data.subarray(i,i+16384));
     if(!matchingAudio(binary,audioFile.type)){status.textContent=cfg.audioError;return;}
     audio={mime:audioFile.type,base64:btoa(binary)};
    }
    const a=document.createElement('a');
    const blob=new Blob([JSON.stringify({version:1,id:crypto.randomUUID(),capture:cfg.capture,revision:cfg.revision,slot:cfg.slot,
     kind,text,audio})],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    a.download='rubik-respuesta-opcion-'+cfg.slot+'.json';a.href=url;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),4000);
    status.textContent=cfg.done;
   }catch{status.textContent=cfg.error;}
   finally{for(const node of form.querySelectorAll('button'))node.disabled=false;}
  });
 }
 async function boardFrame(saved){
  if(!idOk(saved?.id)||!revOk(saved.revision)||!['A','B','C'].includes(saved.slot)||!(saved.board instanceof ArrayBuffer))throw Error('invalid');
  const bitmap=await createImageBitmap(new Blob([saved.board],{type:'image/png'}));
  try{
   const c=document.createElement('canvas');c.width=1600;c.height=1200;
   const g=c.getContext('2d'),k=Math.min(1560/bitmap.width,1100/bitmap.height);
   g.fillStyle='white';g.fillRect(0,0,c.width,c.height);
   g.fillStyle='#783B4B';g.fillRect(0,0,c.width,70);
   g.fillStyle='white';g.font='600 30px sans-serif';
   g.fillText(t('Opción ','Option ')+saved.slot+'  ·  '+saved.revision.slice(0,8),36,46);
   g.drawImage(bitmap,(1600-bitmap.width*k)/2,85+(1100-bitmap.height*k)/2,bitmap.width*k,bitmap.height*k);
   return c;
  }finally{bitmap.close()}
 }
 async function boardExport(frames,current){
  if(frames.length===1){
   const jpeg=await new Promise(resolve=>frames[0].toBlob(resolve,'image/jpeg',.95));
   return window.FloorPlanPdfMeasurementExport.fromJpegs([{jpeg:new Uint8Array(await jpeg.arrayBuffer()),pixels:[1600,1200],size:[800,600]}]);
  }
  const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=960;
  const g=canvas.getContext('2d'),stream=canvas.captureStream(12),chunks=[];
  let recorder;
  try{
   recorder=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:4000000});
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   let failed=false;
   const done=new Promise(resolve=>{recorder.onstop=resolve;recorder.onerror=()=>{failed=true;resolve()}});
   recorder.start();
   for(const frame of frames)for(let i=0;i<24;i++){
    if(!current()||failed)throw Error('changed');
    g.drawImage(frame,0,0,1280,960);
    await new Promise(resolve=>setTimeout(resolve,100));
   }
   recorder.stop();await done;
   if(failed||!chunks.length)throw Error('recording');
   return new Blob(chunks,{type:'video/webm'});
  }finally{
   if(recorder?.state==='recording')recorder.stop();
   stream.getTracks().forEach(track=>track.stop());
  }
 }
 async function build(saved){
  if(!idOk(saved?.id)||!revOk(saved.revision)||!['A','B','C'].includes(saved.slot)||!(saved.board instanceof ArrayBuffer))throw Error('invalid');
  const src=await dataUrl(new Blob([saved.board],{type:'image/png'}));
  const title=t('Revisa la opción ','Review option ')+saved.slot;
  const cfg={capture:saved.id,revision:saved.revision,slot:saved.slot,audioTypes:AUDIO,maxAudio:MAX_AUDIO,
   need:t('Añade una nota o un archivo de audio para pedir cambios.','Add a note or an audio file to request changes.'),
   audioError:t('Elige un audio compatible de hasta 1 MB.','Choose a compatible audio file up to 1 MB.'),
   done:t('Respuesta descargada. Envíala al estudio por vuestro canal habitual.','Response downloaded. Send it to the studio through your usual channel.'),
   error:t('No se pudo preparar la respuesta.','Could not prepare your response.'),
   // Auditoría 14/12 · corte 6: el campo nativo mostraría «Choose File / No file chosen» en el idioma del navegador.
   noFile:t('Ningún audio elegido','No audio chosen')};
  const json=JSON.stringify(cfg).replace(/</g,'\\u003c');
  return `<!doctype html><html lang="${document.documentElement.lang==='en'?'en':'es'}"><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
  <title>${title}</title><style>body{margin:0;background:#f3f5f5;color:#252a2c;font:16px/1.5 system-ui,sans-serif}
  main{max-width:780px;margin:auto;padding:20px}header{color:#1f5a66;font-weight:650}h1{font-size:clamp(28px,6vw,42px);line-height:1.15;margin:12px 0}
  img{display:block;width:100%;border-radius:8px;border:1px solid #d5dadb}form{background:white;border:1px solid #d5dadb;border-radius:10px;padding:14px;margin:16px 0}
  label{display:grid;gap:4px;margin:12px 0;font-weight:600}textarea,input,button{box-sizing:border-box;font:inherit;min-height:44px}
  textarea,input{width:100%;padding:8px;border:1px solid #aeb8ba;border-radius:6px}button{border:1px solid #1f5a66;border-radius:6px;background:white;color:#1f5a66;padding:6px 12px}
  button[value=preference]{background:#1f5a66;color:white}button:focus-visible,input:focus-visible,textarea:focus-visible{outline:2px solid #1f5a66;outline-offset:2px}
  .actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.file{margin:12px 0}.file label{margin:0 0 6px}
  #audio{position:absolute;width:1px;height:1px;min-height:0;padding:0;opacity:0;overflow:hidden;clip-path:inset(50%)}</style></head>
  <body><main><header>Rubik Sota</header><h1>${title}</h1>
  <p>${t('Revisión guardada','Saved revision')} · ${saved.revision.slice(0,8)}</p>
  <img src="${src}" alt="${t('Material board de la opción','Option material board')}">
  <form><p>${t('Tu elección comunica una preferencia al estudio. La autorización de compra se realiza por separado.','Your choice shares a preference with the studio. Purchase authorization is separate.')}</p>
  <label>${t('Nota opcional','Optional note')}<textarea name="note" maxlength="1000" rows="3"></textarea></label>
  <div class="file"><label for="audio">${t('Adjuntar audio opcional (1 MB)','Attach optional audio (1 MB)')}</label>
  <input type="file" id="audio" name="audio" tabindex="-1" accept="audio/webm,audio/wav,audio/mpeg,audio/mp4,audio/ogg,audio/x-m4a">
  <div class="actions"><button type="button" data-pick>${t('Elegir audio','Choose audio')}</button><span data-file>${t('Ningún audio elegido','No audio chosen')}</span>
  <button type="button" data-clear hidden>${t('Quitar audio','Remove audio')}</button></div></div>
  <div class="actions"><button type="submit" value="preference">${t('Comunicar mi elección','Share my preference')}</button>
  <button type="submit" value="change">${t('Pedir cambios','Request changes')}</button></div><p role="status"></p></form></main>
  <script type="application/json" id="revision-data">${json}</script><script>${matchingAudio.toString()};(${receiver.toString()})();</script></body></html>`;
 }
 async function open(preferredId){
  if(document.getElementById('renovationDelivery'))return;
  const family=app.sculptAlternatives(),rootId=family?.original.id;
  const dialog=el(document.body,'dialog');dialog.id='renovationDelivery';dialog.className='ai-render-dialog';dialog.setAttribute('data-assistant-inline','');
  const heading=el(dialog,'header');heading.className='ai-render-head';
  el(heading,'h2',t('Entregar una opción','Deliver an option')).id='renovationDeliveryTitle';
  dialog.setAttribute('aria-labelledby','renovationDeliveryTitle');
  button(heading,t('Cerrar','Close'),()=>dialog.close());
  dialog.onclose=()=>dialog.remove();
  el(dialog,'p',t('El archivo incluye solo el Material board de la revisión elegida. Puedes enviarlo por el canal habitual del estudio.','The file contains only the material board for the selected revision. Send it through the studio’s usual channel.'));
  const pick=el(el(dialog,'label',t('Revisión a entregar','Revision to deliver')),'select');
  pick.setAttribute('aria-label',t('Revisión a entregar','Revision to deliver'));
  el(pick,'option',t('Elige una revisión','Choose a revision')).value='';
  const status=el(dialog,'p');status.setAttribute('role','status');
  const receipts=el(dialog,'div');
  const active=()=>dialog.open&&app.sculptAlternatives()?.original.id===rootId&&app.entryId===family?.activeId;
  let rows=[];
  // Auditoría 14/12 · corte 2: el input nativo mostraría «Choose File / No file chosen» en el idioma del navegador.
  // Queda oculto y ligado a su etiqueta; un botón y una línea de estado lo presentan en el idioma de RUBIK.
  const fileBox=el(dialog,'div');fileBox.className='renovation-file';fileBox.setAttribute('role','group');
  const fileTitle=el(fileBox,'span',t('Importar respuesta del cliente','Import client response'));fileTitle.id='renovationFileTitle';
  fileBox.setAttribute('aria-labelledby',fileTitle.id);
  const file=el(fileBox,'input');file.type='file';file.accept='.json,application/json';file.tabIndex=-1;
  file.setAttribute('aria-label',t('Importar respuesta del cliente','Import client response'));
  const choose=button(fileBox,t('Elegir archivo JSON','Choose JSON file'),()=>file.click());
  const fileName=el(fileBox,'span',t('Ningún archivo elegido','No file chosen'));fileName.className='renovation-file-name';
  const syncFile=()=>{choose.disabled=file.disabled;};
  const save=button(dialog,t('Descargar opción para el cliente','Download option for the client'),async()=>{
   const selected=pick.value,row=rows.find(item=>item.id===selected);
   if(!row)return;
   try{
    const revision=await store.get(row.id);
    if(!active()||pick.value!==selected||revision?.entryId!==row.entryId)throw Error('changed');
    const html=await build(revision);
    if(!active()||pick.value!==selected)throw Error('changed');
    download(new Blob([html],{type:'text/html;charset=utf-8'}),'rubik-opcion-'+revision.slot+'-'+revision.revision.slice(0,8)+'.html');
    status.textContent=t('Archivo descargado.','File downloaded.');
   }catch{status.textContent=t('No se pudo preparar la revisión seleccionada.','The selected revision could not be prepared.');}
  });
  const pdf=button(dialog,t('Descargar tablero PDF','Download board PDF'),()=>prepare(false));
  const movie=button(dialog,t('Película 3D de la revisión (WebM)','Revision 3D film (WebM)'),async()=>{
   const id=pick.value,row=rows.find(r=>r.id===id);
   if(!row||busy)return;
   const valid=()=>active()&&pick.value===id;
   busy=true;refresh();status.textContent=t('Preparando escena…','Preparing scene…');
   try{
    const saved=await store.get(id);
    if(!valid()||saved?.id!==id||saved.entryId!==row.entryId||saved.revision!==row.revision||saved.slot!==row.slot)throw Error();
    if(saved.view?.roomId){status.textContent=t('Selecciona una revisión de vista general.','Select an overview revision.');return}
    const result=await window.RubikRevisionMovie(saved,valid,n=>{status.textContent=t('Grabando vista orbital','Recording orbit')+' · '+n+'%'});
    if(!result||!valid())throw Error();
    download(result.blob,'rubik-3d-'+row.slot+'-'+row.revision.slice(0,8)+'.webm');
    status.textContent=result.proxies||result.missing?t('Descargada con modelos simplificados o colores de respaldo.','Downloaded with simplified models or fallback colours.'):t('Película descargada.','Film downloaded.');
   }catch{status.textContent=t('Grabación interrumpida. Revisa la selección y WebGL.','Recording interrupted. Check selection and WebGL.')}
   finally{busy=false;refresh()}
  });
  const other=el(el(dialog,'label',t('Comparar con','Compare with')),'select');
  other.setAttribute('aria-label',t('Comparar con','Compare with'));
  el(other,'option',t('Otra revisión','Another revision')).value='';
  const video=button(dialog,t('Descargar vídeo de tableros (WebM)','Download board video (WebM)'),()=>prepare(true));
  const supported=!!window.MediaRecorder?.isTypeSupported?.('video/webm')&&!!HTMLCanvasElement.prototype.captureStream;
  if(!supported)el(dialog,'p',t('Este navegador no permite grabar WebM.','WebM recording unavailable in this browser.'));
  let busy=false;
  function refresh(){
   pdf.disabled=busy||!pick.value;
   movie.disabled=pdf.disabled||!supported;
   video.disabled=pdf.disabled||!supported||!other.value||other.value===pick.value;
  }
  other.onchange=refresh;pick.addEventListener('change',refresh);refresh();
  async function prepare(pair){
   if(busy)return;
   const ids=pair?[pick.value,other.value]:[pick.value];
   if(new Set(ids).size!==ids.length||ids.some(id=>!id))return;
   const valid=()=>active()&&ids[0]===pick.value&&(!pair||ids[1]===other.value);
   busy=true;refresh();status.textContent=t('Preparando archivo…','Preparing file…');
   try{
    const frames=[],tags=[];
    for(const id of ids){
     const row=rows.find(r=>r.id===id),saved=await store.get(id);
     if(!valid()||!row||saved?.id!==id||saved.entryId!==row.entryId||saved.revision!==row.revision||saved.slot!==row.slot)throw Error('changed');
     frames.push(await boardFrame(saved));tags.push(saved.slot+'-'+saved.revision.slice(0,8));
    }
    const blob=await boardExport(frames,valid);
    if(!valid())throw Error('changed');
    download(blob,'rubik-'+tags.join('-')+(pair?'.webm':'.pdf'));
    status.textContent=t('Archivo descargado.','File downloaded.');
   }catch{status.textContent=t('No se pudo exportar. Revisa la selección.','Export failed. Check the selection.')}
   finally{busy=false;refresh()}
  }
  save.disabled=true;save.classList.add('perla-wine-primary');
  async function showResponses(){
   const selected=pick.value,row=rows.find(item=>item.id===selected);
   receipts.replaceChildren();if(!row)return;
   const snapshot=await store.get(row.id);
   if(!active()||pick.value!==selected)return;
   const latest=rows.find(item=>item.entryId===row.entryId);
   for(const response of snapshot?.responses||[]){
    const card=el(receipts,'article');
    el(card,'strong',response.kind==='preference'?t('Preferencia del cliente','Client preference'):t('Petición de cambios','Change request'));
    if(latest?.id!==row.id||(snapshot.entryId===app.entryId&&snapshot.project!==JSON.stringify(app.project)))el(card,'p',t('Respuesta a una revisión anterior','Response to an earlier revision'));
    if(response.text)el(card,'p',response.text.replace(/[\u3400-\u9fff\uf900-\ufaff]/g,'□'));
    if(response.audio)button(card,t('Descargar audio recibido','Download received audio'),()=>{
     const blob=new Blob([Uint8Array.from(atob(response.audio.base64),c=>c.charCodeAt(0))],{type:response.audio.mime});
     const ext={'audio/webm':'webm','audio/wav':'wav','audio/mpeg':'mp3','audio/mp4':'m4a','audio/ogg':'ogg','audio/x-m4a':'m4a'}[response.audio.mime];
     download(blob,'rubik-respuesta-'+row.slot+'.'+ext);
    });
   }
  }
  pick.onchange=()=>{save.disabled=!pick.value;showResponses().catch(()=>{status.textContent=t('No se pudieron leer las respuestas.','Could not read the responses.');});};
  file.onchange=async()=>{
   const [attachment]=file.files;
   if(!attachment)return;
   fileName.textContent=attachment.name;
   file.disabled=true;syncFile();
   try{
    if(attachment.size>1405000)throw Error('invalid');
    const response=parseReceipt(await attachment.text()),row=rows.find(item=>item.id===response.capture);
    if(!active()||!row)throw Error('changed');
    const added=await store.recordResponse(row.entryId,row.id,response,active);
    pick.value=row.id;refresh();save.disabled=false;await showResponses();
    status.textContent=added?t('Respuesta registrada en la revisión recibida.','Response recorded on the returned revision.'):t('Esta respuesta ya está registrada.','This response has already been recorded.');
   }catch{status.textContent=t('La respuesta no corresponde a una revisión disponible de este proyecto o el archivo no es válido.','The response does not match an available revision of this project or the file is invalid.');}
   finally{file.value='';file.disabled=false;syncFile();}
  };
  dialog.showModal();
  try{
   rows=(await Promise.all((family?.alternatives||[]).map(async item=>(await store.list(item.id)).map(row=>({...row,entryId:item.id,slot:item.slot}))))).flat();
   if(!dialog.open)return;
   for(const row of rows)el(pick,'option',row.slot+' · '+new Date(row.at).toLocaleString()+' · '+row.revision.slice(0,8)).value=row.id;
   for(const opt of [...pick.options].slice(1))other.add(opt.cloneNode(true));
   if(rows.some(row=>row.id===preferredId)){pick.value=preferredId;refresh();save.disabled=false;await showResponses();}
   if(!rows.length){
    status.textContent=t('Guarda una revisión de una opción en Material board.','Save an option revision in Material board.');
    pick.disabled=file.disabled=true;syncFile();
    // Sin revisiones, la única acción posible es la principal: preparar A/B/C. «Descargar» queda deshabilitada y secundaria.
    save.classList.remove('perla-wine-primary');
    button(dialog,t('Preparar alternativas A/B/C','Prepare alternatives A/B/C'),()=>{
     dialog.close();window.FloorPlanMoodboardUI.open({alternativesOpen:true});
    }).classList.add('perla-wine-primary');
   }
  }catch{status.textContent=t('No se pudieron leer las revisiones.','Could not read the revisions.');}
 }
 window.RubikRenovationClient=Object.freeze({open});
})();
