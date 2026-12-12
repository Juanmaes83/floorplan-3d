// Giro de cámara sobre dos panoramas Blender ya calculados.
export async function encode(canvas,render,progress,signal){
  await import('../js/construction-mp4-muxer.js');
  const width=2560,height=1440,fps=24;
  const cfg={codec:'avc1.640033',width,height,framerate:fps,bitrate:6800000,latencyMode:'realtime',avc:{format:'avc'}};
  if(!window.VideoEncoder || !(await VideoEncoder.isConfigSupported(cfg)).supported)
    throw Error('Este dispositivo no codifica H.264 a 1440p. Prueba en Chrome de escritorio.');
  let avcC,error;
  const samples=[];
  const encoder=new VideoEncoder({error:e=>error=e,output:(chunk,meta)=>{
    if(!avcC && meta?.decoderConfig?.description)avcC=new Uint8Array(meta.decoderConfig.description);
    const data=new Uint8Array(chunk.byteLength);
    chunk.copyTo(data);
    samples.push({data,key:chunk.type==='key',ts:chunk.timestamp});
  }});
  try{
    encoder.configure(cfg);
    for(let i=0;i<600;i++){
      if(signal.aborted)throw Error('Generación cancelada');
      if(error)throw error;
      render(i,width,height);
      const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/fps)});
      try{encoder.encode(frame,{keyFrame:i%48===0})}finally{frame.close()}
      if(i%6===0 || encoder.encodeQueueSize>8){
        progress(i);
        await new Promise(resolve=>setTimeout(resolve,1));
        while(encoder.encodeQueueSize>8&&!signal.aborted&&!error)await new Promise(r=>setTimeout(r,10));
      }
    }
    await encoder.flush();
    if(error)throw error;
    if(signal.aborted)throw Error('Generación cancelada');
    if(samples.length!==600||!avcC||samples.some((s,i)=>s.ts!==Math.round(i*1e6/fps)))throw Error('Se perdieron fotogramas. Repite en escritorio.');
    const mux=window.FloorPlanConstructionMp4;
    const bytes=mux.mux({width,height,fps,samples,avcC});
    const info=mux.inspect(bytes);
    if(!info.valid||info.sampleCount!==600||info.width!==width||info.height!==height)throw Error('MP4 incompleto');
    return new File([bytes],'RUBIK-salon-360-1440p.mp4',{type:'video/mp4'});
  }finally{if(encoder.state!=='closed')encoder.close()}
}
