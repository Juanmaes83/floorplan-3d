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
  if(ov.kind==='overview'){shots.push({kind:'scene',narrative:'plan-reveal',stop:ov.id,label:maqueta&&!reducedMotion?t('De los dibujos a la maqueta','From drawings to model','从图纸到模型'):t('Del plano a la vivienda','From plan to home','从平面到住宅')});}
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
  // Ferrow A: la apertura añade la lectura de los dibujos ANTES de que suban los muros (la narrativa sigue igual después).
  // RubikFilmPlan normaliza los planos: la introducción viaja aparte (intro, segundos del primer plano).
  const Maq=window.FloorPlanPresentationMaqueta,intro=maqueta&&!reducedMotion&&shots[0]?.narrative==='plan-reveal'?Maq.INTRO_S:0;
  if(intro)shots[0]={...shots[0],seconds:shots[0].seconds+intro+Maq.EXTRA_S};
  for(let intento=0;intento<shots.length;intento++){
   try{return {plan:FP.create(shots,{poses:P.poses,reducedMotion,move:{limits:MQ.RUBIK_LIMITS}}),shots,intro,...P};}
   catch(e){const m=/shots\[(\d+)\]/.exec(e.message||'');if(e.code!=='CONTRACT'||!m)throw e;shots=shots.map((s,i)=>i===+m[1]?{...s,kind:'cut'}:s);}}
  throw Error('RubikFilmPlan: guion no resoluble');}
 // ---------------------------------------------------------------- aplicador ÚNICO (vista previa y exportación)
 function aplicador(views,intro=0){const F={scene:null,move:null,hold:null};const Vw=window.View3D,P=window.FloorPlanPresentation,stop=id=>P.plan.stops.find(x=>x.id===id);
  const aplicar=(plan,t)=>{const a=plan.at(t),s=a.shot;
   if(a.kind==='scene'){if(F.scene!==a.index){Vw.presentationStoryBegin(stop(s.stop),s.from?{fromStop:stop(s.from)}:{},s.narrative);F.scene=a.index;F.move=F.hold=null;}
    Vw.presentationStoryApply(intro&&a.index===0?window.FloorPlanPresentationMaqueta.tiempo(a.p,intro/(s.t1-s.t0)).p:a.p);}
   else{if(F.scene!==null){Vw.presentationStoryEnd({keepPose:true});F.scene=null;}
    if(a.kind==='move'){if(F.move!==a.index){Vw.presentationRestoreView(views[s.to]);F.move=a.index;F.hold=null;}Vw.presentationRestorePose(plan.poseAt(t));}
    else{const id=s.stop||s.to;if(F.hold!==a.index&&id){Vw.presentationRestoreView(views[id]);}F.hold=a.index;F.move=null;}}
   Vw.requestFrame?.();return a;};
  const cerrar=initial=>{if(F.scene!==null){try{Vw.presentationStoryEnd({keepPose:true});}catch{}F.scene=null;}try{Vw.presentationRestoreView(initial);}catch{}Vw.requestFrame?.();};
  return {aplicar,cerrar};}
 const dosFotogramas=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 const unFotograma=()=>new Promise(r=>requestAnimationFrame(r));
 // Ferrow A · «De los dibujos a la maqueta». Lo que la apertura necesita de la escena, en el mundo de View3D (m):
 // la huella de la vista general, la fachada del alzado por defecto (su arista de apoyo, su ancho y su alto), el corte
 // de la sección, una esquina (A) y un hueco (B) de esa fachada. Todo sale de los descriptores de Presentación
 // (FloorPlanPresentationElevation / FloorPlanPresentationSection) y de la geometría de RUBIK; el compositor no crea
 // geometría. Solo una planta (sin niveles) y con alzado y sección disponibles.
 function maquetaSpec(){
  const app=window.FloorPlanApp,stop=window.FloorPlanPresentation?.plan?.stops?.find(s=>s.kind==='overview');
  const g=app?.geometry;if(!stop?.bounds||!app?.project||!g?.center||app.levelContext)return null;
  const section=window.FloorPlanPresentationSection?.derive({project:app.project,geometry:g});
  const elevation=window.FloorPlanPresentationElevation?.derive({levels:[{levelId:null,project:app.project,geometry:g}],
   northOffsetDeg:app.project.site?.northOffsetDeg});
  const candidate=elevation?.candidates.find(c=>c.id===elevation.defaultId);
  if(!section?.supported||!candidate)return null;
  // Mundo de View3D: (mm − centro de la geometría) / 1000, y hacia arriba (la planta activa en y = 0).
  const wx=x=>(x-g.center.x)/1000,wz=y=>(y-g.center.y)/1000;
  const f=candidate.frame,n=[candidate.normalPlan[0],0,candidate.normalPlan[1]],tg=[candidate.tangentPlan[0],0,candidate.tangentPlan[1]];
  const wallTop=Math.max(app.project.defaults?.wallHeightMm||2800,...app.project.walls.filter(w=>w.status!=='demolished').map(w=>w.heightMm||0))/1000;
  // Plano de la lámina: la cara exterior de los muros de esa fachada que suma más longitud (una fachada escalonada
  // tiene varios planos; el borde del marco envolvente puede no tener ningún muro). A y B se toman de ese plano.
  const refs=new Set(candidate.wallRefs.map(r=>r.wallId)),planos=new Map();
  for(const wl of app.project.walls.filter(x=>refs.has(x.id)&&x.status!=='demolished'&&x.start&&x.end)){
   const t=(wl.thicknessMm||240)/2,outer=Math.round(wl.start.x*n[0]+wl.start.y*n[2]+t),len=Math.hypot(wl.end.x-wl.start.x,wl.end.y-wl.start.y);
   const e=planos.get(outer)||{outer,len:0,ends:[]};e.len+=len;e.ends.push(...[wl.start,wl.end].map(q=>[wx(q.x+n[0]*t),0,wz(q.y+n[2]*t)]));planos.set(outer,e);}
  const plano=[...planos.values()].sort((x,y)=>y.len-x.len)[0];if(!plano)return null;
  const c0=[wx(f.centerMm.x),f.baseMm/1000,wz(f.centerMm.y)],dist=(plano.ends[0][0]-c0[0])*n[0]+(plano.ends[0][2]-c0[2])*n[2];
  const fc=[c0[0]+n[0]*dist,c0[1],c0[2]+n[2]*dist];
  const facade={base:[fc[0]-tg[0]*f.widthMm/2000,fc[1],fc[2]-tg[2]*f.widthMm/2000],along:tg,width:f.widthMm/1000,height:f.heightMm/1000,fuera:n};
  // Sección: el corte vertical por su línea, abatido hacia el lado que no ocupa el alzado y fuera de la huella.
  const L=section.line.map(([x,y])=>[wx(x),0,wz(y)]),len=Math.hypot(L[1][0]-L[0][0],L[1][2]-L[0][2]);
  const axisN=section.normalAxis==='y'?[0,0,1]:[1,0,0],sideN=(axisN[0]*n[0]+axisN[2]*n[2])>.5?-1:(axisN[0]*n[0]+axisN[2]*n[2])<-.5?1:(section.frontSign||1);
  const out=axisN.map(v=>v*sideN),b=stop.bounds,corners=[[b.x,b.y],[b.x+b.w,b.y],[b.x+b.w,b.y+b.h],[b.x,b.y+b.h]].map(([x,y])=>[wx(x),0,wz(y)]);
  const reach=Math.max(...corners.map(c=>(c[0]-L[0][0])*out[0]+(c[2]-L[0][2])*out[2]))+.5;
  const cut={base:L[0],along:[(L[1][0]-L[0][0])/len,0,(L[1][2]-L[0][2])/len],width:len,height:wallTop,fuera:out,desliza:reach};
  // A: la esquina de la arista de apoyo de la fachada. B: el hueco de esa fachada más cercano a su centro (ventana, si
  // no una puerta), llevado al plano de la fachada a media altura del hueco.
  const along=(P)=>(P[0]-facade.base[0])*tg[0]+(P[2]-facade.base[2])*tg[2],off=(P)=>(P[0]-fc[0])*n[0]+(P[2]-fc[2])*n[2];
  const huecos=[...(g.windows||[]).map(r=>({r,y:(r.sill+r.head)/2})),...[...(g.doors||[]),...(g.slides||[])].map(d=>({r:d.rect||d,y:1.05}))]
   .filter(({r})=>Array.isArray(r?.center)).map(({r,y})=>{const P=[wx(r.center[0]),y,wz(r.center[1])];return {P,s:along(P),d:Math.abs(off(P)),span:(r.spanMm||0)/1000,t:r.thickness||240};})
   .filter(h=>h.d<=h.t/1000+.05&&h.s>h.span/2&&h.s<facade.width-h.span/2);
  const hueco=huecos.sort((x,y)=>Math.abs(x.s-facade.width/2)-Math.abs(y.s-facade.width/2))[0];
  const B=hueco?[facade.base[0]+tg[0]*hueco.s,hueco.P[1],facade.base[2]+tg[2]*hueco.s]:null;
  // A: una esquina REAL de los muros de ese plano (el extremo de muro con menor abscisa a lo largo de la fachada).
  const A=[...plano.ends].sort((x,y)=>along(x)-along(y))[0];
  return {stop,elevation:{candidate,envelope:elevation.envelope},facade,cut,footprint:corners,wallTop,A,B,huecoAncho:hueco?.span||0,planoMm:plano.outer};
 }
 /** Por qué la apertura no se puede grabar ahora ('' si se puede). El motivo se muestra junto a la opción. */
 function maquetaMotivo({reducedMotion=reduce()}={}){
  // MV-2 · dice qué apertura SÍ usa el edificio (la de siempre de Cinematográfico) y por qué no esta.
  if(window.FloorPlanApp?.levelContext)return tx('Edificio de varias plantas: el vídeo empieza con «Del plano a la vivienda» en la planta que presentas. «De los dibujos a la maqueta» es para proyectos de una planta.','Multi-level building: the video starts with “From plan to home” on the level you present. “From drawings to model” is for single-level projects.','\u591a\u5c42\u5efa\u7b51\uff1a\u89c6\u9891\u4ece\u201c\u4ece\u5e73\u9762\u56fe\u5230\u4f4f\u5b85\u201d\u5f00\u59cb\u3002');
  if(!maquetaSpec())return tx('Disponible para proyectos de una planta con alzado y sección.','Available for single-level projects with an elevation and section.','仅适用于具有立面和剖面的单层项目。');
  if(reducedMotion)return tx('El sistema pide reducir el movimiento: el vídeo empieza en la vista general, sin la apertura animada.','The system asks for reduced motion: the video starts at the overview, without the animated opening.','系统要求减少动态效果：视频从总览开始，不含动画片头。');
  return '';
 }
 // Las dos lecturas (alzado visual y sección visual) se toman UNA vez de la misma escena con sus narrativas de RUBIK.
 // Cada lámina guarda la cámara de su captura: así se sabe qué píxel de la imagen corresponde a cada punto de la
 // fachada o del corte (registro), y se entinta como un dibujo.
 async function capturarLaminas(spec,signal){
  const V=window.View3D,source=document.querySelector('#view3d canvas'),saved=V.presentationViewState(),story=window.FloorPlanPresentationStory,Maq=window.FloorPlanPresentationMaqueta;
  if(!source)throw Error(tx('Vista 3D no disponible.','3D view not available.','三维视图不可用。'));
  const cards=[
   {id:'alzado',kind:'elevation-open',view:{elevation:spec.elevation},p:story.ELEVATION_OPEN.reducedFront,label:tx('Alzado','Elevation','立面'),plano:spec.facade},
   {id:'seccion',kind:'section-open',p:(story.SECTION_OPEN.sweepEnd+story.SECTION_OPEN.holdEnd)/2,label:tx('Sección','Section','剖面'),plano:spec.cut}
  ];
  try{
   const sheets=[];
   for(const card of cards){
    if(signal?.aborted)throw abortError();
    V.presentationStoryBegin(spec.stop,card.view||{},card.kind);
    try{
     V.presentationStoryApply(card.p);await dosFotogramas();
     const cam=V.cameraState,image=document.createElement('canvas'),scale=Math.min(1,1280/Math.max(source.width,source.height));
     image.width=Math.round(source.width*scale);image.height=Math.round(source.height*scale);
     const g=image.getContext('2d',{willReadFrequently:true});g.drawImage(source,0,0,image.width,image.height);
     const px=g.getImageData(0,0,image.width,image.height);Maq.tinta(px.data,image.width,image.height,px.data,{umbral:22,lavado:.16});g.putImageData(px,0,0);
     sheets.push({id:card.id,label:card.label,image,cam,plano:card.plano});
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
 async function preparar(alLimpiar,{signal,reducedMotion=reduce(),ocultarCapas=true,drone=false,maqueta=false,outputAspect=null,salida=null}={}){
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
  // Encuadre de salida: con `salida` ({width,height}) la escena se dibuja y se encuadra al tamaño del archivo ANTES de
  // leer las paradas, así que paradas, narrativas, traslados, láminas y marcas usan el aspecto del vídeo y no el del
  // lienzo en pantalla (un móvil en vertical ya no recorta la maqueta). Se deshace después de devolver la pose (orden
  // inverso de limpieza): la Presentación vuelve a su pose, luz y foco con el aspecto de su escenario.
  if(salida&&window.View3D?.presentationOutput)alLimpiar(window.View3D.presentationOutput(salida.width,salida.height));
  const spec=maqueta?maquetaSpec():null;
  if(maqueta&&!spec)throw Error(tx('La apertura necesita una planta con alzado y sección disponibles.','The opening needs a level with an available elevation and section.','片头需要可用的立面和剖面。'));
  const P=planificar({reducedMotion,maqueta}),A=aplicador(P.views,P.intro);alLimpiar(()=>A.cerrar(P.initial));
  if(ocultarCapas)alLimpiar(capas());
  const sheets=spec&&!reducedMotion?await capturarLaminas(spec,signal):null;
  const first=P.plan.shots[0];
  const maq=sheets&&P.intro&&first?{spec,sheets,introFrac:P.intro/(first.t1-first.t0),fits:{},work:null}:null;
  // La cámara de p = 0 (planta vista desde arriba) fija el encaje de los dibujos abatidos para toda la apertura: la
  // vista previa, la exportación y el fotograma de diagnóstico componen igual en cualquier instante.
  // Las cámaras de la narrativa (deterministas) a lo largo de la apertura fijan, también para toda ella, la esquina de
  // la leyenda que nunca tapa las marcas A y B: la leyenda no salta de sitio a mitad del plano.
  if(maq){const d=first.t1-first.t0;maq.cams=[];
   for(let i=16;i>=0;i--){A.aplicar(P.plan,first.t0+d*i/16*.999);maq.cams.push({u:i/16*.999,cam:window.View3D.cameraState});}
   maq.cam0=maq.cams.at(-1).cam;}
  return {...P,A,sheets:maq};}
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
    {const shot=plan.at(t).shot;onProgress?.(t/plan.duration,shot.label,shot.stop||shot.to||null);}if(t>=plan.duration)break;await unFotograma();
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
 // Ferrow A · composición registrada de la apertura. Todo se proyecta con la cámara REAL del fotograma (View3D) y con
 // el mismo recorte del vídeo, de modo que planta, láminas, contorno, acabado y marcas coinciden con la maqueta.
 const PAPEL='#f2f1e9',TINTA='#17444a',ACCION='#1f5a66',BORDE='#8fa6a7';
 function triangulo(ctx,img,s0,s1,s2,d0,d1,d2){
  // Afín que lleva el triángulo de la imagen (s) al de la pantalla (d); recorte ligeramente ampliado contra costuras.
  const [x0,y0]=s0,[x1,y1]=s1,[x2,y2]=s2,den=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(Math.abs(den)<1e-9)return;
  const a=((d1[0]-d0[0])*(y2-y0)-(d2[0]-d0[0])*(y1-y0))/den,c=((d2[0]-d0[0])*(x1-x0)-(d1[0]-d0[0])*(x2-x0))/den;
  const b=((d1[1]-d0[1])*(y2-y0)-(d2[1]-d0[1])*(y1-y0))/den,d=((d2[1]-d0[1])*(x1-x0)-(d1[1]-d0[1])*(x2-x0))/den;
  const e=d0[0]-a*x0-c*y0,f=d0[1]-b*x0-d*y0,cx=(d0[0]+d1[0]+d2[0])/3,cy=(d0[1]+d1[1]+d2[1])/3,g=p=>{const dx=p[0]-cx,dy=p[1]-cy,l=Math.hypot(dx,dy)||1;return [p[0]+dx/l*.6,p[1]+dy/l*.6];};
  ctx.save();ctx.beginPath();const [p0,p1,p2]=[g(d0),g(d1),g(d2)];ctx.moveTo(...p0);ctx.lineTo(...p1);ctx.lineTo(...p2);ctx.closePath();ctx.clip();
  ctx.transform(a,b,c,d,e,f);ctx.drawImage(img,0,0);ctx.restore();
 }
 function lamina(ctx,sheet,punto,alpha,fold,desliza,etiqueta){
  // punto(P) → píxel de salida (o null). La textura sale de la cámara de la captura: cada (s,t) de la lámina toma el
  // píxel donde la captura vio ese mismo punto de la fachada o del corte.
  const Maq=window.FloorPlanPresentationMaqueta,pl=sheet.plano,en=Maq.lamina(pl,fold,desliza),vert=Maq.lamina(pl,1,0),N=8;
  const tex=(s,t)=>Maq.proyectar(sheet.cam,sheet.image.width,sheet.image.height,vert(s,t)),scr=(s,t)=>punto(en(s,t));
  const grid=[];for(let i=0;i<=N;i++){grid.push([]);for(let j=0;j<=N;j++)grid[i].push([tex(i/N,j/N),scr(i/N,j/N)]);}
  if(grid.flat().some(([u,v])=>!u||!v))return null;
  ctx.save();ctx.globalAlpha=alpha;
  const quad=[[0,0],[1,0],[1,1],[0,1]].map(([s,t])=>scr(s,t));
  ctx.beginPath();quad.forEach((q,i)=>i?ctx.lineTo(...q):ctx.moveTo(...q));ctx.closePath();ctx.fillStyle='#fffef9';ctx.fill();
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){const [a,b,c,d]=[grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1]];
   triangulo(ctx,sheet.image,a[0],b[0],c[0],a[1],b[1],c[1]);triangulo(ctx,sheet.image,a[0],c[0],d[0],a[1],c[1],d[1]);}
  ctx.strokeStyle=BORDE;ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
  return {quad,tag:scr(.5,1)};
 }
 function marca(ctx,P,letra,alpha,{hueca=false}={}){
  if(!P||alpha<=0)return;ctx.save();ctx.globalAlpha=alpha;ctx.beginPath();ctx.arc(P[0],P[1],11,0,Math.PI*2);
  ctx.fillStyle=hueca?'rgba(255,254,249,.9)':ACCION;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=hueca?ACCION:'#fff';ctx.stroke();
  ctx.fillStyle=hueca?ACCION:'#fff';ctx.font='700 13px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(letra,P[0],P[1]+.5);ctx.restore();
 }
 function rotuloLamina(ctx,P,text,alpha){
  if(!P||alpha<=0)return;const W=ctx.canvas.width,H=ctx.canvas.height;P=[Math.min(W-70,Math.max(70,P[0])),Math.min(H-24,Math.max(24,P[1]))];ctx.save();ctx.globalAlpha=alpha;ctx.font='600 17px system-ui,sans-serif';ctx.textBaseline='middle';
  const tw=ctx.measureText(text).width;ctx.fillStyle='rgba(255,254,249,.94)';ctx.fillRect(P[0]-tw/2-8,P[1]-14,tw+16,28);
  ctx.strokeStyle=BORDE;ctx.lineWidth=1;ctx.strokeRect(P[0]-tw/2-8,P[1]-14,tw+16,28);ctx.fillStyle=TINTA;ctx.textAlign='center';ctx.fillText(text,P[0],P[1]);ctx.restore();
 }
 /** Dónde va el rótulo «Planta»: sobre la esquina superior izquierda de la huella, dentro del lienzo. */
 function rotuloPlanta(maq,punto,w,h){const fp=maq.spec.footprint.map(punto).filter(Boolean);if(!fp.length)return null;
  return [Math.min(w-70,Math.max(70,Math.min(...fp.map(q=>q[0]))+60)),Math.min(h-24,Math.max(24,Math.min(...fp.map(q=>q[1]))-18))];}
 function puntosMarca(maq,st,punto){
  const Maq=window.FloorPlanPresentationMaqueta,sp=maq.spec,fe=maq.sheets[0],a=st.sheets,out={A:punto(sp.A),B:null,Bs:null,Bp:null};
  if(!sp.B)return out;
  if(a>0&&st.fold<.98){const [s,t]=Maq.enLamina(fe.plano,sp.B);out.Bs=punto(Maq.lamina(fe.plano,st.fold)(s,t));out.Bp=punto([sp.B[0],0,sp.B[2]]);}
  else out.B=punto(sp.B);
  return out;
 }
 /** Esquina de la leyenda [x, y] (una por tamaño de salida): la primera de abajo-dcha, arriba-izda y arriba-dcha
  *  arriba-izda que no tapa ninguna marca ni el rótulo «Planta» en ningún instante muestreado de la apertura. */
 function esquinaLeyenda(maq,w,h,lw,lh,C,sw,sh){
  const key=[w,h,Math.round(lw),lh].join('x');maq.legend=maq.legend||{};if(maq.legend[key])return maq.legend[key];
  const Maq=window.FloorPlanPresentationMaqueta,fit=maq.fits[w+'x'+h],mx=w*.05,pad=18;
  // Abajo a la izquierda va el rótulo del capítulo en la exportación: la leyenda nunca va ahí.
  const corners=[[w-lw-mx,h*.95-lh],[mx,h*.05],[w-lw-mx,h*.05]];
  const pts=[];
  for(const {u,cam} of maq.cams||[]){const st=Maq.tiempo(u,maq.introFrac);if(st.markers<=0)continue;
   const z=st.zoom,k=1+(fit.s-1)*z,ox=fit.tx*z,oy=fit.ty*z;
   const punto=P=>{const r=Maq.proyectar(cam,sw,sh,P);if(!r)return null;const q=C.map(r);return [q[0]*k+ox,q[1]*k+oy];};
   const m=puntosMarca(maq,st,punto);for(const v of [m.A,m.B,m.Bs,m.Bp])if(v)pts.push(v);
   if(st.sheets>0&&st.fold<1){const t=rotuloPlanta(maq,punto,w,h);if(t)for(const dx of [-50,0,50])for(const dy of [-14,14])pts.push([t[0]+dx,t[1]+dy]);}}
  const libre=([x,y])=>pts.every(([px,py])=>px<x-pad||px>x+lw+pad||py<y-pad||py>y+lh+pad);
  return maq.legend[key]=corners.find(libre)||corners[0];
 }
 function componer(ctx,source,w,h,maq,at){
  if(!maq||at.index!==0){cubrir(ctx,source,w,h);return null;}
  const Maq=window.FloorPlanPresentationMaqueta,st=Maq.tiempo(at.p,maq.introFrac),cam=window.View3D.cameraState;
  if(st.stage==='recorrido'&&st.markers<=0){cubrir(ctx,source,w,h);return st;}
  const sw=source.width,sh=source.height,C=Maq.cubrir(sw,sh,w,h);
  const base=P=>{const r=Maq.proyectar(cam,sw,sh,P);return r&&C.map(r);};
  const sp=maq.spec,[fe,cs]=maq.sheets,abat=Maq.lamina(fe.plano,0),abatC=Maq.lamina(cs.plano,0,cs.plano.desliza);
  // Encaje de los dibujos abatidos (vista casi ortográfica desde arriba), con la cámara de p = 0 y por tamaño de salida.
  const key=w+'x'+h;
  if(!maq.fits[key]){const at0=P=>{const r=Maq.proyectar(maq.cam0,sw,sh,P);return r&&C.map(r);};
   const pts=[...sp.footprint,...[0,1].flatMap(s=>[0,1].flatMap(t=>[abat(s,t),abatC(s,t)]))].map(at0).filter(Boolean);
   maq.fits[key]=pts.length?Maq.encaje([Math.min(...pts.map(q=>q[0])),Math.min(...pts.map(q=>q[1])),Math.max(...pts.map(q=>q[0])),Math.max(...pts.map(q=>q[1]))],w,h,.05):{s:1,tx:0,ty:0};}
  const fit=maq.fits[key],z=st.zoom,k=1+(fit.s-1)*z,ox=fit.tx*z,oy=fit.ty*z;
  const punto=P=>{const r=base(P);return r&&[r[0]*k+ox,r[1]*k+oy];};
  // Capa de render: tinta (contorno) bajo el barrido, render con materiales por delante del barrido.
  if(!maq.work||maq.work.width!==w||maq.work.height!==h){maq.work=Object.assign(document.createElement('canvas'),{width:w,height:h});maq.inkCanvas=Object.assign(document.createElement('canvas'),{width:w,height:h});}
  const work=maq.work,wg=work.getContext('2d',{willReadFrequently:true});
  // El encaje se compone con el recorte del vídeo sobre la imagen ORIGEN: al alejarse se ve lo que el recorte dejaba
  // fuera (en un lienzo vertical, p. ej. desde el móvil, la planta entera y las láminas). Fuera de la imagen, su fondo.
  const kk=C.k*k;wg.setTransform(1,0,0,1,0,0);wg.clearRect(0,0,w,h);wg.setTransform(kk,0,0,kk,ox-C.ox*kk,oy-C.oy*kk);wg.drawImage(source,0,0);wg.setTransform(1,0,0,1,0,0);
  if(kk<C.k-1e-9){
   const img=wg.getImageData(0,0,w,h),d=img.data,x0=Math.min(w-1,Math.max(0,Math.ceil(ox-C.ox*kk)+2)),y0=Math.min(h-1,Math.max(0,Math.ceil(oy-C.oy*kk)+2)),j0=(y0*w+x0)*4,bg=[d[j0],d[j0+1],d[j0+2]];
   for(let j=0;j<d.length;j+=4){const a=d[j+3]/255;if(a<1){for(let c=0;c<3;c++)d[j+c]=d[j+c]*a+bg[c]*(1-a);d[j+3]=255;}}
   wg.putImageData(img,0,0);
  }
  ctx.save();ctx.fillStyle=PAPEL;ctx.fillRect(0,0,w,h);
  if(st.sweep<1){
   const img=wg.getImageData(0,0,w,h),ink=wg.createImageData(w,h);Maq.tinta(img.data,w,h,ink.data);
   maq.inkCanvas.getContext('2d').putImageData(ink,0,0);ctx.drawImage(maq.inkCanvas,0,0);
  }
  if(st.sweep>0){
   // Barrido diagonal: el acabado avanza sobre la misma forma que ya se ve en línea.
   const reach=st.sweep*(w+h*.6);ctx.save();ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(reach,0);ctx.lineTo(reach-h*.6,h);ctx.lineTo(0,h);ctx.closePath();ctx.clip();ctx.drawImage(work,0,0);ctx.restore();
  }
  ctx.setTransform(1,0,0,1,0,0);
  // Láminas: el alzado gira sobre su arista de fachada; la sección se acerca a su corte mientras se levanta.
  const a=st.sheets,tags=[];
  if(a>0){
   const fold=st.fold;
   tags.push([lamina(ctx,cs,punto,a*.9,fold,cs.plano.desliza*(1-st.slide)),cs.label],[lamina(ctx,fe,punto,a*.94,fold,0),fe.label]);
   for(const [r,label] of tags)if(r)rotuloLamina(ctx,r.tag,label,a*(1-fold*.6));
   // La línea de corte de la sección, sobre la planta, mientras la sección sigue abatida.
   const c0=punto(sp.cut.base),c1=punto([sp.cut.base[0]+sp.cut.along[0]*sp.cut.width,0,sp.cut.base[2]+sp.cut.along[2]*sp.cut.width]);
   if(c0&&c1){ctx.save();ctx.globalAlpha=a*(1-st.fold);ctx.strokeStyle=ACCION;ctx.lineWidth=2;ctx.setLineDash([14,6,3,6]);ctx.beginPath();ctx.moveTo(...c0);ctx.lineTo(...c1);ctx.stroke();ctx.restore();}
   // La planta: su rótulo junto a la huella, mientras se lee como dibujo.
   const tp=rotuloPlanta(maq,punto,w,h);if(tp)rotuloLamina(ctx,tp,tx('Planta','Floor plan','平面图'),a*(1-st.fold));
  }
  // Marcas de registro: A (esquina) y B (hueco) en el modelo; B también sobre el alzado mientras gira hacia su sitio.
  if(st.markers>0){
   // Leyenda en dos líneas, con el mismo glifo que las marcas.
   ctx.save();ctx.font='600 15px system-ui,sans-serif';
   const lines=[['A',tx('esquina de la fachada','façade corner','立面转角')],['B',tx('hueco de la fachada','façade opening','立面洞口')]];
   const lw=Math.max(...lines.map(l=>ctx.measureText(l[1]).width))+56,lh=62,box=esquinaLeyenda(maq,w,h,lw,lh,C,sw,sh);
   ctx.globalAlpha=st.markers;ctx.fillStyle='rgba(255,254,249,.92)';ctx.fillRect(box[0],box[1],lw,lh);ctx.strokeStyle=BORDE;ctx.lineWidth=1;ctx.strokeRect(box[0],box[1],lw,lh);
   ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillStyle=TINTA;lines.forEach(([,t],i)=>ctx.fillText(t,box[0]+44,box[1]+17+i*28));ctx.restore();
   lines.forEach(([l],i)=>marca(ctx,[box[0]+22,box[1]+17+i*28],l,st.markers));
   const m=puntosMarca(maq,st,punto);
   if(m.Bs&&m.Bp){ctx.save();ctx.globalAlpha=st.markers*a*.8;ctx.setLineDash([5,5]);ctx.strokeStyle=ACCION;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(...m.Bp);ctx.lineTo(...m.Bs);ctx.stroke();ctx.restore();
    marca(ctx,m.Bs,'B',st.markers*a,{hueca:true});marca(ctx,m.Bp,'B',st.markers*(1-st.fold));}
   marca(ctx,m.A,'A',st.markers);marca(ctx,m.B,'B',st.markers);
  }
  ctx.restore();
  return st;
 }
 /** Exportación determinista: cada fotograma se renderiza en su instante exacto del guion. */
 function exportar({width=1280,height=720,fps=30,signal,onProgress,drone=false,maqueta=false,rotulos=true,targetBytes=3.8e6,maxBytes=Infinity}={}){
  return sesion(tx('Ya hay una grabación en curso.','A recording is already running.','已有录制在进行。'),async alLimpiar=>{
   const cfg=await configuracion(width,height,fps);if(!cfg)throw Object.assign(Error(tx('Este navegador no puede exportar el recorrido cinematográfico (sin WebCodecs H.264).','This browser cannot export the cinematic tour (no WebCodecs H.264).','此浏览器无法导出电影式路线（无 WebCodecs H.264）。')),{code:'NO_WEBCODECS'});
   const source=document.querySelector('#view3d canvas');if(!source)throw Error(tx('Vista 3D no disponible.','3D view not available.','三维视图不可用。'));
   const {plan,views,shots,A,sheets}=await preparar(alLimpiar,{signal,drone,maqueta,outputAspect:width/height,salida:drone?null:{width,height}});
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
      if(i%3===0){const shot=plan.at(times[i]).shot;progress?.(i/times.length,shot.label,shot.stop||shot.to||null);}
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
  *  aplicador y el mismo encuadre de salida (1280 × 720) que la exportación. Restaura la vista. */
 function fotograma(t,{reducedMotion=reduce(),maqueta=false}={}){
  return sesion('busy',async alLimpiar=>{const {plan,A,sheets}=await preparar(alLimpiar,{reducedMotion,maqueta,salida:{width:1280,height:720}});
   const at=A.aplicar(plan,Math.min(plan.duration,Math.max(0,t)));await dosFotogramas();const c=document.querySelector('#view3d canvas');
   if(!sheets)return {dataUrl:c.toDataURL('image/png'),width:c.width,height:c.height,shot:at.shot.label};
   const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=720;
   const st=componer(canvas.getContext('2d'),c,canvas.width,canvas.height,sheets,at);
   return {dataUrl:canvas.toDataURL('image/png'),width:canvas.width,height:canvas.height,shot:at.shot.label,etapa:st?.stage||null,pliegue:st?.fold??null};});}
 /** Diagnóstico de solo lectura: la pose REAL de la cámara en cada fotograma del guion (sin codificar). */
 function trayectoria({fps=10,reducedMotion=reduce()}={}){
  return sesion('busy',async alLimpiar=>{const {plan,A}=await preparar(alLimpiar,{reducedMotion,ocultarCapas:false,salida:{width:1280,height:720}});const out=[];
   for(const t of plan.frameTimes(fps)){const a=A.aplicar(plan,t),c=window.View3D.cameraState,pose=window.View3D.presentationPose();out.push({t,kind:a.kind,index:a.index,position:c.position,quaternion:c.quaternion,fov:c.fov,target:pose.target});}
   return {frames:out,cuts:plan.cuts,shots:plan.shots.map(s=>({kind:s.kind,t0:s.t0,t1:s.t1,label:s.label})),duration:plan.duration};});}
 window.FloorPlanPresentationFilm=Object.freeze({rotulo,planificar,guion,previsualizar,exportar,disponible,fotograma,trayectoria,
  maquetaDisponible:()=>!!maquetaSpec(),maquetaMotivo,
  /** Diagnóstico de solo lectura: las marcas A y B y la lámina del alzado en el mundo de View3D (m). */
  maquetaRegistro:()=>{const s=maquetaSpec();return s&&JSON.parse(JSON.stringify({A:s.A,B:s.B,huecoAncho:s.huecoAncho,fachada:s.facade,corte:s.cut}));},get busy(){return busy;}});
})();
