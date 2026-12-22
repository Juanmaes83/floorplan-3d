/* RUBIK SOTA · Corte 2 · Render y estilos · «Preparar una entrega desde una vista» (encargo 5bda9361).
   UNA galería de Render, abierta desde Visor 3D, Entregar, la Presentación editable y el capítulo del reproductor:
   1 · Elegir vista: tarjetas con miniatura REAL (vista 3D del proyecto), nombre, alcance (Proyecto · Planta · Estancia)
       y planta cuando ayuda a distinguir. Las paradas son las de la Presentación (FloorPlanPresentationCore; en un
       edificio, las de cada planta, con IDs por planta). Cada tarjeta dice si falta capturar o si cambió la revisión.
   2 · Ajustar: «Ajustar encuadre» abre el visor y devuelve la pose a la misma tarjeta; la salida (Captura · Escena para
       Blender · Imagen con IA) muestra sólo sus ajustes: ambiente y píxeles, alcance de la escena o los seis estilos.
       Cambiar de estilo o de salida NO mueve la cámara ni cambia la vista elegida.
   3 · Revisar y entregar: previa de la vista elegida, PNG con el compositor de entrega, vista limpia + instrucciones
       para otro proveedor, ZIP de Blender con la cámara de la vista (RubikSceneExport) e Imagen con IA con el original
       al lado (FloorPlanAIRender: consentimiento, código y coste en su propio diálogo; abrir esta pantalla no pide nada).
   Identidad: entrada, proyecto/planta, revisión (FloorPlanGuide.revision de ESA planta), alcance y parada. Un resultado
   cuya fuente cambió durante la preparación se descarta y se dice. Al cerrar (Volver, Escape, fallo) se recupera la
   planta, la cámara, el ambiente, el modo 2D/3D y el foco del origen; si se abrió otro proyecto, se respeta. */
