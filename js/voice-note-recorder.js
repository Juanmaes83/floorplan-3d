/* Auditoría UI-UX 14/12/2026 · corte 6 (punto 8): nota de voz de la visita de obra.
   Un solo componente para la nota de visita y la ficha con fotos. Flujo: Grabar → Parar → Escuchar → Repetir, Guardar o Compartir,
   con estado y tiempo a la vista y confirmación al guardar (la da quien guarda).
   Si algo falla, el diagnóstico dice el tipo de error (permiso, dispositivo, formato o grabación) y qué hacer. El formulario, las fotos
   y el texto no se tocan: el componente solo cambia su propio audio.
   Nada sale del navegador salvo que el profesional pulse «Compartir», que usa el menú del sistema o, si no hay, descarga el archivo. */
'use strict';
(function(){
  const LIMIT=10*1024*1024;
  const TYPES=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus','audio/ogg'];
  const EXT={'audio/webm':'webm','audio/mp4':'m4a','audio/x-m4a':'m4a','audio/aac':'aac','audio/ogg':'ogg','audio/wav':'wav','audio/x-wav':'wav','audio/mpeg':'mp3','audio/3gpp':'3gp','audio/flac':'flac'};
  const supported=()=>!!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);
  // Tipo de error a partir del nombre del DOMException y del momento en que ocurre.
  function diagnose(error,stage){
    const name=error?.name||'';
    if(stage==='support')return 'format';
    if(['NotAllowedError','SecurityError','PermissionDeniedError'].includes(name))return 'permission';
    if(['NotFoundError','DevicesNotFoundError','NotReadableError','TrackStartError','OverconstrainedError','ConstraintNotSatisfiedError','AbortError'].includes(name)||stage==='ended')return 'device';
    if(stage==='decode'||(stage==='start'&&['NotSupportedError','TypeError','InvalidStateError'].includes(name)))return 'format';
    return 'recording';
  }
  const clock=ms=>{const s=Math.max(0,Math.round(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
  const mime=()=>{try{return TYPES.find(type=>MediaRecorder.isTypeSupported?.(type))||'';}catch{return '';}};

  /* mount(host, opciones) → controlador.
     opciones: t(es,en), el(parent,tag,text,cls), button(parent,label,fn,cls), blob (audio previo), seconds (duración previa),
     onBlob(blob|null) (el anfitrión valida y guarda en su borrador; si lanza, se diagnostica como formato), onBusy(bool),
     onSave() (guarda el registro completo), saveHint, shareName, recordId (id del botón Grabar), allowRecord. */
  function mount(host,o){
    const {t,el,button}=o;
    const box=el(host,'div',null,'sv-voice');box.dataset.state='idle';
    const state=el(box,'p',null,'sv-voice-state');state.setAttribute('role','status');state.setAttribute('aria-live','polite');
    const row=el(box,'div',null,'sv-voice-actions');
    const player=el(box,'div',null,'sv-voice-player');
    const after=el(box,'div',null,'sv-voice-after');
    const problem=el(box,'p',null,'sv-voice-error');problem.setAttribute('role','alert');problem.hidden=true;
    let blob=o.blob||null,seconds=o.seconds||0,stream=null,rec=null,timer=null,started=0,disposed=false,phase='idle',audio=null;
    const can=o.allowRecord!==false&&supported();
    const mic=button(row,t('Grabar voz','Record voice'),()=>{if(mic.getAttribute('aria-disabled')==='true')return;rec?stop():start();},'sv-voice-rec');
    // Ocupado sin «disabled»: un botón desactivado pierde el foco y el teclado se quedaría sin sitio (Grabar → Parar).
    const lock=on=>{if(on)mic.setAttribute('aria-disabled','true');else mic.removeAttribute('aria-disabled');};
    if(o.recordId)mic.id=o.recordId;
    mic.hidden=!can;
    function release(){stream?.getTracks().forEach(track=>{track.onended=null;track.stop();});stream=null;clearInterval(timer);timer=null;}
    function busy(on){o.onBusy?.(on);}
    function set(next,text){phase=next;box.dataset.state=next;state.textContent=text;}
    function fail(kind,detail){
      release();rec=null;busy(false);
      const texts={
        permission:t('No se pudo grabar. El navegador no tiene permiso para usar el micrófono: permítelo en los ajustes del sitio y vuelve a pulsar «Grabar voz», o adjunta un audio.',
          'Could not record. The browser has no permission to use the microphone: allow it in the site settings and press «Record voice» again, or attach audio.'),
        device:t('No se pudo grabar. No se encuentra el micrófono, se ha desconectado o lo está usando otra aplicación: revísalo y vuelve a intentarlo.',
          'Could not record. The microphone is missing, was disconnected or is in use by another app: check it and try again.'),
        format:t('No se pudo grabar. Este navegador no graba o no reproduce el audio en un formato que se pueda guardar aquí: adjunta un audio grabado con el móvil.',
          'Could not record. This browser cannot record or play audio in a format that can be saved here: attach audio recorded with your phone.'),
        recording:t('No se pudo grabar. La grabación se interrumpió o quedó vacía: vuelve a grabar.','Could not record. The recording stopped or came out empty: record again.')
      };
      problem.hidden=false;problem.dataset.kind=kind;
      problem.textContent=(detail||texts[kind])+' '+t('El texto, las fotos y el resto del formulario se conservan.','Your text, photos and the rest of the form are kept.');
      set(blob?'ready':'idle',{permission:t('Error de permiso','Permission error'),device:t('Error del micrófono','Microphone error'),format:t('Error de formato','Format error'),recording:t('Error de grabación','Recording error')}[kind]);
      lock(false);mic.textContent=t('Grabar voz','Record voice');paint();
    }
    async function start(){
      if(disposed||rec)return;
      problem.hidden=true;problem.textContent='';
      if(!supported())return fail('format');
      lock(true);busy(true);set('asking',t('Esperando permiso de micrófono…','Waiting for microphone permission…'));
      try{stream=await navigator.mediaDevices.getUserMedia({audio:true});}
      catch(error){if(!disposed)fail(diagnose(error,'permission'));return;}
      if(disposed){release();return;}
      const type=mime(),chunks=[];let size=0,broken=null;
      try{rec=new MediaRecorder(stream,type?{mimeType:type}:undefined);}
      catch(error){fail(diagnose(error,'start'));return;}
      for(const track of stream.getAudioTracks())track.onended=()=>{if(rec?.state==='recording'){broken='ended';rec.stop();}};
      rec.ondataavailable=e=>{size+=e.data.size;if(size<=LIMIT)chunks.push(e.data);else if(rec?.state==='recording'){broken='limit';rec.stop();}};
      rec.onerror=()=>{broken=broken||'error';if(rec?.state==='recording')rec.stop();else finish();};
      rec.onstop=finish;
      function finish(){
        const made=rec;rec=null;const ms=performance.now()-started;release();
        if(disposed)return;
        if(broken==='ended')return fail('device');
        if(broken==='limit')return fail('recording',t('No se pudo grabar. La grabación supera 10 MB y se ha detenido: graba una nota más corta.','Could not record. The recording exceeded 10 MB and was stopped: record a shorter note.'));
        if(broken||!size)return fail('recording');
        const file=new Blob(chunks,{type:made?.mimeType||chunks[0]?.type||type||'audio/webm'});
        Promise.resolve(o.onBlob?.(file)).then(()=>{
          if(disposed)return;
          blob=file;seconds=ms/1000;busy(false);lock(false);mic.textContent=t('Grabar voz','Record voice');
          set('ready',t('Grabación lista','Recording ready')+' · '+clock(ms)+' · '+t('escúchala antes de guardar','listen before saving'));paint();
        },()=>{if(!disposed)fail('format');});
      }
      try{rec.start(500);}catch(error){fail(diagnose(error,'start'));return;}
      started=performance.now();lock(false);mic.textContent=t('Parar','Stop');paint();
      const tick=()=>set('recording',t('Grabando voz…','Recording voice…')+' '+clock(performance.now()-started));
      tick();timer=setInterval(tick,250);
    }
    function stop(){if(rec?.state==='recording'){lock(true);set('saving',t('Parando…','Stopping…'));rec.stop();}}
    function paint(){
      player.replaceChildren();after.replaceChildren();audio=null;
      const recording=!!rec;
      if(!blob||recording)return;
      audio=o.play?o.play(player,blob):(()=>{const a=el(player,'audio');a.controls=true;a.preload='metadata';a.src=URL.createObjectURL(blob);return a;})();
      audio.setAttribute('aria-label',t('Escuchar nota de voz','Play voice note'));
      const listen=button(after,t('Escuchar','Listen'),()=>{if(audio.paused)audio.play().catch(()=>fail('format'));else audio.pause();},'sv-voice-listen');
      audio.onplay=()=>{listen.textContent=t('Pausar','Pause');};audio.onpause=audio.onended=()=>{listen.textContent=t('Escuchar','Listen');};
      if(can)button(after,t('Repetir','Record again'),()=>{blob=null;seconds=0;o.onBlob?.(null);paint();start();},'sv-voice-again');
      // Neutro: la acción principal (vino) es la del pie del formulario; una sola por pantalla.
      if(o.onSave){const save=button(after,t('Guardar','Save'),()=>o.onSave(),'sv-voice-save');if(o.saveHint)save.title=o.saveHint;}
      button(after,t('Compartir','Share'),share,'sv-voice-share');
      button(after,t('Quitar audio','Remove audio'),()=>{blob=null;seconds=0;o.onBlob?.(null);set('idle','');paint();},'sv-subtle');
      if(phase==='idle')set('ready',t('Nota de voz','Voice note')+(seconds?' · '+clock(seconds*1000):''));
    }
    async function share(){
      if(!blob)return;
      const type=(blob.type||'audio/webm').split(';')[0].trim(),name=(o.shareName||'RUBIK-nota-de-voz')+'.'+(EXT[type]||'webm');
      const file=new File([blob],name,{type});
      try{
        if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:t('Nota de voz','Voice note')});state.textContent=t('Nota de voz compartida','Voice note shared');return;}
      }catch(error){if(error?.name==='AbortError'){state.textContent=t('Compartir cancelado. No se ha enviado nada.','Sharing cancelled. Nothing was sent.');return;}}
      const a=el(box,'a');a.download=name;a.href=URL.createObjectURL(file);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
      state.textContent=t('Este navegador no comparte archivos: se ha descargado el audio para enviarlo.','This browser cannot share files: the audio was downloaded so you can send it.');
    }
    paint();
    return {
      get blob(){return blob;},get seconds(){return seconds;},get recording(){return !!rec;},mic,
      stop,fail,
      // Audio adjuntado desde un archivo (ya validado por el anfitrión): pasa al mismo flujo de escuchar, repetir, guardar y compartir.
      use(next){blob=next;seconds=0;problem.hidden=true;set('idle','');paint();},
      dispose(){disposed=true;if(rec?.state==='recording'){try{rec.stop();}catch{}}rec=null;release();}
    };
  }
  window.RubikVoiceRecorder=Object.freeze({mount,supported,diagnose,clock});
})();
