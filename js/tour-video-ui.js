/* Phase B3 (tour video, cut V2): «Grabar vídeo» inside the client presentation. It records every stop of the running
   presentation with FloorPlanTourRecorder, shows the SAME Blob in a preview and downloads exactly those bytes. MP4 when
   the browser can encode it; otherwise WebM, said plainly with where it may not play. Cancelling keeps nothing. The
   video only shows the 3D view (no panels, cursor or editor) and never changes the project. */
(function(){
 'use strict';
 const app=window.FloorPlanApp,Recorder=window.FloorPlanTourRecorder;if(!app||!window.FloorPlanPresentation)return;
 const tx=(es,en,zh)=>({es,en,zh})[typeof LANG==='string'?LANG:'es']||es;
 const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;parent?.append(n);return n;};
 const btn=(text,parent,cls='btn')=>{const b=el('button',text,parent,cls);b.type='button';return b;};
 const HOLD_MS=2000;
 // SIMULATOR B: recorrido cinematográfico (guion por tiempo, exportación determinista). «Paradas» es la grabación de siempre.
 const Film=window.FloorPlanPresentationFilm,Presentation=window.FloorPlanPresentation;
 let byStopsType=null,mode=null,maqueta=false,cineOK=false,checking=false,recorderError=false,filmError=false;
 let previewDone=null,previewReopen=true;
 let result=null,url='',controller=null,previewController=null,returnFocus=null,operation=null,leaving=false,handing=false;
 const slug=s=>String(s||'').normalize('NFD').replace(/[^\w]+/g,'-').replace(/^-|-$/g,'').toLowerCase()||'proyecto';
 const projectName=()=>typeof nm==='function'?nm(app.project.name):app.project.name;
 const filename=r=>`rubik-sota-recorrido-${slug(projectName())}.${r.extension}`;
 const seconds=ms=>(Math.round(ms/100)/10).toLocaleString(typeof LANG==='string'&&LANG==='en'?'en':'es')+' s';
 const sizeText=bytes=>bytes>=1048576?(bytes/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(bytes/1024))+' KB';
 function clear(){if(url)URL.revokeObjectURL(url);url='';result=null;}
 // Corte 1 · C: el vídeo, su vista previa y sus capítulos pertenecen a UNA entrada y UNA revisión. Si el proyecto cambia
 // (otra revisión) o se abre otro, deja de ofrecerse como salida actual hasta grabarlo de nuevo.
 const identity=()=>({entryId:app.entryId??null,revision:window.FloorPlanGuide?.revision?.(app.project)??null});
 const current=()=>{if(!result)return false;const i=identity();return result.entryId===i.entryId&&result.revision===i.revision;};
 /** Capítulos navegables: las marcas del guion {stop,label,atMs}, normalizadas contra la duración REAL del archivo. */
 function chapters(r){const d=r?.durationMs||0;if(!d||!Array.isArray(r?.marks))return [];
  const out=[];for(const m of r.marks){const at=Math.max(0,Math.min(d-1,Math.round(+m.atMs||0)));if(!Number.isFinite(at)||!m.label)continue;
   if(out.length&&out[out.length-1].atMs===at)continue;out.push({stop:String(m.stop||''),label:String(m.label).slice(0,80),atMs:at,ratio:at/d});}
  return out;}
 const clock=ms=>{const s=Math.floor(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};

 // Panel de Presentación 3D: «Vídeo» va en la cabecera, entre «Capas» y «Más» (js/presentation-ui.js).
 const overlay=document.querySelector('#presentationOverlay'),header=overlay.querySelector('.presentation-head-actions')||overlay.querySelector('.presentation-card-top');
 const walkBar=overlay.querySelector('#presentationWalkBar');
 const access=el('div',undefined,header,'presentation-video-access');
 {const more=header.querySelector('#presentationMoreBtn');if(more)header.insertBefore(access,more);} // orden del teclado = orden visible
 const open=btn(tx('Vídeo','Video'),access);open.id='presentationVideo';
 const detail=el('span','',access,'presentation-video-detail');detail.id='presentationVideoAvailability';
 detail.setAttribute('role','status');open.setAttribute('aria-describedby',detail.id);
 // Corte 1 · B: se PROPONE Cinematográfico cuando el navegador confirma WebCodecs H.264; si la persona eligió otro modo
 // disponible, se respeta; «Por paradas» queda como alternativa.
 const selectedMode=()=>(((mode==='cine'||mode==='drone')&&cineOK)||(mode==='paradas'&&byStopsType))?mode:cineOK?'cine':byStopsType?'paradas':null;
 {const label=()=>{open.title=tx('Graba el recorrido de esta presentación para descargarlo','Record this presentation tour to download it','录制此展示路线以便下载');};label();document.addEventListener('rubik:languagechange',()=>queueMicrotask(label));}
 const dialog=el('dialog',undefined,document.body,'ai-render-dialog tour-video-dialog');dialog.id='tourVideoDialog';dialog.setAttribute('aria-labelledby','tourVideoTitle');
 open.setAttribute('aria-haspopup','dialog');open.setAttribute('aria-controls',dialog.id);
 function unavailable(){
  const {moving,story,walking,route,batch}=overlay.dataset;
  if(!Presentation.active||leaving)return tx('Preparando la presentación…','Preparing the presentation…','正在准备展示…');
  if(checking)return tx('Comprobando formatos de vídeo…','Checking video formats…','正在检查视频格式…');
  if(!selectedMode())return recorderError||filmError
   ?tx('No se pudieron comprobar los formatos. Vuelve a abrir la presentación o prueba en otro navegador.','Could not check the formats. Reopen the presentation or try another browser.','无法检查格式。请重新打开演示或尝试其他浏览器。')
   :tx('Este navegador no puede grabar el recorrido. Prueba en otro navegador.','This browser cannot record the tour. Try another browser.','此浏览器无法录制路线。请尝试其他浏览器。');
  if(previewController)return tx('Vista previa en curso. Pulsa Esc para detenerla.','Preview in progress. Press Esc to stop it.','正在预览。按 Esc 停止。');
  if(controller||Recorder?.busy||Film?.busy)return tx('Ya hay una grabación en curso.','A recording is already in progress.','已有录制正在进行。');
  if(walking==='true')return tx('Vuelve a la presentación para grabar.','Return to the presentation to record.','返回演示后可录制。');
  if(batch==='true')return tx('Espera a que termine el lote de imágenes.','Wait for the image batch to finish.','请等待批量图像处理完成。');
  if(route==='true')return tx('Espera a que termine el recorrido de la cámara.','Wait for the camera tour to finish.','请等待相机漫游完成。');
  if(story==='end')return tx('Pulsa «Continuar presentación» para grabar.','Choose “Continue presentation” to record.','选择“继续展示”后可录制。');
  if(story==='playing')return tx('Termina la historia o pulsa «Pausa» y elige una parada.','Finish the story or pause and choose a stop.','结束故事，或暂停后选择一个停留点。');
  if(story)return tx('Elige una parada o termina la historia para grabar.','Choose a stop or finish the story to record.','选择一个停留点或结束故事后可录制。');
  if(moving==='true')return tx('Espera a que la cámara se detenga.','Wait for the camera to stop.','请等待相机停止。');
  return '';
 }
 let lastPhase='';
 const emit=detail=>window.dispatchEvent(new CustomEvent('floorplan-tour-video-state',{detail}));
 function sync(){
  const slot=overlay.dataset.walking==='true'?walkBar:header;
  if(access.parentElement!==slot){
   const focused=document.activeElement===open;const more=slot===header&&header.querySelector('#presentationMoreBtn');if(more)header.insertBefore(access,more);else slot.append(access); /* en la cabecera, antes de «Más»: el orden del teclado es el que se ve (Capas, Vídeo, Más) */if(focused)open.focus({preventScroll:true});
  }
  const playingStory=overlay.dataset.story==='playing'&&slot===header;
  const focusTarget=document.activeElement;
  // MV-2 · la vista previa NO es una grabación: el botón pasa a «Detener vista previa» (activo, también táctil) y el
  // detalle dice que no se graba nada. Al detenerla vuelve el diálogo del vídeo; Render la detiene antes de abrirse.
  const previewing=!!previewController;
  const reason=previewing?'':unavailable();
  open.setAttribute('aria-disabled',String(!!reason));
  // Siempre a la vista en su sitio (cabecera del panel). Si aún no se puede grabar (historia en curso, cámara en
  // movimiento…) queda desactivado con el motivo al lado, en lugar de aparecer y desaparecer.
  open.hidden=false;void playingStory;
  if(playingStory)detail.tabIndex=0;
  else detail.removeAttribute('tabindex');
  // Estado visible del botón: bloqueado (con motivo), listo, grabando o vídeo listo. Nunca parece activo si no lo está.
  const busy=!previewing&&!!(controller||Recorder?.busy||Film?.busy),state=previewing?'viendo':busy?'grabando':reason?'bloqueado':result?'hecho':'listo';
  open.dataset.state=state;const label=busy?tx('Grabando vídeo…','Recording video…'):tx('Vídeo','Video');if(open.textContent!==label)open.textContent=label;
  const message=previewing?tx('Viendo el recorrido (vista previa): no se graba nada. Detenlo aquí o con Esc para grabar o preparar el render.','Watching the tour (preview): nothing is recorded. Stop it here or with Esc to record or prepare the render.','\u6b63\u5728\u9884\u89c8\u8def\u7ebf\uff1a\u4e0d\u4f1a\u5f55\u5236\u3002')
   :reason||(result?tx('Vídeo listo para revisar o descargar.','Video ready to review or download.','\u89c6\u9891\u5df2\u5c31\u7eea\uff0c\u53ef\u4ee5\u9884\u89c8\u6216\u4e0b\u8f7d\u3002'):'');
  if(detail.textContent!==message)detail.textContent=message;
  // La barra de la Presentación distingue a primera vista la vista previa de la grabación real (y su avance).
  const phase=previewing?'preview':busy?'recording':'';if(phase!==lastPhase){lastPhase=phase;emit({state:phase,fraction:phase?0:null,stop:null});}
  if(playingStory&&focusTarget===open)detail.focus({preventScroll:true});
  else if(!playingStory&&focusTarget===detail)open.focus({preventScroll:true});
 }
 async function checkFormats(){
  checking=true;recorderError=!Recorder;filmError=!Film;
  try{byStopsType=typeof HTMLCanvasElement.prototype.captureStream==='function'?(Recorder?.pickType()??null):null;}
  catch{byStopsType=null;recorderError=true;}
  sync();
  try{cineOK=!!(await Film?.disponible({reportErrors:true}));}catch{cineOK=false;filmError=true;}
  finally{checking=false;sync();}
 }
 new MutationObserver(sync).observe(overlay,{attributes:true,attributeFilter:['hidden','data-moving','data-story','data-walking','data-route','data-batch']});
 open.onclick=()=>{if(previewController){stopPreview();return;}if(dialog.open){sync();return;}
  // Bloqueado: no abre nada, pero lo dice (el motivo destaca un momento junto al botón).
  if(unavailable()){sync();detail.classList.remove('is-flash');void detail.offsetWidth;detail.classList.add('is-flash');return;}returnFocus=open;draw();dialog.showModal();dialog.querySelector('#tourVideoDownload,#tourVideoGo')?.focus();};
 dialog.addEventListener('cancel',e=>{if(controller){e.preventDefault();controller.abort();}});
 dialog.addEventListener('close',()=>{if(!leaving&&!handing)returnFocus?.focus?.({preventScroll:true});handing=false;sync();});
 window.addEventListener('floorplan-presentation-started',()=>{
  leaving=false;clear();sync();if(!checking&&(recorderError||filmError))checkFormats();
 });
 checkFormats();
 function begin(action){
  if(operation)return;
  const next=action();operation=next;
  const settled=()=>{if(operation===next)operation=null;sync();};
  next.then(settled,settled);
 }

 function draw(state=result?'done':'intro',message=''){
  dialog.replaceChildren();const head=el('div',undefined,dialog,'ai-render-head');const h=el('h2',tx('Vídeo del recorrido','Tour video','路线视频'),head);h.id='tourVideoTitle';
  const close=btn(tx('Cerrar','Close','关闭'),head);close.id='tourVideoClose';close.disabled=state==='recording';close.onclick=()=>dialog.close();
  const plan=window.FloorPlanPresentation.plan,stops=plan?.stops.length||0,type=byStopsType||'';
  const note=el('p',undefined,dialog,'ai-render-note');note.id='tourVideoNote';
  note.textContent=tx(`Se graba la vista 3D de las ${stops} paradas de esta presentación, unos ${Math.round(stops*HOLD_MS/1000)} s más los desplazamientos. Sin paneles, cursor ni editor. El vídeo se queda en este equipo: nada se envía.`,`The 3D view of the ${stops} stops of this presentation is recorded, about ${Math.round(stops*HOLD_MS/1000)} s plus the moves. No panels, cursor or editor. The video stays on this device: nothing is sent.`,`录制此展示 ${stops} 个停留点的三维视图，约 ${Math.round(stops*HOLD_MS/1000)} 秒加移动时间。不含面板、光标或编辑器。视频保留在本设备，不会发送。`);
  const format=el('p',undefined,dialog,'tour-video-format');format.id='tourVideoFormat';
  format.textContent=type.startsWith('video/mp4')?tx('Formato: MP4 (H.264), se abre en cualquier móvil u ordenador.','Format: MP4 (H.264), plays on any phone or computer.','格式：MP4 (H.264)，任何手机或电脑均可播放。'):tx('Formato: WebM. Este navegador no puede crear MP4. WebM se abre en Chrome, Edge, Firefox y Android; en iPhone o Safari antiguos, y en algunas apps de mensajería, puede no reproducirse: conviértelo a MP4 antes de enviarlo si es tu caso.','Format: WebM. This browser cannot create MP4. WebM plays in Chrome, Edge, Firefox and Android; on older iPhone or Safari, and in some messaging apps, it may not play: convert it to MP4 before sending if that is your case.','格式：WebM。此浏览器无法生成 MP4。WebM 可在 Chrome、Edge、Firefox 和 Android 播放；旧版 iPhone/Safari 及部分通讯应用可能无法播放。');
  if(!type.startsWith('video/mp4'))format.classList.add('is-warning');
  // Cinematográfico: la nota y el formato describen ESE vídeo (no la estimación ni el formato de «Por paradas»).
  if(Film&&cineOK&&selectedMode()==='cine'){note.textContent=tx(`Se exporta la vista 3D de las ${stops} paradas con el guion cinematográfico: escena de entrada, pausa en cada estancia y traslados. La duración depende de las estancias elegidas y se indica al terminar. Sin paneles, cursor ni editor. El vídeo se queda en este equipo: nada se envía.`,`The 3D view of the ${stops} stops is exported with the cinematic script: opening scene, a pause in each room and moves. The length depends on the rooms chosen and is shown when it finishes. No panels, cursor or editor. The video stays on this device: nothing is sent.`,`按电影式脚本导出 ${stops} 个停留点的三维视图：开场、每个房间停留与过渡。时长取决于所选房间，完成后显示。不含面板、光标或编辑器。视频保留在本设备，不会发送。`);
   format.textContent=tx('Formato: MP4 (H.264) · 1280×720 · 30 fps.','Format: MP4 (H.264) · 1280×720 · 30 fps.','格式：MP4 (H.264) · 1280×720 · 30 fps。');format.classList.remove('is-warning');}
  if(selectedMode()==='drone'){
   note.textContent=tx('Vuelo exterior de 54 s alrededor de la vivienda. Usa la escena actual de RUBIK.','54-second aerial flight around the home using the active RUBIK scene.','围绕住宅航拍 54 秒，使用当前 RUBIK 场景。');
   format.textContent=tx('Formato: MP4 (H.264) · 1280×720 · 30 fps.','Format: MP4 (H.264) · 1280×720 · 30 fps.','格式：MP4 (H.264) · 1280×720 · 30 fps。');
   format.classList.remove('is-warning');
  }
  if(Film&&state!=='recording'){const modo=el('fieldset',undefined,dialog,'tour-video-mode');modo.id='tourVideoMode';el('legend',tx('Tipo de recorrido','Tour type','路线类型'),modo);
   const opc=(v,t,d,ok,reason)=>{const l=el('label',undefined,modo,'tour-video-mode-opt');const r=el('input',undefined,l);r.type='radio';r.name='tourVideoMode';r.value=v;r.disabled=!ok;r.checked=selectedMode()===v&&ok;r.onchange=()=>{mode=v;draw(state==='done'?'done':'intro');dialog.querySelector('input[name=tourVideoMode][value='+v+']')?.focus();};
    const s=el('span',undefined,l);el('b',t,s);el('small',ok?d:reason,s);};
   opc('cine',tx('Cinematográfico','Cinematic','电影式'),tx('Recorrido continuo: del plano a la vivienda, entrada en las estancias con traslados suaves y cortes declarados. Se exporta fotograma a fotograma a 30 fps según el guion: la duración no depende de la velocidad del equipo.','Continuous tour: from plan to home, into the rooms with smooth moves and declared cuts. Exported frame by frame at 30 fps from the script: the length does not depend on the device speed.','连续路线：从平面到住宅，平滑过渡与明确剪切。按脚本以 30 fps 逐帧导出：时长不取决于设备速度。'),cineOK,
    filmError?tx('No se pudo comprobar H.264. Usa Por paradas o vuelve a abrir la presentación.','Could not check H.264. Use By stops or reopen the presentation.','无法检查 H.264。请使用按停留点或重新打开演示。'):
    tx('Este navegador necesita WebCodecs H.264 para exportar en modo cinematográfico.','This browser needs H.264 WebCodecs to export in cinematic mode.','此浏览器需要 H.264 WebCodecs 才能导出电影式路线。'));
   opc('drone',tx('Vuelo de dron','Drone flight','无人机航拍'),tx('Vista exterior helicoidal de la vivienda.','Helical exterior view of the home.','住宅外观螺旋航拍。'),cineOK,
    tx('La exportación requiere WebCodecs H.264.','Export requires H.264 WebCodecs.','导出需要 H.264 WebCodecs。'));
   opc('paradas',tx('Por paradas','By stops','按停留点'),tx('Graba en tiempo real cada parada con una pausa (la grabación de siempre).','Records each stop in real time with a pause (the usual recording).','实时录制每个停留点（原有录制）。'),!!type,
     recorderError?tx('No se pudo comprobar la grabación en tiempo real. Usa Cinematográfico.','Could not check real-time recording. Use Cinematic.','无法检查实时录制。请选择电影式。'):
     tx('Este navegador no ofrece grabación en tiempo real. Usa Cinematográfico.','This browser cannot record in real time. Use Cinematic.','此浏览器不支持实时录制。请选择电影式。'));
   // Ferrow A · la apertura opcional. Siempre visible bajo Cinematográfico; si no se puede grabar, dice por qué.
   if(selectedMode()==='cine'||!cineOK){
    const motivo=cineOK?Film.maquetaMotivo():tx('La apertura se exporta en Cinematográfico, que en este navegador necesita WebCodecs H.264.','The opening is exported in Cinematic mode, which needs H.264 WebCodecs in this browser.','片头以电影式导出，此浏览器需要 H.264 WebCodecs。');
    const l=el('label',undefined,modo,'tour-video-mode-opt');
    const option=el('input',undefined,l);option.id='tourVideoMaqueta';option.type='checkbox';option.disabled=!!motivo;option.checked=!motivo&&maqueta;
    option.onchange=()=>{maqueta=option.checked;};
    const label=el('span',undefined,l);
    el('b',tx('Apertura: de los dibujos a la maqueta','Opening: from drawings to model','片头：从图纸到模型'),label);
    const note=el('small',motivo||tx('Planta, alzado visual y sección del proyecto aparecen antes del recorrido.','See the project plan, visual elevation and section before the tour.','漫游前显示项目平面、立面和剖面。'),label);note.id='tourVideoMaquetaNota';
    if(motivo)option.setAttribute('aria-describedby',note.id);
    ejemploApertura(modo,!!motivo);
   }
   if(['cine','drone'].includes(selectedMode())&&state!=='done'){const ver=btn(tx('Ver antes el recorrido (no graba)','Preview the tour first (does not record)','\u5148\u9884\u89c8\u8def\u7ebf\uff08\u4e0d\u5f55\u5236\uff09'),modo,'btn');ver.id='tourVideoWatch';
    ver.onclick=()=>begin(async()=>{if(unavailable())return;dialog.close();previewController=new AbortController();previewReopen=true;let ended;previewDone=new Promise(r=>{ended=r;});sync();let problem='';
     try{await Film.previsualizar({signal:previewController.signal,drone:selectedMode()==='drone',maqueta:selectedMode()==='cine'&&maqueta&&!Film.maquetaMotivo(),onProgress:(k,l,stop)=>{if(previewController)emit({state:'preview',fraction:k,stop:stop||null});}});}
     catch(e){if(e?.name!=='AbortError')problem=e.message;}
     finally{previewController=null;sync();ended();}
     if(leaving||!Presentation.active||!previewReopen)return;
     returnFocus=open;draw('intro',problem);dialog.showModal();dialog.querySelector('#tourVideoGo')?.focus();});}}
  const status=el('p',message,dialog,'ai-render-status');status.id='tourVideoStatus';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  // Actions go after the preview: first the video and what it is, then what to do with it.
  const actions=el('div',undefined,undefined,'tour-video-actions');
  if(state==='recording'){
   status.textContent=message||tx('Grabando… no cambies de pestaña hasta que termine.','Recording… do not switch tabs until it finishes.','正在录制…完成前请勿切换标签页。');
   dialog.append(actions);const cancel=btn(tx('Cancelar grabación','Cancel recording','取消录制'),actions);cancel.id='tourVideoCancel';cancel.onclick=()=>controller?.abort();return;
  }
  if(state==='done'&&result){
   const video=el('video',undefined,dialog,'tour-video-preview');video.id='tourVideoPreview';video.controls=true;video.playsInline=true;video.muted=true;video.src=url;
   video.setAttribute('aria-label',tx('Vista previa del vídeo del recorrido','Tour video preview','路线视频预览'));
   const meta=el('p',`${result.extension.toUpperCase()} · ${result.width}×${result.height} · ${seconds(result.durationMs)} · ${result.drone?tx('Vuelo de dron','Drone flight','无人机航拍'):result.stops+' '+tx('paradas','stops','个停留点')} · ${sizeText(result.blob.size)}`,dialog,'tour-video-meta');meta.id='tourVideoMeta';
   if(!status.textContent)status.textContent=tx('Revisa el vídeo antes de descargarlo: es exactamente el archivo que se descarga.','Check the video before downloading it: it is exactly the file that is downloaded.','下载前请检查视频：它就是将要下载的文件。');
     if(result.blob.size>window.FloorPlanShareLink?.videoLimitBytes){
      el('p',tx('Puedes descargar este vídeo. Supera los 4 MB del enlace de cliente. Para incluirlo, graba un recorrido con menos estancias.','You can download this video. It exceeds the 4 MB client link limit. To include it, record a tour with fewer rooms.','可以下载此视频。它超过客户链接的 4 MB 限制。如需包含视频，请录制房间较少的路线。'),dialog,'tour-video-meta');
     }
   chapterList(dialog,video,result,meta);
   if(!current()){const st=el('p',tx('Este vídeo es de otra revisión del proyecto: vuelve a grabarlo para entregarlo con los cambios.','This video belongs to another revision of the project: record it again to deliver it with the changes.','此视频属于项目的另一个版本：请重新录制以交付最新内容。'),dialog,'tour-video-stale');st.id='tourVideoStale';st.setAttribute('role','status');}
   const dl=btn(tx('Descargar vídeo','Download video','下载视频'),actions,'btn primary');dl.id='tourVideoDownload';dl.onclick=download;
   // Corte 2 · una sola acción de preparación: la vista del capítulo activo, congelada al pulsar, se abre en Render.
   if(window.RubikRenderFlow){const pr=btn('',actions,'btn');pr.id='tourVideoPrepare';const label=()=>{const c=activeChapter(video),room=c&&chapterStop(c)?.kind==='room';
     const t=room?tx('Preparar entrega de esta estancia','Prepare delivery of this room','准备此房间的交付'):tx('Preparar entrega de esta vista','Prepare delivery of this view','准备此视图的交付');if(pr.textContent!==t)pr.textContent=t;};
    label();video.addEventListener('timeupdate',label);video.addEventListener('seeked',label);pr.onclick=()=>prepareChapter(video);}
  }
  dialog.append(actions);
  const go=btn(state==='done'?tx('Grabar de nuevo','Record again','重新录制'):tx('Grabar recorrido','Record tour','录制路线'),actions,state==='done'?'btn':'btn primary');go.id='tourVideoGo';go.onclick=()=>begin(record);
 }
 async function record(){
  const reason=unavailable();if(reason){draw(result?'done':'intro',reason);return;}
  const drone=selectedMode()==='drone';
  const cine=(drone||selectedMode()==='cine')&&cineOK;
  const opening=cine&&!drone&&maqueta&&!Film.maquetaMotivo();
  controller=new AbortController();
  draw('recording',cine?tx('Preparando la exportación…','Preparing the export…','正在准备导出…'):'');
  // Mientras se graba, el diálogo deja de ser modal y se pliega en una tarjeta pequeña bajo la cabecera (avance y
  // «Cancelar grabación»): la vivienda sigue a la vista; la barra inferior muestra «Grabando vídeo…» con su avance.
  dialog.classList.add('is-recording');if(dialog.open){handing=true;dialog.close();}dialog.show();sync();
  dialog.querySelector('#tourVideoCancel')?.focus();
  const unfold=()=>{if(!dialog.classList.contains('is-recording'))return;dialog.classList.remove('is-recording');if(dialog.open){handing=true;dialog.close();}if(!leaving)dialog.showModal();};
  const avance=(k,l,stop)=>{emit({state:'recording',fraction:k,stop:stop||null});const s=dialog.querySelector('#tourVideoStatus');if(s)s.textContent=(p=>tx(`Exportando ${p} %`,`Exporting ${p} %`,`\u6b63\u5728\u5bfc\u51fa ${p} %`))(k<.01?(k*100).toFixed(1):Math.round(k*100))+(l?' · '+l:'');};
   try{const r=cine?await Film.exportar({signal:controller.signal,onProgress:avance,drone,maqueta:opening,maxBytes:window.FloorPlanShareLink?.videoLimitBytes}):await Recorder.record({holdMs:HOLD_MS,signal:controller.signal});
   if(leaving)return;
   if(!r.blob.size)throw Error(tx('El navegador no generó ningún fotograma. Vuelve a intentarlo.','The browser produced no frames. Try again.','浏览器未生成任何帧，请重试。'));
   clear();result=Object.assign(r,{entryId:app.entryId,revision:window.FloorPlanGuide?.revision?.(app.project)??null})/* §8.2: el vídeo sabe de qué entrada y revisión es */;url=URL.createObjectURL(r.blob);controller=null;draw('done');unfold();dialog.querySelector('#tourVideoDownload')?.focus();}
  catch(error){const aborted=error?.name==='AbortError';controller=null;if(!leaving){unfold();draw(result?'done':'intro',aborted?tx('Grabación cancelada. No se ha guardado nada.','Recording cancelled. Nothing was kept.','录制已取消，未保留任何内容。'):error.message);dialog.querySelector('#tourVideoGo')?.focus();}}
  finally{controller=null;if(leaving)dialog.classList.remove('is-recording');sync();}
 }
 (()=>{const st=document.createElement('style');st.textContent=`
  .presentation-video-access{display:flex;align-items:center;gap:8px;min-width:0;min-height:44px;flex:1 1 100%}
  .presentation-video-access #presentationVideo{min-height:44px;flex:none;white-space:nowrap;border:1px solid var(--line)}
  .presentation-video-access #presentationVideo[hidden]{display:none}
  #presentationVideo[aria-disabled=true]{cursor:not-allowed;color:var(--ink-muted)}
  #presentationVideo{display:inline-flex;align-items:center;gap:8px;font-weight:600}
  #presentationVideo::before{content:'';width:10px;height:10px;border-radius:50%;flex:none;background:#c7c2c4}
  #presentationVideo[data-state=listo]{border-color:#1F5A66!important;color:#1F5A66;background:#fff}
  #presentationVideo[data-state=listo]::before{background:#c0392b}
  #presentationVideo[data-state=bloqueado]{border-style:dashed!important;background:#f4f2f3;opacity:.8}
  #presentationVideo[data-state=viendo]{background:#fff!important;border-color:#1F5A66!important;color:#1F5A66!important;box-shadow:inset 0 0 0 1px #1F5A66}
  #presentationVideo[data-state=viendo]::before{background:#1F5A66;border-radius:2px}
  #presentationVideo[data-state=grabando]{background:#783B4B!important;border-color:#783B4B!important;color:#fff!important}
  #presentationVideo[data-state=grabando]::before{background:#fff;animation:recPulse 1s ease-in-out infinite}
  #presentationVideo[data-state=hecho]::before{content:'✓';width:auto;height:auto;background:none;color:#2f6e4a;font-size:14px}
  @keyframes recPulse{50%{opacity:.25}}
  #tourVideoDialog.is-recording{position:fixed;inset:calc(var(--pres-head,60px) + 8px) max(12px,env(safe-area-inset-right)) auto auto;margin:0;width:min(340px,calc(100vw - 24px));max-height:none;padding:10px 12px;z-index:30;box-shadow:0 10px 30px rgb(43 40 36 / .18)}
  #tourVideoDialog.is-recording :is(#tourVideoNote,#tourVideoFormat,#tourVideoClose){display:none}
  #tourVideoDialog.is-recording .ai-render-head h2{font-size:14px;margin:0}
  #tourVideoDialog.is-recording #tourVideoStatus{margin:6px 0}
  @media (prefers-reduced-motion:reduce){#presentationVideo[data-state=grabando]::before{animation:none}}
  .presentation-video-detail.is-flash{color:#783B4B;font-weight:600;animation:recFlash 1.2s ease-out}
  @keyframes recFlash{0%{background:#F4E8EC}100%{background:transparent}}
  :is(#presentationVideo,.presentation-video-detail):focus-visible{outline:2px solid var(--focus);outline-offset:2px}
  .presentation-video-detail{font-size:12px;line-height:1.25;color:var(--ink-muted);overflow-wrap:anywhere}
  .tour-video-mode{border:0;padding:0;margin:8px 0;display:grid;gap:6px}.tour-video-mode legend{font-weight:700;margin-bottom:4px}
  .tour-video-mode-opt{display:flex;gap:8px;align-items:flex-start;padding:8px;border:1px solid rgba(0,0,0,.12);border-radius:10px;cursor:pointer;min-height:44px}
  .tour-video-mode-opt input{width:20px;height:20px;margin-top:2px}.tour-video-mode-opt span{display:flex;flex-direction:column}
  .tour-video-mode-opt small{opacity:.8}
  .tour-video-example{margin:0 0 2px;border:1px dashed rgba(0,0,0,.18);border-radius:10px;padding:6px 8px}.tour-video-example summary{cursor:pointer;min-height:32px;display:flex;align-items:center;font-weight:600;font-size:13px}
  .tour-video-example-strip{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:6px}.tour-video-example-strip figure{margin:0}.tour-video-example-strip img{display:block;width:100%;height:auto;border-radius:6px;border:1px solid rgba(0,0,0,.1);background:#efede8}
  .tour-video-example-strip figcaption{font-size:11.5px;line-height:1.25;margin-top:3px;color:var(--ink-muted,#5a5356)}.tour-video-example-note{margin:6px 0 0;font-size:12.5px}.tour-video-mode .btn{justify-self:start;min-height:44px}
  .tour-video-chapters ol{list-style:none;margin:8px 0;padding:0;display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x proximity}
  .tour-video-chapters li{flex:none;scroll-snap-align:start}
  .tour-video-chapter{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:6px 12px;border:1px solid var(--line,#c9c4c6);border-radius:999px;background:#fff;font:600 13px/1.2 inherit;cursor:pointer;white-space:nowrap}
  .tour-video-chapter-time{font-variant-numeric:tabular-nums;font-size:12px;padding:2px 6px;border-radius:999px;background:#f1eef0;color:#5a5356}
  .tour-video-chapter[aria-current=true]{border-color:#783B4B;box-shadow:inset 0 0 0 1px #783B4B;color:#783B4B}
  .tour-video-chapter:focus-visible{outline:2px solid var(--focus,#1F5A66);outline-offset:2px}
  .tour-video-stale{margin:6px 0;padding:8px 10px;border-left:4px solid #b07a1c;background:#fff4d6;color:#4a3a12;font-size:13px}
 `;document.head.append(st);})();
 /** Lista de capítulos (botones): nombre y tiempo; el activo sigue a la reproducción; pulsar salta (también atrás).
  *  Teclado: Tab entre capítulos, Enter/Espacio para saltar, ← → para el anterior/siguiente. Táctil: 44 px. */
 function chapterList(parent,video,r,after){
  const list=chapters(r);if(!list.length)return null;
  const nav=el('nav',undefined,undefined,'tour-video-chapters');nav.id='tourVideoChapters';nav.setAttribute('aria-label',tx('Capítulos del vídeo','Video chapters','视频章节'));
  after?after.after(nav):parent.append(nav);const ol=el('ol',undefined,nav);
  const buttons=list.map((c,i)=>{const li=el('li',undefined,ol);const b=btn('',li,'tour-video-chapter');b.id='tourVideoChapter-'+i;b.dataset.atMs=c.atMs;
   el('span',clock(c.atMs),b,'tour-video-chapter-time');el('span',c.label,b,'tour-video-chapter-label');
   b.setAttribute('aria-label',c.label+' · '+clock(c.atMs));
   b.onclick=()=>{video.currentTime=c.atMs/1000;mark();};
   b.onkeydown=e=>{const k=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!k)return;e.preventDefault();buttons[Math.max(0,Math.min(buttons.length-1,i+k))].focus();};return b;});
  function mark(){const t=video.currentTime*1000;let a=0;list.forEach((c,i)=>{if(t+1>=c.atMs)a=i;});
   buttons.forEach((b,i)=>{b.setAttribute('aria-current',i===a?'true':'false');});nav.dataset.active=String(a);}
  video.addEventListener('timeupdate',mark);video.addEventListener('seeked',mark);mark();return nav;}
 function activeChapter(video){const list=chapters(result);if(!list.length||!video)return null;const t=video.currentTime*1000;let a=list[0];for(const c of list)if(t+1>=c.atMs)a=c;return a;}
 // Parada verificable del capítulo: la del plan de la Presentación activa y del MISMO vídeo vigente (entrada y revisión).
 // «apertura» (Del plano a la vivienda, o De los dibujos a la maqueta) es la vista general.
 function chapterStop(c){const plan=window.FloorPlanPresentation?.plan;if(!c||!plan||!current())return null;
  if(c.stop==='apertura')return plan.stops.find(s=>s.kind==='overview')||null;return plan.stops.find(s=>s.id===c.stop)||null;}
 function prepareChapter(video){
  if(!result||!window.RubikRenderFlow)return;const c=activeChapter(video),stop=chapterStop(c),at=video.currentTime;video.pause();
  const note=stop?'':tx('Este tramo del vídeo no tiene una vista asociada que se pueda comprobar (o el vídeo es de otra revisión): elige una vista.','This part of the video has no view that can be verified (or the video is from another revision): choose a view.','此视频片段没有可验证的视图：请选择视图。');
  handing=true;dialog.close();
  RubikRenderFlow.open({origin:'video',stopId:stop?.id||null,note,returnFocus:{focus(){}},onReturn:()=>{
   // Vuelta al reproductor en el MISMO punto del vídeo, con el foco en la acción.
   if(!result||!url){sync();open.focus({preventScroll:true});return;}
   returnFocus=open;draw('done');dialog.showModal();const v=dialog.querySelector('#tourVideoPreview'),seek=()=>{v.currentTime=at;};
   if(v){v.readyState>=1?seek():v.addEventListener('loadedmetadata',seek,{once:true});}dialog.querySelector('#tourVideoPrepare')?.focus({preventScroll:true});}});}
 function download(){if(!result)return;const a=document.createElement('a');a.href=url;a.download=filename(result);document.body.append(a);a.click();a.remove();}
 /** MV-2 · fotogramas reales de «De los dibujos a la maqueta» (proyecto de ejemplo de una planta). En un edificio se
  *  abre solo: muestra la apertura que no puede usar y deja claro cuál sí usa. */
 function ejemploApertura(parent,edificio){
  const lang=typeof LANG==='string'&&LANG==='en'?'en':'es',d=el('details',undefined,parent,'tour-video-example');d.id='tourVideoMaquetaEjemplo';d.open=edificio;
  el('summary',edificio?tx('Ejemplo de «De los dibujos a la maqueta» (proyecto de una planta)','Example of “From drawings to model” (single-level project)','\u793a\u4f8b'):tx('Ver un ejemplo de la apertura','See an example of the opening','\u793a\u4f8b'),d);
  const strip=el('div',undefined,d,'tour-video-example-strip');
  [tx('Planta, alzado y sección','Plan, elevation and section','1'),tx('Los dibujos se pliegan','The drawings fold','2'),tx('La maqueta','The model','3')].forEach((cap,i)=>{const f=el('figure',undefined,strip);const im=el('img',undefined,f);im.src=`assets/presentation/apertura-maqueta-${lang}-${i+1}.jpg`;im.alt=cap;im.width=480;im.height=270;im.loading='lazy';im.decoding='async';el('figcaption',(i+1)+' · '+cap,f);});
  if(edificio)el('p',tx('En este proyecto el vídeo usa «Del plano a la vivienda»: la planta que presentas se levanta desde su plano. La apertura del ejemplo necesita una sola planta.','In this project the video uses “From plan to home”: the level you present rises from its plan. The example opening needs a single level.','\u6b64\u9879\u76ee\u4f7f\u7528\u201c\u4ece\u5e73\u9762\u56fe\u5230\u4f4f\u5b85\u201d\u3002'),d,'tour-video-example-note').id='tourVideoAperturaUsada';
  return d;}
 function stopPreview({reopen=true}={}){if(!previewController)return Promise.resolve(false);previewReopen=reopen;const done=previewDone;previewController.abort();return (done||Promise.resolve()).then(()=>true);}
 function leavePresentation(){
  leaving=true;previewController?.abort();controller?.abort();
  if(dialog.open)dialog.close();
  sync();return operation;
 }
 window.addEventListener('floorplan-project-switched',()=>{leavePresentation();clear();});
 window.FloorPlanTourVideo={open:()=>open.click(),get result(){return result;},get current(){return current()?result:null;},chapters:()=>chapters(result),identity,filename:()=>result?filename(result):null,
  cancelPreview(){if(!previewController)return false;previewController.abort();return true;},leavePresentation,
  /** Cancela la grabación en curso (Esc en la Presentación). */
  cancelRecording(){if(!controller)return false;controller.abort();return true;},
  get recording(){return !!controller;},
  get previewing(){return !!previewController;},
  /** Detiene la vista previa y espera a que la vista vuelva. reopen:false no reabre el diálogo (Render toma el relevo). */
  stopPreview(opts){return stopPreview(opts);}};
})();
