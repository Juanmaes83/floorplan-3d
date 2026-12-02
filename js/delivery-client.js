/* ENT-01: read-only preview or published 3D visit (index.html?entrega=…).
   The same Rubik app, in a read-only client mode started by the boot script in <head> (in-memory storage, editor chrome
   hidden): this file loads the authorised delivery snapshot from the same-origin opener or /api/delivery, then imports it through Rubik's own
   importer, and offers the client exactly what the delivery says is available:
   - «Explorar la vivienda»: Rubik's 3D view and its walk mode (keyboard + mouse on a computer, joystick + swipe on a
     phone), with doors and collisions, unchanged;
   - «Ver la presentación»: Rubik's presentation, with the rooms and order the professional chose (the presentation
     sidecar carried by the delivery, put in this tab's memory before the presentation reads it).
   Nothing here edits, saves or uploads: the editor is hidden, storage is memory, and the project never leaves the page. */
(function(){
 'use strict';
 // Regla del idioma visible: el título que se MUESTRA pasa por el embudo nm() (un nombre guardado en chino nunca se ve en ES/EN).
 const shownTitle=()=>{const t=snap?.title||'';try{return (typeof nm==='function'?nm(t):t)||t;}catch{return t;}};
 const D=window.RUBIK_DELIVERY,app=window.FloorPlanApp,Delivery=window.FloorPlanClientDelivery;
 if(!D||!app||!Delivery)return;
 let snap=null,lang='es',mode='gate';
 // Dialogs the client mode hides (css/delivery-client.css) must never stay open as modals: a hidden modal makes the
 // whole page inert. The editor's welcome dialog never opens for a client; the presentation's set-up dialog is closed
 // whenever the client is back at the gate.
 const HIDDEN_DIALOGS=['#welcomeDialog','#presentationConfig'];
 const welcome=document.querySelector('#welcomeDialog');if(welcome){welcome.showModal=()=>{};welcome.show=()=>{};}
 const closeHidden=()=>{for(const q of HIDDEN_DIALOGS)document.querySelector(q+'[open]')?.close();};
 const tx=(es,en,zh)=>({es,en,zh})[lang]||es;
 const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;parent?.append(n);return n;};
 const btn=(text,parent,cls='btn')=>{const b=el('button',text,parent,cls);b.type='button';return b;};
 // C-05 · G7 · un toque abre la visita aunque el navegador no sintetice el «click» del toque (Chromium en Windows puede
 // entregar touchstart y touchend al botón sin click al volver de la visita). Con el dedo, la acción se dispara al
 // levantarlo si empezó y terminó dentro del botón; un gesto que el navegador convierte en desplazamiento llega como
 // pointercancel y no hace nada. El click que llegue después de ese toque se ignora: un toque, una sola activación.
 // Teclado (Enter y Espacio) y ratón siguen yendo por click.
 let entries=0;
 function onActivate(b,fn){
  let down=null,tapped=0;
  b.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.isPrimary)down=e.pointerId;});
  b.addEventListener('pointercancel',e=>{if(e.pointerId===down)down=null;});
  b.addEventListener('pointerup',e=>{if(e.pointerId!==down)return;down=null;const r=b.getBoundingClientRect(),m=8;
   if(e.clientX<r.left-m||e.clientX>r.right+m||e.clientY<r.top-m||e.clientY>r.bottom+m)return;
   tapped=performance.now();fn();});
  // El toque ya abrió la visita: su touchend cancela el gesto para que el navegador no sintetice un click que caería sobre
  // lo que queda debajo (la tarjeta de entrada, que empezaría el recorrido sin «Empezar»).
  b.addEventListener('touchend',e=>{if(tapped&&performance.now()-tapped<1500&&e.cancelable)e.preventDefault();},{passive:false});
  b.addEventListener('click',()=>{if(tapped&&performance.now()-tapped<1500){tapped=0;return;}fn();});
 }
 const touch=matchMedia('(pointer: coarse)').matches;
 const webgl=(()=>{try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'));}catch{return false;}})();
 // Read in <head> before the app's router rewrites the hash; going back skips the entries the app pushed since.
 const fromDocument=!!D.fromDocument;
 // ── Gate: what the client sees first, before and between visits ──────────────────────────────────────────────────
 const gate=el('section',undefined,document.body,'delivery-gate');gate.id='deliveryGate';gate.setAttribute('aria-live','polite');gate.dataset.state='loading';
 const bar=el('div',undefined,document.body,'delivery-bar');bar.id='deliveryBar';bar.hidden=true;
 function header(parent){
  const h=el('header',undefined,parent,'delivery-studio');
  if(snap?.studio?.logo){const img=el('img',undefined,h);img.src=snap.studio.logo;img.alt='';}
  el('span',snap?.studio?.name?tx(`Entrega de ${snap.studio.name}`,`Delivered by ${snap.studio.name}`,`由 ${snap.studio.name} 交付`):tx('Entrega con Rubik Sota','Delivered with Rubik Sota','通过 Rubik Sota 交付'),h);
 }
 function back(parent){
  if(!fromDocument)return;const b=btn(tx('Volver al documento','Back to the document','返回文档'),parent,'btn delivery-back');b.id='deliveryBack';b.onclick=()=>history.go(-(Math.max(0,history.length-D.historyStart)+1));
 }
 function render(state,detail=''){
  closeHidden();gate.dataset.state=state;gate.hidden=false;gate.replaceChildren();bar.hidden=true;mode='gate';document.documentElement.classList.remove('delivery-in-visit');
  const card=el('div',undefined,gate,'delivery-card');header(card);
  if(state==='loading'){el('p',tx('Preparando tu vivienda…','Preparing your home…','正在准备您的住宅…'),card,'delivery-status').setAttribute('role','status');return;}
  if(state==='error'){
   el('h1',detail==='missing'?tx('Esta visita ya no está disponible','This visit is no longer available','该参观已不可用'):detail==='expired'?tx('Esta visita ha caducado','This visit has expired','该参观已到期'):tx('No se pudo abrir la visita','The visit could not be opened','无法打开参观'),card,'delivery-title');
   el('p',detail==='missing'?tx('Puede que el profesional la haya retirado o que el enlace esté incompleto. Pídele un enlace nuevo.','The professional may have withdrawn it, or the link is incomplete. Ask for a new link.','专业人员可能已撤回，或链接不完整。请索取新链接。')
    :detail==='expired'?tx('El enlace llegó a su fecha de caducidad. Pide al profesional un enlace nuevo.','The link reached its expiry date. Ask the professional for a new link.','链接已到期。请向专业人员索取新链接。')
    :tx('Comprueba tu conexión y vuelve a intentarlo.','Check your connection and try again.','请检查网络后重试。'),card,'delivery-lead');
   const row=el('div',undefined,card,'delivery-actions');if(detail!=='missing'&&detail!=='expired'){const r=btn(tx('Reintentar','Try again','重试'),row,'btn primary');r.id='deliveryRetry';r.onclick=load;}back(row);return;
  }
  // ready / no-3d
  const fig=el('figure',undefined,card,'delivery-hero');
  if(snap.hero){const img=el('img',undefined,fig);img.src=snap.hero;img.alt=tx('Vista real del modelo 3D de la vivienda','Real view of the 3D model of the home','住宅三维模型的真实视图');}
  // No prepared view: the axonometric scheme drawn from the delivered model itself (never a stock image).
  else if(!window.FloorPlanProjectPreview?.axonometric(fig,{label:tx('Esquema de la vivienda entregada','Scheme of the delivered home','交付住宅示意图')})){fig.classList.add('is-empty');el('span',snap.title,fig);}
  else fig.classList.add('is-scheme');
  el('p',tx('Descubre tu vivienda en 3D','Discover your home in 3D','以三维方式探索您的住宅'),card,'delivery-eyebrow');
  el('h1',shownTitle(),card,'delivery-title').id='deliveryTitle';
  const caps=snap.capabilities;
  el('p',caps.guided?tx('Explora los espacios a tu ritmo o sigue la presentación que tu profesional ha preparado para ti.','Explore the spaces at your own pace or follow the presentation your professional prepared for you.','按自己的节奏探索空间，或观看专业人员为您准备的展示。')
   :tx('Explora los espacios a tu ritmo, como si caminaras por ellos.','Explore the spaces at your own pace, as if walking through them.','按自己的节奏探索空间，如同身临其境。'),card,'delivery-lead');
  const row=el('div',undefined,card,'delivery-actions');
  if(state==='no-3d'){
   el('p',tx('Este dispositivo no puede mostrar la visita 3D. Puedes abrirla desde otro ordenador o móvil reciente.','This device cannot show the 3D visit. Open it on another recent computer or phone.','此设备无法显示三维参观。请在其他较新的电脑或手机上打开。'),card,'delivery-note is-warn').id='deliveryNo3d';back(row);return;
  }
  if(caps.walk){const w=btn(tx('Explorar la vivienda','Explore the home','探索住宅'),row,'btn primary');w.id='deliveryWalk';onActivate(w,()=>visit('walk'));}
  if(caps.guided){const g=btn(tx('Ver la presentación','Watch the presentation','观看展示'),row,caps.walk?'btn':'btn primary');g.id='deliveryGuided';onActivate(g,()=>visit('guided'));}
  back(row);
  const facts=el('ul',undefined,card,'delivery-facts');facts.id='deliveryFacts';
  const rooms=roomNames();if(caps.guided)el('li',tx(`Presentación: ${rooms.length} ${rooms.length===1?'estancia':'estancias'}${snap.presentation.levels.length>1?` en ${snap.presentation.levels.length} plantas`:''} · ${rooms.slice(0,4).join(', ')}${rooms.length>4?'…':''}`,`Presentation: ${rooms.length} room${rooms.length===1?'':'s'}${snap.presentation.levels.length>1?` on ${snap.presentation.levels.length} levels`:''}`,`展示：${rooms.length} 个房间`),facts);
  el('li',touch?tx('En el móvil: mueve el joystick para caminar y desliza para mirar alrededor.','On a phone: move the joystick to walk and swipe to look around.','手机上：拖动摇杆行走，滑动环顾四周。')
   :tx('En el ordenador: teclas W A S D o flechas para caminar y el ratón para mirar. Esc para pausar.','On a computer: W A S D or arrow keys to walk and the mouse to look. Esc to pause.','电脑上：用 W A S D 或方向键行走，用鼠标环顾。Esc 暂停。'),facts);
  el('li',tx('Visita de solo lectura: la vivienda no se puede modificar desde aquí. Necesita conexión a internet.','Read-only visit: the home cannot be changed from here. Needs an internet connection.','只读参观：无法在此修改住宅。需要联网。'),facts);
  const foot=el('p',tx(`Versión entregada el ${new Date(snap.createdAt).toLocaleDateString(({es:'es-ES',en:'en-GB',zh:'zh-CN'})[lang])}${snap.source.versionCode?` · ${snap.source.versionCode}`:''}`,`Version delivered on ${new Date(snap.createdAt).toLocaleDateString('en-GB')}`,`交付版本 ${new Date(snap.createdAt).toLocaleDateString('zh-CN')}`),card,'delivery-version');foot.id='deliveryVersion';
  if(interrupted){const n=el('p',tx('La vista 3D se interrumpió (el dispositivo liberó la memoria gráfica). Vuelve a entrar; si se repite, cierra otras pestañas.','The 3D view was interrupted (the device released graphics memory). Enter again; if it happens again, close other tabs.','三维视图已中断。请重新进入；若再次发生，请关闭其他标签页。'),card,'delivery-note is-warn');n.id='deliveryInterrupted';interrupted=false;}
  if(D.preview){const p=el('p',tx('Vista previa: así lo verá tu cliente. No se ha publicado nada.','Preview: this is what your client will see. Nothing has been published.','预览：客户将看到此内容。尚未发布任何内容。'),card,'delivery-note');p.id='deliveryPreviewNote';}
  (row.querySelector('.primary')||row.querySelector('button'))?.focus({preventScroll:true});
 }
 function roomNames(){
  const out=[];const projects=snap.content.building?snap.content.building.levels.map(l=>l.project):[snap.content.project];
  for(const s of snap.presentation.sidecars){const p=projects.find(x=>x.id===s.projectId);for(const id of s.roomIds){const r=p?.rooms.find(x=>x.id===id);if(r)out.push(typeof nm==='function'?nm(r.name):r.name);}}
  return out;
 }
 // ── Visit: Rubik's own 3D view, walk mode and presentation ───────────────────────────────────────────────────────
 function showBar(label){
  bar.replaceChildren();bar.hidden=false;el('strong',shownTitle(),bar,'delivery-bar-title');el('span',label,bar,'delivery-bar-mode');
  const x=btn(tx('Salir de la visita','Leave the visit','退出参观'),bar,'btn delivery-bar-exit');x.id='deliveryExit';x.onclick=leave;
 }
 let watch=0;
 // ── C-05 · inmersión, Atrás por niveles y vuelta al mismo punto ──────────────────────────────────────────────────
 // En el teléfono la visita pide pantalla completa (dentro del gesto que la abre; si el navegador no puede, la vista
 // ocupa ya toda la pantalla y solo queda la barra con la salida). Atrás cierra primero la capa abierta (un diálogo) y,
 // sin capas, vuelve a la portada: la revisión no cambia y «Explorar la vivienda» retoma la visita donde se dejó.
 const fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement;
 function enterImmersive(){if(!touch||fsEl())return;const de=document.documentElement,req=de.requestFullscreen||de.webkitRequestFullscreen;
  if(req)try{Promise.resolve(req.call(de,{navigationUI:'hide'})).catch(()=>{});}catch{}}
 function exitImmersive(){if(!fsEl())return;const x=document.exitFullscreen||document.webkitExitFullscreen;try{Promise.resolve(x?.call(document)).catch(()=>{});}catch{}}
 let lastPose=null,visitEntry=false,skipPop=false;
 // C-05 · la última decisión del usuario manda. Cada entrada, salida o Atrás abre un turno nuevo: una apertura que se
 // resuelve tarde (la vista 3D tarda en prepararse) solo continúa si su turno sigue vigente; si no, no toca nada, porque el
 // turno más reciente ya dejó la vista como el usuario pidió. Una entrada nueva espera a la preparación 3D en curso en vez
 // de chocar con ella. La pose para retomar queda ligada a la identidad de la entrega (FloorPlanClientDelivery.identity).
 let turn=0,entering=null;
 const identity=()=>Delivery.identity?.(snap)||null;
 const enter3D=()=>entering||(entering=Promise.resolve(app.enterPresentation3D()).finally(()=>{entering=null;}));
 // El modo paseo arranca con el botón de modo de la escena; si una animación de la escena (p. ej. la vuelta a la vista
 // aérea de la salida anterior) aún lo impide, se espera a que termine y se vuelve a pedir, dentro del mismo turno.
 async function startWalk(my){
  for(let i=0;i<60&&my===turn;i++){
   if(!window.View3D?.walking?.())document.querySelector('[data-mode="walk"]')?.click();
   if(window.View3D?.walking?.())return true;
   await new Promise(r=>setTimeout(r,50));
  }
  return !!window.View3D?.walking?.();
 }
 // Atrás por niveles. Una capa abierta (diálogo modal) se cierra con la «petición de cierre» del navegador: en Android el
 // gesto Atrás la cierra sin navegar, igual que Escape. Si un navegador sin ese mecanismo llega aquí con una capa abierta,
 // se cierra y la visita conserva su entrada. Sin capas, Atrás vuelve a la portada. Solo se añaden entradas de historial
 // dentro del gesto que abre la visita: Chrome salta con Atrás las añadidas sin gesto.
 // En captura y sin propagar: el Atrás de la visita es de la visita (el enrutador del editor no debe actuar por él).
 addEventListener('popstate',e=>{
  if(skipPop){skipPop=false;e.stopImmediatePropagation();return;}
  if(!visitEntry||mode==='gate')return;
  e.stopImmediatePropagation();
  const layer=[...document.querySelectorAll('dialog[open]')].filter(d=>!d.closest('#deliveryGate')).pop();
  if(layer){layer.close();history.pushState({rubikVisit:mode},'');return;}
  visitEntry=false;leave({fromBack:true});
 },true);
 async function visit(kind){
  if(mode!=='gate'||gate.hidden)return;   // la portada a la vista es la única puerta de entrada; nunca dos entradas por un gesto
  entries++;const my=++turn;
  gate.hidden=true;document.documentElement.classList.add('delivery-in-visit');mode=kind;
  enterImmersive();if(!visitEntry){history.pushState({rubikVisit:kind},'');visitEntry=true;}
  try{
   if(kind==='walk'){
    const ready=await enter3D();if(my!==turn)return;
    if(!ready)throw Error('3d');
    if(!await startWalk(my)){if(my!==turn)return;throw Error('walk');}
    if(my!==turn)return;
    showBar(tx('Exploración libre','Free exploration','自由探索'));
    if(lastPose&&lastPose.identity===identity())window.View3D?.setWalkPose?.(lastPose.pose);
    openMap();
   }else{
    showBar(tx('Presentación preparada','Prepared presentation','预设展示'));seedPresentation();
    window.FloorPlanPresentation.open();
    const start=document.querySelector('#presentationConfig .presentation-config-actions .btn');if(!start)throw Error('presentation');start.click();
    // Back to the gate when the presentation ends — only once it has really started (a building's presentation takes a
    // moment to start); if it never starts, the client gets the gate back instead of an empty screen.
    clearInterval(watch);let seen=false;const since=Date.now();
    watch=setInterval(()=>{if(mode!=='guided')return clearInterval(watch);const on=!!window.FloorPlanPresentation.active;if(on)seen=true;
     if((seen&&!on&&!document.querySelector('#presentationConfig[open]'))||(!seen&&Date.now()-since>90000))leave();},700);
   }
  }catch{if(my!==turn)return;exitImmersive();if(visitEntry){visitEntry=false;skipPop=true;history.back();}render('ready');}
 }
 function leave({fromBack=false}={}){
  ++turn;
  if(mode==='walk'){const pose=window.View3D?.walkPose?.();if(pose)lastPose={pose,identity:identity()};}
  exitImmersive();
  if(visitEntry&&!fromBack){visitEntry=false;skipPop=true;history.back();}
  clearInterval(watch);closeMap();
  if(window.FloorPlanPresentation?.active)document.querySelector('#presentationClose')?.click();
  document.querySelector('#walkExit')?.offsetParent&&document.querySelector('#walkExit').click();
  document.querySelector('[data-mode="orbit"]')?.click();
  render(webgl?'ready':'no-3d');
 }
 // The professional's decision (rooms and order, per level) becomes this tab's presentation sidecar: the presentation
 // then opens with exactly that selection, never a default of the client's browser.
 function seedPresentation(){
  const Core=window.FloorPlanPresentationCore;if(!Core)return;
  const projects=snap.content.building?(window.FloorPlanBuildingUI?.building?.levels||[]).map(l=>l.project):[app.project];
  for(const s of snap.presentation.sidecars){const p=projects.find(x=>x.id===s.projectId);if(!p)continue;
   try{localStorage.setItem(Core.key(app.entryId,p.id),JSON.stringify(Core.sidecar(p.id,app.entryId,FloorPlanGuide.revision(p),s.roomIds)));}catch{}}
 }
 // ── Free-walk mini-map ───────────────────────────────────────────────────────────────────────────────────────────
 // The presentation's orientation map (FloorPlanPresentationCore.minimap + its .presentation-minimap look), for the free
 // walk: where the visitor is and looks, the room they are in, every room of the level; a room is a button that moves
 // the visitor into it (View3D.walkToRoom: inside the room, clear of walls and doors). Collapsible; the choice is kept
 // for this visit. On a short screen (phone in landscape) it starts collapsed so the home stays in view.
 const Map2=window.FloorPlanDeliveryMap,PCore=window.FloorPlanPresentationCore,SVG='http://www.w3.org/2000/svg';
 let map=null,mapOpen=null,mapTimer=0,mapRoom=undefined,mapMarker=null,mapSvg=null;
 const roomLabel=r=>r?(typeof nm==='function'?nm(r.name):r.name)||tx('Estancia','Room','房间'):tx('Fuera de las estancias','Outside the rooms','房间外');
 const svgEl=(tag,parent,attrs)=>{const n=document.createElementNS(SVG,tag);for(const [k,v] of Object.entries(attrs||{}))n.setAttribute(k,v);parent.append(n);return n;};
 function mapRooms(){return (app.geometry?.rooms||[]).filter(r=>r.poly?.length>=3);}
 function openMap(){
  closeMap();if(!Map2||!PCore?.minimap||!window.View3D?.walkPose)return;
  const data=PCore.minimap(app.geometry,null,null);if(!data)return;
  if(mapOpen===null)mapOpen=innerHeight>=520;
  map=el('section',undefined,document.querySelector('#stage'),'presentation-minimap delivery-map');map.id='deliveryMap';map.setAttribute('aria-label',tx('Plano de la vivienda','Home map','住宅平面图'));
  for(const t of ['pointerdown','pointerup','touchstart','touchmove','wheel','click','dblclick'])map.addEventListener(t,e=>e.stopPropagation(),{passive:true});
  const head=el('div',undefined,map,'delivery-map-head');
  const here=el('p','',head,'delivery-map-here');here.id='deliveryMapHere';here.setAttribute('aria-live','polite');
  const toggle=btn('',head,'btn delivery-map-toggle');toggle.id='deliveryMapToggle';toggle.setAttribute('aria-controls','deliveryMapPanel');
  const panel=el('div',undefined,map,'presentation-minimap-panel delivery-map-panel');panel.id='deliveryMapPanel';
  mapSvg=svgEl('svg',panel,{viewBox:data.viewBox.join(' '),role:'group','aria-label':tx('Estancias: pulsa una para ir','Rooms: press one to go there','房间：点击前往')});
  const size=Math.max(data.viewBox[2],data.viewBox[3]);
  for(const r of data.rooms){
   const poly=svgEl('polygon',mapSvg,{points:r.poly.map(p=>p.join(',')).join(' '),'data-room-id':r.id,class:'presentation-minimap-room selectable',role:'button',tabindex:'0','aria-label':tx(`Ir a ${roomLabel(r)}`,`Go to ${roomLabel(r)}`,`前往 ${roomLabel(r)}`)});
   const go=()=>{const ok=window.View3D.walkToRoom(r.id);note.textContent=ok?'':tx('No hay un sitio libre en esa estancia.','There is no free spot in that room.','该房间没有空位。');updateMap(true);};
   poly.addEventListener('click',go);poly.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go();}});
  }
  // A name is printed only where it fits inside its room; every room keeps its full name as a tooltip and in the
  // «you are here» line, so small rooms never turn the map into overlapping text.
  const font=Math.round(size*.04);
  for(const r of data.rooms){const xs=r.poly.map(p=>p[0]),ys=r.poly.map(p=>p[1]),w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys),name=roomLabel(r);
   svgEl('title',mapSvg.querySelector(`polygon[data-room-id="${CSS.escape(r.id)}"]`),{}).textContent=name;
   if(name.length*font*.56>w*.9||font*1.3>h)continue;
   const t=svgEl('text',mapSvg,{x:Math.round((Math.max(...xs)+Math.min(...xs))/2),y:Math.round((Math.max(...ys)+Math.min(...ys))/2),class:'delivery-map-label','font-size':font});t.textContent=name;}
  mapMarker=svgEl('g',mapSvg,{class:'delivery-map-you','aria-hidden':'true'});mapMarker.dataset.size=size;
  svgEl('path',mapMarker,{class:'delivery-map-cone'});svgEl('circle',mapMarker,{class:'delivery-map-dot'});
  const note=el('p','',panel,'delivery-map-note');note.setAttribute('role','status');
  const sync=()=>{toggle.textContent=mapOpen?tx('Ocultar plano','Hide map','隐藏平面图'):tx('Ver plano','Show map','显示平面图');toggle.setAttribute('aria-expanded',String(mapOpen));panel.hidden=!mapOpen;map.classList.toggle('is-collapsed',!mapOpen);};
  toggle.onclick=()=>{mapOpen=!mapOpen;sync();updateMap(true);};sync();
  mapRoom=undefined;updateMap(true);mapTimer=setInterval(()=>updateMap(false),150);
 }
 function updateMap(force){
  if(!map)return;const pose=window.View3D.walkPose();if(!pose)return;
  const r=Map2.roomAt(mapRooms(),pose.x,pose.y),id=r?.id||null;
  if(force||id!==mapRoom){mapRoom=id;document.querySelector('#deliveryMapHere').textContent=roomLabel(r);
   for(const p of mapSvg.querySelectorAll('polygon'))p.classList.toggle('active',p.dataset.roomId===id),p.setAttribute('aria-current',p.dataset.roomId===id?'location':'false');}
  if(!mapOpen)return;const m=Map2.marker(pose,+mapMarker.dataset.size);if(!m)return;
  mapMarker.querySelector('path').setAttribute('d',m.cone);const dot=mapMarker.querySelector('circle');dot.setAttribute('cx',m.x);dot.setAttribute('cy',m.y);dot.setAttribute('r',m.r);
  map.dataset.x=m.x;map.dataset.y=m.y;map.dataset.angle=m.angleDeg;map.dataset.room=id||'';
 }
 function closeMap(){clearInterval(mapTimer);mapTimer=0;map?.remove();map=null;mapSvg=null;mapMarker=null;}
 // ── Loading ───────────────────────────────────────────────────────────────────────────────────────────────────────
 async function receive(){
  if(D.preview){
   return new Promise((resolve,reject)=>{
    const t=setTimeout(()=>reject(Error('timeout')),15000);
    addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==window.opener||e.data?.type!=='rubik-delivery-snapshot')return;clearTimeout(t);resolve(e.data.snapshot);});
    if(!window.opener){clearTimeout(t);reject(Error('missing'));return;}
    window.opener.postMessage({type:'rubik-delivery-ready'},location.origin);
   });
  }
  const r=await fetch('api/delivery?f='+encodeURIComponent(D.source),{cache:'no-store'});
  if(r.status===404)throw Error('missing');if(r.status===410)throw Error('expired');if(!r.ok)throw Error('network');return r.json();
 }
 async function load(){
  render('loading');
  try{
   const raw=await receive();snap=Delivery.validate(raw);lang=snap.lang;
   if(typeof setLang==='function'&&typeof LANG==='string'&&LANG!==lang){try{setLang(lang);}catch{}}
   document.title=`${shownTitle()} · ${tx('Visita 3D','3D visit','三维参观')}`;
   const content=snap.content.building||snap.content.project;
   const file=new File([JSON.stringify(content)],'entrega.json',{type:'application/json'});
   if(!await app.importProjectFile(file))throw Error('import');
   render(webgl?'ready':'no-3d');
  }catch(e){snap=snap&&snap.content?snap:null;render('error',/missing/.test(e.message)?'missing':/expired/.test(e.message)?'expired':'network');}
 }
 let interrupted=false;
 addEventListener('webglcontextlost',()=>{if(mode!=='gate'){interrupted=true;leave();}},true);
 window.FloorPlanDeliveryClient={get state(){return gate.dataset.state;},get mode(){return mode;},get snapshot(){return snap&&structuredClone(snap);},get identity(){return identity();},get resume(){return lastPose&&{identity:lastPose.identity,pose:{...lastPose.pose}};},get entries(){return entries;},visit,leave,get map(){return map?{open:mapOpen,room:map.dataset.room||null,x:+map.dataset.x,y:+map.dataset.y,angle:+map.dataset.angle}:null;}};
 if(document.readyState==='complete')load();else addEventListener('load',load,{once:true});
})();
