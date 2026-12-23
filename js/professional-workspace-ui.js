/* Point9: navigation and read-only summaries over existing UI/data. No model, persistence or engine authority. */
(function(){
 'use strict';
 const app=window.FloorPlanApp,Preview=window.FloorPlanProjectPreview;if(!app||!Preview)return;
 const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;parent?.append(n);return n;};
 const tx=(es,en,zh)=>({es,en,zh})[typeof LANG==='string'?LANG:'es']||es;
 const titles=()=>({design:tx('Diseñar','Design','设计'),analyze:tx('Analizar','Analyze','分析'),budget:tx('Presupuestar','Budget','预算'),deliver:tx('Entregar','Deliver','交付'),studio:tx('Mi estudio','My studio','我的事务所')});
 const studioTitle=()=>tx('Logo, datos e identidad profesional','Logo, contact and professional identity','标志、联系方式和专业身份');
 const nav=el('nav',undefined,undefined,'professional-nav');nav.id='professionalNav';nav.setAttribute('aria-label',tx('Áreas de trabajo','Work areas','工作区'));document.querySelector('header').after(nav);
 const section=el('section',undefined,document.body,'professional-workspace');section.id='professionalWorkspace';section.hidden=true;section.setAttribute('aria-labelledby','professionalTitle');
 window.FloorPlanEconomicDossierUI?.bindDeliverWorkspace(section);
 let area='design',returnTo=null;const buttons={};
 function button(text,parent,fn,primary=false){const b=el('button',text,parent,'btn'+(primary?' primary':''));b.type='button';b.onclick=fn;return b;}
 for(const key of Object.keys(titles())){const b=button(titles()[key],nav,()=>key==='analyze'&&!back.hidden&&origin?.key===token()?back.firstElementChild.click():open(key));b.id='workArea-'+key;b.setAttribute('aria-label',titles()[key]);if(key==='studio')b.title=studioTitle();b.setAttribute('aria-controls','professionalWorkspace');buttons[key]=b;}
 function position(){/* PERLA: con la barra de áreas integrada en la cabecera, el área se ancla bajo la cabecera */const anchor=nav.getClientRects().length?nav:document.querySelector('header');const bottom=anchor.getBoundingClientRect().bottom;section.style.top=bottom+'px';document.documentElement.style.setProperty('--professional-nav-bottom',bottom+'px');}
 // Written in the next frame, never inside the ResizeObserver delivery (see js/app-shell.js, A0 residual #273).
 let positionFrame=0;const resize=new ResizeObserver(()=>{if(!positionFrame)positionFrame=requestAnimationFrame(()=>{positionFrame=0;position();});});resize.observe(nav);resize.observe(document.querySelector('header'));addEventListener('resize',position);
 // Global header controls keep their original handlers. Only the editor behind the workspace is inert.
 const globalControls=['welcomeBtn','projectsBtn','langBtn','fullscreen'];for(const id of globalControls)document.getElementById(id)?.classList.add('professional-global-control');
 // The editor behind a work area is inert and its 3D view stops drawing until the area closes.
 function setInert(value){for(const n of document.querySelectorAll('.app>aside,#stage,#guideBar,.mobile-bar,#fab'))n.inert=value;window.View3D?.setSuspended?.(value);}
 function finish(){if(area==='analyze')offerReturn();leaveContext();if(area==='deliver')section.dispatchEvent(new Event('rubik:leave-deliver',{bubbles:true}));section.hidden=true;setInert(false);document.body.classList.remove('professional-area');area='design';for(const[k,b]of Object.entries(buttons))b.setAttribute('aria-current',k==='design'?'page':'false');}
 function close(){if(window.FloorPlanProjectViews?.status()==='busy'){toast(tx('Espera a que terminen de prepararse las vistas: se está usando la vista 3D.','Wait until the views are prepared: the 3D view is in use.','请等待视图准备完成：三维视图正在使用中。'),4000);return;}finish();(returnTo?.isConnected?returnTo:buttons.design).focus();}
 async function run(fn){try{await fn();}catch(e){toast(e.message,6000);}}
 // Existing dialogs stay the only implementation. Their native close returns to this area and its initiating card.
 // Restaura la posición de Entregar tras repintar: las fichas que se montan de forma asíncrona hacen la página más corta
 // durante unos fotogramas y el navegador recortaría el desplazamiento. Se insiste hasta ~1 s y se cede en cuanto la persona
 // desplaza, toca o pulsa una tecla.
 // Destino de la última vuelta de una ficha: si se reabre enseguida (mientras aún se restaura), launch() lo usa como posición de
 // retorno en lugar de la intermedia. Sólo vale para la MISMA ruta, en la MISMA visita al área y en el MISMO proyecto: cambiar de
 // área (o salir del espacio de trabajo) o de proyecto lo invalida y detiene la restauración en curso. También se olvida si la
 // persona desplaza la página (rueda, arrastre o teclas de desplazamiento).
 let lastReturn=null,visit=0;
 const here=route=>({route,area,visit,entry:app.entryId,project:app.project?.id});
 const sameContext=(a,b)=>!!a&&!!b&&a.route===b.route&&a.area===b.area&&a.visit===b.visit&&a.entry===b.entry&&a.project===b.project;
 const leftContext=c=>c.visit!==visit||c.area!==area||c.entry!==app.entryId||c.project!==app.project?.id;
 function leaveContext(){visit++;lastReturn=null;}
 const atScroll=y=>Math.abs(section.scrollTop-y)<=2;
 const canRestore=y=>section.scrollHeight-section.clientHeight>=y-2;
 function returnScroll(ctx){const mark=lastReturn;
  if(!mark||performance.now()-mark.t>=2500||!sameContext(mark.ctx,ctx))return section.scrollTop;
  // Una barra de desplazamiento nativa puede mover el área sin emitir rueda, toque ni tecla.
  const reopeningP11=ctx.route==='gesture-presentation'&&window.RubikGestureLab?.restoring;
  return reopeningP11||!mark.reached||!canRestore(mark.y)?mark.y:section.scrollTop;
 }
 function restoreScroll(y,ctx){const mark={y,t:performance.now(),ctx,reached:false};lastReturn=mark;const forget=e=>{if(e.type!=='keydown'||/^(Page|Arrow|Home$|End$| $)/.test(e.key)){if(lastReturn===mark)lastReturn=null;}};
  for(const e of ['wheel','touchmove','keydown'])section.addEventListener(e,forget,{passive:true});setTimeout(()=>{for(const e of ['wheel','touchmove','keydown'])section.removeEventListener(e,forget);},2600);
  let n=0,stop=false;const quit=()=>{stop=true;};for(const e of ['wheel','touchstart','keydown','pointerdown'])section.addEventListener(e,quit,{once:true,passive:true});
  const step=()=>{
   if(stop||section.hidden||lastReturn!==mark||leftContext(ctx)||++n>60)return;
   if(!atScroll(y)&&canRestore(y)){
    section.scrollTop=y;
   }
   mark.reached=atScroll(y);
   if(!mark.reached||n<6)requestAnimationFrame(step);
  };
  section.scrollTop=y;mark.reached=atScroll(y);requestAnimationFrame(step);
 }
 async function launch(fn,id){const ctx=here(id),y=returnScroll(ctx);const wasOpen=new Set(document.querySelectorAll('dialog[open]'));await run(fn);const dialog=[...document.querySelectorAll('dialog[open]')].find(d=>!wasOpen.has(d));if(dialog)dialog.addEventListener('close',()=>{if(!section.hidden){if(imagesScreen)renderImages(false);else render(false);
   // Volver a Entregar con la MISMA posición: se repinta, se restaura el desplazamiento y el foco vuelve sin mover la vista.
   // Si mientras tanto cambió el contexto (otra área u otro proyecto), esa posición ya no corresponde: sólo vuelve el foco.
   const keep=!leftContext(ctx);if(keep)restoreScroll(y,ctx);const sel='[data-route="'+id+'"]',next=section.querySelector(sel);if(next){next.focus({preventScroll:!keep});if(keep)restoreScroll(y,ctx);return;}
   // D-08: some routes (Plan de obra, Evolución) are added by cards that render asynchronously: focus returns to them as soon as they exist.
   const title=document.querySelector('#professionalTitle');title?.focus();const mo=new MutationObserver(()=>{const n=section.querySelector(sel);if(n){mo.disconnect();if(document.activeElement===title||document.activeElement===document.body)n.focus();}});
   mo.observe(section,{childList:true,subtree:true});setTimeout(()=>mo.disconnect(),2000);}},{once:true});}
 const route=(parent,label,id,fn,primary=false)=>{const b=button(label,parent,()=>launch(fn,id),primary);b.dataset.route=id;return b;};
 let openingVilla=false;
 async function openVillaExample(){
  if(openingVilla)return;
  openingVilla=true;
  const ctx=here('villa-linde'),operation=app.beginFileImport();
  try{
   const response=await fetch('assets/delivery/examples/villa-linde.json');
   if(!response.ok)throw new Error('Villa Linde');
   const data=await response.blob();
   if(leftContext(ctx)||!app.fileImportCurrent(operation))return;
   const file=new File([data],'villa-linde.json',{type:'application/json'});
   if(await app.importProjectFile(file,{transaction:operation}))open('deliver');
  }catch{
   toast(tx('No se pudo abrir la copia de Villa Linde. Vuelve a pulsar para reintentar.','The Villa Linde copy could not open. Select it again to retry.','无法打开 Villa Linde 副本，请重试。'),6000);
  }finally{openingVilla=false;}
 }
 const site=()=>window.FloorPlanBuildingUI?.site||app.project.site||{};
 const sources=()=>window.FloorPlanBuildingUI?.presentationSources?.();
 const metrics=()=>{const s=sources();return FloorPlanSurfaceMetrics.home(s?{levels:s.levels.map(l=>({id:l.levelId,name:l.name,order:l.order,project:l.project}))}:app.project);};
 const areaText=m=>(m.areaM2===null?tx('No disponible','Unavailable','暂无数据'):m.areaM2.toLocaleString(({es:'es-ES',en:'en-GB',zh:'zh-CN'})[LANG]||'es-ES',{maximumFractionDigits:2,minimumFractionDigits:2})+' m²')+' · '+({measured:tx('Medido / calibrado','Measured / calibrated','已测量 / 已校准'),estimated:tx('Estimado','Estimated','估算'),unavailable:tx('No disponible','Unavailable','暂无数据')})[m.status]+(!m.complete?tx(' · Cómputo incompleto',' · Incomplete total',' · 汇总不完整'):'');
 function card(parent,title,status){const c=el('article',undefined,parent,'professional-card');el('h3',title,c);el('p',status,c,'professional-state');return c;}
 // AE · título nuevo de una ficha sin reescribir su línea de creación.
 function retitle(c,title){const h=c?.querySelector(':scope>h3');if(h&&h.textContent!==title)h.textContent=title;}
 const detail=(parent,text)=>el('p',text,parent,'professional-detail');
 // Presentation only: original line symbols, active model geometry and the existing brand snapshot.
 const symbols={measure:'M4 17 17 4l4 4L8 21zM8 13l3 3m0-6 3 3m0-6 3 3',sun:'M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',site:'m3 6 7-3 11 4-3 13-12 1zM8 10h8v7H8z',exterior:'m3 10 9-6 9 6v11H3zM8 21v-7h8v7M3 10h18',document:'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7m-7 4h7',sheet:'M3 5h18v15H3zM6 8h9v8H6zM17 8h1m-1 3h1m-1 3h1M6 18h12',presentation:'M3 4h18v13H3zM12 17v4m-4 0h8M10 8l5 3-5 3z',budget:'M5 3h14v18H5zM8 7h8m-8 4h2m4 0h2m-8 4h2m4 0h2',images:'M3 6h5l2-3h4l2 3h5v15H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',review:'M3 4h18v13H9l-6 4zM7 8h10M7 12h7',identity:'M3 5h18v14H3zM7 9h3v4H7zM13 9h5m-5 4h5M6 17h12'};
 function svg(parent,viewBox,cls){const n=document.createElementNS('http://www.w3.org/2000/svg','svg');n.setAttribute('viewBox',viewBox);n.setAttribute('class',cls);parent.append(n);return n;}
 function symbol(parent,key){const n=svg(parent,'0 0 24 24','professional-symbol');n.setAttribute('aria-hidden','true');const p=document.createElementNS(n.namespaceURI,'path');p.setAttribute('d',symbols[key]);n.append(p);return n;}
 function visualLayout(grid,m){
  section.dataset.area=area;Preview.release();const summary=Preview.read(m);let projectContext=null;
  const routeSymbols={areas:'measure',orientation:'sun',territory:'site',exterior:'exterior','surface-sheet':'document',sheet:'sheet',presentation:'presentation',budget:'budget',images:'images',review:'review',studio:'identity','budget-surfaces':'budget'};
  for(const c of grid.querySelectorAll('.professional-card')){const key=c.querySelector('button[data-route]')?.dataset.route;c.dataset.module=key||'project';if(routeSymbols[key])c.prepend(symbol(document.createDocumentFragment(),routeSymbols[key]));}
  // Keep the metric's existing wording and semantic value; only its visual emphasis changes.
  const measured=grid.querySelector('[data-module="areas"] .professional-state,[data-module="surface-sheet"] .professional-state');
  if(measured&&m.areaM2!==null){const text=measured.textContent,split=text.indexOf(' m²');if(split>0){measured.replaceChildren();el('strong',text.slice(0,split),measured,'professional-number');const context=el('span',undefined,measured,'professional-number-context'),statusAt=text.indexOf(' · ',split);el('span',text.slice(split,statusAt+3),context);el('span',text.slice(statusAt+3),context,'professional-status-chip');measured.classList.add('professional-metric');}}
  if(area==='analyze'||area==='deliver'){
   section.querySelector('.professional-head small').textContent=tx('Mesa de trabajo','Project desk','项目工作台');const frame=document.createDocumentFragment();projectContext=Preview.context(frame,summary,{variant:'hero',caption:area==='deliver'?tx('Lo que recibirá tu cliente','What your client will receive','客户将收到的内容'):tx('La vivienda que analizas','The home you are analysing','您正在分析的住宅')});projectContext.classList.add('professional-project-context');grid.before(frame);
  }
  if(area==='deliver'){
   if(projectContext)perlaHero(projectContext);
   const groups=[['documentation',tx('Documentar el estado actual','Document the current state','记录现状'),['surface-sheet','sheet']],['experience',tx('Presentar la propuesta','Present the proposal','展示方案'),['presentation','images']],['coordination',tx('Comparar y pedir una decisión','Compare and ask for a decision','比较并请客户决定'),['budget','review']],['signature',tx('Identidad de la entrega','Delivery identity','交付身份'),['studio']]];
   for(const[key,title,routes]of groups){const group=el('section',undefined,grid,key==='signature'?'professional-delivery-signature':'professional-delivery-group');group.dataset.group=key;const h=el('h2',title,group);h.id='delivery-group-'+key;group.setAttribute('aria-labelledby',h.id);const items=el('div',undefined,group,'professional-group-items');for(const id of routes){const c=grid.querySelector('.professional-card[data-module="'+id+'"]');if(c)items.append(c);}}
   // The group provides the identity heading; retain the card's original title for existing accessible routes.
   grid.querySelector('[data-group="signature"]>h2').textContent=tx('La firma del profesional','Professional signature','专业签名');
   // ENT-01 I1B: review the REAL 3D engine in an isolated, non-publishing client tab.
   window.FloorPlanDeliveryPreview?.card(grid.querySelector('[data-group="experience"] .professional-group-items'));
   // HERO FINAL · STUDIO: acceso directo desde Entregar a la tarjeta de STUDIO (misma tarjeta y autoridad FloorPlanBrand).
   window.RubikStudioHero?.acceso(grid.querySelector('[data-group="experience"] .professional-group-items'));
  }
  if(area==='studio'){
   // UX-312 C4 (aprobado 22/11/2026): «Preparar entregables» (E3) vive solo en Entregar · D5; Mi estudio ya no la repite.
   // HERO FINAL · STUDIO: visión de cinco fases y tarjeta principal de personalización (ancla de una línea: convive con STUDIO E3 #299).
   window.RubikStudioHero?.studio(grid);
   const profiles=grid.querySelector('[data-module="studio"]'),snap=FloorPlanBrandUI.snapshot(),profile=snap?.profile;
   const preview=el('div',undefined,profiles,'professional-signature-preview');profiles.querySelector('h3').after(preview);el('small',tx('Así firmas tus entregas','Your delivery signature','您的交付签名'),preview);
   if(profile){if(profile.logo?.startsWith('data:image/png;')){const img=el('img',undefined,preview);img.src=profile.logo;img.alt=tx('Logo profesional seleccionado','Selected professional logo','所选专业标志');}el('strong',profile.name,preview);for(const value of [profile.person,profile.tagline,profile.email,profile.phone,profile.web])if(value)el('span',value,preview);}
   else{symbol(preview,'identity');el('strong',tx('Tu nombre, tu trabajo','Your name, your work','您的名字，您的作品'),preview);el('span',tx('Sin identidad seleccionada. Elige un perfil para ver su firma.','No identity selected. Choose a profile to preview its signature.','尚未选择身份。选择配置以预览签名。'),preview);}
  }
  // Auditoría 14/12 · corte 3: Presupuestar usa la MISMA banda de fases que Home, Mi estudio y Entregar, al final del área.
  if(area==='budget')window.RubikStudioHero?.presupuestar?.(grid);
  projectFirst(grid,m,summary,projectContext);
  if(area==='deliver')window.RubikE3Entregables?.card(grid.querySelector('[data-group="documentation"] .professional-group-items'),'entregar');
 }
 /* UX-312 F3 · estructura V2.6 aprobada (Gate 1). Solo ordena y agrupa las tarjetas EXISTENTES: ninguna se crea de nuevo,
    ninguna pierde su ruta, su id ni su manejador. Es idempotente: se aplica al terminar el render y otra vez cuando otro
    módulo monta su tarjeta más tarde (Recorrido de obra, Evolución de obra, Escena para Blender, Visita 3D, E3).
    Entregar: firma → lo que recibirá tu cliente → índice (con códigos y recuentos) → Recorrido de obra → cinco fases.
    Mi estudio: identidad → más ajustes → personalización HERO → cinco fases («Tu marca en RUBIK»). */
 // Auditoría 14/12 · corte 4 (puntos 10 y 11): Entregar se ordena por TAREAS del profesional. Las claves internas de grupo se
 // conservan (otros módulos insertan fichas por ellas); cambian el nombre, el orden y lo que contiene cada tarea.
 // 1 · Documentar el estado actual: medición e informe de visita (B1–B4), lámina, presupuesto y su dossier económico, y el
 //     dossier del proyecto, que reúne lo anterior (va el último: si ocupa la fila entera, lo hace con su portada real).
 // 2 · Presentar la propuesta: vistas, imágenes, acabados (B5), planos 3D y películas.
 // 3 · Comparar y pedir una decisión: alternativas A/B/C y sus revisiones (B6), historia del cambio y respuesta del cliente.
 // 4 · Preparar la entrega final: archivo, vista o enlace para el cliente y revisión de reforma (B8), y el paquete E3.
 const INDICE=()=>[['documentation',null,[['surface-sheet','D1'],['sheet','D2'],['budget','S1'],['economic-dossier','D4'],['dossier','D3']]],
  ['experience',null,[['presentation','P1'],['images','P2'],['render-flow','R1'],['moodboard','P5'],['client-3d','P3'],['bpdp-blueprint','P8'],['bpdp-despiece','P9'],['pelicula-efectos','P12'],['gesture-presentation','P11'],['villa-linde','P13'],['construction-delivery','P4'],['studio-hero-acceso','P6']]],
  ['coordination',null,[['renovation-alternatives','B6'],['story-layers','P10'],['review','S2']]],
  ['final',tx('Preparar la entrega final','Prepare the final delivery','准备最终交付'),[['client-file','P7'],['e3-entregas','D5']]],
  ['tools',tx('Herramientas de trabajo (no son para el cliente)','Working tools (not for the client)','工作工具（不交给客户）'),[['blender-scene','T1'],['compare','T2']]]];
 // AE-1 · P13 es un proyecto de ejemplo para explorar, no una salida para el cliente: va con las herramientas y ejemplos.
 const indice=()=>INDICE().map(([key,title,items])=>key==='experience'?[key,title,items.filter(([m])=>m!=='villa-linde')]:key==='tools'?[key,tx('Herramientas de trabajo y ejemplos (no son para el cliente)','Working tools and examples (not for the client)','\u5de5\u4f5c\u5de5\u5177\u4e0e\u793a\u4f8b\uff08\u4e0d\u4ea4\u7ed9\u5ba2\u6237\uff09'),[...items,['villa-linde','P13']]]:[key,title,items]);
 const moduleOf=c=>c.dataset.compareState!==undefined?'compare':c.dataset.module;
 // Mover un nodo solo si no está ya en su sitio: mover un nodo le quita el foco y reinicia su estado.
 const putAfter=(ref,n)=>{if(n&&ref&&ref.nextElementSibling!==n)ref.after(n);};
 const putBefore=(ref,n)=>{if(n&&ref&&ref.previousElementSibling!==n)ref.before(n);};
 const putEnd=(parent,n)=>{if(n&&parent&&parent.lastElementChild!==n)parent.append(n);};
 const putStart=(parent,n)=>{if(n&&parent&&parent.firstElementChild!==n)parent.prepend(n);};
 let arranging=false;
 function arrange(){
  if(arranging||section.hidden||imagesScreen||(area!=='deliver'&&area!=='studio'))return;const grid=section.querySelector('.professional-grid');if(!grid)return;
  arranging=true;watch.disconnect();
  try{if(area==='deliver')arrangeDeliver(grid);else arrangeStudio(grid);}finally{arranging=false;watch.observe(section,{childList:true,subtree:true});}}
 function groupSection(parent,key,title,cls='professional-delivery-group'){let g=section.querySelector('[data-group="'+key+'"]');
  if(!g){g=el('section',undefined,parent,cls);g.dataset.group=key;const h=el('h2',title,g);h.id='delivery-group-'+key;g.setAttribute('aria-labelledby',h.id);el('div',undefined,g,'professional-group-items');}
  return g;}
 // Encadres y orden de la maqueta PERLA V3, c96888ac. Los estados y acciones viven en las fichas del producto.
 const perlaCovers={"D1":{"images":["d1-ficha.jpg"],"document":true,"sample":false},"D2":{"images":["d2-lamina.jpg"],"document":true,"sample":false},"D3":{"images":["d3-dossier.jpg"],"document":true,"sample":false},"D4":{"images":[],"document":false,"sample":false},"D5":{"images":["d5-entregables.jpg"],"document":true,"sample":false},"P1":{"images":["vista-general.jpg"],"document":false,"sample":false},"P2":{"images":["vista-salon.jpg","vista-dormitorio-principal.jpg","vista-dormitorio-infantil.jpg"],"document":false,"sample":false},"P3":{"images":["fase-recorrer.jpg"],"document":false,"sample":false},"P4":{"images":["demo-evolucion.jpg"],"document":false,"sample":true},"P5":{"images":["p5-material-board.jpg"],"document":true,"sample":false},"P6":{"images":["fase-hero.jpg"],"document":false,"sample":true},"P7":{"images":["p7-archivo-cliente.jpg"],"document":true,"sample":false},"P10":{"images":["p10-historia.jpg"],"document":false,"sample":false},"P11":{"images":["p11-gestos.jpg"],"document":false,"sample":false},"S1":{"images":["s1-presupuesto.jpg"],"document":true,"sample":false},"S2":{"images":["s2-observaciones.jpg"],"document":true,"sample":false},"T1":{"images":["t1-render-cycles.jpg"],"document":false,"sample":false},"T2":{"images":["vista-general.jpg"],"document":false,"sample":false}};
 perlaCovers.P12={images:['p12-paisaje.jpg'],sample:true};
 perlaCovers.P13={images:['p13-villa-linde.jpg'],sample:true};
 perlaCovers.R1={images:['vista-dormitorio-principal.jpg','vista-general.jpg'],sample:false};
 // B6 · portada propia (no la del Material board de P5): el estado actual real y los tres huecos de opción A, B y C.
 perlaCovers.B6={images:['vista-general.jpg'],sample:false};
 function perlaImage(parent,file){
  const img=el('img',undefined,parent);
  img.src='assets/delivery/perla/'+file;img.alt='';img.loading='lazy';
  return img;
 }
 function perlaCover(code){
  const spec=perlaCovers[code];
  if(!spec)return null;
  const thumb=el('div',undefined,null,'thumb'+(spec.document?' doc':''));
  if(code==='D4'){
   const illustration=el('div',undefined,thumb,'ilus');
   const lines=el('div',undefined,illustration,'ilus-eco');lines.setAttribute('aria-hidden','true');
   for(let i=0;i<6;i++)el('i',undefined,lines);
  }else if(code==='T2'){
   const illustration=el('div',undefined,thumb,'ilus');
   const comparison=el('div',undefined,illustration,'ilus-ab');
   const original=el('figure',undefined,comparison);
   perlaImage(original,spec.images[0]);
   el('figcaption',tx('A · original','A · original','A · 原版'),original);
   el('div',tx('B · crea una variante','B · create a variant','B · 创建变体'),comparison,'vacio');
  }else if(code==='B6'){
   const illustration=el('div',undefined,thumb,'ilus');
   const options=el('div',undefined,illustration,'ilus-ab ilus-abc');
   const current=el('figure',undefined,options);
   perlaImage(current,spec.images[0]);
   el('figcaption',tx('Actual','Current','现状'),current);
   for(const slot of ['A','B','C'])el('div',slot,options,'vacio');
  }else{
   const target=spec.images.length>1?el('div',undefined,thumb,'mosaico'):thumb;
   for(const file of spec.images)perlaImage(target,file);
  }
  el('span',code,thumb,'code');
  if(spec.sample||code==='D4')el('span',tx('Ejemplo','Example','示例'),thumb,'tag-ej');
  return thumb;
 }
 function perlaTile(card,code){
  if(card.classList.contains('perla-tile'))return;
  const cover=perlaCover(code);
  if(!cover)return;
  card.classList.add('perla-tile');
  const body=el('div',undefined,null,'body');
  body.append(...card.childNodes);
  card.append(cover,body);
 }
 function perlaHero(context){
  const header=el('div',undefined,null,'ent-head');
  const heading=el('div',undefined,header);
  el('small',tx('Entregar al cliente','Deliver to the client','交付给客户'),heading);
  const title=section.querySelector('#professionalTitle');
  title.textContent=tx('Lo que recibirá tu cliente','What your client will receive','客户将收到的内容');
  heading.append(title);
  el('div',undefined,header,'firma-chip');
  const hero=el('div',undefined,null,'hero-ent');
  const figure=el('figure',undefined,hero);
  const isExample=window.FloorPlanGuideUI?.state()?.kind==='example';
  if(isExample){
   const image=perlaImage(figure,'vista-general.jpg');
   image.alt=tx('Vista 3D de la vivienda de ejemplo','3D view of the example home','示例住宅三维视图');image.loading='eager';
  }else if(!Preview.axonometric(figure)){
   figure.append(context.querySelector('.project-context-drawing'));
  }
  const copy=context.querySelector('.project-context-copy');copy.classList.add('txt');
  copy.querySelector('small')?.remove();
  hero.append(copy);context.before(header,hero);context.remove();
 }
 function deliveryCatalog(index){
  const catalog=el('details',undefined,index,'professional-full-catalog');
  el('summary',tx('Ver todos los documentos y entregables','View all documents and deliverables','查看所有文档与交付物'),catalog);
  const items=el('div',undefined,catalog,'professional-catalog-items');
  catalog.addEventListener('toggle',()=>{
   if(!catalog.open)return;
   items.replaceChildren();
   const E3=window.RubikE3Entregables;
   for(const item of E3?.catalogo()||[]){
    const row=el('article',undefined,items);
    el('h3',item.nombre,row);
    el('p',item.formato+' · '+(item.disponible?tx('Abrir preparación','Open preparation','可打开准备'):tx('No disponible','Unavailable','不可用')),row);
    el('p',item.que,row);
    const action=button(tx('Abrir','Open','打开'),row,()=>E3.abrir(action,item.id));
    action.setAttribute('aria-label',action.textContent+' · '+item.nombre);
    action.disabled=!item.disponible;
   }
   for(const [route,title,format] of [
    ['economic-dossier',tx('Dossier económico','Economic dossier','经济资料'),'PDF · CSV · JSON · BC3'],
    ['export-project',tx('Proyecto editable','Editable project','可编辑项目'),'JSON / ZIP'],
    ['export-dxf',tx('Planta activa','Active floor','当前楼层'),'DXF']
   ]){
    const source=section.querySelector('[data-route="'+route+'"]');
    if(!source)continue;
    const row=el('article',undefined,items);
    el('h3',title,row);el('p',format,row);
    const status=source.closest('.professional-card')?.querySelector('.professional-state');
    if(status)el('p',status.textContent,row);
    const action=button(source.textContent,row,()=>source.click());
    action.disabled=source.disabled;
   }
  });
 }
 function deliveryFilters(index,count){
  const filters=el('div',undefined,null,'professional-delivery-filters filtros');
  count.after(filters);
  const labels=[['all',tx('Todo','All','全部')],['documentation',tx('Estado actual','Current state','现状')],['experience',tx('Propuesta','Proposal','方案')],['coordination',tx('Decisión','Decision','决定')],['final',tx('Entrega final','Final delivery','最终交付')],['tools',tx('Herramientas','Tools','工具')]];
  for(const [key,label] of labels){
   const b=button(label,filters,()=>{
    index.dataset.filter=key;
    for(const filter of filters.querySelectorAll('button'))filter.setAttribute('aria-pressed',String(filter===b));
    for(const group of index.querySelectorAll(':scope>.professional-delivery-group')){
     group.hidden=(!group.querySelector('.professional-card')||key!=='all'&&group.dataset.group!==key);
    }
   });
   b.setAttribute('aria-pressed',String(key==='all'));
  }
  return filters;
 }
 function arrangeDeliver(grid){
  let index=grid.querySelector('.mesa > .professional-index');
  if(!index){const desk=el('div',undefined,null,'mesa');grid.prepend(desk);index=el('section',undefined,desk,'professional-index');index.setAttribute('aria-labelledby','professionalIndexTitle');const h=el('h2',tx('Índice de la entrega','Delivery index','交付索引'),index);h.id='professionalIndexTitle';const count=el('p',undefined,index,'professional-count');deliveryFilters(index,count);deliveryCatalog(index);const panel=el('aside',undefined,desk,'professional-delivery-detail panel');panel.tabIndex=-1;panel.setAttribute('aria-live','polite');const placeholder=el('div',undefined,panel,'vacio-panel');el('h3',tx('Elige un entregable','Choose a deliverable','选择交付物'),placeholder);el('p',tx('Verás aquí el estado y las opciones de la ficha.','See the status and options for the selected item.','查看所选交付物的状态和选项。'),placeholder);}
  const desk=index.parentElement,panel=desk.querySelector('.panel');
  let prev=index.querySelector(':scope>.professional-delivery-filters');
  for(const[key,title,items]of indice()){const g=groupSection(index,key,title);putAfter(prev,g);prev=g;const box=g.querySelector('.professional-group-items');box.classList.add('cards');let last=null;
   for(const[mod,code]of items){const c=[...section.querySelectorAll('.professional-card')].find(x=>moduleOf(x)===mod);if(!c)continue;if(last)putAfter(last,c);else putStart(box,c);last=c;c.dataset.entregaCode=code;
    perlaTile(c,code);
    if(c.querySelector('.perla-card-selector'))continue;
    const body=c.querySelector('.body');
    if(!body)continue;
    const open=button(tx('Ver detalles','View details','查看详情'),body,()=>{
     const heading=el('div',undefined,null,'panel-h');
     el('h2',c.querySelector('h3')?.textContent,heading);
     const close=button('×',heading,()=>{panel.replaceChildren();el('h3',tx('Elige un entregable','Choose a deliverable','选择交付物'),panel,'vacio-panel');open.focus();});
     close.setAttribute('aria-label',tx('Volver al índice','Return to index','返回索引'));
     const content=el('div',undefined,null,'panel-b');
     content.append(perlaCover(code));
     for(const item of c.querySelectorAll('.professional-state,.professional-detail,.delivery3d-lead,.delivery3d-meta')){
      if(item.textContent.trim())el('p',item.textContent,content);
     }
     const actions=el('div',undefined,null,'panel-f');
     for(const control of c.querySelectorAll('button[data-route],#delivery3dPreview')){
      const action=button(control.textContent,actions,()=>control.click(),!actions.children.length);action.disabled=control.disabled;
     }
     panel.replaceChildren(heading,content,actions);panel.focus();
    });
    open.classList.add('perla-card-selector','professional-card-details');
   }
   let n=g.querySelector(':scope>.professional-count');if(!n){n=el('span',undefined,null,'professional-count');g.querySelector('h2').after(n);}n.textContent=String(box.children.length);g.hidden=!box.children.length||!!index.dataset.filter&&index.dataset.filter!=='all'&&index.dataset.filter!==key;}
  // «Más opciones · Guardar y exportar» sigue fuera del índice: la copia editable no es una salida para el cliente (Point9).
  index.querySelector(':scope>.professional-count').textContent=tx(`${index.querySelectorAll('.professional-card').length} entregables y herramientas`,`${index.querySelectorAll('.professional-card').length} deliverables and tools`,`${index.querySelectorAll('.professional-card').length} 项交付物与工具`);
  // Lo que otro módulo inserte delante del índice (p. ej. el Recorrido de obra) se coloca DETRÁS: nunca se mueve el índice,
  // que contiene la tarjeta con el foco.
  for(let n=desk.previousElementSibling;n;n=desk.previousElementSibling){if(n.matches('.professional-card,.professional-delivery-group'))break;desk.after(n);}
  const journey=grid.querySelector('#obraJourney');putAfter(desk,journey);
  const band=[...grid.querySelectorAll(':scope>.studio-hero-area')].find(w=>w.querySelector('[data-module="studio-vision"]'));putAfter(journey||desk,band);
  const sign=section.querySelector('[data-group="signature"]');
  putBefore(section.querySelector(':scope>.professional-more'),sign);
  const copy=section.querySelector('.hero-ent .txt');
  if(copy&&!copy.querySelector('.listo')){
   const list=el('ul',undefined,copy,'listo');
   for(const [code,label] of [['D1',tx('Ficha','Area schedule','面积表')],['D3',tx('Dossier','Dossier','项目档案')],['S1',tx('Presupuesto','Budget','预算')]]){
    const status=index.querySelector('[data-entrega-code="'+code+'"] .professional-state');
    if(!status)continue;
    const row=el('li',undefined,list);el('b',label,row);el('span',status.textContent,row);
   }
  }
  if(copy&&!copy.querySelector('.acciones')){
   const signature=sign?.querySelector('[data-route="studio-profile"]'),chip=section.querySelector('.firma-chip');
   if(signature&&chip){
    el('span',sign.querySelector('.professional-state')?.textContent,chip);
    button(tx('Elegir firma','Choose signature','选择签名'),chip,()=>signature.focus());
   }
   const actions=el('div',undefined,copy,'acciones');
   for(const [selector,label,primary] of [
    ['[data-route="client-file"]',tx('Descargar archivo para el cliente','Download client file','下载客户文件'),true],
    ['#delivery3dPreview',tx('Ver como cliente','View as client','以客户身份查看'),false]
   ]){
    const target=section.querySelector(selector);
    if(!target)continue;
    const shortcut=button(label,actions,()=>section.querySelector(selector)?.click(),primary);
    shortcut.classList.toggle('professional-wine-action',primary);shortcut.disabled=target.disabled;
   }
  }
  dock();}
 function arrangeStudio(grid){
  const projectCards=[...grid.querySelectorAll('.professional-card[data-module="project"]')];
  if(projectCards[0]&&!projectCards[0].dataset.studioRole)projectCards[0].dataset.studioRole='identity';if(projectCards[1]&&!projectCards[1].dataset.studioRole)projectCards[1].dataset.studioRole='preferences';
  const nuevo=!section.querySelector('[data-group="studio-identity"]');
  const ident=groupSection(grid,'studio-identity',tx('Tu identidad profesional','Your professional identity','你的专业身份'),'professional-studio-group'),more=groupSection(grid,'studio-settings',tx('Más ajustes','More settings','更多设置'),'professional-studio-group');
  const pick=sel=>grid.querySelector(sel);
  const fill=(g,list)=>{const box=g.querySelector('.professional-group-items');let last=null;for(const c of list){if(!c)continue;if(last)putAfter(last,c);else putStart(box,c);last=c;}};
  fill(ident,[pick('[data-studio-role="identity"]'),pick('.professional-card[data-module="studio"]')]);fill(more,[pick('[data-studio-role="preferences"]'),pick('#catalogStudioCard')]);
  if(nuevo)grid.prepend(ident);putAfter(ident,more);
  const hero=pick('[data-module="studio-hero"]');putAfter(more,hero);
  const band=[...grid.querySelectorAll('.studio-hero-area')].find(w=>w.querySelector('[data-module="studio-vision"]'));putEnd(grid,band);}
 // Acción principal fija en el móvil (V2.4 · decisión aprobada): «Descargar archivo para el cliente» siempre a mano.
 // Es un atajo al MISMO botón de la tarjeta P7 (mismo manejador, mismo estado). Solo se oculta cuando ese botón está ENTERO
 // dentro de la zona útil del área, descontando la altura de la propia barra (auditoría Codex 23/11: antes bastaban 2 px).
 // La decisión no depende de si la barra se ve, así que no parpadea; si el foco estaba en el atajo, pasa al botón real.
 let dockSeen=null,dockH=80;
 function dock(){const real=section.querySelector('.professional-card [data-route="client-file"]');let bar=section.querySelector(':scope>.professional-dock');
  if(!real){bar?.remove();dockSeen?.disconnect();return;}
  if(!bar){bar=el('div',undefined,section,'professional-dock');const b=button(real.textContent,bar,()=>real.click(),true);b.dataset.dock='client-file';}
  const b=bar.querySelector('button');b.textContent=real.textContent;b.disabled=real.disabled;
  const h=bar.getBoundingClientRect().height;if(h>0)dockH=Math.ceil(h);
  dockSeen?.disconnect();
  dockSeen=new IntersectionObserver(es=>{for(const e of es){const covered=e.intersectionRatio>=0.999;
   if(covered&&!bar.classList.contains('is-covered')&&bar.contains(document.activeElement))real.focus({preventScroll:true});
   bar.classList.toggle('is-covered',covered);}},{root:section,rootMargin:`0px 0px -${dockH}px 0px`,threshold:[0,0.5,0.999,1]});
  dockSeen.observe(real);}
 // Solo la llegada de tarjetas o secciones reordena; imágenes, textos y estados internos no.
 const watch=new MutationObserver(list=>{if(arranging)return;if(list.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches('.professional-card,section,.studio-hero-area')))))requestAnimationFrame(arrange);});
 // Project-First A1: each output shows what Rubik already produced from this project, before any click. Previews
 // come from FloorPlanProjectPreview (real plan, real sheet, model axonometric, selected signature); every fact
 // stays as text; nothing is generated, saved or invented here.
 function figure(card,cls){const f=el('figure',undefined,undefined,'delivery-preview '+cls);(card.querySelector('.professional-state')||card.querySelector('h3')).after(f);return f;}
 const localName=v=>typeof nm==='function'?nm(v):v;
 // A2 automatic views: real frames of the presentation's own stops (FloorPlanProjectViews), held for this session.
 function viewsHint(){const V=window.FloorPlanProjectViews,st=V?.status();
  if(st==='stale')return tx('El proyecto cambió después de preparar las vistas: actualízalas para ver la versión actual.','The project changed after the views were prepared: update them to see the current version.','准备视图后项目已更改：请更新以查看当前版本。');
  if(st==='error')return V.error;
  return tx('Todavía no hay vistas preparadas: Rubik puede encuadrar la vista general y las estancias principales en la vista 3D real.','No views prepared yet: Rubik can frame the overview and the main rooms in the real 3D view.','尚未准备视图：Rubik 可在真实三维视图中取景总览和主要房间。');}
 function viewsGallery(parent,items,{caption,downloads=false}={}){
  const grid=el('div',undefined,parent,'project-view-gallery');grid.setAttribute('role','list');
  for(const v of items){const item=el('figure',undefined,grid,'project-view');item.setAttribute('role','listitem');const img=el('img',undefined,item,'project-view-image');img.src=v.dataUrl;img.alt=tx('Vista 3D real: ','Real 3D view: ','真实三维视图：')+v.label;el('figcaption',v.label,item);
   if(downloads){const b=route(item,tx('Descargar imagen','Download image','下载图片'),'view-'+v.id,()=>FloorPlanProjectViews.download(v.id));b.setAttribute('aria-label',tx('Descargar imagen: ','Download image: ','下载图片：')+v.label);
    // B2: an orientative AI render of this real view (only the image is sent; see FloorPlanAIRender).
    if(window.FloorPlanAIRender){const ai=route(item,tx('Render IA','AI render','AI 渲染'),'ai-'+v.id,()=>FloorPlanAIRender.open(v));ai.setAttribute('aria-label',tx('Render IA de: ','AI render of: ','AI 渲染：')+v.label);}}}
  if(caption)el('p',caption,parent,'project-view-caption');
  return grid;}
 function viewsAction(parent){const V=window.FloorPlanProjectViews;if(!V)return;const st=V.status(),n=V.plan()?.stops.length||0;
  const live=el('p',st==='busy'?tx('Preparando vistas en la vista 3D…','Preparing views in the 3D view…','正在三维视图中准备视图…'):'',parent,'project-view-status');live.id='projectViewsStatus';live.setAttribute('role','status');live.setAttribute('aria-live','polite');
  if(!n)return;
  const label=st==='ready'?tx('Actualizar vistas','Update views','更新视图'):tx(`Preparar ${n} vistas del proyecto`,`Prepare ${n} project views`,`准备 ${n} 个项目视图`);
  // While busy the button stays focusable (aria-disabled) so keyboard focus is not lost; it returns to it afterwards.
  const b=button(label,parent,async()=>{if(V.status()==='busy')return;await V.prepare((i,total)=>{const s=document.getElementById('projectViewsStatus');if(s)s.textContent=tx(`Preparando vista ${i} de ${total} en la vista 3D…`,`Preparing view ${i} of ${total} in the 3D view…`,`正在三维视图中准备第 ${i}/${total} 个视图…`);});
   const next=section.querySelector('[data-route="prepare-views"]');if(next&&(!document.activeElement||document.activeElement===document.body))next.focus();
   const s=document.getElementById('projectViewsStatus');if(s)s.textContent=V.status()==='ready'?tx(`${V.current().length} vistas preparadas.`,`${V.current().length} views prepared.`,`已准备 ${V.current().length} 个视图。`):V.error||'';});
  b.dataset.route='prepare-views';if(st==='busy')b.setAttribute('aria-disabled','true');}
 function projectFirst(grid,m,summary,projectContext){
  if(area==='deliver'){
   const at=id=>grid.querySelector('.professional-card[data-module="'+id+'"]');
   // Surface schedule: its first rows in miniature, from the same metric the card states.
   const schedule=at('surface-sheet');if(schedule){const f=figure(schedule,'delivery-document'),page=el('div',undefined,f,'delivery-page');page.setAttribute('aria-hidden','true');
    el('b',tx('Ficha de superficies','Area schedule','面积明细表'),page);el('span',localName(app.project.name),page,'delivery-page-sub');
    const rooms=m.levels.flatMap(l=>l.rooms).filter(r=>r.counted&&r.areaM2!==null).sort((a,b)=>b.areaM2-a.areaM2),list=el('ol',undefined,page);
    for(const r of rooms.slice(0,5)){const li=el('li',undefined,list);el('span',localName(r.name),li);el('span',Preview.areaNumber({areaM2:r.areaM2}),li);}
    if(rooms.length>5)el('span',tx(`+ ${rooms.length-5} estancias más`,`+ ${rooms.length-5} more rooms`,`另有 ${rooms.length-5} 个房间`),page,'delivery-page-more');
    el('figcaption',tx(`Recoge ${rooms.length} estancias con su superficie y el total. Se abre lista para imprimir.`,`Lists ${rooms.length} rooms with their area and the total. Opens ready to print.`,`列出 ${rooms.length} 个房间面积及合计，可直接打印。`),f);}
   // Sheet: the actual sheet document as FloorPlanSheet builds it with «Ajustar a la hoja».
   const sheetCard=at('sheet');let sheetOk=false;if(sheetCard){const f=figure(sheetCard,'delivery-sheet'),paper=el('div',undefined,f,'delivery-paper'),r=Preview.sheet(paper),state=sheetCard.querySelector('.professional-state');sheetOk=r.ok;
    if(r.ok){state.textContent=tx('Lista para revisar · ajustada a la hoja','Ready to review · fit to sheet','可供审阅 · 适合图纸');el('figcaption',[summary.scale==='real'?tx('Escala confirmada: también se puede imprimir a 1:50, 1:100 o 1:200.','Scale confirmed: it can also be printed at 1:50, 1:100 or 1:200.','比例已确认：也可按 1:50、1:100 或 1:200 打印。'):tx('Medidas orientativas: el plano no tiene calibración confirmada.','Indicative dimensions: the plan has no confirmed calibration.','尺寸仅供参考：平面图未经确认校准。'),summary.brand?tx(`Firmada por ${summary.brand.name}.`,`Signed by ${summary.brand.name}.`,`由 ${summary.brand.name} 签名。`):tx('Sin firma profesional.','No professional signature.','无专业签名。')].join(' '),f);}
    else{paper.remove();state.textContent=tx('No preparada','Not ready','未准备');el('figcaption',r.reason,f);}}
   const Views=window.FloorPlanProjectViews,ready=Views?.current()||[],when=Views?.takenAt?Views.takenAt.toLocaleTimeString(({es:'es-ES',en:'en-GB',zh:'zh-CN'})[LANG]||'es-ES',{hour:'2-digit',minute:'2-digit'}):'';
   // 3D presentation: the real overview frame once the views are prepared; until then a line scheme of the walls.
   const pres=at('presentation');if(pres){const overview=ready.find(v=>v.kind==='overview');
    if(overview){const f=figure(pres,'delivery-frame'),img=el('img',undefined,f,'project-view-image');img.src=overview.dataUrl;img.alt=tx('Vista general real de la vivienda en 3D','Real 3D overview of the home','住宅真实三维总览');el('figcaption',tx(`Vista general de la vista 3D real, preparada a las ${when}. La presentación recorre esta vista y ${ready.length-1} estancias.`,`Overview from the real 3D view, prepared at ${when}. The presentation tours it and ${ready.length-1} rooms.`,`真实三维总览，准备于 ${when}。展示包括此视图及 ${ready.length-1} 个房间。`),f);}
    else{const f=figure(pres,'delivery-axo');if(!Preview.axonometric(f,{label:tx('Esquema axonométrico del modelo de la planta activa','Axonometric scheme of the active floor model','当前楼层模型轴测示意')}))el('p',tx('Sin muros para dibujar el esquema.','No walls to draw the scheme.','没有可绘制的墙体。'),f,'professional-detail');el('figcaption',tx('Esquema del modelo a partir de los muros y su altura. No es un render: prepara las vistas para ver la vista 3D real.','Model scheme from the walls and their height. Not a render: prepare the views to see the real 3D view.','根据墙体及高度生成的模型示意，非渲染图；准备视图即可查看真实三维视图。'),f);}}
   // Images: the prepared views (real 3D frames). Without them, what each image will show and how to prepare it.
   const images=at('images');if(images){const f=figure(images,'delivery-images');if(ready.length)images.querySelector('.professional-state').textContent=tx(`${ready.length} vistas reales preparadas · plano 2D al pulsar`,`${ready.length} real views prepared · 2D plan on demand`,`已准备 ${ready.length} 个真实视图 · 二维平面按需生成`);
    if(ready.length)viewsGallery(f,ready,{caption:tx(`${ready.length} vistas reales de la vista 3D, preparadas a las ${when} en esta sesión.`,`${ready.length} real views from the 3D view, prepared at ${when} in this session.`,`${ready.length} 个真实三维视图，本次会话 ${when} 准备。`)});
    else{const row=el('div',undefined,f,'delivery-image-row');row.setAttribute('role','list');
     const tile=(title,draw,state)=>{const t=el('div',undefined,row,'delivery-image-tile');t.setAttribute('role','listitem');const box=el('div',undefined,t,'delivery-image-box');draw(box);el('b',title,t);el('span',state,t);};
     tile(tx('Plano 2D','2D plan','二维平面'),b=>Preview.plan(b),tx('Se genera al pulsar','Generated on demand','按需生成'));
     tile(tx('Vista 3D','3D view','三维视图'),b=>Preview.axonometric(b),tx('Se encuadra en 3D','Framed in 3D','在三维中取景'));
     const roof=(()=>{try{const b=sources();return (b?FloorPlanRoof.deriveBuilding(b.building,FloorPlanExterior,FloorPlanBuilding):FloorPlanRoof.deriveProject(app.project,FloorPlanExterior)).status==='available';}catch{return false;}})();
     tile(tx('Exterior','Exterior','外部'),b=>Preview.axonometric(b,{cls:'project-axo is-exterior'}),roof?tx('Fachadas y cubierta','Facades and roof','立面与屋顶'):tx('Fachadas; cubierta no disponible','Facades; roof unavailable','立面；屋顶不可用'));
     el('figcaption',viewsHint(),f);}
    viewsAction(images);}
   // Identity: the signature as the sheet and the presentation will carry it.
   const id=at('studio');if(id)Preview.signature(figure(id,'delivery-signature'),summary.brand,{caption:tx('Así firmará la lámina y la presentación','How the sheet and presentation will be signed','图纸与展示的签名效果')});
   // A4 dossier: one document composed from the outputs above; the card shows its cover and what it will contain.
   const docs=grid.querySelector('[data-group="documentation"] .professional-group-items');if(docs&&window.FloorPlanDossier){const D=FloorPlanDossier,c=D.contents({sheet:sheetOk}),labels={cover:tx('Portada con la firma','Cover with the signature','带签名的封面'),sheet:tx('Plano de distribución','Floor plan','平面布置图'),surfaces:tx('Superficies','Areas','面积'),orientation:tx('Orientación y sol','Orientation and sun','朝向与日照'),site:tx('Emplazamiento','Site','场地'),exterior:tx('Exterior','Exterior','外部'),views:tx('Imágenes 3D reales','Real 3D images','真实三维图片'),review:tx('Observaciones','Observations','意见')};
    const keys=Object.keys(labels),ready=keys.filter(k=>c.sections[k]);const dc=card(docs,tx('Dossier del proyecto','Project dossier','项目资料'),tx(`${ready.length} de ${keys.length} secciones con contenido real`,`${ready.length} of ${keys.length} sections with real content`,`${ready.length}/${keys.length} 个部分有真实内容`));dc.classList.add('dossier-card');dc.dataset.module='dossier';
    const f=figure(dc,'delivery-dossier'),cover=el('div',undefined,f,'dossier-mini');cover.setAttribute('aria-hidden','true');el('small',summary.brand?summary.brand.name:tx('Sin firma','No signature','无签名'),cover);el('b',localName(app.project.name),cover);
    const overview=ready.includes('views')?c.views.find(v=>v.kind==='overview'):null;if(overview){const i=el('img',undefined,cover);i.src=overview.dataUrl;i.alt='';}else Preview.plan(cover);el('span',Preview.areaNumber(summary),cover);
    const list=el('ul',undefined,f,'dossier-checklist');for(const k of keys){const li=el('li',labels[k],list,c.sections[k]?'is-ready':'is-missing');li.prepend(el('span',c.sections[k]?'✓ ':'· ',undefined));if(!c.sections[k])el('small',' — '+({views:tx('prepara las vistas','prepare the views','请准备视图'),orientation:tx('configura el norte','set north','设置北向'),site:tx('sin parcela','no parcel','无地块'),review:tx('sin observaciones','no observations','无意见'),sheet:tx('abre la planta 2D','open the 2D floor','打开二维楼层'),surfaces:tx('sin superficie','no area','无面积')})[k],li);}
    el('figcaption',tx('Las secciones sin datos se omiten o lo indican. Elige el estilo al abrirlo: técnico, cliente, inmobiliario o estudio.','Sections without data are left out or say so. Choose the style when opening it: technical, client, real estate or studio.','无数据的部分会省略或注明。打开时可选择风格。'),f);
    route(dc,tx('Preparar dossier','Prepare dossier','准备资料'),'dossier',()=>D.open());}
   // C4 economic dossier: the budget prepared in Presupuestar, presented for the professional or the client. The card reads the same report; it never edits or saves.
   if(docs&&window.FloorPlanEconomicDossierUI){const U=FloorPlanEconomicDossierUI,cs=U.cardState(),eur=v=>v===null||v===undefined?'—':v.toLocaleString(({es:'es-ES',en:'en-GB',zh:'zh-CN'})[LANG]||'es-ES',{style:'currency',currency:'EUR'});
    const st=cs.state==='none'?tx('Sin presupuesto preparado','No budget prepared','尚未准备预算'):cs.state==='empty'?tx('Presupuesto sin partidas','Budget without items','预算无项目'):cs.state==='complete'?tx(`${cs.items} partidas · total con IVA ${eur(cs.gross)}`,`${cs.items} items · total incl. VAT ${eur(cs.gross)}`,`${cs.items} 项 · 含税总额 ${eur(cs.gross)}`):tx(`${cs.items} partidas · total no definitivo · ${cs.issues} aviso(s)`,`${cs.items} items · total not final · ${cs.issues} warning(s)`,`${cs.items} 项 · 总额非最终 · ${cs.issues} 个提示`);
    const ec=card(docs,tx('Dossier económico','Economic dossier','经济资料'),st);ec.classList.add('economic-card');ec.dataset.module='economic-dossier';ec.dataset.state=cs.state;
    const f=figure(ec,'delivery-economic');el('p',cs.state==='none'?tx('Prepara el presupuesto en Presupuestar para presentarlo aquí en versión profesional o para el cliente.','Prepare the budget in Budget to present it here for the professional or the client.','请先在“预算”中准备预算。'):tx('Mismas cifras del presupuesto en dos versiones: profesional (detalle y trazabilidad) y cliente (resumen claro). Imprime o guarda en PDF; exporta CSV, JSON o BC3.','The same budget figures in two versions: professional (detail and traceability) and client (clear summary). Print or save as PDF; export CSV, JSON or BC3.','同一预算的两个版本：专业与客户。'),f,'professional-detail');
    route(ec,tx('Preparar dossier económico','Prepare economic dossier','准备经济资料'),'economic-dossier',()=>U.open(),cs.state!=='none');
    {const r=route(ec,tx('Los precios se revisan en S1 · Presupuesto','Prices are reviewed in S1 · Budget','价格在 S1 · 预算 中审核'),'economic-review',()=>window.FloorPlanProfessionalUI?.open('budget'));r.classList.add('professional-link');}}
   // B1 client file: one self-contained HTML the professional sends; the client's observations come back as a file.
   const exp=grid.querySelector('[data-group="experience"] .professional-group-items');if(exp&&window.FloorPlanClientShare&&window.FloorPlanDossier){const c=FloorPlanDossier.contents({sheet:sheetOk}),n=(FloorPlanProjectViews?.current()||[]).length;
    // Decisión de Juanma (14/12, corte 4): el estado de P7 nombra las piezas que faltan en vez de «Listo para enviar».
    const faltan=[[c.sections.views,tx('vistas','views','视图')],[c.sections.sheet,tx('plano firmado','signed plan','签名平面图')],[c.sections.surfaces,tx('superficies','areas','面积')],[c.sections.orientation,tx('orientación','orientation','朝向')]].filter(([ok])=>!ok).map(([,label])=>label);
    const sc=card(exp,tx('Archivo para tu cliente','File for your client','客户文件'),faltan.length?tx('Faltan: ','Missing: ','缺少：')+faltan.join(', ')+tx(' · se puede enviar sin ellas',' · it can be sent without them',' · 仍可发送'):tx('Listo para enviar · sin servidor','Ready to send · no server','可发送 · 无需服务器'));sc.classList.add('share-card');sc.dataset.module='client-file';
    retitle(sc,tx('Entrega al cliente','Client delivery','\u4ea4\u4ed8\u7ed9\u5ba2\u6237'));
    const list=el('ul',undefined,figure(sc,'delivery-share'),'dossier-checklist');
    for(const [ok,label,miss] of [[c.sections.views,tx(`${n} vistas 3D reales`,`${n} real 3D views`,`${n} 个真实三维视图`),tx('sin vistas: prepáralas en Imágenes','no views: prepare them in Images','无视图：请在图片中准备')],[c.sections.sheet,tx('Plano firmado','Signed plan','签名平面图'),tx('abre la planta 2D','open the 2D floor','打开二维楼层')],[c.sections.surfaces,tx('Superficies por estancia','Areas by room','各房间面积'),tx('sin superficie','no area','无面积')],[c.sections.orientation,tx('Orientación y sol','Orientation and sun','朝向与日照'),tx('configura el norte','set north','设置北向')],[true,tx('Formulario para que te devuelva sus observaciones','Form so the client returns observations','客户意见回传表单'),'']]){
     const li=el('li',undefined,list,ok?'is-ready':'is-missing');li.append(el('span',ok?'✓ ':'· '),label);if(!ok&&miss)el('small',' — '+miss,li);}
    detail(sc,tx('Un único archivo HTML que se abre en cualquier navegador, sin conexión ni instalación. Lo envías tú por email o WhatsApp; Rubik no sube nada. Sus observaciones vuelven como archivo para «Observaciones del cliente».','A single HTML file that opens in any browser, offline, without installing anything. You send it by e-mail or WhatsApp; Rubik uploads nothing. Observations come back as a file for «Client observations».','单个 HTML 文件，可离线在任何浏览器打开。由您通过邮件或 WhatsApp 发送；Rubik 不上传任何内容。'));
    const status=el('p','',sc,'project-view-status');status.setAttribute('role','status');
    // H-02 (examen Casa Almendro): si la prueba privada está desactivada, el aviso da el motivo real que ya explica su tarjeta
    // (p. ej. un edificio de varias plantas, V07) en lugar de pedir abrir el 3D, que no lo resuelve.
    // AE-2 · P7 reúne los tres medios: ver como cliente (la prueba privada de P3), el HTML sin conexión y el enlace.
    route(sc,tx('Ver como cliente','View as client','\u4ee5\u5ba2\u6237\u8eab\u4efd\u67e5\u770b'),'client-view',()=>{const b=document.getElementById('delivery3dPreview');if(!b||b.disabled)throw Error(document.getElementById('delivery3dMessage')?.textContent.trim()||tx('La vista del cliente necesita el 3D del proyecto: abre la vista 3D y vuelve a intentarlo.','The client view needs the project 3D: open the 3D view and try again.','\u5ba2\u6237\u89c6\u56fe\u9700\u8981\u9879\u76ee\u4e09\u7ef4\uff1a\u8bf7\u6253\u5f00\u4e09\u7ef4\u89c6\u56fe\u540e\u91cd\u8bd5\u3002'));b.click();});
    route(sc,tx('Descargar archivo para el cliente','Download file for the client','下载客户文件'),'client-file',async()=>{status.textContent=tx('Preparando el archivo…','Preparing the file…','正在准备文件…');try{const out=await FloorPlanClientShare.download();status.textContent=tx(`Archivo descargado (${(out.bytes/1048576).toLocaleString('es-ES',{maximumFractionDigits:1})} MB, versión ${out.versionCode}).`,`File downloaded (${(out.bytes/1048576).toFixed(1)} MB, version ${out.versionCode}).`,`文件已下载（${(out.bytes/1048576).toFixed(1)} MB，版本 ${out.versionCode}）。`);}catch(e){status.textContent=e.message||String(e);}});
    if(window.RubikRenovationClient){
     route(sc,tx('Entregar revisión de reforma','Deliver renovation revision','Deliver renovation revision'),'client-renovation',()=>window.RubikRenovationClient.open());
    }
    if(window.FloorPlanShareLink){detail(sc,tx('O publícalo como enlace (con el vídeo del recorrido si lo has grabado): cualquiera con el enlace podrá verlo.','Or publish it as a link (with the tour video if you recorded it): anyone with the link can see it.','或发布为链接（可含漫游视频）：任何拥有链接的人都可查看。'));route(sc,tx('Publicar enlace para el cliente','Publish link for the client','发布客户链接'),'client-link',()=>FloorPlanShareLink.open());}}
   // Readiness: one honest line under the project, naming each output by the same state its card shows.
   const review=reviewCounts(),states=FloorPlanProjectVisual.deliveryStates({summary,sheet:{ok:sheetOk},building:FloorPlanBuildingUI?.status?.().state==='pending'?'pending':null,review,images:ready}).states;
   const names={'surface-sheet':tx('ficha','schedule','明细表'),sheet:tx('lámina','sheet','图纸'),presentation:tx('presentación 3D','3D presentation','三维展示'),images:tx('imágenes','images','图片'),review:tx('observaciones','observations','意见'),identity:tx('firma profesional','professional signature','专业签名')};
   const of=state=>Object.keys(names).filter(k=>states[k]===state).map(k=>names[k]).join(', ');
   if(projectContext)el('p',[[tx('Listo para revisar','Ready to review','可审阅'),of('ready')],[tx('Con avisos','With warnings','有提醒'),of('review')],[tx('Se genera al pulsar','Generated on demand','按需生成'),of('generate')],[tx('Falta','Missing','缺少'),of('missing')],[tx('Presupuesto','Budget','预算'),tx('no disponible todavía','not yet available','暂不可用')]].filter(([,v])=>v).map(([k,v])=>k+': '+v).join(' · '),projectContext.querySelector('.project-context-copy'),'project-context-ready');
  }
  if(area==='analyze'&&window.FloorPlanSitePreview){
   // A3: orientation, sun and site drawn on the project itself; each figure keeps its facts as text.
   const SP=FloorPlanSitePreview,d=SP.data(),at=id=>grid.querySelector('.professional-card[data-module="'+id+'"]');
   const o=at('orientation');if(o){const f=figure(o,'site-figure');SP.orientedPlan(f,d.site.northOffsetDeg);if(d.facades.sectors)SP.rose(f,d.facades);el('figcaption',SP.facadeLine(d.facades),f);
    if(d.sun.status==='available-orientative'){const g=figure(o,'site-figure is-sun');f.after(g);SP.sunChart(g,d.sun);const t=el('div',undefined,g);SP.sunTable(t,d.sun);el('figcaption',tx('Recorrido orientativo del sol en la ubicación del proyecto (SunCalc). No considera relieve ni edificios vecinos.','Orientative sun path at the project location (SunCalc). Terrain and neighbouring buildings are not considered.','项目位置的参考太阳轨迹（SunCalc），不考虑地形及邻近建筑。'),g);}}
   const e=at('territory');if(e&&d.siteView.status!=='unavailable'){const f=figure(e,'site-figure');SP.siteDiagram(f,d.siteView);el('figcaption',tx(`Parcela de ${d.siteView.parcelAreaM2.toLocaleString('es-ES',{maximumFractionDigits:1})} m²`,`${d.siteView.parcelAreaM2.toLocaleString('en-GB',{maximumFractionDigits:1})} m² parcel`,`地块 ${d.siteView.parcelAreaM2} m²`)+(d.siteView.building?tx(` con la huella colocada (${d.siteView.footprintAreaM2.toLocaleString('es-ES',{maximumFractionDigits:1})} m²).`,` with the placed footprint (${d.siteView.footprintAreaM2} m²).`,`，已定位轮廓 ${d.siteView.footprintAreaM2} m²。`):d.siteView.reason==='footprint'?tx('; sin huella demostrable para colocar.','; no provable footprint to place.','；无可证明轮廓。'):tx('; el edificio aún no está colocado.','; the building is not placed yet.','；建筑尚未定位。')),f);}
   if(projectContext){const b=route(projectContext.querySelector('.project-context-copy'),tx('Ver informe de orientación y emplazamiento','View orientation and site report','查看朝向与场地报告'),'site-report',()=>SP.openReport());b.classList.add('project-context-action');}
  }
  if(area==='analyze'&&projectContext){
   // The surface figure read on the plan: rooms in the total vs. outside it (also stated as text above).
   const legend=el('p',undefined,projectContext.querySelector('.project-context-copy'),'project-context-legend');legend.removeAttribute('aria-hidden');
   el('span',tx('En el cómputo','In the total','计入'),legend,'legend-counted');if(summary.roomsExcluded)el('span',tx('Fuera del cómputo','Outside the total','不计入'),legend,'legend-excluded');
   const report=projectContext.querySelector('[data-route="site-report"]');if(report)legend.after(report);
   if(report&&(!site()?.location||site()?.northOffsetDeg===undefined||!site()?.parcel)){
    const info=el('div',tx('Informe parcial','Partial report','部分报告'),projectContext.querySelector('.project-context-copy'),'ana-requirements');
    const jump=(id,text)=>button(text,info,()=>section.querySelector('[data-route="'+id+'"]')?.click());
    if(!site()?.location||site()?.northOffsetDeg===undefined)jump('orientation',tx('Definir norte y ubicación','Set north and location','设置朝向与位置'));
    if(!site()?.parcel)jump('territory',tx('Añadir parcela','Add parcel','添加地块'));
   }
   const drawing=projectContext.querySelector('svg,canvas,img');
   if(drawing){const zoom=button(tx('Ampliar plano','Expand plan','放大平面图'),legend,()=>{
    const expanded=projectContext.classList.toggle('ana-expanded');
    zoom.textContent=expanded?tx('Reducir plano','Reduce plan','缩小平面图'):tx('Ampliar plano','Expand plan','放大平面图');zoom.setAttribute('aria-expanded',String(expanded));
   })}
   const links=el('nav',undefined,undefined,'ana-jumps');projectContext.before(links);
   for(const [id,title] of [['areas',tx('Medidas','Measures','尺寸')],['orientation',tx('Sol','Sun','日照')],['territory',tx('Parcela','Site','地块')],['exterior',tx('Exterior','Exterior','外观')]]){
    button(title,links,()=>{const b=section.querySelector('[data-route="'+id+'"]');b?.closest('.professional-card')?.scrollIntoView({block:'start'});b?.focus({preventScroll:true})});
   }
  }
  if(area==='studio'){
   const frame=document.createDocumentFragment();Preview.context(frame,summary,{variant:'compact',caption:tx('Tu firma se aplica a','Your signature applies to','您的签名适用于')});grid.before(frame);
   // The real sheet of this project with the selected signature: the identity applied to something recognisable.
   const forProject=grid.querySelector('.professional-card');if(forProject){const f=el('figure',undefined,forProject,'delivery-preview delivery-sheet studio-sheet'),paper=el('div',undefined,f,'delivery-paper'),r=Preview.sheet(paper);
    if(r.ok)el('figcaption',summary.brand?tx(`Así aparece ${summary.brand.name} en la lámina de este proyecto.`,`This is how ${summary.brand.name} appears on this project's sheet.`,`${summary.brand.name} 在本项目图纸上的效果。`):tx('Así sale hoy la lámina, sin firma. Elige un perfil para ver tu marca aplicada.','This is the sheet today, without a signature. Choose a profile to see your brand applied.','这是目前未签名的图纸。选择配置以查看品牌效果。'),f);
    else{paper.remove();el('figcaption',r.reason,f);}}
  }
 }
 let origin,seen=null;
 function facadeLabel(on){
  const orbit=document.querySelector('[data-mode="orbit"]');
  if(orbit)orbit.textContent=on?tx('Vista lateral','Side view','侧视图'):tx('Vista aérea','Aerial view','鸟瞰');
 }
 document.addEventListener('click',event=>{
  if(!back.hidden&&back.classList.contains('ana-facade')&&event.target.closest('#vTop,#vIso,#viewSeg,[data-mode],#roofToggle')){
   facadeLabel(false);back.classList.remove('ana-facade');back.children[1]?.remove();
  }
 },true);
 const back=el('div',undefined,document.querySelector('#stage'),'ana-back');back.hidden=true;
 const token=()=>[app.entryInfo?.()?.id,app.project.id,JSON.stringify(app.project.walls)].join('|');
 function remember(id){
   origin={id,y:section.scrollTop,key:token()};
 }
 document.querySelector('#viewSeg')?.addEventListener('click',()=>{back.classList.remove('ana-facade');back.children[1]?.remove()});
 section.addEventListener('click',ev=>{
   const b=ev.target.closest('[data-route]');
   if(area==='analyze'&&b)remember(b.dataset.route);
 },true);
 function offerReturn(){
   back.replaceChildren();back.hidden=true;back.classList.remove('ana-facade');
   if(!origin||origin.key!==token())return;
   const source=origin;
   button(tx('← Analizar','← Analyze','← 分析'),back,()=>{
     if(document.querySelector('#traceHidePanel')?.offsetWidth)document.querySelector('#traceHidePanel').click();
     open('analyze');
     requestAnimationFrame(()=>{section.scrollTop=source.y;section.querySelector('[data-route="'+source.id+'"]')?.focus({preventScroll:true})});
   });
   back.hidden=false;
 }
 async function facade(parapet=false){
   const key=token();finish();if(typeof select==='function')select(null);
   if(app.viewMode!=='3d')await setView('3d');
   if(key!==token()||area!=='design')return;
   const b=sources(),roof=b?FloorPlanRoof.deriveBuilding(b.building,FloorPlanExterior,FloorPlanBuilding):FloorPlanRoof.deriveProject(app.project,FloorPlanExterior);
   // Sin cubierta calculable, el mismo botón explica el motivo (el peto lleva su propia nota en el Inspector).
   if((roof.status==='available'||!parapet)&&document.querySelector('#roofToggle')?.getAttribute('aria-pressed')==='false')document.querySelector('#roofToggle').click();
   let side=0;back.classList.add('ana-facade');facadeLabel(true);
   const look=()=>window.View3D.inspectFacade(side);
   await look();
   if(key!==token()||area!=='design')return;
   seen=key;
   if(parapet){
     showProperties('roof-parapet');
     if(roof.status!=='available'){
       const panel=document.querySelector('[data-group="roof-parapet"]');
       if(panel&&!panel.querySelector('.ana-note'))panel.querySelector('summary').after(el('p',tx('Sin cubierta calculable. La sección de altura es orientativa y el peto no se verá en 3D.','Roof unavailable. Height diagram only, no 3D parapet.','无法计算屋顶，仅显示示意高度。'),null,'ana-note'));
     }
   }
   const rotate=button('',back,()=>{side=(side+1)%4;update();look()});
   function update(){rotate.textContent=tx('Fachada ','Facade ','立面 ')+(side+1)+'/4 ↻'}
   update();
 }
 function showProperties(group){finish();if(typeof select==='function')select(null);drawer('panel',true);const d=document.querySelector('[data-group="'+group+'"]');if(d){d.open=true;d.scrollIntoView({block:'nearest'});d.querySelector('summary').focus();}}
 async function view3d(exterior=false){finish();if(app.viewMode!=='3d')await setView('3d');if(exterior&&document.querySelector('#roofToggle').getAttribute('aria-pressed')!=='true')document.querySelector('#roofToggle').click();}
 function reviewCounts(){try{const s=JSON.parse(app.storage.getItem('rubik-review-v1')||'{}')[app.project.id];return {pending:(s?.received||[]).reduce((n,r)=>n+r.doc.notes.filter(x=>r.decisions[x.id]==='pending').length,0),written:s?.draft?.notes?.length||0};}catch{return {pending:0,written:0,error:true};}}
 function reviewState(){const {pending,written,error}=reviewCounts();if(error)return tx('Estado de observaciones no disponible','Observation status unavailable','意见状态不可用');return pending?tx(`${pending} observaciones pendientes`,`${pending} pending observations`,`${pending} 条待处理意见`):written?tx(`${written} observaciones redactadas`,`${written} written observations`,`${written} 条已写意见`):tx('Sin observaciones pendientes','No pending observations','暂无待处理意见');}
 function identity(parent,primary=false){const inStudio=area==='studio',snap=FloorPlanBrandUI.snapshot(),p=snap?.profile;const c=card(parent,inStudio?tx('Para este proyecto','For this project','当前项目'):tx('Identidad de la entrega','Delivery identity','交付身份'),p?p.name:tx('Sin marca seleccionada','No brand selected','未选择品牌'));if(p){detail(c,(p.logo?tx('Logo configurado','Logo configured','已设置标志'):tx('Sin logo','No logo','无标志'))+(p.email?' · '+p.email:''));}else detail(c,tx('Usa una identidad guardada en este navegador. No tendrás que escribirla en cada entrega.','Reuse an identity saved in this browser.','复用保存在本浏览器中的身份。'));const choice=FloorPlanBrandUI.profileSelect(()=>render(false));choice.element.id='professionalBrandChoice';choice.select.dataset.route='studio-profile';c.append(choice.element);if(inStudio)detail(c,tx('La selección «Firmar con» se aplica sólo a este proyecto.','The signature selection applies only to this project.','签名选择仅适用于当前项目。'));else route(c,tx('Configurar Mi estudio','Configure my studio','配置事务所'),'studio',()=>FloorPlanBrandUI.open(),primary);return c;}
 function budgetActions(grid){
   const bar=el('div',undefined,undefined,'pre-actions');
   const hero=section.querySelector('.pres-hero')||grid;hero.before(bar);
   const summary=window.FloorPlanBudgetUI?.summary();
   if(summary){
     const n=summary.lines.length,priced=n-summary.totals.unpricedItemIds.length;
     el('strong',tx('Con precio','Priced','已定价')+' · '+priced+'/'+n+'  ·  '+tx('Sin revisar','Unreviewed','待审核')+' '+summary.totals.unreviewedPriceItemIds.length,bar);
   }
   const jump=(title,key)=>button(title,bar,()=>grid.querySelector('[data-route="'+key+'"]')?.click());
   jump(tx('Editar partidas','Edit items','编辑条目'),'budget-edit');
   jump(tx('Ofertas por partidas','Item quotes','条目询价'),'budget-rfq');
   jump(tx('Visita de obra','Site visit','现场勘查'),'budget-site-visit');
   jump(tx('Plan de obra','Work plan','施工计划'),'construction-plan');
   el('small',tx('El progreso refleja tareas completadas. Los importes dependen de las partidas valoradas.','Progress measures tasks. Amounts depend on priced items.','进度表示已完成的任务，金额取决于定价。'),bar);
 }
 function budget(parent){
  // C1: quantities first (geometry → quantities → items → prices).
  if(window.FloorPlanQuantityUI){let t=null;try{t=FloorPlanQuantityUI.schedule().totals;}catch{}const q=card(parent,tx('Cantidades del proyecto','Project quantities','项目工程量'),t?tx(`${t.floorM2===null?'—':t.floorM2.toLocaleString('es-ES')} m² útiles · ${t.walls.lengthM===null?'—':t.walls.lengthM.toLocaleString('es-ES')} m de muro · ${t.openings-(t.openingsByKind?.opening||0)} carpinterías${t.openingsByKind?.opening?` · ${t.openingsByKind.opening} huecos de paso`:''}`,`${t.floorM2} m² usable · ${t.walls.lengthM} m of wall · ${t.openings-(t.openingsByKind?.opening||0)} doors and windows${t.openingsByKind?.opening?` · ${t.openingsByKind.opening} open passages`:''}`,`${t.floorM2} m² · ${t.walls.lengthM} m 墙 · ${t.openings-(t.openingsByKind?.opening||0)} 门窗${t.openingsByKind?.opening?` · ${t.openingsByKind.opening} 门洞`:''}`):tx('Sin geometría suficiente','Not enough geometry','几何不足'));detail(q,tx('Superficies por estancia, pavimentos, muros, carpinterías y mobiliario, con su estado. Se descargan en CSV para tu hoja de cálculo.','Areas by room, floor finishes, walls, doors and windows and furniture, with their status. Download them as CSV for your spreadsheet.','各房间面积、地面、墙体、门窗和家具，可下载 CSV。'));route(q,tx('Ver cantidades','View quantities','查看工程量'),'quantities',()=>FloorPlanQuantityUI.open());}
const sumB=window.FloorPlanBudgetUI?.summary(),tot=sumB?.totals;const c=card(parent,tx('Presupuesto','Budget','预算'),sumB?tx(`${sumB.lines.length} partidas desde las cantidades · ${tot.unpricedItemIds.length} sin precio · ${tot.unreviewedPriceItemIds.length} sin revisar`,`${sumB.lines.length} items from quantities · ${tot.unpricedItemIds.length} without price · ${tot.unreviewedPriceItemIds.length} not reviewed`,`${sumB.lines.length} 个条目`):tx('Presupuesto no disponible','Budget unavailable','预算不可用'));detail(c,tx('Partidas generadas desde las cantidades del proyecto. Pones tú los precios (o los de tu tarifa), la merma y el IVA, y marcas cada precio como revisado. Se descarga en CSV y JSON.','Items generated from the project quantities. You set prices (or your tariff\'s), waste and VAT, and mark each price reviewed. Download as CSV and JSON.','根据项目数量生成条目。'));if(window.FloorPlanBudgetUI)route(c,tx('Abrir presupuesto','Open budget','打开预算'),'budget-edit',()=>FloorPlanBudgetUI.open());route(c,tx('Consultar superficies del proyecto','View project areas','查看项目面积'),'budget-surfaces',()=>FloorPlanSurfaceSheet.open());
 if(window.RubikSiteVisit){
   route(c,tx('Revisar partidas y fichas por zona','Review items and product sheets by zone','按区域查看条目和产品资料'),'budget-zone-products',()=>window.RubikSiteVisit.products());
   route(c,tx('Solicitar por partidas','Request by item','按条目询价'),'budget-rfq',()=>FloorPlanBudgetUI.open({target:'quotes'}));
   detail(c,tx('Por partidas puedes agrupar cantidades y comparar proveedores. Para pedir una oferta desde las notas, usa Solicitar oferta.','Group items to compare suppliers or request a quote from visit notes.','合并条目比较供应商，或使用现场记录询价。'));
   route(c,tx('Solicitar oferta','Request a quote','询价'),'budget-site-visit',()=>window.RubikSiteVisit.open('report'));
   detail(c,tx('Elige fichas comprobadas y descarga la solicitud para el instalador. Las partidas y los precios se mantienen como están.','Select checked records and download a request for the installer. Budget items and prices remain unchanged.','勘查报告仅供询价。'));
 }
 const definitions=el('details',undefined,parent,'professional-legend');el('summary',tx('¿Qué significan estos estados?','What do these states mean?','这些状态是什么意思？'),definitions);const dl=el('dl',undefined,definitions);for(const [term,desc]of [[tx('Cantidad automática','Automatic quantity','自动数量'),tx('Calculado desde el proyecto cuando su geometría permite demostrarlo.','Calculated from demonstrable project geometry.','根据可证明的项目几何计算。')],[tx('Precio de referencia','Reference price','参考价格'),tx('Referencia importada; no es un precio definitivo.','Imported reference; not a final price.','导入参考，不是最终价格。')],[tx('Precio propio','Own price','自有价格'),tx('Valor introducido expresamente por el profesional.','Value explicitly entered by the professional.','专业人员明确输入的值。')],[tx('✓ Precio revisado','✓ Reviewed price','✓ 已审核价格'),tx('Decisión profesional explícita; Rubik no certifica el coste real.','Explicit professional decision; Rubik does not certify actual cost.','专业人员明确决定，Rubik 不认证实际成本。')]]){el('dt',term,dl);el('dd',desc,dl);}
 const f=el('div',undefined,c,'professional-budget-note');el('h4',tx('Fuentes de precios','Price sources','价格来源'),f);detail(f,window.FloorPlanReferencePricesUI?tx('Disponibles: precio propio, tarifa del estudio y precios de referencia de las bases de precios que aportes, siempre con tu confirmación.','Available: own price, studio tariff and reference prices from the price bases you provide, always with your confirmation.','可用：自有价格、工作室价目及您提供的价格库参考价格。'):tx('Disponibles: precio propio y tarifa del estudio (en este navegador). La importación de precios de referencia todavía no está disponible.','Available: own price and studio tariff (in this browser). Importing reference prices is not available yet.','可用：自有价格和工作室价目。参考价格导入尚不可用。'));
 const technical=el('details',undefined,f,'professional-source-details'),summary=el('summary',tx('Detalles técnicos sobre fuentes','Technical source details','来源技术详情'),technical);summary.setAttribute('aria-expanded','false');technical.addEventListener('toggle',()=>summary.setAttribute('aria-expanded',String(technical.open)));
 detail(technical,tx('Los archivos BC3 se leen en este navegador desde «Abrir presupuesto» o «Precios de referencia»; RUBIK no los sube ni los guarda. La BCCA gestionada por RUBIK no está conectada ni se descarga automáticamente mientras su permiso no esté documentado.','BC3 files are read in this browser from «Open budget» or «Reference prices»; RUBIK neither uploads nor keeps them. RUBIK-managed BCCA is not connected or downloaded while its permission is not documented.','BC3 文件在本浏览器中读取。由 RUBIK 管理的 BCCA 尚未连接。'));detail(technical,tx('El presupuesto se descarga en CSV, JSON y BC3 desde «Abrir presupuesto». Lo que se presenta es siempre un presupuesto previsto, no un coste certificado.','The budget downloads as CSV, JSON and BC3 from «Open budget». It is always a planned budget, not a certified cost.','预算可从“打开预算”下载 CSV、JSON 和 BC3。'));}

 let imagesScreen=false;
 function render(focus=true){if(section.hidden)return;imagesScreen=false;const activeRoute=document.activeElement?.dataset.route;const headingFocused=document.activeElement?.id==='professionalTitle';section.replaceChildren();const head=el('div',undefined,section,'professional-head');button(tx('← Volver a Diseñar','← Return to Design','← 返回设计'),head,close);const context=el('div',undefined,head);el('small',area==='studio'?tx('Configuración de este navegador','Browser settings','本浏览器设置'):typeof nm==='function'?nm(app.project.name):app.project.name,context);const title=el('h1',area==='deliver'?tx('Entregar al cliente','Deliver to the client','交付给客户'):titles()[area],context);title.id='professionalTitle';title.tabIndex=-1;
 const questions={analyze:tx('Comprueba las medidas y el contexto antes de decidir.','Check measurements and context before deciding.','决策前检查尺寸和环境。'),budget:tx('Cantidades del proyecto y presupuesto con tus precios, revisados por ti.','Project quantities and a budget with your prices, reviewed by you.','了解数量、价格来源和待审核内容。'),deliver:tx('Prepara el resultado que recibirá tu cliente. Elige una salida y revisa su contenido.','Prepare what your client will receive. Choose an output and review it.','准备客户将收到的成果。选择输出并检查内容。'),studio:tx('Reutiliza tu identidad profesional en las entregas. Los datos se guardan en este navegador.','Reuse your professional identity in deliveries. Data stays in this browser.','在交付中复用专业身份。数据保存在本浏览器。')};el('p',questions[area],section,'professional-intro');const grid=el('div',undefined,section,'professional-grid'),m=metrics(),s=site();
 if(area==='analyze'){
  const c=card(grid,tx('Medidas y superficies','Measurements and areas','尺寸与面积'),areaText(m));detail(c,app.project.scale.confidence==='real'?tx('Escala confirmada en el modelo','Scale confirmed in the model','模型比例已确认'):tx('Escala sin calibración confirmada','Scale has no confirmed calibration','比例未经确认校准'));route(c,tx('Revisar superficies','Review areas','检查面积'),'areas',()=>FloorPlanSurfaceSheet.open());route(c,tx('Estancias y pavimentos','Rooms and flooring','房间与地面'),'floors',()=>showProperties('areas'));route(c,tx('Abrir herramientas de calibración','Open calibration tools','打开校准工具'),'calibration',()=>{finish();if(app.viewMode==='3d')setView('2d').then(()=>document.querySelector('#traceBtn').click());else document.querySelector('#traceBtn').click();});
  if(window.FloorPlanPdfMeasurementUI)route(c,tx('Medir sobre plano PDF','Measure on PDF plan','测量 PDF 图纸'),'pdf-measurement',()=>window.FloorPlanPdfMeasurementUI.open());
  const rooms=el('details',undefined,c,'ana-rooms');el('summary',tx('Localizar estancia','Locate room','定位房间'),rooms);
  for(const r of app.project.rooms)button(window.FloorPlanDisplayName(r.name,r.family),rooms,()=>{remember('floors');FloorPlanPlanAnalysisUI.locateRoom(r.id)});
  const o=card(grid,tx('Orientación y sol','Orientation and sun','朝向与日照'),s.northOffsetDeg===undefined?tx('Norte sin configurar','North not configured','未配置北向'):tx(`Norte ${s.northOffsetDeg}°`,`North ${s.northOffsetDeg}°`,`北向 ${s.northOffsetDeg}°`));detail(o,s.location?tx('Ubicación y zona horaria definidas','Location and timezone set','位置与时区已配置'):tx('Ubicación sin configurar','Location not configured','未配置位置'));route(o,tx('Configurar orientación','Configure orientation','配置朝向'),'orientation',()=>FloorPlanSolarUI.open());route(o,tx('Ver estudio solar','View sun study','查看日照研究'),'sun',()=>FloorPlanSolarUI.study());
  if(window.RubikSiteVisit){const visit=route(c,tx('Revisar visita de obra','Review site visit','查看现场勘查'),'site-visit',()=>window.RubikSiteVisit.open('review'));
   const state=el('p',undefined,c,'ana-note');
   window.RubikSiteVisit.summary().then(v=>{if(v&&visit.isConnected)state.textContent=(v.notes||v.items?tx('Continuar visita','Resume visit','继续访问'):tx('Iniciar visita','Start visit','开始访问'))+' · '+v.notes+tx(' notas · ',' notes · ',' 条笔记 · ')+v.items+tx(' fichas',' records',' 项')}).catch(()=>{state.textContent=tx('Revisa el almacenamiento local','Check local storage','检查本地存储')});
  }
  if(window.FloorPlanPlanAnalysisUI){
   route(c,tx('Comprobar el plano','Check the plan','检查平面图'),'plan-check',()=>FloorPlanPlanAnalysisUI.open('plan'));
   route(o,tx('Sol directo por estancia','Direct sun by room','各房间直射阳光'),'room-sun',()=>FloorPlanPlanAnalysisUI.open('sun'));
  }
  const e=card(grid,tx('Emplazamiento','Site context','场地环境'),s.parcel?tx('Parcela disponible','Parcel available','地块可用'):tx('Parcela sin configurar','Parcel not configured','未配置地块'));detail(e,s.buildingPlacement?tx('Edificio colocado','Building placed','建筑已定位'):tx('Edificio sin colocar','Building not placed','建筑未定位'));for(const[k,label]of [['orthophoto',tx('Ortofoto','Orthophoto','正射影像')],['terrain',tx('Terreno','Terrain','地形')]])detail(e,label+': '+(FloorPlanTerritorySession.get(k)?tx('cargada en esta sesión','loaded in this session','本次会话已加载'):s[k]?tx('fuente guardada; sin cargar en esta sesión','source saved; not loaded this session','已保存来源，本次会话未加载'):tx('sin configurar','not configured','未配置')));const steps=el('ol',undefined,e,'ana-steps');
  for(const [text,ready] of [[tx('Parcela','Parcel','地块'),s.parcel],[tx('Edificio','Building','建筑'),s.buildingPlacement],[tx('Ortofoto','Orthophoto','正射影像'),FloorPlanTerritorySession.get('orthophoto')],[tx('Terreno','Terrain','地形'),FloorPlanTerritorySession.get('terrain')]])el('li',(ready?'✓ ':'○ ')+text,steps);
  route(e,tx('Configurar emplazamiento','Configure site','配置场地'),'territory',()=>FloorPlanTerritoryUI.open());
  const exterior=FloorPlanExterior.derive(app.project),x=card(grid,tx('Exterior','Exterior','外部'),window.RubikExteriorReview?.done(app.project)?tx('Revisión completada','Review completed','已完成检查'):tx('Revisión pendiente','Review pending','待检查'));const building=sources(),roof=building?FloorPlanRoof.deriveBuilding(building.building,FloorPlanExterior,FloorPlanBuilding):FloorPlanRoof.deriveProject(app.project,FloorPlanExterior);detail(x,roof.status==='available'?tx('Cubierta: disponible','Roof: available','屋顶：可用'):tx('Cubierta: no disponible con la geometría actual','Roof: unavailable with current geometry','屋顶：当前几何无法证明'));detail(x,tx('Revisa las fachadas, la cubierta y los elementos exteriores definidos en el proyecto. La vista sólo muestra lo que permite el plano.','Facades, roof, parapets and declared volumes depend on demonstrable geometry.','立面、屋顶、女儿墙与声明体量取决于可证明的几何。'));route(x,tx('Revisar exterior 3D','Review 3D exterior','检查三维外部'),'exterior',()=>facade());route(x,tx('Revisar petos y propiedades','Review parapets and properties','检查女儿墙与属性'),'parapets',()=>facade(true));
  // §5.3 · «Fachadas detectadas» (automático) ≠ «Revisión completada» (la persona la marca): solo la revisión cuenta como hecha.
  {const nF=exterior.walls.filter(w=>w.status==='facade').length,R=window.RubikExteriorReview;detail(x,tx(`Fachadas detectadas automáticamente: ${nF} muros (no cuenta como revisión)`,`Facades detected automatically: ${nF} walls (not a review)`,`自动识别立面：${nF} 面墙（不算检查）`));
   if(!R?.done(app.project))detail(x,tx('Queda por revisar: fachadas, cubierta y elementos exteriores en 3D.','Still to review: facades, roof and exterior elements in 3D.','待检查：3D 中的立面、屋顶与外部元素。'));
   const reviewKey=R?.key(app.project)+'-source';
   let source='';try{if(R?.done(app.project))source=localStorage.getItem(reviewKey)||''}catch{}
   el('p',source|| (seen===token()?tx('Vista de fachada abierta · confirma tu revisión','Facade opened · confirm your review','已打开立面，请确认'):tx('Declaración manual · sin visita 3D en esta sesión','Manual declaration · no 3D visit this session','手动声明 · 本次未查看三维')),x,'ana-note');
   if(roof.status!=='available')el('p',tx('Sin cubierta calculable. Revisa el contorno y los muros de fachada en las cuatro vistas laterales.','Roof unavailable. Review the outline and walls in the four side views.','无法计算屋顶。请检查四个方向的外墙。'),x,'ana-note');
   if(R)route(x,R.done(app.project)?tx('Desmarcar revisión','Unmark review','取消检查标记'):tx('Marcar revisión completada','Mark review completed','标记检查完成'),'exterior-review',()=>{const on=!R.done(app.project);R.set(app.project,on);
     try{if(on)localStorage.setItem(reviewKey,(seen===token()?tx('Con vista 3D','3D opened','已查看三维'):tx('Declaración manual','Manual declaration','手动声明'))+' · '+new Date().toLocaleDateString());else localStorage.removeItem(reviewKey)}catch{}
     render(false);});}
 }else if(area==='budget')budget(grid);
 else if(area==='deliver'){
  window.RubikPeliculaEfectos?.mountDeliveryCard(grid,launch);
  const c=card(grid,tx('Ficha de superficies','Area schedule','面积明细表'),areaText(m));detail(c,tx(`${m.levels.flatMap(l=>l.rooms).filter(r=>r.counted).length} estancias incluidas · ${m.excluded.length} zonas fuera del cómputo`,`${m.levels.flatMap(l=>l.rooms).filter(r=>r.counted).length} rooms included · ${m.excluded.length} excluded`,`${m.levels.flatMap(l=>l.rooms).filter(r=>r.counted).length} 个计入房间 · ${m.excluded.length} 个排除区域`));route(c,tx('Ver ficha','View schedule','查看明细'),'surface-sheet',()=>FloorPlanSurfaceSheet.open());
  if(window.RubikSiteVisit)route(c,tx('Informe de visita de obra','Site visit report','现场勘查报告'),'site-visit-report',()=>window.RubikSiteVisit.open('report'));
  const sheet=card(grid,tx('Lámina profesional','Professional sheet','专业图纸'),tx('Preparar escala y firma al abrir','Prepare scale and signature when opening','打开后准备比例与签名'));detail(sheet,tx('Elige ajustar a hoja o una escala de impresión compatible.','Choose fit-to-page or a supported print scale.','选择适合页面或支持的打印比例。'));route(sheet,tx('Abrir lámina','Open sheet','打开图纸'),'sheet',()=>FloorPlanSheet.open());
  const p=card(grid,tx('Presentación 3D','3D presentation','三维展示'),(sources()?tx('Edificio de dos plantas','Two-level building','两层建筑'):tx('Planta única','Single level','单层'))+' · '+app.project.rooms.length+' '+tx('estancias en la planta activa','rooms on the active level','个当前楼层房间'));detail(p,FloorPlanBuildingUI?.status?.().state==='pending'?tx('Hay avisos de distribución que revisar antes de presentar.','Layout warnings need review before presenting.','展示前需要检查布局警告。'):tx('Prepara las vistas y su orden; exterior según geometría y contexto disponible.','Prepare views and order; exterior depends on available geometry and context.','准备视图及顺序；外部取决于可用几何与环境。'));if(window.FloorPlanTourVideo&&window.FloorPlanTourRecorder?.pickType())detail(p,tx('Vídeo del recorrido: inicia la presentación y pulsa «Grabar vídeo» para revisarlo y descargarlo.','Tour video: start the presentation and press «Record video» to check and download it.','路线视频：开始展示后点击“录制视频”即可检查并下载。'));route(p,tx('Preparar presentación','Prepare presentation','准备展示'),'presentation',()=>FloorPlanPresentation.open());
  const b=card(grid,tx('Presupuesto','Budget','预算'),tx('Edición de presupuesto todavía no disponible','Budget editing is not yet available','预算编辑尚不可用'));detail(b,tx('Consulta disponibilidad y cómo distinguir cantidades y precios.','Check availability and understand quantities and prices.','检查可用性并理解数量与价格。'));route(b,tx('Revisar presupuesto','Review budget','检查预算'),'budget',()=>open('budget'));
  const images=card(grid,tx('Imágenes','Images','图片'),tx('Plano 2D · Vista 3D · Exterior','2D plan · 3D view · Exterior','二维平面 · 三维视图 · 外部'));route(images,tx('Generar imágenes','Generate images','生成图片'),'images',()=>{renderImages();});
  // Corte 2 · Render: el MISMO flujo que el Visor 3D (vista → ajuste → comparar → descargar), con la vista original al volver.
  // AE-1 · «Preparar imágenes para el cliente» (R1, en el índice): el MISMO flujo de Render con sus dos entradas, la vista
  // del proyecto (captura, Blender o IA) y la fachada o el acceso (ENT-13). La ruta render-flow se conserva.
  if(window.RubikRenderFlow){const rf=card(grid,tx('Preparar imágenes para el cliente','Prepare images for the client','\u4e3a\u5ba2\u6237\u51c6\u5907\u56fe\u50cf'),tx('Eliges la vista y apruebas la fachada','You choose the view and approve the façade','You choose the view and approve the façade'));rf.dataset.module='render-flow';
   detail(rf,tx('Elige una vista del proyecto, ajusta el ambiente y el estilo, y compara la captura del modelo, la escena para Blender y la imagen con IA desde la misma cámara. «Fachada y acceso» parte de una fachada de la planta; en un edificio, de la vista exterior actual.','Choose a project view, adjust the ambience and style, and compare the model capture, the Blender scene and the AI image from the same camera. «Façade and access» starts from a façade of the floor; in a building, from the current exterior view.','\u9009\u62e9\u9879\u76ee\u89c6\u56fe\uff0c\u8c03\u6574\u6c1b\u56f4\u4e0e\u98ce\u683c\uff0c\u5e76\u4ece\u540c\u4e00\u76f8\u673a\u6bd4\u8f83\u6a21\u578b\u622a\u56fe\u3001Blender \u573a\u666f\u548c AI \u56fe\u7247\u3002\u300c\u7acb\u9762\u4e0e\u5165\u53e3\u300d\u4ece\u697c\u5c42\u7684\u7acb\u9762\u5f00\u59cb\u3002'));
   route(rf,tx('Render por vista','Render by view','\u6309\u89c6\u56fe\u6e32\u67d3'),'render-flow',()=>RubikRenderFlow.open({origin:'deliver'}));
   route(rf,tx('Fachada y acceso','Façade and access','\u7acb\u9762\u4e0e\u5165\u53e3'),'render-facade',()=>RubikRenderFlow.open({origin:'deliver',stopId:'facade'}));}
  if(window.FloorPlanMoodboardUI){const mb=FloorPlanMoodboard.derive(app.project,{catalog:window.FloorPlanSurfaces}),board=card(grid,tx('Material board','Material board','材料板'),mb.empty?tx('Sin acabados ni mobiliario todavía','No finishes or furniture yet','尚无材料或家具'):tx(`${mb.floors.length} suelos · ${mb.walls.length} paredes · ${mb.palette.length} colores`,`${mb.floors.length} floors · ${mb.walls.length} walls · ${mb.palette.length} colours`,`${mb.floors.length} 地面 · ${mb.walls.length} 墙面 · ${mb.palette.length} 颜色`));detail(board,tx('Acabados y mobiliario que ya usa el proyecto, en una imagen para el cliente.','Finishes and furniture the project already uses, in one image for the client.','项目已用的材料和家具，汇成一张图片。'));route(board,tx('Ver material board','View material board','查看材料板'),'moodboard',()=>FloorPlanMoodboardUI.open());
   // Corte 4 · B6: alternativas A/B/C y comparación de revisiones como tarea propia (antes, anidadas en P5).
   if(app.sculptAlternatives){const fam=app.sculptAlternatives(),alts=fam?.alternatives||[],slots=alts.map(a=>a.slot).join(', ');
    const ra=card(grid,tx('Alternativas de reforma A/B/C','Renovation alternatives A/B/C','改造方案 A/B/C'),alts.length?tx(`${alts.length} opciones listas · ${slots}`,`${alts.length} options ready · ${slots}`,`${alts.length} 个方案`):tx('Necesita opciones A/B/C','Needs options A/B/C','需要 A/B/C 方案'));
    detail(ra,tx('Cada opción parte del estado actual. Guarda una revisión de cada una, compáralas y entrega al cliente la que elija desde P7.','Each option starts from the current state. Save a revision of each, compare them and deliver the chosen one from P7.','每个方案都基于现状。'));
    route(ra,alts.length?tx('Abrir alternativas A/B/C','Open alternatives A/B/C','打开 A/B/C 方案'):tx('Preparar alternativas A/B/C','Prepare alternatives A/B/C','准备 A/B/C 方案'),'renovation-alternatives',()=>FloorPlanMoodboardUI.open({alternativesOpen:true}));
    route(ra,tx('Comparar revisiones','Compare revisions','比较版本'),'renovation-compare',()=>FloorPlanMoodboardUI.open({compareOpen:true}));}}
  {const board=grid.querySelector('[data-route="moodboard"]')?.closest('.professional-card');if(board){
   retitle(board,tx('Materiales y acabados · Material board','Materials and finishes · Material board','\u6750\u6599\u4e0e\u9970\u9762 · Material board'));
   // AE-2 · segunda entrada del mismo detalle: la paleta propuesta desde una referencia (ENT-09) dentro del Material board.
   route(board,tx('Crear paleta desde una referencia','Create a palette from a reference','\u6839\u636e\u53c2\u8003\u56fe\u521b\u5efa\u914d\u8272'),'moodboard-palette',async()=>{await FloorPlanMoodboardUI.open();const b=document.getElementById('paletteOpen');b?.scrollIntoView({block:'center'});b?.focus({preventScroll:true});});
  }}
  // E2.1 · Comparativas profesionales: el comparador existente (comparar/, ENT-04) abierto desde Entregar. Solo lectura.
  {const t=app.compareTargets?.()||{state:'no-library',pairs:[]};
   const status={ready:tx(`${t.pairs.length} ${t.pairs.length===1?'variante':'variantes'} de «${localName(t.original?.name||'')}»`,`${t.pairs.length} ${t.pairs.length===1?'variant':'variants'} of «${localName(t.original?.name||'')}»`,`「${localName(t.original?.name||'')}」的 ${t.pairs.length} 个变体`),
    'no-variant':tx('Sin variantes para comparar','No variants to compare','没有可比较的变体'),'no-library':tx('Proyecto no guardado en la biblioteca','Project not saved in the library','项目未保存在项目库中'),'not-eligible':tx('Selección no comparable','Selection not comparable','所选内容不可比较')}[t.state];
   const cmp=card(grid,tx('Comparar con el original','Compare with the original','与原始方案比较'),status);cmp.dataset.module='compare';cmp.dataset.compareState=t.state;
   detail(cmp,{ready:tx('Antes y después, cambios reales, presupuestos de cada revisión y orden de cambio. Compara lo guardado en este navegador; no modifica ningún proyecto.','Before and after, real changes, the budget of each revision and a change order. Compares what is saved in this browser; it modifies no project.','前后对比、实际变更、各版本预算与变更单。比较本浏览器中保存的内容，不修改任何项目。'),
    'no-variant':tx('Crea una variante en «Proyectos → Crear variante» y modifícala: después podrás compararla con este original.','Create a variant in «Projects → Create variant» and edit it: then you can compare it with this original.','在「项目 → 创建变体」中创建并修改变体后，即可与原始方案比较。'),
    'no-library':tx('El comparador lee la biblioteca de este navegador. Guarda el proyecto para poder crear variantes y compararlas.','The comparator reads this browser’s library. Save the project to create variants and compare them.','比较器读取本浏览器的项目库。保存项目后即可创建并比较变体。'),
    'not-eligible':tx('Solo se compara un original con sus variantes del mismo grupo. Abre el original o una de sus variantes.','Only an original and its variants in the same group are compared. Open the original or one of its variants.','只能比较同一组中的原始方案及其变体。请打开原始方案或其变体。')}[t.state]);
   if(t.state==='ready')for(const [i,pr] of t.pairs.entries()){const b=route(cmp,(t.pairs.length===1?tx('Comparar','Compare','比较'):tx(`Comparar «${localName(pr.name)}»`,`Compare «${localName(pr.name)}»`,`比较「${localName(pr.name)}」`)),'compare-'+i,()=>app.persistence.openComparison(pr.href));b?.setAttribute?.('data-compare-variant',pr.id);}
   else if(t.state==='no-variant'||t.state==='no-library')route(cmp,tx('Abrir proyectos','Open projects','打开项目'),'compare-projects',()=>document.getElementById('projectsBtn')?.click());}
  const gp=card(grid,tx('Presentación con gestos','Gesture presentation','手势演示'),tx('Gesture Labs V2 · En ensayo','Gesture Labs V2 · Trial','Gesture Labs V2 · 试验中'));
  gp.dataset.module='gesture-presentation';
  detail(gp,tx('En una revisión guardada, despliega la planta y pasa a una maqueta que gira. Usa toque, ratón o teclado. Puedes activar la cámara durante la presentación.','On a saved revision, unroll the plan and reveal a rotating model. Use touch, mouse or keyboard. You can turn on the camera during the presentation.','展开已保存版本的平面图并查看旋转模型。支持触摸、鼠标和键盘，也可在演示时开启摄像头。'));
  detail(gp,tx('Despliega el plano y gira la maqueta con toque, teclado o cámara opcional.','Unroll the plan and turn the model with touch, keyboard or an optional camera.','\u7528\u89e6\u6478\u3001\u952e\u76d8\u6216\u53ef\u9009\u6444\u50cf\u5934\u5c55\u5f00\u5e73\u9762\u56fe\u5e76\u65cb\u8f6c\u6a21\u578b\u3002'));
  route(gp,tx('Abrir presentación con gestos','Open gesture presentation','\u6253\u5f00\u624b\u52bf\u6f14\u793a'),'gesture-presentation',async()=>{
   const ctx=here('gesture-presentation');
   const lab=await window.RubikLoadGestureLab().catch(()=>{throw new Error(tx('No se pudo cargar la presentación. Vuelve a pulsar para reintentar.','The presentation could not load. Select it again to retry.','演示加载失败，请重试。'));});
   if(!leftContext(ctx)&&!document.querySelector('dialog[open]'))await lab.open({origin:'P11'});
  });
  const villa=card(grid,tx('Chalet de ejemplo · Villa Linde','Example house · Villa Linde','独栋住宅示例 · Villa Linde'),tx('Proyecto de ejemplo · 2 plantas','Example project · 2 floors','示例项目 · 两层'));
  retitle(villa,tx('Proyecto de ejemplo · chalet de dos plantas','Example project · two-storey house','\u793a\u4f8b\u9879\u76ee · \u4e24\u5c42\u4f4f\u5b85'));
  villa.dataset.module='villa-linde';
  detail(villa,tx('Abre una copia local para preparar sus vistas, planos y entregables. Tu proyecto actual se conserva.','Open a local copy to prepare its views, drawings and deliverables. Your current project is preserved.','打开本地副本，准备视图、图纸和交付物。当前项目会保留。'));
  route(villa,tx('Abrir copia del chalet','Open a copy of the house','打开住宅副本'),'villa-linde',openVillaExample);
  // StoryLayersV1 (P10) · «Historia del cambio» (§7.2): tres pasos visibles y la acción principal según el estado del par.
  if(window.FloorPlanStoryLayersUI){const m=FloorPlanStoryLayersUI.cardModel();
   const sl=card(grid,tx('Historia del cambio','Story of the change','变更说明'),m.status);sl.dataset.module='story-layers';sl.dataset.storyState=m.state;sl.dataset.storyStep=String(m.step);
   // Tarjeta = estado + siguiente acción; los tres pasos y sus explicaciones viven en el detalle (ficha).
   const steps=document.createElement('ol');steps.className='sl-card-steps';steps.dataset.panelExtra='';sl.append(steps);
   m.steps.forEach((t,i)=>{const li=document.createElement('li');li.textContent=t;if(i+1<m.step)li.dataset.done='true';if(i+1===m.step)li.setAttribute('aria-current','step');steps.append(li);});
   detail(sl,m.detail);route(sl,m.action.label,'story-layers',m.action.run);}
  const review=card(grid,tx('Observaciones del cliente','Client observations','客户意见'),reviewState());route(review,tx('Gestionar observaciones','Manage observations','管理意见'),'review',()=>FloorPlanReviewUI.open());identity(grid);
  const more=el('section',undefined,section,'professional-more');el('h2',tx('Más opciones · Guardar y exportar','More options · Save and export','更多选项 · 保存与导出'),more);const exports=card(more,tx('Proyecto editable','Editable project','可编辑项目'),tx('Conserva una copia para seguir trabajando','Keep a copy to continue working','保留副本以继续工作'));route(exports,tx('Exportar proyecto JSON / ZIP','Export JSON / ZIP project','导出 JSON / ZIP 项目'),'export-project',()=>{finish();document.querySelector('#exportJson').click();});route(exports,tx('Exportar planta activa en DXF','Export active floor as DXF','导出当前楼层 DXF'),'export-dxf',()=>{finish();document.querySelector('#exportDxf').click();});
 }else if(area==='studio'){
  const finishes=window.FloorPlanFinishUI;
  if(finishes){const recipes=card(grid,finishes.recipesLabel(),tx('Consumos por m² y formatos de compra','Rates per m² and purchase packs','每平方米用量和采购规格'));route(recipes,finishes.recipesLabel(),'studio-finish-recipes',()=>finishes.open('recipes'));}
  identity(grid,true);const c=card(grid,tx('Perfiles profesionales','Professional profiles','专业配置'),tx('Perfiles reutilizables en este navegador','Reusable profiles in this browser','本浏览器中的可复用配置'));detail(c,tx('Nombre comercial, responsable, logo, email, teléfono, web y lema: se editan en el gestor de marca existente. No es una cuenta en la nube.','Business name, professional, logo, email, phone, website and tagline use the existing brand manager. This is not a cloud account.','商业名称、负责人、标志、邮箱、电话、网站和标语使用现有品牌管理器。这不是云账户。'));route(c,tx('Gestionar identidades','Manage identities','管理身份'),'studio',()=>FloorPlanBrandUI.open(),true);detail(c,tx('La selección «Firmar con» es por proyecto. Los perfiles permanecen disponibles para otros proyectos. Las entregas ya descargadas no cambian.','The signature choice is per project; profiles can be reused elsewhere. Downloaded deliveries do not change.','签名选择按项目保存，配置可跨项目复用，已下载交付不会改变。'));const pref=card(grid,tx('Preferencias profesionales','Professional preferences','专业偏好'),tx('Sólo configuración ya disponible','Existing settings only','仅现有设置'));detail(pref,tx('La escala de lámina y las opciones de presentación se ajustan en sus herramientas. Tarifa propia: aún sin editor en esta interfaz; no se guardan precios de proyecto aquí.','Set sheet scale and presentation options in their tools. Own rates have no editor in this interface; no project prices are stored here.','图纸比例与展示选项在各自工具中设置。此界面无自有费率编辑器，不在此保存项目价格。'));}
 visualLayout(grid,m);arrange();if(area==='budget')budgetActions(grid);
 // FT3D-8 M2 (S4): Plan de obra, precios de referencia, evolución de obra y origen de la parcela, in the real areas.
 const late=window.FloorPlanConstructionUI?.cards?.(area,grid,{card,detail,route});late?.catch?.(e=>console.error(e));late?.then?.(()=>requestAnimationFrame(()=>{arrange();if(area==='budget'&&grid.isConnected){const band=grid.querySelector('.studio-hero-area');if(band&&band!==grid.lastElementChild)grid.append(band)}}));if(focus||headingFocused)title.focus();else if(activeRoute)section.querySelector('[data-route="'+activeRoute+'"]')?.focus();position();}
 function renderImages(focus=true){imagesScreen=true;section.replaceChildren();const h=el('div',undefined,section,'professional-head');button(tx('← Volver a Entregar','← Return to Deliver','← 返回交付'),h,()=>render());const title=el('h1',tx('Generar imágenes','Generate images','生成图片'),h);title.tabIndex=-1;const grid=el('div',undefined,section,'professional-grid');
  // A2: the prepared project views, each downloadable as a delivery image with the project data and the signature.
  const V=window.FloorPlanProjectViews;if(V){const items=V.current(),views=card(grid,tx('Vistas del proyecto','Project views','项目视图'),items.length?tx(`${items.length} vistas reales preparadas`,`${items.length} real views prepared`,`已准备 ${items.length} 个真实视图`):tx('Sin vistas preparadas','No views prepared','尚未准备视图'));views.classList.add('project-views-card');
   if(items.length)viewsGallery(views,items,{downloads:true,caption:tx('Cada imagen se descarga con los datos del proyecto y la firma seleccionada, como la imagen de entrega de la presentación.','Each image downloads with the project data and the selected signature, like the presentation delivery image.','每张图片下载时附带项目数据和所选签名，与展示交付图片相同。')});
   else detail(views,viewsHint());
   if(app.levelContext)detail(views,tx('Las vistas son de la planta activa del edificio.','Views show the active level of the building.','视图为建筑当前楼层。'));
   detail(views,V.source==='presentation'?tx('Estancias: las que elegiste para la presentación.','Rooms: the ones you chose for the presentation.','房间：您为展示选择的房间。'):tx('Estancias: las principales del cómputo. Puedes elegirlas en «Preparar presentación».','Rooms: the main ones in the total. You can choose them in «Prepare presentation».','房间：计入面积的主要房间，可在“准备展示”中选择。'));
   viewsAction(views);}
  const c=card(grid,tx('Plano 2D','2D plan','二维平面'),tx('PNG del plano existente','PNG of the existing plan','现有平面图 PNG'));route(c,tx('Generar PNG 2D','Generate 2D PNG','生成二维 PNG'),'image-2d',async()=>{finish();if(app.viewMode!=='2d')await setView('2d');document.querySelector('#exportPng').click();},true);const d=card(grid,tx('Vista 3D y exterior','3D view and exterior','三维视图与外部'),tx('La captura conserva la política de licencia y atribución existente.','Capture keeps the existing license and attribution policy.','截图保留现有许可与署名政策。'));route(d,tx('Preparar vista 3D','Prepare 3D view','准备三维视图'),'image-3d',()=>view3d());route(d,tx('Preparar exterior','Prepare exterior','准备外部'),'image-exterior',()=>view3d(true));detail(d,tx('En la vista 3D, usa Archivo → Captura 3D para elegir tamaño y descargar.','In 3D, use File → 3D capture to choose size and download.','在三维视图中使用文件 → 三维截图选择尺寸并下载。'));if(focus)title.focus();else section.querySelector('[data-route="prepare-views"]')?.focus();}
 function open(key){if(!back.hidden)facadeLabel(false);back.hidden=true;origin=null;if(key==='design'){close();return;}if(!titles()[key])return;if(section.hidden||nav.contains(document.activeElement)||document.activeElement?.id?.startsWith('workArea-'))returnTo=document.activeElement;if(area==='deliver'&&key!==area)section.dispatchEvent(new Event('rubik:leave-deliver',{bubbles:true}));leaveContext();area=key;section.hidden=false;document.body.classList.add('professional-area');setInert(true);section.scrollTop=0;for(const[k,b]of Object.entries(buttons))b.setAttribute('aria-current',k===key?'page':'false');render();}
 section.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&!document.body.classList.contains('evolution-open')){e.preventDefault();close();}});
 let suspendedForPresentation=false;
 new MutationObserver(()=>{const presenting=document.body.classList.contains('presenting');if(presenting&&!section.hidden&&!suspendedForPresentation){suspendedForPresentation=true;setInert(false);section.inert=true;}else if(!presenting&&suspendedForPresentation){suspendedForPresentation=false;section.inert=false;if(!section.hidden){setInert(true);render();}}}).observe(document.body,{attributes:true,attributeFilter:['class']});
 document.addEventListener('rubik:languagechange',()=>queueMicrotask(()=>{for(const[k,b]of Object.entries(buttons)){b.textContent=titles()[k];b.setAttribute('aria-label',titles()[k]);}buttons.studio.title=studioTitle();nav.setAttribute('aria-label',tx('Áreas de trabajo','Work areas','工作区'));for(const b of document.querySelectorAll('[data-professional-home]'))b.textContent=tx('Ir a ','Go to ','前往 ')+titles()[b.dataset.professionalHome];if(!section.hidden)render(false);}));
 for(const id of ['projectsDialog','welcomeDialog'])document.getElementById(id)?.addEventListener('close',()=>{if(!section.hidden)render(false);});
 FloorPlanBrandUI.onChange(()=>{if(!section.hidden)render(false);});
 window.FloorPlanProjectViews?.onChange(()=>{if(section.hidden)return;if(imagesScreen)renderImages(false);else render(false);});
 // Preserve original shortcut handlers. Add conceptual context without delaying the existing action.
 for(const[id,key]of [['solarNorth','analyze'],['solarOpen','analyze'],['territoryOpen','analyze'],['presentationBtn','deliver'],['guidePresent','deliver'],['openSurfaceSheet','deliver'],['openSheet','deliver'],['reviewNotesBtn','deliver'],['brandManage','studio']]){const b=document.getElementById(id);if(b)b.dataset.workArea=key;}
 // Legacy shortcuts still open their original tool directly; every tool offers a visible way to its conceptual home.
 for(const[id,key]of [['surfaceSheetDialog','deliver'],['sheetDialog','deliver'],['presentationConfig','deliver'],['reviewDialog','deliver'],['solarDialog','analyze'],['territoryDialog','analyze'],['brandDialog','studio']]){
  const dialog=document.getElementById(id);if(!dialog)continue;
  const home=button(tx('Ir a ','Go to ','前往 ')+titles()[key],null,()=>{dialog.close();open(key);});home.classList.add('professional-origin');home.dataset.professionalHome=key;
  const mount=()=>{if(!dialog.contains(home))dialog.querySelector('h2')?.after(home);};mount();new MutationObserver(mount).observe(dialog,{childList:true,subtree:true});
 }
 buttons.design.setAttribute('aria-current','page');// AE-2 · Ir a una acción de Entregar desde otro diálogo (D3 vacío, «Añadir a la entrega»…): se cierran los diálogos abiertos,
 // se espera a que Render devuelva la vista y se pulsa el MISMO control de su ficha (su ruta, su foco de vuelta).
 // Auditoría 14/12 · corte 3: el área es opcional (Entregar por defecto) para que la banda de fases lleve a la ficha
 // canónica de Analizar o Presupuestar con el mismo control.
 async function ir(routeId,key='deliver'){if(!titles()[key])return false;for(const d of [...document.querySelectorAll('dialog[open]')].reverse())d.close();
  for(let i=0;i<120&&(window.RubikRenderFlow?.state?.restoring||document.querySelector('dialog[open]'));i++)await new Promise(r=>setTimeout(r,50));
  if(area!==key)open(key);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const b=section.querySelector(`[data-route="${routeId}"]`);if(!b)return false;b.closest('.professional-card')?.scrollIntoView({block:'center'});b.click();return true;}
 window.FloorPlanProfessionalUI={open,close,ir,refreshAnalyze(){if(area==='analyze')render(false);},get area(){return area;}};
})();
