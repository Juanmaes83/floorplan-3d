/* FT3D-8 · M2 (S4-A): one context for the open RUBIK project — the same subject, revision, level, budget and plan
   for Presupuestar, Plan de obra, Evolución and Entregar. Reads the library through the editor's own state (the
   active project on screen is the truth; the library entry gives the building and the entry identity). Writes only
   the construction record (FloorPlanConstructionRecord) and, through FloorPlanBudgetUI.commit, the budget.
   Exposes: FloorPlanConstructionContext, FloorPlanBudgetLinks (read-only row decoration in the budget dialog) and
   FloorPlanConstructionUI.cards (entry points in the real work areas). */
(function(){
 'use strict';
 const T=(es,en)=>typeof FloorPlanText==='function'?FloorPlanText(es,en):es;
 const app=window.FloorPlanApp,R=window.FloorPlanConstructionRecord,A=window.FloorPlanConstructionProject,S=window.FloorPlanConstructionSchedule,B=window.FloorPlanBudget;
 if(!app||!R||!A||!S||!B)return;
 const LIB='rubik-sota-project-library-v1';
 const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;parent?.append(n);return n;};
 const eur=v=>v===null||v===undefined?T('desconocido','unknown'):v.toLocaleString(T('es-ES','en-GB'),{style:'currency',currency:'EUR'});
 const day=d=>d?new Date(d+'T00:00:00Z').toLocaleDateString(T('es-ES','en-GB'),{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'—';
 const short=h=>h?h.slice(0,8):'—';
 function ensureStyles(){if(document.querySelector('link[data-construction-styles]'))return;const l=el('link',undefined,document.head);l.rel='stylesheet';l.href='css/construction.css';l.dataset.constructionStyles='';}

 /* ---------- identity ---------- */
 function libraryEntries(){try{const v=JSON.parse(app.storage.getItem(LIB));return Array.isArray(v?.entries)?v.entries:[];}catch{return [];}}
 // The library entry of the open project, with the project on screen (by identity, never by name) in its place.
 function entry(){
  const id=app.entryId,p=structuredClone(app.project),e=structuredClone(libraryEntries().find(x=>x.id===id)||null);
  if(!e)return {id,name:p.name,project:p};
  if(e.kind==='building'){const l=e.building.levels.find(x=>x.id===e.activeLevelId);if(l&&l.project.id===p.id)l.project=p;return e;}
  if(e.project?.id===p.id)e.project=p;
  return e;
 }
 const subject=()=>R.subjectOf(entry());
 const revisionOf=e=>A.fingerprint(R.subjectDoc(e));
 const store=()=>R.open(app.storage);
 async function snapshot(){
  const e=entry(),s=R.subjectOf(e),doc=R.subjectDoc(e);
  let record=null,recordError=null;try{record=store().get(e.id,s);}catch(err){recordError=err;}
  const dupes=R.duplicateSubjects(libraryEntries()).find(d=>d.subject===s.type+':'+s.id)||null;
  const level=s.type==='building'?s.levels.find(l=>l.id===s.activeLevelId):null;
  return {entry:e,subject:s,doc,revision:await revisionOf(e),record,recordError,duplicate:dupes,level};
 }
 // The budget a plan of this subject may use: the open project's own budget (C1–C4, as Presupuestar shows it).
 // Buildings keep one budget per level: listed, never summed and never allocated to building tasks (DEC-06).
 function budgetFor(s){
  if(s.type==='project'){const c=window.FloorPlanBudgetUI?.current?.();return {kind:'project',budget:c?.budget||null,saved:!!c?.saved,subjectId:app.project.id};}
  let saved={};try{saved=JSON.parse(app.storage.getItem('rubik-budget-v1'))||{};}catch{}
  return {kind:'building-levels',budget:null,levels:s.levels.map(l=>{let b=null;try{b=saved[l.projectId]?B.parseBudget(JSON.stringify(saved[l.projectId])):null;}catch{}return {...l,budget:b};})};
 }
 // Fingerprints of what a delivery freezes, computed exactly as the Evolución page records them (stored budgets).
 async function nowFingerprints(snap){
  let saved={};try{saved=JSON.parse(app.storage.getItem('rubik-budget-v1'))||{};}catch{}
  const ids=snap.subject.type==='project'?[snap.doc.id]:snap.doc.levels.map(l=>l.project.id),list=ids.map(id=>saved[id]).filter(Boolean);
  let budget=null;try{budget=list.length===1?B.parseBudget(JSON.stringify(list[0])):null;}catch{}
  const brand=window.FloorPlanBrand?.snapshot(app.storage,snap.entry.id,snap.entry.name)||null;
  return R.aspectFingerprints(A.fingerprint,{doc:snap.doc,schedule:snap.record?.schedule||null,budget,brand});
 }
 const ASPECT={get project(){return T('el proyecto','the project');},get schedule(){return T('el plan de obra','the construction plan');},get budget(){return T('el presupuesto','the budget');},get brand(){return T('la firma de Mi estudio','the My studio signature');},get site(){return T('el emplazamiento','the site');}};
 async function deliveryState(snap){const last=snap.record?.deliveries?.at(-1);if(!last)return null;
  const c=R.correspondence(snap.record,R.nowOf(snap.subject,await nowFingerprints(snap))).find(x=>x.aspect==='delivery');
  return {last,result:c.result,changed:(c.changed||[]).map(k=>ASPECT[k]||k)};}
 // Persist the budget exactly as Presupuestar shows it, so Evolución and Entregar read the same document.
 function persistBudget(){const c=window.FloorPlanBudgetUI?.current?.();if(!c?.budget)return null;try{return window.FloorPlanBudgetUI.commit(c.budget);}catch{return null;}}

 /* ---------- element vocabulary (Spanish, from the real inventory) ---------- */
 const TYPE={get wall(){return T('Muro','Wall');},get door(){return T('Puerta','Door');},get window(){return T('Ventana','Window');},get 'sliding-door'(){return T('Puerta corredera','Sliding door');},get opening(){return T('Hueco','Opening');},get floor(){return T('Suelo','Floor');},get roof(){return T('Cubierta','Roof');},get slab(){return T('Forjado','Floor slab');},get object(){return T('Mobiliario','Furniture');}};
 const FAMILY={wall:'wall',door:'opening',window:'opening','sliding-door':'opening',opening:'opening',floor:'floor',roof:'roof',slab:'slab'};
 const LIFE={get new(){return T('nuevo','new');},get existing(){return T('existente','existing');},get demolished(){return T('a demoler','to be demolished');},get undeclared(){return T('sin estado declarado','no declared status');},get furniture(){return T('mobiliario','furniture');}};
 const ROLE={get site(){return T('implantación','site setup');},get build(){return T('construir','build');},get structure(){return T('estructura','structure');},get envelope(){return T('envolvente','envelope');},get services(){return T('instalaciones','services');},get cladding(){return T('revestimiento','cladding');},get finish(){return T('acabado','finish');},get temporary(){return T('provisional','temporary');},get demolition(){return T('demoler','demolish');}};
 const m=v=>(v/1000).toLocaleString(T('es-ES','en-GB'),{maximumFractionDigits:2});
 // N-06 · a novice must recognise each wall and opening: name the rooms it touches («Muro de 3,1 m · Cocina / Salón»).
 const roomNm=r=>typeof roomDisplay==='function'?roomDisplay(r):typeof nm==='function'?nm(r.name):r.name;
 function segDist(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/l));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);}
 function roomsBy(project,pt,tol){return (project?.rooms||[]).filter(r=>r.polygon?.length>=3&&r.polygon.some((q,i)=>segDist(pt,q,r.polygon[(i+1)%r.polygon.length])<=tol));}
 function placeOf(e){try{const P=window.app?.project||app.project;if(!P||!e?.key)return '';const id=String(e.key).split('/').pop();
  let w=null,pt=null;if(e.type==='wall'){w=P.walls.find(x=>x.id===id);if(w)pt={x:(w.start.x+w.end.x)/2,y:(w.start.y+w.end.y)/2};}
  else if(['door','window','sliding-door','opening'].includes(e.type)){const o=P.openings.find(x=>x.id===id);w=o&&P.walls.find(x=>x.id===o.wallId);if(w){const L=Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y)||1,t=Math.min(1,Math.max(0,((o.offsetMm||0)+(o.widthMm||0)/2)/L));pt={x:w.start.x+(w.end.x-w.start.x)*t,y:w.start.y+(w.end.y-w.start.y)*t};}}
  if(!pt)return '';const names=[...new Set(roomsBy(P,pt,(w.thicknessMm||150)/2+60).map(roomNm))].slice(0,2);
  return names.length?names.join(' / '):(e.type==='wall'?T('fachada','façade'):'');}catch{return '';}}
 function elementLabel(e,levels){
  const lv=e.levelId&&levels?levels.find(l=>l.levelId===e.levelId):null;
  const what=e.type==='floor'&&e.name?T(`Suelo · ${typeof nm==='function'?nm(e.name):e.name}`,`Floor · ${typeof nm==='function'?nm(e.name):e.name}`):e.type==='wall'?T(`Muro de ${m(e.lengthMm)} m`,`Wall, ${m(e.lengthMm)} m`):['door','window','sliding-door','opening'].includes(e.type)?T(`${TYPE[e.type]} de ${m(e.widthMm)} m`,`${TYPE[e.type]}, ${m(e.widthMm)} m`):TYPE[e.type]||e.type;
  const at=lv?'':placeOf(e);return (lv?lv.name+' · ':'')+what+(at?' · '+at:'');
 }
 // Medios de obra y motivos del inventario: el núcleo los guarda en español; aquí solo se elige cómo se muestran.
 const SITE_EN={'site-fence':'Site fence','site-hut':'Site hut',crane:'Crane',scaffold:'Scaffolding'},siteLabel=k=>{const d=A.ILLUSTRATIVE?.[k];return d?T(d.label,SITE_EN[k]||d.label):'';};
 const WHY_EN={'muro anfitrion demolido':'host wall demolished','sin superficie expuesta en este nivel':'no exposed surface on this level','huecos de escalera en forjado: pendientes en FT3D-8':'stair openings in the slab: pending','mobiliario excluido del timelapse':'furniture excluded from the evolution'},whyNot=r=>r?T(r,WHY_EN[r]||'not available'):'';
 const rolesFor=e=>{const f=FAMILY[e.type],rules=f&&A.ROLE_RULES[f];return rules?(rules[e.lifecycle]||[]):[];};

 /* ---------- Evolución: the Gate D experience on this saved project, inside RUBIK ---------- */
 let overlay=null,frame=null,lastFocus=null,current=null;
 let deliveryQueue=Promise.resolve();
 const STEPS=()=>[['plan',T('Plan de obra','Construction plan')],['proyecto',T('Expediente','Project record')],['evolucion',T('Evolución 4D','4D evolution')],['entrega',T('Entregar','Deliver')]];
 // N-09: the guide marks «Mira la obra día a día» as done once the evolution of this project has been opened.
 const seenKey='rubik-evolution-seen-v1',seen=id=>{try{return !!JSON.parse(app.storage.getItem(seenKey)||'{}')[id];}catch{return false;}};
 const markSeen=id=>{try{const o=JSON.parse(app.storage.getItem(seenKey)||'{}');o[id]=Date.now();app.storage.setItem(seenKey,JSON.stringify(o));}catch{}};
 async function openEvolution({mode='view',taskId=null,date=null}={}){
  try{markSeen(entry()?.id||app.entryId);}catch{}
  ensureStyles();persistBudget();
  const snap=await snapshot();
  try{await app.persistence.requireSaved();}
  catch(e){toast(e.message,6000);return null;}
  if(app.entryId!==snap.entry.id)return null;
  if(!overlay){overlay=el('div',undefined,document.body,'cx-evolution');overlay.id='evolutionOverlay';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','evolutionTitle');overlay.hidden=true;
   const bar=el('div',undefined,overlay,'cx-evolution-bar');const back=el('button',T('← Volver a RUBIK','← Back to RUBIK'),bar,'btn');back.type='button';back.id='evolutionBack';back.onclick=closeEvolution;
   const t=el('h2','',bar);t.id='evolutionTitle';
   const nav=el('nav',undefined,bar,'cx-steps');nav.setAttribute('aria-label',T('Recorrido de la obra','Steps of the works'));
   for(const [k,label] of STEPS()){const b=el('button',label,nav,'cx-step');b.type='button';b.dataset.step=k;b.onclick=()=>k==='plan'?over(()=>window.FloorPlanConstructionPlanUI.open(),'#planDialog'):frame?.contentWindow?.__ft3dUI?.go?.(k);b.addEventListener('focus',()=>b.scrollIntoView({block:'nearest',inline:'nearest'}));}
   el('span','',bar,'cx-crumbs').id='evolutionCrumbs';
   // Mirrors of the page's own status and mode (its top bar is hidden inside RUBIK): one bar for the whole screen.
   const pill=el('span',T('Cargando…','Loading…'),bar,'cx-chip');pill.id='evolutionStatus';pill.setAttribute('role','status');
   const modes=el('span',undefined,bar,'cx-modes');modes.setAttribute('role','group');modes.setAttribute('aria-label',T('Modo','Mode'));
   for(const [m,label] of [['pro',T('Profesional','Professional')],['client',T('Presentación','Presentation')]]){const b=el('button',label,modes,'cx-step');b.type='button';b.dataset.viewMode=m;b.onclick=()=>frame?.contentDocument?.querySelector(`.modes [data-mode="${m}"]`)?.click();}
   // Escape returns to RUBIK wherever the focus is in this page (inside the frame, library-source.js forwards it).
   document.addEventListener('keydown',e=>{if(e.key==='Escape'&&overlay&&!overlay.hidden&&!e.defaultPrevented&&!document.querySelector('dialog[open]')){e.preventDefault();closeEvolution();}});}
  current={mode,taskId,date,entryId:snap.entry.id,subject:snap.subject.type+':'+snap.subject.id,revision:snap.revision};
  overlay.querySelector('#evolutionTitle').textContent=snap.entry.name;
  overlay.querySelector('#evolutionCrumbs').textContent=T(`${snap.subject.type==='building'?'Edificio':'Proyecto'} · revisión ${short(snap.revision)}${snap.level?' · planta activa: '+snap.level.name:''}`,`${snap.subject.type==='building'?'Building':'Project'} · revision ${short(snap.revision)}${snap.level?' · active level: '+snap.level.name:''}`);
  frame?.remove();frame=el('iframe',undefined,overlay);frame.id='evolutionFrame';frame.title=T('Evolución de obra de ','Construction evolution of ')+snap.entry.name;
  const q=new URLSearchParams({source:'library',entry:snap.entry.id,subject:snap.subject.type+':'+snap.subject.id,revision:snap.revision,tab:mode==='deliver'?'entrega':'evolucion'});
  if(taskId)q.set('task',taskId);if(date)q.set('date',date);
  frame.src='evolucion/?'+q;if(overlay.hidden)lastFocus=document.activeElement;overlay.hidden=false;document.body.classList.add('evolution-open');
  window.View3D?.setSuspended?.(true);
  // Focus moves INTO the evolution (its «← Volver a RUBIK»), never stays on the hidden workspace behind it.
  overlay.querySelector('#evolutionBack')?.focus();
  return new Promise(res=>frame.addEventListener('load',()=>{const doc=frame.contentDocument;
   if(doc){new MutationObserver(syncSteps).observe(doc.body,{attributes:true,attributeFilter:['data-tab','data-mode']});const r=doc.getElementById('readiness');if(r)new MutationObserver(syncSteps).observe(r,{childList:true,characterData:true,subtree:true,attributes:true});}
   syncSteps();res(frame);},{once:true}));
 }
 function syncSteps(){const doc=frame?.contentDocument;if(!doc||!overlay)return;const tab=doc.body.dataset.tab,mode=doc.body.dataset.mode;
  for(const b of overlay.querySelectorAll('[data-step]'))b.setAttribute('aria-current',String(b.dataset.step===tab));
  for(const b of overlay.querySelectorAll('[data-view-mode]'))b.setAttribute('aria-pressed',String(b.dataset.viewMode===mode));
  const r=doc.getElementById('readiness'),pill=overlay.querySelector('#evolutionStatus');if(r&&pill){pill.textContent=r.textContent;const tone=r.dataset.tone||r.dataset.state;pill.className='cx-chip'+(/ok|ready/.test(tone||'')?' ok':/warn|partial/.test(tone||'')?' warn':/bad|error/.test(tone||'')?' bad':'');}}
 // La barra se crea una vez: con otro idioma se vuelve a crear en la siguiente apertura.
 document.addEventListener('rubik:languagechange',()=>{if(overlay?.hidden){overlay.remove();overlay=null;}});
 function closeEvolution(){if(!overlay||overlay.hidden)return;overlay.hidden=true;frame?.remove();frame=null;current=null;document.body.classList.remove('evolution-open');
  const ws=document.getElementById('professionalWorkspace');if(!ws||ws.hidden)window.View3D?.setSuspended?.(false);
  else{const area=window.FloorPlanProfessionalUI?.area;if(area)window.FloorPlanProfessionalUI.open(area);}
  (lastFocus?.isConnected?lastFocus:document.body).focus?.();}
 // What the evolution shows comes from these three documents; if a dialog opened over it changed one of them, the
 // evolution is rebuilt from the saved data at the same date and task (when they still exist).
 const savedState=()=>['rubik-sota-project-library-v1','rubik-budget-v1','rubik-construction-v1',window.FloorPlanBrand?.DELIVERY_KEY,window.FloorPlanBrand?.PROFILES_KEY].map(k=>k?app.storage.getItem(k):'').join('\u0000');
 async function over(openFn,selector){
  const before=savedState();await openFn();const d=document.querySelector(selector);if(!d?.open)return;
  d.addEventListener('close',async()=>{if(!frame)return;if(savedState()!==before){const f=frame.contentWindow?.__ft3dFidelity;await openEvolution({mode:frame.contentWindow?.document.body.dataset.tab==='entrega'?'deliver':'view',date:f?.last?.date||null,taskId:f?.selected||null});}else frame.focus();},{once:true});
 }
 function openBudgetAt(itemId){window.FloorPlanBudgetUI.open();const tr=itemId&&document.querySelector(`#budgetDialog tr[data-item="${CSS.escape(itemId)}"]`);
  if(tr){tr.classList.add('is-focus');tr.scrollIntoView({block:'center'});tr.querySelector('[data-field="price"]')?.focus({preventScroll:true});}}
 // Same-origin, frame-scoped capability. The promise correlates each request with its committed revision.
 function evolutionBridge(sender){
  if(!app.persistence.session||!frame||frame.contentWindow!==sender)return null;
  return Object.freeze({register(request){
   const run=()=>registerEvolutionDelivery(sender,request);
   const result=deliveryQueue.then(run,run);deliveryQueue=result.catch(()=>{});
   return result;
  }});
 }
 async function registerEvolutionDelivery(sender,{entryId,subject,requestedRevision,delivery}={}){
  const validFrame=()=>frame&&frame.contentWindow===sender&&sender.location.origin===location.origin;
  const SHA=/^[a-f0-9]{64}$/;
  if(!validFrame()||entryId!==current.entryId||entryId!==app.entryId||subject!==current.subject||requestedRevision!==current.revision)
   throw Error(T('La entrega no pertenece a la vista activa de Evolución.','The delivery does not belong to the active Evolution view.'));
  if(!delivery||!/^dlv_[a-zA-Z0-9_-]{1,100}$/.test(delivery.id)||delivery.kind!=='construction-evolution'
    ||!['vídeo','presentación'].includes(delivery.output)||typeof delivery.title!=='string'||delivery.title.length>240
    ||typeof delivery.withVideo!=='boolean'||delivery.bytes!==null&&(!Number.isSafeInteger(delivery.bytes)||delivery.bytes<0)
    ||delivery.sha256!==null&&!SHA.test(delivery.sha256))
   throw Error(T('Datos de registro de la entrega inválidos.','Invalid delivery record data.'));
  const basis=await app.persistence.requireSaved(),snap=await snapshot(),expected=await nowFingerprints(snap);
  const session=app.persistence.session,state=session.state();
  if(!validFrame()||entryId!==app.entryId||state.status!=='saved'||state.outdated||state.revision!==basis.revision
    ||requestedRevision!==snap.revision||Object.keys(expected).some(k=>expected[k]!==delivery.fingerprints?.[k]))
   throw Error(T('Los datos de la entrega han cambiado. Vuelve a abrir Evolución.','The delivery data has changed. Open Evolution again.'));
  const {id,output,title,withVideo,bytes,sha256}=delivery;
  const record={id,kind:'construction-evolution',output,title,withVideo,bytes,sha256,fingerprints:expected};
  const prior=snap.record?.deliveries.find(d=>d.id===id);
  if(prior){
   if(Object.keys(record).some(k=>JSON.stringify(prior[k])!==JSON.stringify(record[k])))throw Error(T('Ese identificador de entrega ya está registrado con otros datos.','That delivery identifier is already registered with other data.'));
   return {id,revision:basis.revision};
  }
  store().addDelivery(entryId,snap.subject,record);
  const saved=await app.persistence.requireSaved();
  document.dispatchEvent(new CustomEvent('construction-delivered',{detail:{deliveryId:id}}));
  return {id,revision:saved.revision};
 }
 // Messages from the Evolución page (same origin only).
 addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==frame?.contentWindow||!e.data||e.data.type!=='rubik-construction')return;const d=e.data;
  if(['itemId','taskId','elementKey','deliveryId'].some(k=>d[k]!==undefined&&(typeof d[k]!=='string'||d[k].length>180)))return;
  if(d.action==='close')closeEvolution();
  if(d.action==='open-plan')over(()=>window.FloorPlanConstructionPlanUI.open({tab:d.itemId?'items':d.elementKey?'elements':'tasks',taskId:d.taskId||null,itemId:d.itemId||null,elementKey:d.elementKey||null}),'#planDialog');
  if(d.action==='open-budget')over(()=>openBudgetAt(d.itemId||null),'#budgetDialog');
  if(d.action==='open-site')over(()=>window.FloorPlanTerritoryUI?.open(),'#territoryDialog');
  if(d.action==='delivered'&&!app.persistence.session)document.dispatchEvent(new CustomEvent('construction-delivered',{detail:{deliveryId:d.deliveryId}}));});

 /* ---------- budget dialog: partida → tareas → elementos (read-only) ---------- */
 let linkCache=null;
 function linksNow(){try{const e=entry(),s=R.subjectOf(e),rec=store().get(e.id,s);if(!rec?.schedule||s.type!=='project')return null;return {L:R.links(rec.schedule),schedule:rec.schedule};}catch{return null;}}
 window.FloorPlanBudgetLinks={decorate(th,itemId){
  const EN=typeof LANG==='string'&&LANG==='en',tl=(es,en)=>EN?en:es,loc=EN?'en-GB':T('es-ES','en-GB');
  if(!linkCache||linkCache.at<Date.now()-500)linkCache={at:Date.now(),v:linksNow()};const v=linkCache.v;
  const box=el('div',undefined,th,'budget-links');box.dataset.links=itemId;
  if(!v){el('span',tl('Sin plan de obra: esta partida no está asignada a tareas.','No works plan: this item is not assigned to tasks.'),box);return;}
  const tasks=v.L.byItem.get(itemId)||[];
  if(!tasks.length){el('span',tl('Sin tarea en el plan: importe sin asignar.','No task in the plan: amount not assigned.'),box);}
  else{el('span',tl('Plan:','Plan:'),box);for(const t of tasks){const b=el('button',`${t.wbs} ${t.title} · ${t.sharePercent.toLocaleString(loc)} %`,box,'cx-link');b.type='button';b.dataset.task=t.taskId;b.onclick=()=>window.FloorPlanConstructionPlanUI?.open({tab:'tasks',taskId:t.taskId});}
   const n=v.L.elementsOfItem(itemId).length;el('span',`· ${n} ${EN?(n===1?'element':'elements'):(n===1?'elemento':'elementos')}`,box);
   const pend=100-v.L.allocatedPercent(itemId);if(pend>0)el('span',`· ${pend.toLocaleString(loc)} % ${tl('sin asignar','not assigned')}`,box);}
  const open=el('button',tl('Ver en el plan','See in the plan'),box,'cx-link');open.type='button';open.dataset.itemPlan=itemId;open.onclick=()=>window.FloorPlanConstructionPlanUI?.open({tab:'items',itemId});
 }};

 /* ---------- entry points in the real work areas ---------- */
 const SYMBOL={plan:'M4 5h16M4 10h10M4 15h13M4 20h7M18 13l3 3-3 3',prices:'M4 4h10l6 6v10H4zM14 4v6h6M8 14h8M8 18h5',evolution:'M3 20h18M5 20V9l7-5 7 5v11M9 20v-6h6v6M3 4l3 2',catastro:'M3 6l7-3 11 4-3 13-12 1zM8 10h8v7H8z'};
 function sym(card,key){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','professional-symbol');svg.setAttribute('aria-hidden','true');const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',SYMBOL[key]);svg.append(p);card.prepend(svg);}
 const RESULT_TEXT={get absent(){return T('Sin plan de obra','No construction plan');},get match(){return T('Plan al día','Plan up to date');},get obsolete(){return T('Plan desactualizado','Plan out of date');},get mismatch(){return T('Plan de otro proyecto','Plan of another project');}};
 function planState(snap){
  if(snap.recordError)return {text:R.human(snap.recordError),tone:'bad'};
  const corr=R.correspondence(snap.record,{subject:snap.subject,revision:snap.revision}),plan=corr.find(c=>c.aspect==='plan');
  const s=snap.record?.schedule;let text=RESULT_TEXT[plan.result];
  if(s&&!s.tasks.length)text=T('Borrador · 0 tareas','Draft · 0 tasks');else if(s){const b=S.bounds(s);text=`${s.tasks.length} ${s.tasks.length===1?T('tarea','task'):T('tareas','tasks')}${b.startDate?` · ${day(b.startDate)} – ${day(b.endDate)}`:''} · ${s.review.status==='reviewed'?T('revisado (declarado)','reviewed (declared)'):T('borrador','draft')}`;}
  return {text,tone:plan.result==='match'?'ok':plan.result==='absent'?'':'warn',result:plan.result,corr};
 }
 /* Recorrido de obra (novice guide): the five steps of the construction flow in order, each with its real state and ONE
    primary action on the next step. In Budget, steps shared with a card point to that card’s action. */
 async function journey(grid,snap,area){
  grid.querySelector('#obraJourney')?.remove();
  // The stored plan may use the compact 0.1.0 fields (elementIds/budgetItemIds): read it in its full form, as the editor does.
  const sch=snap.record?.schedule;let tasks=[];try{tasks=sch?window.FloorPlanConstructionSchedule.canonical(sch).tasks:[];}catch{tasks=sch?.tasks||[];}const isBuilding=snap.subject.type==='building';
  let priced=0,total=0;const b=budgetFor(snap.subject);
  if(b.kind==='project'&&b.budget){try{const c=window.FloorPlanBudget.calculateBudget(b.budget);total=c.lines.length;priced=total-c.totals.unpricedItemIds.length;}catch{total=b.budget.items.length;}}
  // A milestone (one day, nothing linked) builds nothing: only the works count for the links step.
  const works=tasks.filter(t=>!(t.startDate===t.endDate&&!(t.elements||[]).length)),withEl=works.filter(t=>(t.elements||[]).length).length,withIt=works.filter(t=>(t.budgetAllocations||[]).length).length;
  const ds=sch?await deliveryState(snap).catch(()=>null):null;
  // Every action opens the same dialog as its card; when that dialog closes the workspace (and this guide) is redrawn and the
  // focus goes to the new next step, so the novice always sees where they are.
  const refresh=()=>{const a=window.FloorPlanProfessionalUI?.area;if(a)window.FloorPlanProfessionalUI.open(a);setTimeout(()=>document.querySelector('#obraJourney [aria-current=step] button')?.focus(),400);};
  const viaDialog=(fn,sel)=>async()=>{await fn();const d=document.querySelector(sel);if(d?.open)d.addEventListener('close',refresh,{once:true});};
  const openBudget=viaDialog(()=>document.querySelector('#professionalWorkspace [data-route="budget-edit"]')?.click(),'#budgetDialog');
  const goToCard=route=>()=>{const action=grid.querySelector(`[data-route="${route}"]`);if(!action)return;
   action.scrollIntoView({block:'center',inline:'nearest'});action.focus({preventScroll:true});};
  const budgetAction=area==='budget'?[T('Ir a la ficha de presupuesto','Go to the budget card'),goToCard('budget-edit')]:[T('Abrir presupuesto','Open budget'),openBudget];
  const planAction=area==='budget'?[T('Ir a la ficha del plan de obra','Go to the construction plan card'),goToCard('construction-plan')]:
   [sch?T('Abrir plan de obra','Open construction plan'):T('Crear plan de obra','Create construction plan'),viaDialog(()=>window.FloorPlanConstructionPlanUI.open(),'#planDialog')];
  const steps=[
   {k:'precios',t:T('Pon precio a las partidas','Price the items'),done:isBuilding||total>0&&priced===total,
    s:isBuilding?T('En un edificio, cada planta tiene su presupuesto: ábrelo desde la planta.','In a building, each level has its own budget: open it from the level.'):total?T(`${priced} de ${total} partidas con precio${priced<total?' · las que no tienen precio no suman':''}`,`${priced} of ${total} items priced${priced<total?' · unpriced items are not added up':''}`):T('Todavía no hay partidas: dibuja estancias y huecos en Diseñar.','There are no items yet: draw rooms and openings in Design.'),
    a:isBuilding||!total?null:budgetAction},
   {k:'plan',t:T('Crea el plan de obra','Create the construction plan'),done:!!sch&&tasks.length>0,s:sch?`${tasks.length} ${tasks.length===1?T('tarea guardada','saved task'):T('tareas guardadas','saved tasks')}${sch.review?.status==='reviewed'?T(' · revisado',' · reviewed'):T(' · en borrador: cuando lo compruebes, márcalo como revisado en el plan',' · draft: once you have checked it, mark it as reviewed in the plan')}`:T('Añade las tareas con sus fechas y dependencias.','Add the tasks with their dates and dependencies.'),
    a:planAction},
   {k:'vinculos',t:T('Vincula cada tarea con lo que construye','Link each task to what it builds'),done:works.length>0&&withEl===works.length&&(isBuilding||withIt>0),
    s:tasks.length?T(`${withEl} de ${works.length} ${works.length===1?'trabajo':'trabajos'} con elementos del proyecto${isBuilding?'':` · ${withIt} con partidas del presupuesto`}`,`${withEl} of ${works.length} ${works.length===1?'job':'jobs'} with project elements${isBuilding?'':` · ${withIt} with budget items`}`):T('Primero crea el plan de obra.','First create the construction plan.'),
    a:tasks.length?[T('Revisar vínculos','Check links'),viaDialog(()=>window.FloorPlanConstructionPlanUI.open({tab:'tasks'}),'#planDialog')]:null},
   {k:'evolucion',t:T('Mira la obra día a día','Watch the works day by day'),done:tasks.length>0&&(seen(snap.entry.id)||!!ds),optional:true,s:tasks.length?T('Evolución 4D: la casa se construye según tu plan; puedes pausar, retroceder y abrir cada elemento.','4D evolution: the house is built following your plan; you can pause, go back and open each element.'):T('Disponible cuando el plan tenga tareas.','Available once the plan has tasks.'),
    a:tasks.length?[T('Ver evolución 4D','See 4D evolution'),()=>openEvolution()]:null},
   {k:'entrega',t:T('Entrega a tu cliente','Deliver to your client'),done:ds?.result==='match',s:ds?(ds.result==='match'?T('Última entrega al día con el proyecto.','Last delivery up to date with the project.'):T('Hay cambios desde la última entrega: genera una nueva versión.','There are changes since the last delivery: generate a new version.')):T('Vídeo y presentación para el cliente, con tu firma. Se descargan en tu equipo: no se publica nada.','Video and presentation for the client, with your signature. They are downloaded to your device: nothing is published.'),
    a:tasks.length?[T('Preparar entrega','Prepare delivery'),()=>openEvolution({mode:'deliver'})]:null}];
  const next=steps.find(x=>!x.done&&!x.optional&&x.a)||steps.find(x=>!x.done&&x.a);
  const sec=el('section',undefined,null,'cx-journey');sec.id='obraJourney';sec.setAttribute('aria-labelledby','obraJourneyTitle');
  const h=el('h2',T('Recorrido de obra','Steps of the works'),sec);h.id='obraJourneyTitle';
  const doneN=steps.filter(x=>x.done).length;el('p',T(`${doneN} de ${steps.length} pasos hechos${next?` · Siguiente: ${next.t.toLowerCase()}`:' · todo al día'}`,`${doneN} of ${steps.length} steps done${next?` · Next: ${next.t.toLowerCase()}`:' · everything up to date'}`),sec,'cx-journey-sum');
  const ol=el('ol',undefined,sec);
  steps.forEach((x,i)=>{const li=el('li',undefined,ol,'cx-jstep');li.dataset.step=x.k;li.dataset.state=x.done?'done':x===next?'next':'todo';if(x===next)li.setAttribute('aria-current','step');
   el('span',x.done?'✓':String(i+1),li,'cx-jnum').setAttribute('aria-hidden','true');const body=el('div',undefined,li);
   el('b',x.t+(x.done?T(' · hecho',' · done'):x===next?T(' · siguiente paso',' · next step'):''),body);el('span',x.s,body,'cx-jtext');
   if(x.a){const bt=el('button',x.a[0],body,x===next&&!(area==='budget'&&(x.k==='precios'||x.k==='plan'))?'btn primary':'btn');bt.type='button';bt.dataset.journey=x.k;bt.onclick=x.a[1];}});
  (area==='deliver'?grid:grid).prepend(sec);
 }
 async function cards(area,grid,{card,detail,route}){
  ensureStyles();const snap=await snapshot().catch(()=>null);if(!snap||!grid.isConnected)return;
  if(area==='budget'||area==='deliver')await journey(grid,snap,area).catch(e=>console.warn('[Recorrido de obra]',e?.message||e));
  if(area==='budget'){
   const st=planState(snap),c=card(grid,T('Plan de obra','Construction plan'),st.text);c.dataset.module='construction-plan';c.id='constructionPlanCard';sym(c,'plan');
   if(st.result==='obsolete')detail(c,T('El proyecto ha cambiado desde que guardaste el plan: revisa los vínculos y vuelve a guardarlo.','The project has changed since you saved the plan: check the links and save it again.'));
   detail(c,snap.subject.type==='building'?T('Tareas, fechas, dependencias y elementos de las dos plantas. Los importes se consultan por planta: RUBIK todavía no tiene presupuesto de edificio.','Tasks, dates, dependencies and elements of both levels. Amounts are shown per level: RUBIK has no whole-building budget yet.'):T('Tareas, fechas, dependencias, elementos del proyecto y reparto de partidas del presupuesto. Nada cambia de fecha sin tu decisión.','Tasks, dates, dependencies, project elements and allocation of budget items. No date changes without your decision.'));
   const sch=snap.record?.schedule;route(c,!sch?T('Crear plan de obra','Create construction plan'):sch.tasks.length?T('Abrir plan de obra','Open construction plan'):T('Añadir primera tarea','Add first task'),'construction-plan',()=>window.FloorPlanConstructionPlanUI.open({addTask:!!sch&&!sch.tasks.length}),true);
   if(snap.record?.schedule)route(c,T('Ver evolución','See evolution'),'construction-evolution',()=>openEvolution());
   const managed=window.FloorPlanCostCatalog?.managedStatus?.();
   const p=card(grid,T('Precios de referencia','Reference prices'),managed?T('Bases de precios que aportes y tarifa del estudio','Price bases you supply and your studio’s price list'):T('No disponible','Not available'));p.dataset.module='reference-prices';p.id='referencePricesCard';sym(p,'prices');
   const changes=snap.record?.priceHistory?.[app.project.id]?.length||0;
   detail(p,T('Busca por código, texto o familia, compara con tu precio y decide. Nada se aplica sin tu confirmación','Search by code, text or family, compare with your price and decide. Nothing is applied without your confirmation')+(changes?` · ${changes} ${changes===1?T('cambio registrado','recorded change'):T('cambios registrados','recorded changes')}`:'')+'.');
   detail(p,T('El catálogo de precios gestionado por RUBIK no está disponible mientras su permiso de uso no esté documentado.','The price catalogue managed by RUBIK is not available while permission to use it is not documented.'));
   if(window.FloorPlanReferencePricesUI)route(p,T('Buscar precios de referencia','Search reference prices'),'reference-prices',()=>window.FloorPlanReferencePricesUI.open(),false);
  }
  if(area==='deliver'){
   // AE-2 · la ficha P4 (hitos) también en inglés: antes se construía solo en español.
   const lg=typeof LANG==='string'?LANG:'es',t2=(es,en)=>lg==='es'?es:en;
   const st=planState(snap),last=snap.record?.deliveries?.at(-1),c=card(grid,t2('Evolución de obra','Construction evolution'),snap.record?.schedule?st.text:t2('Necesita un plan de obra','Needs a construction plan'));c.dataset.module='construction-delivery';c.id='constructionDeliveryCard';sym(c,'evolution');
   detail(c,t2('Vídeo MP4 y presentación HTML de la obra prevista, con tu firma, desde el plan y el presupuesto de este proyecto. Se descargan en este equipo: no se publica nada.','MP4 video and HTML presentation of the planned works, with your signature, from this project\'s plan and budget. They are downloaded on this device: nothing is published.'));
   const ds=await deliveryState(snap);
   if(ds){const d=detail(c,`${t2('Última entrega','Last delivery')}: ${new Date(ds.last.at).toLocaleString(lg==='es'?T('es-ES','en-GB'):'en-GB',{dateStyle:'medium',timeStyle:'short'})} · ${ds.result==='match'?t2('corresponde al estado actual','matches the current state'):t2('desactualizada: ha cambiado ','out of date: changed ')+ds.changed.join(', ')+t2('. La entrega descargada no cambia; genera una nueva versión.','. The downloaded delivery does not change; generate a new version.')}`);d.id='deliveryState';d.dataset.result=ds.result;}
   if(snap.record?.schedule)route(c,t2('Preparar evolución de obra','Prepare construction evolution'),'construction-delivery',()=>openEvolution({mode:'deliver'}),true);
   else route(c,t2('Crear plan de obra','Create construction plan'),'construction-plan-from-deliver',()=>window.FloorPlanConstructionPlanUI.open());
   window.RubikSiteVisit?.whenRecorded(c,()=>{
    if(snap.entry.id!==app.entryId)return;
    route(c,t2('Consultar visita de obra','View site visit'),'evolution-site-visit',()=>window.RubikSiteVisit.open('review'));
   });
   const items=grid.querySelector('[data-group="experience"] .professional-group-items');if(items)items.append(c);
  }
  if(area==='analyze'){
   const s=app.levelContext?window.FloorPlanBuildingUI?.site:app.project.site,src=s?.parcel?.source,card0=grid.querySelector('.professional-card [data-route="territory"]')?.closest('.professional-card');
   if(card0&&s?.parcel){const origin=src?.providerId==='catastro-inspire-wfs'?T('Consulta oficial al Catastro','Official Cadastre query'):src?.providerId==='catastro-inspire-cp'?T('GML del Catastro aportado','Cadastre GML supplied'):T('Parcela introducida','Parcel entered by hand');
    const d=detail(card0,T(`${origin} · referencia ${s.parcel.reference||'—'} · ${s.parcel.sourceCrs||''}`,`${origin} · reference ${s.parcel.reference||'—'} · ${s.parcel.sourceCrs||''}`));d.id='parcelOrigin';}
  }
 }
 window.FloorPlanConstructionContext={entry,subject,snapshot,store,budgetFor,persistBudget,nowFingerprints,deliveryState,elementLabel,rolesFor,siteLabel,whyNot,TYPE,ROLE,LIFE,eur,day,short};
 window.FloorPlanConstructionUI={cards,openEvolution,closeEvolution,planState,evolutionBridge,get evolutionFrame(){return frame;}};
})();
