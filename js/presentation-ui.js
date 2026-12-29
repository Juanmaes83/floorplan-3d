/* Reversible presentation UI. Plan and progress are local derived state. */
(function(){
 'use strict';
 const Core=FloorPlanPresentationCore,app=FloorPlanApp,tx=(es,en,zh)=>FloorPlanGuide.text([es,en,zh||es],LANG);
 const roomName=(roomId,levelId)=>roomDisplay((buildingConfig?.find(level=>level.levelId===levelId)?.project||app.project).rooms.find(room=>room.id===roomId));
 const el=(tag,text,parent,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;parent?.append(node);return node;};
 // The story redraws its controls on every frame of playback: a node marked quiet only changes when its text or an
 // attribute really changes, so playback does not rewrite the DOM (nor re-announce live regions) sixty times a second.
 const TEXT=Object.getOwnPropertyDescriptor(Node.prototype,'textContent'),SET_ATTR=Element.prototype.setAttribute;
 const QUIET=new WeakSet(),quiet=node=>{if(!node||QUIET.has(node))return node;QUIET.add(node);
  Object.defineProperty(node,'textContent',{configurable:true,get(){return TEXT.get.call(this);},set(v){v=v==null?'':String(v);if(TEXT.get.call(this)!==v)TEXT.set.call(this,v);}});
  node.setAttribute=function(name,value){value=String(value);if(this.getAttribute(name)!==value)SET_ATTR.call(this,name,value);};return node;};
 const button=(text,parent,fn)=>{const node=el('button',text,parent,'btn');node.type='button';node.onclick=fn;return node;};
 const headerButton=button('',document.querySelector('header'),event=>open(event.currentTarget));headerButton.id='presentationBtn';headerButton.classList.add('presentation-entry');
 const config=el('dialog',undefined,document.body,'presentation-config');config.id='presentationConfig';config.setAttribute('aria-labelledby','presentationConfigTitle');
 const overlay=el('section',undefined,document.querySelector('#stage'),'presentation-overlay');overlay.id='presentationOverlay';overlay.hidden=true;overlay.setAttribute('aria-label',tx('Presentación de la vivienda','Home presentation','住宅展示'));
 const map=el('div',undefined,overlay,'presentation-minimap');map.id='presentationMinimap';map.hidden=true;
 const mapToggle=button('',map,()=>{mapOpen=!mapOpen;renderMinimap();});mapToggle.id='presentationMinimapToggle';
 const mapPanel=el('div',undefined,map,'presentation-minimap-panel');mapPanel.id='presentationMinimapPanel';
 const mapSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');mapSvg.setAttribute('role','group');mapPanel.append(mapSvg);
 // Panel de Presentación 3D (Documento Maestro v1.0.30, «Panel de Presentación 3D»): la maqueta ocupa el centro, como en
 // Blueprint y Despiece. Una CABECERA (Volver a editar · Presentación 3D · Capas · Vídeo · Más) y una BARRA INFERIOR
 // (‹ · vista activa con un único contador · › · Preparar esta vista). Lo secundario vive en «Más» (Ajustar vista, imagen,
 // observación, ZIP de trabajo, Asistente) y la lista de vistas en el selector, agrupada por planta. «.presentation-card» es
 // ahora el marco transparente que contiene las dos barras y sus paneles; viewRegion() encuadra la cámara entre ambas.
 const card=el('div',undefined,overlay,'presentation-card');card.dataset.assistantMenu='';
 const top=el('div',undefined,card,'presentation-card-top');top.id='presentationHeader';
 const closeButton=button('',top,()=>stop());closeButton.id='presentationClose';
 const mark=el('div',undefined,top,'presentation-mark');
 const kicker=el('span',undefined,mark,'presentation-kicker');
 const title=quiet(el('h2',undefined,mark));
 // Building: the level of the view stays visible in the header.
 const levelLine=el('p',undefined,mark,'presentation-level');levelLine.id='presentationLevel';levelLine.hidden=true;levelLine.setAttribute('aria-live','polite');
 const headActions=el('div',undefined,top,'presentation-head-actions');headActions.id='presentationHeadActions';
 const layersButton=button('',headActions,()=>toggleLayers());layersButton.id='presentationLayersBtn';layersButton.setAttribute('aria-expanded','false');layersButton.setAttribute('aria-controls','territoryLayers');
 const moreButton=button('',headActions,()=>toggleMenu('more'));moreButton.id='presentationMoreBtn';moreButton.setAttribute('aria-expanded','false');moreButton.setAttribute('aria-controls','presentationCardBody');
 // «Más»: a panel opened on request under the header (the body of the former card). The Assistant's access goes at its end.
 const body=el('div',undefined,card,'presentation-card-body presentation-more');body.id='presentationCardBody';body.dataset.assistantHost='';body.hidden=true;body.setAttribute('role','group');
 const moreTitle=el('h3',undefined,body,'presentation-more-title');moreTitle.id='presentationMoreTitle';body.setAttribute('aria-labelledby',moreTitle.id);
 const adjustHead=el('h4',undefined,body,'presentation-more-head');adjustHead.id='presentationAdjustTitle';
 const adjust=el('div',undefined,body,'presentation-more-group');adjust.id='presentationAdjust';adjust.setAttribute('role','group');adjust.setAttribute('aria-labelledby',adjustHead.id);
 const imageHead=el('h4',undefined,body,'presentation-more-head');imageHead.id='presentationImageTitle';
 // The image and observation actions of the ACTIVE view (other modules add theirs here: «Añadir observación»).
 const tools=el('div',undefined,body,'presentation-tools presentation-more-group');tools.id='presentationTools';tools.setAttribute('role','group');tools.setAttribute('aria-labelledby',imageHead.id);
 const workHead=el('h4',undefined,body,'presentation-more-head');workHead.id='presentationWorkTitle';
 const work=el('div',undefined,body,'presentation-more-group');work.id='presentationWork';work.setAttribute('role','group');work.setAttribute('aria-labelledby',workHead.id);
 // Bottom bar: the notes of the view (area, section, warnings, batch and route), the scenes chosen, the story player
 // (while a story is open) and the navigation row. One counter only: the selector «Vista general · 1 de 2».
 const dock=el('div',undefined,card,'presentation-dock');dock.id='presentationDock';
 const status=el('p',undefined,dock,'presentation-status presentation-sr');status.setAttribute('role','status'); // first .presentation-status of the panel: the view announcer (batch/route lines follow, in the notes)
 const notes=el('div',undefined,dock,'presentation-dock-notes');notes.id='presentationNotes';
 const progress=el('p',undefined,dock,'presentation-progress');progress.hidden=true;
 const info=el('p',undefined,notes,'presentation-info');
 const sectionNote=el('p',undefined,notes,'presentation-section');sectionNote.id='presentationSection';sectionNote.hidden=true;
 const warning=el('p',undefined,notes,'presentation-warning');warning.setAttribute('role','alert');warning.hidden=true;
 const controls=el('div',undefined,dock,'presentation-controls');
 // The scenes the professional chose (the whole story, «Dibujo vivo», the section, the façade…) are a group of their
 // own, above the navigation: they are what the presentation tells, and they appear only where they can play.
 const scenesGroup=el('div',undefined,null,'presentation-scenes');scenesGroup.id='presentationScenes';scenesGroup.setAttribute('role','group');
 const actionsRow=el('div',undefined,controls,'presentation-actions');actionsRow.append(scenesGroup);
 const nav=el('div',undefined,controls,'presentation-nav');
 const previous=button('',nav,()=>go(index-1));previous.id='presentationPrev';previous.classList.add('presentation-arrow');
 const picker=button('',nav,()=>toggleMenu('stops'));picker.id='presentationStopPicker';picker.setAttribute('aria-expanded','false');picker.setAttribute('aria-controls','presentationStopMenu');
 const pickerName=el('span',undefined,picker,'presentation-picker-name'),pickerCount=el('span',undefined,picker,'presentation-picker-count'),pickerLevel=el('span',undefined,picker,'presentation-picker-level');quiet(pickerName);quiet(pickerCount);quiet(pickerLevel);pickerLevel.hidden=true;
 const next=button('',nav,()=>go(index+1));next.id='presentationNext';next.classList.add('presentation-arrow');
 // Preview of the video (FloorPlanTourVideo): the exploration row gives way to «Vista previa · 1 de 2» and its progress.
 const previewInfo=el('div',undefined,nav,'presentation-preview-info');previewInfo.id='presentationPreviewInfo';previewInfo.hidden=true;
 const previewText=quiet(el('span',undefined,previewInfo,'presentation-preview-text'));previewText.id='presentationPreviewText';previewText.setAttribute('aria-live','polite');
 const previewBar=el('span',undefined,previewInfo,'presentation-preview-bar');previewBar.setAttribute('aria-hidden','true');const previewFill=el('i',undefined,previewBar);
 // The main action: «Preparar esta vista» (js/render-flow-ui.js mounts it here); «Detener vista previa» while previewing.
 const primary=el('div',undefined,nav,'presentation-dock-primary');primary.id='presentationDockPrimary';
 const previewStop=button('',primary,()=>stopVideoPreview());previewStop.id='presentationPreviewStop';previewStop.classList.add('primary');previewStop.hidden=true;
 // The list of views, grouped by level, opened from the selector.
 const stopMenu=el('div',undefined,card,'presentation-stop-menu');stopMenu.id='presentationStopMenu';stopMenu.hidden=true;stopMenu.setAttribute('role','group');
 const territoryButton=button('Contexto exterior',adjust,async()=>{try{await View3D.presentationGo({kind:'territorial-context',bounds:{...app.geometry.envelope}},true,{region:viewRegion()});title.textContent='Contexto exterior';status.textContent='Colocación contextual del edificio';}catch(error){toast(error.message,6000);}});territoryButton.id='presentationTerritory';
 const lightButton=button('',adjust,()=>{changeLighting();});lightButton.id='presentationLightPreset';
 const contactButton=button('',adjust,()=>{changeContactShadows();});contactButton.id='presentationContactShadows';
 const materialButton=button('',adjust,()=>{View3D.setSurfaceQuality(View3D.surfaceQuality==='enhanced'?'base':'enhanced');draw();});materialButton.id='presentationMaterialQuality';
 const revealButton=button('',adjust,()=>{revealCurrent();});revealButton.id='presentationReveal';
 const routeButton=button('',adjust,()=>{routeCurrent();});routeButton.id='presentationRoute';
 const captureButton=button('',tools,()=>capture());captureButton.id='presentationCapture';
 const shareButton=button('',tools,()=>share());shareButton.id='presentationShare';
 const batchButton=button('',work,()=>startBatch());batchButton.id='presentationBatch';
 const cancelBatchButton=button('',work,()=>cancelBatch());cancelBatchButton.id='presentationBatchCancel';cancelBatchButton.hidden=true;
 const batchStatus=el('p',undefined,notes,'presentation-status');batchStatus.id='presentationBatchStatus';batchStatus.setAttribute('role','status');batchStatus.setAttribute('aria-live','polite');batchStatus.hidden=true;
 const routeStatus=el('p',undefined,notes,'presentation-status');routeStatus.id='presentationRouteStatus';routeStatus.setAttribute('role','status');routeStatus.setAttribute('aria-live','polite');routeStatus.hidden=true;
 const captureOptions={size:'1280',aspect:'view'};
 const stops=el('div',undefined,stopMenu,'presentation-stops');
 // ---- Menus of the bar: the list of views (selector) and «Más». One open at a time; Escape, a choice or a tap outside
 // closes it and the focus goes back to the button that opened it.
 // A list opened before its views are drawn (during the opening transition) takes the focus as soon as they are.
 let menu=null,menuFocusPending=false;
 function setMenu(which,{focus=true}={}){
  const was=menu;menu=which||null;if(menu!=='stops')menuFocusPending=false;
  stopMenu.hidden=menu!=='stops';body.hidden=menu!=='more';overlay.dataset.menu=menu||'';
  picker.setAttribute('aria-expanded',String(menu==='stops'));moreButton.setAttribute('aria-expanded',String(menu==='more'));
  if(menu&&menu!==was){
   if(menu==='stops'){const current=stops.querySelector('button[aria-current="step"]')||stops.querySelector('button');current?.scrollIntoView({block:'nearest',inline:'nearest'});if(focus){if(current)current.focus({preventScroll:true});else menuFocusPending=true;}}
   else{body.scrollTop=0;if(focus)body.querySelector('button:not([hidden]):not(:disabled)')?.focus({preventScroll:true});}
  }
  if(!menu&&was&&focus)(was==='stops'?picker:moreButton).focus({preventScroll:true});
  if(menu!==was)updateLens();
 }
 function toggleMenu(which){if(overlay.dataset.layers==='open')toggleLayers(false,{focus:false});setMenu(menu===which?null:which);}
 // «Capas»: the context layers that already exist (js/territory-placement-ui.js, #territoryLayers), shown under the header
 // while the presentation is open; their own «Capas de contexto» button stays for the 3D view.
 const layersPanel=()=>document.getElementById('territoryLayers');
 function toggleLayers(force,{focus=true}={}){
  const l=layersPanel();const open=!!l&&(force??overlay.dataset.layers!=='open');
  if(open)setMenu(null,{focus:false});
  // «Ocultar capas» inside the panel: one tap gives the canvas back (as do a tap outside, Escape and «Capas» itself);
  // «Capas» opens them again when the person wants to adjust more.
  if(l&&!l.querySelector('#presentationLayersClose')){const b=document.createElement('button');b.type='button';b.id='presentationLayersClose';b.className='btn presentation-layers-close';
   b.onclick=()=>toggleLayers(false);(l.querySelector('summary')||l.firstChild)?.after?.(b);if(!b.isConnected)l.prepend(b);}
  if(l)l.querySelector('#presentationLayersClose').textContent=tx('Ocultar capas','Hide layers');
  overlay.dataset.layers=open?'open':'';document.querySelector('#stage')?.toggleAttribute('data-presentation-layers',open);
  if(l)l.open=open;layersButton.setAttribute('aria-expanded',String(open));
  if(open&&focus)(l.querySelector('input:not([disabled]):not([hidden])')||l.querySelector('summary'))?.focus({preventScroll:true});
  else if(!open&&focus)layersButton.focus({preventScroll:true});

  if(l&&!l.dataset.presentationObserved){l.dataset.presentationObserved='';sizes.observe(l);}
  updateLens();
 }
 // ---- Panels over the canvas (the list of views, «Más», «Capas») never leave the house underneath: the image is shifted
 // and scaled (View3D.setPresentationLens) into the free part beside or above the open panel, and goes back to the usual
 // framing when it closes. The camera pose, the captures and the saved view do not change (the engine renders them
 // without the lens).
 let lens=null,lensFrame=0,lensGoal=null;
 const openPanels=()=>[menu==='stops'&&stopMenu,menu==='more'&&body,overlay.dataset.layers==='open'&&layersPanel()].filter(Boolean);
 function lensTarget(){
  if(!active||overlay.dataset.video)return null;
  const stage=document.querySelector('#stage')?.getBoundingClientRect(),r0=viewRegion();
  if(!stage?.width||!stage.height||!r0)return null;
  // What has to stay visible: the house on screen without the lens (a room view fills the band: then the band itself).
  let src=r0;const m=window.View3D?.presentationModelRect,L=lens||[0,0,1,1];
  if(m){const u=[L[0]+m[0]*L[2],L[1]+m[1]*L[3],L[0]+m[2]*L[2],L[1]+m[3]*L[3]],c=[Math.max(u[0],r0[0]),Math.max(u[1],r0[1]),Math.min(u[2],r0[2]),Math.min(u[3],r0[3])];
   if(c[2]-c[0]>.05&&c[3]-c[1]>.05)src=c;}
  const scale=k=>Math.min((k[2]-k[0])/(src[2]-src[0]),(k[3]-k[1])/(src[3]-src[1]));
  const meets=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
  let r=r0.slice(),hit=false;
  for(const panel of openPanels()){
   const q=panel.getBoundingClientRect();if(!q.width||!q.height)continue;
   const gx=10/stage.width,gy=10/stage.height;
   const box=[(q.left-stage.left)/stage.width-gx,(q.top-stage.top)/stage.height-gy,(q.right-stage.left)/stage.width+gx,(q.bottom-stage.top)/stage.height+gy];
   if(!meets(box,r))continue;hit=hit||meets(box,src);
   // Of the four free sides, the one where the house can be drawn largest.
   r=[[r[0],r[1],Math.max(r[0],box[0]),r[3]],[Math.min(r[2],box[2]),r[1],r[2],r[3]],[r[0],r[1],r[2],Math.max(r[1],box[1])],[r[0],Math.min(r[3],box[3]),r[2],r[3]]].reduce((a,b)=>scale(b)>scale(a)?b:a);
  }
  if(!hit)return null;
  const px=(r[2]-r[0])*.03,py=(r[3]-r[1])*.03;r=[r[0]+px,r[1]+py,r[2]-px,r[3]-py];
  let k=Math.min(1,scale(r));if(!(k>.05))return null;
  const cx0=(src[0]+src[2])/2,cy0=(src[1]+src[3])/2,cx1=(r[0]+r[2])/2,cy1=(r[1]+r[3])/2;
  // The open panels never cover more than 3 % of the house. Zooming out shrinks the whole house (a room view only shows
  // part of it), so a tall panel can end up over more of it than without the lens: then the house is drawn larger, up to
  // its usual size; if even then the panels cover too much of it (a small phone), it is drawn smaller, until it clears
  // them (at most 1 % under them).
  if(m){const house=[L[0]+m[0]*L[2],L[1]+m[1]*L[3],L[0]+m[2]*L[2],L[1]+m[3]*L[3]],boxes=openPanels().map(panel=>{const q=panel.getBoundingClientRect();
    return [(q.left-stage.left)/stage.width,(q.top-stage.top)/stage.height,(q.right-stage.left)/stage.width,(q.bottom-stage.top)/stage.height];}).filter(b=>b[2]>b[0]&&b[3]>b[1]);
   const covered=k=>{const ox=cx0-cx1/k,oy=cy0-cy1/k,h=[(house[0]-ox)*k,(house[1]-oy)*k,(house[2]-ox)*k,(house[3]-oy)*k],area=(h[2]-h[0])*(h[3]-h[1]);
    return area>0?boxes.reduce((s,b)=>s+Math.max(0,Math.min(h[2],b[2])-Math.max(h[0],b[0]))*Math.max(0,Math.min(h[3],b[3])-Math.max(h[1],b[1])),0)/area:0;};
   let best=k,least=covered(k);
   for(let q=k+.02;least>.03&&q<1.02;q+=.02){const v=covered(Math.min(1,q));if(v<least||v<=.03){least=v;best=Math.min(1,q);}}
   for(let q=k-.02;least>.01&&q>=.1;q-=.02){const v=covered(q);if(v<least||v<=.01){least=v;best=q;}}
   k=best;}
  return [cx0-cx1/k,cy0-cy1/k,1/k,1/k];
 }
 function updateLens(settle=0){
  const V=window.View3D;
  if(!V?.setPresentationLens){cancelAnimationFrame(lensFrame);lensGoal=null;return;}
  const target=lensTarget(),from=lens||[0,0,1,1],to=target||[0,0,1,1];
  // A new measurement that lands on the destination of the transition in progress (the panel's own size notification,
  // measured one frame later) lets it finish: starting it again would only delay the house reaching its place.
  if(lensGoal&&to.every((v,i)=>Math.abs(v-lensGoal[i])<1e-4))return;
  cancelAnimationFrame(lensFrame);lensGoal=null;
  const apply=v=>{lens=v;try{V.setPresentationLens(v);}catch{}};
  // Once in place, the framing is checked again with the house as it is now drawn (the panel or the camera may still have
  // been settling when the target was chosen), at most twice.
  const settled=()=>{if(settle>=2)return;lensFrame=requestAnimationFrame(()=>{const again=lensTarget(),a=again||[0,0,1,1],b=target||[0,0,1,1];
   if(a.some((v,i)=>Math.abs(v-b[i])>.01))updateLens(settle+1);});};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||from.every((v,i)=>Math.abs(v-to[i])<1e-4)){apply(target);settled();return;}
  const t0=performance.now();lensGoal=to;
  const step=now=>{const k=Math.min(1,(now-t0)/220),e=1-Math.pow(1-k,3);
   if(k<1){apply(from.map((v,i)=>v+(to[i]-v)*e));lensFrame=requestAnimationFrame(step);}else{lensGoal=null;apply(target);settled();}};
  lensFrame=requestAnimationFrame(step);
 }
 addEventListener('pointerdown',e=>{if(!active)return;const t=e.target;
  if(menu&&!stopMenu.contains(t)&&!body.contains(t)&&!picker.contains(t)&&!moreButton.contains(t)&&!t?.closest?.('dialog,#assistantPanel,.assistant-panel'))setMenu(null,{focus:false});
  if(overlay.dataset.layers==='open'&&!layersPanel()?.contains(t)&&!layersButton.contains(t))toggleLayers(false,{focus:false});},true);
 // Keyboard: moving the focus out of an open menu (Tab to the bar, the header…) closes it, as a tap outside does.
 addEventListener('focusin',e=>{if(!active)return;const t=e.target;if(t?.closest?.('dialog,#assistantPanel,.assistant-panel'))return;
  if(menu&&!stopMenu.contains(t)&&!body.contains(t)&&!picker.contains(t)&&!moreButton.contains(t))setMenu(null,{focus:false});
  if(overlay.dataset.layers==='open'&&!layersPanel()?.contains(t)&&!layersButton.contains(t))toggleLayers(false,{focus:false});});
 // ---- Video (js/tour-video-ui.js): preview and recording are told apart at a glance in the bar.
 let video={state:'',fraction:0,stop:null};
 function stopVideoPreview(){const TV=window.FloorPlanTourVideo;if(!TV?.previewing)return;previewStop.disabled=true;
  Promise.resolve(TV.stopPreview?.({reopen:false})).finally(()=>{previewStop.disabled=false;const v=document.getElementById('presentationVideo');(shown(v)?v:picker).focus({preventScroll:true});});}
 function drawVideo(){
  const state=video.state==='preview'||video.state==='recording'?video.state:'';
  if(state)setMenu(null,{focus:false});
  if((overlay.dataset.video||'')!==state){if(state)overlay.dataset.video=state;else delete overlay.dataset.video;}
  previewInfo.hidden=!state;previewStop.hidden=state!=='preview';
  const n=plan?.stops.length||0,i=Math.max(0,plan?.stops.findIndex(s=>s.id===video.stop)??-1),pct=Math.round(Math.min(1,Math.max(0,video.fraction||0))*100);
  previewText.textContent=state==='preview'?tx(`Vista previa · ${i+1} de ${n}`,`Preview · ${i+1} of ${n}`):state==='recording'?(video.fraction>0?tx(`Grabando vídeo… ${pct} %`,`Recording video… ${pct} %`):tx('Grabando vídeo…','Recording video…')):'';
  previewFill.style.width=pct+'%';previewStop.textContent=tx('Detener vista previa','Stop preview');
  const returning=!state&&primary.contains(document.activeElement)&&document.activeElement===previewStop;if(returning)picker.focus({preventScroll:true});
 }
 addEventListener('floorplan-tour-video-state',e=>{video={...video,...(e.detail||{})};if(!video.state)video={state:'',fraction:0,stop:null};drawVideo();});
 // The bar's height decides the free region of the camera and where the menus open: measured, never assumed.
 // The ResizeObserver callback only SCHEDULES the measurement for the next frame (one per frame), as in js/app-shell.js
 // (A0 residual #273): writing the variables inside the delivery resizes observed elements in the same frame, which
 // WebKit reports as «ResizeObserver loop completed with undelivered notifications». A value that has not changed is
 // not written again, so the frame that applies it does not trigger another delivery.
 const root=document.documentElement;let sizesFrame=0;
 const setVar=(name,value)=>{if(overlay.style.getPropertyValue(name)!==value)overlay.style.setProperty(name,value);if(root.style.getPropertyValue(name)!==value)root.style.setProperty(name,value);};
 function measureBars(){sizesFrame=0;setVar('--pres-head',Math.round(top.getBoundingClientRect().height)+'px');/* the notification (#toast) sits under the header */
  setVar('--pres-dock',Math.round(dock.getBoundingClientRect().height)+'px');/* «Capas» (#territoryLayers) sits above the bar */
  if(lens||openPanels().length)updateLens();}
 const sizes=new ResizeObserver(()=>{if(!sizesFrame)sizesFrame=requestAnimationFrame(measureBars);});
 sizes.observe(top);sizes.observe(dock);sizes.observe(body);sizes.observe(stopMenu);
 let plan=null,entry=null,sceneState=null,index=0,epoch=0,movement=0,resizeSettle=null,active=false,pendingStart=null,returnFocus=null,stopping=false,visited=new Set();
 // Focus goes back to the control that opened the presentation; if the guide has since moved the entry (one
 // presentation entry at a time), to the presentation entry that is visible now, never to an unrelated control.
 const shown=el=>!!el?.isConnected&&!el.closest('[hidden]')&&el.getClientRects().length>0;
 function refocus(target){(target!==document.body&&target!==document.documentElement&&shown(target)?target:['#guidePresent','#presentationBtn'].map(q=>document.querySelector(q)).find(shown))?.focus?.({preventScroll:true});}
 let roomOrder=[],selectedRooms=[],configMessage=null,roomList=null,startButton=null;
 let batchActive=false,batchSerial=0,batchPromise=null,batchCancelled=false,batchResized=false;
 let mapOpen=false;
 // FT3D-1a «Empezar desde el plano» (js/presentation-story-core.js): chosen per presentation in the dialog, off by
 // default and never saved. Its controls exist only while it is chosen, so a presentation without it is unchanged.
 let storyChosen=false,storyEnabled=false,story=null,storyUi=null;
 // FT3D-3 «Incluir sección dinámica»: chosen per presentation, off by default, never saved. sectionLevels: the section
 // descriptor of each level (FloorPlanPresentationSection.derive), computed when the dialog opens; sectionAxis: the one
 // axis of a building (envelope of its levels in the building frame), so every level is cut the same way.
 let sectionChosen=false,sectionEnabled=false,sectionLevels=new Map(),sectionAxis=null;
 // Section → Spatial Visit V1: after the section, into the first chosen room with a validated interior route.
 let visitChosen=false,visitEnabled=false,visitFallback=null;
 // FT3D-4 «Incluir alzado/fachada narrativa»: chosen per presentation, off by default, never saved. elevationDescriptor:
 // the façade candidates of the home or building (FloorPlanPresentationElevation.derive), computed when the dialog
 // opens; elevationCandidateId: the façade chosen in its selector (the automatic one by default); the solar snapshot is
 // taken once when the presentation starts and only when the person chose it.
 let elevationChosen=false,elevationEnabled=false,elevationDescriptor=null,elevationCandidateId=null,elevationSolarChosen=false,elevationSolar=null;
 // FT3D-5 «Lectura del edificio»: axonMode 'off' | 'compact' | 'exploded', chosen per presentation, 'off' by default,
 // never saved. axonDescriptor: FloorPlanPresentationAxon.derive over every structural level of the building (or the
 // project), computed once when the dialog opens; the 3D view receives it and never derives it again.
 let axonMode='off',axonEnabled=false,axonDescriptor=null,axonLevelNames=new Map();
 // Hybrid V2 «Dibujo vivo» (C1): opt-in graphite drawing of the same model during the presentation; off by default.
 let livingChosen=false,livingEnabled=false,ambienceChosen=false,ambienceEnabled=false;
 const AXON_KINDS=['axon-open','exploded-levels-open'];
 const isAxonKind=kind=>AXON_KINDS.includes(kind);
 const OVERVIEW_DIRECTION=[.42,.84,.34];
 // Brand snapshot taken when the presentation starts (FloorPlanBrandUI): what the client sees and receives.
 let brandSnap=null;
 // Building presentation (two levels): the configuration per level, the level that was active when it started (it
 // comes back when the presentation ends).
 let buildingConfig=null,startLevelId=null;
 // FT3D-6: the immutable capability snapshot and resolved story belong to this dialog/run only.
 const Templates=window.FloorPlanPresentationTemplates;
 let templateUi=null,templateSnapshot=null,templateSources=[],templateContext=null,templateHistory=null,templateMissing=0;
 let templateLegacy=null,frozenTemplate=null,templateMaterialized=null,templateFailures=[],templateRuntimeNote=null;
 const templateMode=()=>!!templateUi?.selected;
 const templateDecision=id=>frozenTemplate?.decisions.find(c=>c.id===id)?.included;
 function templateSelection(){return buildingConfig?buildingConfig.flatMap(l=>l.roomOrder.filter(id=>l.selected.includes(id)).map(roomId=>({levelId:l.levelId,roomId}))):roomOrder.filter(id=>selectedRooms.includes(id)).map(roomId=>({levelId:activeLevelId(),roomId}));}
 function templatePlan(selection){
  if(templateContext)return Core.createBuilding(templateContext.building,templateSources,app.entryId,selection);
  const l=templateSources[0];if(!l)return null;
  const result=Core.create(l.project,l.geometry,app.entryId,l.revision,selection.filter(r=>r.levelId===(l.levelId??null)).map(r=>r.roomId));
  // Core's single-project plan has no level identity; attach the actual source level to the ephemeral adapter DTO.
  if(result)for(const stop of result.stops)stop.levelId=l.levelId??null;
  return result;
 }
 function templateKey(){const sources=templateContext?building()?.presentationSources()?.levels:templateSources.map(l=>({...l,project:app.project,revision:FloorPlanGuide.revision(app.project)}));
  return Templates.keyOf({entryId:app.entryId,levels:sources||[]});}
 function notifyTemplateRooms(){if(templateMode())templateUi.changeRooms(templateSelection());}
 function templateChanged(result,{renderRooms:render=true,materialized}={}){
  if(result&&!templateLegacy)templateLegacy={rooms:templateSelection(),order:[...roomOrder],building:buildingConfig?.map(l=>({levelId:l.levelId,order:[...l.roomOrder],selected:[...l.selected]})),storyChosen,sectionChosen,elevationChosen,elevationCandidateId,elevationSolarChosen,axonMode};
  config.querySelectorAll('.presentation-story-option').forEach(n=>{n.hidden=!!result;});
  const rooms=result?.selectedRooms||templateLegacy?.rooms;
  if(rooms&&render&&roomList){
   if(buildingConfig)for(const l of buildingConfig){const chosen=rooms.filter(r=>r.levelId===l.levelId).map(r=>r.roomId),old=templateLegacy?.building?.find(x=>x.levelId===l.levelId);l.selected=chosen;l.roomOrder=result?[...chosen,...l.roomOrder.filter(id=>!chosen.includes(id))]:[...(old?.order||l.roomOrder)];}
   else{selectedRooms=rooms.map(r=>r.roomId);roomOrder=result?[...selectedRooms,...roomOrder.filter(id=>!selectedRooms.includes(id))]:[...templateLegacy.order];}
   renderConfig();
  }
  if(roomList)roomList.hidden=!!result&&!result.decisions.find(c=>c.id==='room-tour')?.included;
  if(!result&&templateLegacy){({storyChosen,sectionChosen,elevationChosen,elevationCandidateId,elevationSolarChosen,axonMode}=templateLegacy);templateLegacy=null;}
  if(startButton&&result)startButton.disabled=!result.execution.available||!materialized?.available;
 }
 function prepareTemplates(levels,context=null){
  if(!Templates||!window.FloorPlanPresentationTemplatesUI)return;
  templateSources=levels.map((l,i)=>({...l,levelId:l.levelId??null,order:l.order??i,revision:l.revision??FloorPlanGuide.revision(l.project)}));templateContext=context;
  // A roomless project still receives honest structural capabilities, but never a fabricated executable plan.
  if(!sectionLevels.size){const fragment=document.createDocumentFragment();sectionOption(fragment,templateSources);elevationOption(fragment,templateSources);axonOption(fragment,templateSources);}
  const dto=templateSources.map(l=>({levelId:l.levelId,name:l.name||l.project.name,order:l.order,projectId:l.project.id,revision:l.revision,
   hasPlan:l.project.walls.some(w=>w.status!=='demolished')&&l.geometry.envelope?.w>0&&l.geometry.envelope?.h>0,
   rooms:l.geometry.rooms.filter(r=>r.poly.length>=3&&Core.area(r.poly)>0).map(r=>({roomId:r.id,family:l.project.rooms.find(x=>x.id===r.id)?.family??null,areaM2:Core.area(r.poly)}))}));
  const allRooms=dto.flatMap(l=>l.rooms.map(r=>({levelId:l.levelId,roomId:r.roomId}))),resources={};
  const boards=templateSources.map(l=>window.FloorPlanMoodboard?.derive(l.project)).filter(Boolean);
  const resource=(available,reason='resource-unavailable')=>({availability:available?'supported':'unsupported',reason:available?null:reason});
  resources.materials=resource(boards.some(b=>b.floors.length||b.walls.length));resources.moodboard=resource(boards.some(b=>!b.empty));
  resources['budget-summary']=resource(!!window.FloorPlanBudgetUI?.current()?.saved);
  resources.dossier=resource(!!allRooms.length);resources['site-data']=resource(!!(app.levelContext?building()?.site:app.project.site)?.buildingPlacement,'site-data-unavailable');
  templateSnapshot=Templates.buildSnapshot({entryId:app.entryId,levels:dto,plan:templatePlan(allRooms),sections:[...sectionLevels].map(([levelId,descriptor])=>({levelId,descriptor})),elevation:elevationDescriptor,axon:axonDescriptor,resources,historicalRooms:templateHistory,missingRooms:templateMissing});
  templateUi=window.FloorPlanPresentationTemplatesUI.create({parent:config,snapshot:templateSnapshot,getRuntime:()=>({solarAvailable:window.FloorPlanSolarUI?.result?.status==='available-orientative'}),getPlan:templatePlan,onChange:templateChanged,isLocked:()=>active||!!pendingStart});
 }
 function resetTemplates(){templateUi?.dispose();templateUi=null;templateSnapshot=null;templateSources=[];templateContext=null;templateHistory=null;templateMissing=0;templateLegacy=null;frozenTemplate=null;templateMaterialized=null;templateFailures=[];templateRuntimeNote?.remove();templateRuntimeNote=null;}
 const building=()=>window.FloorPlanBuildingUI;
 const isBuildingPlan=()=>plan?.scope==='building';
 const activeLevelId=()=>app.levelContext?.levelId||null;
 const svgEl=(tag,parent,attributes={})=>{const node=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [key,value] of Object.entries(attributes))node.setAttribute(key,String(value));parent.append(node);return node;};
 // FT3D-4 marks never outlive their scene, even when the map is hidden or the presentation ends mid-scene.
 const clearFacadeMarks=()=>mapSvg.querySelectorAll('.presentation-minimap-facade,.presentation-minimap-facade-look').forEach(n=>n.remove());
 function renderMinimap(){
  map.hidden=!active||!sourceCurrent();if(map.hidden){clearFacadeMarks();return;}
  mapToggle.textContent=tx('Plano','Plan');mapToggle.setAttribute('aria-label',tx(mapOpen?'Plegar el plano':'Desplegar el plano',mapOpen?'Fold the plan':'Unfold the plan'));
  mapToggle.setAttribute('aria-expanded',String(mapOpen));mapPanel.hidden=!mapOpen;
  if(!mapOpen)return;
  // Section → Spatial Visit V1: during the visit the map names its destination (not the overview it started from).
  const visitScene=story&&story.scenes[story.i]?.kind==='room-visit'?story.scenes[story.i]:null;
  const data=Core.minimap(app.geometry,overlay.dataset.moving==='true'?null:View3D.presentationPose(),visitScene?plan.stops[visitScene.stop].roomId:plan.stops[index].roomId);
  if(!data){map.hidden=true;return;}
  mapSvg.replaceChildren();mapSvg.setAttribute('viewBox',data.viewBox.join(' '));
  mapSvg.setAttribute('aria-label',tx('Plano de orientación','Orientation map','方向平面图'));
  const chosen=new Map(plan.stops.map((stop,i)=>[stop.roomId,i]).filter(([id])=>id));
  for(const room of data.rooms){
   const path=svgEl('polygon',mapSvg,{points:room.poly.map(point=>point.join(',')).join(' '),'data-room-id':room.id,class:`presentation-minimap-room${room.active?' active':''}${chosen.has(room.id)?' selectable':''}`});
   if(chosen.has(room.id)){
    path.setAttribute('role','button');path.setAttribute('tabindex','0');path.setAttribute('aria-label',tx(`Ir a ${roomName(room.id,plan.stops[index].levelId)}`,`Go to ${roomName(room.id,plan.stops[index].levelId)}`,`前往 ${roomName(room.id,plan.stops[index].levelId)}`));
    path.setAttribute('aria-current',room.active?'location':'false');
    path.addEventListener('click',()=>{if(!batchActive)go(chosen.get(room.id));});
    path.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();if(!batchActive)go(chosen.get(room.id));}});
   }
  }
  const route=View3D.presentationRouteInfo;
  if(route?.points?.length>1&&['running','complete'].includes(route.status))svgEl('polyline',mapSvg,{points:route.points.map(point=>`${point.x},${point.y}`).join(' '),class:'presentation-minimap-route'});
  // Section → Spatial Visit V1: the validated route of the visit, from the entrance to the destination.
  const visit=visitScene&&story.p>0?View3D.presentationVisitInfo:null;
  if(visit?.route?.points?.length>1){svgEl('polyline',mapSvg,{points:visit.route.points.map(point=>`${point.x},${point.y}`).join(' '),class:'presentation-minimap-route','data-visit-route':'true'});
   mapSvg.setAttribute('aria-label',tx('Plano de orientación con la ruta validada hasta la estancia','Orientation map with the validated route to the room','带已验证路线的方向平面图'));}
  // FT3D-3: while the section is on, its cut line and the way the frontal camera looks, from the same descriptor.
  const cut=story&&story.scenes[story.i]?.kind==='section-open'&&story.p>0?View3D.presentationStoryInfo?.dynamicSection:null;
  if(cut){const [a,b]=cut.line,len=Math.max(data.viewBox[2],data.viewBox[3])*.09,mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
   svgEl('line',mapSvg,{x1:a[0],y1:a[1],x2:b[0],y2:b[1],class:'presentation-minimap-section','data-section-line':'true'});
   svgEl('path',mapSvg,{d:`M ${mx-cut.look[0]*len} ${my-cut.look[1]*len} L ${mx} ${my} M ${mx} ${my} L ${mx-cut.look[0]*len*.35-cut.look[1]*len*.3} ${my-cut.look[1]*len*.35+cut.look[0]*len*.3} M ${mx} ${my} L ${mx-cut.look[0]*len*.35+cut.look[1]*len*.3} ${my-cut.look[1]*len*.35-cut.look[0]*len*.3}`,class:'presentation-minimap-section-look','data-look-x':cut.look[0],'data-look-y':cut.look[1]});
   mapSvg.setAttribute('aria-label',tx('Plano de orientación con la línea de la sección visual','Orientation map with the visual section line','带剖面线的方向平面图'));}
  // FT3D-4: while the façade scene runs, the walls of the chosen façade on this level and the frontal look at them.
  const fac=story&&story.scenes[story.i]?.kind==='elevation-open'&&story.p>0&&story.p<1?View3D.presentationStoryInfo?.elevation:null;
  if(fac){const levelId=plan.stops[index]?.levelId??null,project=levelProject(levelId),ids=new Set(fac.walls?elevationCandidate()?.wallRefs.filter(r=>(r.levelId??null)===(levelId??null)).map(r=>r.wallId):[]);
   const walls=(project?.walls||[]).filter(w=>ids.has(w.id)),len=Math.max(data.viewBox[2],data.viewBox[3])*.09,[nx,ny]=fac.normalPlan;
   for(const w of walls)svgEl('line',mapSvg,{x1:w.start.x,y1:w.start.y,x2:w.end.x,y2:w.end.y,class:'presentation-minimap-facade','data-facade-wall':w.id});
   if(walls.length){const mx=walls.reduce((v,w)=>v+(w.start.x+w.end.x)/2,0)/walls.length,my=walls.reduce((v,w)=>v+(w.start.y+w.end.y)/2,0)/walls.length,ax=mx+nx*len*1.6,ay=my+ny*len*1.6,lx=-nx,ly=-ny;
    svgEl('path',mapSvg,{d:`M ${ax+nx*len} ${ay+ny*len} L ${ax} ${ay} M ${ax} ${ay} L ${ax-lx*len*.35-ly*len*.3} ${ay-ly*len*.35+lx*len*.3} M ${ax} ${ay} L ${ax-lx*len*.35+ly*len*.3} ${ay-ly*len*.35-lx*len*.3}`,class:'presentation-minimap-facade-look','data-look-x':lx,'data-look-y':ly});}
   mapSvg.setAttribute('aria-label',tx('Plano de orientación con la fachada visual seleccionada','Orientation map with the selected visual façade','带所选可视立面的方向平面图'));}
  if(data.heading){
   const {x,y,dx,dy}=data.heading,length=Math.max(data.viewBox[2],data.viewBox[3])*.10,half=length*.30;
   svgEl('path',mapSvg,{d:`M ${x-dx*length/2} ${y-dy*length/2} L ${x+dx*length/2} ${y+dy*length/2} M ${x+dx*length/2} ${y+dy*length/2} L ${x+dx*length/2-dx*half-dy*half} ${y+dy*length/2-dy*half+dx*half} M ${x+dx*length/2} ${y+dy*length/2} L ${x+dx*length/2-dx*half+dy*half} ${y+dy*length/2-dy*half-dx*half}`,class:'presentation-minimap-heading','data-heading-x':dx,'data-heading-y':dy});
  }
 }
 // Screen area left free between the header and the bottom bar, as stage fractions; the stops are framed inside it.
 function viewRegion(){
  const stage=document.querySelector('#stage')?.getBoundingClientRect();
  if(!stage?.width||!stage.height)return null;
  const h=top.getBoundingClientRect(),d=dock.getBoundingClientRect(),clamp=v=>Math.min(1,Math.max(0,v));
  // The row of chosen scenes («Ver sección dinámica», «Dibujo vivo»…) does not move the framing: turning a scene on
  // leaves the same view (§14.38); its compact chips sit over the lower margin of the framed region.
  const a=actionsRow.getBoundingClientRect(),n=nav.getBoundingClientRect(),scenes=a.height&&n.height?Math.max(0,n.top-a.top):0;
  const t=h.height?clamp((h.bottom-stage.top)/stage.height):0,b=d.height?clamp((d.top+scenes-stage.top)/stage.height):1;
  return b-t>.2?[0,t,1,b]:null;
 }
 function sourceCurrent(){
  if(!plan)return false;
  if(frozenTemplate){const key=frozenTemplate.snapshotKey,level=key.revisions.find(l=>l.levelId===activeLevelId());return !!level&&key.entryId===app.entryId&&level.projectId===app.project.id&&level.revision===FloorPlanGuide.revision(app.project);}
  if(!isBuildingPlan())return Core.current(plan,app.project.id,app.entryId,FloorPlanGuide.revision(app.project));
  // Only the active level can change on screen; the batch checks every level again before writing the ZIP.
  const level=plan.levels.find(l=>l.levelId===activeLevelId());
  return !!level&&plan.entryId===app.entryId&&level.projectId===app.project.id&&level.revision===FloorPlanGuide.revision(app.project);
 }
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 // Waits until the 3D scene of the active level is rebuilt and its authorized models are loaded (bounded).
 async function settle(limit=20000){
  const begin=performance.now();await nextFrame();await nextFrame();
  while(performance.now()-begin<limit){const m=View3D.lifecycleMetrics;if(!m.pendingAssets&&!m.animating)return true;await wait(100);}
  return false;
 }
 // Makes `levelId` the active level of the building for the presentation (the editor's own level switch, without
 // invalidating the presentation). Throws if the level cannot be shown; nothing in the building changes.
 async function showLevel(levelId,{strict=false}={}){
  if(!levelId||activeLevelId()===levelId)return true;
  building()?.presentLevel(levelId);
  if(activeLevelId()!==levelId)throw Error(tx('No se pudo cambiar de planta; la presentación se detiene sin cambiar el proyecto.','Could not change level; the presentation stops without changing the project.','无法切换楼层；展示停止，项目未更改。'));
  const ready=await settle();
  if(strict&&!ready)throw Error(tx(`Los modelos 3D de «${app.levelContext.levelName}» siguen cargando; no se descargó ningún archivo. Vuelve a intentarlo.`,`3D models of «${app.levelContext.levelName}» are still loading; nothing was downloaded. Try again.`,`«${app.levelContext.levelName}» 的 3D 模型仍在加载；未下载任何文件。`));
  updateMaterialButton();updateAssetWarning();
  return ready;
 }
 // A building with a pending distribution is not presented as a finished proposal; the batch and the single PNG
 // check it again, so no internal path can export a blocked building.
 function blocked(){const st=building()?.status?.();return st&&st.state!=='clear'?st:null;}
 function blockedMessage(st){return tx(`No se exporta: ${st.state==='pending'?'la distribución está pendiente':'hay muebles sin evaluar'} (${st.headline}). Corrígelo en el editor.`,`Not exported: the layout is pending (${st.headline}).`,`未导出：布局待处理（${st.headline}）。`);}
 function updateMaterialButton(){
  const assigned=new Set([...app.project.rooms.map(r=>r.floorMaterialId),...app.project.walls.map(w=>w.surfaceMaterialId)]);
  materialButton.hidden=!app.project.materials.some(m=>assigned.has(m.id)&&FloorPlanSurfaces.get(m.appearance?.preset)?.maps?.normal);
 }
 function captureReady(){
  if(!active||stopping||batchActive||!sourceCurrent()||overlay.dataset.moving==='true'||!window.View3D?.contextAvailable)return false;
  if(View3D.presentationRevealInfo?.status==='running')return false;
  if(View3D.presentationRouteInfo?.status==='running')return false;
  if(story)return false;
  if(View3D.presentationLight.status==='loading')return false;
  if(View3D.surfaceMetrics.some(m=>m.detailState==='loading'||m.detailState==='waiting'))return false;
  return stageSettled();
 }
 // The canvas and the camera projection have the stage's effective size (index.html applies it one frame after the
 // stage changes, outside the ResizeObserver delivery, and then fires «floorplan-3d-stage-fit»).
 function stageSettled(){
  const stage=document.querySelector('#stage'),canvas=window.View3D?.canvasState,camera=window.View3D?.cameraState;
  if(!stage||!canvas||!camera||!stage.clientWidth||!stage.clientHeight)return false;
  const ratio=canvas.pixelRatio||1;
  return Math.abs(canvas.width-stage.clientWidth*ratio)<=2&&Math.abs(canvas.height-stage.clientHeight*ratio)<=2&&
    Math.abs(camera.aspect-stage.clientWidth/stage.clientHeight)<.001;
 }
 function updateCapture(){
  captureButton.disabled=!captureReady();
  drawStory();
  shareButton.disabled=!captureReady();shareButton.textContent=tx('Compartir imagen','Share image','分享图片');
  const busy=window.View3D?.lifecycleMetrics;
  batchButton.disabled=!captureReady()||!!busy?.pendingAssets||!!busy?.animating||!!busy?.flying;
  batchButton.textContent=tx('Descargar vistas y proyecto editable (ZIP)','Download views and editable project (ZIP)');
  batchButton.title=tx('PNG estáticos de las vistas y proyecto editable para reimportar; no es una escena 3D interactiva.','Static PNG views and an editable project to reimport; this is not an interactive 3D scene.','静态 PNG 视图及可重新导入的可编辑项目；不是交互式 3D 场景。');
  cancelBatchButton.textContent=tx('Cancelar lote','Cancel batch','取消批量');
  if(!active)return;
  try{const size=View3D.shotSize(captureOptions);captureButton.textContent=tx(`Guardar PNG ${size.width}×${size.height}` ,`Save PNG ${size.width}×${size.height}`,`保存 PNG ${size.width}×${size.height}`);}
  catch{captureButton.disabled=true;captureButton.textContent=tx('PNG no disponible','PNG unavailable','PNG 不可用');}
 }
 // «Compartir imagen»: prepares the image of the current view (with the brand strip when there is a brand) and opens a
 // panel. «Compartir…» there opens the system share sheet (WhatsApp, Gmail, LinkedIn…) with the prepared file in its
 // own tap, so the user activation is still valid; without file sharing, download, WhatsApp and e-mail with a text —
 // the person attaches the image. It shares an IMAGE, never a link to the project: nothing is uploaded by Rubik.
 // Delivery image (js/delivery-image.js): the whole home framed to fill the picture on the overview, the stop's own
 // camera on a room; the project data and the brand go in their own band (never over the home). The preview IS the
 // file that is downloaded or shared: same data URL, same bytes.
 async function viewImage({format='landscape',contact=false}={}){const stop=plan.stops[index],label=stop.kind==='room'?roomName(stop.roomId,stop.levelId):tx('Vista general','Overview','总览');
  // Landscape: image on the left and the data in a side column (a compact home keeps the whole height; measured in
  // docs/qa/delivery-image-2026-10-22.md). Portrait: image above a data band.
  const D=window.FloorPlanDeliveryImage,layout=format==='landscape'?'side':'band',A=D.imageArea(format,layout);
  const shot=View3D.deliveryShot({width:A.w,height:A.h,frame:stop.kind!=='room'});
  const room=stop.kind==='room'?app.geometry.rooms.find(r=>r.id===stop.roomId):null;
  const p=brandSnap?.profile,data=D.content({title:brandSnap?.title||app.project.name,view:label,level:(plan.levels?.length||0)>1?stop.levelName:'',rooms:room?[room]:app.geometry.rooms,
   brand:p&&p.name?{name:p.name,logo:p.logo,contact:contact?window.FloorPlanBrand?.contactLine?.(p)||'':''}:null});
  const out=await D.compose({image:shot.dataUrl,format,layout,data});const blob=await (await fetch(out.dataUrl)).blob();
  return {url:out.dataUrl,label,format,fill:shot.fill,data,file:new File([blob],`rubik-sota-vivienda-${format==='portrait'?'vertical':'horizontal'}.png`,{type:'image/png'})};}
 const shareDialog=el('dialog',undefined,document.body,'share-dialog');shareDialog.id='shareDialog';shareDialog.setAttribute('aria-labelledby','shareTitle');
 async function share(){
  if(!captureReady())return;const st=blocked();if(st){toast(blockedMessage(st),8000);return;}
  shareButton.disabled=true;
  try{const name=(brandSnap?.title||app.project.name||'').trim(),hasContact=!!(brandSnap?.profile&&window.FloorPlanBrand?.contactLine?.(brandSnap.profile));
   const opts={format:'landscape',contact:false};let img=await viewImage(opts);
   const text=()=>tx(`${name?name+' · ':''}${img.label}. Imagen creada con Rubik Sota; medidas orientativas.`,`${name?name+' · ':''}${img.label}. Image made with Rubik Sota; indicative dimensions.`,`${name?name+' · ':''}${img.label}。由 Rubik Sota 生成的图片；尺寸仅供参考。`);
   // The image is prepared first; the system share sheet is opened by its own tap in the panel, so the browser's
   // user-activation window is not spent while the PNG is being generated.
   shareDialog.replaceChildren();const h=el('h2',tx('Compartir imagen','Share image','分享图片'),shareDialog);h.id='shareTitle';h.tabIndex=-1;
   // Format and contact: each change regenerates the image; the preview and the file are always the same bytes.
   const choices=el('div',undefined,shareDialog,'share-choices');const fmt=el('div',undefined,choices,'share-format');fmt.setAttribute('role','group');fmt.setAttribute('aria-label',tx('Formato','Format','格式'));
   const fmtButtons=[['landscape',tx('Horizontal','Landscape','横向')],['portrait',tx('Vertical','Portrait','纵向')]].map(([value,label])=>{const b=el('button',label,fmt,'btn');b.type='button';b.dataset.format=value;b.setAttribute('aria-pressed',String(value===opts.format));b.onclick=()=>update({format:value});return b;});
   let contactBox=null;if(hasContact){const lab=el('label',undefined,choices,'share-contact');contactBox=el('input',undefined,lab);contactBox.type='checkbox';contactBox.id='shareContact';lab.append(' '+tx('Mostrar mi contacto en la imagen','Show my contact on the image','在图片上显示我的联系方式'));contactBox.onchange=()=>update({contact:contactBox.checked});}
   const preview=el('img',undefined,shareDialog,'share-preview');
   el('p',tx('Se comparte una imagen de esta vista, no un enlace al proyecto. «Compartir…» abre el menú de tu dispositivo cuando lo permite; si no, descárgala y adjúntala tú en WhatsApp, Gmail, LinkedIn o el portal inmobiliario.','You share an image of this view, not a link to the project. Download it and attach it in WhatsApp, Gmail, LinkedIn or a property portal.','分享的是此视图的图片，而不是项目链接。下载后在 WhatsApp、Gmail、LinkedIn 或房产平台中附上。'),shareDialog,'share-note');
   const row=el('div',undefined,shareDialog,'share-actions');
   let native=null;if(navigator.canShare?.({files:[img.file]})){native=el('button',tx('Compartir…','Share…','分享…'),row,'btn primary');native.type='button';native.id='shareNative';
    native.onclick=()=>{navigator.share({files:[img.file],title:name||'Rubik Sota',text:text()}).then(()=>shareDialog.close(),e=>{if(e?.name!=='AbortError')toast(tx('El sistema no pudo compartir la imagen. Descárgala y adjúntala.','The system could not share the image. Download it and attach it.','系统无法分享图片。请下载后附上。'),7000);});};}
   const dl=el('a',tx('Descargar imagen','Download image','下载图片'),row,native?'btn':'btn primary');dl.id='shareDownload';
   const wa=el('a',tx('WhatsApp','WhatsApp','WhatsApp'),row,'btn');wa.target='_blank';wa.rel='noopener';wa.id='shareWhatsApp';
   const mail=el('a',tx('Correo','E-mail','电子邮件'),row,'btn');mail.id='shareMail';
   const close=el('button',tx('Cerrar','Close','关闭'),row,'btn');close.type='button';close.onclick=()=>shareDialog.close();
   const show=()=>{preview.src=img.url;preview.alt=tx(`Imagen que se compartirá: ${img.label}`,`Image to be shared: ${img.label}`,`将分享的图片：${img.label}`);preview.dataset.format=img.format;shareDialog.dataset.contact=img.data.brand?.contact?'shown':'hidden';
    dl.href=img.url;dl.download=img.file.name;wa.href='https://wa.me/?text='+encodeURIComponent(text());
    mail.href='mailto:?subject='+encodeURIComponent(name||'Rubik Sota')+'&body='+encodeURIComponent(text()+'\n\n'+tx('(Adjunta la imagen descargada.)','(Attach the downloaded image.)','（请附上下载的图片。）'));
    for(const b of fmtButtons)b.setAttribute('aria-pressed',String(b.dataset.format===img.format));};
   const controls=()=>[...fmtButtons,contactBox,native,dl].filter(Boolean);
   async function update(change){Object.assign(opts,change);shareDialog.setAttribute('aria-busy','true');for(const c of controls())c.toggleAttribute('disabled',true);
    try{img=await viewImage(opts);show();}catch(error){toast(error.message||String(error),6000);}
    finally{shareDialog.removeAttribute('aria-busy');for(const c of controls())c.toggleAttribute('disabled',false);}}
   show();shareDialog.showModal();h.focus();
  }catch(error){toast(error.message||String(error),6000);}
  finally{shareButton.disabled=false;updateCapture();}
 }
 function capture(){
  if(!captureReady())return;
  const st=blocked();if(st){toast(blockedMessage(st),8000);return;}
  captureButton.disabled=true;
  // With a brand, the PNG the client receives carries its strip (same size); without a brand, as before.
  if(brandSnap){const stop=plan.stops[index];Promise.resolve().then(async()=>{const shot=View3D.shot({...captureOptions,download:false});const url=await FloorPlanBrandUI.stamp(shot.dataUrl,brandSnap,stop.kind==='room'?roomName(stop.roomId,stop.levelId):tx('Vista general','Overview','总览'));const a=document.createElement('a');a.download='rubik-sota-presentacion.png';a.href=url;a.click();}).catch(error=>toast(error.message||String(error),6000)).finally(()=>updateCapture());return;}
  try{View3D.shot(captureOptions);}
  catch(error){toast(error.message||String(error),6000);}
  finally{updateCapture();}
 }
 function cancelBatch(){if(batchActive){batchCancelled=true;batchStatus.textContent=tx('Cancelando capturas…','Cancelling captures…','正在取消截图…');}}
 const batchCurrent=(serial,sourceEpoch)=>batchActive&&!batchCancelled&&serial===batchSerial&&active&&!stopping&&sourceEpoch===epoch&&sourceCurrent()&&View3D?.contextAvailable;
 const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 function assetManifest(){
  const entries=window.FloorPlanAssetUI?.entries||[];
  return {
   sourceImages:(app.project.sourceImages||[]).map(image=>({id:image.id,sha256:image.sha256||null})),
   models:(app.project.objects||[]).map(object=>{const asset=object.assetRef?FloorPlanAssets.resolve(entries,object.assetRef):null;return {objectId:object.id,assetId:asset?.id||null,catalog:asset?.catalog||null,revision:asset?.revision||null,sha256:asset?.sha256||null,state:View3D.assetStatus(object.id)?.state||'generic'};}),
   surfaces:(app.project.materials||[]).map(material=>{const surface=material.appearance?.preset?window.FloorPlanSurfaces?.get(material.appearance.preset):null;return {materialId:material.id,preset:surface?.id||null,baseColorSha256:surface?.maps?.baseColor?.sha256||null,sampleSha256:surface?.sample?.sha256||null,color:material.appearance?.color||null};})
  };
 }
 // One PNG of the current view, checked (signature and IHDR size) before it goes into a batch.
 async function pngShot(label){
  const shot=View3D.shot({...captureOptions,download:false});
  const image=brandSnap?await FloorPlanBrandUI.stamp(shot.dataUrl,brandSnap,label):shot.dataUrl;
  const encoded=image.split(',')[1],bytes=Uint8Array.from(atob(encoded),char=>char.charCodeAt(0));
  if(bytes.length<24||bytes[0]!==137||bytes[1]!==80||bytes[2]!==78||bytes[3]!==71)throw Error('PNG incompleto.');
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(view.getUint32(16)!==shot.width||view.getUint32(20)!==shot.height)throw Error('Dimensiones PNG incoherentes.');
  return {shot,bytes};
 }
 // Entry names of a building batch: the 1.x names minus the editable project, plus the editable building ZIP.
 const buildingBatchPath=name=>{if(name==='presentation.json'||name==='editable-building.zip'||/^views\/view-[0-9]{3}\.png$/.test(name))return name;throw Error('Ruta ZIP no permitida: '+name);};
 function startBatch(){
  const st=blocked();if(st){batchStatus.hidden=false;batchStatus.textContent=blockedMessage(st);toast(batchStatus.textContent,8000);return;}
  batchPromise=(isBuildingPlan()?captureBuildingBatch():captureBatch()).catch(error=>toast(error.message||String(error),6000)).finally(()=>{batchPromise=null;});
 }
 // Building batch: every stop of both levels in one ZIP. Each level is made active for its own views (its authorized
 // models and materials), the level that was active comes back afterwards and the building does not change.
 async function captureBuildingBatch(){
  const busy=View3D.lifecycleMetrics;
  if(!captureReady()||busy.pendingAssets||busy.animating||busy.flying)return;
  const serial=++batchSerial,sourceEpoch=epoch,sourcePlan=plan,pose=View3D.presentationViewState(),firstLevel=activeLevelId(),entries=new Map(),views=[],resources=new Map();
  batchActive=true;batchCancelled=false;batchResized=false;batchStatus.hidden=false;cancelBatchButton.hidden=false;overlay.dataset.batch='true';
  updateCapture();draw();
  let restored=false;
  const restore=async()=>{if(restored)return;restored=true;if(active&&sourceEpoch===epoch&&activeLevelId()!==firstLevel){await showLevel(firstLevel).catch(()=>{});}if(active&&sourceEpoch===epoch&&sourceCurrent()&&!batchResized)View3D.presentationRestoreView(pose);};
  try{
   for(let i=0;i<sourcePlan.stops.length;i++){
    if(!batchCurrent(serial,sourceEpoch))return;
    const stop=sourcePlan.stops[i];
    batchStatus.textContent=tx(`Capturando ${i+1} de ${sourcePlan.stops.length} · ${stop.levelName}…`,`Capturing ${i+1} of ${sourcePlan.stops.length} · ${stop.levelName}…`,`正在截取 ${i+1} / ${sourcePlan.stops.length} · ${stop.levelName}…`);
    await showLevel(stop.levelId,{strict:true});
    if(!batchCurrent(serial,sourceEpoch))return;
    if(!resources.has(stop.levelId))resources.set(stop.levelId,assetManifest());
    await View3D.presentationGo(stop,true);await nextFrame();
    if(!batchCurrent(serial,sourceEpoch)||overlay.dataset.moving==='true')return;
    if(View3D.lifecycleMetrics.pendingAssets)throw Error(tx('Los modelos 3D siguen cargando; no se descargó ningún archivo. Vuelve a intentarlo.','3D models are still loading; nothing was downloaded. Try again.','3D 模型仍在加载；未下载任何文件。'));
    const label=stop.kind==='room'?roomName(stop.roomId,stop.levelId):tx('Vista general','Overview','总览');
    const camera=View3D.presentationPose(),{shot,bytes}=await pngShot(`${stop.levelName} · ${label}`);
    if(!batchCurrent(serial,sourceEpoch))return;
    const filename=`views/view-${String(i+1).padStart(3,'0')}.png`;
    if(entries.has(filename))throw Error('Vista repetida en el lote.');
    entries.set(filename,bytes);
    views.push({order:i+1,levelId:stop.levelId,levelName:stop.levelName,levelOrder:stop.levelOrder,kind:stop.kind,roomId:stop.roomId,label:stop.label,filename,width:shot.width,height:shot.height,bytes:bytes.length,sha256:await FloorPlanPackage.digest(bytes),camera});
    await nextFrame();
   }
   if(!batchCurrent(serial,sourceEpoch))return;
   await restore();
   if(!batchCurrent(serial,sourceEpoch))return;
   batchStatus.textContent=tx('Preparando edificio editable…','Preparing editable building…','正在准备可编辑建筑…');
   // Every presented level must still be the one the views were taken from.
   const sources=building().presentationSources(),revisions=new Map(sources.levels.map(l=>[l.levelId,{projectId:l.project.id,revision:l.revision}]));
   if(!Core.currentBuilding(sourcePlan,app.entryId,revisions))throw Error(tx('El edificio cambió durante el lote; no se descargó ningún archivo.','The building changed during the batch; nothing was downloaded.','批量期间建筑已更改；未下载任何文件。'));
   // `buildingSha256` is the canonical hash of the packaged `building.json`, so a reader can check it.
   const {archive:buildingArchive,building:packaged}=await building().packageBuilding();
   if(!batchCurrent(serial,sourceEpoch))return;
   const buildingBytes=new Uint8Array(await buildingArchive.arrayBuffer());
   entries.set('editable-building.zip',buildingBytes);
   const B=window.FloorPlanBuilding,portableBuilding={filename:'editable-building.zip',format:'rubik-sota.editable-building',buildingId:packaged.id,
    buildingSha256:await B.sha256(B.canonical(packaged)),bytes:buildingBytes.length,sha256:await FloorPlanPackage.digest(buildingBytes)};
   const total=[...entries.values()].reduce((sum,bytes)=>sum+bytes.length,0);
   if(total>319*1024*1024)throw Error('La presentación portable supera el límite de 320 MB; reduce las imágenes o vistas.');
   const levels=sourcePlan.levels.map(level=>({...level,elevationMm:sources.levels.find(l=>l.levelId===level.levelId)?.elevationMm??null,resources:resources.get(level.levelId)||null}));
   const manifest={format:'rubik-sota.presentation-captures',version:2,scope:'building',viewRepresentation:'static-png',buildingId:sourcePlan.buildingId,buildingName:sourcePlan.buildingName,entryId:sourcePlan.entryId,levels,views,portableBuilding};
   const encoded=new TextEncoder().encode(JSON.stringify(manifest,null,2));
   Core.readCaptures(manifest,[...entries.keys()]);
   entries.set('presentation.json',encoded);
   const archive=FloorPlanPackage.zip(entries,{check:buildingBatchPath});
   if(!batchCurrent(serial,sourceEpoch))return;
   const link=document.createElement('a'),url=URL.createObjectURL(archive);link.href=url;link.download='presentacion-edificio.zip';link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
   const counts=sourcePlan.levels.map(level=>`${level.name}: ${views.filter(v=>v.levelId===level.levelId).length}`).join(' · ');
   batchStatus.textContent=tx(`${views.length} vistas PNG (${counts}) y edificio editable descargados.`,`Downloaded ${views.length} PNG views (${counts}) and editable building.`,`已下载 ${views.length} 个 PNG 视图（${counts}）及可编辑建筑。`);
   toast(batchStatus.textContent,3000);
  }catch(error){if(batchCurrent(serial,sourceEpoch)||active&&sourceEpoch===epoch){batchStatus.textContent=error.message;toast(error.message,6000);}}
  finally{
   await restore();
   if(batchResized&&active&&sourceEpoch===epoch)batchStatus.textContent=tx('Lote cancelado por cambio de tamaño; no se descargó ningún archivo.','Batch cancelled after resize; no file was downloaded.','调整大小后已取消批量；未下载文件。');
   if(batchCancelled&&!batchResized&&active&&sourceEpoch===epoch)batchStatus.textContent=tx('Lote cancelado; no se descargó ningún archivo.','Batch cancelled; no file was downloaded.','批量已取消；未下载文件。');
   if(batchCancelled&&active&&sourceEpoch===epoch)toast(batchStatus.textContent,3000);
   if(serial===batchSerial){batchActive=false;cancelBatchButton.hidden=true;delete overlay.dataset.batch;updateCapture();draw();}
  }
 }
 async function captureBatch(){
  const busy=View3D.lifecycleMetrics;
  if(!captureReady()||busy.pendingAssets||busy.animating||busy.flying)return;
  const serial=++batchSerial,sourceEpoch=epoch,sourcePlan=plan,pose=View3D.presentationViewState(),entries=new Map(),views=[];
  batchActive=true;batchCancelled=false;batchResized=false;batchStatus.hidden=false;cancelBatchButton.hidden=false;overlay.dataset.batch='true';
  const resources=assetManifest();updateCapture();draw();
  try{
   for(let i=0;i<sourcePlan.stops.length;i++){
    if(!batchCurrent(serial,sourceEpoch))return;
    batchStatus.textContent=tx(`Capturando ${i+1} de ${sourcePlan.stops.length}…`,`Capturing ${i+1} of ${sourcePlan.stops.length}…`,`正在截取 ${i+1} / ${sourcePlan.stops.length}…`);
    await View3D.presentationGo(sourcePlan.stops[i],true);await nextFrame();
    if(!batchCurrent(serial,sourceEpoch)||overlay.dataset.moving==='true'||View3D.lifecycleMetrics.pendingAssets)return;
    const stopLabel=sourcePlan.stops[i].kind==='room'?roomName(sourcePlan.stops[i].roomId,sourcePlan.stops[i].levelId):tx('Vista general','Overview','总览');
    const camera=View3D.presentationPose(),{shot,bytes}=await pngShot(stopLabel);
    if(!batchCurrent(serial,sourceEpoch))return;
    const filename=`views/view-${String(i+1).padStart(3,'0')}.png`;
    entries.set(filename,bytes);
    views.push({order:i+1,kind:sourcePlan.stops[i].kind,roomId:sourcePlan.stops[i].roomId,label:sourcePlan.stops[i].label,filename,width:shot.width,height:shot.height,bytes:bytes.length,sha256:await FloorPlanPackage.digest(bytes),camera});
    await nextFrame();
   }
   if(!batchCurrent(serial,sourceEpoch))return;
   batchStatus.textContent=tx('Preparando proyecto editable…','Preparing editable project…','正在准备可编辑项目…');
   const {archive:projectArchive,project:editableProject}=await FloorPlanPackage.encode(app.project,FloorPlanImages.get,{withProject:true});
   if(!batchCurrent(serial,sourceEpoch))return;
   const projectBytes=new Uint8Array(await projectArchive.arrayBuffer());
   const projectFile='editable-project.zip';
   entries.set(projectFile,projectBytes);
   const stableProject=structuredClone(editableProject);
   for(const image of stableProject.sourceImages||[])image.storage={kind:'sha256',ref:image.sha256};
   const portableProject={filename:projectFile,format:'rubik-sota.editable-project',projectId:editableProject.id,sourceRevisionSha256:await FloorPlanPackage.digest(new TextEncoder().encode(sourcePlan.revision)),editableRevisionSha256:await FloorPlanPackage.digest(new TextEncoder().encode(FloorPlanGuide.revision(editableProject))),reimportRevisionSha256:await FloorPlanPackage.digest(new TextEncoder().encode(FloorPlanGuide.revision(stableProject))),bytes:projectBytes.length,sha256:await FloorPlanPackage.digest(projectBytes)};
   if(portableProject.projectId!==sourcePlan.projectId)throw Error('El proyecto editable no coincide con la presentación.');
   const total=[...entries.values()].reduce((sum,bytes)=>sum+bytes.length,0);
   if(total>319*1024*1024)throw Error('La presentación portable supera el límite de 320 MB; reduce las imágenes o vistas.');
   if(!batchCurrent(serial,sourceEpoch))return;
   const manifest={format:'rubik-sota.presentation-captures',version:1,viewRepresentation:'static-png',projectId:sourcePlan.projectId,entryId:sourcePlan.entryId,revision:sourcePlan.revision,center:sourcePlan.center,resources,views,portableProject};
   entries.set('presentation.json',new TextEncoder().encode(JSON.stringify(manifest,null,2)));
   const archive=FloorPlanPackage.zip(entries);
   View3D.presentationRestoreView(pose);
   if(!batchCurrent(serial,sourceEpoch))return;
   const link=document.createElement('a'),url=URL.createObjectURL(archive);link.href=url;link.download='presentacion-estancias.zip';link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
   batchStatus.textContent=tx(`${views.length} vistas PNG y proyecto editable descargados.`,`Downloaded ${views.length} PNG views and editable project.`,`已下载 ${views.length} 个 PNG 视图及可编辑项目。`);
   toast(batchStatus.textContent,3000);
  }catch(error){if(batchCurrent(serial,sourceEpoch)){batchStatus.textContent=error.message;toast(error.message,6000);}}
  finally{
   if(active&&sourceEpoch===epoch&&sourceCurrent()&&serial===batchSerial&&!batchResized)View3D.presentationRestoreView(pose);
   if(batchResized&&active&&sourceEpoch===epoch)batchStatus.textContent=tx('Lote cancelado por cambio de tamaño; no se descargó ningún archivo.','Batch cancelled after resize; no file was downloaded.','调整大小后已取消批量；未下载文件。');
   if(batchCancelled&&!batchResized&&active&&sourceEpoch===epoch)batchStatus.textContent=tx('Lote cancelado; no se descargó ningún archivo.','Batch cancelled; no file was downloaded.','批量已取消；未下载文件。');
   if(batchCancelled&&active&&sourceEpoch===epoch)toast(batchStatus.textContent,3000);
   if(serial===batchSerial){batchActive=false;cancelBatchButton.hidden=true;delete overlay.dataset.batch;updateCapture();draw();}
  }
 }
 function updateAssetWarning(){
  const count=active?(View3D?.assetMetrics||[]).filter(item=>item.state==='error').length:0;
  const lighting=active?View3D?.presentationLight:null;
  warning.hidden=!count&&lighting?.status!=='fallback';
  warning.textContent=[count?tx(`${count} modelo(s) 3D no disponibles; se muestran muebles genéricos.`,`${count} 3D model(s) unavailable; generic furniture is shown.`,`有 ${count} 个 3D 模型不可用；显示通用家具。`):'',lighting?.status==='fallback'?tx('Entorno HDR no disponible; se usa iluminación sintética.','HDR environment unavailable; using synthetic lighting.','HDR 环境不可用；使用合成照明。'):''].filter(Boolean).join(' ');
 }
 async function changeLighting(){
  if(!active||batchActive||stopping)return;
  const token=epoch,next=View3D.presentationLight.preset==='warm'?'neutral':'warm';
  lightButton.disabled=true;
  try{await View3D.setPresentationLightPreset(next);if(active&&token===epoch){draw();updateAssetWarning();}}
  catch(error){if(active&&token===epoch)toast(error.message||String(error),6000);}
  finally{if(active&&token===epoch)lightButton.disabled=false;}
 }
 async function revealCurrent(){
  if(!active||stopping||batchActive||plan.stops[index]?.kind!=='room')return;
  const token=epoch,roomId=plan.stops[index].roomId;
  revealButton.disabled=true;
  try{const pending=View3D.presentationReveal(roomId,matchMedia('(prefers-reduced-motion: reduce)').matches);updateCapture();await pending;}
  catch(error){if(active&&token===epoch)toast(error.message||String(error),6000);}
  finally{if(active&&token===epoch){draw();updateCapture();}}
 }
 function changeContactShadows(){
  if(!active||stopping||batchActive)return;
  try{View3D.setPresentationContactShadows(!View3D.presentationContactShadows.enabled);draw();}
  catch(error){toast(error.message||String(error),6000);draw();}
 }
 function routeMessage(info){
  switch(info.code){
   case 'clear':return tx('Ruta interior libre de obstáculos.','Clear indoor route.','室内路线畅通。');
   case 'budget':return tx('La búsqueda interior supera el presupuesto; recorrido aéreo.','Indoor search exceeded its budget; aerial route.','室内搜索超出预算；使用空中路线。');
   case 'no_free':return tx('No hay espacio libre junto a la entrada o dentro de la estancia; recorrido aéreo.','No clear space by the entrance or inside the room; aerial route.','入口或房间内没有足够空间；使用空中路线。');
   case 'obstructed':return tx('Muros, puertas o muebles bloquean la ruta interior; recorrido aéreo.','Walls, doors or furniture block the indoor route; aerial route.','墙、门或家具阻挡室内路线；使用空中路线。');
   case 'interpolation':return tx('La ruta no conserva el margen de paso; recorrido aéreo.','The path loses its clearance; aerial route.','路径无法保持安全间距；使用空中路线。');
   case 'illegible':return tx('La ruta interior segura no ofrece una vista legible; recorrido aéreo.','The safe indoor route has no readable view; aerial route.','安全的室内路线视野不佳；使用空中路线。');
   case 'no_room':return tx('Estancia sin polígono válido.','Room has no valid polygon.','房间没有有效多边形。');
   case 'no_entry':return tx('No hay puerta de entrada identificada.','No entrance door is identified.','未找到入口门。');
   case 'low_entry':return tx('La entrada es demasiado baja para el recorrido.','The entrance is too low for the route.','入口高度不足，无法游览。');
   default:return info.reason||'';
  }
 }
 async function routeCurrent(){
  if(!active||stopping||batchActive||View3D.presentationRouteInfo?.status==='running'||plan.stops[index]?.kind!=='room')return;
  const token=epoch,roomId=plan.stops[index].roomId;
  // The card collapses to title, exit and route status while walking, so the walk is framed for (almost) the
  // whole stage instead of turning toward the strip beside a full card. It expands again when the route ends.
  // «Más» (where the route starts) closes: the walk is seen whole; its status stays in the bar.
  setMenu(null);
  overlay.dataset.route='true';routeStatus.hidden=false;routeStatus.textContent='';
  const stageBox=document.querySelector('#stage')?.getBoundingClientRect(),cardBox=card.getBoundingClientRect(),corner=stageBox?.width&&cardBox.width*cardBox.height<.2*stageBox.width*stageBox.height;
  try{const pending=View3D.presentationRoute(roomId,matchMedia('(prefers-reduced-motion: reduce)').matches,{region:corner?null:viewRegion()});const info=View3D.presentationRouteInfo;
   routeStatus.textContent=routeMessage(info);mapOpen=true;draw();renderMinimap();updateCapture();
   const result=await pending;if(active&&token===epoch){routeStatus.textContent=result.status==='complete'?tx('Recorrido terminado. Cámara restaurada a la estancia.','Route complete. Room camera restored.','游览完成。已恢复房间视角。'):result.status==='cancelled'?tx('Recorrido cancelado.','Route cancelled.','游览已取消。'):routeMessage(result);}
  }catch(error){if(active&&token===epoch){routeStatus.hidden=false;routeStatus.textContent=error.message||String(error);}}
  finally{if(active&&token===epoch){delete overlay.dataset.route;draw();updateCapture();}}
 }

 // ── FT3D-1a «Empezar desde el plano» ─────────────────────────────────────────────────────────────────────────────
 // Plan → walls rising → lens opening → the existing overview → the presentation as it was. The narrative state is
 // f(p) (FloorPlanPresentationStory); the slider and the buttons only choose p, so going back is the same path.
 const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 // The scene options are one group with a heading and one shortcut: «Usar escenas sugeridas» turns on the scenes this
 // project can show (from the plan, the section and its visit, the façade, the axonometric view). Each stays an
 // explicit, reversible choice; nothing is saved and the default (all off) does not change. «Dibujo vivo» (Hybrid V2,
 // approved) is the first option of the group, in plain sight, and stays opt-in like its «Ambientación sugerida».
 function scenesHeader(parent){
  const head=el('div',undefined,parent,'presentation-scenes-head');
  el('h3',tx('Historia y escenas','Story and scenes','故事与场景'),head);
  const suggest=button(tx('Usar escenas sugeridas','Use suggested scenes','使用推荐场景'),head,()=>{
   const on=[];for(const id of ['presentationStoryOption','presentationSectionOption','presentationVisitOption','presentationElevationOption','presentationAxonCompact']){
    const input=config.querySelector('#'+id);if(input&&!input.disabled&&!input.checked){input.click();}if(input?.checked)on.push(input.closest('label')?.textContent.trim()||id);}
   note.textContent=on.length?tx(`Activadas: ${on.join(' · ')}`,`On: ${on.join(' · ')}`,`已开启：${on.join(' · ')}`):'';});
  suggest.id='presentationSuggestedScenes';
  const note=el('p','',head,'presentation-scenes-note');note.id='presentationSuggestedNote';note.setAttribute('role','status');
 }
 // Opt-in SCULPT lab. Keep the existing room ordering, player and stop authority.
 const homeLab=new URLSearchParams(location.search).get('historia')==='vivienda';
 function storyOption(parent,lab=false){
  storyChosen=false;
  const box=el('div',undefined,parent,'presentation-story-option');
  const label=el('label',undefined,box);const input=el('input',undefined,label);input.type='checkbox';input.id='presentationStoryOption';input.checked=false;
  el('span',tx('Empezar desde el plano','Start from the plan','从平面图开始'),label);
  const hint=el('p',tx('Opcional: la presentación abre con el plano y los muros se levantan hasta la vista general 3D. No cambia el proyecto.','Optional: the presentation opens on the plan and the walls rise to the 3D overview. The project does not change.','可选：展示从平面图开始，墙体升起到 3D 总览。项目不变。'),box,'presentation-story-hint');hint.id='presentationStoryHint';
  input.setAttribute('aria-describedby',hint.id);
  if(lab){
   input.checked=storyChosen=true;
   label.lastElementChild.textContent=tx('Del plano a la vivienda','From plan to home','从平面到住宅');
   hint.textContent=tx('Avanza a tu ritmo del plano a la maqueta y entra en la primera estancia marcada.','Step from plan to model, then enter the first selected room.','从平面图到模型，再进入首个选中的房间。');
  }
  input.onchange=()=>{storyChosen=input.checked;};
 }
 // FT3D-3: the option, enabled only when some level has a supported section; unsupported levels say why.
 function sectionOption(parent,levels){
  sectionChosen=false;sectionLevels=new Map();sectionAxis=null;
  const S=window.FloorPlanPresentationSection;if(!S||!window.FloorPlanPresentationStory)return;
  sectionAxis=levels.length>1?S.buildingAxis(levels.map(l=>({project:l.project,geometry:l.geometry,offsetMm:l.offsetMm})))?.axis||null:null;
  for(const l of levels)sectionLevels.set(l.levelId??null,S.derive({project:l.project,geometry:l.geometry},{overviewDirection:OVERVIEW_DIRECTION,axis:sectionAxis||undefined,levelId:l.levelId??null}));
  const supported=[...sectionLevels.values()].filter(d=>d.supported).length;
  const box=el('div',undefined,parent,'presentation-story-option presentation-section-option');box.id='presentationSectionOptionBox';
  const label=el('label',undefined,box);const input=el('input',undefined,label);input.type='checkbox';input.id='presentationSectionOption';input.checked=false;input.disabled=!supported;
  el('span',tx('Incluir sección dinámica','Include dynamic section','包含动态剖面'),label);
  const reasons=levels.length>1?levels.filter(l=>!sectionLevels.get(l.levelId??null)?.supported).map(l=>`«${l.name}»: ${sectionLevels.get(l.levelId??null)?.message}`):[];
  const text=!supported?tx(`No disponible: ${[...sectionLevels.values()][0]?.message||''}`,'Unavailable: no candidate plane crosses the model.','不可用：没有剖切面穿过模型。')
   :tx('Opcional: tras la vista general, un corte vertical del mismo modelo abre la vivienda. Sección visual · derivada del modelo · no es plano de ejecución.','Optional: after the overview, a vertical cut of the same model opens the home. Visual section · derived from the model · not a construction drawing.','可选：总览后，同一模型的竖向剖切展开住宅。可视剖面，非施工图。')+(reasons.length?' '+tx('Se omite en ','Skipped on ','跳过 ')+reasons.join(' · '):'');
  const hint=el('p',text,box,'presentation-story-hint');hint.id='presentationSectionHint';input.setAttribute('aria-describedby',hint.id);
  // Section → Spatial Visit V1: a sub-option of the section, never on by default; only with the section on.
  const vbox=el('div',undefined,box,'presentation-visit-option');vbox.id='presentationVisitOptionBox';
  const vlabel=el('label',undefined,vbox);const vinput=el('input',undefined,vlabel);vinput.type='checkbox';vinput.id='presentationVisitOption';vinput.checked=false;vinput.disabled=true;
  el('span',tx('Sección → visita espacial','Section → spatial visit','剖面 → 空间参观'),vlabel);
  const vhint=el('p',tx('Tras abrir la sección, la cámara entra en la primera estancia elegida que tenga una ruta interior validada (sin atravesar muros, puertas cerradas, muebles ni techo) y te deja a la altura de los ojos para seguir con «Recorrer».','After the section opens, the camera enters the first chosen room with a validated interior route (no walls, closed doors, furniture or ceiling crossed) and leaves you at eye level to continue with «Walk».','剖面展开后，镜头沿已验证的室内路线进入第一个所选房间，停在视线高度，可继续“漫游”。'),vbox,'presentation-story-hint');vhint.id='presentationVisitHint';vinput.setAttribute('aria-describedby',vhint.id);
  visitChosen=false;
  input.onchange=()=>{sectionChosen=input.checked&&!!supported;vinput.disabled=!sectionChosen;if(!sectionChosen){vinput.checked=false;visitChosen=false;}};
  vinput.onchange=()=>{visitChosen=vinput.checked&&sectionChosen;};
 }
 const sectionAt=stop=>!!stop&&stop.kind==='overview'&&!!sectionLevels.get(stop.levelId??null)?.supported;
 // FT3D-4: the option, enabled only when the model gives at least one façade with a demonstrable outside; when it does
 // not, the concrete reason. Its selector and the solar choice appear only while the option is on.
 function elevationOption(parent,levels){
  elevationChosen=false;elevationDescriptor=null;elevationCandidateId=null;elevationSolarChosen=false;
  const E=window.FloorPlanPresentationElevation;if(!E||!window.FloorPlanPresentationStory)return;
  const site=app.levelContext?building()?.site:app.project.site;
  elevationDescriptor=E.derive({levels:levels.map(l=>({levelId:l.levelId??null,project:l.project,geometry:l.geometry,offsetMm:l.offsetMm||{x:0,y:0},elevationMm:l.elevationMm||0})),northOffsetDeg:site?.northOffsetDeg});
  const d=elevationDescriptor,supported=!!d.supported;elevationCandidateId=d.defaultId;
  const box=el('div',undefined,parent,'presentation-story-option presentation-elevation-option');box.id='presentationElevationOptionBox';
  const label=el('label',undefined,box);const input=el('input',undefined,label);input.type='checkbox';input.id='presentationElevationOption';input.checked=false;input.disabled=!supported;
  el('span',tx('Incluir alzado/fachada narrativa','Include narrative elevation/façade','包含叙事立面'),label);
  const text=!supported?tx(`No disponible: ${d.message}`,`Unavailable: ${d.reason}`,`不可用：${d.reason}`)
   :tx('Opcional: tras la vista general, la cámara se alinea con una fachada del mismo modelo y abre una perspectiva exterior. Fachada visual · derivada del modelo · no es alzado de ejecución.','Optional: after the overview, the camera faces one façade of the same model and opens an exterior perspective. Visual façade · derived from the model · not a construction elevation.','可选：总览后，相机对准同一模型的一个立面并展开外部透视。可视立面 · 源自模型 · 非施工立面图。')
    +(d.partial?' '+tx('Se usan sólo las fachadas derivables del modelo.','Only façades derivable from the model are used.','仅使用可从模型推导的立面。'):'');
  const hint=el('p',text,box,'presentation-story-hint');hint.id='presentationElevationHint';input.setAttribute('aria-describedby',hint.id);
  if(!supported){input.onchange=null;return;}
  const details=el('div',undefined,box,'presentation-elevation-details');details.id='presentationElevationDetails';details.hidden=true;
  const pickLabel=el('label',undefined,details,'presentation-elevation-pick');el('span',tx('Fachada','Façade','立面'),pickLabel);
  const pick=el('select',undefined,pickLabel);pick.id='presentationElevationFacade';
  for(const c of d.candidates){const op=el('option',c.label+(c.id===d.defaultId?' · '+tx('selección automática','automatic selection','自动选择'):''),pick);op.value=c.id;op.selected=c.id===d.defaultId;}
  pick.onchange=()=>{elevationCandidateId=d.candidates.some(c=>c.id===pick.value)?pick.value:d.defaultId;};
  const solarUi=window.FloorPlanSolarUI,solarNow=solarUi?.result,solarOk=solarNow?.status==='available-orientative';
  const solarLabel=el('label',undefined,details);const solar=el('input',undefined,solarLabel);solar.type='checkbox';solar.id='presentationElevationSolar';solar.checked=false;solar.disabled=!solarOk;
  el('span',tx('Usar solar orientativo actual','Use the current indicative solar','使用当前日照示意'),solarLabel);
  const solarHint=el('p',solarOk?tx(`${solarUi.localDate} · ${solarUi.localTime}. Solar orientativo · no es estudio de soleamiento, certificación ni verificación normativa.`,`${solarUi.localDate} · ${solarUi.localTime}. Indicative solar · not a sunlight study, certification or regulatory verification.`,`${solarUi.localDate} · ${solarUi.localTime}。日照示意 · 不构成日照研究、认证或法规验证。`)
   :tx('No disponible: configura el norte, la ubicación y la hora en «Orientación y solar». La fachada no lo necesita.','Unavailable: set north, location and time in «Orientation and solar». The façade does not need it.','不可用：请在“朝向与日照”中设置北向、位置和时间。立面不依赖它。'),details,'presentation-story-hint');
  solarHint.id='presentationElevationSolarHint';solar.setAttribute('aria-describedby',solarHint.id);
  solar.onchange=()=>{elevationSolarChosen=solar.checked&&solarOk;};
  input.onchange=()=>{elevationChosen=input.checked;details.hidden=!input.checked;};
 }
 const elevationCandidate=()=>elevationDescriptor?.candidates.find(c=>c.id===(frozenTemplate?frozenTemplate.facade:elevationCandidateId))||elevationDescriptor?.candidates.find(c=>c.id===elevationDescriptor.defaultId)||null;
 const elevationAt=stop=>!!stop&&stop.kind==='overview'&&!!elevationDescriptor?.supported&&!!elevationCandidate();
 // FT3D-5: one choice of three. Compact is available whenever a level can be read; the spatial breakdown needs two valid
 // levels and says so; a partial reading names the levels it leaves out.
 function axonOption(parent,levels){
  axonMode='off';axonDescriptor=null;axonLevelNames=new Map(levels.map(l=>[l.levelId??null,l.name||'']));
  const A=window.FloorPlanPresentationAxon;if(!A||!window.FloorPlanPresentationStory)return;
  axonDescriptor=A.derive({levels:levels.map((l,i)=>({levelId:l.levelId??null,order:Number.isFinite(l.order)?l.order:i,project:l.project,geometry:l.geometry,offsetMm:l.offsetMm||{x:0,y:0},elevationMm:l.elevationMm||0}))});
  const d=axonDescriptor,box=el('fieldset',undefined,parent,'presentation-story-option presentation-axon-option');box.id='presentationAxonOptionBox';
  el('legend',tx('Lectura del edificio','Reading of the building','建筑解读'),box);
  const name='presentationAxonMode',hintId='presentationAxonHint';
  const choice=(value,id,es,en,zh,disabled)=>{const label=el('label',undefined,box,'presentation-axon-choice');const input=el('input',undefined,label);input.type='radio';input.name=name;input.value=value;input.id=id;input.checked=value==='off';input.disabled=!!disabled;
   input.setAttribute('aria-describedby',hintId);el('span',tx(es,en,zh),label);input.onchange=()=>{if(input.checked)axonMode=value;};return input;};
  choice('off','presentationAxonOff','Sin axonometría','No axonometric view','不使用轴测图',false);
  choice('compact','presentationAxonCompact','Vista axonométrica','Axonometric view','轴测图',!d.supported);
  choice('exploded','presentationAxonExploded','Despiece por plantas','Breakdown by levels','分层拆解',!d.supported||!d.variants.exploded.supported);
  const omitted=d.excluded.map(x=>axonLevelNames.get(x.levelId)||String(x.levelId??'')).filter(Boolean);
  const parts=[];
  if(!d.supported)parts.push(tx(`No disponible: ${d.message||d.reason}`,`Unavailable: ${d.reason}`,`不可用：${d.reason}`));
  else{
   parts.push(tx('Opcional: tras la vista general, una lectura axonométrica del mismo modelo. Despiece espacial · separación visual: no es una secuencia constructiva ni una cota.','Optional: after the overview, an axonometric reading of the same model. Spatial breakdown · visual separation: not a construction sequence or a dimension.','可选：总览后，对同一模型进行轴测解读。空间拆解 · 视觉间距：不代表施工顺序或尺寸。'));
   if(!d.variants.exploded.supported)parts.push(d.variants.exploded.reason==='single-level'?tx('El despiece necesita al menos dos plantas.','The breakdown needs at least two levels.','拆解至少需要两个楼层。'):tx('El despiece necesita al menos dos plantas con muros y contorno válidos.','The breakdown needs at least two levels with valid walls and outline.','拆解至少需要两个具有有效墙体和轮廓的楼层。'));
   if(d.partial)parts.push(tx(`Lectura parcial: se omiten ${omitted.join(', ')||d.excluded.length+' planta(s)'} porque no tienen muros y contorno válidos.`,`Partial reading: ${omitted.join(', ')||d.excluded.length+' level(s)'} left out (no valid walls and outline).`,`部分解读：已省略 ${omitted.join('、')||d.excluded.length+' 个楼层'}（无有效墙体和轮廓）。`));
  }
  const hint=el('p',parts.join(' '),box,'presentation-story-hint');hint.id=hintId;
  if(d.partial)hint.classList.add('presentation-axon-partial');
 }
 function livingDrawingOption(parent){
  livingChosen=false;ambienceChosen=false;
  if(!window.FloorPlanLivingDrawingRenderer)return;
  const box=el('div',undefined,parent,'presentation-story-option presentation-living-option');box.id='presentationLivingOptionBox';
  const label=el('label',undefined,box);const input=el('input',undefined,label);input.type='checkbox';input.id='presentationLivingDrawing';input.checked=false;
  el('span',tx('Dibujo vivo · lámina a grafito (experimental)','Living drawing · graphite sheet (experimental)','活绘 · 石墨图纸（实验）'),label);
  const hint=el('p',tx('Opcional: la vivienda empieza como un dibujo arquitectónico a grafito del mismo modelo y cobra vida estancia a estancia con sus propios materiales. No cambia el proyecto.','Optional: the home starts as a graphite architectural drawing of the same model and comes to life room by room with its own materials. The project does not change.','可选：住宅以同一模型的石墨建筑图开始，并逐个房间以其自身材质鲜活呈现。项目不变。'),box,'presentation-story-hint');
  hint.id='presentationLivingHint';input.setAttribute('aria-describedby',hint.id);
  // D3: an optional catalogue ambience, only inside the living drawing, off by default and kept apart from the project.
  const aLabel=el('label',undefined,box,'presentation-living-ambience');const amb=el('input',undefined,aLabel);amb.type='checkbox';amb.id='presentationLivingAmbience';amb.checked=false;amb.disabled=true;
  el('span',tx('Ambientación sugerida del catálogo (opcional)','Suggested catalogue ambience (optional)','目录建议氛围（可选）'),aLabel);
  const aHint=el('p',tx('Solo durante el dibujo vivo: los suelos sin acabado de catálogo se muestran con un acabado sugerido, rotulado «Ambientación sugerida · no forma parte del proyecto». No se guarda en el proyecto y se retira al terminar.','Only during the living drawing: floors without a catalogue finish show a suggested one, labelled «Suggested ambience · not part of the project». It is not saved in the project and is removed at the end.','仅在活绘期间：没有目录饰面的地面显示建议饰面，并标注「建议氛围 · 不属于项目」。不保存到项目，结束时移除。'),box,'presentation-story-hint');
  aHint.id='presentationLivingAmbienceHint';amb.setAttribute('aria-describedby',aHint.id);
  input.onchange=()=>{livingChosen=input.checked;amb.disabled=!input.checked;if(!input.checked){amb.checked=false;ambienceChosen=false;}};
  amb.onchange=()=>{ambienceChosen=amb.checked&&input.checked;};
 }
 function endLivingDrawing(){livingEnabled=false;ambienceEnabled=false;window.View3D?.presentationAmbienceEnd?.();window.View3D?.presentationLivingDrawingEnd?.();}
 // The rooms of the living drawing: the presentation's chosen rooms of this overview's level, in the dialog's order.
 function livingRooms(stopIndex){const s=plan?.stops[stopIndex];if(!s)return [];return plan.stops.filter(x=>x.kind==='room'&&(x.levelId??null)===(s.levelId??null)).map(x=>x.roomId);}
 function livingView(stopIndex){const s=plan.stops[stopIndex],levelId=s.levelId??null,project=levelProject(levelId)||app.project;
  const geometry=isBuildingPlan()?building()?.presentationSources()?.levels.find(l=>l.levelId===levelId)?.geometry||app.geometry:app.geometry;
  // the chosen rooms chained by proximity from the first one, so the camera always travels to a neighbouring room
  const chosen=livingRooms(stopIndex),centre=id=>{const r=geometry.rooms.find(x=>x.id===id);if(!r)return null;const xs=r.poly.map(p=>p[0]),ys=r.poly.map(p=>p[1]);return [(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2];};
  // it opens on the heart of the home (the living room) when it is among the chosen rooms
  const order=[],left=chosen.filter(id=>centre(id)),heart=left.findIndex(id=>{const r=geometry.rooms.find(x=>x.id===id);return FloorPlanLivingDrawing.classify(r,FloorPlanLivingDrawing.objectsIn(project,r))==='living';});
  if(heart>0)left.unshift(left.splice(heart,1)[0]);if(left.length)order.push(left.shift());
  while(left.length){const c=centre(order[order.length-1]);left.sort((a,b)=>Math.hypot(...centre(a).map((v,k)=>v-c[k]))-Math.hypot(...centre(b).map((v,k)=>v-c[k])));order.push(left.shift());}
  const ambience=ambienceEnabled?FloorPlanLivingDrawing.ambience(project,geometry,window.FloorPlanSurfaces?.entries||[],{rooms:chosen}):null;
  return {timeline:FloorPlanLivingDrawing.timeline(project,geometry,{order:order.length?order:null,reduced:reducedMotion()}),reduced:reducedMotion(),ambience};}
 const livingAt=stop=>!!stop&&stop.kind==='overview'&&livingEnabled;
 const axonKind=()=>frozenTemplate?(frozenTemplate.buildingReading==='exploded-levels'?'exploded-levels-open':frozenTemplate.buildingReading==='axon'?'axon-open':null):axonMode==='exploded'?'exploded-levels-open':axonMode==='compact'?'axon-open':null;
 const axonAt=stop=>{if(!stop||stop.kind!=='overview'||!axonDescriptor?.supported)return false;if(axonMode==='exploded'&&!axonDescriptor.variants.exploded.supported)return false;
  return !isBuildingPlan()||axonDescriptor.levels.some(l=>l.levelId===stop.levelId);};
 const axonView=kind=>({descriptor:axonDescriptor,variant:kind==='exploded-levels-open'?'vertical-levels':'compact-building',activeLevelId:activeLevelId()??null});
 // The project of a level shown in the presentation (the minimap draws the chosen façade walls of that level).
 function levelProject(levelId){if(!isBuildingPlan())return app.project;return building()?.presentationSources()?.levels.find(l=>l.levelId===levelId)?.project||null;}
 const elevationView=()=>({candidate:elevationCandidate(),envelope:elevationDescriptor.envelope,solar:elevationSolar?.result||null});
 // ── FT3D-2 story player ──────────────────────────────────────────────────────────────────────────────────────────
 // One player for every narrative: a story is a list of scenes (narratives of FloorPlanPresentationStory) played as a
 // single progress P (FloorPlanPresentationStory.sequence). The chapter of 1a («Empezar desde el plano») and the descent
 // of 1b («Entrar en ‹estancia›») are stories of one scene; «Ver la historia completa» chains them for every level, in
 // the order and with the rooms chosen in the dialog. Scene: {kind, stop: stop index it is built for, from: stop index it
 // starts from (descent)}. Entering a scene ends the previous narrative and begins the next on the same scene graph.
 function storyControls(){
  if(storyUi)return storyUi;
  const panel=el('div',undefined,null,'presentation-story');panel.id='presentationStory';panel.setAttribute('role','group');panel.hidden=true;dock.append(panel); // last in the bar, anchored to the bottom: the navigation hiding while it plays never moves it
  const counter=el('p',undefined,panel,'presentation-story-counter');counter.id='presentationStoryCounter';counter.hidden=true;
  const caption=el('p',undefined,panel,'presentation-story-caption');caption.id='presentationStoryCaption';caption.setAttribute('aria-live','polite');
  const slider=el('input',undefined,panel,'presentation-story-slider');slider.type='range';slider.min='0';slider.max='100';slider.step='1';slider.id='presentationStorySlider';
  slider.oninput=()=>{if(!story)return;const P=Number(slider.value)/(story.scenes.length>1?1000:100);pauseStory();seekStory(P);};
  // Transport: always the same three slots (previous · play/pause · next), so the play button never moves.
  const row=el('div',undefined,panel,'presentation-story-actions');
  // Single scene: back to its start (the plan, or the overview for a descent, which then hands over to that stop).
  // Several scenes: the start of this scene, or of the previous one when already there.
  const planButton=button('',row,()=>{const run=story;if(!run)return;const target=run.scenes.length>1?previousStart(run):0;
   if(run.guided){seekStory(target);return;}
   playStory(target).then(done=>{if(done&&run===story&&target<=0&&(run.scenes[0].kind==='room-descent'||(run.scenes.length===1&&['section-open','elevation-open',...AXON_KINDS].includes(run.scenes[0].kind))))finishStory(0);});});planButton.id='presentationStoryPlan';
  const play=button('',row,()=>{if(story?.playing)pauseStory();else if(story?.P>=1)finishStory();
   else if(story?.guided)playStory(nextStart(story));
   // Reduced motion with a section or a façade: one explicit step at a time (the open section; the frontal façade, then
   // its exterior perspective), so each state is seen before going on.
   else if(reducedMotion()&&hasHeldScene(story)){const run=story,single=run.scenes.length===1,hold=nextHold(run);if(single&&hold===null)finishStory();else playStory(hold!==null?run.seq.at(run.i,hold):nextStart(run));}
   else{const run=story;playStory(1).then(done=>{if(done&&!endsInVisit(run)&&!heroHold())finishStory();});}});play.id='presentationStoryPlay';play.classList.add('primary');
  const nextButton=button('',row,()=>{const run=story;if(!run)return;if(run.guided)seekStory(nextStart(run));else playStory(nextStart(run));});nextButton.id='presentationStoryNext';nextButton.hidden=true;
  // Section → Spatial Visit V1: on arrival, hand over to «Recorrer» at the same pose, or go back to the section.
  // Arrival actions get their own row under the transport, so they never reflow it.
  // Above the transport row, and reserved (empty, invisible) from the start of any story that ends in a visit: the bar
  // keeps its height when the buttons appear, so neither ◀ ▶ ▷ nor the slider and the caption move at the arrival.
  const arrival=el('div',undefined,null,'presentation-story-arrival');arrival.id='presentationStoryArrival';arrival.hidden=true;panel.insertBefore(arrival,row);
  const ghost=el('span',undefined,arrival,'btn presentation-story-arrival-ghost');ghost.setAttribute('aria-hidden','true');ghost.textContent='\u00a0';
  const visitWalk=button('',arrival,()=>walkFromVisit());visitWalk.id='presentationVisitWalk';visitWalk.hidden=true;visitWalk.classList.add('primary');
  const visitSection=button('',arrival,()=>backToSection());visitSection.id='presentationVisitSection';visitSection.hidden=true;
  const replay=button('',scenesGroup,()=>{openStory(epoch,[{kind:'plan-reveal',stop:index}],{from:1,to:0});});replay.id='presentationStoryReplay';replay.hidden=true;
  const enter=button('',scenesGroup,()=>{const to=nextRoomIndex();if(to!==null)openStory(epoch,[{kind:'room-descent',stop:to,from:index}],{from:0,to:1});});enter.id='presentationStoryEnter';enter.hidden=true;
  // With reduced motion the story waits at its start, as the 1a chapter: scene buttons and «Reproducir historia» jump.
  const full=button('',scenesGroup,()=>{const scenes=fullStory();if(scenes.length>(frozenTemplate?0:1))openStory(epoch,scenes,{from:0,to:reducedMotion()?null:1});});full.id='presentationStoryFull';full.hidden=true;
  // FT3D-3: only when the section was chosen, so a presentation without it keeps exactly its tools.
  let section=null;if(sectionEnabled){section=button('',scenesGroup,()=>{if(sectionAt(plan?.stops[index]))openStory(epoch,[{kind:'section-open',stop:index}],{from:0,to:reducedMotion()?null:1});});section.id='presentationSectionPlay';section.hidden=true;}
  // FT3D-4: likewise only when the façade was chosen; it plays the façade scene on the same player.
  let elevation=null;if(elevationEnabled){elevation=button('',scenesGroup,()=>{if(elevationAt(plan?.stops[index]))openStory(epoch,[{kind:'elevation-open',stop:index}],{from:0,to:reducedMotion()?null:1});});elevation.id='presentationElevationPlay';elevation.hidden=true;}
  // FT3D-5: likewise only when a reading of the building was chosen; the same scene the whole story inserts.
  let axon=null;if(axonEnabled){axon=button('',scenesGroup,()=>{const kind=axonKind();if(kind&&axonAt(plan?.stops[index]))openStory(epoch,[{kind,stop:index}],{from:0,to:reducedMotion()?null:1});});axon.id='presentationAxonPlay';axon.hidden=true;}
  // Hybrid V2: replay «Dibujo vivo» from an overview of the presentation.
  let living=null;if(livingEnabled){living=button('',scenesGroup,()=>{if(livingAt(plan?.stops[index]))openStory(epoch,[{kind:'living-drawing',stop:index}],{from:0,to:reducedMotion()?null:1});});living.id='presentationLivingPlay';living.hidden=true;scenesGroup.prepend(living);}
  // While the story plays the body keeps only this line: the stops and tools come back on pause, in the same place.
  const hint=el('p',undefined,null,'presentation-playing-hint');hint.id='presentationPlayingHint';notes.prepend(hint);
  [panel,counter,caption,slider,planButton,play,nextButton,replay,enter,full,section,elevation,axon,visitWalk,visitSection,living,hint].forEach(quiet);
  storyUi={panel,counter,caption,slider,planButton,play,nextButton,replay,enter,full,section,elevation,axon,visitWalk,visitSection,arrival,living,hint};return storyUi;
 }
 // FT3D-1b: the room after an overview on the same level, the one «Siguiente →» would go to.
 function nextRoomIndex(){const a=plan?.stops[index],b=plan?.stops[index+1];return a?.kind==='overview'&&b?.kind==='room'&&b.levelId===a.levelId?index+1:null;}
 // FT3D-2: the whole presentation as one story — for each level, its plan rising to its overview, then the descent into
 // its first chosen room. Derived from the presentation plan, so the dialog's order and selection edit it.
 function fullStory(){if(frozenTemplate)return templateMaterialized.scenes.map(sc=>({...sc}));const scenes=[];let facade=false,building=false,visited=false;plan?.stops.forEach((s,i)=>{if(s.kind!=='overview')return;scenes.push({kind:'plan-reveal',stop:i});if(sectionEnabled&&sectionAt(s))scenes.push({kind:'section-open',stop:i});
  // FT3D-4: the façade belongs to the whole building, so it is read once, at the first overview that can show it.
  if(elevationEnabled&&!facade&&elevationAt(s)){scenes.push({kind:'elevation-open',stop:i});facade=true;}
  // FT3D-5: the reading of the building is global too: once, at the first overview of a level it includes.
  if(axonEnabled&&!building&&axonAt(s)){scenes.push({kind:axonKind(),stop:i});building=true;}const r=plan.stops[i+1];
  // Section → Spatial Visit V1: after this level's section, the first chosen room of the level with a validated
  // interior route is entered (instead of the descent). No such room: the descent, honestly, and the reason is kept.
  if(visitEnabled&&!visited&&sectionEnabled&&sectionAt(s)){let j=-1,why=null;for(let k=i+1;k<plan.stops.length&&plan.stops[k].kind==='room'&&plan.stops[k].levelId===s.levelId;k++){const v=View3D.presentationVisitPlan(plan.stops[k].roomId);if(v.ok){j=k;break;}why=why||v.reason;}
   if(j>=0){scenes.push({kind:'room-visit',stop:j,from:i});visited=true;return;}visitFallback=why||tx('No hay estancias elegidas en esta planta.','No rooms chosen on this level.','此楼层未选择房间。');}
  if(r?.kind==='room'&&r.levelId===s.levelId)scenes.push({kind:'room-descent',stop:i+1,from:i});});return scenes;}
 const sceneEnd=sc=>sc.stop,sceneHome=sc=>sc.kind==='room-descent'||sc.kind==='room-visit'?sc.from:sc.stop;
 function previousStart(run){const here=run.seq.at(run.i,0);return run.P-here>.004?here:run.seq.at(Math.max(0,run.i-1),0);}
 // Reduced motion lands on the open section (its held state) instead of its untouched start (FT3D-3 §10).
 const sectionHold=()=>FloorPlanPresentationStory.SECTION_OPEN.reducedHold;
 // FT3D-4: reduced motion shows the façade in discrete states: frontal, then exterior perspective, then the overview.
 const elevationHolds=()=>{const o=FloorPlanPresentationStory.ELEVATION_OPEN;return [o.reducedFront,o.reducedPersp];};
 // FT3D-5: axon holds on the compact reading; the breakdown on the compact reading, then on the separated levels.
 const axonHolds=kind=>{const S=FloorPlanPresentationStory;return kind==='axon-open'?[S.AXON_OPEN.reducedHold]:[S.EXPLODED_LEVELS_OPEN.reducedCompact,S.EXPLODED_LEVELS_OPEN.reducedExploded];};
 // Hybrid V2: reduced motion steps the living drawing room by room (each room complete), never one jump to the end.
 const livingHolds=()=>(View3D.presentationStoryInfo?.living?.ends||[]).filter(v=>v>0&&v<1);
 const holdsOf=kind=>kind==='section-open'?[sectionHold()]:kind==='elevation-open'?elevationHolds():isAxonKind(kind)?axonHolds(kind):kind==='living-drawing'?livingHolds():[];
 function nextStart(run){if(run.i+1>=run.scenes.length)return 1;const k=run.scenes[run.i+1].kind;return run.seq.at(run.i+1,reducedMotion()&&holdsOf(k).length?holdsOf(k)[0]:0);}
 // The next held state of the current scene after its local p (null when none is left).
 function nextHold(run){const h=holdsOf(run.scenes[run.i]?.kind).find(v=>v>run.p+1e-6);return h===undefined?null:h;}
 // A story with a scene that has reduced-motion holds (section, façade, axonometric reading, breakdown).
 const hasHeldScene=run=>run.scenes.some(sc=>holdsOf(sc.kind).length>0);
 // ── Section → Spatial Visit V1: hand-over to «Recorrer» (S5) and the way back (S6) ─────────────────────────────
 // While walking, the presentation card steps aside for a small bar: where you are, back to the presentation (the room
 // stop) and back to the section. The walk itself (collisions, doors, controls) is Rubik's, unchanged.
 let walking=null;
 const walkBar=el('div',undefined,overlay,'presentation-walkbar');walkBar.id='presentationWalkBar';walkBar.hidden=true;walkBar.setAttribute('role','group');
 const walkLabel=el('p','',walkBar,'presentation-walkbar-label');walkLabel.setAttribute('aria-live','polite');
 const walkBack=button('',walkBar,()=>leaveWalk('stop'));walkBack.id='presentationWalkBack';
 const walkSection=button('',walkBar,()=>leaveWalk('section'));walkSection.id='presentationWalkSection';
 function walkFromVisit(){
  const run=story,sc=run?.scenes[run.i];if(!sc||sc.kind!=='room-visit'||run.P<1)return;
  const target=sc.stop,home=sc.from;pauseStory();
  const r=window.View3D?.presentationWalkFrom?.();if(!r?.ok)return;
  story=null;drawStory();index=target;walking={stop:target,home};overlay.dataset.walking='true';
  const t=plan.stops[target];walkLabel.textContent=tx(`Recorrer · ${roomName(t.roomId,t.levelId)}`,`Walk · ${roomName(t.roomId,t.levelId)}`,`漫游 · ${roomName(t.roomId,t.levelId)}`);
  walkBack.textContent=tx('Volver a la presentación','Back to the presentation','返回展示');walkSection.textContent=tx('Volver a la sección','Back to the section','回到剖面');
  walkBar.hidden=false;draw();walkBack.focus({preventScroll:true});
 }
 async function leaveWalk(to){
  if(!walking)return;const w=walking;walking=null;walkBar.hidden=true;delete overlay.dataset.walking;
  window.View3D?.presentationWalkEnd?.();
  if(to==='section'){index=w.home;await go(w.home);backToSection();}else{await go(w.stop);}
 }
 // Back to the start of the section of this story (the overview the section starts from), held there.
 function backToSection(){
  const run=story;
  if(run){const i=run.scenes.findIndex(sc=>sc.kind==='section-open');if(i>=0){pauseStory();seekStory(run.seq.at(i,0));return;}}
  if(plan?.stops[index]?.kind!=='overview')return;
  const scenes=fullStory(),i=scenes.findIndex(sc=>sc.kind==='section-open');if(i<0)return;
  const seq=FloorPlanPresentationStory.sequence(scenes.map(sc=>FloorPlanPresentationStory.SCENE_MS[sc.kind]));openStory(epoch,scenes,{from:seq.at(i,0),to:null});
 }
 function storyTitle(){
  const sc=story?.scenes[story.i];if(!sc||!plan)return;
  // «Dibujo vivo» travels through the rooms from the overview: its header names the scene, the caption the room.
  // Section, façade and axonometry leave the overview too: the header names the view on screen, not the stop behind it.
  const scene={'living-drawing':['Dibujo vivo','Living drawing','活绘'],'section-open':['Sección visual','Visual section','可视剖面'],'elevation-open':['Fachada visual','Visual façade','可视立面'],'axon-open':['Axonometría','Axonometric view','轴测图']}[sc.kind];
  if(scene&&(sc.kind==='living-drawing'||story.p>0)){const text=tx(...scene);title.textContent=text;title.title=text;return;}
  const t=(sc.kind==='room-descent'||sc.kind==='room-visit')&&story.p>0?plan.stops[sc.stop]:plan.stops[sceneHome(sc)];if(!t)return;
  const text=t.kind==='room'?roomName(t.roomId,t.levelId):tx('Vista general','Overview','总览');title.textContent=text;title.title=text;
 }
 function drawStory(){
  if(!storyUi)return;
  const u=storyUi,on=!!story;
  // A guided story owns its transport. Keep a view selector only when
  // there is a second room to switch to. No competing 1/2 and 1/3 counters.
  controls.classList.toggle('guided-single',!!story?.guided&&plan.stops.length===2);
  controls.classList.toggle('guided-rooms',!!story?.guided&&plan.stops.length>2);
  u.panel.classList.toggle('guided-home',!!story?.guided);
  u.replay.textContent=tx('Volver al plano','Back to the plan','回到平面图');
  u.replay.hidden=!storyEnabled||on||!plan||plan.stops[index]?.kind!=='overview';
  u.replay.disabled=batchActive||overlay.dataset.moving==='true'||window.View3D?.presentationRouteInfo?.status==='running';
  const nextRoom=nextRoomIndex();
  u.enter.hidden=u.replay.hidden||nextRoom===null;u.enter.disabled=u.replay.disabled;
  if(frozenTemplate)u.enter.hidden=!templateDecision('room-tour')||on||!plan||plan.stops[index]?.kind!=='overview'||nextRoom===null;
  if(nextRoom!==null)u.enter.textContent=tx(`Entrar en ${roomName(plan.stops[nextRoom].roomId,plan.stops[nextRoom].levelId)}`,`Enter ${roomName(plan.stops[nextRoom].roomId,plan.stops[nextRoom].levelId)}`,`进入 ${roomName(plan.stops[nextRoom].roomId,plan.stops[nextRoom].levelId)}`);
  {const sc=story?.scenes[story.i],arrived=sc?.kind==='room-visit'&&story.P>=1&&!story.playing;
   u.visitWalk.hidden=!arrived;u.visitSection.hidden=!(sc?.kind==='room-visit'&&!story.playing&&story.P>0);
   if(arrived)u.visitWalk.textContent=tx('Explorar desde aquí','Explore from here','从这里漫游');
   u.visitSection.textContent=tx('Volver a la sección','Back to the section','回到剖面');}
  u.full.textContent=tx('Ver la historia completa','Play the whole story','播放完整故事');u.full.hidden=u.replay.hidden||fullStory().length<2;u.full.disabled=u.replay.disabled;
  if(frozenTemplate)u.full.hidden=on||!plan||plan.stops[index]?.kind!=='overview'||!fullStory().length;
  if(u.section){u.section.textContent=tx('Ver sección dinámica','See dynamic section','查看动态剖面');u.section.hidden=!sectionEnabled||on||!plan||!sectionAt(plan.stops[index]);u.section.disabled=batchActive||overlay.dataset.moving==='true'||window.View3D?.presentationRouteInfo?.status==='running';}
  if(u.elevation){u.elevation.textContent=tx('Ver fachada','See the façade','查看立面');u.elevation.hidden=!elevationEnabled||on||!plan||!elevationAt(plan.stops[index]);u.elevation.disabled=batchActive||overlay.dataset.moving==='true'||window.View3D?.presentationRouteInfo?.status==='running';}
  if(u.axon){const kind=axonKind();u.axon.textContent=kind==='exploded-levels-open'?tx('Ver despiece','See the breakdown','查看拆解'):tx('Ver axonometría','See the axonometric view','查看轴测图');
   u.axon.hidden=!axonEnabled||on||!plan||!axonAt(plan.stops[index]);u.axon.disabled=batchActive||overlay.dataset.moving==='true'||window.View3D?.presentationRouteInfo?.status==='running';}
  if(u.living){u.living.textContent=tx('Ver dibujo vivo','See the living drawing','观看活绘');u.living.hidden=!livingEnabled||on||!plan||!livingAt(plan.stops[index]);u.living.disabled=batchActive||overlay.dataset.moving==='true'||window.View3D?.presentationRouteInfo?.status==='running';}
  u.panel.hidden=!on;if(!on){if('story' in overlay.dataset)delete overlay.dataset.story;return;}
  const multi=story.scenes.length>1,sc=story.scenes[story.i],p=story.p;
  // One explicit UI state for the whole card (index.html styles it): playing shows only the player; paused and the end
  // bring the stops and tools back in the body, below the player, without moving it.
  const ui=story.playing?'playing':story.P>=1?'end':'paused';if(overlay.dataset.story!==ui)overlay.dataset.story=ui;
  u.hint.textContent=tx('Pausa la historia para ver las vistas y las herramientas.','Pause the story to see the views and tools.','暂停故事以查看视图和工具。');
  {const empty=u.visitWalk.hidden&&u.visitSection.hidden,reserve=story.scenes.some(x=>x.kind==='room-visit');u.arrival.hidden=empty&&!reserve;u.arrival.classList.toggle('is-reserved',empty&&reserve);}
  // The header names what is on screen: the room once a descent or a visit has entered it (it used to keep saying
  // «Vista general» inside the room).
  storyTitle();
  u.counter.hidden=!multi;u.nextButton.hidden=!multi;
  if(multi){const lvl=isBuildingPlan()?` · ${plan.stops[sc.stop].levelName}`:'';u.counter.textContent=tx(`Historia · escena ${story.i+1} de ${story.scenes.length}${lvl}`,`Story · scene ${story.i+1} of ${story.scenes.length}${lvl}`,`故事 · 第 ${story.i+1} / ${story.scenes.length} 幕${lvl}`);}
  let caption;
  if(sc.kind==='living-drawing'){const info=View3D.presentationStoryInfo,lv=info?.living,phase=info?.phase,rooms=lv?.rooms||[],ri=lv?.roomIndex??-1,lvl=plan.stops[sc.stop]?.levelId;
   const here=ri>=0?roomName(rooms[ri],lvl):'',next=ri>=0&&rooms[ri+1]?roomName(rooms[ri+1],lvl):'';
   const amb=View3D.presentationAmbienceInfo?.active;
   caption=p<=0?tx('La vivienda, dibujada a grafito','The home, drawn in graphite','以石墨绘制的住宅'):p>=1?(amb?tx('La vivienda, viva','The home, alive','鲜活的住宅'):tx('La vivienda, viva — materiales del proyecto','The home, alive — the project\'s own materials','鲜活的住宅 — 项目自身材质'))
    :phase==='intro'?tx('Un dibujo arquitectónico del mismo modelo','An architectural drawing of the same model','同一模型的建筑图'):phase==='leaving'&&next?tx(`${here} cobra vida · hacia ${next}`,`${here} comes to life · towards ${next}`,`${here} 渐显 · 前往 ${next}`):tx(`${here} cobra vida`,`${here} comes to life`,`${here} 渐显`);
   if(amb&&p>0)caption+=' — '+tx('Ambientación sugerida · no forma parte del proyecto','Suggested ambience · not part of the project','建议氛围 · 不属于项目');
   if(!multi){u.panel.setAttribute('aria-label',tx('Dibujo vivo','Living drawing','活绘'));u.slider.setAttribute('aria-label',tx('Del dibujo (0) a la vivienda viva (100)','From the drawing (0) to the living home (100)','从图纸 (0) 到鲜活住宅 (100)'));
    u.planButton.textContent=tx('Volver al dibujo','Back to the drawing','回到图纸');u.planButton.disabled=story.playing||p<=0;
    u.play.textContent=story.playing?tx('Pausa','Pause','暂停'):p>=1?tx('Continuar presentación','Continue presentation','继续展示'):p<=0?tx('Ver dibujo vivo','See the living drawing','观看活绘'):tx('Seguir','Resume','继续');}}
  else if(sc.kind==='section-open'){const phase=View3D.presentationStoryInfo?.phase,base=tx('Sección visual · derivada del modelo · no es plano de ejecución','Visual section · derived from the model · not a construction drawing','可视剖面 · 源自模型 · 非施工图');
   caption=p<=0?tx('Vista general 3D','3D overview','3D 总览'):(phase==='cut'?tx('El corte entra en el mismo modelo','The cut enters the same model','剖切进入同一模型'):phase==='front'?tx('Sección frontal','Front section','正面剖面'):phase==='open'?tx('Abrimos perspectiva para leer los espacios detrás del corte','We open the perspective to read the spaces behind the cut','打开透视以查看剖切后的空间'):tx('Vista general seccionada','Sectioned overview','剖切总览'))+' — '+base;
   if(!multi){u.panel.setAttribute('aria-label',tx('Sección dinámica','Dynamic section','动态剖面'));u.slider.setAttribute('aria-label',tx('De la vista general (0) a la sección abierta (100)','From the overview (0) to the open section (100)','从总览 (0) 到剖面 (100)'));
    u.planButton.textContent=tx('Volver a la vista general','Back to the overview','回到总览');u.planButton.disabled=story.playing||p<=0;
    u.play.textContent=story.playing?tx('Pausa','Pause','暂停'):p>=1||(reducedMotion()&&p>=sectionHold())?tx('Continuar presentación','Continue presentation','继续展示'):tx('Ver sección','See the section','查看剖面');}}
  else if(sc.kind==='elevation-open'){const info=View3D.presentationStoryInfo,phase=p<=0||p>=1?'overview':info?.phase,c=elevationCandidate();
   const base=tx('Fachada visual · derivada del modelo · no es alzado de ejecución','Visual façade · derived from the model · not a construction elevation','可视立面 · 源自模型 · 非施工立面图');
   const name=c?(c.cardinal?tx(`${c.label} · orientación derivada del proyecto`,`${c.label.replace('Fachada','Façade')} · orientation derived from the project`,`${c.label} · 朝向源自项目`):tx(c.label,c.label.replace('Fachada','Façade'),c.label)):'';
   const solarOn=!!info?.solar&&!!elevationSolar;
   const text=phase==='align'?tx('Nos alineamos con la fachada','Facing the façade','对准立面'):phase==='front'?tx('Fachada frontal','Frontal façade','正立面'):phase==='light'?(solarOn?tx('Luz solar orientativa sobre la fachada','Indicative sunlight on the façade','立面上的日照示意'):tx('Materiales y huecos de la fachada','Façade materials and openings','立面材质与洞口')):phase==='perspective'?tx('Abrimos la perspectiva exterior','Opening the exterior perspective','展开外部透视'):phase==='exterior'?tx('Perspectiva exterior','Exterior perspective','外部透视'):phase==='return'?tx('Volvemos a la vista general','Back to the overview','回到总览'):tx('Vista general 3D','3D overview','3D 总览');
   caption=`${text} — ${name} — ${base}`+(solarOn?' — '+tx(`Solar orientativo ${elevationSolar.localDate} ${elevationSolar.localTime} · no es estudio de soleamiento, certificación ni verificación normativa.`,`Indicative solar ${elevationSolar.localDate} ${elevationSolar.localTime} · not a sunlight study, certification or regulatory verification.`,`日照示意 ${elevationSolar.localDate} ${elevationSolar.localTime} · 不构成日照研究、认证或法规验证。`):'');
   if(!multi){u.panel.setAttribute('aria-label',tx('Fachada visual','Visual façade','可视立面'));u.slider.setAttribute('aria-label',tx('De la vista general (0) a la fachada y de vuelta (100)','From the overview (0) to the façade and back (100)','从总览 (0) 到立面再返回 (100)'));
    u.planButton.textContent=tx('Volver a la vista general','Back to the overview','回到总览');u.planButton.disabled=story.playing||p<=0;
    u.play.textContent=story.playing?tx('Pausa','Pause','暂停'):p>=1||(reducedMotion()&&nextHold(story)===null&&p>0)?tx('Continuar presentación','Continue presentation','继续展示'):tx('Ver fachada','See the façade','查看立面');}}
  else if(isAxonKind(sc.kind)){const exploded=sc.kind==='exploded-levels-open',phase=p<=0||p>=1?'overview':View3D.presentationStoryInfo?.phase;
   const base=exploded?tx('Despiece espacial · separación visual','Spatial breakdown · visual separation','空间拆解 · 视觉间距'):tx('Vista axonométrica · derivada del modelo','Axonometric view · derived from the model','轴测图 · 源自模型');
   const text=phase==='entry'?(exploded?tx('Vista axonométrica','Axonometric view','轴测图'):tx('Abrimos una lectura axonométrica del edificio','Opening an axonometric reading of the building','展开建筑的轴测解读')):phase==='axon'?tx('Vista axonométrica','Axonometric view','轴测图')
    :phase==='separate'?tx('Separamos las plantas para leer su relación espacial','Separating the levels to read how they relate in space','分开楼层以解读其空间关系'):phase==='exploded'?tx('Despiece espacial · separación visual','Spatial breakdown · visual separation','空间拆解 · 视觉间距')
    :phase==='recompose'?tx('Recomponemos el edificio','Putting the building back together','重新组合建筑'):phase==='return'?tx('Volvemos a la vista general','Back to the overview','回到总览'):tx('Vista general 3D','3D overview','3D 总览');
   caption=text===base?text:`${text} — ${base}`;
   if(!multi){u.panel.setAttribute('aria-label',exploded?tx('Despiece por plantas','Breakdown by levels','分层拆解'):tx('Vista axonométrica','Axonometric view','轴测图'));
    u.slider.setAttribute('aria-label',exploded?tx('De la vista general (0) al despiece y de vuelta (100)','From the overview (0) to the breakdown and back (100)','从总览 (0) 到拆解再返回 (100)'):tx('De la vista general (0) a la vista axonométrica y de vuelta (100)','From the overview (0) to the axonometric view and back (100)','从总览 (0) 到轴测图再返回 (100)'));
    u.planButton.textContent=tx('Volver a la vista general','Back to the overview','回到总览');u.planButton.disabled=story.playing||p<=0;
    u.play.textContent=story.playing?tx('Pausa','Pause','暂停'):p>=1||(reducedMotion()&&nextHold(story)===null&&p>0)?tx('Continuar presentación','Continue presentation','继续展示'):exploded?tx('Ver despiece','See the breakdown','查看拆解'):tx('Ver axonometría','See the axonometric view','查看轴测图');}}
  else if(sc.kind==='room-visit'){const t=plan.stops[sc.stop],name=roomName(t.roomId,t.levelId),ph=View3D.presentationStoryInfo?.state?.phase||'';
   caption=p<=0?tx('Vista general 3D','3D overview','3D 总览'):p>=1?tx(`${name} · a la altura de los ojos`,`${name} · at eye level`,`${name} · 视线高度`):ph==='approach'?tx(`Hacia ${name}`,`Towards ${name}`,`前往 ${name}`):ph==='descend'||ph==='close'?tx(`Entrando por el corte en la vivienda`,`Entering the home through the cut`,`从剖面进入住宅`):tx(`Camino real hasta ${name} · ruta validada`,`Real path to ${name} · validated route`,`前往 ${name} 的真实路线`);
   if(!multi){u.panel.setAttribute('aria-label',tx(`Visita espacial: ${name}`,`Spatial visit: ${name}`,`空间参观：${name}`));u.slider.setAttribute('aria-label',tx(`De la vista general (0) a ${name} (100)`,`From the overview (0) to ${name} (100)`,`从总览 (0) 到 ${name} (100)`));
    u.planButton.textContent=tx('Volver a la vista general','Back to the overview','回到总览');u.planButton.disabled=story.playing;
    u.play.textContent=story.playing?tx('Pausa','Pause','暂停'):p>=1?tx('Continuar presentación','Continue presentation','继续展示'):tx(`Entrar en ${name}`,`Enter ${name}`,`进入 ${name}`);}}
  else if(sc.kind==='room-descent'){const t=plan.stops[sc.stop],name=roomName(t.roomId,t.levelId);caption=p<=0?tx('Vista general 3D','3D overview','3D 总览'):p>=1?name:tx(`Bajando a ${name}`,`Going down to ${name}`,`下降到 ${name}`);
   if(!multi){u.panel.setAttribute('aria-label',tx(`Entrar en ${name}`,`Enter ${name}`,`进入 ${name}`));u.slider.setAttribute('aria-label',tx(`De la vista general (0) a ${name} (100)`,`From the overview (0) to ${name} (100)`,`从总览 (0) 到 ${name} (100)`));
    u.planButton.textContent=tx('Volver a la vista general','Back to the overview','回到总览');u.planButton.disabled=story.playing;
    u.play.textContent=story.playing?tx('Pausa','Pause','暂停'):p>=1?tx('Continuar presentación','Continue presentation','继续展示'):tx(`Entrar en ${name}`,`Enter ${name}`,`进入 ${name}`);}}
  else{const phase=p<=0?'plan':p>=1?'3d':View3D.presentationStoryInfo?.phase;
   caption=phase==='plan'?tx('Plano de la vivienda','Plan of the home','住宅平面图'):phase==='3d'?tx('Vista general 3D','3D overview','3D 总览'):phase==='walls'?tx('Los muros se levantan desde el plano','Walls rise from the plan','墙体从平面图升起'):tx('La vista se abre en 3D','The view opens in 3D','视图展开为 3D');
   if(!multi){u.panel.setAttribute('aria-label',tx('Desde el plano','From the plan','从平面图'));u.slider.setAttribute('aria-label',tx('Del plano (0) a la vista 3D (100)','From plan (0) to 3D view (100)','从平面图 (0) 到 3D 视图 (100)'));
    u.planButton.textContent=tx('Ver el plano','Show the plan','查看平面图');u.planButton.disabled=story.playing||p<=0;
    u.play.textContent=story.playing?tx('Pausa','Pause','暂停'):p>=1?tx('Continuar presentación','Continue presentation','继续展示'):tx('Ver en 3D','See in 3D','查看 3D');}}
  // An honest fallback is said, not hidden: the descent replaced the visit, and why.
  if(visitEnabled&&visitFallback&&story.scenes.some(x=>x.kind==='room-descent')&&!story.scenes.some(x=>x.kind==='room-visit'))caption+=tx(` · Visita espacial no disponible: ${visitFallback}`,` · Spatial visit unavailable: ${visitFallback}`,` · 空间参观不可用：${visitFallback}`);
  u.caption.textContent=caption;
  if(multi){u.panel.setAttribute('aria-label',tx('Historia completa','Whole story','完整故事'));u.slider.max='1000';u.slider.value=String(Math.round(story.P*1000));
   u.slider.setAttribute('aria-label',tx('Progreso de la historia, del plano a la última estancia','Story progress, from the plan to the last room','故事进度'));
   u.planButton.textContent=tx('← Escena anterior','← Previous scene','← 上一幕');u.planButton.disabled=story.playing||story.busy||story.P<=0;
   u.nextButton.textContent=tx('Escena siguiente →','Next scene →','下一幕 →');u.nextButton.disabled=story.playing||story.busy||story.P>=1;
   u.play.textContent=story.playing?tx('Pausa','Pause','暂停'):story.P>=1?tx('Continuar presentación','Continue presentation','继续展示'):story.P<=0?tx('Reproducir historia','Play the story','播放故事'):tx('Seguir','Resume','继续');}
  else{u.slider.max='100';u.slider.value=String(Math.round(p*100));}
  if(story.guided){
   const room=plan.stops[story.scenes[1].stop],name=roomName(room.roomId,room.levelId);
   const step=story.P>=1?3:story.i+1;
   u.counter.textContent=tx(`Del plano a la vivienda · ${step} de 3`,`From plan to home · ${step} of 3`,`从平面到住宅 · ${step}/3`);
   if(story.P===0)caption=tx('Plano · Distribución de las estancias','Plan · Room layout','平面图 · 房间布局');
   else if(story.i===1&&p===0)caption=tx('Maqueta · Volumen de la vivienda','Model · Shape of the home','模型 · 住宅体量');
   else if(step===3)caption=tx(`${name} · Acabados del proyecto`,`${name} · Project finishes`,`${name} · 项目饰面`);
   u.caption.textContent=caption;
   u.planButton.textContent=tx('← Anterior','← Previous','← 上一步');
   u.nextButton.textContent=tx('Saltar →','Skip →','跳过 →');
   u.play.textContent=story.playing?tx('Pausa','Pause','暂停'):step===3?tx('Explorar','Explore','探索'):step===1?tx('Ver maqueta','See model','查看模型'):tx('Entrar','Enter','进入');
   u.play.disabled=story.busy;
  }else u.play.disabled=false;
  // Narrow screens show ◀ ▷ as arrows (css/presentation-panel.css): their names stay as the tooltip.
  u.planButton.title=u.nextButton.hidden?'':u.planButton.textContent;u.nextButton.title=u.nextButton.hidden?'':u.nextButton.textContent;
  u.slider.setAttribute('aria-valuetext',`${Math.round(story.P*100)} % · ${caption}`);
  u.panel.dataset.scene=sc.kind;
  if(sc.kind==='section-open'||sc.kind==='elevation-open'||sc.kind==='room-visit'||u.panel.dataset.sectionMap)renderMinimap();
 }
 // Builds a scene on the scene graph: the card is measured as its stops show it (so its ends are the poses go() frames),
 // the previous narrative ends, the level of the scene is shown, and the narrative begins at local p.
 async function enterScene(run,i){
  const sc=run.scenes[i],levelId=plan.stops[sc.stop].levelId;
  if(activeLevelId()!==levelId){window.View3D?.presentationStoryEnd?.({keepPose:true});await showLevel(levelId);}
  if(story!==run||!active)return false;
  const saved=story;story=null;
  // Start and end poses are presentation stops: they are framed in the same region as the stops (player hidden), so
  // p = 0 / p = 1 are exactly those stops.
  index=sceneEnd(sc);draw();const region=viewRegion();
  let fromRegion=null;if(sc.kind==='room-descent'||sc.kind==='room-visit'){index=sc.from;draw();fromRegion=viewRegion();}
  index=sceneHome(sc);story=saved;story.i=i;draw();const startRegion=viewRegion();
  // Poses inside a scene (the frontal façade) play with the player in the bottom bar: framed in the band left above it.
  if(storyUi){storyUi.panel.hidden=false;if(!('story' in overlay.dataset))overlay.dataset.story='paused';}
  // The guided checkpoints must always fit the paused dock, even when arriving
  // backwards from the end or while the animated transition hides navigation.
  if(run.guided)overlay.dataset.story='paused';
  const sceneRegion=viewRegion()||region;
  const framing=run.guided?{fitPlan:true,startRegion:sceneRegion,...(sc.kind==='plan-reveal'?{region:sceneRegion}:{fromRegion:sceneRegion})}:{};
  if(run.failed?.has(i)){View3D.presentationStoryEnd?.({keepPose:true});await View3D.presentationGo(plan.stops[index],true,{region:viewRegion()});return story===run;}
  try{View3D.presentationStoryBegin(plan.stops[sc.stop],{region,startRegion,...((sc.kind==='room-descent'||sc.kind==='room-visit')&&(run.scenes.length>1||sc.kind==='room-visit')?{fromStop:plan.stops[sc.from],fromRegion}:{}),...(sc.kind==='section-open'&&sectionAxis?{sectionAxis}:{}),...(sc.kind==='elevation-open'?{elevation:elevationView(),sceneRegion}:{}),...(isAxonKind(sc.kind)?{axon:axonView(sc.kind)}:{}),...(sc.kind==='living-drawing'?{living:livingView(sc.stop)}:{}),...framing},sc.kind);}
  catch(error){if(!frozenTemplate)throw error;return templateSceneFailure(run,sc,error);}
  sc.ms=View3D.presentationStoryInfo?.info?.playMs||FloorPlanPresentationStory.SCENE_MS[sc.kind];
  return true;
 }
 // The renderer's End remains the rollback authority. A failure never silently selects another template or scene.
 function templateSceneFailure(run,sc,error){
  if(!frozenTemplate)throw error;
  window.View3D?.presentationStoryEnd?.({keepPose:true});
  const capability=sc.capability||Templates.catalog.capabilities.find(c=>c.adapterId===sc.kind)?.id;
  const target=sc.target||{levelId:plan.stops[sc.stop]?.levelId??null};
  if(!templateFailures.some(f=>f.capability===capability&&f.target?.levelId===target.levelId))templateFailures.push({capability,target,reason:'adapter-failed'});
  const result=Templates.runtimeFailure(frozenTemplate,templateFailures);(run.failed||(run.failed=new Set())).add(run.i);
  if(!templateRuntimeNote){templateRuntimeNote=el('p',undefined,notes,'presentation-warning');templateRuntimeNote.id='presentationTemplateRuntimeWarning';templateRuntimeNote.setAttribute('role','alert');}
  templateRuntimeNote.textContent=result.warnings.map(w=>FloorPlanPresentationTemplatesUI.warningText(w,templateSnapshot)).join(' ');
  if(result.action==='close'){pauseStory();toast(templateRuntimeNote.textContent,6000);setTimeout(()=>stop(),0);return false;}
  const home=plan.stops.findIndex(s=>s.kind==='overview'&&(s.levelId??null)===activeLevelId());
  if(home<0){pauseStory();toast(templateRuntimeNote.textContent,6000);setTimeout(()=>stop(),0);return false;}
  index=home;View3D.presentationGo(plan.stops[index],true,{region:viewRegion()}).catch(()=>{});
  return true;
 }
 function applyStory(run,p){if(run.failed?.has(run.i))return true;try{View3D.presentationStoryApply(p);return true;}catch(error){if(!frozenTemplate)throw error;return templateSceneFailure(run,run.scenes[run.i],error);}}
 // Applies a global progress: within the current scene it is immediate; another scene is entered first.
 async function seekStory(P){
  const run=story;if(!run)return false;const loc=run.seq.locate(P);
  if(loc.i!==run.i){if(run.busy)return false;run.busy=true;drawStory();try{if(!await enterScene(run,loc.i))return false;}catch(error){if(!frozenTemplate)throw error;run.i=loc.i;if(!templateSceneFailure(run,run.scenes[loc.i],error))return false;}finally{run.busy=false;}if(story!==run)return false;}
  run.P=Math.min(1,Math.max(0,P));run.p=loc.p;if(!applyStory(run,run.p))return false;drawStory();return true;
 }
 function setStory(P){const run=story;if(!run)return;const loc=run.seq.locate(P);if(loc.i!==run.i){seekStory(P);return;}run.P=Math.min(1,Math.max(0,P));run.p=loc.p;if(applyStory(run,run.p))drawStory();}
 function pauseStory(){if(!story?.playing)return;cancelAnimationFrame(story.raf);story.playing=false;const done=story.resolve;story.resolve=null;done?.(false);drawStory();}
 // Plays P linearly in time (the easing is in each narrative); reduced motion goes straight to the target state.
 function playStory(target){
  if(!story)return Promise.resolve(false);
  pauseStory();
  const run=story,from=run.P,total=run.scenes.length>1?run.scenes.reduce((n,sc)=>n+(sc.ms||FloorPlanPresentationStory.SCENE_MS[sc.kind]),0):(run.scenes[0].ms||6000);
  const ms=FloorPlanPresentationStory.playMs(from,target,{reduced:reducedMotion(),fullMs:total});
  if(!ms)return seekStory(target).then(()=>story===run);
  run.playing=true;drawStory();
  return new Promise(resolve=>{let began=performance.now(),paused=0;run.resolve=resolve;
   const tick=async now=>{if(story!==run||!run.playing)return;const t=Math.min(1,(now-began-paused)/ms),P=from+(target-from)*t;
    // Entering another scene (a level change may take a while) does not eat play time.
    if(run.seq.locate(P).i!==run.i){const t0=performance.now();await seekStory(P);paused+=performance.now()-t0;if(story!==run||!run.playing)return;}else setStory(P);
    if(t<1){run.raf=requestAnimationFrame(tick);return;}
    run.playing=false;run.resolve=null;drawStory();resolve(true);};
   run.raf=requestAnimationFrame(tick);});
 }
 // HERO FINAL (corte C): el epílogo del dibujo vivo se sostiene al final; se sale con «Continuar presentación».
 const heroHold=()=>!!window.RubikFinalDibujoUI?.ultimo?.hero?.fin;
 async function openStory(token,scenes,{from=0,to=null,guided=false}={}){
  if(!active||batchActive||token!==epoch||plan.stops[index]?.kind!=='overview'||!scenes?.length)return;
  if(scenes.some(sc=>plan.stops[sc.stop]?.kind!==(sc.kind==='room-descent'||sc.kind==='room-visit'?'room':'overview')||(sc.kind==='section-open'&&!sectionAt(plan.stops[sc.stop]))||(sc.kind==='elevation-open'&&!elevationAt(plan.stops[sc.stop]))||(isAxonKind(sc.kind)&&(!axonEnabled||sc.kind!==axonKind()||!axonAt(plan.stops[sc.stop])))))return;
  closeStory();
  View3D.clearPresentationReveal?.();View3D.clearPresentationRoute?.();routeStatus.hidden=true;routeStatus.textContent='';delete overlay.dataset.route;
  ++movement;
  const seq=FloorPlanPresentationStory.sequence(scenes.map(sc=>FloorPlanPresentationStory.SCENE_MS[sc.kind]));
  const start=seq.locate(from);
  try{await showLevel(plan.stops[scenes[start.i].stop].levelId);}catch(error){status.textContent=error.message;return;}
  if(!active||token!==epoch)return;
  storyControls();overlay.dataset.moving='false';
  const run={guided,scenes:scenes.map(sc=>({...sc})),seq,i:-1,p:from,P:from,playing:false,raf:0,resolve:null,busy:false};story=run;
  try{if(!await enterScene(run,start.i)||story!==run)return;run.p=start.p;run.P=Math.min(1,Math.max(0,from));if(!applyStory(run,run.p))return;drawStory();}
  catch(error){if(frozenTemplate){templateSceneFailure(run,run.scenes[start.i],error);return;}story=null;drawStory();toast(error.message||String(error),6000);await go(index,token);return;}
  draw();updateCapture();
  if(to!==null){const done=await playStory(to);if(done&&to>=1&&story===run&&!endsInVisit(run)&&!heroHold())await finishStory();}
 }
 // Resize: the same P on the scene rebuilt for the new screen. A single descent that started from the camera of the
 // moment (1b) settles on the nearer of its two stops, as before.
 function restartStory(){if(!story)return;const run=story,P=run.P;pauseStory();
  // FT3D-5: the same descriptor, overview and p; only the pure narrative is rebuilt for the new aspect and free region.
  if(isAxonKind(run.scenes[run.i]?.kind)&&window.View3D?.presentationStoryReframe){requestAnimationFrame(()=>{if(story!==run||!active)return;try{draw();View3D.presentationStoryReframe({region:viewRegion(),startRegion:viewRegion()});setStory(P);}catch(error){if(frozenTemplate)templateSceneFailure(run,run.scenes[run.i],error);else{closeStory();go(index);}}});return;}
  if(run.scenes.length===1&&run.scenes[0].kind==='room-descent'){const sc=run.scenes[0],to=P>=.5?sc.stop:sc.from;closeStory();go(to);return;}
  requestAnimationFrame(async()=>{if(story!==run||!active)return;try{await enterScene(run,run.i);if(story===run)setStory(P);}catch(error){if(frozenTemplate)templateSceneFailure(run,run.scenes[run.i],error);else{closeStory();go(index);}}});}
 // The ends of a story are presentation stops (the last scene's stop; for a story that starts with a descent, its
 // overview too): the narrative ends there and the presentation continues from the same view. P = 0 of a plan is not a
 // stop: the story stays on the plan.
 // Section → Spatial Visit: a story whose last scene is the visit is not closed when its autoplay ends. It stays at the
 // arrival (eye level, inside the room) with «Explorar desde aquí» and «Volver a la sección»; leaving it is the user's
 // explicit choice («Continuar presentación», a stop, «Volver a editar»). Every other story ends exactly as before.
 const endsInVisit=run=>run?.scenes.at(-1)?.kind==='room-visit';
 async function finishStory(at=1){const run=story;if(!run)return;
  // A story that starts with a descent or a section starts on an overview stop: going back to 0 hands over there.
  const to=at>=1?sceneEnd(run.scenes.at(-1)):run.scenes[0].kind==='room-descent'||run.scenes[0].kind==='room-visit'?run.scenes[0].from:['section-open','elevation-open',...AXON_KINDS].includes(run.scenes[0].kind)?run.scenes[0].stop:null;if(to===null)return;
  await seekStory(at);if(story!==run)return;closeStory();await go(to);}
 // The chapter's controls leave with the presentation: the next one starts as if the chapter never existed.
 function disposeStory(){ambienceEnabled=false;storyEnabled=false;sectionEnabled=false;visitEnabled=false;visitChosen=false;visitFallback=null;elevationEnabled=false;elevationSolar=null;axonEnabled=false;axonMode='off';axonDescriptor=null;frozenTemplate=null;templateMaterialized=null;templateFailures=[];templateRuntimeNote?.remove();templateRuntimeNote=null;if(storyUi){storyUi.panel.remove();storyUi.replay.remove();storyUi.enter.remove();storyUi.full.remove();storyUi.section?.remove();storyUi.elevation?.remove();storyUi.axon?.remove();storyUi.living?.remove();storyUi.hint.remove();storyUi=null;}delete overlay.dataset.story;livingEnabled=false;}
 function closeStory(){clearFacadeMarks();if(!story)return;pauseStory();story=null;window.View3D?.presentationStoryEnd?.({keepPose:true});drawStory();updateCapture();}
 function draw(){
  territoryButton.hidden=!(window.FloorPlanBuildingUI?.site||app.project.site)?.buildingPlacement;
  headerButton.textContent=tx('Presentar mi vivienda','Present my home','展示我的住宅');
  closeButton.textContent=tx('Volver a editar','Return to editor');
  kicker.textContent=tx('Presentación 3D','3D presentation');layersButton.textContent=tx('Capas','Layers');moreButton.textContent=tx('Más','More');
  layersButton.hidden=!layersPanel();moreTitle.textContent=tx('Más opciones de esta vista','More options for this view');
  adjustHead.textContent=tx('Ajustar vista','Adjust view');imageHead.textContent=tx('Imagen y observación de esta vista','Image and observation of this view');workHead.textContent=tx('Material de trabajo','Working files');
  tools.setAttribute('aria-label',tx('Herramientas de la presentación','Presentation tools'));scenesGroup.setAttribute('aria-label',tx('Escenas de la presentación','Presentation scenes'));
  previous.textContent='‹';next.textContent='›';previous.setAttribute('aria-label',tx('Vista anterior','Previous view'));next.setAttribute('aria-label',tx('Vista siguiente','Next view'));
  stopMenu.setAttribute('aria-label',tx('Vistas de la presentación','Presentation views'));dock.setAttribute('aria-label',tx('Barra de la presentación','Presentation bar'));
  document.querySelector('#stage')?.toggleAttribute('data-presenting',active&&!overlay.hidden);drawVideo();
  materialButton.textContent=window.View3D?.surfaceQuality==='enhanced'?tx('Material: detalle','Material: detail','材质：细节'):tx('Material: básico','Material: basic','材质：基础');
  materialButton.setAttribute('aria-pressed',String(window.View3D?.surfaceQuality==='enhanced'));
  materialButton.disabled=batchActive||window.View3D?.presentationRouteInfo?.status==='running';
  lightButton.textContent=window.View3D?.presentationLight?.preset==='warm'?tx('Luz: cálida','Light: warm','灯光：暖色'):tx('Luz: neutra','Light: neutral','灯光：中性');
  lightButton.setAttribute('aria-pressed',String(window.View3D?.presentationLight?.preset==='warm'));
  lightButton.disabled=batchActive||window.View3D?.presentationLight?.status==='loading'||window.View3D?.presentationRouteInfo?.status==='running';
  revealButton.textContent=tx('Revelar acabados','Reveal finishes','显示饰面');
  revealButton.hidden=!plan||plan.stops[index]?.kind!=='room';
  revealButton.disabled=batchActive||overlay.dataset.moving==='true'||window.View3D?.presentationRevealInfo?.status==='running'||window.View3D?.presentationRouteInfo?.status==='running';
  contactButton.textContent=window.View3D?.presentationContactShadows?.enabled?tx('Sombras: suaves','Shadows: soft','阴影：柔和'):tx('Sombras: base','Shadows: base','阴影：基础');
  contactButton.setAttribute('aria-pressed',String(!!window.View3D?.presentationContactShadows?.enabled));
  contactButton.disabled=batchActive||overlay.dataset.moving==='true'||window.View3D?.presentationRouteInfo?.status==='running';
  routeButton.textContent=tx('Recorrer desde entrada','Tour from entrance','从入口游览');
  routeButton.hidden=!plan||plan.stops[index]?.kind!=='room';
  routeButton.disabled=batchActive||overlay.dataset.moving==='true'||window.View3D?.presentationRouteInfo?.status==='running'||window.View3D?.presentationRevealInfo?.status==='running';
  drawStory();
  if(!plan)return;
  const stop=plan.stops[index];title.textContent=stop.kind==='room'?roomName(stop.roomId,stop.levelId):tx('Vista general','Overview','总览');title.title=title.textContent;if(story)storyTitle();
  window.FloorPlanBrandUI?.decorate(card,brandSnap,{index,count:plan.stops.length,kind:stop.kind});
  // Building: the level of every view is named; the first view of a level says that the level changes.
  levelLine.hidden=!isBuildingPlan();
  if(isBuildingPlan()){
   const position=plan.levels.findIndex(l=>l.levelId===stop.levelId)+1,changed=index>0&&plan.stops[index-1].levelId!==stop.levelId;
   levelLine.textContent=changed?tx(`Cambio de planta: «${stop.levelName}» · planta ${position} de ${plan.levels.length}`,`Level change: «${stop.levelName}» · level ${position} of ${plan.levels.length}`,`切换楼层：«${stop.levelName}»（${position} / ${plan.levels.length}）`)
    :tx(`«${stop.levelName}» · planta ${position} de ${plan.levels.length}`,`«${stop.levelName}» · level ${position} of ${plan.levels.length}`,`«${stop.levelName}»（${position} / ${plan.levels.length}）`);
   levelLine.classList.toggle('changed',changed);levelLine.dataset.level=stop.levelId;
  }
  status.textContent=tx(`Vista ${index+1} de ${plan.stops.length}`,`View ${index+1} of ${plan.stops.length}`,`视图 ${index+1} / ${plan.stops.length}`);
  // The selector: the active view and ONE counter; the list names the level in a building.
  // In portrait the header has no room for the level: the selector names it under the view (css/presentation-panel.css).
  pickerLevel.hidden=!isBuildingPlan();pickerLevel.textContent=isBuildingPlan()?stop.levelName||'':'';
  pickerName.textContent=title.textContent;pickerCount.textContent=tx(`${index+1} de ${plan.stops.length}`,`${index+1} of ${plan.stops.length}`);
  picker.setAttribute('aria-label',tx(`Elegir vista: ${title.textContent}, ${index+1} de ${plan.stops.length}${isBuildingPlan()?` · ${stop.levelName}`:''}`,`Choose view: ${title.textContent}, ${index+1} of ${plan.stops.length}${isBuildingPlan()?` · ${stop.levelName}`:''}`));picker.disabled=batchActive;
  if(story?.guided){
   pickerName.textContent=tx('Cambiar de vista','Switch view','切换视图');
   picker.setAttribute('aria-label',pickerName.textContent);
  }
  progress.textContent=tx(`Recorrido: ${visited.size} de ${plan.stops.length} vistas visitadas`,`Tour: ${visited.size} of ${plan.stops.length} views visited`,`参观：已访问 ${visited.size} / ${plan.stops.length} 个视图`);
  const framed=stop.kind==='room'?window.View3D?.presentationFrameInfo:null,section=framed?.roomId===stop.roomId&&framed.section;
  info.textContent=stop.kind==='room'?tx(`Superficie aproximada ${FloorPlanNumber(stop.areaM2)} m² · medidas orientativas`,`Approximate area ${FloorPlanNumber(stop.areaM2)} m² · indicative dimensions`,`约 ${FloorPlanNumber(stop.areaM2)} 平方米 · 仅供参考`):
   isBuildingPlan()?tx(`Vista general de «${stop.levelName}» · ${FloorPlanNumber(stop.areaM2)} m² aproximados`,`Overview of «${stop.levelName}» · approx. ${FloorPlanNumber(stop.areaM2)} m²`,`«${stop.levelName}» 总览`):tx('Vista general del proyecto actual','Overview of the current project','当前项目总览');
  sectionNote.hidden=!section;sectionNote.textContent=section?tx(`Vista seccionada: muros a ${FloorPlanNumber(framed.wallTop,1)} m para ver la estancia; el proyecto no cambia.`,`Section view: walls cut at ${FloorPlanNumber(framed.wallTop,1)} m to show the room; the project is unchanged.`,`剖切视图：墙体在 ${FloorPlanNumber(framed.wallTop,1)} 米处剖切以显示整个房间。项目不变。`):'';
  // A control that gets disabled or rebuilt here may hold the focus: it is kept on the presentation (below).
  const focused=document.activeElement,focusOnStop=stops.contains(focused);
  previous.disabled=index===0;next.disabled=index===plan.stops.length-1;
  previous.disabled ||=batchActive;next.disabled ||=batchActive;
  updateCapture();
  stops.replaceChildren();
  plan.stops.forEach((item,i)=>{
   // Building: a level heading before the first view of each level; equal room names stay apart by level.
   if(isBuildingPlan()&&(i===0||plan.stops[i-1].levelId!==item.levelId)){const head=el('span',item.levelName,stops,'presentation-stops-level');head.dataset.level=item.levelId;}
   const text=item.kind==='room'?roomName(item.roomId,item.levelId):tx('Vista general','Overview','总览');
   const b=button(text,stops,()=>{setMenu(null);go(i);});b.classList.toggle('on',i===index);b.disabled=batchActive;b.setAttribute('aria-current',i===index?'step':'false');
   if(isBuildingPlan()){b.dataset.level=item.levelId;b.setAttribute('aria-label',`${text} · ${item.levelName}`);}
  });
  // At the last (first) view «›» («‹») is disabled: the focus goes to the other arrow or to the selector, never to the
  // page, so the keyboard keeps its place in the presentation. During a batch every control is disabled on purpose and
  // the batch owns the focus: nothing moves then.
  if(!batchActive&&((focused===next&&next.disabled)||(focused===previous&&previous.disabled)||(focusOnStop&&!stops.contains(document.activeElement)))){
   const other=focused===next?previous:focused===previous?next:null,active=stops.querySelectorAll('button')[index];
   (other&&!other.disabled?other:menu==='stops'&&active&&!active.disabled?active:picker.disabled?closeButton:picker).focus({preventScroll:true});
  }
  if(menuFocusPending&&menu==='stops'&&!batchActive){const a=stops.querySelectorAll('button')[index],f=document.activeElement;
   if(a&&!a.disabled){if(!f||f===document.body||f===picker)a.focus({preventScroll:true});menuFocusPending=false;}}
  if(menu==='stops')stops.querySelectorAll('button')[index]?.scrollIntoView({block:'nearest',inline:'nearest'});
  if(active&&overlay.dataset.moving!=='true')renderMinimap();
 }
 // «Del plano a la vivienda»: what came from the plan, what was drawn in Rubik and what the client will see, read from
 // the project (FloorPlanProvenance); one block per level in a building. Collapsed: one line stays visible.
 function provenance(parent,levels){
  const P=window.FloorPlanProvenance;if(!P)return;
  const box=el('details',undefined,parent,'presentation-provenance');box.id='presentationProvenance';
  const lang=typeof LANG==='string'?LANG:'es',summaries=levels.map(l=>({name:l.name,s:P.summarize(l.project,{levelName:l.name})}));
  const first=P.lines(summaries[0].s,lang);el('summary',tx('Del plano a la vivienda','From plan to home','从平面图到住宅')+' · '+first[0]+(levels.length>1?tx(` · ${levels.length} plantas`,` · ${levels.length} levels`,` · ${levels.length} 层`):''),box);
  for(const {name,s} of summaries){if(levels.length>1)el('h3',name,box);const ul=el('ul',undefined,box);for(const line of P.lines(s,lang))el('li',line,ul);}
  el('p',P.T.experience[{es:0,en:1,zh:2}[lang]??0],box,'presentation-provenance-note');
 }
 function open(opener=document.activeElement){
  if(active||pendingStart){closeButton.focus();return;}
  // A building with a pending distribution is not presented as a finished proposal (see FloorPlanBuildingUI.gate).
  if(window.FloorPlanBuildingUI&&!window.FloorPlanBuildingUI.gate(FloorPlanText('Presentar mi vivienda','Present my home')))return;
  returnFocus=opener;
  resetTemplates();config.replaceChildren();buildingConfig=null;roomList=null;startButton=null;sectionLevels=new Map();elevationDescriptor=null;axonDescriptor=null;
  const heading=el('h2',tx('Presentar mi vivienda','Present my home','展示我的住宅'),config);heading.id='presentationConfigTitle';
  // A building of two levels is presented as a whole: rooms chosen per level, one presentation and one batch.
  const sources=app.levelContext?.levels>1?building()?.presentationSources():null;
  if(sources&&sources.levels.length<=Core.MAX_LEVELS&&openBuilding(sources)){config.showModal();(config.querySelector('#presentationTemplate')||config.querySelector('input')||config.querySelector('button'))?.focus({preventScroll:true});config.scrollTop=0;return;}
  const possible=Core.create(app.project,app.geometry,app.entryId,FloorPlanGuide.revision(app.project));
  if(!possible){
   el('p',tx('Primero crea una estancia con muros en Distribuir. El proyecto actual se conserva.','Create a room with walls in Layout first. The current project is kept.','请先在布局中创建带墙的房间。当前项目会保留。'),config);
   const row=el('div',undefined,config,'presentation-config-actions');button(tx('Ir a Distribuir','Go to Layout','前往布局'),row,()=>{config.close();FloorPlanGuideUI?.openDetails('geometry');});
   button(tx('Cancelar','Cancel','取消'),row,()=>config.close());
   prepareTemplates([{levelId:activeLevelId(),name:app.project.name,project:app.project,geometry:app.geometry}]);
  }else{
   el('p',tx('Vista general y estancias elegidas. La presentación no cambia el proyecto ni tu objetivo.','Overview and chosen rooms. The presentation does not change your project or goal.','总览和选定房间。展示不会更改项目或目标。'),config);
   provenance(config,[{name:app.project.name,project:app.project}]);
   const valid=app.geometry.rooms.filter(r=>r.poly.length>=3&&Core.area(r.poly)>0);
   const storageKey=Core.key(app.entryId,app.project.id);
   let saved=null,corrupt=false;
   try{const raw=localStorage.getItem(storageKey);if(raw!==null){saved=JSON.parse(raw);if(saved===null)corrupt=true;}}catch{corrupt=true;}
   const result=Core.reconcile(saved,app.project,app.geometry,app.entryId,FloorPlanGuide.revision(app.project));
   templateHistory=saved&&!corrupt&&!result.invalid?result.selected.map(roomId=>({levelId:activeLevelId(),roomId})):null;templateMissing=result.missing;
   selectedRooms=result.selected;
   roomOrder=[...selectedRooms,...valid.map(r=>r.id).filter(id=>!selectedRooms.includes(id))];
   configMessage=el('p',undefined,config,'presentation-config-message');configMessage.setAttribute('role','status');
   if(corrupt||result.invalid)configMessage.textContent=tx('La configuración guardada no se pudo leer. Elige de nuevo las estancias.','Saved configuration could not be read. Choose rooms again.','无法读取已保存配置。请重新选择房间。');
   else if(result.changed)configMessage.textContent=tx(result.missing?`El plano cambió: ${result.missing} estancia(s) ya no existen. Revisa la selección.`:'El plano cambió. Las vistas se calcularán de nuevo.','The layout changed. Review the room selection; views will be recalculated.','布局已更改。请检查房间选择；视图将重新计算。');
   else configMessage.textContent=tx('Selecciona y ordena las estancias. La vista general va primero.','Select and order rooms. Overview comes first.','选择并排序房间。总览始终在前。');
   roomList=el('div',undefined,config,'presentation-room-list');roomList.setAttribute('role','group');roomList.setAttribute('aria-label',tx('Estancias','Rooms','房间'));
   scenesHeader(config);
   if(homeLab)storyOption(config,true);
   livingDrawingOption(config);
   if(!homeLab)storyOption(config);
   sectionOption(config,[{levelId:activeLevelId(),name:app.project.name,project:app.project,geometry:app.geometry}]);
   elevationOption(config,[{levelId:activeLevelId(),project:app.project,geometry:app.geometry}]);
   axonOption(config,[{levelId:activeLevelId(),name:app.project.name,project:app.project,geometry:app.geometry}]);
   window.FloorPlanBrandUI?.configFields(config);
   const row=el('div',undefined,config,'presentation-config-actions');startButton=button(tx('Iniciar presentación','Start presentation','开始展示'),row,()=>{pendingStart=start();pendingStart.finally(()=>{pendingStart=null;});});
   button(tx('Cancelar','Cancel','取消'),row,()=>config.close());
   renderConfig();
   prepareTemplates([{levelId:activeLevelId(),name:app.project.name,project:app.project,geometry:app.geometry}]);
  }
  config.showModal();
  (config.querySelector('#presentationTemplate')||config.querySelector('input')||config.querySelector('button'))?.focus({preventScroll:true});config.scrollTop=0;
 }
 // Building configuration: one group per level with its valid rooms, the selection saved per level (same local
 // sidecar as a single-level presentation of that level). Returns false when no level has a room to present.
 function openBuilding(sources){
  const levels=[...sources.levels].sort((a,b)=>a.order-b.order);
  buildingConfig=levels.map(level=>{
   const valid=level.geometry.rooms.filter(r=>r.poly.length>=3&&Core.area(r.poly)>0);
   const presentable=valid.length&&level.project.walls.some(w=>w.status!=='demolished');
   let saved=null,corrupt=false;
   try{const raw=localStorage.getItem(Core.key(app.entryId,level.project.id));if(raw!==null){saved=JSON.parse(raw);if(saved===null)corrupt=true;}}catch{corrupt=true;}
   const result=presentable?Core.reconcile(saved,level.project,level.geometry,app.entryId,level.revision):{selected:[],changed:false,missing:0,invalid:false};
   return {levelId:level.levelId,name:level.name,presentable,selected:result.selected,roomOrder:[...result.selected,...valid.map(r=>r.id).filter(id=>!result.selected.includes(id))],
    project:level.project,historical:!!saved&&!corrupt&&!result.invalid,missing:result.missing,names:new Map(valid.map(r=>[r.id,roomDisplay(level.project.rooms.find(room=>room.id===r.id))])),message:corrupt||result.invalid?'invalid':result.changed?'changed':null};
  });
  if(!buildingConfig.some(level=>level.presentable)){buildingConfig=null;return false;}
  const note=el('p',tx(`Presentación del edificio «${sources.building.name}»: las estancias elegidas de sus ${levels.length} plantas, en una sola presentación y un solo lote. Cada planta empieza con su vista general; la escalera no se recorre.`,`Building presentation «${sources.building.name}»: the chosen rooms of its ${levels.length} levels in one presentation and one batch. Each level starts with its overview; the stair is not walked.`,`建筑展示：«${sources.building.name}»。`),config,'presentation-level-note');note.id='presentationLevelNote';
  provenance(config,levels.map(l=>({name:l.name,project:l.project})));
  configMessage=el('p',undefined,config,'presentation-config-message');configMessage.setAttribute('role','status');
  configMessage.textContent=buildingConfig.some(l=>l.message==='invalid')?tx('La configuración guardada no se pudo leer. Elige de nuevo las estancias.','Saved configuration could not be read. Choose rooms again.','无法读取已保存配置。请重新选择房间。')
   :buildingConfig.some(l=>l.message==='changed')?tx('El plano cambió. Revisa la selección de cada planta.','The layout changed. Review the selection of each level.','布局已更改。请检查各楼层的选择。')
   :tx('Selecciona y ordena las estancias de cada planta. Las plantas se presentan en orden, de abajo arriba.','Select and order the rooms of each level. Levels are presented from the bottom up.','选择并排序各楼层的房间。');
  roomList=el('div',undefined,config,'presentation-room-list');roomList.setAttribute('role','group');roomList.setAttribute('aria-label',tx('Estancias por planta','Rooms by level','按楼层的房间'));
  scenesHeader(config);
  livingDrawingOption(config);
  storyOption(config);
  sectionOption(config,levels.map(l=>({levelId:l.levelId,name:l.name,project:l.project,geometry:l.geometry,offsetMm:l.offsetMm})));
  elevationOption(config,levels.map(l=>({levelId:l.levelId,project:l.project,geometry:l.geometry,offsetMm:l.offsetMm,elevationMm:l.elevationMm})));
  axonOption(config,levels.map(l=>({levelId:l.levelId,name:l.name,order:l.order,project:l.project,geometry:l.geometry,offsetMm:l.offsetMm,elevationMm:l.elevationMm})));
  window.FloorPlanBrandUI?.configFields(config);
  const row=el('div',undefined,config,'presentation-config-actions');startButton=button(tx('Iniciar presentación','Start presentation','开始展示'),row,()=>{pendingStart=start();pendingStart.finally(()=>{pendingStart=null;});});
  button(tx('Cancelar','Cancel','取消'),row,()=>config.close());
  renderConfig();templateHistory=buildingConfig.some(l=>l.historical)?buildingConfig.flatMap(l=>l.historical?l.selected.map(roomId=>({levelId:l.levelId,roomId})):[]):null;templateMissing=buildingConfig.reduce((n,l)=>n+l.missing,0);
  prepareTemplates(levels,sources);return true;
 }
 function renderBuildingConfig(){
  roomList.replaceChildren();
  for(const level of buildingConfig){
   const group=el('fieldset',undefined,roomList,'presentation-level-group');group.dataset.level=level.levelId;el('legend',level.name,group);
   if(!level.presentable){el('p',tx('Sin estancias con muros: esta planta no se incluye.','No rooms with walls: this level is not included.','没有带墙的房间：不包含此楼层。'),group,'presentation-level-empty');continue;}
   level.roomOrder.forEach((id,i)=>{
    const row=el('div',undefined,group,'presentation-room-row'),name=level.names.get(id)||id;
    const label=el('label',undefined,row);const input=el('input',undefined,label);input.type='checkbox';input.value=id;input.dataset.level=level.levelId;input.checked=level.selected.includes(id);
    input.onchange=()=>{level.selected=input.checked?[...level.selected,id]:level.selected.filter(x=>x!==id);startButton.disabled=!buildingConfig.some(l=>l.selected.length);notifyTemplateRooms();};
    el('span',name,label);
    const move=delta=>{const j=i+delta;if(j<0||j>=level.roomOrder.length)return;[level.roomOrder[i],level.roomOrder[j]]=[level.roomOrder[j],level.roomOrder[i]];renderConfig();roomList.querySelector(`fieldset[data-level="${CSS.escape(level.levelId)}"]`)?.querySelectorAll('.presentation-room-row')[j]?.querySelector(delta<0?'button:first-of-type':'button:last-of-type')?.focus();};
    const up=button('↑',row,()=>{move(-1);notifyTemplateRooms();}),down=button('↓',row,()=>{move(1);notifyTemplateRooms();});
    up.setAttribute('aria-label',tx(`Subir ${name} (${level.name})`,`Move ${name} up (${level.name})`,`上移 ${name}`));
    down.setAttribute('aria-label',tx(`Bajar ${name} (${level.name})`,`Move ${name} down (${level.name})`,`下移 ${name}`));
    up.disabled=i===0;down.disabled=i===level.roomOrder.length-1;
   });
  }
  startButton.disabled=!buildingConfig.some(l=>l.selected.length);
 }
 function renderConfig(){
  if(!roomList)return;
  if(buildingConfig){renderBuildingConfig();return;}
  roomList.replaceChildren();
  let overviewOnly;
  if(homeLab){
   overviewOnly=button(tx('Ver solo la vista general','Overview only','仅查看总览'),roomList,()=>{pendingStart=start(true);pendingStart.finally(()=>{pendingStart=null;});});
   overviewOnly.hidden=!!selectedRooms.length;
  }
  const names=new Map(app.geometry.rooms.map(r=>[r.id,roomName(r.id)]));
  roomOrder.forEach((id,i)=>{
   const row=el('div',undefined,roomList,'presentation-room-row');
   const label=el('label',undefined,row);const input=el('input',undefined,label);input.type='checkbox';input.value=id;input.checked=selectedRooms.includes(id);
   input.onchange=()=>{selectedRooms=input.checked?[...selectedRooms,id]:selectedRooms.filter(x=>x!==id);startButton.disabled=!selectedRooms.length;
    if(homeLab)overviewOnly.hidden=!!selectedRooms.length;
    notifyTemplateRooms();};
   el('span',names.get(id)||id,label);
   const up=button('↑',row,()=>{reorder(i,-1);notifyTemplateRooms();}),down=button('↓',row,()=>{reorder(i,1);notifyTemplateRooms();});
   up.setAttribute('aria-label',tx(`Subir ${names.get(id)}`,`Move ${names.get(id)} up`,`上移 ${names.get(id)}`));
   down.setAttribute('aria-label',tx(`Bajar ${names.get(id)}`,`Move ${names.get(id)} down`,`下移 ${names.get(id)}`));
   up.disabled=i===0;down.disabled=i===roomOrder.length-1;
  });
  startButton.disabled=!selectedRooms.length;
 }
 function reorder(i,delta){const j=i+delta;if(j<0||j>=roomOrder.length)return;[roomOrder[i],roomOrder[j]]=[roomOrder[j],roomOrder[i]];renderConfig();roomList.querySelectorAll('.presentation-room-row')[j]?.querySelector(delta<0?'button:first-of-type':'button:last-of-type')?.focus();}
 async function start(overviewOnly=false){
  if(templateMode()){
   if(!Templates.sameKey(templateSnapshot.key,templateKey())){toast(tx('El proyecto cambió. Vuelve a abrir la configuración.','The project changed. Reopen configuration.','项目已更改，请重新打开配置。'),6000);return;}
   templateUi.recompute();if(!templateUi.resolved?.execution.available||!templateUi.materialized?.available)return;
   frozenTemplate=Templates.freezeResolved(templateUi.resolved);templateMaterialized=templateUi.materialized;templateFailures=[];
   storyChosen=templateDecision('plan');sectionChosen=templateDecision('section');elevationChosen=templateDecision('elevation');elevationCandidateId=frozenTemplate.facade;elevationSolarChosen=templateDecision('solar');
   axonMode=frozenTemplate.buildingReading==='exploded-levels'?'exploded':frozenTemplate.buildingReading==='axon'?'compact':'off';
  }
  const token=++epoch;
  batchStatus.hidden=true;batchStatus.textContent='';
  entry=app.capturePresentationEntry();entry.focus=returnFocus;
  brandSnap=window.FloorPlanBrandUI?.snapshot()||null;
  if(frozenTemplate){plan=templateMaterialized.plan;startLevelId=templateContext?.activeLevelId||null;}
  else if(buildingConfig){
   const sources=building().presentationSources();
   const selection=buildingConfig.flatMap(level=>level.roomOrder.filter(id=>level.selected.includes(id)).map(roomId=>({levelId:level.levelId,roomId})));
   plan=sources&&Core.createBuilding(sources.building,sources.levels,app.entryId,selection);
   if(!plan){config.close();return;}
   startLevelId=sources.activeLevelId;
   try{for(const level of plan.levels)localStorage.setItem(Core.key(plan.entryId,level.projectId),JSON.stringify(Core.sidecar(level.projectId,plan.entryId,level.revision,selection.filter(s=>s.levelId===level.levelId).map(s=>s.roomId))));}
   catch{toast(tx('No se pudo guardar la configuración local de presentación.','Could not save the local presentation configuration.','无法保存本地展示配置。'),5000);}
  }else{
  const selected=roomOrder.filter(id=>selectedRooms.includes(id));
  plan=Core.create(app.project,app.geometry,app.entryId,FloorPlanGuide.revision(app.project),overviewOnly?undefined:selected);
  if(overviewOnly&&plan){plan.stops=plan.stops.slice(0,1);storyChosen=livingChosen=false;}
  if(!plan){config.close();return;}
  if(!overviewOnly)try{localStorage.setItem(Core.key(plan.entryId,plan.projectId),JSON.stringify(Core.sidecar(plan.projectId,plan.entryId,plan.revision,selected)));}
  catch{toast(tx('No se pudo guardar la configuración local de presentación.','Could not save the local presentation configuration.','无法保存本地展示配置。'),5000);}
  }
  config.close();overlay.hidden=false;overlay.dataset.moving='true';mapOpen=matchMedia('(min-width: 700px) and (min-height: 501px)').matches;map.hidden=true;document.body.classList.add('presenting');
  title.textContent=tx('Preparando la escena','Preparing the scene','正在准备场景');
  status.textContent=tx('Cargando geometría 3D…','Loading 3D geometry…','正在加载 3D 几何…');
  info.textContent='';controls.hidden=true;stops.hidden=true;
  history.pushState({...history.state,rubikPresentation:true},'','#presentacion');
  try{
   // With the chapter the 3D view opens on the plan as the 2D view shows it and the chapter continues from there.
   storyEnabled=storyChosen&&!!window.FloorPlanPresentationStory&&!!window.View3D?.presentationStoryBegin;
   sectionEnabled=sectionChosen&&!!window.FloorPlanPresentationSection&&!!window.View3D?.presentationStoryBegin;
   visitEnabled=visitChosen&&sectionEnabled&&!!window.View3D?.presentationVisitPlan&&!!window.FloorPlanPresentationRoute;visitFallback=null;
   elevationEnabled=elevationChosen&&!!elevationDescriptor?.supported&&!!window.View3D?.presentationStoryBegin;
   axonEnabled=axonMode!=='off'&&!!axonDescriptor?.supported&&(axonMode!=='exploded'||!!axonDescriptor.variants.exploded.supported)&&!!window.View3D?.presentationStoryBegin;
   // The solar snapshot, once: if solar is no longer available the façade goes on without it.
   const sun=elevationEnabled&&elevationSolarChosen?window.FloorPlanSolarUI:null,sunResult=sun?.result;
   elevationSolar=sunResult?.status==='available-orientative'?{result:structuredClone(sunResult),localDate:sun.localDate,localTime:sun.localTime}:null;
   if(!window.View3D||!await app.enterPresentation3D(storyEnabled?{hold:true}:undefined))throw Error(tx('3D no disponible. Puedes seguir editando en 2D.','3D unavailable. You can keep editing in 2D.','3D 不可用。可继续在 2D 编辑。'));
   if(token!==epoch)return;
   if(!sourceCurrent())throw Error(tx('El proyecto cambió. Vuelve a configurar la presentación.','The project changed. Configure the presentation again.','项目已更改。请重新配置展示。'));
   sceneState=View3D.presentationCapture();active=true;index=0;visited=new Set();controls.hidden=false;stops.hidden=false;updateAssetWarning();
   window.dispatchEvent(new Event('floorplan-presentation-started'));
   updateMaterialButton();
   if(!materialButton.hidden)View3D.setSurfaceQuality('enhanced');
   await View3D.setPresentationLightPreset('neutral');
   if(token!==epoch)return;
   // Hybrid V2: «Dibujo vivo» is a story scene that opens the presentation (the drawing layer belongs to it).
   livingEnabled=livingChosen&&!!window.FloorPlanLivingDrawing&&!!window.View3D?.presentationLivingDrawingBegin&&!!window.View3D?.presentationStoryBegin;
   ambienceEnabled=livingEnabled&&ambienceChosen&&!!window.View3D?.presentationAmbienceBegin;
   updateAssetWarning();
   if(frozenTemplate||sectionEnabled||elevationEnabled||axonEnabled||livingEnabled)storyControls();
   if(frozenTemplate&&fullStory().length)await openStory(token,fullStory(),{from:0,to:reducedMotion()?null:1});
   else if(livingEnabled&&livingAt(plan.stops[0]))await openStory(token,[{kind:'living-drawing',stop:0}],{from:0,to:reducedMotion()?null:1});
   else if(homeLab&&storyEnabled&&!buildingConfig&&nextRoomIndex()!==null){
    await openStory(token,[{kind:'plan-reveal',stop:0},{kind:'room-descent',from:0,stop:1}],{guided:true});
   }
   else if(storyEnabled&&plan.stops[0]?.kind==='overview')await openStory(token,[{kind:'plan-reveal',stop:0}],{from:0,to:reducedMotion()?null:1});else await go(0,token);
   // The focus goes to «Volver a editar» only if the person has not already taken it: a list of views, «Más» or «Capas»
   // opened during the opening transition stays open (moving the focus out of it would close it), and so does a
   // control already focused in the presentation.
   if(token===epoch&&!menu&&overlay.dataset.layers!=='open'&&!overlay.contains(document.activeElement))closeButton.focus();
  }catch(error){
   if(token===epoch){status.textContent=error.message;info.textContent=tx('El plano permanece disponible.','Your plan remains available.','平面图仍可用。');
    toast(error.message,6000);
    endLivingDrawing();
    document.body.classList.remove('presenting');document.body.classList.add('presentation-exiting');
    if(startLevelId&&activeLevelId()!==startLevelId)building()?.presentLevel(startLevelId);startLevelId=null;
    await app.restorePresentationEntry(entry,sceneState);document.body.classList.remove('presentation-exiting');overlay.hidden=true;active=false;entry=null;plan=null;sceneState=null;
    disposeStory();if(location.hash==='#presentacion')history.back();refocus(returnFocus);}
  }
 }
 async function go(target,token=epoch){
  if(!active||batchActive||target<0||target>=plan.stops.length)return;
  if(!sourceCurrent()){await stop();return;}
  closeStory();
  View3D.clearPresentationReveal?.();View3D.clearPresentationRoute?.();routeStatus.hidden=true;routeStatus.textContent='';delete overlay.dataset.route;
  const move=++movement;index=target;overlay.dataset.moving='true';draw();
  try{await showLevel(plan.stops[index].levelId);if(!active||token!==epoch||move!==movement)return;
   const pending=View3D.presentationGo(plan.stops[index],matchMedia('(prefers-reduced-motion: reduce)').matches,{region:viewRegion()});draw();await pending;if(active&&token===epoch&&move===movement&&sourceCurrent()){visited.add(target);draw();}}catch(error){if(token===epoch){status.textContent=error.message;}}
  finally{if(move===movement){overlay.dataset.moving='false';revealButton.disabled=batchActive;contactButton.disabled=batchActive;routeButton.disabled=batchActive;updateCapture();if(active&&sourceCurrent())renderMinimap();}}
 }
 async function stop(fromPop=false){
  if(stopping||(!entry&&!active&&!pendingStart))return;
  stopping=true;
  const leaving=window.FloorPlanTourVideo?.leavePresentation?.();
  if(leaving)await leaving;
  if(walking){walking=null;walkBar.hidden=true;delete overlay.dataset.walking;window.View3D?.presentationWalkEnd?.();}
  cancelBatch();closeStory();disposeStory();setMenu(null,{focus:false});toggleLayers(false,{focus:false});video={state:'',fraction:0,stop:null};drawVideo();
  cancelAnimationFrame(lensFrame);lens=null;lensGoal=null;try{window.View3D?.setPresentationLens?.(null);}catch{}
  ++epoch;
  captureButton.disabled=true;
  // A building presentation leaves the editor on the level it started from, before the camera and the entry return.
  if(startLevelId&&activeLevelId()!==startLevelId){try{await showLevel(startLevelId);}catch{}}
  startLevelId=null;
  endLivingDrawing();
  if(sceneState)View3D?.presentationRestore(sceneState);
  if(pendingStart)await pendingStart.catch(()=>{});
  const saved=entry,three=sceneState;
  active=false;entry=null;sceneState=null;plan=null;visited=new Set();warning.hidden=true;
  document.body.classList.remove('presenting');document.body.classList.add('presentation-exiting');
  if(saved)await app.restorePresentationEntry(saved,three);
  overlay.hidden=true;map.hidden=true;document.body.classList.remove('presentation-exiting');document.querySelector('#stage')?.removeAttribute('data-presenting');
  // The presentation reports itself closed only once the editor's 3D view has its real size and the camera matches it
  // (the layout rebuild passes through a 0 px stage); then the roof, hidden while presenting, is synced again.
  if(saved?.viewMode==='3d')await window.View3D?.viewportSettled?.();
  if(!fromPop&&location.hash==='#presentacion'){
   // The editor is ready only when the browser has restored its same-document route. Reloading
   // the presentation URL before popstate would send the user to the welcome screen.
   await new Promise(resolve=>{
    addEventListener('popstate',resolve,{once:true});
    history.back();
   });
   refocus(saved?.focus);
  }else if(document.activeElement===document.body||!shown(document.activeElement))refocus(saved?.focus);
  stopping=false;window.View3D?.syncRoofVisibility?.();
 }
 function invalidate(){
  if(!active&&!pendingStart){if(config.open&&templateMode()){config.close();resetTemplates();}return;}
  window.FloorPlanTourVideo?.leavePresentation?.();
  if(walking){walking=null;walkBar.hidden=true;delete overlay.dataset.walking;window.View3D?.presentationWalkEnd?.();}
  cancelBatch();closeStory();disposeStory();endLivingDrawing();
  ++epoch;++movement;active=false;plan=null;sceneState=null;entry=null;startLevelId=null;visited=new Set();warning.hidden=true;
  captureButton.disabled=true;
  overlay.hidden=true;map.hidden=true;document.body.classList.remove('presenting','presentation-exiting');
  if(location.hash==='#presentacion')history.replaceState(history.state,'','#editor');
 }
 function onProjectChange(){if(active&&!sourceCurrent())stop();else if(config.open&&templateMode()&&templateSnapshot&&!Templates.sameKey(templateSnapshot.key,templateKey())){config.close();resetTemplates();}}
 function contextLost(){
  const saved=entry,level=startLevelId;
  invalidate();
  if(level&&activeLevelId()!==level)building()?.presentLevel(level);
  if(saved)app.restorePresentationEntry(saved,null,{force2D:true}).catch(()=>{});
 }
 const modalOpen=()=>{try{return !!document.querySelector('dialog:modal');}catch{return !!document.querySelector('dialog[open]');}};
 function onKey(e){
  if(!active&&!pendingStart)return;
  // A dialog opened over the presentation («Añadir observación», «Compartir imagen») owns the keyboard: Escape closes
  // that dialog only and the arrows stay in it. A second Escape then ends the presentation.
  if(active&&modalOpen())return;
  // Walking from the visit: the keys belong to the walk (arrows move); Escape first returns to the presentation.
  if(active&&walking){if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();leaveWalk('stop');}return;}
  // Escape closes what is open first (a menu, the layers), then stops the preview (the exploration bar comes back) and
  // only then ends the presentation. While the views are being exported, Escape cancels at once (nothing partial is
  // downloaded), whatever is open; so does a running route (no late camera move).
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();
   if(batchActive||window.View3D?.presentationRouteInfo?.status==='running'){stop();return;}
   if(menu){setMenu(null);return;}
   if(overlay.dataset.layers==='open'){toggleLayers(false);return;}
   // Recording (its compact card under the header is not modal): Escape cancels it; nothing is kept.
   if(window.FloorPlanTourVideo?.recording){window.FloorPlanTourVideo.cancelRecording();return;}
   if(window.FloorPlanTourVideo?.previewing){stopVideoPreview();return;}
   stop();return;}
  // The list of views: ↑ ↓ move between its entries (Home/End to the ends); Enter or Space chooses.
  if(menu==='stops'&&stops.contains(e.target)&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
   e.preventDefault();e.stopImmediatePropagation();const list=[...stops.querySelectorAll('button:not(:disabled)')],k=list.indexOf(e.target);
   (e.key==='Home'?list[0]:e.key==='End'?list.at(-1):list[Math.min(list.length-1,Math.max(0,k+(e.key==='ArrowDown'?1:-1)))])?.focus({preventScroll:true});return;}
  if(active&&e.target?.matches?.('input,select,textarea'))return;
  if(active&&map.contains(e.target)&&(e.key==='Enter'||e.key===' '))return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault();e.stopImmediatePropagation();if(story?.guided){
    if(!story.busy){pauseStory();seekStory(e.key==='ArrowRight'?nextStart(story):previousStart(story));}
   }else if(!batchActive)go(index+(e.key==='ArrowRight'?1:-1));
   return;
  }
  if(e.key!=='Tab')e.stopImmediatePropagation();
 }
 addEventListener('keydown',onKey,true);
 // Closing a dialog opened from the presentation returns the focus to the control that opened it, not to the page.
 let opener=null;addEventListener('focusin',e=>{if(active&&overlay.contains(e.target))opener=e.target;},true);
 addEventListener('close',e=>{if(!active||e.target?.tagName!=='DIALOG')return;setTimeout(()=>{const a=document.activeElement;
  if(active&&opener?.isConnected&&!opener.disabled&&(!a||a===document.body))opener.focus();},0);},true);
 addEventListener('popstate',()=>{if(entry&&(active||pendingStart))stop(true);});
 addEventListener('resize',()=>{
  if(active&&(lens||openPanels().length))requestAnimationFrame(()=>updateLens());
  if(!active||!sourceCurrent())return;
  if(batchActive){batchResized=true;cancelBatch();}
  if(story){restartStory();return;}
  // The view is reframed, and the capture offered again, only once the canvas and the camera have the new size: until
  // then the presentation stays «moving» (capture disabled). A later resize supersedes this one (movement).
  const token=epoch,move=++movement;overlay.dataset.moving='true';updateCapture();
  const reframe=()=>{
   if(!active||token!==epoch||move!==movement)return;
   if(!stageSettled()){resizeSettle=reframe;return;}
   resizeSettle=null;
   View3D.presentationGo(plan.stops[index],true,{region:viewRegion()}).catch(()=>{}).finally(()=>{if(move===movement){overlay.dataset.moving='false';draw();updateCapture();renderMinimap();requestAnimationFrame(updateCapture);}});
  };
  requestAnimationFrame(reframe);
 });
 addEventListener('floorplan-3d-stage-fit',()=>{const next=resizeSettle;resizeSettle=null;if(next)next();else if(active)updateCapture();});
 addEventListener('floorplan-asset-status',()=>{updateAssetWarning();updateCapture();});
 config.addEventListener('close',()=>{if(!active&&!pendingStart)refocus(returnFocus);});
 draw();
 // The header entry is a global control: it follows the language from any entry point (header or Home button). An open
 // presentation redraws its own texts; a closed one only relabels the entry.
 document.addEventListener('rubik:languagechange',()=>{headerButton.textContent=tx('Presentar mi vivienda','Present my home','展示我的住宅');overlay.setAttribute('aria-label',tx('Presentación de la vivienda','Home presentation','住宅展示'));if(!overlay.hidden)draw();});
 window.FloorPlanPresentation={open,stop,invalidate,onProjectChange,contextLost,get active(){return active||stopping;},get guidedReadOnly(){return homeLab&&active&&!buildingConfig;},get plan(){return plan;},get current(){return active&&plan?plan.stops[index]||null:null;},get templates(){return structuredClone({snapshot:templateSnapshot,session:templateUi?.session||null,resolved:templateUi?.resolved||null,frozen:frozenTemplate,failures:templateFailures});},get story(){return story?{p:story.scenes.length>1?story.P:story.p,local:story.p,P:story.P,playing:story.playing,kind:story.scenes[story.i]?.kind,scene:story.i,scenes:story.scenes.length,kinds:story.scenes.map(sc=>sc.kind),busy:story.busy}:null;},get storyEnabled(){return storyEnabled;},get section(){return {chosen:sectionChosen,enabled:sectionEnabled,axis:sectionAxis,levels:[...sectionLevels.entries()].map(([levelId,d])=>({levelId,supported:d.supported,reason:d.reason,message:d.message,axis:d.axis,fraction:d.fraction??null}))};}};
})();