(function(){
 'use strict';
 const app=window.FloorPlanApp,PV=window.FloorPlanProjectViews,Core=window.FloorPlanPresentationCore;if(!app||!PV||!Core)return; // View3D llega después (módulo): se usa sólo al abrir.
 const lang=()=>typeof LANG==='string'?LANG:'es';
 const tx=(es,en,zh)=>({es,en,zh})[lang()]||es;
 const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;parent?.append(n);return n;};
 const btn=(text,parent,id,cls='btn')=>{const b=el('button',text,parent,cls);b.type='button';if(id)b.id=id;return b;};
 const nextFrame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 const code=r=>r&&window.FloorPlanReviewNotes?.versionCode?FloorPlanReviewNotes.versionCode(r):'—';
 const projectName=()=>typeof nm==='function'?nm(app.project.name):app.project.name;
 const slug=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w]+/g,'-').replace(/^-|-$/g,'').toLowerCase().slice(0,40)||'vista';
 const kb=n=>n<1048576?Math.max(1,Math.round(n/1024))+' KB':(n/1048576).toFixed(2).replace('.',lang()==='en'?'.':',')+' MB';
 const roomLabel=r=>r?(typeof roomDisplay==='function'?roomDisplay(r):typeof nm==='function'?nm(r.name):r.id):'';
 const B=()=>window.FloorPlanBuildingUI;
 const activeLevel=()=>app.levelContext?.levelId||null;
 const presenting=()=>!!(window.FloorPlanPresentation?.active&&FloorPlanPresentation.plan);
 const STYLES=()=>window.RubikRenderStyles?.STYLES||[];
 const ENVS=()=>[['studio',tx('Estudio','Studio','影棚')],['garden',tx('Jardín','Garden','花园')],['city',tx('Ciudad','City','城市')]];
 const LIGHTS=()=>(saved?.mode==='presentation'?[]:[['view',tx('La del visor','As in the viewer','与查看器相同')]]).concat([['neutral',tx('Neutra','Neutral','中性')],['warm',tx('Cálida','Warm','暖色')]]);
 // Píxeles de la vista limpia: dibujados en nativo por la vista 3D. 4K supera su límite de captura (≈ 4,9 MP): se
 // ofrece reescalado desde 2K y se dice.
 const SIZES=[{key:'hd',name:'HD',width:1600,height:900},{key:'2k',name:'2K',width:2560,height:1440}];
 const OUTPUTS=()=>[['capture',tx('Captura','Capture','截图'),tx('PNG del modelo','Model PNG','模型 PNG')],['blender',tx('Escena para Blender','Scene for Blender','Blender 场景'),'ZIP · GLB'],['ai',tx('Imagen con IA','AI image','AI 图片'),tx('Antes / después','Before / after','前 / 后')]];
 const SCOPE=()=>({project:tx('Proyecto','Project','\u9879\u76ee'),level:tx('Planta','Level','\u697c\u5c42'),room:tx('Estancia','Room','\u623f\u95f4'),free:tx('Vista libre','Free view','\u81ea\u7531\u89c6\u56fe'),facade:tx('Fachada','Façade','\u7acb\u9762')});
 const ERR=e=>e?.message||String(e);
 const Cancelled=()=>Object.assign(Error('cancelled'),{cancelled:true});

 // ---------- estado ----------
 let restoration=null,saved=null,cards=[],sel=null,output='capture',env='studio',light='view',styleId='natural',size='hd',busy=false,op=null,epoch=0,lightApplied='view',returnFocus=null,adjusting=null,message='';
 const captures=new Map(),scenes=new Map();let captureSeq=0; // por tarjeta (clave estable: planta + parada)
 const dlg=el('dialog',undefined,document.body,'render-flow');dlg.id='renderFlowDialog';dlg.setAttribute('data-assistant-inline','');dlg.setAttribute('aria-labelledby','renderFlowTitle');
 {const l=document.createElement('link');l.rel='stylesheet';l.href='css/render-flow.css';document.head.append(l);}

 // ---------- fuente: paradas de la Presentación (o del edificio) y revisión de cada planta ----------
 function revisions(){
  const m=new Map([[activeLevel(),FloorPlanGuide.revision(app.project)]]);
  const s=B()?.presentationSources?.();if(s)for(const l of s.levels)if(l.levelId!==activeLevel())m.set(l.levelId,l.revision);
  return m;}
 const projectOfLevel=levelId=>{if(!levelId||levelId===activeLevel())return app.project.id;return B()?.presentationSources?.()?.levels.find(l=>l.levelId===levelId)?.project.id||null;};
 const levelRev=(levelId,map=revisions())=>map.get(levelId||activeLevel())??map.get(activeLevel());
 function source(){
  if(presenting()){const plan=FloorPlanPresentation.plan,s=B()?.presentationSources?.();return {plan,levels:s?.levels||null,frozen:true};}
  const s=B()?.presentationSources?.();
  if(s&&s.levels.length>=2){
   const selection=[];
   for(const l of [...s.levels].sort((a,b)=>a.order-b.order)){
    let kept=null;try{const raw=localStorage.getItem(Core.key(app.entryId,l.project.id)),j=raw&&JSON.parse(raw);kept=j?.projectId===l.project.id&&Array.isArray(j.roomIds)?j.roomIds:null;}catch{}
    const pick=FloorPlanProjectVisual.automaticRoomIds({geometry:l.geometry,project:l.project,saved:kept});for(const roomId of pick.roomIds)selection.push({levelId:l.levelId,roomId});}
   const plan=Core.createBuilding(s.building,s.levels,app.entryId,selection);if(plan)return {plan,levels:s.levels};}
  return {plan:PV.plan(),levels:null};}
 /* ENT-13 · «Fachada y acceso»: una tarjeta por fachada que el modelo demuestra (FloorPlanPresentationElevation, la
    misma lectura que la Presentación), con una cámara exterior a la altura de los ojos, ligeramente oblicua, que encuadra
    el ancho de la fachada y su planta baja. Sólo en una planta suelta (en un edificio, «Vista 3D actual» o «Ajustar»).
    La cámara se calcula aquí, en el marco de la vista 3D (origen en el centro de la geometría, metros). */
 const CARDINAL_EN={norte:'north',noreste:'north-east',este:'east',sureste:'south-east',sur:'south',suroeste:'south-west',oeste:'west',noroeste:'north-west'};
 function lookQuat(pos,target){const f=norm3([target[0]-pos[0],target[1]-pos[1],target[2]-pos[2]]),r=norm3([-f[2],0,f[0]]),u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
  const m00=r[0],m01=u[0],m02=-f[0],m10=r[1],m11=u[1],m12=-f[1],m20=r[2],m21=u[2],m22=-f[2],t=m00+m11+m22;let x,y,z,w;
  if(t>0){const S=Math.sqrt(t+1)*2;w=S/4;x=(m21-m12)/S;y=(m02-m20)/S;z=(m10-m01)/S;}else if(m00>m11&&m00>m22){const S=Math.sqrt(1+m00-m11-m22)*2;w=(m21-m12)/S;x=S/4;y=(m01+m10)/S;z=(m02+m20)/S;}
  else if(m11>m22){const S=Math.sqrt(1+m11-m00-m22)*2;w=(m02-m20)/S;x=(m01+m10)/S;y=S/4;z=(m12+m21)/S;}else{const S=Math.sqrt(1+m22-m00-m11)*2;w=(m10-m01)/S;x=(m02+m20)/S;y=(m12+m21)/S;z=S/4;}
  return [x,y,z,w];}
 function norm3(v){const l=Math.hypot(...v)||1;return v.map(x=>x/l);}
 function facadePose(c){const G=app.geometry?.center;if(!G)return null;const f=c.frame,n=c.normalPlan,t=c.tangentPlan,fov=50,aspect=16/9,eye=1.6;
  const dot=(p,v)=>p.x*v[0]+p.y*v[1],ft=dot(f.centerMm,t),fn=dot(c.centerMm||f.centerMm,n),pm={x:t[0]*ft+n[0]*fn,y:t[1]*ft+n[1]*fn}; // en el plano de la fachada (frame.centerMm es el centro del edificio)
  const centre=[(pm.x-G.x)/1000,0,(pm.y-G.y)/1000],w=Math.max(1,f.widthMm/1000),h=Math.min(Math.max(2.4,f.heightMm/1000),4.2);
  const tv=Math.tan(fov*Math.PI/360),d=Math.max(4,(w/2*1.12)/(tv*aspect),(h*.62)/tv);
  const target=[centre[0],Math.min(h/2,eye),centre[2]],position=[centre[0]+n[0]*d+t[0]*d*.18,eye,centre[2]+n[1]*d+t[1]*d*.18];
  return {position,target,fov,quaternion:lookQuat(position,target),aspect};}
 function facadeCards(){const E=window.FloorPlanPresentationElevation;if(!E||((app.levelContext?.levels?.length??app.levelContext?.levels??1)>1))return [];
  let d;try{d=E.derive({levels:[{levelId:activeLevel(),project:app.project,geometry:app.geometry,offsetMm:{x:0,y:0},elevationMm:0}],northOffsetDeg:app.project.site?.northOffsetDeg});}catch{return [];}
  if(!d?.supported)return [];const rev=levelRev(activeLevel());
  return d.candidates.map(c=>{const pose=facadePose(c);if(!pose)return null;const card=c.cardinal?(lang()==='es'?c.cardinal:CARDINAL_EN[c.cardinal]||c.cardinal):'';
   return {key:'facade|'+c.id,stopId:c.id,stop:null,kind:'facade',facadeId:c.id,isDefault:c.id===d.defaultId,levelId:activeLevel(),levelName:'',roomId:null,label:tx('Fachada ','Façade ','\u7acb\u9762 ')+c.letter+(card?' · '+card:''),scope:'facade',revision:rev,projectId:app.project.id,pose:null,facadePose:pose,thumb:null,thumbRev:null};}).filter(Boolean).sort((a,b)=>b.isDefault-a.isDefault);} // la fachada principal (más huecos reales) primero
 function buildCards(){
  const src=source(),plan=src.plan;if(!plan)return [];
  const multi=(plan.levels?.length||0)>1;
  const projectOf=levelId=>src.levels?.find(l=>l.levelId===levelId)?.project||app.project;
  const levelOf=levelId=>plan.levels?.find(l=>l.levelId===levelId);
  const list=plan.stops.map(s=>{const proj=projectOf(s.levelId),room=s.kind==='room'?proj.rooms.find(r=>r.id===s.roomId):null,lv=levelOf(s.levelId);
   return {key:(s.levelId||'-')+'|'+s.id,stopId:s.id,stop:s,kind:s.kind,levelId:s.levelId||activeLevel(),levelName:multi?(lv?.name||s.levelName||''):'',roomId:s.roomId||null,
    label:s.kind==='room'?(roomLabel(room)||tx('Estancia','Room','房间')):tx('Vista general','Overview','总览'),scope:s.kind==='room'?'room':multi?'level':'project',
    revision:lv?.revision||plan.revision||levelRev(s.levelId),projectId:lv?.projectId||plan.projectId||app.project.id,pose:null,thumb:null,thumbRev:null};});
  // Miniaturas ya preparadas en esta sesión (Entregar → Generar imágenes) de la misma revisión: se reutilizan.
  if(!multi&&PV.status()==='ready')for(const v of PV.current()){const c=list.find(x=>x.stopId===v.id);if(c){c.thumb=v.dataUrl;c.thumbRev=c.revision;}}
  return list;}
 const fresh=(x,map)=>!!x&&app.entryId===saved?.entryId&&levelRev(x.levelId,map)===x.revision;
 function cardState(c,map){if(!fresh(c,map))return 'stale';if(!c.thumb)return 'missing';return c.thumbRev===c.revision?'ok':'stale';}

 // ---------- visor ----------
 async function settle(token){for(let i=0;i<900;i++){if(token!==undefined)alive(token);const m=View3D.lifecycleMetrics;if(m&&!m.animating&&!m.flying&&!m.pendingAssets)return;await new Promise(r=>setTimeout(r,50));}throw Error(tx('La vista 3D no terminó de cargar. Vuelve a intentarlo.','The 3D view did not finish loading. Try again.','三维视图未完成加载，请重试。'));}
 const alive=my=>{if(my!==epoch||!dlg.open&&!adjusting)throw Cancelled();};
 async function showLevel(levelId,my){
  if(!levelId||activeLevel()===levelId)return;
  B()?.presentLevel(levelId);
  if(activeLevel()!==levelId)throw Error(tx('No se pudo cambiar de planta; no se ha preparado nada.','Could not change level; nothing was prepared.','无法切换楼层；未准备任何内容。'));
  await nextFrame();await settle();alive(my);}
 const cameraOf=c=>c.pose||c.goPose;
 const samePose=(a,b,eps=1e-6)=>!!a&&!!b&&a.position.every((v,i)=>Math.abs(v-b.position[i])<eps)&&a.target.every((v,i)=>Math.abs(v-b.target[i])<eps)&&Math.abs(a.fov-b.fov)<eps;
 async function goTo(c,my){
  await showLevel(c.levelId,my);
  // Una cámara por tarjeta: la pose confirmada («Ajustar») o, si no se ajustó, la de su parada tal como se vio la primera
  // vez. Miniatura, PNG, ZIP (RUBIK_camera y referencia) y fuente de la IA usan exactamente esa pose.
  // presentationGo siempre: aplica el corte de muros y el encuadre de SU parada; después se fija la pose exacta.
  if(c.kind==='facade'){const ov=cards.find(x=>x.kind==='overview');if(ov)await View3D.presentationGo(ov.stop,true);await nextFrame();if(!c.goPose)c.goPose=c.facadePose;} // ENT-13: muros completos (vista general) y la cámara exterior
  else if(c.kind!=='current'){await View3D.presentationGo(c.stop,true);await nextFrame();if(!c.pose&&!c.goPose){await settle();alive(my);c.goPose=View3D.presentationPose();}}
  const want=cameraOf(c);for(let i=0;i<3;i++){View3D.presentationRestorePose(want);await nextFrame();if(samePose(View3D.presentationPose(),want))break;}
  await nextFrame();await settle();alive(my);}
 async function ambience(my){
  if(View3D.environment3D!==env)View3D.setEnvironment3D(env);
  if(light!==lightApplied){
   if(light==='view'){const pose=View3D.presentationPose();View3D.presentationRestore(saved.state);saved.state=View3D.presentationCapture();View3D.presentationRestorePose(pose);}
   else await View3D.setPresentationLightPreset(light);
   lightApplied=light;}
  await nextFrame();await settle();alive(my);}
 const camText=p=>p?`x ${p.position[0].toFixed(2)} · y ${p.position[1].toFixed(2)} · z ${p.position[2].toFixed(2)} · ${Math.round(p.fov)}°`:'';

 // ---------- abrir y volver ----------
 async function open(opts={}){
  if(dlg.open||adjusting)return false;
  const focus=opts.returnFocus||document.activeElement,entry=app.entryId,level=activeLevel(),area=window.FloorPlanProfessionalUI?.area;
  // A queued close can still be returning the viewer to 2D. Let it finish before taking control for a new view.
  if(saved&&!restoration)await new Promise(resolve=>dlg.addEventListener('close',resolve,{once:true}));
  if(restoration)await restoration;
  if(dlg.open||adjusting||entry!==app.entryId||level!==activeLevel()||area!==window.FloorPlanProfessionalUI?.area||opts.expected&&!opts.expected())return false;
  returnFocus=focus;const my=++epoch;message='';
  const mode=presenting()?'presentation':'editor';
  saved={origin:opts.origin||'viewer',mode,onReturn:opts.onReturn||null,viewMode:app.viewMode,env:window.View3D?.environment3D,entryId:app.entryId,levelId:activeLevel(),state:null,view:null,pose:null,
   light:window.View3D?.presentationLight?.preset||'off',suspended:!!window.View3D?.suspended,area:window.FloorPlanProfessionalUI?.area,request:opts.stopId||null,note:opts.note||''};
  env=saved.env||'studio';light=mode==='presentation'?(saved.light==='warm'?'warm':'neutral'):'view';lightApplied=mode==='presentation'?light:'view';
  captures.clear();scenes.clear();cards=[];sel=null;output=opts.initialOutput==='ai'?'ai':'capture';
  dlg.replaceChildren();const w=el('p',tx('Abriendo la vista 3D…','Opening the 3D view…','正在打开三维视图…'),dlg,'render-flow-loading');w.id='renderFlowStatus';w.setAttribute('role','status');
  const progress=el('progress',undefined,dlg,'ent-loading');
  progress.setAttribute('aria-labelledby',w.id);
  btn(tx('Cancelar y volver','Cancel and return','取消并返回'),dlg,'renderFlowCancelLoad').onclick=()=>dlg.close();
  dlg.showModal();
  try{
   if(!window.View3D)throw Error(tx('La vista 3D no está disponible en este dispositivo.','The 3D view is not available on this device.','此设备不支持三维视图。'));
   if(saved.suspended)View3D.setSuspended(false);
   if(app.viewMode!=='3d'){const session=saved;session.starting=Promise.resolve(setView('3d'));await session.starting;alive(my);}
   if(app.viewMode!=='3d'||View3D.contextAvailable===false)throw Error(tx('La vista 3D no está disponible en este dispositivo: Render necesita el 3D real del proyecto. Puedes seguir revisando el vídeo o el plano.','The 3D view is not available on this device: Render needs the project\'s real 3D. You can keep reviewing the video or the plan.','此设备不支持三维视图。'));
   alive(my);
   w.textContent=opts.stopId==='facade'?tx('Preparando la fachada…','Preparing the facade…','正在准备立面…'):tx('Cargando geometría y materiales…','Loading geometry and materials…','正在载入几何和材质…');
   await settle(my);alive(my);
   const pose=View3D.presentationPose(),thumb=View3D.deliveryShot({width:480,height:270,frame:false});
   saved.pose=pose;
   if(mode==='presentation')saved.view=View3D.presentationViewState();else saved.state=View3D.presentationCapture();
   cards=buildCards();
   cards.push(...facadeCards());
   cards.push({key:'current',stopId:null,kind:'current',levelId:activeLevel(),levelName:(app.levelContext?.levels||1)>1?app.levelContext.levelName:'',roomId:null,label:tx('Vista 3D actual','Current 3D view','当前三维视图'),scope:'free',revision:levelRev(activeLevel()),projectId:app.project.id,pose,thumb:thumb.dataUrl,thumbRev:levelRev(activeLevel())});
   sel=pick(saved.request)||cards[0];
   if(opts.origin==='visit'){
    const match=opts.visitRoomId&&cards.find(c=>c.kind==='room'&&c.projectId===app.project.id&&c.roomId===opts.visitRoomId&&c.levelId===activeLevel());
    if(match){sel=match;saved.visitRoomId=match.roomId;}
    else message=tx('Esta zona no tiene una cámara vinculada. Elige una vista del proyecto.','This area has no linked camera. Choose a project view.','');
   }
   if(saved.request&&!pick(saved.request))message=tx('Este tramo no tiene una vista asociada que se pueda comprobar: elige una vista.','This part has no view that can be verified: choose a view.','此片段没有可验证的视图：请选择视图。');
  }catch(e){if(my!==epoch)return false;draw(e.cancelled?'':ERR(e));return false;}
  if(my!==epoch)return false;
  draw(message||saved.note);focusSelected(true);
  // Miniaturas reales: primero la elegida; después las que falten. Seleccionar o cambiar de salida sigue disponible.
  run(tx('Preparando miniaturas reales…','Preparing real thumbnails…','正在准备真实缩略图…'),async my=>{
   const order=[sel,...cards.filter(c=>c!==sel&&!c.thumb)];if(sel.thumb&&sel.kind!=='current'&&cardState(sel)==='ok')order.shift();
   let i=0;for(const c of order){alive(my);i++;status(tx(`Miniatura ${i} de ${order.length} · ${c.label}…`,`Thumbnail ${i} of ${order.length} · ${c.label}…`,`缩略图 ${i}/${order.length} · ${c.label}…`));await thumbOf(c,my);paintCard(c);}
   await goTo(sel,my);return tx('Miniaturas listas. La vista 3D muestra la vista elegida.','Thumbnails ready. The 3D view shows the chosen view.','缩略图已就绪。');},{viewer:true,quiet:true});
  return true;}
 function pick(request){
  if(!request)return null;
  if(request==='apertura'||request==='overview')return cards.find(c=>c.kind==='overview')||null;
  // AE-1 · «Fachada y acceso» desde Entregar: la fachada propuesta (o la primera); en un edificio, la vista 3D actual, donde el
  // profesional la marca como exterior (ENT-13).
  if(request==='facade')return cards.find(c=>c.kind==='facade'&&c.isDefault)||cards.find(c=>c.kind==='facade')||cards.find(c=>c.kind==='current')||null;
  return cards.find(c=>c.stopId===request||c.key===request)||null;}
 async function restore(){
  if(!saved)return;const s=saved;saved=null;epoch++;
  if(s.starting)await s.starting.catch(()=>{});
  window.RubikSceneExport?.cancelSelection?.();
  try{await op;}catch{}
  if(adjusting){adjusting.bar.remove();adjusting=null;}
  const same=app.entryId===s.entryId;
  try{if(same&&s.levelId&&activeLevel()!==s.levelId){B()?.presentLevel(s.levelId);await nextFrame();await settle().catch(()=>{});}}catch{}
  try{if(same&&s.mode==='presentation'){if(s.view)View3D.presentationRestoreView(s.view);if(['neutral','warm'].includes(s.light)&&View3D.presentationLight.preset!==s.light)await View3D.setPresentationLightPreset(s.light);}
   else if(same&&s.state){View3D.presentationRestore(s.state);if(s.pose)View3D.presentationRestorePose(s.pose);}
   else if(s.state)View3D.presentationRestore(null);/* otro proyecto: sólo se retira la luz y el corte de la preparación; cámara y vista son las del proyecto nuevo */}catch{}
  try{if(window.View3D&&View3D.environment3D!==s.env&&s.env){View3D.setEnvironment3D(s.env);const e=document.getElementById('env3d');if(e)e.value=s.env;}}catch{}
  try{if(same&&s.viewMode!=='3d'&&app.viewMode!==s.viewMode)await setView(s.viewMode);}catch{}
  try{if(s.suspended&&window.FloorPlanProfessionalUI?.area===s.area)View3D.setSuspended(true);}catch{}
  return s;}
 // «restoring»: el visor vuelve a su planta, vista, luz y suspensión de origen; al terminar, el foco vuelve al botón de origen.
 dlg.addEventListener('close',()=>{if(adjusting||!saved)return;restoration=restore().then(s=>{
  // Si el profesional abrió otro proyecto mientras tanto, se respeta esa navegación: ni se vuelve al vídeo ni al botón del anterior.
  const moved=!!s&&app.entryId!==s.entryId;
  if(!moved&&returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
  dlg.dispatchEvent(new CustomEvent('rubik:render-flow-restored',{detail:{moved}}));if(!moved)try{s?.onReturn?.();}catch{}}).finally(()=>{restoration=null;});});

 // ---------- operaciones (una a la vez sobre el visor) ----------
 const status=t=>{const s=dlg.querySelector('#renderFlowStatus');if(s)s.textContent=t||'';};
 function run(label,fn,{viewer=true,quiet=false}={}){
  if(busy)return Promise.resolve(false);busy=true;const my=epoch;dlg.setAttribute('aria-busy','true');status(label);paintBusy();
  op=(async()=>{let msg='',ok=false;try{msg=await fn(my)||'';ok=true;}catch(e){msg=e.cancelled?'':ERR(e);}finally{busy=false;dlg.removeAttribute('aria-busy');}
   if(my===epoch&&dlg.open){draw(msg);if(!quiet||!ok)status(msg);}return ok;})();
  return op;}
 function paintBusy(){for(const b of dlg.querySelectorAll('[data-viewer]'))b.disabled=busy||b.dataset.off==='true';}
 async function shot(c,w,h,my){await goTo(c,my);await ambience(my);const s=View3D.deliveryShot({width:w,height:h,frame:false});alive(my);return s;}
 async function thumbOf(c,my){const rev=levelRev(c.levelId);const s=await shot(c,480,270,my);if(levelRev(c.levelId)!==rev||rev!==c.revision)return;c.thumb=s.dataUrl;c.thumbRev=rev;}
 function guard(c,rev0){const rev1=levelRev(c.levelId);if(app.entryId!==saved.entryId)throw Error(tx('Se abrió otro proyecto durante la preparación: no se ha guardado ningún resultado.','Another project was opened during the preparation: no result was kept.','准备期间打开了其他项目：未保留任何结果。'));
  if(rev0!==c.revision||rev1!==rev0)throw Error(tx(`El proyecto cambió durante la preparación (revisión ${code(c.revision)} → ${code(rev1)}): no se ha etiquetado ni guardado ningún resultado. Prepara una vista actual.`,`The project changed during the preparation (revision ${code(c.revision)} → ${code(rev1)}): no result was labelled or kept. Prepare a current view.`,`准备期间项目已更改：未保留任何结果。`));}
 const identity=c=>({project:projectName(),projectId:c.projectId,entryId:saved.entryId,levelId:c.levelId,levelName:c.levelName,stopId:c.stopId,roomId:c.roomId,scope:c.scope,view:c.label,revision:code(c.revision),revisionFull:c.revision});
 function dataBlob(dataUrl){const [h,b]=dataUrl.split(',');const bin=atob(b),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new Blob([u],{type:/data:([^;]+)/.exec(h)[1]});}
 const pngSize=async blob=>RubikRenderResolution.pngSize(new Uint8Array(await blob.slice(0,32).arrayBuffer()));
 function capture(){const c=sel,o=SIZES.find(x=>x.key===size);return run(tx(`Capturando «${c.label}» con el 3D real…`,`Capturing «${c.label}» with the real 3D…`,`正在用真实三维捕获「${c.label}」…`),async my=>{
  const rev0=levelRev(c.levelId),s=await shot(c,o.width,o.height,my),pose=View3D.presentationPose();
  // PNG de entrega: el compositor existente (imagen y datos del proyecto en su banda, firma elegida).
  const D=window.FloorPlanDeliveryImage,snap=window.FloorPlanBrandUI?.snapshot()||null,p=snap?.profile,room=c.kind==='room'?app.geometry.rooms.find(r=>r.id===c.roomId):null;
  const data=D.content({title:snap?.title||projectName(),view:c.label,level:c.levelName||'',rooms:room?[room]:app.geometry.rooms,brand:p&&p.name?{name:p.name,logo:p.logo,contact:''}:null,lang:lang()});
  // La imagen del PNG de entrega se dibuja con el tamaño de su zona (sin recortes) y la MISMA cámara, sin moverla.
  const A=D.imageArea('landscape','band'),area=View3D.deliveryShot({width:A.w,height:A.h,frame:false});
  const composed=await D.compose({image:area.dataUrl,format:'landscape',layout:'band',data});alive(my);guard(c,rev0);
  const clean=dataBlob(s.dataUrl),delivery=dataBlob(composed.dataUrl),cs=await pngSize(clean),ds=await pngSize(delivery);
  if(!cs||cs.width!==o.width||cs.height!==o.height)throw Error(tx('La captura no tiene el tamaño pedido.','The capture does not have the requested size.','截图尺寸不符。'));
  const id=identity(c),base=`rubik-sota-${slug(id.project)}${c.levelName?'-'+slug(c.levelName):''}-${slug(c.label)}-r${id.revision}`;
  captures.set(c.key,{id:`cap${++captureSeq}-${Date.now().toString(36)}`,dataUrl:s.dataUrl,clean,delivery,deliveryUrl:composed.dataUrl,width:cs.width,height:cs.height,deliveryWidth:ds?.width,deliveryHeight:ds?.height,
   cleanName:`${base}-limpia-${cs.width}x${cs.height}.png`,deliveryName:`${base}-entrega-${ds?.width}x${ds?.height}.png`,identity:id,revision:c.revision,levelId:c.levelId,env,light,size,pose,takenAt:new Date().toISOString()});
  c.thumb=s.dataUrl;c.thumbRev=c.revision;
  return tx('Captura lista: ','Capture ready: ','截图完成：')+`${cs.width} × ${cs.height} px · `+tx('PNG de entrega ','delivery PNG ','交付 PNG ')+`${ds?.width} × ${ds?.height} px.`;});}
 function prepareScene(){const c=sel;return run(tx(`Preparando la escena para Blender desde «${c.label}»…`,`Preparing the Blender scene from «${c.label}»…`,`正在从「${c.label}」准备 Blender 场景…`),async my=>{
  if(!window.RubikSceneExport)throw Error(tx('La escena para Blender no está incluida en esta versión.','The Blender scene is not included in this version.','此版本不包含 Blender 场景。'));
  const rev0=levelRev(c.levelId);await goTo(c,my);await ambience(my);const pose=View3D.presentationPose();
  const id=identity(c);await RubikSceneExport.prepare({selection:{projectId:id.projectId,levelId:id.levelId,levelName:id.levelName||null,stopId:id.stopId,roomId:id.roomId,scope:id.scope,view:id.view,revision:id.revision,revisionFull:id.revisionFull}});alive(my);
  if(RubikSceneExport.state!=='ready')throw Error(document.getElementById('seStatus')?.textContent||tx('No se pudo preparar la escena.','The scene could not be prepared.','无法准备场景。'));
  guard(c,rev0);const r=RubikSceneExport.result,bytes=await RubikSceneExport.bytes();
  scenes.set(c.key,{name:`rubik-escena-blender-${slug(id.project)}${c.levelName?'-'+slug(c.levelName):''}-${slug(c.label)}-r${id.revision}.zip`,size:r.size,bytes,manifest:r.manifest,camera:r.manifest?.scene?.view?.camera||null,identity:identity(c),revision:c.revision,levelId:c.levelId,pose});
  return tx('Escena lista: ','Scene ready: ','场景就绪：')+scenes.get(c.key).name+' · '+kb(r.size);});}
 function adjust(c){
  if(busy)return;sel=c;
  run(tx('Llevando la vista 3D a «','Taking the 3D view to «','正在前往「')+c.label+'»…',async my=>{await goTo(c,my);await ambience(my);
   // El diálogo se cierra sin restaurar: el visor queda libre para encuadrar y la pose vuelve a la MISMA tarjeta.
   const ws=document.getElementById('professionalWorkspace'),wsVis=ws?.style.visibility;if(ws)ws.style.visibility='hidden';
   const bar=el('div',undefined,document.body,'render-flow-adjust-bar');bar.id='renderFlowAdjustBar';bar.setAttribute('role','region');bar.setAttribute('aria-label',tx('Ajustar encuadre','Adjust framing','调整取景'));
   el('p',tx(`Ajusta el encuadre de «${c.label}» en la vista 3D: arrastra para girar y usa la rueda o dos dedos para acercar.`,`Adjust the framing of «${c.label}» in the 3D view: drag to rotate and use the wheel or two fingers to zoom.`,`在三维视图中调整「${c.label}」的取景。`),bar);
   const ok=btn(tx('Usar este encuadre','Use this framing','使用此取景'),bar,'renderFlowAdjustDone','btn primary'),no=btn(tx('Cancelar','Cancel','取消'),bar,'renderFlowAdjustCancel');
   adjusting={bar,card:c};dlg.close();ok.focus();
   const back=async keep=>{if(ws)ws.style.visibility=wsVis||'';bar.remove();adjusting=null;if(!saved)return;
    if(keep){c.pose=View3D.presentationPose();c.thumb=null;captures.delete(c.key);scenes.delete(c.key);}
    dlg.showModal();draw();focusSelected();
    run(tx('Actualizando la miniatura con el encuadre…','Updating the thumbnail with the framing…','正在用新取景更新缩略图…'),async m=>{await thumbOf(c,m);return keep?tx('Encuadre ajustado y guardado en la tarjeta.','Framing adjusted and kept on the card.','取景已调整并保存在卡片上。'):'';});};
   ok.onclick=()=>back(true);no.onclick=()=>back(false);bar.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();back(false);}});
   return '';},{quiet:true});}

 // ---------- dibujo ----------
 function focusSelected(scroll){requestAnimationFrame(()=>{const b=dlg.querySelector('.render-flow-card[aria-checked="true"] .render-flow-pick');if(!b)return;if(scroll!==false)b.closest('.render-flow-card').scrollIntoView({block:'nearest',inline:'center'});if(scroll)b.focus({preventScroll:true});});}
 function radios(parent,name,label,list,value,onPick){
  const g=el('div',undefined,parent,'render-flow-choices render-flow-choices-'+name);g.setAttribute('role','radiogroup');g.setAttribute('aria-label',label);
  list.forEach(([k,t,sub],i)=>{const b=el('button',undefined,g,'render-flow-choice');b.type='button';b.id=`renderFlow-${name}-${k}`;b.setAttribute('role','radio');b.setAttribute('aria-checked',String(k===value));b.tabIndex=k===value?0:-1;el('b',t,b);if(sub)el('small',sub,b);
   b.onclick=()=>onPick(k);b.onkeydown=e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!d)return;e.preventDefault();const j=(i+d+list.length)%list.length;onPick(list[j][0]);requestAnimationFrame(()=>document.getElementById(`renderFlow-${name}-${list[j][0]}`)?.focus());};});
  return g;}
 function cardBadge(c,map){const st=cardState(c,map);
  return st==='stale'?tx('Cambió la revisión: vuelve a capturar','Revision changed: capture again','\u7248\u672c\u5df2\u66f4\u6539\uff1a\u8bf7\u91cd\u65b0\u6355\u83b7'):st==='missing'?tx('Falta capturar','Not captured yet','\u5c1a\u672a\u6355\u83b7'):c.kind==='facade'&&!c.pose?tx('Fachada del modelo','Model façade','\u6a21\u578b\u7acb\u9762'):c.pose&&c.kind!=='current'?tx('Encuadre ajustado','Framing adjusted','\u5df2\u8c03\u6574\u53d6\u666f'):tx('Captura real','Real capture','\u771f\u5b9e\u622a\u56fe');}
 function paintCard(c){const n=dlg.querySelector(`.render-flow-card[data-key="${CSS.escape(c.key)}"]`);if(!n)return;const map=revisions();const im=n.querySelector('img');if(im&&c.thumb)im.src=c.thumb;const bd=n.querySelector('.render-flow-badge');if(bd){bd.textContent=cardBadge(c,map);bd.dataset.state=cardState(c,map);}n.dataset.state=cardState(c,map);}
 function choose(c){if(c===sel)return;sel=c;draw();focusSelected(true);}
 function draw(msg=''){
  const keep=document.activeElement&&dlg.contains(document.activeElement)?document.activeElement.id:null,row=dlg.querySelector('.render-flow-cards'),sx=row?.scrollLeft||0;
  const previous360=dlg.querySelector('[data-room-comparison]');
  dlg.replaceChildren();const map=saved?revisions():null;
  const head=el('div',undefined,dlg,'render-flow-head');const h=el('h2',tx('Render · prepara una entrega desde una vista','Render · prepare a delivery from a view','渲染 · 从视图准备交付'),head);h.id='renderFlowTitle';
  btn(tx('Volver','Back','返回'),head,'renderFlowClose').onclick=()=>dlg.close();
  const st=el('p',msg,dlg,'render-flow-status');st.id='renderFlowStatus';st.setAttribute('role','status');st.setAttribute('aria-live','polite');
  if(!saved||!sel)return;
  const id=el('p',undefined,dlg,'render-flow-id');id.id='renderFlowIdentity';
  id.textContent=tx('Proyecto ','Project ','项目 ')+`«${projectName()}» · `+(sel.levelName?sel.levelName+' · ':'')+tx('revisión ','revision ','版本 ')+code(levelRev(sel.levelId,map))+' · '+({viewer:tx('desde el Visor 3D','from the 3D viewer','来自三维查看器'),deliver:tx('desde Entregar','from Deliver','来自交付'),presentation:tx('desde la Presentación','from the Presentation','来自展示'),video:tx('desde el vídeo','from the video','来自视频')})[saved.origin];
  if(cards.some(c=>c.kind!=='current'&&!fresh(c,map))){const w=el('div',undefined,dlg,'render-flow-stale');w.id='renderFlowStale';w.setAttribute('role','alert');
   el('span',tx('El proyecto cambió desde que se preparó esta galería. Las salidas anteriores no corresponden a la revisión actual.','The project changed since this gallery was prepared. Earlier outputs do not match the current revision.','自准备此图库以来项目已更改。'),w);
   if(!saved.frozenNote&&saved.mode!=='presentation')btn(tx('Preparar con la revisión actual','Prepare with the current revision','用当前版本准备'),w,'renderFlowRefresh').onclick=refresh;}

  // 1 · Elegir vista
  const s1=step(1,tx('Elige una vista','Choose a view','选择视图'),dlg);
  const rowN=el('div',undefined,s1,'render-flow-cards');rowN.setAttribute('role','radiogroup');rowN.setAttribute('aria-label',tx('Vistas del proyecto','Project views','项目视图'));
  cards.forEach((c,i)=>{const n=el('div',undefined,rowN,'render-flow-card');n.dataset.key=c.key;n.dataset.stopId=c.stopId||'';n.dataset.levelId=c.levelId||'';n.dataset.state=cardState(c,map);n.setAttribute('aria-checked',String(c===sel));
   const b=el('button',undefined,n,'render-flow-pick');b.type='button';b.id='renderFlowCard-'+i;b.setAttribute('role','radio');b.setAttribute('aria-checked',String(c===sel));b.tabIndex=c===sel?0:-1;
   const im=el('img',undefined,b);im.alt='';if(c.thumb)im.src=c.thumb;
   const t=el('span',undefined,b,'render-flow-card-label');el('b',c.label,t);el('small',SCOPE()[c.scope]+(c.levelName?' · '+c.levelName:''),t);
   const bd=el('small',cardBadge(c,map),t,'render-flow-badge');bd.dataset.state=cardState(c,map);
   b.setAttribute('aria-label',`${c.label} · ${SCOPE()[c.scope]}${c.levelName?' · '+c.levelName:''} · ${cardBadge(c,map)}`);
   b.onclick=()=>choose(c);b.onkeydown=e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!d)return;e.preventDefault();const j=(i+d+cards.length)%cards.length;choose(cards[j]);};
   const acts=el('div',undefined,n,'render-flow-card-actions');
   if(c.kind!=='current'){const a=btn(tx('Ajustar','Adjust','调整'),acts,'renderFlowAdjust-'+i);a.dataset.viewer='';a.setAttribute('aria-label',tx('Ajustar encuadre de ','Adjust framing of ','调整取景：')+c.label);a.onclick=()=>adjust(c);}
   const k=btn(tx('Capturar','Capture','捕获'),acts,'renderFlowCapture-'+i);k.dataset.viewer='';k.setAttribute('aria-label',tx('Capturar ','Capture ','捕获 ')+c.label);k.onclick=()=>{sel=c;output='capture';draw();capture();};});
  requestAnimationFrame(()=>{const r=dlg.querySelector('.render-flow-cards');if(r&&sx)r.scrollLeft=sx;});
  const cam=el('p',undefined,s1,'render-flow-camera');cam.id='renderFlowCamera';
  cam.textContent=tx('Vista elegida: ','Chosen view: ','所选视图：')+sel.label+' · '+SCOPE()[sel.scope]+(sel.levelName?' · '+sel.levelName:'')+' · '+tx('revisión ','revision ','版本 ')+code(sel.revision)+(sel.pose&&sel.kind!=='current'?' · '+tx('encuadre ajustado ','adjusted framing ','已调整取景 ')+camText(sel.pose):sel.kind==='current'?' · '+camText(sel.pose):' · '+tx('encuadre de la Presentación','Presentation framing','展示取景'));

  // 2 · Ajustar el resultado
  const s2=step(2,tx('Ajusta el resultado','Adjust the result','调整结果'),dlg);
  radios(s2,'output',tx('Salida','Output','输出'),OUTPUTS(),output,k=>{output=k;draw();});
  if(previous360?.canReuse360?.())s2.append(previous360);
  else window.mountRoom360?.(s2,saved?.visitRoomId);
  const compare360=el('a',tx('Comparar acabados 360° · Salón de ejemplo','Compare 360° finishes · Sample living room','360° 对比 · 客厅示例'),s2,'btn');
  compare360.href='salon360/index.html';compare360.target='_blank';compare360.rel='noopener';compare360.dataset.compare360='sample';
  const set=el('div',undefined,s2,'render-flow-settings');set.id='renderFlowSettings';
  if(output==='ai'){el('h4',tx('Estilo de la imagen IA','AI image style','AI 图片风格'),set);
   radios(set,'style',tx('Estilo de la imagen IA','AI image style','AI 图片风格'),STYLES().map(s=>[s.id,tx(s.es,s.en,s.zh)]),styleId,k=>{styleId=k;draw();});
   el('p',tx('Sólo cambia la imagen con IA: no mueve la cámara ni cambia el proyecto.','It only changes the AI image: it does not move the camera or change the project.','仅改变 AI 图片：不移动相机，也不改变项目。'),set,'render-flow-note');}
  else{const g=el('div',undefined,set,'render-flow-ambience');
   el('span',tx('Entorno','Setting','环境'),g,'render-flow-label');radios(g,'env',tx('Entorno','Setting','环境'),ENVS(),env,k=>{if(busy)return;env=k;draw();});
   el('span',tx('Luz','Light','灯光'),g,'render-flow-label');radios(g,'light',tx('Luz','Light','灯光'),LIGHTS(),light,k=>{if(busy)return;light=k;draw();});
   if(output==='capture'){el('span',tx('Píxeles de la vista limpia','Clean view pixels','纯净视图像素'),g,'render-flow-label');radios(g,'size',tx('Píxeles','Pixels','像素'),SIZES.map(o=>[o.key,`${o.name} · ${o.width} × ${o.height}`,tx('nativo','native','原生')]),size,k=>{size=k;draw();});}
   // Alcance de la luz: las mismas dos luces que la Presentación (neutra / cálida, con su entorno HDR); fuera de ella, también
   // la del visor. En la escena para Blender la luz viaja al kit (sol y cielo del manifiesto) y el entorno sólo a la referencia.
   el('p',(output==='blender'?tx('Luz: la elegida viaja al kit de Blender (sol y cielo). Entorno: sólo en la imagen de referencia. ','Light: the chosen one goes to the Blender kit (sun and sky). Setting: only in the reference image. ','灯光：所选灯光进入 Blender 工具包。环境：仅用于参考图。')
    :tx('Luz y entorno se aplican a la captura PNG. ','Light and setting are applied to the PNG capture. ','灯光和环境应用于 PNG 截图。'))
    +(saved?.mode==='presentation'?tx('Son las luces de la Presentación (neutra o cálida). ','These are the Presentation lights (neutral or warm). ','这些是演示的灯光（中性或暖色）。'):tx('«Neutra» y «Cálida» son las luces de la Presentación. ','«Neutral» and «Warm» are the Presentation lights. ','「中性」和「暖色」是演示的灯光。'))
    +tx('El ambiente sólo cambia la vista mientras preparas la salida; al volver queda como estaba. El acabado del proyecto se cambia en Superficies y queda en su historial.','The ambience only changes the view while you prepare the output; it goes back when you return. The project finish is changed in Surfaces and kept in its history.','氛围仅在准备输出时改变视图；返回后恢复。'),g,'render-flow-note').id='renderFlowLightScope';
   if(light!=='view'&&lightApplied===light&&window.View3D?.presentationLight?.status==='fallback')el('p',tx('Entorno HDR no disponible; se usa iluminación sintética.','HDR environment unavailable; using synthetic lighting.','HDR 环境不可用；使用合成照明。'),g,'render-flow-note');}

  // 3 · Revisar y entregar
  const s3=step(3,tx('Revisa y entrega','Review and deliver','检查并交付'),dlg);
  const grid=el('div',undefined,s3,'render-flow-review');
  const cap=captures.get(sel.key),capOk=cap&&fresh(cap,map);
  const pv=el('figure',undefined,grid,'render-flow-preview');pv.id='renderFlowPreview';const pim=el('img',undefined,pv);if(cap?.dataUrl||sel.thumb)pim.src=cap?.dataUrl||sel.thumb;pim.alt=tx('Previa: ','Preview: ','预览：')+sel.label;
  el('figcaption',(cap?tx('Captura real · ','Real capture · ','真实截图 · ')+`${cap.width} × ${cap.height} px`:sel.thumb?tx('Miniatura real · la captura se hace al pulsar Capturar','Real thumbnail · the capture is made when you press Capture','真实缩略图'):tx('Falta capturar esta vista','This view is not captured yet','此视图尚未捕获'))+' · '+sel.label+(sel.levelName?' · '+sel.levelName:'')+' · '+tx('revisión ','revision ','版本 ')+code(sel.revision),pv).id='renderFlowPreviewInfo';
  const out=el('div',undefined,grid,'render-flow-output');out.id='renderFlowOutput';out.dataset.output=output;
  if(output==='capture')drawCapture(out,cap,capOk);else if(output==='blender')drawScene(out,map);else drawAI(out,cap,capOk);
  paintBusy();
  if(keep){const k=document.getElementById(keep);if(k&&dlg.contains(k))k.focus({preventScroll:true});}}
 function step(n,title,parent){const s=el('section',undefined,parent,'render-flow-step');s.setAttribute('aria-labelledby','renderFlowStep'+n);const h=el('h3',undefined,s);h.id='renderFlowStep'+n;el('span',String(n),h,'render-flow-num').setAttribute('aria-hidden','true');h.append(title);return s;}
 function drawCapture(out,cap,ok){
  el('h4',tx('Captura del modelo','Model capture','模型截图'),out);
  const o=SIZES.find(x=>x.key===size),again=cap&&(cap.env!==env||cap.light!==light||cap.size!==size);
  const go=btn(cap?(again?tx('Capturar de nuevo con estos ajustes','Capture again with these settings','按这些设置重新捕获'):tx('Capturar de nuevo','Capture again','重新捕获')):tx(`Capturar ${o.width} × ${o.height}`,`Capture ${o.width} × ${o.height}`,`捕获 ${o.width} × ${o.height}`),out,'renderFlowCapture',cap&&!again?'btn':'btn primary');go.dataset.viewer='';go.onclick=capture;
  if(!cap){el('p',tx('Se dibuja con el 3D real del proyecto y la cámara de la vista elegida. Nada sale de este navegador.','It is drawn with the project\'s real 3D and the chosen view\'s camera. Nothing leaves this browser.','使用项目真实三维和所选视图相机绘制。'),out,'render-flow-note');return;}
  const info=el('ul',undefined,out,'render-flow-files');info.id='renderFlowCaptureFiles';
  el('li',`${cap.deliveryName} · ${cap.deliveryWidth} × ${cap.deliveryHeight} px · ${kb(cap.delivery.size)} · `+tx('compositor de entrega (datos y firma en su banda)','delivery composer (data and signature in their band)','交付合成（数据和签名在其区域）'),info);
  el('li',`${cap.cleanName} · ${cap.width} × ${cap.height} px · ${kb(cap.clean.size)} · `+tx('nativo, sin reescalado','native, not upscaled','原生，未放大'),info);
  if(!ok)el('p',tx('Esta captura es de otra revisión: vuelve a capturar.','This capture is from another revision: capture again.','此截图来自其他版本：请重新捕获。'),out,'render-flow-stale');
  const acts=el('div',undefined,out,'render-flow-actions');
  const d=btn(tx('Descargar PNG de entrega','Download delivery PNG','下载交付 PNG'),acts,'renderFlowDownloadDelivery','btn primary');d.disabled=!ok;d.onclick=()=>deliver(cap,cap.delivery,cap.deliveryName);
  const c=btn(tx('Descargar vista limpia','Download clean view','下载纯净视图'),acts,'renderFlowDownloadClean');c.disabled=!ok;c.onclick=()=>deliver(cap,cap.clean,cap.cleanName);
  const u=RubikRenderResolution.options(cap.width,cap.height,lang()).find(x=>x.key==='4k');
  if(u){const b=btn(tx('Descargar ','Download ','下载 ')+u.label,acts,'renderFlowDownload4k');b.disabled=!ok;b.onclick=async()=>{if(!vigent(cap)){draw(STALE_DL());return;}b.disabled=true;try{const f=await RubikRenderResolution.exportPng(cap.dataUrl,u);if(!deliver(cap,f.blob,cap.cleanName.replace(/-\d+x\d+\.png$/,`-4k-${f.width}x${f.height}.png`)))return;status(tx('Archivo: ','File: ','文件：')+`${f.width} × ${f.height} px · `+(f.native?tx('nativo','native','原生'):tx('reescalado desde ','upscaled from ','放大自 ')+`${cap.width} × ${cap.height}`));}catch(e){status(ERR(e));}finally{b.disabled=false;}};}
  const ext=el('div',undefined,out,'render-flow-external');el('h4',tx('Para otro proveedor (local)','For another provider (local)','用于其他服务商（本地）'),ext);
  el('p',tx('Descarga la vista limpia y copia las instrucciones: proyecto, revisión, cámara, estilo y «conservar la geometría». No se envía nada.','Download the clean view and copy the instructions: project, revision, camera, style and «keep the geometry». Nothing is sent.','下载纯净视图并复制说明。不发送任何内容。'),ext,'render-flow-note');
  const cp=btn(tx('Copiar instrucciones','Copy instructions','复制说明'),ext,'renderFlowCopy');cp.disabled=!ok;cp.onclick=copyInstructions;
  const pre=el('pre',instructions(cap),ext,'render-flow-instructions');pre.id='renderFlowInstructions';pre.hidden=true;
  facadePanel(out,cap,ok);}
 function drawScene(out,map){
  el('h4',tx('Escena para Blender','Scene for Blender','Blender 场景'),out);
  const sc=scenes.get(sel.key),ok=sc&&fresh(sc,map);
  const scope=el('p',undefined,out,'render-flow-scope');scope.id='renderFlowSceneScope';
  scope.textContent=tx('Alcance: ','Scope: ','范围：')+SCOPE()[sel.scope]+' · '+sel.label+'. '+(sel.scope==='room'?tx('La cámara RUBIK_camera encuadra esta estancia; el ZIP contiene la planta completa','The RUBIK_camera frames this room; the ZIP contains the whole level','RUBIK_camera 取景此房间；ZIP 包含整个楼层'):tx('La cámara RUBIK_camera reproduce esta vista; el ZIP contiene la planta completa','The RUBIK_camera reproduces this view; the ZIP contains the whole level','RUBIK_camera 还原此视图；ZIP 包含整个楼层'))+(sel.levelName?` (${sel.levelName}).`:'.');
  if(!window.RubikSceneExport){el('p',tx('No incluida en esta versión.','Not included in this version.','此版本未包含。'),out,'render-flow-note');return;}
  const go=btn(sc?tx('Preparar de nuevo','Prepare again','重新准备'):tx('Preparar ZIP desde esta vista','Prepare ZIP from this view','从此视图准备 ZIP'),out,'renderFlowScenePrepare',sc?'btn':'btn primary');go.dataset.viewer='';go.onclick=prepareScene;
  if(!sc){el('p',tx('GLB en metros, manifiesto, kit de Blender y una imagen de referencia de la misma cámara. Archivo técnico: sin marca y sin salir de este navegador.','GLB in metres, manifest, Blender kit and a reference image from the same camera. Technical file: no branding and it does not leave this browser.','以米为单位的 GLB、清单、Blender 工具包和同一相机的参考图。'),out,'render-flow-note');return;}
  const info=el('ul',undefined,out,'render-flow-files');info.id='renderFlowSceneFiles';
  el('li',`${sc.name} · ${kb(sc.size)}`,info);
  el('li',tx('Cámara del manifiesto: ','Manifest camera: ','清单相机：')+(sc.camera?camText({position:sc.camera.position,fov:sc.camera.fovDeg}):tx('sin cámara','no camera','无相机'))+' · '+sc.identity.view+' · '+tx('revisión ','revision ','版本 ')+sc.identity.revision,info);
  if(!ok)el('p',tx('Esta escena es de otra revisión: vuelve a prepararla.','This scene is from another revision: prepare it again.','此场景来自其他版本：请重新准备。'),out,'render-flow-stale');
  const d=btn(tx('Descargar ZIP','Download ZIP','下载 ZIP'),out,'renderFlowSceneDownload','btn primary');d.disabled=!ok;d.onclick=()=>deliver(sc,new Blob([sc.bytes],{type:'application/zip'}),sc.name);}
 function drawAI(out,cap,ok){
  el('h4',tx('Imagen con IA','AI image','AI 图片'),out);
  const av=window.FloorPlanAIRender?.availability,prod=window.FloorPlanCapabilities?.byId?.('render-ai')?.production;
  const a=el('p',undefined,out,'render-flow-avail');a.id='renderFlowAIAvailability';a.dataset.state=av?.state||'missing';
  a.textContent=!window.FloorPlanAIRender?tx('Servicio: no incluido en esta versión.','Service: not included in this version.','服务：此版本未包含。')
   :av.state==='ok'?tx('Servicio: disponible (respondió en esta sesión).','Service: available (it answered in this session).','服务：可用（本次会话已响应）。')
   :av.state==='error'?tx('Servicio: no disponible ahora · ','Service: not available now · ','服务：当前不可用 · ')+av.message+' '+tx('Alternativa local: vista limpia + instrucciones en «Captura».','Local alternative: clean view + instructions in «Capture».','本地替代：在“截图”中使用纯净视图和说明。')
   :tx('Servicio: sin comprobar en esta sesión (RUBIK no lo prueba por su cuenta: comprobarlo exige tu código y generar consume créditos).','Service: not checked in this session (RUBIK does not test it on its own: checking needs your code and generating uses credits).','服务：本次会话未检查。')+(prod?.checkedAt?' '+tx('Última comprobación sin gasto en producción: ','Last no-cost check in production: ','生产环境最近一次无费用检查：')+prod.checkedAt+'.':'')+' '+tx('Alternativa local: vista limpia + instrucciones en «Captura».','Local alternative: clean view + instructions in «Capture».','本地替代：在“截图”中使用纯净视图和说明。');
  el('p',tx('Origen: la captura limpia de la vista elegida (no un fotograma del vídeo). Se envía sólo esa imagen y el estilo, al pulsar Generar y confirmar en el diálogo de Render IA; el coste va a la cuenta configurada.','Source: the clean capture of the chosen view (not a video frame). Only that image and the style are sent, when you press Generate and confirm in the AI render dialog; the cost goes to the configured account.','来源：所选视图的纯净截图。'),out,'render-flow-note');
  if(!cap){const c=btn(tx('Capturar la vista primero','Capture the view first','请先捕获视图'),out,'renderFlowCapture','btn primary');c.dataset.viewer='';c.onclick=capture;return;}
  if(!ok)el('p',tx('La captura es de otra revisión: vuelve a capturar antes de pedir una imagen.','The capture is from another revision: capture again before requesting an image.','截图来自其他版本：请重新捕获。'),out,'render-flow-stale');
  const go=btn(tx('Abrir Imagen con IA · ','Open AI image · ','打开 AI 图片 · ')+(RubikRenderStyles.label(styleId,lang())||styleId),out,'renderFlowAIOpen','btn primary');go.disabled=!ok||!window.FloorPlanAIRender;
  go.onclick=()=>{if(!fresh(cap,revisions())){draw(tx('La captura ya no corresponde a la revisión actual: vuelve a capturar.','The capture no longer matches the current revision: capture again.','截图不再对应当前版本。'));return;}
   const key0=sel.key,frozen={entryId:cap.identity.entryId,projectId:cap.identity.projectId,levelId:cap.levelId,revision:cap.revision,captureId:cap.id};
   // Identidad congelada: la comprueba el diálogo de IA al confirmar el envío y al recibir la respuesta.
   const isCurrent=()=>app.entryId===frozen.entryId&&projectOfLevel(frozen.levelId)===frozen.projectId&&levelRev(frozen.levelId)===frozen.revision&&captures.get(key0)?.id===frozen.captureId;
   const v={id:aiKey(cap),label:sel.label+(sel.levelName?' · '+sel.levelName:''),...(exterior(sel)?{scene:'facade'}:{}),dataUrl:cap.dataUrl,revision:cap.identity.revision,levelId:cap.levelId,stopId:cap.identity.stopId,captureId:cap.id,takenAt:cap.takenAt,isCurrent};
   const ai=document.getElementById('aiRenderDialog');dlg.close();adjusting=null;
   // Un solo diálogo activo: Render se cierra sin restaurar mientras la IA está abierta y vuelve igual al cerrarla.
   holdForAI(ai,v);};
  const cmp=el('div',undefined,out,'render-flow-compare');cmp.id='renderFlowCompare';
  const f0=el('figure',undefined,cmp,'is-real');const i0=el('img',undefined,f0);i0.src=cap.dataUrl;i0.alt='';el('figcaption',tx('Antes · captura del modelo','Before · model capture','前 · 模型截图')+` · ${cap.width} × ${cap.height} px`,f0);
  const rs=(window.FloorPlanAIRender?.results||[]).filter(r=>r.viewId===aiKey(cap));
  if(!rs.length)el('p',tx('Después: aún no hay imagen con IA para esta vista.','After: no AI image for this view yet.','后：此视图尚无 AI 图片。'),cmp,'render-flow-note').id='renderFlowAIEmpty';
  for(const r of rs){const f=el('figure',undefined,cmp,'is-ai');const im=el('img',undefined,f);im.src=r.image;im.alt=tx('Imagen con IA (orientativa)','AI image (orientative)','AI 图片（参考）');
   el('figcaption',tx('Después · Imagen con IA · orientativa · ','After · AI image · orientative · ','\u540e · AI \u56fe\u7247 · \u53c2\u8003 · ')+(RubikRenderStyles.label(r.style,lang())||r.style)+' · '+tx('origen: captura de ','source: capture of ','\u6765\u6e90\uff1a')+r.label+' (r. '+cap.identity.revision+') · '+tx('permiso: tu código y tu confirmación de envío','permission: your code and your sending consent','\u8bb8\u53ef\uff1a\u4f60\u7684\u4ee3\u7801\u548c\u53d1\u9001\u786e\u8ba4'),f).className='render-flow-ai-caption';}
  facadePanel(out,cap,ok);}
 // ---------- ENT-13 · Fachada y acceso para el cliente ----------
 // Una vista exterior es una tarjeta de fachada o la «Vista 3D actual» marcada como exterior por el profesional.
 // Editorial choices (exterior, framing, title, note, what the client sees, priority) per project and view; the seven
 // checks per EXACT output: the capture and the variant the professional saw. A new capture or a new variant starts
 // with them pending; going back to the same output finds them as they were; another project never shares them.
 const facadeState=new Map(),facadeApproval=new Map(),facadeSeen=new Map();
 const fKey=c=>(app.entryId||'')+'|'+c.key;
 const resultId=r=>r?[r.generatedAt||'',r.style||'',r.model||''].join('|'):null;
 const outputKey=(cap,r)=>aiKey(cap)+'|'+(r?resultId(r):'model');
 const exterior=c=>!!c&&(c.kind==='facade'||(c.kind==='current'&&facadeState.get(fKey(c))?.exterior===true));
 const FRAMINGS=()=>[['facade',tx('Fachada','Façade','\u7acb\u9762')],['shopfront',tx('Escaparate','Shop window','\u6a71\u7a97')],['access',tx('Acceso','Access','\u5165\u53e3')],['office',tx('Fachada de oficinas','Office façade','\u529e\u516c\u7acb\u9762')]];
 const CHECKS=()=>[['light',tx('Luz: coherente con la hora y el entorno, sin sombras imposibles','Light: consistent with the time and setting, no impossible shadows','\u5149\u7ebf')],
  ['finish',tx('Acabado: materiales de fachada verosímiles y sin inventar','Finish: plausible façade materials, nothing invented','\u9970\u9762')],
  ['form',tx('Forma: el volumen y las alineaciones son las del modelo','Form: volume and alignments are those of the model','\u5f62\u4f53')],
  ['openings',tx('Huecos: puertas, ventanas y escaparates en su sitio y con su tamaño','Openings: doors, windows and shop windows in place and at their size','\u6d1e\u53e3')],
  ['scale',tx('Escala: proporciones y alturas del modelo','Scale: the model\'s proportions and heights','\u6bd4\u4f8b')],
  ['signs',tx('Rótulos existentes: ni inventados ni borrados','Existing signs: neither invented nor removed','\u62db\u724c')],
  ['pavement',tx('Relación con la acera: cota de acceso y encuentro con el suelo','Relation to the pavement: entrance level and meeting with the ground','\u4eba\u884c\u9053')]];
 function facadePanel(out,cap,ok){
  if(!sel||(sel.kind!=='facade'&&sel.kind!=='current'))return;
  const st=facadeState.get(fKey(sel))||{exterior:sel.kind==='facade',framing:'facade',title:'',caption:'',show:'both',priority:true};facadeState.set(fKey(sel),st);
  const box=el('section',undefined,out,'render-flow-facade');box.id='renderFlowFacade';box.setAttribute('aria-labelledby','renderFlowFacadeTitle');
  el('h4',tx('Fachada y acceso para el cliente','Façade and access for the client','\u5ba2\u6237\u7acb\u9762\u4e0e\u5165\u53e3'),box).id='renderFlowFacadeTitle';
  if(sel.kind==='current'){const l=el('label',undefined,box,'render-flow-check'),cb=el('input',undefined,l);cb.type='checkbox';cb.id='renderFlowExterior';cb.checked=st.exterior;el('span',tx(' Es una vista exterior (fachada, escaparate o acceso)',' This is an exterior view (façade, shop window or access)',' \u5916\u90e8\u89c6\u56fe'),l);cb.onchange=()=>{st.exterior=cb.checked;draw();};
   if(!st.exterior)return;}
  if(!cap||!ok){el('p',cap?tx('La captura es de otra revisión: vuelve a capturar para preparar la fachada.','The capture is from another revision: capture again to prepare the façade.','\u8bf7\u91cd\u65b0\u6355\u83b7'):tx('Captura la vista para compararla y añadirla a la entrega.','Capture the view to compare it and add it to the delivery.','\u8bf7\u5148\u6355\u83b7'),box,'render-flow-note');return;}
  const rs=(window.FloorPlanAIRender?.results||[]).filter(r=>r.viewId===aiKey(cap)),r=rs.at(-1)||null;
  const out0=outputKey(cap,r),prev=facadeSeen.get(fKey(sel));if(!facadeApproval.has(out0))facadeApproval.set(out0,{});const checks=facadeApproval.get(out0);facadeSeen.set(fKey(sel),out0);
  box.dataset.output=out0;
  if(prev&&prev!==out0&&Object.values(facadeApproval.get(prev)||{}).some(Boolean)&&!Object.values(checks).some(Boolean))
   el('p',tx('Captura o variante nueva: las comprobaciones eran de la imagen anterior. Revísalas otra vez para esta.','New capture or variant: the checks were for the previous image. Review them again for this one.','\u8bf7\u91cd\u65b0\u68c0\u67e5'),box,'render-flow-note render-flow-recheck').id='renderFlowFacadeRecheck';
  el('p',tx(`Misma cámara, planta y revisión: «Vista del modelo» es la captura real; «Render orientativo» es la imagen con IA generada desde esa misma captura (r. ${cap.identity.revision}).`,`Same camera, level and revision: «Model view» is the real capture; «Indicative render» is the AI image generated from that same capture (r. ${cap.identity.revision}).`,'\u540c\u4e00\u76f8\u673a'),box,'render-flow-note');
  const cmp=el('div',undefined,box,'render-flow-compare render-flow-facade-compare');cmp.id='renderFlowFacadeCompare';
  const f0=el('figure',undefined,cmp,'is-real');const i0=el('img',undefined,f0);i0.src=cap.dataUrl;i0.alt='';el('figcaption',tx('Vista del modelo · captura real · ','Model view · real capture · ','\u6a21\u578b\u89c6\u56fe · ')+camText(cap.pose),f0);
  if(r){const f1=el('figure',undefined,cmp,'is-ai');const i1=el('img',undefined,f1);i1.src=r.image;i1.alt='';el('figcaption',tx('Render orientativo · ','Indicative render · ','\u53c2\u8003\u6e32\u67d3 · ')+(RubikRenderStyles.label(r.style,lang())||r.style)+(r.model?' · '+r.model:''),f1);}
  else el('p',tx('Aún no hay render de esta captura: puedes añadir sólo la vista del modelo o generar el render en «Imagen con IA».','There is no render of this capture yet: you can add only the model view or generate the render in «AI image».','\u5c1a\u65e0\u6e32\u67d3'),cmp,'render-flow-note').id='renderFlowFacadeNoRender';
  const form=el('div',undefined,box,'render-flow-facade-form');
  const fl=el('label',undefined,form);el('span',tx('Qué muestra','What it shows','\u5185\u5bb9'),fl);const fs=el('select',undefined,fl);fs.id='renderFlowFacadeFraming';for(const [k,t] of FRAMINGS())el('option',t,fs).value=k;fs.value=st.framing;
  const tl=el('label',undefined,form);el('span',tx('Título para el cliente','Title for the client','\u6807\u9898'),tl);const ti=el('input',undefined,tl);ti.id='renderFlowFacadeTitleInput';ti.maxLength=90;
  const auto=()=>sel.kind==='facade'&&st.framing==='facade'?sel.label:FRAMINGS().find(x=>x[0]===st.framing)[1]+(sel.kind==='facade'?' · '+sel.label:'');ti.value=st.title||auto();ti.oninput=()=>{st.title=ti.value;};fs.onchange=()=>{const was=auto();st.framing=fs.value;if(!st.title||st.title===was){st.title='';ti.value=auto();}};
  const cl=el('label',undefined,form,'is-wide');el('span',tx('Nota para el cliente (opcional)','Note for the client (optional)','\u5907\u6ce8'),cl);const ci=el('input',undefined,cl);ci.id='renderFlowFacadeCaption';ci.maxLength=240;ci.value=st.caption;ci.oninput=()=>{st.caption=ci.value;};
  const fsx=el('fieldset',undefined,box,'render-flow-facade-checks');el('legend',tx('Antes de aprobar, comprueba','Before approving, check','\u6279\u51c6\u524d\u8bf7\u68c0\u67e5'),fsx);
  for(const [k,t] of CHECKS()){const l=el('label',undefined,fsx,'render-flow-check'),cb=el('input',undefined,l);cb.type='checkbox';cb.dataset.facadeCheck=k;cb.checked=!!checks[k];el('span',' '+t,l);cb.onchange=()=>{checks[k]=cb.checked;paint();};}
  const sh=el('fieldset',undefined,box,'render-flow-facade-show');el('legend',tx('Qué ve el cliente','What the client sees','\u5ba2\u6237\u770b\u5230'),sh);
  if(!r&&st.show!=='model')st.show='model';
  for(const [k,t] of [['both',tx('Las dos imágenes, etiquetadas','Both images, labelled','\u4e24\u5f20')],['render',tx('Sólo el render orientativo','Only the indicative render','\u4ec5\u6e32\u67d3')],['model',tx('Sólo la vista del modelo','Only the model view','\u4ec5\u6a21\u578b')]]){
   const l=el('label',undefined,sh,'render-flow-check'),rb=el('input',undefined,l);rb.type='radio';rb.name='renderFlowFacadeShow';rb.value=k;rb.id='renderFlowFacadeShow-'+k;rb.checked=st.show===k;rb.disabled=k!=='model'&&!r;el('span',' '+t,l);rb.onchange=()=>{st.show=k;};}
  const pl=el('label',undefined,box,'render-flow-check'),pc=el('input',undefined,pl);pc.type='checkbox';pc.id='renderFlowFacadePriority';pc.checked=st.priority;el('span',tx(' Primero en la galería del cliente (Fachada y acceso)',' First in the client gallery (Façade and access)',' \u4f18\u5148'),pl);pc.onchange=()=>{st.priority=pc.checked;};
  const row=el('div',undefined,box,'render-flow-actions');const add=btn(tx('Aprobar y añadir a la entrega','Approve and add to the delivery','\u6279\u51c6\u5e76\u52a0\u5165\u4ea4\u4ed8'),row,'renderFlowFacadeAdd','btn primary');
  const msg=el('p','',box,'render-flow-note');msg.id='renderFlowFacadeStatus';msg.setAttribute('role','status');
  function paint(){const missing=CHECKS().filter(([k])=>!checks[k]).length;box.dataset.approval=missing?'pending':'approved';add.disabled=busy||missing>0||!window.FloorPlanDeliveryPiecesUI;
   msg.textContent=missing?tx(`Faltan ${missing} comprobaciones para poder aprobar.`,`${missing} checks left before approving.`,`${missing}`):tx('Comprobado. Al aprobar, la pieza va a la entrega de este proyecto (D3 · Cliente · Revisar el dossier).','Checked. On approval, the piece goes to this project\'s delivery (D3 · Client · Review the dossier).','\u5df2\u68c0\u67e5');}
  paint();
  add.onclick=async()=>{if(!vigent(cap)){draw(STALE_DL());return;}
   if(projectOfLevel(cap.levelId)!==app.project.id||cap.levelId!==activeLevel()){msg.textContent=tx('Abre esa planta para añadir su fachada a la entrega.','Open that level to add its façade to the delivery.','\u8bf7\u6253\u5f00\u8be5\u697c\u5c42');return;}
   const r2=(window.FloorPlanAIRender?.results||[]).filter(x=>x.viewId===aiKey(cap)).at(-1)||null;
   if(outputKey(cap,r2)!==out0){draw();return;} // another variant arrived: its checks start pending
   if(st.show!=='model'&&!r2){msg.textContent=tx('No hay render de esta captura.','There is no render of this capture.','\u65e0\u6e32\u67d3');return;}
   add.disabled=true;msg.textContent=tx('Añadiendo a la entrega…','Adding to the delivery…','\u6b63\u5728\u52a0\u5165…');
   try{const images=[{blob:cap.clean,role:'model-capture',width:cap.width,height:cap.height}];if(r2)images.push({dataUrl:r2.image,role:'render-provider',model:r2.model||'',style:r2.style||'',generatedAt:r2.generatedAt||'',scene:r2.scene||null});
    const piece=await FloorPlanDeliveryPiecesUI.add({kind:'facade',title:(ti.value||auto()).trim(),caption:ci.value.trim(),framing:st.framing,view:{key:sel.key,label:sel.label,stopId:sel.stopId},checks:{...checks},source:{captureId:cap.id,resultId:resultId(r2)},show:r2?st.show:'model',priority:st.priority,images});
    box.dataset.lastPiece=piece.id;msg.textContent=tx('Añadida a la entrega. La verás en D3 → Cliente → Revisar el dossier, en «Fachada y acceso».','Added to the delivery. You will find it in D3 → Client → Review the dossier, under «Façade and access».','\u5df2\u52a0\u5165');window.toast?.(tx('Fachada añadida a la entrega.','Façade added to the delivery.','\u5df2\u52a0\u5165'),3000);
    // AE-2 · el siguiente paso a la vista: el dossier (D3) y la entrega al cliente (P7), con el mismo control de su ficha.
    for(const [id,label,route] of [['renderFlowNextD3',tx('Revisar el dossier (D3)','Review the dossier (D3)','\u5ba1\u9605\u6863\u6848 (D3)'),'dossier'],['renderFlowNextP7',tx('Ver como cliente (P7)','View as client (P7)','\u4ee5\u5ba2\u6237\u8eab\u4efd\u67e5\u770b (P7)'),'client-view']])if(!row.querySelector('#'+id))btn(label,row,id).onclick=()=>window.FloorPlanProfessionalUI?.ir?.(route);}
   catch(e){msg.textContent=ERR(e);add.disabled=false;}};}
 // La clave identifica la CAPTURA efectiva (cada captura, también tras reencuadrar, tiene su propio id y su antes/después).
 const aiKey=cap=>`render|${cap.identity.entryId}|${cap.levelId||'-'}|${cap.identity.stopId||'current'}|${cap.identity.revision}|${cap.id}`;
 function holdForAI(ai,v){
  const stash={...saved};adjusting={bar:el('span'),card:sel};// marca: el cierre de Render no restaura
  FloorPlanAIRender.open(v,{style:styleId});
  ai?.addEventListener('close',()=>{adjusting=null;if(!saved)saved=stash;dlg.showModal();output='ai';draw();const b=document.getElementById('renderFlowAIOpen');b?.focus({preventScroll:true});},{once:true});}
 function instructions(cap){
  if(!cap)return '';const s=window.RubikRenderStyles?.get(styleId);
  return [tx('Imagen de referencia: ','Reference image: ','参考图片：')+cap.cleanName+` (${cap.width} × ${cap.height} px)`,
   tx('Proyecto: ','Project: ','项目：')+cap.identity.project+(cap.identity.levelName?' · '+cap.identity.levelName:'')+' · '+tx('revisión ','revision ','版本 ')+cap.identity.revision,
   tx('Vista: ','View: ','视图：')+cap.identity.view+' · '+SCOPE()[cap.identity.scope]+' · '+tx('cámara ','camera ','相机 ')+camText(cap.pose),
   tx('Estilo: ','Style: ','风格：')+(s?tx(s.es,s.en,s.zh)+' — '+s.prompt:styleId),
   tx('Conserva exactamente la geometría, la cámara, los huecos y la distribución de la imagen: cambia sólo materiales, luz y ambientación.','Keep exactly the geometry, camera, openings and layout of the image: change only materials, light and atmosphere.','严格保持几何、相机、洞口和布局。'),
   tx('Resultado orientativo: la geometría válida es la del proyecto RUBIK en esa revisión.','Orientative result: the valid geometry is the RUBIK project at that revision.','结果仅供参考。')].join('\n');}
 async function copyInstructions(){const cap=captures.get(sel.key),t=instructions(cap);let ok=false;try{await navigator.clipboard.writeText(t);ok=true;}catch{}
  const pre=document.getElementById('renderFlowInstructions');if(pre){pre.hidden=false;pre.textContent=t;}
  status(ok?tx('Instrucciones copiadas al portapapeles.','Instructions copied to the clipboard.','说明已复制。'):tx('No se pudo usar el portapapeles: selecciona y copia el texto.','The clipboard is not available: select and copy the text.','无法使用剪贴板。'));}
 // Corte 2 · una descarga sólo sale si lo preparado (captura o escena) sigue vigente al pulsar y justo antes de guardar
 // (tras reescalar a 4K, p. ej.): el mismo diálogo abierto, la misma tarjeta y la revisión de su planta. Si no, nada.
 const vigent=x=>dlg.open&&!!sel&&(captures.get(sel.key)===x||scenes.get(sel.key)===x)&&fresh(x);
 const STALE_DL=()=>tx('Lo preparado es de otra revisión o de otro proyecto: no se descarga. Vuelve a prepararlo.','What was prepared is from another revision or project: it is not downloaded. Prepare it again.','已准备的内容属于其他版本或项目：不会下载。请重新准备。');
 function deliver(x,blob,name){if(!vigent(x)){if(dlg.open&&!busy)draw(STALE_DL());return false;}save(blob,name);return true;}
 function save(blob,name){const u=URL.createObjectURL(blob),a=el('a',undefined,document.body);a.href=u;a.download=name;a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);status(tx('Descarga iniciada: ','Download started: ','已开始下载：')+name);}
 function refresh(){const keepKey=sel?.stopId;run(tx('Preparando la galería con la revisión actual…','Preparing the gallery with the current revision…','正在用当前版本准备图库…'),async my=>{
  const cur=cards.find(c=>c.kind==='current');captures.clear();scenes.clear();cards=buildCards();saved.entryId=app.entryId;
  if(cur){cur.revision=levelRev(cur.levelId);cur.thumbRev=cur.revision;cards.push(cur);}
  sel=cards.find(c=>c.stopId&&c.stopId===keepKey)||cards[0];draw();
  for(const c of [sel,...cards.filter(c=>c!==sel&&!c.thumb)]){alive(my);await thumbOf(c,my);paintCard(c);}
  await goTo(sel,my);return tx('Galería preparada con la revisión ','Gallery prepared with revision ','图库已按版本准备 ')+code(sel.revision)+'.';});}

 // ---------- accesos ----------
 function mountViewer(){const grp=document.getElementById('env3d')?.closest('.grp');if(!grp||document.getElementById('renderFlowOpen3d'))return;
  const b=btn(tx('Render…','Render…','渲染…'),grp,'renderFlowOpen3d');{const label=()=>{b.title=tx('Elegir vista y preparar captura, escena para Blender o imagen con IA','Choose a view and prepare a capture, Blender scene or AI image','选择视图并准备截图、Blender 场景或 AI 图片');};label();document.addEventListener('rubik:languagechange',()=>queueMicrotask(label));}b.onclick=()=>open({origin:'viewer'});}
 // Presentación 3D: la acción principal de la barra inferior («Preparar esta vista»), con la vista, planta y revisión activas.
 function mountPresentation(){const slot=document.getElementById('presentationDockPrimary')||document.getElementById('presentationTools');if(!slot)return;let b=document.getElementById('presentationPrepareDelivery');
  if(!b){b=btn('',null,'presentationPrepareDelivery');slot.prepend(b);b.classList.add('primary');b.onclick=async()=>{
   // MV-2 · si se está viendo el recorrido (vista previa del vídeo), primero se detiene y la vista vuelve a su parada:
   // Render nunca se abre con la cámara del recorrido en marcha ni el diálogo del vídeo reaparece encima.
   const TV=window.FloorPlanTourVideo,ov=document.getElementById('presentationOverlay');
   if(TV?.previewing){b.disabled=true;try{await TV.stopPreview({reopen:false});for(let i=0;i<60&&ov?.dataset.moving==='true';i++)await new Promise(r=>setTimeout(r,50));}finally{b.disabled=false;}}
   const cur=window.FloorPlanPresentation?.current;if(!cur||ov?.dataset.moving==='true'||ov?.dataset.batch==='true'||!window.FloorPlanPresentation?.active)return;open({origin:'presentation',stopId:cur.id,returnFocus:b});};}
  const cur=window.FloorPlanPresentation?.current,ov=document.getElementById('presentationOverlay');
  const label=tx('Preparar esta vista','Prepare this view');b.title=cur?.kind==='room'?tx('Abre Render con esta estancia: captura, escena para Blender o imagen con IA','Opens Render with this room: capture, Blender scene or AI image'):tx('Abre Render con esta vista: captura, escena para Blender o imagen con IA','Opens Render with this view: capture, Blender scene or AI image');
  if(b.textContent!==label)b.textContent=label;b.disabled=!cur||ov?.dataset.moving==='true'||ov?.dataset.batch==='true';}
 mountViewer();mountPresentation();
 {const ov=document.getElementById('presentationOverlay');if(ov)new MutationObserver(mountPresentation).observe(ov,{attributes:true,attributeFilter:['hidden','data-moving','data-batch']});}
 window.addEventListener('floorplan-presentation-started',mountPresentation);
 document.addEventListener('rubik:languagechange',()=>{const b=document.getElementById('renderFlowOpen3d');if(b)b.textContent=tx('Render…','Render…','渲染…');mountPresentation();if(dlg.open&&!busy)draw();});
 window.RubikRenderFlow=Object.freeze({open,close:()=>{if(dlg.open)dlg.close();},
  get state(){const map=saved?revisions():null;return {open:dlg.open,restoring:!!restoration||(!dlg.open&&!!saved&&!adjusting),busy,origin:saved?.origin||null,mode:saved?.mode||null,output,env,light,style:styleId,size,
   selected:sel&&{key:sel.key,stopId:sel.stopId,levelId:sel.levelId,label:sel.label,scope:sel.scope,revision:code(sel.revision),pose:sel.pose||null},
   cards:cards.map(c=>({key:c.key,stopId:c.stopId,roomId:c.roomId,levelId:c.levelId,levelName:c.levelName,label:c.label,scope:c.scope,state:map?cardState(c,map):null,adjusted:!!c.pose&&c.kind!=='current'})),
   capture:(c=>c&&{cleanName:c.cleanName,deliveryName:c.deliveryName,width:c.width,height:c.height,deliveryWidth:c.deliveryWidth,deliveryHeight:c.deliveryHeight,identity:{...c.identity,revisionFull:undefined},pose:c.pose,current:map?fresh(c,map):false,aiKey:aiKey(c)})(sel&&captures.get(sel.key))||null,
   scene:(s=>s&&{name:s.name,size:s.size,camera:s.camera,identity:{...s.identity,revisionFull:undefined},pose:s.pose,current:map?fresh(s,map):false})(sel&&scenes.get(sel.key))||null};},
  choose:key=>{const c=cards.find(x=>x.key===key||x.stopId===key);if(c)choose(c);return !!c;}});
})();
