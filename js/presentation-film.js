/* SIMULATOR B · Recorrido cinematográfico de la presentación (navegador).
 *
 * Convierte la presentación activa («Presentar mi vivienda») en un GUION POR TIEMPO (RubikFilmPlan) y lo reproduce o
 * lo exporta fotograma a fotograma. No crea motor, escena ni grabador:
 *  - poses, cortes de muros y encuadres de cada parada: View3D.presentationGo/presentationViewState (los de RUBIK);
 *  - escenas: las narrativas de RUBIK (presentationStoryBegin/Apply/End), con su propia duración (info.playMs);
 *  - traslados entre paradas: RubikFilmPlan (contrato de suavidad medido en RUBIK); si un traslado suave no cabe en el
 *    contrato, se convierte en un CORTE declarado (nunca un barrido brusco);
 *  - vídeo: WebCodecs H.264 fotograma a fotograma + FloorPlanConstructionMp4 (el muxer de RUBIK, el mismo del vídeo de
 *    la Evolución): el número de fotogramas y la duración del archivo salen del guion (no de la velocidad del equipo).
 * La vista previa y la exportación usan el MISMO aplicador de fotogramas: lo que se ve es lo que se exporta.
 * Al terminar o cancelar: fin de la narrativa y restauración EXACTA de la vista anterior; el proyecto no se toca.
 * prefers-reduced-motion: escenas en su estado final y traslados como cortes (la regla de RUBIK).
 * Resiliencia: cada operación corre en UNA sesión exclusiva (sesion()) que registra la limpieza de cada recurso en
 * cuanto lo toma (narrativa, vista, capas, codificador) y la deshace SIEMPRE, en orden inverso, también si falla la
 * planificación o la inicialización. Un fallo nunca deja el módulo ocupado: se puede volver a intentar sin recargar.
 */
