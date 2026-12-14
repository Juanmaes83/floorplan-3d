/* Visit notes are private, independent observations. A room link always uses its
   project id. A typed place name never implies a material, cost or camera. */
'use strict';
window.RubikVisitNotes=function({
  app,dialog,body,foot,notice,t,display,el,input,button,toggle,reset,summary,run,link,review,
  getRecord,revision,dirty,discard,back,save,saveBands,linkProduct,saveCommercial,fresh
}){
  const limit=10*1024*1024;
  const extensions={'audio/webm':'webm','audio/wav':'wav','audio/x-wav':'wav','audio/mpeg':'mp3',
    'audio/ogg':'ogg','audio/mp4':'m4a','audio/x-m4a':'m4a','audio/aac':'aac','audio/flac':'flac','audio/3gpp':'3gp'};
  const ext=b=>extensions[b.type.split(';')[0].trim().toLowerCase()];
  const place=z=>z==='outside'?t('Exterior','Outdoors'):t('Interior','Indoors');
  let session;
  const stop=()=>{session?.dispose();session=null;};
  function play(card,blob) {
    const a=el(card,'audio');
    a.controls=true;a.preload='metadata';a.src=link(blob);
    a.setAttribute('aria-label',t('Escuchar nota','Play voice note'));
    a.onerror=()=>{if(a.isConnected)el(card,'small',t('No se puede reproducir aquí. Revisa el original antes de compartir.','Playback unavailable here. Review the original before sharing.'));};
    return a;
  }
  function action(card){
    button(card,t('Añadir nota de voz o texto','Add voice or text note'),()=>{if(discard())create();}).id='svNote';
  }
  function select(card,title,name){
    const s=el(el(card,'label',title,'sv-field'),'select');s.name=name;return s;
  }
  const S=window.RubikVisitSurfaces;
  const targets=id=>S.targets(app.project,id,window.FloorPlanQuantities);
  function surfaceLabel(ref,choices){
    if(ref?.kind==='floorZone')return (ref.use==='shower'?t('Ducha','Shower'):t('Zona de suelo','Floor zone'))+' · X '+ref.leftCm+'–'+ref.rightCm+' cm · Y '+ref.topCm+'–'+ref.bottomCm+' cm';
    if(ref?.kind==='floor')return t('Pavimento','Floor finish');
    if(ref?.kind==='detail')return display(ref.description);
    const target=S.resolve(choices,ref);
    if(!target)return t('Pared por revisar','Wall to review');
    const wall=t('Pared ','Wall ')+choices.indexOf(target)+(target.curved?t(' · curva',' · curved'):'');
    return ref.kind==='band'?wall+t(' · Franja propuesta ',' · Proposed band ')+ref.lowCm+'–'+ref.highCm+t(' cm desde el suelo',' cm above floor')+(ref.startCm? t(' · Tramo ',' · Span ')+ref.startCm+'–'+ref.endCm+' cm':''):wall;
  }
  function measure(roomId,ref){
    const range=S.bounds(ref.lowCm,ref.highCm);
    if(!range)return null;
    try{return window.FloorPlanQuantities.roomBand(app.project,roomId,ref.wallId,ref.face,...range,ref.startCm===undefined&&ref.endCm===undefined?undefined:S.bounds(ref.startCm,ref.endCm));}
    catch{return null;}
  }
  function floorMeasure(roomId,refs){
    try{return window.FloorPlanQuantities.floorZones(app.project,roomId,refs.map(S.floorRect));}
    catch{return null;}
  }
  function mark(parent,room,target,ref){
    if(!target)return;
    const label=target.wall?t('Muro de referencia · eje completo','Reference wall · entire axis'):t('Planta de la estancia','Room outline');
    const plot=el(parent,'div',null,'sv-surface');
    if(ref?.kind==='floorZone'){
      const m=floorMeasure(room?.id,[ref]);
      if(!m){el(parent,'p',t('Zona sin confirmar. Comprueba los cuatro límites, la escala y el contorno recto.','Unconfirmed zone. Check all four limits, scale and straight boundaries.'));return;}
      S.diagram(plot,room,target,label,m.rects[0]);
      const fmt=v=>v.toLocaleString(t('es-ES','en-GB'),{maximumFractionDigits:6})+' m²';
      el(parent,'p',(ref.use==='shower'?t('Ducha propuesta','Proposed shower'):t('Zona propuesta','Proposed zone'))+' · '+fmt(m.assignedM2));
      el(parent,'p',t('Resto del suelo','Remaining floor')+' · '+fmt(m.remainingM2));
      return;
    }
    S.diagram(plot,room,target,label);
    if(plot.childElementCount)el(plot,'small',label);
    if(ref?.kind==='band'){
      const m=room&&measure(room.id,ref);
      if(!m){el(parent,'p',t('Franja sin confirmar. Revisa el tramo, las alturas, la escala y los huecos o elige una descripción.','Band unconfirmed. Check span, heights, scale and openings or describe the area instead.'));return;}
      const fmt=v=>v.toLocaleString(t('es-ES','en-GB'),{maximumFractionDigits:6});
      el(parent,'p',t('Franja neta propuesta','Proposed net band')+' · '+fmt(m.netAreaM2)+' m²');
      el(parent,'small',t('Ancho de cara','Face width')+' '+fmt(m.lengthM)+' m · '+t('Bruta','Gross')+' '+fmt(m.grossAreaM2)+'\u00a0m² − '+t('huecos','openings')+' '+fmt(m.openingAreaM2)+'\u00a0m²');
      const breakdown=el(parent,'details',null,'sv-balance');
      el(breakdown,'summary',t('Ver reparto de esta pared','View wall breakdown'));
      const line=(name,value)=>{
        const row=el(breakdown,'p');
        el(row,'span',name);el(row,'strong',fmt(value)+'\u00a0m²');
      };
      line(t('Cara neta','Net face'),m.faceNetM2);
      line(t('Franja','Band'),m.netAreaM2);
      line(t('Fuera de la franja','Outside the band'),m.remainingNetM2);
      if(ref.startCm){
        line(t('Antes del tramo','Before span'),m.before.netAreaM2);
        line(t('Después del tramo','After span'),m.after.netAreaM2);
      }
      for(const [part,title] of [[m.below,t('Debajo','Below')],[m.above,t('Encima','Above')]]){
        if(part.toMm>part.fromMm)line(title+' · '+fmt(part.fromMm/10)+'–'+fmt(part.toMm/10)+' cm',part.netAreaM2);
      }
      el(breakdown,'small',t('Áreas netas de esta propuesta. No se suman otras notas de la misma pared.','Net areas for this proposal. Other notes on this wall are not added.'));
      return;
    }
    el(parent,'p',target.area===null?t('Superficie sin confirmar','Area unconfirmed'):
      (target.wall?t('Cara neta de esta estancia','Net face in this room'):t('Superficie del plano','Area on plan'))+
      ' · '+target.area.toLocaleString(t('es-ES','en-GB'),{maximumFractionDigits:4})+' m²');
  }
  function create(previous,planTarget,product){
    reset(t('Nota de visita','Visit note'));summary();
    const card=el(body,'form',null,'sv-card');card.id='svNoteForm';
    const group=el(card,'div',null,'sv-note-area');
    const rooms=app.project.rooms.filter(r=>r.id&&r.name);
    const zone=select(group,t('Ámbito','Location'),'zone');
    for(const z of ['inside','outside'])el(zone,'option',place(z)).value=z;
    zone.value=previous?.zone||'inside';
    const existing=select(group,t('Vincular al plano','Link to plan'),'roomId');
    el(existing,'option',t('Escribir zona','Type an area')).value='';
    for(const r of rooms)el(existing,'option',display(r.name)).value=r.id;
    existing.value=rooms.some(r=>r.id===previous?.roomId)?previous.roomId:'';
    existing.parentElement.hidden=!rooms.length;
    const manual=input(group,t('Estancia o zona','Room or area'),'room',display(previous?.room||''));
    const author=input(group,t('Responsable','Author'),'author');
    manual.placeholder=t('Ej. jardín, cubierta, cocina','E.g. garden, roof, kitchen');
    const hint=el(card,'p');
    const surface=select(card,t('¿Qué quieres señalar?','What are you flagging?'),'surface');
    const detail=input(card,t('Zona concreta o elemento','Specific area or element'),'detail','','text',100);
    detail.placeholder=t('Ej. franja sobre el lavabo','E.g. band above the basin');
    const band=el(card,'fieldset');
    el(band,'legend',t('Franja de pared','Wall band'));
    el(band,'small',t('Alturas propuestas desde el suelo. No modifican el proyecto ni el presupuesto.','Proposed heights above floor. The project and budget stay unchanged.'));
    const low=input(band,t('Desde (cm)','From (cm)'),'lowCm','','text',8);
    const high=input(band,t('Hasta (cm)','To (cm)'),'highCm','','text',8);
    el(band,'small',t('Tramo opcional desde el inicio de la cara, en el sentido del punto hacia el otro extremo. Deja ambos campos vacíos para usar todo el ancho.','Optional span from the face start, going from the dot towards the opposite end. Leave both blank for full width.'));
    const start=input(band,t('Inicio del tramo (cm)','Span start (cm)'),'startCm','','text',8);
    const end=input(band,t('Fin del tramo (cm)','Span end (cm)'),'endCm','','text',8);
    start.inputMode=end.inputMode=low.inputMode=high.inputMode='decimal';
    const floorBox=el(card,'fieldset');
    el(floorBox,'legend',t('Zona rectangular de suelo','Rectangular floor zone'));
    const use=select(floorBox,t('Uso','Use'),'floorUse');
    el(use,'option',t('Otra zona','Other zone')).value='other';
    el(use,'option',t('Ducha','Shower')).value='shower';
    el(floorBox,'small',t('Desde la esquina superior izquierda del marco de la estancia. X hacia la derecha, Y hacia abajo. Límites propuestos en cm.','From the top left of the room bounds. X increases rightwards and Y downwards. Proposed limits in cm.'));
    const fields=[['leftCm',t('X inicial','Start X')],['rightCm',t('X final','End X')],['topCm',t('Y inicial','Start Y')],['bottomCm',t('Y final','End Y')]].map(([name,label])=>{
      const field=input(floorBox,label+' (cm)',name,'','text',8);field.inputMode='decimal';field.required=true;return field;
    });
    function clearFloor(){for(const f of fields)f.value='';use.value='other';}
    floorBox.oninput=surfaceChanged;
    const preview=el(card,'div');preview.setAttribute('aria-live','polite');
    let choices=[];
    const selection=()=>choices.find(c=>c.key===surface.value);
    function selectedRef(){
      const choice=selection();
      if(choice?.key==='floorZone')return {kind:'floorZone',use:use.value,...Object.fromEntries(fields.map(f=>[f.name,f.value.trim()]))};
      return choice?.band?{...choice.ref,kind:'band',lowCm:low.value.trim(),highCm:high.value.trim(),...(start.value.trim()||end.value.trim()?{startCm:start.value.trim(),endCm:end.value.trim()}:{})}:choice?.ref;
    }
    function surfaceChanged(){
      preview.replaceChildren();
      detail.parentElement.hidden=detail.disabled=surface.value!=='detail';
      detail.required=!detail.disabled;
      detail.pattern='.*\\S.*';
      const target=selection();
      floorBox.hidden=floorBox.disabled=target?.key!=='floorZone';
      fields[0].setCustomValidity('');
      band.hidden=band.disabled=!target?.band;
      low.required=high.required=!band.hidden;
      high.setCustomValidity('');
      if(target)mark(preview,rooms.find(r=>r.id===existing.value),target,selectedRef());
      if(!detail.disabled)el(preview,'p',t('Descripción sin medición. No se asignará la superficie completa.','Description only. The full area will not be assigned.'));
    }
    start.oninput=end.oninput=low.oninput=high.oninput=surfaceChanged;
    surface.onchange=()=>{clearFloor();start.value=end.value=low.value=high.value='';surfaceChanged();};
    function roomChanged(){
      clearFloor();
      start.value=end.value=low.value=high.value=detail.value='';
      surface.replaceChildren();
      el(surface,'option',t('Zona en general','Whole area')).value='';
      choices=targets(existing.value).map((o,i)=>({...o,key:o.ref.kind==='floor'?'floor':'wall-'+i}));
      for(const o of choices)el(surface,'option',surfaceLabel(o.ref,choices)).value=o.key;
      for(const o of choices.slice()){
        if(!o.wall||o.curved||o.area===null||o.wall.heightEndMm!==undefined)continue;
        const key='band-'+o.key;
        el(surface,'option',t('Franja · ','Band · ')+surfaceLabel(o.ref,choices)).value=key;
        choices.push({...o,key,band:true});
      }
      const base=choices.find(o=>o.key==='floor');
      if(base&&base.area!==null){
        el(surface,'option',t('Zona de suelo o ducha','Floor zone or shower')).value='floorZone';
        choices.push({...base,key:'floorZone'});
      }
      el(surface,'option',t('Describir un detalle sin medir','Describe an unmeasured detail')).value='detail';
      surfaceChanged();
      const room=rooms.find(r=>r.id===existing.value);
      manual.parentElement.hidden=manual.disabled=!!room;
      manual.required=!room;
      if(room&&['terrace','balcony'].includes(room.family))zone.value='outside';
      hint.textContent=room?t('Vínculo con la estancia del plano actual.','Linked to the room on this plan.'):
        t('Sin vínculo al plano. No se asignarán medidas ni precios.','Unlinked area. No dimensions or prices will be assigned.');
    }
    existing.onchange=roomChanged;roomChanged();
    if(planTarget){
      const choice=choices.find(o=>!o.band&&o.key!=='floorZone'&&o.ref.kind===planTarget.kind&&o.ref.wallId===planTarget.wallId&&o.ref.face===planTarget.face);
      if(choice){
        surface.value=choice.key;surfaceChanged();
        if(product){
          surface.disabled=existing.disabled=true;
          el(card,'strong',product.label,'sv-note-text');
        }
      }else if(product){throw Error('changed');}
    }else if(previous?.surface){
      if(previous.surface.kind==='detail'){surface.value='detail';detail.value=display(previous.surface.description);}
      else notice.textContent=t('Confirma de nuevo la superficie del plano.','Select the plan surface again.');
      surfaceChanged();
    }
    author.required=true;manual.pattern=author.pattern='.*\\S.*';
    const text=el(el(card,'label',t('Anotación','Written note'),'sv-field'),'textarea');
    text.name='text';text.maxLength=1000;text.rows=3;text.value=previous?.text||'';
    const highlight=toggle(card,t('Destacar en la visita','Highlight in visit'),previous?.highlight);highlight.name='highlight';
    const tray=el(card,'div',null,'sv-note-tools');
    const audio=el(card,'input');audio.type='file';audio.accept='audio/*';audio.name='audio';audio.hidden=true;
    const listen=el(card,'div');
    const mic=button(tray,t('Grabar voz','Record voice'),record);mic.id='svRecord';
    const attach=button(tray,t('Adjuntar audio','Attach audio'),()=>audio.click());
    const canRecord=!!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);
    mic.hidden=!canRecord;
    if(!canRecord)el(card,'p',t('Grabación no disponible. Adjunta un audio o escribe.','Recording unavailable. Attach audio or type.'));
    el(card,'p',t('Texto, audio o ambos. Hasta 10 MB. Guardar no envía nada.','Text, audio or both. Up to 10 MB. Saving does not share.'));
    button(foot,t('Volver','Back'),()=>{if(discard())back();});
    const commit=el(foot,'button',t('Guardar nota','Save note'),'sv-main');
    commit.type='submit';commit.id='svSaveNote';commit.setAttribute('form',card.id);
    let blob=previous?.files.audio?.blob,stream,rec;
    function release(){stream?.getTracks().forEach(track=>track.stop());stream=null;}
    const current=session={dispose(){if(rec?.state==='recording')rec.stop();release();}};
    const here=()=>dialog.open&&current===session;
    function paint(){
      listen.replaceChildren();
      if(!blob)return;
      play(listen,blob);
      button(listen,t('Quitar audio','Remove audio'),()=>{blob=null;dirty();paint();},'sv-subtle');
    }
    paint();card.oninput=dirty;
    // Some mobile engines cannot play a blob URL. Only allow the fixed, uncompressed
    // PCM layout in that case, checking lengths, format and sample alignment.
    async function pcm(file){
      if(ext(file)!=='wav'||file.size<=44)return false;
      const v=new DataView(await file.slice(0,44).arrayBuffer()),u=i=>v.getUint32(i,true),w=i=>v.getUint16(i,true);
      return v.getUint32(0)===0x52494646&&v.getUint32(8)===0x57415645&&v.getUint32(12)===0x666d7420
        &&v.getUint32(36)===0x64617461&&u(4)===file.size-8&&u(16)===16&&w(20)===1
        &&[1,2].includes(w(22))&&[8,16,24,32].includes(w(34))&&w(32)===w(22)*w(34)/8
        &&u(24)>0&&u(28)===u(24)*w(32)&&u(40)===file.size-44&&u(40)%w(32)===0;
    }
    async function accept(file){
      if(!file?.size||file.size>limit||!ext(file))throw Error('file');
      if(await pcm(file)){if(here()){blob=file;dirty();paint();notice.textContent='';}return;}
      const probe=new Audio(),url=URL.createObjectURL(file);
      try {
        await new Promise((ok,fail)=>{
          const timer=setTimeout(()=>fail(Error('file')),8000);
          probe.onloadedmetadata=()=>{clearTimeout(timer);ok();};
          probe.onerror=()=>{clearTimeout(timer);fail(Error('file'));};
          probe.src=url;probe.load();
        });
      } finally {URL.revokeObjectURL(url);}
      if(here()){blob=file;dirty();paint();notice.textContent='';}
    }
    audio.onchange=()=>{const file=audio.files[0];audio.value='';if(file)run(()=>accept(file));};
    function ready(){
      rec=null;release();mic.disabled=attach.disabled=commit.disabled=false;
      mic.textContent=t('Grabar voz','Record voice');
    }
    async function record(){
      if(rec){mic.disabled=true;if(rec.state==='recording')rec.stop();return;}
      dirty();mic.disabled=attach.disabled=commit.disabled=true;
      notice.textContent=t('Esperando permiso de micrófono…','Waiting for microphone permission…');
      const failed=()=>{ready();notice.textContent=t('No se pudo grabar. Adjunta un audio o escribe.','Cannot record. Attach audio or type.');};
      try{
        stream=await navigator.mediaDevices.getUserMedia({audio:true});
        if(!here()){release();return;}
        rec=new MediaRecorder(stream);
        const chunks=[];let size=0,broken=false;
        rec.ondataavailable=e=>{
          size+=e.data.size;
          if(size<=limit)chunks.push(e.data);
          else if(rec.state==='recording')rec.stop();
        };
        rec.onerror=()=>{broken=true;if(here())failed();else release();};
        rec.onstop=()=>{
          if(broken||!here())return;
          const file=new Blob(chunks,{type:rec.mimeType||chunks[0]?.type});
          ready();notice.textContent='';
          run(()=>accept(size>limit?null:file));
        };
        rec.start(500);mic.disabled=false;mic.textContent=t('Detener','Stop');
        notice.textContent=t('Grabando voz…','Recording voice…');
      }catch{if(here())failed();else release();}
    }
    card.onsubmit=e=>{
      e.preventDefault();
      if(commit.disabled)return;
      const room=rooms.find(r=>r.id===existing.value);
      if(!text.value.trim()&&!blob){notice.textContent=t('Escribe una nota o añade audio.','Enter a note or add audio.');return;}
      const ref=surface.value==='detail'?{kind:'detail',description:detail.value.trim()}:selectedRef();
      if(ref?.kind==='floorZone'&&!floorMeasure(room?.id,[ref])){
        fields[0].setCustomValidity(t('Revisa los límites de la zona dentro del plano.','Check zone limits within the plan.'));fields[0].reportValidity();return;
      }
      if(ref?.kind==='band'&&!measure(room?.id,ref)){
        high.setCustomValidity(t('Comprueba las alturas y los dos límites del tramo en la cara del muro.','Check heights and both span limits on the wall face.'));high.reportValidity();return;
      }
      run(()=>save({id:crypto.randomUUID(),...(product?{catalogRef:product.ref}:{}),...(ref?{surface:ref}:{}),room:room?.name||manual.value.trim(),roomId:room?.id||null,zone:zone.value,
        author:author.value.trim(),text:text.value.trim(),highlight:highlight.checked,revision:revision(),
        at:new Date().toISOString(),files:blob?{audio:{id:crypto.randomUUID(),blob}}:{}},e,product?.valid));
    };
  }
  function compareBands(parent,n){
    const floor=n.surface.kind==='floorZone';
    const refs=(getRecord().notes||[]).filter(o=>o.id!==n.id&&o.roomId===n.roomId&&o.revision===n.revision&&
      o.surface?.kind===n.surface.kind&&o.surface.wallId===n.surface.wallId&&o.surface.face===n.surface.face);
    if(!refs.length)return;
    const panel=el(parent,'fieldset',null,'sv-compare');
    el(panel,'legend',floor?t('Comprobar zonas de suelo','Check floor zones'):t('Comprobar franjas juntas','Check bands together'));
    el(panel,'small',floor?t('Agrupa solo zonas distintas de la misma propuesta.','Group only distinct zones of the same proposal.'):t('Selecciona solo las que van con esta franja. Guarda el grupo en la visita sin cambiar el presupuesto.','Select only bands that go with this one. Save the group in this visit without changing the budget.'));
    const label=el(panel,'label',floor?t('Grupo de suelo','Floor group'):t('Grupo de esta pared','Wall group'),'sv-field');
    const slot=el(label,'select');slot.name='bandGroup';
    const group=value=>getRecord().bandGroups?.find(g=>g.slot===value&&g.ids.some(id=>id===n.id||refs.some(r=>r.id===id)));
    for(const v of ['A','B','C'])el(slot,'option',v+(group(v)?t(' · Guardado',' · Saved'):'')).value=v;
    const checks=refs.map((o,i)=>toggle(panel,(i+1)+' · '+surfaceLabel(o.surface,targets(n.roomId))));
    const result=el(panel,'p');result.setAttribute('aria-live','polite');
    const persist=button(panel,'',e=>run(async()=>{
      if(!update())return;
      const ids=[n.id,...refs.filter((_,i)=>checks[i].checked).map(o=>o.id)];
      if(group(slot.value)&&!confirm(t('¿Sustituir el grupo guardado?','Replace the saved group?')))return;
      await saveBands(slot.value,ids,e);
    }),'sv-subtle');
    function restore(){
      const saved=group(slot.value);
      checks.forEach((c,i)=>c.checked=!!saved?.ids.includes(n.id)&&saved.ids.includes(refs[i].id));
      update();
    }
    function update(){
      persist.disabled=true;
      const saved=group(slot.value);
      persist.textContent=(saved?t('Sustituir grupo ','Replace group '):t('Guardar grupo ','Save group '))+slot.value;
      const selected=refs.filter((_,i)=>checks[i].checked);
      result.textContent='';
      if(!selected.length){
        if(saved)result.textContent=t('Ya existe un grupo guardado.','A saved group already exists.');
        return false;
      }
      const zones=floor?[]:[n,...selected].map(({surface:s})=>{
        const heights=S.bounds(s.lowCm,s.highCm);
        return heights&&{low:heights[0],high:heights[1],span:s.startCm===undefined&&s.endCm===undefined?undefined:S.bounds(s.startCm,s.endCm)};
      });
      const m=n.revision===revision()&&(floor?floorMeasure(n.roomId,[n,...selected].map(o=>o.surface)):
        window.FloorPlanQuantities.roomBandSet(app.project,n.roomId,n.surface.wallId,n.surface.face,zones));
      const area=v=>v.toLocaleString(t('es-ES','en-GB'),{maximumFractionDigits:6})+' m²';
      result.textContent=!m?t('Revisa la geometría y la revisión del plano.','Check geometry and plan revision.'):
        m.status==='overlap'?t('Las zonas se solapan. Revisa la selección antes de sumar.','Zones overlap. Review the selection before adding.'):
        t('Asignado','Assigned')+' '+area(m.assignedM2)+' · '+t('Resto','Remaining')+' '+area(m.remainingM2);
      persist.disabled=m?.status!=='ok'||!!(saved&&saved.ids.length===selected.length+1&&saved.ids.includes(n.id)&&selected.every(o=>saved.ids.includes(o.id)));
      return !persist.disabled;
    }
    panel.onchange=e=>e.target===slot?restore():update();
    restore();
  }
  function products(preferredRoom,previous){
    const notes=(getRecord().notes||[]).filter(n=>n.surface&&n.revision===revision()&&S.resolve(targets(n.roomId),n.surface));
    const area=el(body,'section',null,'sv-card sv-zones');
    if(!app.project.rooms.some(r=>r.id&&r.name)){
      el(area,'p',t('Para vincular un producto, añade una nota de visita y elige una superficie del plano.','To link a product, add a visit note and choose a surface on the plan.'));
      action(area);return;
    }
    const rooms=app.project.rooms.filter(r=>r.id&&r.name);
    const roomSelect=el(el(area,'label',t('Estancia','Room'),'sv-field'),'select');
    for(const r of rooms)el(roomSelect,'option',display(r.name)).value=r.id;
    const initial=rooms.some(r=>r.id===preferredRoom)?preferredRoom:notes[0]?.roomId;
    if(rooms.some(r=>r.id===initial))roomSelect.value=initial;
    // Auditoría 14/12 · corte 5: estado actual y opciones A/B/C a mano, con la misma cámara y luz al cambiar de opción.
    const optionsBar=el(area,'div',null,'sv-options');
    const plot=el(area,'div',null,'sv-axon');
    const roomQuantities=id=>{
      try{return window.FloorPlanQuantities.room(app.project,rooms.find(r=>r.id===id));}
      catch{return {};}
    };
    // La barra de herramientas va dentro del lienzo: viaja con él cuando queda fijo arriba al desplazar el inspector.
    const actions=el(plot,'div',null,'sv-note-tools');actions.setAttribute('role','toolbar');actions.setAttribute('aria-label',t('Vista de la estancia','Room view'));
    const canvas=el(plot,'div',null,'sv-canvas');
    const inspector=el(area,'div',null,'sv-inspector');
    const pick=el(el(inspector,'label',t('Zona de la estancia','Room surface'),'sv-field'),'select');
    const detail=el(inspector,'div');
    let angle=previous?.angle??.55,snapshot,stamp,top=previous?.top??false,allWalls=previous?.allWalls??false,pending,closeUp=previous?.detail??false;
    const renderStatus=el(actions,'small');renderStatus.setAttribute('aria-live','polite');
    const trials=new Map();
    const proposalKey=n=>JSON.stringify(['rubik.colour-proposal.v1',app.project.id,revision(),n.roomId,n.surface]);
    const readProposal=n=>{
      try{const value=localStorage.getItem(proposalKey(n));return /^#[0-9a-f]{6}$/i.test(value||'')?value:null;}
      catch{return null;}
    };
    function assigned(n){
      const id=n.surface.kind==='floor'?rooms.find(r=>r.id===n.roomId)?.floorMaterialId:
        n.surface.kind==='wall'?S.resolve(targets(n.roomId),n.surface)?.materialId:null;
      const m=id&&app.project.materials?.find(m=>m.id===id);
      return m||null;
    }
    const turn=button(actions,t('Girar 3D','Rotate 3D'),()=>{angle+=Math.PI/2;draw();});
    const size=button(actions,t('Reducir vista','Shrink view'),()=>{
      const small=area.classList.toggle('sv-compact');
      size.textContent=small?t('Ampliar vista','Expand view'):t('Reducir vista','Shrink view');
    });
    const mode=button(actions,t('Ver en planta','Plan view'),()=>{
      top=!top;
      mode.textContent=top?t('Ver en 3D','3D view'):t('Ver en planta','Plan view');
      draw();
    });
    mode.textContent=top?t('Ver en 3D','3D view'):t('Ver en planta','Plan view');
    // Vista general o detalle de la selección: el detalle acerca la cámara a lo elegido sin volver a renderizar la estancia.
    const zoomLabel=()=>closeUp?t('Vista general','Overview'):t('Acercar a la selección','Zoom to selection');
    const zoom=button(actions,zoomLabel(),()=>{closeUp=!closeUp;zoom.textContent=zoomLabel();zoom.setAttribute('aria-pressed',String(closeUp));draw();});
    zoom.setAttribute('aria-pressed',String(closeUp));
    // El orden de los botones sigue la tarea: modo, encuadre, giro y paredes; reducir el lienzo va al final.
    actions.append(mode,zoom,turn);
    const wallsToggle=button(actions,t('Todas las paredes','All walls'),()=>{allWalls=!allWalls;draw();});
    actions.append(size,renderStatus);
    for(const b of actions.querySelectorAll('button'))b.classList.add('sv-tool');
    // Qué se puede seleccionar en esta estancia y qué falta: debajo del lienzo, sin tapar el dibujo.
    const legend=el(area,'div',null,'sv-selectable');legend.setAttribute('role','group');legend.setAttribute('aria-label',t('Qué se puede seleccionar','What can be selected'));
    area.insertBefore(legend,inspector);
    const KIND={floor:[t('Suelo','Floor'),t('Suelo','Floor')],wall:[t('Pared','Wall'),t('Paredes','Walls')],band:[t('Franja','Band'),t('Franjas','Bands')],
      floorZone:[t('Zona de suelo','Floor zone'),t('Zonas de suelo','Floor zones')],furniture:[t('Mueble','Furniture'),t('Muebles','Furniture')],opening:[t('Hueco','Opening'),t('Huecos','Openings')]};
    const kindOf=entry=>entry.n.surface.kind==='element'?(entry.group==='opening'?'opening':'furniture'):KIND[entry.n.surface.kind]?entry.n.surface.kind:'floorZone';
    // Sin ninguna superficie dibujable no hay lienzo: muebles y huecos también se eligen solo en la lista.
    const drawable=entry=>entries.some(e=>e.shapes.length)&&!!(entry.shapes.length||entry.marker);
    function paintLegend(){
      legend.replaceChildren();
      el(legend,'span',t('Se puede seleccionar','You can select'),'sv-selectable-title');
      const groups=new Map();
      entries.forEach((entry,i)=>{const k=kindOf(entry);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i);});
      for(const k of Object.keys(KIND)){
        const list=groups.get(k);if(!list)continue;
        const shown=list.filter(i=>drawable(entries[i])).length;
        const chip=button(legend,KIND[k][1]+' · '+list.length,()=>{pick.value=String(list.find(i=>drawable(entries[i]))??list[0]);select();pick.focus({preventScroll:true});});
        chip.className='sv-chip';chip.dataset.kind=k;chip.setAttribute('aria-pressed','false');
        if(shown<list.length)chip.dataset.partial=shown?'some':'list';
      }
      // Geometría parcial: qué no se puede elegir en el lienzo y por qué. Todo sigue disponible en la lista.
      const missing=[],room=rooms.find(r=>r.id===roomSelect.value),q=roomQuantities(roomSelect.value);
      if(!entries.some(e=>e.shapes.length))missing.push(t('No hay geometría suficiente para el lienzo: todo se elige en la lista.','Not enough geometry for the canvas: everything is picked from the list.'));
      const floor=entries.find(e=>e.n.surface.kind==='floor');
      if(floor&&!floor.shapes.length)missing.push(t('El suelo no se puede dibujar (medidas sin confirmar o con huecos): elígelo en la lista.','The floor cannot be drawn (unconfirmed dimensions or holes): pick it from the list.'));
      const walls=entries.filter(e=>e.n.surface.kind==='wall');
      if(!walls.length)missing.push(t('Esta estancia no tiene paredes vinculadas al plano.','This room has no walls linked to the plan.'));
      else{
        const hidden=walls.filter(e=>!e.shapes.length).length;
        if(hidden)missing.push(hidden+t(' caras de pared solo se pueden elegir en la lista.',' wall faces can only be picked from the list.'));
        if(q.wallFaces?.reason==='partial-room-wall-association')missing.push(t('Solo los tramos vinculados al plano: los lados abiertos no se pueden seleccionar.','Only wall segments linked to the plan: open sides cannot be selected.'));
      }
      if(room&&!groups.has('opening'))missing.push(t('Sin puertas ni ventanas en esta estancia.','No doors or windows in this room.'));
      const note=el(legend,'p',null,'sv-selectable-note');
      note.textContent=(missing.length?missing.join(' '):t('Todo lo de esta estancia se puede elegir en el lienzo o en la lista.','Everything in this room can be picked on the canvas or from the list.'))+' '+
        t('Toca una zona del lienzo o elígela en la lista.','Tap a zone on the canvas or pick it from the list.');
      legend.dataset.partial=String(missing.length>0);
    }
    const optionStatus=el(area,'p',null,'sv-options-status');optionStatus.setAttribute('role','status');
    area.insertBefore(optionStatus,plot);
    function paintOptions(){
      optionsBar.replaceChildren();
      const family=app.sculptAlternatives?.();
      optionsBar.hidden=!family;
      if(!family)return;
      el(optionsBar,'span',t('Opción','Option'),'sv-options-title');
      const items=[{id:family.original.id,label:t('Estado actual','Current state')},...family.alternatives.map(a=>({id:a.id,label:a.slot}))];
      const group=el(optionsBar,'div',null,'sv-options-group');group.setAttribute('role','group');group.setAttribute('aria-label',t('Estado actual y opciones A, B y C','Current state and options A, B and C'));
      for(const item of items){
        const b=button(group,item.label,event=>{
          if(item.id===app.entryId)return;
          dialog.dispatchEvent(new CustomEvent('rubik-products-option',{detail:{id:item.id,event,view:reader()}}));
        });
        b.className='sv-option';
        if(item.id===app.entryId)b.setAttribute('aria-current','true');
        if(item.label.length===1)b.setAttribute('aria-label',t('Opción ','Option ')+item.label);
      }
      if(!family.alternatives.length){
        const create=button(optionsBar,t('Crear A, B y C','Create A, B and C'),async event=>{
          create.disabled=true;
          try{await app.createSculptAlternatives(event);paintOptions();optionStatus.textContent=t('Opciones A, B y C creadas a partir del estado actual.','Options A, B and C created from the current state.');}
          catch{optionStatus.textContent=t('No se pudieron crear las opciones. Revisa el proyecto y vuelve a intentarlo.','Options could not be created. Check the project and try again.');}
          finally{if(create.isConnected)create.disabled=false;}
        });
        create.classList.add('sv-option-create');create.setAttribute('aria-label',t('Crear opciones A, B y C','Create options A, B and C'));
        return;
      }
      const current=family.activeId===family.original.id;
      const save=button(optionsBar,current?t('Guardar estado actual','Save current state'):t('Guardar revisión de esta opción','Save revision of this option'),async event=>{
        save.disabled=true;
        try{
          await app.persistence.requireSaved(event);
          const entryId=app.entryId,project=JSON.stringify(app.project);
          const isCurrent=()=>dialog.open&&area.isConnected&&entryId===app.entryId&&project===JSON.stringify(app.project);
          const {canvas}=await window.FloorPlanMoodboardUI.compose();
          const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
          if(!blob||!isCurrent())throw Error('changed');
          await window.RubikSculptRevisionStore.save(await blob.arrayBuffer(),{isCurrent,roomId:roomSelect.value});
          const rows=await window.RubikSculptRevisionStore.list(entryId).catch(()=>[]);
          optionStatus.textContent=t('Revisión guardada en este navegador','Revision saved in this browser')+(rows.length?' · '+rows.length+(rows.length===1?t(' guardada en esta opción',' saved for this option'):t(' guardadas en esta opción',' saved for this option')):'');
        }catch{optionStatus.textContent=t('No se pudo guardar la revisión. Comprueba el proyecto y vuelve a intentarlo.','Could not save the revision. Check the project and try again.');}
        finally{if(save.isConnected)save.disabled=false;}
      });
      save.classList.add('sv-option-save');
      save.hidden=!window.RubikSculptRevisionStore||!window.FloorPlanMoodboardUI?.compose;
      el(optionsBar,'small',t('Misma cámara y luz al cambiar de opción.','Same camera and light when switching option.'),'sv-options-note');
    }
    paintOptions();
    function polygons(n){
      const ref=n.surface;
      try{
        if(ref.kind==='floorZone'){
          const r=floorMeasure(n.roomId,[ref])?.rects?.[0];
          return r?[[[r.x0,r.y0,0],[r.x1,r.y0,0],[r.x1,r.y1,0],[r.x0,r.y1,0]]]:[];
        }
        if(ref.kind==='floor'){
          const room=rooms.find(r=>r.id===n.roomId);
          const floor=roomQuantities(n.roomId).floor;
          if(room.holes?.length||!(floor?.areaM2>0)||!['measured','estimated'].includes(floor.status))return [];
          return [window.FloorPlanCore.roomRing(app.project,room).points.map(p=>[p.x,p.y,0])];
        }
        const band=ref.kind==='band';
        if(band&&!measure(n.roomId,ref))return [];
        return window.FloorPlanQuantities.facePatches(app.project,n.roomId,ref.wallId,ref.face,
          ref.startCm?S.bounds(ref.startCm,ref.endCm):null,band?S.bounds(ref.lowCm,ref.highCm):null,{visualContext:true});
      }catch{return [];}
    }
    let entries=[];
    const aliasKey=ref=>JSON.stringify(['rubik.zone-name.v1',app.project.id,roomSelect.value,ref]);
    const alias=ref=>{try{return localStorage.getItem(aliasKey(ref));}catch{return null;}};
    function nameControl(n,title){
      const field=input(detail,t('Nombre en la visita','Name in the visit'),'zoneName',alias(n.surface)||'','text',80);
      field.placeholder=title;
      const feedback=el(detail,'small');feedback.setAttribute('role','status');
      button(detail,t('Guardar nombre','Save name'),()=>{
        try{
          const name=field.value.trim();
          if(name)localStorage.setItem(aliasKey(n.surface),name);else localStorage.removeItem(aliasKey(n.surface));
          refresh(n);
          detail.querySelector('[name=zoneName]')?.focus();
        }catch{feedback.textContent=t('No se pudo guardar el nombre.','Could not save the name.');}
      });
    }
    function draw(){
      canvas.replaceChildren();
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      const c=Math.cos(angle),s=Math.sin(angle);
      const project=([x,y,z])=>[x*c-y*s,(x*s+y*c)*(top?1:.62)-(top?0:z*Math.sqrt(1-.62*.62))];
      const pool=[];
      function shape(points,index){
        const pts=points.map(project);
        pool.push(...pts);
        const poly=document.createElementNS(svg.namespaceURI,'polygon');
        poly.setAttribute('points',pts.map(p=>p.join(',')).join(' '));
        if(index!==undefined){
          poly.dataset.index=index;
          if(top&&entries[index].n.surface.kind==='wall')poly.classList.add('sv-plan-wall');
          const item=entries[index],color=trials.get(item)||item.color;
          if(color){poly.style.fill=color;poly.style.fillOpacity='1';}
          poly.classList.toggle('selected',String(index)===pick.value);
          poly.onclick=()=>{pick.value=String(index);select();};
        }
        svg.append(poly);
      }
      const room=rooms.find(r=>r.id===roomSelect.value);
      if(entries.some(o=>o.shapes.length)){
        if(!room.holes?.length)shape(window.FloorPlanCore.roomRing(app.project,room).points.map(p=>[p.x,p.y,0]));
        // Render whole surfaces first. Boundaries of smaller proposals remain selectable.
        for(const kind of ['floor','wall','band','floorZone']){
          const group=entries.map((item,i)=>({...item,i})).filter(o=>o.n.surface.kind===kind);
          const depth=o=>{const points=o.shapes.flat();return points.reduce((sum,[x,y])=>sum+x*s+y*c,0)/(points.length||1);};
          if(kind==='wall')group.sort((a,b)=>depth(a)-depth(b));
          for(const {shapes,i} of group)for(const poly of shapes)shape(poly,i);
        }
      }
      mode.hidden=size.hidden=turn.hidden=zoom.hidden=!pool.length;
      wallsToggle.hidden=top||!pool.length;
      wallsToggle.setAttribute('aria-pressed',String(allWalls));
      if(!pool.length){
        el(canvas,'p',t('No hay geometría suficiente para dibujar esta estancia. Elige una zona en la lista.','There is not enough geometry to draw this room. Select a surface from the list.'));
        return;
      }
      const xs=pool.map(p=>p[0]),ys=pool.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys);
      const w=Math.max(...xs)-x,h=Math.max(...ys)-y,pad=Math.max(w,h)*.07;
      // Detalle: el encuadre se ajusta a la selección (superficie o elemento) con margen; la imagen de la estancia es la misma.
      const chosen=entries[Number(pick.value)],focus=closeUp&&chosen?(chosen.shapes.length?chosen.shapes.flat().map(project):chosen.marker?[project(chosen.marker)]:[]):[];
      let box=[x-pad,y-pad,w+2*pad,h+2*pad];
      if(focus.length){
        const fx=focus.map(p=>p[0]),fy=focus.map(p=>p[1]),x0=Math.min(...fx),y0=Math.min(...fy);
        const fw=Math.max(...fx)-x0,fh=Math.max(...fy)-y0,side=Math.max(fw,fh,Math.max(w,h)*.28),m=side*.14;
        box=[x0+fw/2-side/2-m,y0+fh/2-side/2-m,side+2*m,side+2*m];
      }
      svg.setAttribute('viewBox',box.join(' '));
      plot.dataset.view=focus.length?'detail':'overview';
      const k=Math.max(box[2]/(w+2*pad),.45);
      svg.setAttribute('aria-label',t('Axonometría de zonas de visita','Visit zone axonometric view'));
      const key=JSON.stringify([room.id,angle,top,allWalls,x,y,w,h]);
      if(stamp!==key){
        stamp=key;snapshot=null;
        try{
          pending?.abort();
          const job=new AbortController();pending=job;
          const observer=new MutationObserver(()=>{if(!dialog.open||!area.isConnected)job.abort();});
          observer.observe(dialog,{attributes:true,attributeFilter:['open'],subtree:true,childList:true});
          const faces=entries.filter(e=>e.n.surface.kind==='wall').flatMap(e=>e.shapes.map(points=>({
            points,color:e.color,materialId:e.materialId,wallId:e.n.surface.wallId
          })));
          const task=window.View3D?.visitSnapshot?.({roomId:room.id,angle,top,allWalls,bounds:[x-pad,y-pad,w+2*pad,h+2*pad],faces,signal:job.signal});
          if(task)renderStatus.textContent=t('Preparando vista de la estancia…','Preparing room view…');
          Promise.resolve(task).catch(()=>null).then(result=>{
            if(job.signal.aborted||!area.isConnected)return;
            snapshot=result;
            renderStatus.textContent=result?(result.missing?t('Algunos modelos externos no están disponibles.','Some external models are unavailable.'):''):t('Vista esquemática','Schematic view');
            draw();
          }).finally(()=>observer.disconnect());
        }catch{/* The measured SVG remains usable without WebGL. */}
      }
      if(snapshot){
        const image=document.createElementNS(svg.namespaceURI,'image');
        image.setAttribute('href',snapshot.url);image.setAttribute('x',x-pad);image.setAttribute('y',y-pad);
        image.setAttribute('width',w+2*pad);image.setAttribute('height',h+2*pad);
        image.dataset.furniture=snapshot.count;image.dataset.texture=snapshot.texture;image.dataset.wallTextures=snapshot.wallTextures;image.dataset.external=snapshot.external;
        svg.prepend(image);
        for(const p of svg.querySelectorAll('polygon')){
          const trial=trials.has(entries[p.dataset.index]);
          p.style.fillOpacity=trial?'.74':'0';
          if(!p.classList.contains('selected')&&!trial&&!p.classList.contains('sv-plan-wall'))p.style.strokeOpacity='0';
        }
      }
      for(const [index,item] of entries.entries()){
        if(!item.marker)continue;
        const [cx,cy]=project(item.marker);
        const marker=document.createElementNS(svg.namespaceURI,'circle');
        marker.dataset.elementIndex=index;
        marker.setAttribute('cx',cx);marker.setAttribute('cy',cy);marker.setAttribute('r',pad*k*.27);
        marker.classList.toggle('selected',pick.value===String(index));
        marker.onclick=()=>{pick.value=String(index);select();};
        const label=document.createElementNS(svg.namespaceURI,'title');label.textContent=item.title;marker.append(label);
        svg.append(marker);
      }
      canvas.append(svg);
      const active=svg.querySelector('polygon.selected');
      if(active){
        const pts=Array.from(active.points);
        const mid=document.createElementNS(svg.namespaceURI,'circle');
        for(const axis of ['x','y'])mid.setAttribute('c'+axis,pts.reduce((a,p)=>a+p[axis],0)/pts.length);
        mid.setAttribute('r',pad*k*.36);mid.setAttribute('fill','var(--action)');
        mid.setAttribute('stroke','white');mid.setAttribute('stroke-width',pad*k*.12);
        mid.setAttribute('pointer-events','none');
        if(active.isPointInFill(new DOMPoint(mid.cx.baseVal.value,mid.cy.baseVal.value)))svg.append(mid);
      }
    }
    function select(){
      draw();detail.replaceChildren();
      const entry=entries[Number(pick.value)],{n,title}=entry,kind=kindOf(entry);
      const quantities=roomQuantities(n.roomId);
      plot.setAttribute('data-zone',title);plot.dataset.kind=KIND[kind][0];
      for(const chip of legend.querySelectorAll('.sv-chip'))chip.setAttribute('aria-pressed',String(chip.dataset.kind===kind));
      // Cabecera de la selección: qué es, cómo se llama y cuánto mide. Se mantiene a la vista mientras se edita.
      const head=el(detail,'div',null,'sv-selected');
      el(head,'span',KIND[kind][0],'sv-kind');el(head,'strong',title);
      if(entries.some(item=>item.n.surface.kind==='wall'&&item.shapes.length)&&quantities.wallFaces?.reason==='partial-room-wall-association')
        el(detail,'p',t('Se muestran los tramos vinculados al plano. Los lados abiertos quedan visibles.','Linked wall segments are shown. Open sides remain visible.'));
      if(quantities.floor?.status==='estimated')el(detail,'p',t('Vista orientativa · Medidas sin confirmar','Indicative view · Dimensions unconfirmed'));
      if(!drawable(entry))el(detail,'p',t('No se puede dibujar en el lienzo: se edita desde la lista.','Cannot be drawn on the canvas: edit it from the list.'),'sv-hint');
      if(n.surface.kind==='element'){
        el(head,'small',entry.info||t('Elemento del modelo','Model element'));
        el(detail,'p',t('Elemento del modelo · Nombre local de visita','Model element · Local visit name'));
        nameControl(n,title);
        return;
      }
      const measured=n.surface.kind==='floorZone'?floorMeasure(n.roomId,[n.surface])?.assignedM2:
        n.surface.kind==='band'?measure(n.roomId,n.surface)?.netAreaM2:S.resolve(targets(n.roomId),n.surface)?.area;
      el(head,'small',Number.isFinite(measured)?measured.toLocaleString(t('es-ES','en-GB'),{maximumFractionDigits:6})+' m²':t('Superficie sin confirmar','Area unconfirmed'));
      // Acabado actual y su procedencia: lo que ya dice el plano, antes de proponer un color o vincular un producto.
      const finish=el(detail,'div',null,'sv-finish');
      el(finish,'strong',t('Acabado actual','Current finish'));
      const material=assigned(n);
      if(material){
        const row=el(finish,'p');const sw=el(row,'span',null,'sv-swatch');
        if(entry.color)sw.style.background=entry.color;
        el(row,'span',display(material.name));
        el(finish,'small',t('Procedencia: material del proyecto asignado en el plano','Source: project material assigned on the plan'));
      }else el(finish,'small',['floorZone','band'].includes(n.surface.kind)?
        t('Zona propuesta: no tiene acabado propio en el plano. Vincula abajo la ficha del producto.','Proposed zone: it has no finish of its own on the plan. Link the product sheet below.'):
        t('Sin acabado asignado en el plano.','No finish assigned on the plan.'));
      if(n.text)el(detail,'p',display(n.text),'sv-note-text');
      const card=el(detail,'div',null,'sv-colour');
      el(card,'strong',t('Intervención en la zona marcada','Change in marked area'));
      el(card,'small',entry.color?t('Proyecto · ','Project · ')+entry.color:t('Sin color documentado para esta zona','No documented colour for this zone'));
      const label=el(card,'label',t('Probar color','Try colour'));
      const input=el(label,'input');input.type='color';
      const status=el(card,'small');status.setAttribute('aria-live','polite');
      const save=button(card,t('Guardar propuesta de color','Save colour proposal'),()=>{
        const colour=trials.get(entry);
        if(!colour)return;
        try{localStorage.setItem(proposalKey(n),colour);update();}
        catch{status.textContent=t('No se pudo guardar en este navegador.','Could not save in this browser.');}
      });
      const reopen=button(card,t('Ver color guardado','Show saved colour'),()=>{
        const colour=readProposal(n);
        if(colour){trials.set(entry,colour);update();draw();}
      });
      const reset=button(card,t('Quitar prueba','Clear trial'),()=>{trials.delete(entry);update();draw();});
      function update(){
        const trial=trials.get(entry);
        input.value=trial||entry.color||'#ffffff';
        const saved=readProposal(n);
        save.hidden=!trial||trial===saved;
        reopen.hidden=!saved||saved===trial;
        reset.hidden=!trial;
        status.textContent=trial&&trial===saved?t('Propuesta local guardada · ','Saved local proposal · ')+saved:trial?t('Ensayo visual · ','Visual trial · ')+trial+t(' · sin guardar ni vincular al producto',' · unsaved and unrelated to product'):
          t('Solo en este lienzo. No cambia la ficha ni el presupuesto.','Canvas only. Sheet and budget stay unchanged.');
      }
      input.oninput=()=>{if(!/^#[0-9a-f]{6}$/i.test(input.value))return;trials.set(entry,input.value);update();draw();};
      update();card.hidden=!entry.shapes.length;
      el(detail,'h4',t('Ficha del producto y procedencia','Product sheet and source'),'sv-step');
      productPicker(detail,n);
      detail.querySelector('.sv-product').open=true;
      const review=el(detail,'details',null,'sv-review');
      el(review,'summary',t('Revisar partida','Review budget item'));
      const rows=el(review,'div');
      review.ontoggle=()=>{
        if(!review.open)return;
        rows.replaceChildren();
        const floor=n.surface.kind==='floor';
        let cost;
        try{if(floor)cost=window.FloorPlanBudgetUI?.visitFloorCost?.(n.roomId);}catch{}
        const valid=cost&&Number.isFinite(cost.net)&&Number.isFinite(measured)&&Math.abs(cost.area-measured)<1e-6;
        el(rows,'p',Number.isFinite(measured)?
          t('Cantidad medida','Measured quantity')+' · '+measured.toLocaleString(t('es-ES','en-GB'),{maximumFractionDigits:6})+' m²':
          t('Cantidad pendiente','Quantity pending'));
        el(rows,'strong',valid?t('Estimación del presupuesto guardado','Saved budget estimate'):t('Precio pendiente','Price pending'));
        if(valid&&cost.source){
          const origin=cost.source;
          const kind=origin.kind==='reference'?t('Referencia de precios','Price reference'):t('Precio introducido en el presupuesto','Entered budget price');
          el(rows,'p',[kind,origin.label&&display(origin.label),origin.code&&display(origin.code),origin.asOf].filter(Boolean).join(' · '));
        }
        if(valid)el(rows,'p',new Intl.NumberFormat(t('es-ES','en-GB'),{style:'currency',currency:'EUR'}).format(cost.net)+t(' sin IVA · suelo completo',' excl. VAT · whole floor'));
        else el(rows,'p',floor?t('Revisa la medición y el precio en Presupuestar.','Check measurement and price in Budget.'):t('La zona necesita su propia partida. No se aplica el precio del suelo completo.','This area needs its own item. Whole floor pricing does not apply.'));
        const coverage=el(rows,'details',null,'sv-coverage');
        el(coverage,'summary',t('Comprobar cobertura','Check coverage'));
        const template=el(el(coverage,'label',t('Tipo de intervención','Type of work'),'sv-field'),'select');
        el(template,'option',t('Acabados','Finishes')).value='finish';
        el(template,'option',t('Lavabo y accesorios','Basin and fittings')).value='basin';
        const scope=el(coverage,'div');
        const base=['rubik.coverage.v1',app.project.id,revision(),n.roomId,n.surface,
          valid?{source:cost.source,unitPrice:cost.unitPrice,waste:cost.waste}:null];
        const rowsByType={
          finish:[t('Suministro','Supply'),t('Preparación','Preparation'),t('Retirada','Removal'),
            t('Adhesivo','Adhesive'),t('Junta','Grout'),t('Transporte','Transport'),t('Colocación','Installation')],
          basin:[t('Lavabo','Basin'),t('Soporte','Support'),t('Grifería','Tap'),t('Sifón','Trap'),t('Válvula','Waste')]
        };
        function coverageForm(){
          scope.replaceChildren();
          const type=template.value,key=JSON.stringify([...base,type]);
          const labels=rowsByType[type];
          const statuses=['pending','included','excluded','na'];
          const names=[t('Pendiente','Pending'),t('Incluido','Included'),t('Excluido','Excluded'),t('No aplica','Not applicable')];
          const draft={states:labels.map(()=>statuses[0]),evidence:'',valve:'pending'};
          try{
            const value=JSON.parse(localStorage.getItem(key)||'null');
            if(value?.states?.length===labels.length&&value.states.every(s=>statuses.includes(s)))draft.states=value.states;
            if(typeof value?.evidence==='string')draft.evidence=value.evidence;
            if(['pending','included','separate'].includes(value?.valve))draft.valve=value.valve;
          }catch{}
          const fields=labels.map((label,i)=>{
            const field=el(el(scope,'label',label,'sv-field'),'select');
            statuses.forEach((value,j)=>{el(field,'option',names[j]).value=value;});
            field.setAttribute('aria-label',label);
            field.value=draft.states[i];return field;
          });
          let valve;
          if(type==='basin'){
            valve=el(el(scope,'label',t('¿La grifería incluye la válvula?','Does the tap include the waste?'),'sv-field'),'select');
            el(valve,'option',t('Por aclarar','To clarify')).value='pending';
            el(valve,'option',t('Incluida con la grifería','Included with the tap')).value='included';
            el(valve,'option',t('Componente separado','Separate component')).value='separate';
            valve.setAttribute('aria-label',t('¿La grifería incluye la válvula?','Does the tap include the waste?'));
            valve.value=draft.valve;
          }
          const evidence=el(el(scope,'label',t('Referencia del documento revisado','Reviewed document reference'),'sv-field'),'input');
          evidence.maxLength=240;evidence.value=draft.evidence;
          const state=el(scope,'p');state.setAttribute('role','status');
          const assess=(values,answer,source)=>{
            if(answer==='included'&&values[4]!=='na')return t('Posible duplicidad. Marca la válvula como «No aplica» como componente separado.','Possible duplicate. Mark the separate waste as not applicable.');
            if(answer==='pending'&&type==='basin')return t('Aclara si la grifería incluye la válvula.','Clarify whether the tap includes the waste.');
            if(values.some(s=>s==='pending')||!source)return t('Cobertura pendiente de comprobar','Coverage pending review');
            return t('Cobertura documentada','Documented coverage');
          };
          state.textContent=assess(draft.states,draft.valve,draft.evidence);
          button(scope,t('Guardar revisión de cobertura','Save coverage review'),()=>{
            const states=fields.map(f=>f.value),answer=valve?.value||'pending',source=evidence.value.trim();
            if(states.some(s=>s!=='pending')&&!source){
              state.textContent=t('Indica el documento antes de confirmar componentes.','Enter the document reference before confirming components.');
              evidence.focus();return;
            }
            try{
              localStorage.setItem(key,JSON.stringify({states,evidence:source,valve:answer}));
              state.textContent=t('Revisión guardada. ','Review saved. ')+assess(states,answer,source);
            }catch{state.textContent=t('No se pudo guardar la revisión.','Could not save the review.');}
          });
        }
        template.onchange=coverageForm;
        coverageForm();
        el(rows,'small',t('La tarifa del catálogo se consulta aparte.','Catalogue prices are shown separately.'));
      };
      nameControl(n,title);
    }
    function refresh(restore){
      pick.replaceChildren();
      const roomId=roomSelect.value,available=targets(roomId);
      const current=notes.filter(n=>n.roomId===roomId);
      for(const {ref} of available){
        if(!current.some(n=>n.surface.kind===ref.kind&&S.resolve(available,n.surface)?.ref===ref))current.push({roomId,surface:ref});
      }
      const wallGroups=new Map();
      entries=current.map((n,i)=>{
        const target=S.resolve(available,n.surface),wall=target?.wall;
        let parent=pick,title=surfaceLabel(n.surface,available);
        if(wall&&!target.curved){
          const x=-(wall.end.y-wall.start.y)*n.surface.face;
          const y=(wall.end.x-wall.start.x)*n.surface.face;
          const side=Math.abs(x)>Math.abs(y)?(x>0?t('Izquierda','Left'):t('Derecha','Right')):(y>0?t('Arriba','Top'):t('Abajo','Bottom'));
          if(!wallGroups.has(side)){
            const group=el(pick,'optgroup');group.label=t('Pared en planta · ','Wall on plan · ')+side;
            wallGroups.set(side,group);
          }
          parent=wallGroups.get(side);
          title=side+' · '+title.replace(/^Pared |^Wall /,t('Tramo ','Segment '));
        }
        title=display(alias(n.surface)||title);
        const option=el(parent,'option',title);option.value=String(i);
        const material=assigned(n);
        const color=/^#[0-9a-f]{6}$/i.test(material?.appearance?.color||'')?material.appearance.color:null;
        return {n,title,color,materialId:material?.id,shapes:polygons(n)};
      });
      const project=app.project,room=rooms.find(r=>r.id===roomId);
      const elements=window.FloorPlanCore.roomObjects(project,room).map(obj=>({
        id:obj.id,title:window.FloorPlanDisplayName(obj.name||obj.type,obj.type),marker:[obj.position.x,obj.position.y,0],group:'furniture',
        info:[t('Mueble del modelo','Model furniture'),window.FloorPlanDisplayName.typeName?.(obj.type)].filter(Boolean).join(' · ')
      }));
      for(const opening of project.openings){
        const wall=available.find(target=>target.ref.wallId===opening.wallId)?.wall;
        if(!wall)continue;
        const dx=wall.end.x-wall.start.x,dy=wall.end.y-wall.start.y,length=Math.hypot(dx,dy);
        if(!length)continue;
        const at=(opening.offsetMm+opening.widthMm/2)/length;
        elements.push({id:opening.id,title:opening.kind==='window'?t('Ventana','Window'):opening.kind==='door'?t('Puerta','Door'):t('Hueco','Opening'),
          marker:[wall.start.x+dx*at,wall.start.y+dy*at,(opening.sillHeightMm||0)+opening.heightMm/2],group:'opening',
          info:t('Hueco del modelo','Model opening')+(opening.widthMm&&opening.heightMm?' · '+Math.round(opening.widthMm/10)+' × '+Math.round(opening.heightMm/10)+' cm':'')});
      }
      if(elements.length){
        const group=el(pick,'optgroup');group.label=t('Elementos del modelo','Model elements');
        for(const element of elements){
          const surface={kind:'element',id:element.id},title=display(alias(surface)||element.title);
          el(group,'option',title).value=String(entries.length);
          entries.push({n:{roomId,surface},title,marker:element.marker,shapes:[],group:element.group,info:element.info});
        }
      }
      paintLegend();
      if(restore){
        const index=entries.findIndex(({n})=>n.id===restore.id&&JSON.stringify(n.surface)===JSON.stringify(restore.surface));
        if(index>=0)pick.value=String(index);
      }
      select();
    }
    roomSelect.onchange=()=>{trials.clear();refresh();};pick.onchange=select;refresh(previous);
    return reader;
    function reader(){
      const n=entries[Number(pick.value)]?.n;
      return {roomId:roomSelect.value,id:n?.id,surface:n?.surface,angle,top,allWalls,detail:closeUp};
    }
  }
  function supplierEvidence(parent,n,ref){
    const box=el(parent,'details',null,'sv-supplier');
    el(box,'summary',t('Ficha de fabricante y oferta','Manufacturer sheet and quote'));
    el(box,'p',t('Registra los datos que figuran en los documentos. Los campos vacíos quedan pendientes.','Record details from the documents. Empty fields remain pending.'));
    const key=JSON.stringify(['rubik.supplier-evidence.v1',app.project.id,n.id,revision(),
      ref.studioId,ref.catalogId,ref.hash,ref.productId,ref.variantId]);
    const privateRecord=n.commercialEvidence;
    const matches=privateRecord&&Object.keys(ref).every(k=>privateRecord.ref[k]===ref[k]);
    let record=matches?privateRecord.values:{};
    const storedFiles={};
    if(matches)for(const id of ['manufacturerPdf','offerPdf'])if(n.files[id])storedFiles[id]=n.files[id];
    if(!matches)try{record=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch{}
    const uploads={};
    function pdf(root,id,title){
      const label=el(root,'label',title,'sv-field');
      const picker=el(label,'input');picker.type='file';picker.accept='application/pdf';picker.setAttribute('aria-label',title);
      if(storedFiles[id]){
        const a=el(root,'a',t('Descargar PDF guardado','Download saved PDF'));
        a.href=link(storedFiles[id].blob);a.download=id+'.pdf';
      }
      uploads[id]=picker;
    }
    const fields={};
    const field=(root,id,label,type='text')=>{
      const control=el(el(root,'label',label,'sv-field'),'input');
      control.type=type;
      control.setAttribute('aria-label',label);
      control.maxLength=id==='manufacturerUrl'?1600:240;
      control.value=typeof record[id]==='string'?record[id]:'';
      fields[id]=control;return control;
    };
    const manufacturer=el(box,'fieldset');
    el(manufacturer,'legend',t('Ficha de fabricante','Manufacturer sheet'));
    field(manufacturer,'manufacturer',t('Fabricante según ficha','Manufacturer on sheet'));
    field(manufacturer,'manufacturerUrl',t('Enlace HTTPS a la ficha','HTTPS link to sheet'),'url');
    field(manufacturer,'sheetRef',t('Referencia de la ficha','Sheet reference'));
    pdf(manufacturer,'manufacturerPdf',t('PDF de la ficha','Sheet PDF'));
    const offer=el(box,'fieldset');
    el(offer,'legend',t('Oferta del proveedor','Supplier quote'));
    field(offer,'issuer',t('Emisor de la oferta','Quote issuer'));
    field(offer,'offerRef',t('Documento de oferta','Quote document'));
    field(offer,'issued',t('Fecha de emisión','Issue date'),'date');
    field(offer,'expires',t('Válida hasta','Valid through'),'date');
    field(offer,'quantity',t('Cantidad ofertada','Quoted quantity'));
    field(offer,'unit',t('Unidad de la oferta','Quote unit'));
    field(offer,'amount',t('Importe según oferta','Amount on quote'));
    field(offer,'currency',t('Moneda según oferta','Currency on quote'));
    field(offer,'taxes',t('Impuestos según oferta','Taxes on quote'));
    field(offer,'discounts',t('Descuentos según oferta','Discounts on quote'));
    field(offer,'scope',t('Alcance de la oferta','Quote scope'));
    pdf(offer,'offerPdf',t('PDF de la oferta','Quote PDF'));
    const importBox=el(box,'details',null,'sv-offer-import');
    el(importBox,'summary',t('Revisar datos de CSV, Excel o PDF','Review CSV, Excel or PDF data'));
    el(importBox,'p',t('Usa la plantilla de dos columnas en CSV o ábrela en Excel y guárdala como XLSX de una sola hoja. Escribe las fechas como texto AAAA-MM-DD.','Use the two-column CSV template or open it in Excel and save it as a single-sheet XLSX. Enter dates as YYYY-MM-DD text.'));
    const template=el(importBox,'a',t('Descargar plantilla vacía','Download empty template'));
    template.download='oferta-plantilla.csv';
    template.href=link(new Blob([['campo;valor','issuer;','offerRef;','issued;','expires;','quantity;','unit;','amount;','currency;','taxes;','discounts;','scope;'].join('\r\n')],{type:'text/csv'}));
    const csv=el(el(importBox,'label',t('Archivo CSV o XLSX de oferta','Quote CSV or XLSX file'),'sv-field'),'input');
    csv.type='file';csv.accept='.csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    button(importBox,t('Leer texto del PDF de oferta adjunto','Read text from attached quote PDF'),()=>suggest('pdf',uploads.offerPdf.files[0]||storedFiles.offerPdf?.blob));
    const suggestions=el(importBox,'div');
    const importStatus=el(importBox,'small');importStatus.setAttribute('role','status');
    let importToken=0;
    csv.onchange=()=>suggest(csv.files[0]?.name.toLowerCase().endsWith('.xlsx')?'xlsx':'csv',csv.files[0]);
    async function readWorkbook(file){
      const path=/^(?:\[Content_Types\]\.xml|_rels\/\.rels|docProps\/(?:app|core)\.xml|xl\/(?:workbook\.xml|_rels\/workbook\.xml\.rels|styles\.xml|sharedStrings\.xml|theme\/theme1\.xml|worksheets\/sheet1\.xml))$/;
      const entries=await window.FloorPlanPackage.unzip(await file.arrayBuffer(),{
        check:name=>{if(!path.test(name))throw Error('invalid');return name;},
        required:'xl/worksheets/sheet1.xml',entryBytes:262144,totalBytes:1048576,maxEntries:14
      });
      const decode=new TextDecoder('utf-8',{fatal:true});
      const parse=name=>{
        const text=decode.decode(entries.get(name));
        if(!text||/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('invalid');
        const xml=new DOMParser().parseFromString(text,'application/xml');
        if(xml.getElementsByTagNameNS('*','parsererror').length)throw Error('invalid');
        return xml;
      };
      const sheet=parse('xl/worksheets/sheet1.xml');
      const book=parse('xl/workbook.xml');
      const rels=parse('xl/_rels/workbook.xml.rels');
      const tabs=Array.from(book.getElementsByTagNameNS('*','sheet'));
      if(tabs.length!==1||sheet.getElementsByTagNameNS('*','f').length)throw Error('invalid');
      const linkId=tabs[0].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
      const rel=Array.from(rels.getElementsByTagNameNS('*','Relationship')).find(node=>node.getAttribute('Id')===linkId);
      if(!rel||rel.getAttribute('TargetMode')==='External'||!['worksheets/sheet1.xml','/xl/worksheets/sheet1.xml'].includes(rel.getAttribute('Target')))throw Error('invalid');
      const strings=entries.has('xl/sharedStrings.xml')?Array.from(parse('xl/sharedStrings.xml').getElementsByTagNameNS('*','si'),si=>si.textContent):[];
      const cells=new Map();
      for(const cell of sheet.getElementsByTagNameNS('*','c')){
        const key=cell.getAttribute('r');
        const type=cell.getAttribute('t');
        const raw=cell.getElementsByTagNameNS('*','v')[0]?.textContent||'';
        const value=type==='inlineStr'?(cell.getElementsByTagNameNS('*','is')[0]?.textContent||''):
          type==='s'?strings[Number(raw)]:[null,'n','str'].includes(type)?raw:null;
        if(!value)continue;
        if(!/^[AB](?:[1-9]|1[0-2])$/.test(key)||cells.has(key))throw Error('invalid');
        cells.set(key,value);
      }
      if(cells.get('A1')!=='campo'||cells.get('B1')!=='valor')throw Error('invalid');
      const rows=['campo;valor'];
      for(let i=2;i<=12;i++){
        const key=cells.get('A'+i),value=cells.get('B'+i);
        if(!key&&!value)continue;
        if(!key||!/^[A-Za-z]+$/.test(key))throw Error('invalid');
        rows.push(key+';"'+(value||'').replace(/"/g,'""')+'"');
      }
      return window.RubikSiteVisitCore.offerRows(rows.join('\n'));
    }
    async function readPdf(file){
      if(file.size<=0||file.size>limit||await file.slice(0,5).text()!=='%PDF-')throw Error('invalid');
      const lib=await import(new URL('vendor/pdfjs/pdf.min.mjs',document.baseURI).href);
      lib.GlobalWorkerOptions.workerSrc=new URL('vendor/pdfjs/pdf.worker.min.mjs',document.baseURI).href;
      const task=lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,enableXfa:false});
      try{
        const pdf=await task.promise;
        if(pdf.numPages>10)throw Error('capacity');
        const pages=[];
        for(let i=1;i<=pdf.numPages;i++){
          const page=await pdf.getPage(i),content=await page.getTextContent();
          let text='';
          for(const item of content.items){
            if(typeof item.str==='string')text+=item.str+(item.hasEOL?'\n':' ');
            if(text.length>32768)throw Error('capacity');
          }
          pages.push(text);
        }
        return window.RubikSiteVisitCore.offerPdfRows(pages);
      }finally{await task.destroy();}
    }
    async function suggest(kind,file){
      const token=++importToken;
      suggestions.replaceChildren();importStatus.textContent='';
      if(!file){
        if(kind==='pdf')importStatus.textContent=t('Adjunta un PDF de oferta para leerlo.','Attach a quote PDF to read it.');
        return;
      }
      try{
        if(kind==='csv'&&file.size>8192)throw Error('capacity');
        if(kind==='xlsx'&&file.size>1048576)throw Error('capacity');
        const rows=kind==='pdf'?await readPdf(file):kind==='xlsx'?await readWorkbook(file):window.RubikSiteVisitCore.offerRows(await file.text());
        if(token!==importToken||!box.isConnected)return;
        if(!rows.length){
          importStatus.textContent=t('El PDF no contiene campos reconocibles en su capa de texto. Introduce los datos manualmente.','The PDF text layer has no recognizable fields. Enter them manually.');
          return;
        }
        const offered=rows.map(({id,value,page})=>{
          const row=el(suggestions,'label',null,'sv-row');
          const mark=el(row,'input');mark.type='checkbox';
          el(row,'span',fields[id].getAttribute('aria-label')+' · '+display(value)+(page?' · '+t('página','page')+' '+page:''));
          return {id,value,mark};
        });
        button(suggestions,t('Copiar filas seleccionadas','Copy selected rows'),()=>{
          const selected=offered.filter(r=>r.mark.checked);
          for(const row of selected)fields[row.id].value=row.value;
          if(selected.length)status.textContent=t('Hay cambios pendientes de guardar.','There are unsaved changes.');
          importStatus.textContent=selected.length?t('Filas copiadas. Revisa y guarda la evidencia.','Rows copied. Review and save the evidence.'):t('Selecciona al menos una fila.','Select at least one row.');
        });
      }catch{
        if(token===importToken)importStatus.textContent=kind==='pdf'?
          t('No se pudo leer el PDF. Usa un documento de hasta 10 páginas con texto seleccionable.','Could not read the PDF. Use a file with selectable text and up to 10 pages.'):
          t('Archivo inválido. Usa la plantilla de dos columnas y fechas como texto AAAA-MM-DD.','Invalid file. Use the two-column template and YYYY-MM-DD dates as text.');
      }
    }
    const replaces=Boolean(privateRecord&&!matches);
    if(replaces)el(box,'p',t('Esta nota conserva evidencia de otra variante. Al reemplazarla se retirarán los PDF anteriores de la nota.','This note holds evidence for another variant. Replacing it removes the prior PDFs from this note.'));
    const status=el(box,'p');status.setAttribute('role','status');
    for(const input of [...Object.values(fields),...Object.values(uploads)]){
      input.addEventListener('input',()=>{status.textContent=t('Hay cambios pendientes de guardar.','There are unsaved changes.');});
    }
    const showSaved=values=>{
      const today=new Date();
      const date=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
      let message=t('Evidencia local registrada','Local evidence recorded');
      if(values.offerRef){
        if(!values.expires)message+=' · '+t('Vigencia sin documentar','Validity unspecified');
        else if(values.expires<date)message+=' · '+t('Oferta vencida según fecha registrada','Quote expired according to recorded date');
        else message+=' · '+t('Válida hasta','Valid through')+' '+values.expires;
      }
      status.textContent=message;
    };
    if(Object.values(record).some(Boolean))showSaved(record);
    button(box,replaces?t('Reemplazar evidencia anterior','Replace prior evidence'):t('Guardar evidencia comercial','Save commercial evidence'),async e=>{
      const values=Object.fromEntries(Object.entries(fields).map(([id,input])=>[id,input.value.trim()]));
      if(values.manufacturerUrl){
        try{
          const url=new URL(values.manufacturerUrl);
          if(url.protocol!=='https:'||url.username||url.password)throw Error('HTTPS required');
        }catch{
          status.textContent=t('Introduce un enlace HTTPS válido.','Enter a valid HTTPS link.');
          fields.manufacturerUrl.focus();return;
        }
      }
      if(values.expires&&values.issued&&values.expires<values.issued){
        status.textContent=t('La vigencia debe terminar en la fecha de emisión o después.','Validity must end on or after the issue date.');
        return;
      }
      const hasOffer=Boolean(uploads.offerPdf.files[0]||storedFiles.offerPdf)||Object.keys(values).some(id=>!['manufacturer','manufacturerUrl','sheetRef'].includes(id)&&values[id]);
      if(hasOffer&&(!values.issuer||!values.offerRef||!values.issued)){
        status.textContent=t('Indica emisor, documento y fecha para registrar la oferta.','Enter the issuer, document and date to record the quote.');
        return;
      }
      if(!dialog.open||!box.isConnected||!getRecord().notes.some(note=>note.id===n.id&&note.revision===revision()&&note.catalogRef?.hash===ref.hash&&note.catalogRef?.productId===ref.productId&&note.catalogRef?.variantId===ref.variantId))return;
      try{
        const files={...storedFiles};
        for(const [id,picker] of Object.entries(uploads)){
          const file=picker.files[0];
          if(!file)continue;
          if(file.type!=='application/pdf'||file.size<=0||file.size>limit||await file.slice(0,5).text()!=='%PDF-'){
            status.textContent=t('El archivo debe ser un PDF de hasta 10 MB.','Choose a PDF up to 10 MB.');return;
          }
          files[id]={id:crypto.randomUUID(),blob:file};
        }
        await saveCommercial(n.id,ref,values,files,e);
        Object.assign(storedFiles,files);
        try{localStorage.removeItem(key);}catch{}
        showSaved(values);
      }catch{status.textContent=t('No se pudo guardar la evidencia.','Could not save evidence.');}
    });
  }
  function productPicker(parent,n){
    const read=()=>{
      const C=window.RubikCatalogProduct;
      try{
        return C.loadCatalogs(localStorage,window.RubikCatalogUI?.studioId||'local').flatMap(c=>c.products.map(p=>({
          ref:{studioId:c.studioId,catalogId:c.catalogId,revision:c.revision,hash:c.revisionHash,productId:p.productId,variantId:p.variantId??null},
          p,name:c.name,catalog:c
        })));
      }catch{return [];}
    };
    const same=(a,b)=>!!b&&Object.keys(a).every(k=>a[k]===b[k]);
    const options=read(),saved=options.find(o=>same(o.ref,n.catalogRef));
    const box=el(parent,'details',null,'sv-product');
    const label=o=>[o.p.sku,o.p.variantId,o.p.displayName,o.name].filter(Boolean).map(s=>display(s)).join(' · ');
    el(box,'summary',saved?t('Producto vinculado','Linked product')+' · '+display(saved.p.sku||saved.p.displayName):n.catalogRef?
      t('Revisar referencia de catálogo','Review catalogue reference'):t('Vincular producto de Mis catálogos','Link a product from My catalogues'));
    if(n.catalogRef&&!saved)el(box,'p',t('La versión guardada no está disponible en este estudio. Revisa la variante.','The saved version is unavailable in this studio. Check the variant.'));
    if(!saved&&!n.catalogRef)el(box,'small',t('Sin referencia comercial. Una muestra visual no identifica un producto.','No commercial reference. A visual sample does not identify a product.'));
    if(!options.length)el(box,'p',t('Sin productos disponibles en Mis catálogos.','No products available in My catalogues.'));
    const field=el(box,'label',t('Producto y variante','Product and variant'),'sv-field');
    const select=el(field,'select');
    el(select,'option',t('Seleccionar…','Select…')).value='';
    options.forEach((o,i)=>{const opt=el(select,'option',label(o));opt.value=String(i);opt.selected=o===saved;});
    const info=el(box,'p');info.setAttribute('aria-live','polite');
    const sheet=el(box,'details',null,'sv-sheet');
    el(sheet,'summary',t('Ficha comercial','Product sheet'));
    const content=el(sheet,'div');
    sheet.ontoggle=()=>{
      if(!sheet.open)return;
      content.replaceChildren();
      const item=options[select.value],current=read().find(x=>same(x.ref,item?.ref));
      if(!current){el(content,'p',t('Revisa la versión del catálogo.','Check catalogue version.'));return;}
      const {p,catalog}=current;
      const data=window.RubikCatalogProduct.sheet(catalog,p.productId,p.variantId,{lang:t('es','en')});
      el(content,'strong',display(data.title));
      for(const notice of data.notices)el(content,'p',display(notice));
      el(content,'p',t('Tarifa del catálogo. No es una oferta ni una partida BCCA.','Catalogue rate. Not an offer or a BCCA item.'));
      const dl=el(content,'dl');
      for(const [,key,value] of data.rows){
        el(dl,'dt',display(key));el(dl,'dd',display(String(value??''))||t('Pendiente','Pending'));
      }
      el(dl,'dt',t('Acabado','Finish'));el(dl,'dd',p.finish?display(p.finish):t('Sin especificar','Not specified'));
      if(n.id&&same(current.ref,n.catalogRef))supplierEvidence(content,getRecord().notes.find(note=>note.id===n.id)||n,current.ref);
    };
    const saveSelection=button(box,t('Guardar referencia','Save reference'),e=>run(async()=>{
      const o=options[select.value];
      if(o)await linkProduct(n.id,o.ref,()=>read().some(x=>same(x.ref,o.ref)),e);
    }));
    if(!n.id){
      saveSelection.hidden=true;
      button(box,t('Crear nota para esta superficie','Create note for this surface'),()=>{
        const o=options[select.value];
        create({roomId:n.roomId,files:{}},n.surface,o?{ref:o.ref,label:label(o),valid:()=>read().some(x=>same(x.ref,o.ref))}:null);
      });
    }
    if(n.catalogRef)button(box,t('Desvincular','Unlink'),e=>run(()=>linkProduct(n.id,null,()=>true,e)));
    select.onchange=()=>{
      const o=options[select.value];
      sheet.open=false;content.replaceChildren();sheet.hidden=!o;
      saveSelection.disabled=!o||o===saved;
      info.textContent=o?[o.p.manufacturer,o.p.collection,o.p.commercial?.unit,'v'+o.ref.revision].filter(Boolean).map(v=>display(v)).join(' · '):'';
    };
    field.hidden=!options.length;saveSelection.hidden=!n.id||!options.length;
    select.onchange();
    el(box,'small',n.id?t('Solo esta nota. No cambia el modelo ni el presupuesto.','This note only. Does not change the model or budget.'):
      t('Consulta la ficha. Para guardar una referencia añade antes una nota de visita.','Preview the sheet. Add a visit note to save a reference.'));
  }
  function context(card,n){
    const d=el(card,'details');
    el(d,'summary',t('Datos y vistas del proyecto','Project data and views'));
    d.ontoggle=()=>{
      if(!d.open)return;
      d.replaceChildren(d.firstElementChild);
      const room=n.roomId&&app.project.rooms.find(r=>r.id===n.roomId);
      const options=targets(n.roomId),target=S.resolve(options,n.surface);
      const useFloor=!n.surface||n.surface.kind==='floor';
      const materialId=useFloor?room?.floorMaterialId:['band','floorZone'].includes(n.surface?.kind)?null:target?.materialId;
      const material=materialId&&app.project.materials?.find(m=>m.id===materialId);
      let floor,budget,story,cost;
      try{if(room)floor=window.FloorPlanQuantities?.room(app.project,room)?.floor;}catch{}
      try{
        budget=window.FloorPlanBudgetUI?.current?.();
        if(useFloor&&room&&material&&budget?.saved)cost=window.FloorPlanBudgetUI?.visitFloorCost?.(room.id);
      }catch{}
      try{story=app.storyTargets?.();}catch{}
      el(d,'p',room?t('Estancia vinculada','Linked room')+' · '+display(room.name):t('Zona sin vincular al plano','No linked room on plan'));
      if(n.surface)el(d,'strong',surfaceLabel(n.surface,options));
      if(target)mark(d,room,target,n.surface);
      else if(n.surface)el(d,'p',t('Superficie sin confirmar','Area unconfirmed'));
      if(['band','floorZone'].includes(n.surface?.kind)&&target)compareBands(d,n);
      if(['wall','band'].includes(n.surface?.kind)&&!target){
        el(d,'p',t('El muro ya no se puede identificar. Revisa el plano.','Wall could not be identified. Review the plan.'));return;
      }
      el(d,'p',(useFloor?t('Suelo','Floor'):t('Acabado','Finish'))+' · '+(material?.name?display(material.name):t('Sin material vinculado','No linked material')));
      if(target&&n.surface&&n.revision===revision())productPicker(d,n);
      if(!n.surface)el(d,'p',floor?.status==='measured'&&Number.isFinite(floor.areaM2)?
        t('Superficie del plano','Area on plan')+' · '+floor.areaM2+' m²':
        t('Superficie sin confirmar','Area unconfirmed'));
      if(cost&&cost.materialId===material?.id&&Number.isFinite(cost.net)&&Number.isFinite(cost.unitPrice)){
        const eur=new Intl.NumberFormat(t('es-ES','en-GB'),{style:'currency',currency:'EUR'});
        el(d,'p',t('Suelo de la estancia · sin IVA','Room flooring · excl. VAT')+' · '+eur.format(cost.net)+' · '+eur.format(cost.unitPrice)+'/m² · '+cost.waste+t(' % merma','% waste'));
        el(d,'small',t('Partida revisada en Presupuestar. No valora la intervención descrita en la nota.','Reviewed flooring item in Budget. Excludes the work described in the note.'));
      }else el(d,'p',budget?.saved?t('Presupuesto guardado para el proyecto. Sin precio vinculado a esta nota.','Saved project budget. No price linked to this note.'):
        t('Sin presupuesto guardado disponible. Precio pendiente.','No saved budget available. Price pending.'));
      const evolution=el(d,'p',t('Consultando el plan de obra…','Checking construction plan…'));
      (async()=>{
        try{
          const snap=await window.FloorPlanConstructionContext?.snapshot();
          if(!snap||snap.entry.id!==app.entryId||snap.recordError||snap.duplicate)throw Error();
          const state=window.FloorPlanConstructionUI.planState(snap);
          evolution.textContent=state.result==='match'?t('Plan de obra vigente. Ejecución sin acreditar por esta nota.','Current construction plan. Note does not prove execution.'):
            state.result==='absent'?t('Sin plan de obra.','No construction plan.'):t('Plan por revisar.','Plan needs review.');
        }catch{evolution.textContent=t('Plan de obra sin verificar.','Construction plan unverified.');}
      })();
      const tools=el(d,'div',null,'sv-note-tools');
      const open=(label,fn)=>button(tools,label,()=>run(async()=>{await fresh();await fn();}));
      if(app.project.rooms.length||app.project.walls?.length){
        if(window.FloorPlanMoodboardUI)open(t('Material board del proyecto','Project material board'),()=>window.FloorPlanMoodboardUI.open({visitRoomId:room?.id}));
        if(window.RubikRenderFlow)open(t('Render · preparar vista para IA','Render · prepare view for AI'),
          ()=>window.RubikRenderFlow.open({origin:'visit',visitRoomId:room?.id}));
        if(!room)el(d,'p',t('Vistas generales. Elige la cámara en Render.','Project views. Choose a camera in Render.'));
      }else el(d,'p',t('Falta el plano para preparar vistas.','Add a plan to prepare views.'));
      if(story?.state==='ready'&&story.pairs?.length&&window.FloorPlanStoryLayersUI){
        const variants=select(d,t('Variante del proyecto','Project variant'),'variant');
        for(const p of story.pairs)el(variants,'option',display(p.after.name)).value=p.after.id;
        const b=open(t('Antes y después','Before and after'),()=>window.FloorPlanStoryLayersUI.open({after:variants.value}));
        d.append(b);
      }else el(d,'p',t('Antes y después requiere un original y una variante comparables.','Before and after requires a comparable original and variant.'));
    };
  }
  function list(){
    const notes=[...(getRecord().notes||[])].reverse().sort((a,b)=>Number(b.highlight)-Number(a.highlight));
    action(body);
    for(const n of notes){
      const card=el(body,'section',null,'sv-card sv-note');
      if(n.highlight)el(card,'span',t('DESTACADA','HIGHLIGHTED'),'sv-kicker');
      el(card,'h3',place(n.zone)+' · '+display(n.room));
      el(card,'small',display(n.author)+' · '+new Date(n.at).toLocaleString(t('es-ES','en-GB')));
      if(n.surface)el(card,'strong',n.revision===revision()?surfaceLabel(n.surface,targets(n.roomId)):t('Superficie por revisar','Surface to review'));
      if(n.text)el(card,'p',display(n.text),'sv-note-text');
      if(n.files.audio)play(card,n.files.audio.blob);
      shareButton(card,n);
      if(n.revision===revision())context(card,n);
    }
  }
  function shareButton(parent,n){
    if(n.revision!==revision()){
      el(parent,'p',t('El plano ha cambiado. Revisa esta nota antes de compartir.','Plan changed. Check this note before sharing.'),'sv-alert');
      if(n.zone)button(parent,t('Revisar como nota nueva','Review as new note'),()=>create(n));
      return;
    }
    button(parent,t('Compartir nota','Share note'),()=>run(async()=>{await fresh();prepare(n);}), 'sv-share');
  }
  function prepare(n){
    reset(t('Preparar envío','Prepare to share'));
    const card=el(body,'section',null,'sv-card');
    el(card,'h3',display(n.room));
    el(card,'p',t('Elige qué incluir. Comprueba el contenido y los metadatos del audio original. Las fotos y el proyecto quedan fuera.',
      'Choose what to include. Check the original audio and its metadata. Photos and project are excluded.'));
    function check(title,name){const c=toggle(card,title);c.name=name;c.onchange=update;return c;}
    const where=check(t('Nombre de la zona','Area name'),'includeRoom');
    const area=n.surface&&check(t('Superficie o detalle','Surface or detail'),'includeSurface');
    const words=n.text&&check(t('Anotación','Written note'),'includeText');
    if(words)el(card,'p',display(n.text),'sv-note-text');
    const audio=n.files.audio?.blob;
    const voice=audio&&check(t('Audio original','Original audio'),'includeAudio');
    if(voice)play(card,audio);
    const preview=el(card,'p','','sv-alert sv-note-text');
    const saveFile=button(card,t('Descargar selección','Download selection'),()=>run(download));
    button(foot,t('Volver','Back'),review);
    const share=button(foot,t('Compartir…','Share…'),()=>run(send),'sv-main');share.id='svShare';
    function selection(){
      const payload={};
      let surfaceText='';
      if(area?.checked){
        surfaceText=surfaceLabel(n.surface,targets(n.roomId));
        if(n.surface.kind==='floorZone'){
          const m=floorMeasure(n.roomId,[n.surface]);
          surfaceText+=' · '+(m?t('Área propuesta','Proposed area')+' '+m.assignedM2.toLocaleString(t('es-ES','en-GB'),{maximumFractionDigits:6})+' m²':t('Superficie sin confirmar','Area unconfirmed'));
        }
        if(n.surface.kind==='band'){
          const m=measure(n.roomId,n.surface);
          surfaceText+=' · '+(m?t('Área neta propuesta','Proposed net area')+' '+m.netAreaM2.toLocaleString(t('es-ES','en-GB'),{maximumFractionDigits:6})+' m²':t('Superficie sin confirmar','Area unconfirmed'));
        }
      }
      const text=[where.checked&&display(n.room),surfaceText,words?.checked&&display(n.text)].filter(Boolean).join('\n');
      if(text)payload.text=text;
      if(voice?.checked)payload.files=[new File([audio],'RUBIK-audio.'+(ext(audio)||'bin'),{type:audio.type})];
      return payload;
    }
    function update(){
      const data=selection(),ok=words?.checked||voice?.checked;
      saveFile.disabled=!ok;share.disabled=true;
      notice.textContent='';
      preview.textContent=ok?[data.text,data.files?.[0].name].filter(Boolean).join('\n'):t('Selecciona texto o audio.','Select text or audio.');
      if(!ok)return;
      try{share.disabled=!navigator.share||!(navigator.canShare?navigator.canShare(data):!data.files);}catch{}
      if(share.disabled)notice.textContent=t('Descarga la selección para adjuntarla en tu aplicación.','Download your selection and attach it in your app.');
    }
    async function send(){
      const data=selection();
      await fresh();
      try{
        await navigator.share(data);
        notice.textContent=t('Selección compartida con la aplicación. Recepción sin confirmar.','Shared with the app. Receipt unconfirmed.');
      }catch(e){
        notice.textContent=e.name==='AbortError'?t('Envío cancelado','Sharing cancelled'):t('No se pudo compartir. Descarga la selección.','Sharing failed. Download the selection.');
      }
    }
    async function download(){
      const {files,text}=selection(),file=files?.[0];
      const bytes=text&&new TextEncoder().encode(text);
      let blob=file||new Blob([bytes],{type:'text/plain;charset=utf-8'}),name=file?.name||'RUBIK-nota.txt';
      if(bytes&&file){
        const entries=new Map([['RUBIK-nota.txt',bytes],[file.name,await file.arrayBuffer()]]);
        blob=window.FloorPlanPackage.zip(entries,{check:key=>{if(!entries.has(key))throw Error('file');}});
        name='RUBIK-nota.zip';
      }
      await fresh();
      const a=el(body,'a');a.href=link(blob);a.download=name;a.click();a.remove();
    }
    update();
  }
  return {action,list,stop,shareButton,products};
};
