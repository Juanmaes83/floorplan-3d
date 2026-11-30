/* Tour video, cut V1 (internal): records the stops of the active presentation into one video Blob, from a
   composition canvas fed by the 3D view only (no panels, cursor or editor), so the preview and a later download are
   the same bytes. The interface (tour-video-ui.js, cut V2) previews this same Blob and downloads it.
   Container (C-01 #324): where WebCodecs H.264 and the product's MP4 muxer (FloorPlanConstructionMp4, the same one used by
   Evolución, the presentation film and Blueprint) are available, the composition canvas is sampled at a FIXED cadence on
   the real clock (the last painted frame repeats while the 3D paints slowly) and muxed into a complete, indexed MP4:
   «avc1» with its avcC, real duration in mvhd/mdhd, keyframe index. MediaRecorder writes a FRAGMENTED MP4 (empty sample
   tables, moof/mdat, track duration in the wrong timescale) that WebKit did not play (duration 0, G7 of #324).
   Otherwise MediaRecorder with the first type the browser really supports; a WebM file is never renamed .mp4.
   Cancelling or a failed encode leaves no Blob, and an MP4 that fails its own index check is never returned. */
(()=>{'use strict';
 // H.264 «avc3» primero: lleva los parámetros del códec dentro del flujo, así que el codificador puede renovarlos a mitad
 // de la grabación sin invalidar el archivo. Con «avc1» Chromium avisa («the codec description is not supposed to change»)
 // cuando su codificador los cambia (visto en la CI de #324). «avc1» y WebM quedan como alternativas.
 const TYPES=['video/mp4;codecs=avc3.42E01E','video/mp4;codecs=avc3','video/mp4;codecs=avc1.42E01E','video/mp4;codecs=avc1','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];
 const pickType=()=>TYPES.find(t=>window.MediaRecorder?.isTypeSupported?.(t))||null;
 // WebCodecs H.264 configurations, from the most compatible (Constrained Baseline 3.1) up; «avc» = avcC + length-prefixed NALs.
 const H264=['avc1.42001f','avc1.4d001f','avc1.640028'];
 async function encoderConfig(width,height,fps){
  if(typeof VideoEncoder==='undefined'||typeof VideoFrame==='undefined'||!window.FloorPlanConstructionMp4)return null;
  for(const codec of H264){const cfg={codec,width,height,bitrate:5_000_000,framerate:fps,avc:{format:'avc'},hardwareAcceleration:'prefer-software'};
   try{if((await VideoEncoder.isConfigSupported(cfg)).supported)return cfg;}catch{}}
  return null;
 }
 const extension=type=>type.startsWith('video/mp4')?'mp4':'webm';
 const wait=(ms,signal)=>new Promise((resolve,reject)=>{const t=setTimeout(resolve,ms);signal?.addEventListener('abort',()=>{clearTimeout(t);reject(new DOMException('Grabación cancelada','AbortError'));},{once:true});});
 let busy=false;

 // Draws the 3D canvas over the whole frame, cropped to keep its proportions (no stretching, no bars).
 function cover(ctx,source,width,height){
  const sw=source.width,sh=source.height;if(!sw||!sh)return;const scale=Math.max(width/sw,height/sh),w=width/scale,h=height/scale;
  ctx.drawImage(source,(sw-w)/2,(sh-h)/2,w,h,0,0,width,height);
 }

 async function record({width=1280,height=720,fps=30,holdMs=1500,signal}={}){
  const presentation=window.FloorPlanPresentation;
  if(busy)throw Error('Ya hay una grabación en curso.');
  if(!presentation?.active||!presentation.plan)throw Error('Inicia una presentación antes de grabar.');
  if(!Number.isInteger(fps)||fps<=0||90000%fps)throw Error('Cadencia de vídeo no válida.');
  const cfg=await encoderConfig(width,height,fps),type=cfg?`video/mp4;codecs=${cfg.codec}`:pickType();if(!type)throw Error('Este navegador no puede grabar vídeo.');
  const source=document.querySelector('#view3d canvas');if(!source)throw Error('Vista 3D no disponible.');
  if(signal?.aborted)throw new DOMException('Grabación cancelada','AbortError');
  // Save both the logical stop and the exact camera pose. Presentation stops can now be framed into the unobscured
  // region beside the client card, so rebuilding a stop without that region is not guaranteed to restore the same view.
  const plan=presentation.plan,back=presentation.current,backPose=window.View3D.presentationPose?.(),chunks=[],marks=[];
  let recorder=null,stream=null,raf=0,frames=0,failed=false,started=0,ended=0;
  // WebCodecs path: one sample every 1/fps s of real time. Frames due before a new paint repeat the previous picture, so
  // what the file shows at t is what the screen showed at t, and its duration is the recording time.
  // One pixel copy per due sample at most (base); repeated samples are views of that same picture with their own
  // timestamp, so a slow renderer (a paint every second or more) does not queue dozens of full-frame copies.
  let encoder=null,avcC=null,encodeError=null,encoded=0,bytes=null,base=null,sealed=false;const samples=[];
  const encodeFrame=()=>{const vf=new VideoFrame(base,{timestamp:Math.round(encoded*1e6/fps),duration:Math.round(1e6/fps)});
   try{encoder.encode(vf,{keyFrame:encoded%fps===0});}finally{vf.close();}encoded++;};
  // The capture is built from the canvas PIXELS (RGBA in memory), not from the canvas itself: a canvas-backed VideoFrame
  // is a GPU image whose conversion goes through the GPU process, which a busy 3D view (ANGLE/SwiftShader) starved.
  let ctx2=null;
  const capture=()=>{base?.close();const px=ctx2.getImageData(0,0,width,height);base=new VideoFrame(px.data,{format:'RGBA',codedWidth:width,codedHeight:height,timestamp:0,
   // Standard BT.709 limited range (yuv420p): the most widely played H.264 colour signalling; colours measured within ±2/255.
   colorSpace:{primaries:'bt709',transfer:'bt709',matrix:'bt709',fullRange:false}});};
  // Sample k (at k/fps s) shows the latest paint at or before that moment. Each paint marks the canvas as new; it is
  // captured just before the first sample that needs it, while the canvas still holds that paint (at most fps captures
  // a second, whatever the paint rate).
  let fresh=false;
  const fill=due=>{if(!encoder||!started||sealed||encoded>=due)return;if(fresh||!base){capture();fresh=false;}while(encoded<due)encodeFrame();};
  const encodeBefore=now=>fill(Math.ceil((now-started)*fps/1000)),encodeUpTo=now=>fill(Math.floor((now-started)*fps/1000)+1);
  // While a stop is held the encoder catches up: the recording never waits on it otherwise.
  const drain=async()=>{const until=performance.now()+4000;while(encoder&&encoder.encodeQueueSize>2*fps&&!encodeError&&performance.now()<until)await new Promise(r=>setTimeout(r,20));};
  let canvas=null;
  // Video has no territorial attribution contract: omit context for this output and restore the session layers.
  const territoryLayers=window.View3D.territoryLayers;
  if(territoryLayers)window.View3D.setTerritoryLayers({parcel:false,orthophoto:false,terrain:false,north:false});
  busy=true;
  try{
   // Everything that can throw (canvas stream, recorder, start) happens inside try: «busy» is always released.
   // With WebCodecs the composition canvas lives in CPU memory (willReadFrequently): each capture is a plain copy, so
   // the software encoder never waits on a busy GPU process (with ANGLE/SwiftShader it starved: ~15 outputs a minute).
   canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d',cfg?{willReadFrequently:true}:undefined);ctx2=ctx;
   if(cfg){encoder=new VideoEncoder({output:(chunk,meta)=>{if(meta?.decoderConfig?.description&&!avcC)avcC=new Uint8Array(meta.decoderConfig.description);
     const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);samples.push({data,key:chunk.type==='key',ts:chunk.timestamp});},error:e=>{encodeError=e;}});
    encoder.configure(cfg);}
   else{stream=canvas.captureStream(fps);recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:5_000_000});
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};}
   let painted=null;const nextPaint=()=>new Promise(r=>painted=r);
   const paintOnce=()=>{const now=performance.now();encodeBefore(now);ctx.fillStyle='#000';ctx.fillRect(0,0,width,height);cover(ctx,source,width,height);frames++;fresh=true;const done=painted;painted=null;done?.();},paint=()=>{if(sealed)return;paintOnce();raf=requestAnimationFrame(paint);};
   // The video's clock starts with its first encoded frame, the first one painted after start(): marks are measured
   // from it, so the moment of each stop in the file matches what it shows even when frames come slowly.
   // The video opens on its first stop, not on whatever the presentation showed before recording.
   paint();await window.View3D.presentationGo(plan.stops[0],true);await nextPaint();await nextPaint();
   if(recorder){recorder.start(250);await nextPaint();started=performance.now();}
   else{started=performance.now();encodeUpTo(started);}
   for(const stop of plan.stops){
    if(signal?.aborted)throw new DOMException('Grabación cancelada','AbortError');
    if(encodeError)throw encodeError; // an encoder failure stops the recording at once: nothing is kept
    await window.View3D.presentationGo(stop,false);
    // The stop is in the video only once frames showing it are painted: two of them before its hold starts, so a
    // slow renderer (a frame every second or more) never skips a stop. Marks are in ms from the first frame.
    await nextPaint();await nextPaint();
    marks.push({kind:stop.kind,roomId:stop.roomId||null,atMs:Math.round(performance.now()-started),holdMs});
    await wait(holdMs,signal);await drain();if(encodeError)throw encodeError;
   }
   // The last view is painted once more and given time to be encoded, so the video lasts until the end of the
   // last hold even where the scene paints few frames (software rendering).
   paintOnce();await nextPaint();await wait(400,signal);
   if(encoder){
    // The last picture lasts until the end; then every queued frame is encoded and the file is muxed and checked.
    // Painting stops before the last sample and the flush: nothing may be queued after the encoder is drained.
    cancelAnimationFrame(raf);raf=0;ended=performance.now();encodeUpTo(ended);sealed=true;await encoder.flush();if(encodeError)throw encodeError;
    if(!avcC||samples.length!==encoded||!samples.length)throw Error('El codificador no devolvió todos los fotogramas: no se ha guardado nada.');
    samples.sort((a,b)=>a.ts-b.ts);
    bytes=window.FloorPlanConstructionMp4.mux({width,height,fps,samples,avcC});
    const info=window.FloorPlanConstructionMp4.inspect(bytes);
    if(!info.valid||info.sampleCount!==encoded||info.width!==width||info.height!==height||info.keyframes[0]!==1)throw Error('El vídeo generado no supera su comprobación: no se ha guardado nada.');
   }
  }catch(error){failed=true;throw error;}
  finally{
   cancelAnimationFrame(raf);
   // Only a recorder that really started sends «stop»; it is awaited with a limit so a lost event cannot hang.
   if(!ended)ended=performance.now();
   if(recorder&&recorder.state!=='inactive'){const done=new Promise(r=>recorder.addEventListener('stop',r,{once:true}));try{recorder.stop();}catch{}await Promise.race([done,new Promise(r=>setTimeout(r,3000))]);}
   stream?.getTracks().forEach(t=>t.stop());
   base?.close();base=null;
   if(encoder&&encoder.state!=='closed')try{encoder.close();}catch{}
   if(failed){chunks.length=0;samples.length=0;bytes=null;}
   // Restore the exact view shown before recording. Fall back to the logical stop for older View3D implementations.
   if(presentation.active)try{if(backPose&&window.View3D.presentationRestorePose)window.View3D.presentationRestorePose(backPose);else if(back)await window.View3D.presentationGo(back,true);}catch{}
   if(territoryLayers)window.View3D.setTerritoryLayers(territoryLayers);
   busy=false;
  }
  const blob=bytes?new Blob([bytes],{type:'video/mp4'}):new Blob(chunks,{type:type.split(';')[0]});
  return {blob,type,extension:extension(type),width,height,fps,frames,stops:plan.stops.length,marks,durationMs:Math.round(ended-started),framesPerSecond:+(frames/((ended-started)/1000)).toFixed(2),
   container:bytes?'mp4-indexed':'mediarecorder',encodedFrames:bytes?encoded:null};
 }
 window.FloorPlanTourRecorder={record,pickType,get busy(){return busy;}};
})();