(function(){
 'use strict';
 const FP=window.RubikFilmPlan,MQ=window.RubikMotionQuality;if(!FP||!MQ)return;
 const tx=(es,en,zh)=>({es,en,zh})[typeof LANG==='string'?LANG:'es']||es;
 const reduce=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const abortError=()=>new DOMException(tx('Grabación cancelada','Recording cancelled','录制已取消'),'AbortError');
 const H264=['avc1.42001f','avc1.4d001f','avc1.640028'];
 let busy=false;
 // Duraciones por plano (s). Pausas suficientes para leer cada estancia sin alargar el vídeo.
 const HOLD={overview:1.6,room:2.2,final:2.4};

 const nombre=(stop)=>{const app=window.FloorPlanApp,room=stop.roomId&&app?.project?.rooms?.find(r=>r.id===stop.roomId);
  try{if(room&&typeof roomDisplay==='function')return roomDisplay(room);}catch{}return stop.label||'';};
 /** Paradas, vistas exactas y poses con la autoridad de RUBIK. Restaura la vista que había. */
 function leerParadas(){
  const P=window.FloorPlanPresentation,Vw=window.View3D;if(!P?.active||!P.plan)throw Error(tx('Inicia una presentación antes.','Start a presentation first.','请先开始展示。'));
  const initial=Vw.presentationViewState(),stops=[],views={};
  try{for(const s of P.plan.stops){if(!s.bounds)continue;Vw.presentationGo(s,true);views[s.id]=Vw.presentationViewState();stops.push({id:s.id,kind:s.kind,roomId:s.roomId||null,levelId:s.levelId??null,label:nombre(s)});}}
  finally{Vw.presentationRestoreView(initial);}
  const poses=Object.fromEntries(Object.entries(views).map(([id,v])=>[id,{position:v.pose.position,target:v.pose.target,fov:v.pose.fov}]));
  return {stops,views,poses,initial};}
 /** Duración real de cada narrativa (la que usa el reproductor de la presentación). */
 function duracionEscena(stop,from,narrative){const P=window.FloorPlanPresentation,Vw=window.View3D,st=id=>P.plan.stops.find(x=>x.id===id),saved=Vw.presentationViewState();
  try{const info=Vw.presentationStoryBegin(st(stop),from?{fromStop:st(from)}:{},narrative);return (info?.playMs||window.FloorPlanPresentationStory.SCENE_MS[narrative])/1000;}
  finally{try{Vw.presentationStoryEnd({keepPose:true});}catch{}Vw.presentationRestoreView(saved);}}
 /** Guion: vista general (del plano a la vivienda) → bajada a la primera estancia → traslados suaves por las demás →
  *  vuelta a la vista general. Un cambio de planta, o un traslado que no cabe en el contrato, es un corte declarado. */
 function guion(stops,{reducedMotion=reduce(),maqueta=false}={}){
  const ov=stops.find(s=>s.kind==='overview')||stops[0],rooms=stops.filter(s=>s.kind==='room');
  const t=(es,en,zh)=>tx(es,en,zh),shots=[];
  if(ov.kind==='overview'){shots.push({kind:'scene',narrative:'plan-reveal',stop:ov.id,label:maqueta?t('De los dibujos a la maqueta','From drawings to model','从图纸到模型'):t('Del plano a la vivienda','From plan to home','从平面到住宅')});}
  else shots.push({kind:'cut',to:ov.id,label:ov.label});
  shots.push({kind:'hold',seconds:HOLD.overview,stop:ov.id,label:t('Vista general','Overview','总览')});
  rooms.forEach((r,i)=>{
   if(i===0&&ov.kind==='overview'&&(r.levelId??null)===(ov.levelId??null))shots.push({kind:'scene',narrative:'room-descent',stop:r.id,from:ov.id,label:t('Entrar en ','Into ','进入 ')+r.label});
   else{const prev=i===0?ov:rooms[i-1];shots.push({kind:(prev.levelId??null)===(r.levelId??null)?'move':'cut',to:r.id,label:r.label});}
   shots.push({kind:'hold',seconds:HOLD.room,stop:r.id,label:r.label});});
  if(rooms.length)shots.push({kind:'move',to:ov.id,label:t('Vista general','Overview','总览')},{kind:'hold',seconds:HOLD.final,stop:ov.id,label:t('Vista general','Overview','总览')});
  return shots;}
 /** Plan por tiempo con las duraciones reales y la regla de contrato (traslado imposible de suavizar → corte). */
 function planificar({reducedMotion=reduce(),maqueta=false}={}){
  const P=leerParadas();let shots=guion(P.stops,{reducedMotion,maqueta});let anchor=null;
  shots=shots.map(s=>{if(s.kind==='scene'){const r={...s,seconds:duracionEscena(s.stop,s.narrative==='plan-reveal'?null:(s.from||anchor),s.narrative)};anchor=s.stop;return r;}if(s.to)anchor=s.to;return s;});
  for(let intento=0;intento<shots.length;intento++){
   try{return {plan:FP.create(shots,{poses:P.poses,reducedMotion,move:{limits:MQ.RUBIK_LIMITS}}),shots,...P};}
   catch(e){const m=/shots\[(\d+)\]/.exec(e.message||'');if(e.code!=='CONTRACT'||!m)throw e;shots=shots.map((s,i)=>i===+m[1]?{...s,kind:'cut'}:s);}}
  throw Error('RubikFilmPlan: guion no resoluble');}
 // ---------------------------------------------------------------- aplicador ÚNICO (vista previa y exportación)
 function aplicador(views){const F={scene:null,move:null,hold:null};const Vw=window.View3D,P=window.FloorPlanPresentation,stop=id=>P.plan.stops.find(x=>x.id===id);
  const aplicar=(plan,t)=>{const a=plan.at(t),s=a.shot;
   if(a.kind==='scene'){if(F.scene!==a.index){Vw.presentationStoryBegin(stop(s.stop),s.from?{fromStop:stop(s.from)}:{},s.narrative);F.scene=a.index;F.move=F.hold=null;}Vw.presentationStoryApply(a.p);}
   else{if(F.scene!==null){Vw.presentationStoryEnd({keepPose:true});F.scene=null;}
    if(a.kind==='move'){if(F.move!==a.index){Vw.presentationRestoreView(views[s.to]);F.move=a.index;F.hold=null;}Vw.presentationRestorePose(plan.poseAt(t));}
    else{const id=s.stop||s.to;if(F.hold!==a.index&&id){Vw.presentationRestoreView(views[id]);}F.hold=a.index;F.move=null;}}
   Vw.requestFrame?.();return a;};
  const cerrar=initial=>{if(F.scene!==null){try{Vw.presentationStoryEnd({keepPose:true});}catch{}F.scene=null;}try{Vw.presentationRestoreView(initial);}catch{}Vw.requestFrame?.();};
  return {aplicar,cerrar};}
 const dosFotogramas=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 const unFotograma=()=>new Promise(r=>requestAnimationFrame(r));
 // Capture the three readings once with the model's existing camera and cuts. The compositor never owns geometry.
 function maquetaSpec(){
  const app=window.FloorPlanApp,stop=window.FloorPlanPresentation?.plan?.stops?.find(s=>s.kind==='overview');
  if(!stop?.bounds||!app?.project||!app.geometry||app.levelContext)return null;
  const section=window.FloorPlanPresentationSection?.derive({project:app.project,geometry:app.geometry});
  const elevation=window.FloorPlanPresentationElevation?.derive({levels:[{levelId:null,project:app.project,geometry:app.geometry}],
   northOffsetDeg:app.project.site?.northOffsetDeg});
  const candidate=elevation?.candidates.find(c=>c.id===elevation.defaultId);
  return section?.supported&&candidate?{stop,elevation:{candidate,envelope:elevation.envelope}}:null;
 }
 async function capturarLaminas(spec,signal){
  const V=window.View3D,source=document.querySelector('#view3d canvas'),saved=V.presentationViewState(),story=window.FloorPlanPresentationStory;
  if(!source)throw Error(tx('Vista 3D no disponible.','3D view not available.','三维视图不可用。'));
  const cards=[
   {kind:'plan-reveal',p:0,label:tx('Planta','Floor plan','平面图')},
   {kind:'elevation-open',view:{elevation:spec.elevation},p:story.ELEVATION_OPEN.reducedFront,label:tx('Alzado visual','Visual elevation','可视立面')},
   {kind:'section-open',p:(story.SECTION_OPEN.sweepEnd+story.SECTION_OPEN.holdEnd)/2,label:tx('Sección visual','Visual section','可视剖面')}
  ];
  try{
   const sheets=[];
   for(const card of cards){
    if(signal?.aborted)throw abortError();
    V.presentationStoryBegin(spec.stop,card.view||{},card.kind);
    try{
     V.presentationStoryApply(card.p);await unFotograma();
     const image=document.createElement('canvas'),scale=Math.min(1,768/Math.max(source.width,source.height));
     image.width=Math.round(source.width*scale);image.height=Math.round(source.height*scale);
     image.getContext('2d').drawImage(source,0,0,image.width,image.height);
     sheets.push({label:card.label,image});
    }finally{V.presentationStoryEnd({keepPose:true});V.presentationRestoreView(saved);}
   }
   return sheets;
  }finally{V.presentationRestoreView(saved);}
 }
 /** Espera a que la cámara de la presentación esté quieta (sin vuelo ni animación en curso): RUBIK no da su pose
  *  mientras vuela entre paradas. Límite de 15 s con mensaje claro. */
 async function quieta(signal){for(let i=0;i<300;i++){if(signal?.aborted)throw abortError();const m=window.View3D?.lifecycleMetrics;if(m&&!m.animating&&!m.flying)return;await new Promise(r=>setTimeout(r,50));}
  throw Error(tx('La vista 3D sigue en movimiento. Espera a que se detenga y vuelve a intentarlo.','The 3D view is still moving. Wait until it stops and try again.','三维视图仍在移动，请稍候再试。'));}
 /** Sesión exclusiva: toma el módulo, ejecuta fn(alLimpiar) y deshace SIEMPRE lo registrado (orden inverso), con
  *  cada paso aislado para que un fallo de limpieza no impida los demás ni deje el módulo ocupado. */
 async function sesion(ocupado,fn){
  if(busy)throw Object.assign(Error(ocupado),{code:'BUSY'});busy=true;const pasos=[];
  try{return await fn(paso=>{pasos.push(paso);});}
  finally{for(const paso of pasos.reverse()){try{paso();}catch(e){console.warn('[presentation-film] limpieza',e);}}busy=false;}}
 /** Prepara una operación: cámara quieta → plan → aplicador → (capas). Registra cada limpieza al tomar el recurso. */
 async function preparar(alLimpiar,{signal,reducedMotion=reduce(),ocultarCapas=true,drone=false,maqueta=false,outputAspect=null}={}){
  if(drone){
   await quieta(signal);
   const V=window.View3D;
   if(ocultarCapas)alLimpiar(capas());
   const flight=V.presentationDrone();alLimpiar(flight.close);
   const aspect=Math.min(flight.aspect,outputAspect??flight.aspect);
   const vertical=outputAspect?Math.min(1,flight.aspect/outputAspect):1;
   const tour=FloorPlanSunDrone.flightForPoints(flight.points,aspect,vertical);
   const shot={kind:'flight',label:tx('Vuelo de dron','Drone flight','无人机航拍'),t0:0,t1:tour.duration};
   const plan={duration:tour.duration,shots:[shot],cuts:[],reducedMotion:false,at:()=>({shot}),
    frameTimes:fps=>Array.from({length:tour.duration*fps+1},(_,i)=>i/fps)};
   return {plan,views:{},shots:[shot],A:{aplicar(timePlan,time){flight.apply(tour.pose(time));}}};
  }
  await quieta(signal);
  const spec=maqueta?maquetaSpec():null;
  if(maqueta&&!spec)throw Error(tx('La apertura necesita una planta con alzado y sección disponibles.','The opening needs a level with an available elevation and section.','片头需要可用的立面和剖面。'));
  const P=planificar({reducedMotion,maqueta}),A=aplicador(P.views);alLimpiar(()=>A.cerrar(P.initial));
  if(ocultarCapas)alLimpiar(capas());
  const sheets=spec&&!reducedMotion?await capturarLaminas(spec,signal):null;
  return {...P,A,sheets};}
 function marcas(plan){const first=plan.shots[0],m=plan.shots.filter(s=>s.kind==='hold'&&s.stop).map(s=>({stop:s.stop,label:s.label,atMs:Math.round(s.t0*1000)}));
  // Corte 1 · B: la apertura (del plano a la vivienda) es el primer capítulo, en 0:00.
  if(first&&first.kind==='scene'&&first.label&&(!m.length||m[0].atMs>0))m.unshift({stop:'apertura',label:first.label,atMs:0});return m;}
 function capas(){const Vw=window.View3D,l=Vw.territoryLayers;const volver=()=>{if(l)Vw.setTerritoryLayers(l);};if(l){try{Vw.setTerritoryLayers({parcel:false,orthophoto:false,terrain:false,north:false});}catch(e){try{volver();}catch{}throw e;}}return volver;}
 /** Vista previa en la propia presentación, en tiempo real, con el mismo guion. */
 function previsualizar({signal,onProgress,drone=false,maqueta=false}={}){
  return sesion(tx('Ya hay un recorrido en curso.','A tour is already running.','已有路线在进行。'),async alLimpiar=>{
   const {plan,A,sheets}=await preparar(alLimpiar,{signal,drone,maqueta});
   const holder=document.querySelector('#view3d'),source=holder?.querySelector('canvas'),canvas=sheets&&document.createElement('canvas'),ctx=canvas?.getContext('2d');
   if(canvas){
    canvas.width=1280;canvas.height=720;canvas.setAttribute('aria-hidden','true');
    Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',objectFit:'contain',pointerEvents:'none',zIndex:'1'});
    holder.append(canvas);alLimpiar(()=>canvas.remove());
   }
   const t0=performance.now();
   for(;;){
    if(signal?.aborted)throw abortError();
    const t=drone&&reduce()?plan.duration:Math.min(plan.duration,(performance.now()-t0)/1000),at=A.aplicar(plan,t);
    if(canvas){canvas.hidden=at.index!==0;await unFotograma();if(!canvas.hidden)componer(ctx,source,canvas.width,canvas.height,sheets,at);}
    onProgress?.(t/plan.duration,plan.at(t).shot.label);if(t>=plan.duration)break;await unFotograma();
   }
   return {duration:plan.duration,shots:plan.shots.length,cuts:plan.cuts.length};});}
 async function configuracion(width,height,fps,{reportErrors=false}={}){if(typeof VideoEncoder==='undefined'||typeof VideoFrame==='undefined'||!window.FloorPlanConstructionMp4)return null;
  let answered=false,failure;
  for(const codec of H264){const cfg={codec,width,height,bitrate:6_000_000,framerate:fps,avc:{format:'avc'}};
   try{const support=await VideoEncoder.isConfigSupported(cfg);answered=true;if(support.supported)return cfg;}
   catch(error){failure=error;}}
  if(reportErrors&&!answered&&failure)throw failure;
  return null;}
 const disponible=async(options)=>!!(await configuracion(1280,720,30,options));
 /** Corte 1 · B · RÓTULO en la imagen (no es un capítulo): nombre breve de la estancia del guion mientras la cámara se
  *  detiene en ella o entra en ella, para orientar al ver el MP4 fuera de RUBIK. Abajo a la izquierda, por encima de la
  *  zona de los controles de un reproductor (≥ 14 % del alto) y dentro del margen de seguridad (5 %). Entra y sale con
  *  0,3 s de fundido (sin fundido con movimiento reducido). Devuelve el texto dibujado (o '') para el informe. */
 function rotulo(ctx,plan,t,w,h,{reducedMotion=false}={}){
  const a=plan.at(t),s=a.shot;if(!s||!(s.kind==='hold'||s.kind==='move'||s.kind==='scene')||!s.label)return '';
  const text=String(s.label).slice(0,48),fade=.3,k=reducedMotion?1:Math.max(0,Math.min(1,(t-s.t0)/fade,(s.t1-t)/fade));if(k<=0)return '';
  const px=Math.round(h*.042),x=Math.round(w*.05),y=Math.round(h*(1-.14)),pad=Math.round(px*.55);
  ctx.save();ctx.globalAlpha=k;ctx.font=`600 ${px}px system-ui,-apple-system,'Segoe UI',sans-serif`;ctx.textBaseline='alphabetic';
  const tw=ctx.measureText(text).width;ctx.fillStyle='rgba(20,18,19,.62)';ctx.beginPath();ctx.roundRect?ctx.roundRect(x-pad,y-px-pad*.6,tw+pad*2,px+pad*1.6,pad):ctx.rect(x-pad,y-px-pad*.6,tw+pad*2,px+pad*1.6);ctx.fill();
  ctx.fillStyle='#fff';ctx.fillText(text,x,y);ctx.restore();return text;}
 function cubrir(ctx,source,w,h){const sw=source.width,sh=source.height;if(!sw||!sh)return;const k=Math.max(w/sw,h/sh),cw=w/k,ch=h/k;ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);ctx.drawImage(source,(sw-cw)/2,(sh-ch)/2,cw,ch,0,0,w,h);}
 // The reference uses three moving fronts. Here the readings and overview share one clock and one 2D composition.
 function componer(ctx,source,w,h,sheets,at){
  if(!sheets||at.index!==0||at.p>=.82){cubrir(ctx,source,w,h);return;}
  const smooth=window.FloorPlanPresentationStory.smooth;
  const reveal=smooth((at.p-.12)/.5),leave=smooth((at.p-.47)/.35);
  ctx.save();
  ctx.fillStyle='#f2f1e9';ctx.fillRect(0,0,w,h);
  ctx.save();
  const scale=.75+.25*leave;
  ctx.globalAlpha=reveal;ctx.translate(w*(1-scale)/2,h*(1-scale)/2);ctx.scale(scale,scale);
  cubrir(ctx,source,w,h);ctx.restore();
  ctx.globalAlpha=1-leave;
  const cardW=w*(.28-.06*reveal),cardH=h*(.41-.07*reveal);
  sheets.forEach(({label,image},i)=>{
   const x=w*(.186+i*.314+(i-1)*.063*reveal)-cardW/2,y=h*(.29+(i===1?.37:-.04)*reveal);
   const pad=w*.012,top=h*.06;
   ctx.fillStyle='#fffef9';ctx.strokeStyle='#8fa6a7';ctx.lineWidth=Math.max(1,w/640);
   ctx.fillRect(x,y,cardW,cardH);ctx.strokeRect(x,y,cardW,cardH);
   const k=Math.min((cardW-2*pad)/image.width,(cardH-top-pad)/image.height),iw=image.width*k,ih=image.height*k;
   ctx.drawImage(image,x+(cardW-iw)/2,y+top+(cardH-top-pad-ih)/2,iw,ih);
   ctx.fillStyle='#17444a';ctx.font=`600 ${Math.round(w*.016)}px system-ui,sans-serif`;ctx.textBaseline='middle';
   ctx.fillText(label,x+pad,y+top/2,cardW-2*pad);
  });
  ctx.restore();
 }
 /** Exportación determinista: cada fotograma se renderiza en su instante exacto del guion. */
 function exportar({width=1280,height=720,fps=30,signal,onProgress,drone=false,maqueta=false,rotulos=true,targetBytes=3.8e6,maxBytes=Infinity}={}){
  return sesion(tx('Ya hay una grabación en curso.','A recording is already running.','已有录制在进行。'),async alLimpiar=>{
   const cfg=await configuracion(width,height,fps);if(!cfg)throw Object.assign(Error(tx('Este navegador no puede exportar el recorrido cinematográfico (sin WebCodecs H.264).','This browser cannot export the cinematic tour (no WebCodecs H.264).','此浏览器无法导出电影式路线（无 WebCodecs H.264）。')),{code:'NO_WEBCODECS'});
   const source=document.querySelector('#view3d canvas');if(!source)throw Error(tx('Vista 3D no disponible.','3D view not available.','三维视图不可用。'));
   const {plan,views,shots,A,sheets}=await preparar(alLimpiar,{signal,drone,maqueta,outputAspect:width/height});
   const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d');
   const times=plan.frameTimes(fps),t0=performance.now();
   async function codificar(bitrate,progress){
    const samples=[],captions=new Map();let avcC=null,failure=null;
    const enc=new VideoEncoder({output:(chunk,meta)=>{if(meta?.decoderConfig?.description&&!avcC)avcC=new Uint8Array(meta.decoderConfig.description);const d=new Uint8Array(chunk.byteLength);chunk.copyTo(d);samples.push({data:d,key:chunk.type==='key',ts:chunk.timestamp});},error:e=>{failure=e;}});
    try{
     enc.configure({...cfg,bitrate});
     for(let i=0;i<times.length;i++){
      if(signal?.aborted)throw abortError();if(failure)throw failure;
      // aplicar() pide el render antes de nuestro rAF. En ese fotograma la escena ya está dibujada.
      const at=A.aplicar(plan,times[i]);await unFotograma();componer(ctx,source,width,height,sheets,at);
      if(rotulos&&!drone){const r=rotulo(ctx,plan,times[i],width,height,{reducedMotion:plan.reducedMotion});if(r&&!captions.has(r))captions.set(r,Math.round(times[i]*1000));}
      const vf=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});try{enc.encode(vf,{keyFrame:i%fps===0});}finally{vf.close();}
      while(enc.encodeQueueSize>6){if(signal?.aborted)throw abortError();if(failure)throw failure;await new Promise(r=>setTimeout(r,5));}
      if(i%3===0)progress?.(i/times.length,plan.at(times[i]).shot.label);
     }
     await enc.flush();if(signal?.aborted)throw abortError();if(failure)throw failure;
    }finally{if(enc.state!=='closed')enc.close();}
    if(!avcC||samples.length!==times.length)throw Error(tx('El codificador no devolvió todos los fotogramas: no se ha guardado nada.','The encoder did not return every frame: nothing was kept.','编码器未返回全部帧：未保存任何内容。'));
    samples.sort((a,b)=>a.ts-b.ts);
    const blob=new Blob([window.FloorPlanConstructionMp4.mux({width,height,fps,samples,avcC})],{type:'video/mp4'});
    return {blob,bitrate,captions:[...captions].map(([label,firstMs])=>({label,firstMs}))};
   }
   // Reservar margen para el contenedor y las desviaciones del codificador usando la duración real del archivo.
   const bytes=Math.min(targetBytes,maxBytes);
   const bitrate=Math.max(1,Math.floor(Math.min(6e6,bytes*8/Math.max(1,times.length/fps)*.9)));
   let output=await codificar(bitrate,onProgress);
   if(output.blob.size>maxBytes&&bitrate>1){
    // Un solo intento adicional según el tamaño medido. Conserva el vídeo descargable si el navegador no logra ajustarlo.
    const retryBitrate=Math.max(1,Math.floor(bitrate*bytes*.9/output.blob.size));
    const retryLabel=tx('Ajustando el tamaño para el enlace','Adjusting the size for sharing','正在调整分享文件大小');
    onProgress?.(0,retryLabel);
    try{
     const retry=await codificar(retryBitrate,k=>onProgress?.(k,retryLabel));
     if(retry.blob.size<output.blob.size)output=retry;
    }catch(error){if(signal?.aborted)throw abortError();console.warn('[presentation-film] ajuste de tamaño',error);}
   }
   // Duración del ARCHIVO: fotogramas × 1/fps. Los fotogramas son los instantes 0, 1/fps, … del guion más el instante
   // final exacto, así que el archivo dura entre el guion y el guion + 2/fps (p. ej. 29,13 s → 875 fotogramas = 29,167 s).
   return {...output,type:'video/mp4',extension:'mp4',container:'mp4-indexed',width,height,fps,frames:times.length,durationMs:Math.round(times.length*1000/fps),scriptMs:Math.round(plan.duration*1000),stops:Object.keys(views).length,
    drone,marks:marcas(plan),plan:{duration:plan.duration,shots:plan.shots.map(s=>({kind:s.kind,label:s.label,t0:s.t0,t1:s.t1})),cuts:plan.cuts,reducedMotion:plan.reducedMotion},elapsedMs:Math.round(performance.now()-t0),guion:shots.map(s=>s.kind)};});}
 /** Diagnóstico de solo lectura (QA y revisión): la imagen del lienzo 3D en el instante t del guion, con el MISMO
  *  aplicador que la exportación. Restaura la vista. */
 function fotograma(t,{reducedMotion=reduce(),maqueta=false}={}){
  return sesion('busy',async alLimpiar=>{const {plan,A,sheets}=await preparar(alLimpiar,{reducedMotion,maqueta});
   const at=A.aplicar(plan,Math.min(plan.duration,Math.max(0,t)));await dosFotogramas();const c=document.querySelector('#view3d canvas');
   if(!sheets)return {dataUrl:c.toDataURL('image/png'),width:c.width,height:c.height,shot:at.shot.label};
   const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=720;
   componer(canvas.getContext('2d'),c,canvas.width,canvas.height,sheets,at);
   return {dataUrl:canvas.toDataURL('image/png'),width:canvas.width,height:canvas.height,shot:at.shot.label};});}
 /** Diagnóstico de solo lectura: la pose REAL de la cámara en cada fotograma del guion (sin codificar). */
 function trayectoria({fps=10,reducedMotion=reduce()}={}){
  return sesion('busy',async alLimpiar=>{const {plan,A}=await preparar(alLimpiar,{reducedMotion,ocultarCapas:false});const out=[];
   for(const t of plan.frameTimes(fps)){const a=A.aplicar(plan,t),c=window.View3D.cameraState,pose=window.View3D.presentationPose();out.push({t,kind:a.kind,index:a.index,position:c.position,quaternion:c.quaternion,fov:c.fov,target:pose.target});}
   return {frames:out,cuts:plan.cuts,shots:plan.shots.map(s=>({kind:s.kind,t0:s.t0,t1:s.t1,label:s.label})),duration:plan.duration};});}
 window.FloorPlanPresentationFilm=Object.freeze({rotulo,planificar,guion,previsualizar,exportar,disponible,fotograma,trayectoria,
  maquetaDisponible:()=>!!maquetaSpec(),get busy(){return busy;}});
})();
