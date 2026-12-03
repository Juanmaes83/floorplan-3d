/* NAV-3D · «Empezar aquí» (Visita 3D del cliente, vista aérea).
   La persona elige en la planta visible dónde empieza el paseo: activa «Empezar aquí», toca o pulsa el suelo, ve un
   marcador y confirma con «Entrar aquí». El visor (index.html) valida y entra: View3D.startSpotAt (primer impacto = suelo
   de una estancia de la planta activa, dentro de su polígono, con sitio para la cámara del paseo) y View3D.walkFrom (vuelve
   a validar y coloca la cámara del paseo en ese punto). Aquí solo hay interfaz y estado:
   - El arrastre y los gestos de varios dedos siguen moviendo la vista aérea; solo un toque o clic deliberado elige.
   - Cancelar (botón, Escape o Atrás) quita el marcador y deja el encuadre como estaba: la cámara no se mueve al elegir.
   - Cambiar de modo, de planta o de revisión, o salir de la visita, descarta la selección pendiente.
   - Una sola cámara, un solo minimapa: no crea ninguno. La visita sigue siendo de solo lectura.
   Primer corte: solo en la visita del cliente (RUBIK_DELIVERY). «Recorrer», «Ir directamente» y «Elegir destino» no cambian. */
(function(){
 'use strict';
 if(!window.RUBIK_DELIVERY)return;
 const lang=()=>typeof LANG==='string'?LANG:'es';
 const tx=(es,en,zh)=>({es,en,zh})[lang()]||es;
 const coarse=matchMedia('(pointer: coarse)').matches;
 const V=()=>window.View3D,app=()=>window.FloorPlanApp;
 const REASON={
  wall:()=>tx('Ahí hay un muro. Elige un punto del suelo.','There is a wall there. Choose a point on the floor.','那里是墙。请选择地面上的点。'),
  door:()=>tx('Es una puerta. Elige un punto del suelo de una estancia.','That is a door. Choose a point on a room floor.','那是门。请选择房间地面上的点。'),
  furniture:()=>tx('Hay un mueble encima. Elige un punto de suelo libre.','There is furniture there. Choose a clear point on the floor.','那里有家具。请选择空旷的地面。'),
  'other-level':()=>tx('Ese suelo es de otra planta. Elige un punto de la planta que estás viendo.','That floor belongs to another level. Choose a point on the level you are viewing.','该地面属于其他楼层。请选择当前楼层的点。'),
  outside:()=>tx('Ese punto está fuera de las estancias. Elige un punto del suelo interior.','That point is outside the rooms. Choose a point on an indoor floor.','该点在房间之外。请选择室内地面。'),
  'no-space':()=>tx('No hay sitio para empezar ahí (demasiado cerca de un muro o de una puerta). Prueba un poco más lejos.','There is no room to start there (too close to a wall or a door). Try a little further away.','那里空间不足（离墙或门太近）。请稍远一些。'),
  mode:()=>tx('Vuelve a la vista aérea para elegir el punto.','Go back to the aerial view to choose the point.','请回到鸟瞰视图选择位置。'),
  unavailable:()=>tx('La vista 3D no está lista. Vuelve a intentarlo.','The 3D view is not ready. Try again.','三维视图尚未就绪。请重试。')};
 let box=null,state='idle',spot=null,key=null,timer=0;
 const roomName=id=>{const r=(app()?.project?.rooms||[]).find(x=>x.id===id);if(!r)return tx('la estancia','the room','房间');
  try{return (typeof roomDisplay==='function'?roomDisplay(r):(typeof nm==='function'?nm(r.name):r.name))||tx('la estancia','the room','房间');}catch{return tx('la estancia','the room','房间');}};
 // Identidad de lo que se está viendo: planta activa y revisión entregada. Si cambia, la selección pendiente se descarta.
 const viewKey=()=>JSON.stringify([app()?.entryId||null,app()?.levelContext?.activeLevelId??null,window.FloorPlanDeliveryClient?.identity??null,V()?.renderedSource??null]);
 const inAerialVisit=()=>window.FloorPlanDeliveryClient?.mode==='walk'&&document.body.dataset.mode3d==='orbit'&&!!V()?.navState?.available;
 function el(tag,cls,parent,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;parent?.append(n);return n;}
 function btn(id,text,parent,primary){const b=el('button',primary?'btn primary':'btn',parent,text);b.type='button';b.id=id;return b;}
 function mount(){
  const stage=document.querySelector('#view3d')?.parentElement||document.body;
  box=el('div','nav3d-start',stage);box.id='nav3dStart';box.setAttribute('role','group');box.setAttribute('aria-label',tx('Empezar aquí','Start here','从这里开始'));box.hidden=true;
  render();
 }
 function render(){
  if(!box)return;box.replaceChildren();box.dataset.state=state;box.dataset.lang=lang();
  if(state==='idle'){btn('nav3dStartHere',tx('Empezar aquí','Start here','从这里开始'),box).onclick=begin;
   el('span','nav3d-start-hint',box,tx('Elige en la planta dónde empezar el paseo','Choose on the plan where the walk starts','在平面上选择漫游起点'));return;}
  const msg=el('p','nav3d-start-msg',box);msg.id='nav3dStartMsg';msg.setAttribute('role','status');msg.setAttribute('aria-live','polite');
  const acts=el('div','nav3d-start-acts',box);
  if(state==='picking')msg.textContent=coarse?tx('Toca el suelo de la estancia donde quieres empezar. Arrastra para girar la vista.','Tap the floor of the room where you want to start. Drag to turn the view.','点击要开始的房间地面。拖动可旋转视图。')
   :tx('Haz clic en el suelo de la estancia donde quieres empezar. Arrastra para girar la vista.','Click the floor of the room where you want to start. Drag to turn the view.','点击要开始的房间地面。拖动可旋转视图。');
  else if(state==='invalid'){msg.textContent=(REASON[spot?.reason]||REASON.outside)();msg.classList.add('is-warn');}
  else if(state==='candidate'){msg.textContent=tx(`Empezar en ${roomName(spot.roomId)}`,`Start in ${roomName(spot.roomId)}`,`从${roomName(spot.roomId)}开始`);
   btn('nav3dStartConfirm',tx('Entrar aquí','Enter here','从这里进入'),acts,true).onclick=confirm;}
  btn('nav3dStartCancel',tx('Cancelar','Cancel','取消'),acts).onclick=()=>cancel(true);
 }
 function focus(id){requestAnimationFrame(()=>document.getElementById(id)?.focus({preventScroll:true}));}
 function begin(){
  if(!inAerialVisit())return;
  state='picking';spot=null;key=viewKey();V().clearStartMarker?.();V().setFloorPicker?.(onPick);render();place();focus('nav3dStartCancel');
  clearInterval(timer);timer=setInterval(watch,250);
 }
 // opts.camera: la cámara del momento del toque (el visor la fija al tocar; la inercia de la vista aérea la mueve después).
 function onPick(x,y,opts){
  if(state==='idle')return;if(viewKey()!==key){cancel(false);return;}
  const r=V()?.startSpotAt?.(x,y,opts)||{ok:false,reason:'unavailable'};spot=r;
  if(Number.isFinite(r.x)&&Number.isFinite(r.y))V().setStartMarker?.({x:r.x,y:r.y,ok:r.ok});else V().clearStartMarker?.();
  state=r.ok?'candidate':'invalid';render();focus(r.ok?'nav3dStartConfirm':'nav3dStartCancel');
 }
 function release(){clearInterval(timer);timer=0;V()?.setFloorPicker?.(null);V()?.clearStartMarker?.();}
 async function confirm(){
  if(state!=='candidate'||!spot?.ok)return;
  if(viewKey()!==key){cancel(false);return;}
  const res=V()?.walkFrom?.(spot)||{ok:false,reason:'unavailable'};
  if(!res.ok){spot={...spot,...res,ok:false};state='invalid';render();focus('nav3dStartCancel');return;}
  release();state='idle';spot=null;render();box.hidden=true;
  // Dentro del mismo gesto: el paseo arranca como con «Empezar» (mirada con ratón en el ordenador, joystick en el móvil).
  document.getElementById('walkStart')?.click();
  window.RubikNav3D?.sync?.();
  lastEntry=res;
 }
 // Cancelar: el encuadre no cambia (elegir nunca mueve la cámara). Devuelve si había una selección abierta.
 function cancel(byUser){
  if(state==='idle')return false;
  release();state='idle';spot=null;render();if(byUser)focus('nav3dStartHere');sync();return true;
 }
 function watch(){if(state!=='idle'&&(!inAerialVisit()||viewKey()!==key))cancel(false);}
 // Arriba, bajo la ayuda del 3D (su borde inferior real): las barras de controles de abajo crecen en pantallas bajas.
 function place(){if(!box||box.hidden)return;const st=box.offsetParent?.getBoundingClientRect(),h=document.getElementById('hint3d'),hr=h&&h.getClientRects().length?h.getBoundingClientRect():null;
  if(!st)return;const above=hr&&hr.bottom>st.top&&hr.top<st.top+st.height/2;   // la ayuda va arriba en escritorio y abajo en el teléfono
  box.style.setProperty('--nav3d-start-top',Math.max(8,Math.round((above?hr.bottom-st.top:0)+8))+'px');}
 addEventListener('resize',()=>requestAnimationFrame(place));
 function sync(){if(!box)mount();if(box.dataset.lang!==lang())render();   // el idioma cambia: los textos visibles también
  const show=inAerialVisit();if(!show&&state!=='idle')cancel(false);box.hidden=!show;place();}
 addEventListener('keydown',e=>{if(e.key==='Escape'&&state!=='idle'){e.preventDefault();e.stopPropagation();cancel(true);}},true);
 // El visor cambia de modo con sus botones: la visibilidad se sigue con el atributo que ya publica (body[data-mode3d]).
 new MutationObserver(()=>sync()).observe(document.body,{attributes:true,attributeFilter:['data-mode3d']});
 setInterval(()=>{if(state==='idle')sync();},500);
 let lastEntry=null;
 window.RubikNav3DStart={get state(){return state;},get spot(){return spot&&{...spot};},get lastEntry(){return lastEntry&&{...lastEntry};},begin,cancel:()=>cancel(true),sync,pick:onPick,confirm};
})();
