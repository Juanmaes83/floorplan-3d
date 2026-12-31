/* FT3D-8 · M2 (S4-C): Presupuestar → Plan de obra. Editor of the construction plan of the OPEN project, persisted in
   its construction record. The schedule engine (FloorPlanConstructionSchedule 0.2.0) validates every change and
   never moves a date: a broken dependency is explained and the professional fixes it. Tasks link to real elements
   of the saved project (roles allowed by the FT3D-8 rules) and to budget items with explicit percentages (never above
   100 %, never repeated). One links index serves the three directions: item → tasks/elements, task → items/elements,
   element → tasks. A review is a declaration, never an authenticated approval. */
(function(){
 'use strict';
 const T=(es,en)=>typeof FloorPlanText==='function'?FloorPlanText(es,en):es;
 const app=window.FloorPlanApp,C=window.FloorPlanConstructionContext,R=window.FloorPlanConstructionRecord,A=window.FloorPlanConstructionProject,S=window.FloorPlanConstructionSchedule,B=window.FloorPlanBudget;
 if(!app||!C||!R||!A||!S||!B)return;
 const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;parent?.append(n);return n;};
 const btn=(text,parent,cls='btn')=>{const b=el('button',text,parent,cls);b.type='button';return b;};
 // Iconos lineales propios (SVG en línea, sin dependencias ni fuentes de iconos): heredan el color del botón.
 const ICONS={copy:'M8 8h11v11H8zM5 16H4V5h11v1',trash:'M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M10 11v5M14 11v5',download:'M12 4v11M7 10l5 5 5-5M5 19h14',check:'M5 12l4 4 10-10'};
 const icon=(name,parent)=>{const NS='http://www.w3.org/2000/svg',g=document.createElementNS(NS,'svg');g.setAttribute('viewBox','0 0 24 24');g.setAttribute('aria-hidden','true');g.setAttribute('class','cx-svg');
  const p=document.createElementNS(NS,'path');p.setAttribute('d',ICONS[name]);g.append(p);parent?.prepend(g);return g;};
 const chip=(text,parent,tone='')=>el('span',text,parent,'cx-chip'+(tone?' '+tone:''));
 const pct=v=>v.toLocaleString(T('es-ES','en-GB'),{maximumFractionDigits:2})+T(' %','%');
 const LOST=/^(No viaja|Not carried over): /;
 const DEP={get FS(){return T('Fin → inicio','Finish → start');},get SS(){return T('Inicio → inicio','Start → start');},get FF(){return T('Fin → fin','Finish → finish');},get SF(){return T('Inicio → fin','Start → finish');}};
 const {eur,day,short}=C;
 const DAY=86400000,ms=d=>Date.parse(d+'T00:00:00Z'),days=(a,b)=>Math.round((ms(b)-ms(a))/DAY)+1;

 let nowF=null,snap=null,inv=null,byKey=new Map(),money=null,draft=null,dirty=false,tab='tasks',focus={},editing=null,closing=false,review=false,message='',error='',removing=null,mspdiNote=null;
 const dialog=el('dialog',undefined,document.body,'cx-dialog');dialog.id='planDialog';dialog.setAttribute('aria-labelledby','planTitle');
 dialog.addEventListener('cancel',e=>{if(dirty){e.preventDefault();closing=true;draw();}});
 // D-05: leaving or reloading the page with unsaved plan changes asks first (the browser shows its own warning).
 addEventListener('beforeunload',e=>{if(dirty&&dialog.open){e.preventDefault();e.returnValue='';}});

 /* ---------- data ---------- */
 const stored=()=>snap.record?.schedule||null;
 const tasks=()=>draft?draft.tasks:[];
 const task=id=>tasks().find(t=>t.id===id);
 function budgetNow(){const b=C.budgetFor(snap.subject);if(b.kind!=='project'||!b.budget)return {kind:b.kind,levels:b.levels||null,budget:null,calc:null,report:null};
  const calc=B.calculateBudget(b.budget);let report=null,reportError=null;
  if(draft&&draft.tasks.length){try{report=S.budgetReport(asStored(),b.budget,B);}catch(e){reportError=e.message;}}
  return {kind:'project',budget:b.budget,calc,report,reportError};}
 // The rich (canonical) working copy, stored in the 0.1-compatible shape the engine produces.
 const asStored=(d=draft,revision)=>S.validate({...d,projectRef:{...d.projectRef,...(revision?{revision}:{})}});
 function change(fn,okText='',{silent=false}={}){
  // Every change is checked by the engine before it is kept; a reviewed plan goes back to draft (its binding becomes obsolete).
  const next=structuredClone(draft);fn(next);if(next.review.status==='reviewed')next.review={status:'draft',by:null,at:null};
  try{draft=S.canonical(S.validate(next));}catch(e){error=explain(e.message,next.tasks);if(!silent)draw();return false;}
  dirty=true;error='';message=okText;money=budgetNow();draw();return true;
 }
 // Engine messages → plain Spanish, with what to do. Dates are never changed for the professional.
 function explain(msg,list=tasks()){
  const title=id=>list.find(t=>t.id===id)?.title||id;let m;
  if((m=/dependency (\S+) -> (\S+) \((\w\w)([+-]\d+)d\) violated by (\d+) day/.exec(msg)))return T(`«${title(m[2])}» no cumple su dependencia con «${title(m[1])}» (${DEP[m[3]]}${+m[4]?`, desfase ${m[4]} días`:''}): le faltan ${m[5]} ${m[5]==='1'?'día':'días'}. Ajusta las fechas; RUBIK no las mueve por ti.`,`«${title(m[2])}» does not meet its dependency on «${title(m[1])}» (${DEP[m[3]]}${+m[4]?`, lag ${m[4]} days`:''}): it is ${m[5]} ${m[5]==='1'?'day':'days'} short. Adjust the dates; RUBIK does not move them for you.`);
  if(/dependency cycle/.test(msg))return T('Las dependencias forman un ciclo: una tarea no puede depender, directa o indirectamente, de sí misma.','The dependencies form a loop: a task cannot depend, directly or indirectly, on itself.');
  if(/self-dependency/.test(msg))return T('Una tarea no puede depender de sí misma.','A task cannot depend on itself.');
  if(/ends before its start/.test(msg))return T('La fecha de fin es anterior a la de inicio.','The finish date is earlier than the start date.');
  if(/beyond 100/.test(msg))return T('Esa partida superaría el 100 % repartido entre tareas: un importe no puede contarse dos veces.','That item would exceed 100% shared between tasks: an amount cannot be counted twice.');
  if(/YYYY-MM-DD|real calendar date/.test(msg))return T('Introduce una fecha de inicio y una de fin válidas.','Enter a valid start date and a valid finish date.');
  if(/assigned to both/.test(msg))return T('Ese elemento ya tiene ese mismo papel en otra tarea. Elige otro papel o quítalo de la otra tarea.','That element already has the same role in another task. Choose another role or remove it from the other task.');
  if(/sharePercent/.test(msg))return T('El porcentaje debe ser mayor que 0 y como máximo 100, con dos decimales como máximo.','The percentage must be greater than 0 and no more than 100, with two decimals at most.');
  if(/lagDays/.test(msg))return T('El desfase debe ser un número entero de días.','The lag must be a whole number of days.');
  if(/title|wbs|non-empty/.test(msg))return T('Completa el título y el código de la tarea.','Fill in the title and the code of the task.');
  if(/duplicate task/.test(msg))return T('Ya existe una tarea con ese identificador.','There is already a task with that identifier.');
  if(/contradict/.test(msg))return T('No se ha podido actualizar la tarea: sus elementos o partidas no coinciden con la versión guardada. Vuelve a abrirla e inténtalo de nuevo.','The task could not be updated: its elements or items do not match the saved version. Open it again and retry.');
  console.warn('[Plan de obra] validación:',msg);
  return T('No se ha podido aplicar el cambio. Revisa los datos de la tarea e inténtalo de nuevo.','The change could not be applied. Check the task data and try again.');
 }
 const brokenLinks=()=>tasks().flatMap(t=>t.elements.filter(e=>!e.elementId.startsWith(A.ILLUSTRATIVE_PREFIX)&&!byKey.has(e.elementId)).map(e=>({taskId:t.id,elementId:e.elementId})));
 const unknownItems=()=>{const ids=new Set(money?.budget?.items.map(i=>i.id)||[]);return money?.kind==='project'&&money.budget?tasks().flatMap(t=>t.budgetAllocations.filter(a=>!ids.has(a.itemId)).map(a=>({taskId:t.id,itemId:a.itemId}))):[];};

 /* ---------- open / save ---------- */
 async function open({tab:t='tasks',taskId=null,itemId=null,elementKey=null,addTask=false}={}){
  snap=await C.snapshot();nowF=await C.nowFingerprints(snap);inv=A.inventory(snap.doc);byKey=new Map(inv.elements.map(e=>[e.key,e]));
  draft=stored()?S.canonical(stored()):null;dirty=false;editing=null;closing=false;review=false;removing=null;mspdiNote=null;message='';error=snap.recordError?R.human(snap.recordError):'';
  money=budgetNow();tab=t;focus={taskId,itemId,elementKey};draw();if(!dialog.open)dialog.showModal();
  (dialog.querySelector('.is-focus button, .is-focus')||dialog.querySelector('#planTitle')).focus({preventScroll:false});
  dialog.querySelector('.is-focus')?.scrollIntoView({block:'center'});
  // §5.3 · «Añadir primera tarea» lleva directamente al formulario de la nueva tarea, con el foco en su título.
  if(addTask&&draft){editing={id:null,milestone:false};draw();const ti=dialog.querySelector('#taskTitle');ti?.scrollIntoView({block:'center'});ti?.focus();}
 }
 // «Cerrar» pressed while a save is still running waits for it: otherwise it warned about unsaved changes that were already saved.
 let pending=null;
 const track=run=>(...args)=>{const p=run(...args);pending=p;return p.finally(()=>{if(pending===p)pending=null;});};
 const save=track(async({quiet=false,userEvent}={})=>{
  if(brokenLinks().length){error=T('Hay tareas vinculadas a elementos que ya no existen en el proyecto. Quítalos antes de guardar (pestaña Comprobaciones).','Some tasks are linked to elements that no longer exist in the project. Remove them before saving (Checks tab).');tab='checks';draw();return false;}
  if(unknownItems().length){error=T('Hay tareas con partidas que ya no están en el presupuesto. Quítalas antes de guardar (pestaña Comprobaciones).','Some tasks have items that are no longer in the budget. Remove them before saving (Checks tab).');tab='checks';draw();return false;}
  try{
   snap=await C.snapshot();
   // Saving declares the plan for the CURRENT revision of the project: the professional has just reviewed it.
   const doc=asStored(draft,snap.revision);C.store().saveSchedule(snap.entry.id,snap.subject,doc,{action:stored()?'save':'create'});
   await app.persistence.requireSaved(userEvent);
   snap=await C.snapshot();nowF=await C.nowFingerprints(snap);draft=S.canonical(stored());dirty=false;error='';if(!quiet)message=T(`Plan guardado para la revisión ${short(snap.revision)} del proyecto.`,`Plan saved for revision ${short(snap.revision)} of the project.`);money=budgetNow();draw();return true;
  }catch(e){error=R.human(e);draw();return false;}
 });
 const markReviewed=track(async by=>{
  if(!by.trim()){error=T('Escribe quién declara la revisión.','Enter who declares the review.');draw();return;}
  draft={...draft,review:{status:'reviewed',by:by.trim(),at:new Date().toISOString()}};dirty=true;
  if(!await save({quiet:true}))return;
  try{const s=stored(),b=money.kind==='project'?money.budget:null;
   const binding=A.createBinding({id:R.newId('bnd'),source:snap.doc,fingerprints:{project:snap.revision,schedule:await A.fingerprint(S.validate(s)),budget:b?await A.fingerprint(b):null},
    scheduleId:s.id,budgetId:b?.id||null,review:{status:'reviewed',by:by.trim(),at:s.review.at},createdAt:new Date().toISOString()});
   C.store().saveBinding(snap.entry.id,snap.subject,binding);await app.persistence.requireSaved();snap=await C.snapshot();nowF=await C.nowFingerprints(snap);review=false;message=T('Plan marcado como revisado. Es tu declaración: RUBIK no la convierte en una aprobación firmada.','Plan marked as reviewed. It is your declaration: RUBIK does not turn it into a signed approval.');draw();
  }catch(e){error=R.human(e);draw();}
 });
 async function close(force=false){if(pending&&!force)await pending.catch(()=>{});if(dirty&&!force){closing=true;draw();return;}dialog.close();}

 /* ---------- drawing ---------- */
 function draw(){
  const scrollTop=dialog.querySelector('.cx-body')?.scrollTop||0;dialog.replaceChildren();
  const head=el('div',undefined,dialog,'cx-head'),hl=el('div',undefined,head);const h=el('h2',T('Plan de obra','Construction plan'),hl);h.id='planTitle';h.tabIndex=-1;
  const sub=el('p',undefined,hl,'cx-subject');sub.id='planSubject';el('b',snap.entry.name,sub);
  el('span',T(`${snap.subject.type==='building'?'Edificio':'Proyecto'} · revisión ${short(snap.revision)}${snap.level?' · planta activa: '+snap.level.name:''}`,`${snap.subject.type==='building'?'Building':'Project'} · revision ${short(snap.revision)}${snap.level?' · active level: '+snap.level.name:''}`),sub);
  const corr=R.correspondence(snap.record,nowF?R.nowOf(snap.subject,nowF):{subject:snap.subject,revision:snap.revision}),plan=corr.find(c=>c.aspect==='plan'),rev=corr.find(c=>c.aspect==='review');
  if(draft){chip(draft.review.status==='reviewed'?T('Revisado (declarado)','Reviewed (declared)'):T('Borrador','Draft'),sub,draft.review.status==='reviewed'?'ok':'');if(plan.result==='obsolete'&&!dirty)chip(T('Plan desactualizado','Plan out of date'),sub,'warn');if(rev.result==='obsolete')chip(T('Revisión anterior desactualizada','Previous review out of date'),sub,'warn');if(dirty)chip(T('Cambios sin guardar','Unsaved changes'),sub,'info');}
  if(snap.duplicate)chip(T('Identidad duplicada en la biblioteca','Duplicate identity in the library'),sub,'bad');
  const x=btn(T('Cerrar','Close'),head);x.id='planClose';x.onclick=()=>close();
  const body=el('div',undefined,dialog,'cx-body');
  if(snap.duplicate)banner(body,'bad',T('Este documento está dos veces en tu biblioteca','This document is in your library twice'),T('RUBIK no mezcla sus datos: el plan se guarda solo para esta entrada. Si es una copia, usa «Duplicar» en la biblioteca para darle identidad propia.','RUBIK does not mix their data: the plan is saved for this entry only. If it is a copy, use «Duplicate» in the library to give it its own identity.'));
  if(!draft){empty(body);}else{
   if(plan.result==='obsolete'&&!dirty)banner(body,'warn',T('El proyecto ha cambiado desde que se guardó este plan','The project has changed since this plan was saved'),T(`Revisión del plan ${short(plan.expected)} · revisión actual ${short(plan.current)}. Revisa los vínculos con elementos (pestaña Comprobaciones) y guarda el plan para declararlo sobre la revisión actual.`,`Plan revision ${short(plan.expected)} · current revision ${short(plan.current)}. Check the links to elements (Checks tab) and save the plan to declare it against the current revision.`));
   if(snap.subject.type==='building')banner(body,'',T('Edificio de varias plantas','Building with several levels'),T('Las tareas pueden vincular elementos de todas las plantas. RUBIK guarda un presupuesto por planta y todavía no tiene presupuesto de edificio: los importes se consultan por planta y no se reparten entre las tareas del edificio.','Tasks can link elements on every level. RUBIK keeps one budget per level and has no whole-building budget yet: amounts are shown per level and are not shared between the building’s tasks.'));
   plans(body);tabs(body);
   ({tasks:tasksTab,items:itemsTab,elements:elementsTab,checks:checksTab})[tab](body);
  }
  const foot=el('div',undefined,dialog,'cx-foot');
  const st=el('p',message,foot,'cx-status cx-grow');st.id='planStatus';st.setAttribute('role','status');st.setAttribute('aria-live','polite');
  const er=el('p',error,foot,'cx-err cx-grow');er.id='planError';er.setAttribute('role','alert');
  if(closing){el('span',T('Tienes cambios sin guardar.','You have unsaved changes.'),foot);const sv=btn(T('Guardar y cerrar','Save and close'),foot,'btn primary');sv.id='planSaveClose';sv.onclick=async userEvent=>{if(await save({userEvent}))close(true);};
   const ds=btn(T('Descartar cambios','Discard changes'),foot);ds.id='planDiscard';ds.onclick=()=>{dirty=false;close(true);};const k=btn(T('Seguir editando','Keep editing'),foot);k.onclick=()=>{closing=false;draw();};}
  else if(draft){
   const sv=btn(T('Guardar plan','Save plan'),foot,'btn primary');sv.id='planSave';sv.disabled=!dirty&&plan.result==='match';sv.onclick=userEvent=>save({userEvent});
   const rv=btn(draft.review.status==='reviewed'&&!dirty?T('Revisado','Reviewed'):T('Marcar como revisado…','Mark as reviewed…'),foot);rv.id='planReview';rv.disabled=!draft.tasks.length;rv.onclick=()=>{review=!review;draw();};
   const ev=btn(T('Ver evolución','See evolution'),foot);ev.id='planEvolution';ev.disabled=!stored();ev.onclick=async()=>{if(dirty){error=T('Guarda el plan antes de ver su evolución.','Save the plan before viewing its evolution.');draw();return;}dialog.close();await window.FloorPlanConstructionUI.openEvolution();};
   const xg=el('div',undefined,foot,'cx-export-group');xg.setAttribute('role','group');xg.setAttribute('aria-label',T('Exportar el plan guardado','Export the saved plan'));el('span',T('Exportar','Export'),xg,'cx-export-label');
   const ex=btn('Plan (JSON)',xg,'btn cx-export');icon('download',ex);ex.title=T('Exportar plan (JSON) · formato de RUBIK','Export plan (JSON) · RUBIK format');ex.id='planExport';ex.disabled=!stored();ex.onclick=()=>download(new Blob([S.serialize(stored())],{type:'application/json'}),T(`plan-de-obra-${(snap.entry.name||'proyecto').replace(/[^\w]+/g,'-').toLowerCase()}.json`,`construction-plan-${(snap.entry.name||'project').replace(/[^\w]+/g,'-').toLowerCase()}.json`));
   // M13: el plan GUARDADO, tal cual, en MSPDI (Microsoft Project y GanttProject). No cambia el plan ni sus fechas.
   const mx=btn('Microsoft Project / GanttProject (XML)',xg,'btn cx-export');icon('download',mx);mx.id='planExportMspdi';mx.disabled=!stored()||!window.FloorPlanScheduleMSPDI;
   mx.title=T('Archivo MSPDI (.xml): se abre en Microsoft Project y en GanttProject (Proyecto › Importar).','MSPDI file (.xml): opens in Microsoft Project and in GanttProject (Project › Import).');mx.onclick=exportMspdi;
  }
  if(mspdiNote&&!closing){const f=el('div',undefined,foot,'cx-banner cx-report'+(mspdiNote.tone?' '+mspdiNote.tone:''));f.id='planMspdiReport';
   const h=el('div',undefined,f,'cx-report-head');if(mspdiNote.tone!=='bad')icon('check',h);el('b',mspdiNote.title,h);
   const main=mspdiNote.lines.filter(l=>!LOST.test(l)),lost=mspdiNote.lines.filter(l=>LOST.test(l)).map(l=>l.replace(LOST,''));
   const ul=el('ul',undefined,f,'cx-report-main');for(const line of main)el('li',line,ul);
   if(lost.length){const d=el('details',undefined,f,'cx-report-lost');el('summary',T(`Qué no viaja al formato MSPDI (${lost.length})`,`What does not travel to the MSPDI format (${lost.length})`),d);const ul2=el('ul',undefined,d);for(const line of lost)el('li',line,ul2);}}
  if(review&&draft&&!closing){const f=el('div',undefined,foot,'cx-form');f.style.flexBasis='100%';el('h3',T('Declarar la revisión del plan','Declare the plan review'),f);
   el('p',T('Indica quién ha revisado fechas, dependencias, elementos y repartos. Es una declaración, no una firma autenticada: si cambias el plan, la revisión queda desactualizada.','State who has checked dates, dependencies, elements and allocations. It is a declaration, not an authenticated signature: if you change the plan, the review becomes out of date.'),f,'cx-banner');
   const lab=el('label',undefined,f,'cx-field');el('span',T('Revisado por','Reviewed by'),lab);const who=el('input',undefined,lab);who.id='planReviewer';who.autocomplete='name';
   const ok=btn(T('Marcar como revisado','Mark as reviewed'),f,'btn primary');ok.id='planReviewConfirm';ok.onclick=()=>markReviewed(who.value);setTimeout(()=>who.focus(),0);}
  const nb=dialog.querySelector('.cx-body');if(nb)nb.scrollTop=scrollTop;
 }
 function exportMspdi(){
  mspdiNote=null;
  if(dirty){error=T('Guarda el plan antes de exportarlo: se exporta el plan guardado, nunca cambios a medias.','Save the plan before exporting it: the saved plan is exported, never half-made changes.');draw();return;}
  const X=window.FloorPlanScheduleMSPDI,sch=stored(),name=snap.entry.name||T('proyecto','project');
  try{
   const {xml,report}=X.toMSPDI(sch,{projectName:T('Plan de obra · ','Construction plan · ')+name});
   download(new Blob([xml],{type:'application/xml'}),T(`plan-de-obra-${name.replace(/[^\w]+/g,'-').toLowerCase()}.mspdi.xml`,`construction-plan-${name.replace(/[^\w]+/g,'-').toLowerCase()}.mspdi.xml`));
   const corr=R.correspondence(snap.record,{subject:snap.subject,revision:snap.revision}).find(c=>c.aspect==='plan');
   const lines=X.summary(report).split('\n');
   if(corr&&corr.result==='obsolete')lines.unshift(T(`Atención: el plan se guardó sobre la revisión ${short(corr.expected)} y el proyecto está en la ${short(corr.current)}. Se exporta tal como se guardó.`,`Note: the plan was saved against revision ${short(corr.expected)} and the project is now at ${short(corr.current)}. It is exported as it was saved.`));
   lines.push(T('Formato comprobado con el esquema MSPDI de Microsoft Project y con el lector que usa GanttProject. Revisa el archivo al abrirlo en tu aplicación.','Format checked against the Microsoft Project MSPDI schema and with the reader GanttProject uses. Check the file when you open it in your application.'));
   mspdiNote={tone:corr&&corr.result==='obsolete'?'warn':'',title:T('Plan exportado para Microsoft Project / GanttProject','Plan exported for Microsoft Project / GanttProject'),lines};message='';error='';
  }catch(e){mspdiNote={tone:'bad',title:T('No se ha podido exportar el plan','The plan could not be exported'),lines:[explain(e.message)||e.message]};}
  draw();
 }
 function banner(parent,tone,title,text){const b=el('div',undefined,parent,'cx-banner'+(tone?' '+tone:''));el('b',title,b);el('span',text,b);return b;}
 function empty(body){
  const e=el('div',undefined,body,'cx-empty');e.id='planEmpty';el('h3',T(`Todavía no hay plan de obra para «${snap.entry.name}»`,`There is no construction plan for «${snap.entry.name}» yet`),e);
  el('p',T('Crea las tareas con sus fechas, dependencias, elementos del proyecto y partidas del presupuesto. RUBIK no inventa fechas: las pones tú.','Create the tasks with their dates, dependencies, project elements and budget items. RUBIK does not make up dates: you set them.'),e);
  const f=el('div',undefined,e,'cx-row');f.style.maxWidth='520px';f.style.margin='12px auto';const lab=el('label',undefined,f,'cx-field');el('span',T('Nombre del plan','Plan name'),lab);const name=el('input',undefined,lab);name.id='planName';name.value=T('Plan de obra','Construction plan');
  const go=btn(T('Crear plan','Create plan'),e,'btn primary');go.id='planCreate';go.onclick=()=>{draft=S.canonical(S.create({id:R.newId('sch'),projectRef:{type:snap.subject.type,id:snap.subject.id,revision:snap.revision},source:name.value.trim()||T('Plan de obra','Construction plan'),tasks:[]}));dirty=true;message=T('Plan creado. Añade sus tareas y guárdalo.','Plan created. Add its tasks and save it.');draw();dialog.querySelector('#planAddTask')?.focus();};
  const imp=el('label',undefined,e,'btn');imp.textContent=T('Importar plan (JSON)','Import plan (JSON)');imp.style.marginLeft='8px';const file=el('input',undefined,imp);file.type='file';file.accept='.json,application/json';file.hidden=true;file.id='planImport';
  file.onchange=async()=>{const f0=file.files[0];file.value='';if(!f0)return;try{const s=S.parse(await f0.text());
   // Identity by type + id: a plan of another project is refused (never matched by task names).
   if(s.projectRef.type!==snap.subject.type||s.projectRef.id!==snap.subject.id)throw Error(T(`El plan pertenece a otro proyecto (${s.projectRef.type} ${s.projectRef.id}): no se importa.`,`The plan belongs to another project (${s.projectRef.type} ${s.projectRef.id}): it is not imported.`));
   draft=S.canonical(s);dirty=true;message=s.projectRef.revision===snap.revision?T('Plan importado. Revísalo y guárdalo.','Plan imported. Check it and save it.'):T('Plan importado de otra revisión del proyecto: revisa sus vínculos antes de guardarlo.','Plan imported from another revision of the project: check its links before saving it.');error='';draw();}catch(err){error=/^(El plan|The plan) /.test(err.message)?err.message:T('No es un plan de obra de RUBIK válido: ','Not a valid RUBIK construction plan: ')+explain(err.message);draw();}};
 }
 function plans(body){
  const list=snap.record?.plans||[];if(list.length<1&&!stored())return;
  const row=el('div',undefined,body,'cx-row');row.style.alignItems='end';row.style.marginBottom='10px';
  const lab=el('label',undefined,row,'cx-field');el('span',T('Plan seleccionado','Selected plan'),lab);const sel=el('select',undefined,lab);sel.id='planSelect';
  for(const p of list){const o=el('option',`${p.source} · ${p.tasks.length} ${p.tasks.length===1?T('tarea','task'):T('tareas','tasks')}${p.id===snap.record.selectedScheduleId?T(' (en uso)',' (in use)'):''}`,sel);o.value=p.id;}
  if(draft&&!list.some(p=>p.id===draft.id)){const o=el('option',T(`${draft.source} · sin guardar`,`${draft.source} · unsaved`),sel);o.value=draft.id;}
  sel.value=draft?.id||'';sel.onchange=()=>{if(dirty){error=T('Guarda o descarta los cambios antes de cambiar de plan.','Save or discard the changes before switching plans.');sel.value=draft.id;draw();return;}const p=list.find(x=>x.id===sel.value);if(p){draft=S.canonical(p);money=budgetNow();message='';draw();}};
  const bx=el('div',undefined,row);bx.style.display='flex';bx.style.gap='6px';bx.style.flexWrap='wrap';
  if(draft&&stored()&&draft.id!==snap.record.selectedScheduleId&&list.some(p=>p.id===draft.id)){const use=btn(T('Usar este plan','Use this plan'),bx,'btn primary');use.id='planUse';use.onclick=async event=>{try{C.store().selectSchedule(snap.entry.id,snap.subject,draft.id);await app.persistence.requireSaved(event);
   snap=await C.snapshot();message=T('Este plan es ahora el que usan Evolución y Entregar.','Evolution and Deliver now use this plan.');}catch(e){error=R.human(e);}draw();};}
  const dup=btn(T('Duplicar plan','Duplicate plan'),bx);dup.id='planDuplicate';dup.disabled=dirty||!list.some(p=>p.id===draft?.id);if(dirty)dup.title=T('Guarda o descarta los cambios antes de duplicar el plan.','Save or discard the changes before duplicating the plan.');dup.onclick=async event=>{try{const copy=R.duplicateSchedule(list.find(p=>p.id===draft.id),{id:R.newId('sch'),title:draft.source+T(' (copia)',' (copy)')});
   C.store().saveSchedule(snap.entry.id,snap.subject,copy,{action:'duplicate',select:false});await app.persistence.requireSaved(event);snap=await C.snapshot();draft=S.canonical(copy);message=T('Copia guardada como borrador. El plan en uso no cambia hasta que elijas «Usar este plan».','Copy saved as a draft. The plan in use does not change until you choose «Use this plan».');}catch(e){error=R.human(e);}draw();};
  // D-03: a saved plan can be removed, always with an explicit confirmation that says what changes (the plan in use too).
  if(draft&&list.some(p=>p.id===draft.id)){const inUse=draft.id===snap.record.selectedScheduleId;
   if(removing!==draft.id||dirty){const rm=btn(T('Eliminar plan','Delete plan'),bx);rm.id='planRemove';rm.disabled=dirty;if(dirty)rm.title=T('Guarda o descarta los cambios antes de eliminar el plan.','Save or discard the changes before deleting the plan.');rm.onclick=()=>{removing=draft.id;draw();dialog.querySelector('#planRemoveConfirm')?.focus();};}
   else{const box=el('div',undefined,body,'cx-status');box.setAttribute('role','alert');box.style.cssText='display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px';
    el('span',inUse?T(`¿Eliminar «${draft.source}»? Es el plan en uso: Evolución y Entregar se quedarán sin plan hasta que elijas o crees otro. El presupuesto y las entregas ya descargadas no cambian.`,`Delete «${draft.source}»? It is the plan in use: Evolution and Deliver will have no plan until you choose or create another. The budget and the deliveries already downloaded do not change.`):T(`¿Eliminar «${draft.source}»? Se borra solo este plan; el plan en uso, el presupuesto y las entregas ya descargadas no cambian.`,`Delete «${draft.source}»? Only this plan is deleted; the plan in use, the budget and the deliveries already downloaded do not change.`),box);
    const yes=btn(T('Sí, eliminar','Yes, delete'),box,'btn primary');yes.id='planRemoveConfirm';const no=btn(T('Cancelar','Cancel'),box);no.onclick=()=>{removing=null;draw();};
    yes.onclick=async event=>{const gone=draft.source;try{C.store().removeSchedule(snap.entry.id,snap.subject,removing);await app.persistence.requireSaved(event);}catch(e){removing=null;error=R.human(e);draw();return;}
     removing=null;snap=await C.snapshot();const sel2=(snap.record.plans||[]).find(p=>p.id===snap.record.selectedScheduleId)||snap.record.plans?.[0]||null;draft=sel2?S.canonical(sel2):null;money=budgetNow();message=T(`Plan «${gone}» eliminado.`,`Plan «${gone}» deleted.`);draw();};}}
 }
 function tabs(body){
  const nItems=money.kind==='project'&&money.budget?money.budget.items.length:0,issues=brokenLinks().length+unknownItems().length;
  const bar=el('div',undefined,body,'cx-tabs');bar.setAttribute('role','tablist');bar.setAttribute('aria-label',T('Vistas del plan','Plan views'));
  for(const [k,label] of [['tasks',T(`Tareas (${tasks().length})`,`Tasks (${tasks().length})`)],['items',T(`Partidas (${nItems})`,`Items (${nItems})`)],['elements',T(`Elementos (${inv.elements.filter(e=>e.type!=='object').length})`,`Elements (${inv.elements.filter(e=>e.type!=='object').length})`)],['checks',T(`Comprobaciones${issues?' ('+issues+')':''}`,`Checks${issues?' ('+issues+')':''}`)]]){
   const b=btn(label,bar,'');b.setAttribute('role','tab');b.id='planTab-'+k;b.setAttribute('aria-selected',String(tab===k));b.tabIndex=tab===k?0:-1;b.onclick=()=>{tab=k;editing=null;focus={};draw();dialog.querySelector('#planTab-'+k).focus();};
   b.onkeydown=e=>{const keys=['tasks','items','elements','checks'],i=keys.indexOf(tab);if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();tab=keys[(i+(e.key==='ArrowRight'?1:3))%4];editing=null;draw();dialog.querySelector('#planTab-'+tab).focus();}};}
 }

 /* ---------- Tareas ---------- */
 function tasksTab(body){
  const bar=el('div',undefined,body);bar.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px';
  const add=btn(T('Añadir tarea','Add task'),bar,'btn primary');add.id='planAddTask';add.onclick=()=>{editing={id:null,milestone:false};draw();dialog.querySelector('#taskTitle')?.focus();};
  const ms=btn(T('Añadir hito','Add milestone'),bar);ms.id='planAddMilestone';ms.onclick=()=>{editing={id:null,milestone:true};draw();dialog.querySelector('#taskTitle')?.focus();};
  if(editing&&!editing.id)taskForm(body,null);
  if(!tasks().length){el('p',T('El plan no tiene tareas todavía.','The plan has no tasks yet.'),body,'cx-empty');return;}
  const L=R.links(asStored()),wrap=el('div',undefined,body,'cx-scroll'),t=el('table',undefined,wrap,'cx-table');t.id='planTasks';
  t.classList.add('cx-tasks');
  const hr=el('tr',undefined,el('thead',undefined,t));for(const x of ['WBS',T('Tarea','Task'),T('Fechas','Dates'),T('Elementos','Elements'),T('Partidas','Items'),''])el('th',x,hr).scope='col';
  // Escala común del plan para el minidiagrama de Gantt de cada fila (las fechas son las del profesional, no se calculan).
  const all=tasks(),t0=Math.min(...all.map(x=>Date.parse(x.startDate))),t1=Math.max(...all.map(x=>Date.parse(x.endDate)))+86400000,span=Math.max(86400000,t1-t0);
  const tb=el('tbody',undefined,t),lines=money.report?new Map(money.report.byTask.map(x=>[x.taskId,x])):null;
  for(const tk of [...tasks()].sort((a,b)=>a.startDate.localeCompare(b.startDate)||a.wbs.localeCompare(b.wbs,'es',{numeric:true}))){
   const tr=el('tr',undefined,tb);tr.dataset.task=tk.id;if(focus.taskId===tk.id)tr.classList.add('is-focus');
   // Hito con el mismo criterio que el resto de RUBIK: un solo día y sin elementos ni partidas.
   const isMs=tk.startDate===tk.endDate&&!tk.elements.length&&!tk.budgetAllocations.length;if(isMs)tr.classList.add('cx-ms');
   el('td',undefined,tr,'wbs').append(el('span',tk.wbs,undefined,'cx-wbs'));const th=el('th',undefined,tr);th.scope='row';
   const name=el('span',undefined,th,'cx-task-name');if(isMs){const g=el('span','◆',name,'cx-ms-glyph');g.setAttribute('aria-hidden','true');}el('span',tk.title,name);if(isMs)el('span',T('Hito','Milestone'),name,'cx-chip cx-chip-ms');
   if(tk.dependsOn.length){const d=el('small',undefined,th,'cx-deps');const i=el('span','↳',d,'cx-ico');i.setAttribute('aria-hidden','true');el('span',T('Después de: ','After: ')+tk.dependsOn.map(d=>`${task(d.taskId)?.wbs||d.taskId} (${DEP[d.type]}${d.lagDays?`, ${d.lagDays>0?'+':''}${d.lagDays} d`:''})`).join(' · '),d);}
   const dc=el('td',undefined,tr,'cx-dates'),n=days(tk.startDate,tk.endDate);
   const line=el('div',undefined,dc,'cx-date-line');el('span',isMs?day(tk.startDate):`${day(tk.startDate)} → ${day(tk.endDate)}`,line,'num');el('span',isMs?T('1 día','1 day'):`${n} ${n===1?T('día','day'):T('días','days')}`,line,'cx-dur');
   const track=el('div',undefined,dc,'cx-gantt');track.setAttribute('aria-hidden','true');const bar=el('span',undefined,track,isMs?'cx-gantt-ms':'cx-gantt-bar');
   const a=(Date.parse(tk.startDate)-t0)/span,w=(Date.parse(tk.endDate)+86400000-Date.parse(tk.startDate))/span;bar.style.left=(a*100).toFixed(2)+'%';if(!isMs)bar.style.width=Math.max(1.5,w*100).toFixed(2)+'%';
   const ec=el('td',undefined,tr),eb=el('div',undefined,ec,'cx-links');
   if(!tk.elements.length)el('span',T('Sin representación 3D','No 3D representation'),eb,'cx-chip cx-none');
   for(const e of tk.elements.slice(0,3)){const x=byKey.get(e.elementId),b=btn(x?C.elementLabel(x,inv.levels):e.elementId.startsWith(A.ILLUSTRATIVE_PREFIX)?(C.siteLabel(e.elementId.slice(A.ILLUSTRATIVE_PREFIX.length))||T('Medio de obra','Site resource'))+T(' (ilustración)',' (illustration)'):T('Elemento que ya no existe','Element that no longer exists'),eb,'cx-link');b.dataset.element=e.elementId;b.title=C.ROLE[e.role];b.onclick=()=>{tab='elements';focus={elementKey:e.elementId};draw();dialog.querySelector('.is-focus')?.scrollIntoView({block:'center'});};}
   if(tk.elements.length>3)el('span',`+${tk.elements.length-3}`,eb,'cx-chip');
   const ic=el('td',undefined,tr),ib=el('div',undefined,ic,'cx-links'),tl=lines?.get(tk.id);
   if(!tk.budgetAllocations.length)el('span',T('Sin partidas','No items'),ib,'cx-chip cx-none');
   for(const a of tk.budgetAllocations){const it=money.budget?.items.find(i=>i.id===a.itemId),line=tl?.lines.find(l=>l.itemId===a.itemId);
    const b=btn(`${it?it.description:T('Partida que ya no existe','Item that no longer exists')} · ${pct(a.sharePercent)}${line?' · '+(line.allocatedNet===null?T('importe desconocido','amount unknown'):eur(line.allocatedNet)):''}`,ib,'cx-link');b.dataset.item=a.itemId;b.onclick=()=>{tab='items';focus={itemId:a.itemId};draw();dialog.querySelector('.is-focus')?.scrollIntoView({block:'center'});};}
   const ac=el('td',undefined,tr,'cx-actions'),ab=el('div',undefined,ac,'cx-links');
   const ed=btn(T('✎ Editar','✎ Edit'),ab,'cx-link cx-edit');ed.setAttribute('aria-label',T('Editar «','Edit «')+tk.title+'»');ed.dataset.edit=tk.id;ed.onclick=()=>{editing={id:tk.id};draw();dialog.querySelector('#taskTitle')?.focus();};
   const du=btn('',ab,'cx-link cx-icon');icon('copy',du);du.title=T('Duplicar','Duplicate');du.setAttribute('aria-label',T('Duplicar «','Duplicate «')+tk.title+'»');du.dataset.dup=tk.id;du.onclick=()=>{const id=R.newId('tsk'),prevFocus=focus;focus={taskId:id};const ok=change(d=>{d.tasks.push({...structuredClone(tk),id,title:tk.title+T(' (copia)',' (copy)'),dependsOn:[],elements:[],budgetAllocations:[]});},T('Copia creada sin elementos ni partidas: no pueden repetirse con el mismo papel ni superar el 100 %.','Copy created without elements or items: they cannot be repeated with the same role or exceed 100%.'));if(!ok)focus=prevFocus;else dialog.querySelector('.is-focus')?.scrollIntoView({block:'center'});};
   const rm=btn('',ab,'cx-link cx-icon cx-danger');icon('trash',rm);rm.title=T('Eliminar','Delete');rm.setAttribute('aria-label',T('Eliminar «','Delete «')+tk.title+'»');rm.dataset.remove=tk.id;rm.onclick=()=>{const deps=tasks().filter(o=>o.dependsOn.some(d=>d.taskId===tk.id));if(deps.length){error=T(`«${deps.map(o=>o.title).join('», «')}» depende de esta tarea: quita antes esa dependencia.`,`«${deps.map(o=>o.title).join('», «')}» depends on this task: remove that dependency first.`);draw();return;}change(d=>{d.tasks=d.tasks.filter(o=>o.id!==tk.id);},T('Tarea eliminada. Sus partidas quedan sin asignar.','Task deleted. Its items are left unassigned.'));};
   if(editing?.id===tk.id){const fr=el('tr',undefined,tb),fd=el('td',undefined,fr);fd.colSpan=8;taskForm(fd,tk);}
  }
 }
 function taskForm(parent,tk){
  const f=el('div',undefined,parent,'cx-form');f.id='taskForm';el('h3',tk?T('Editar tarea','Edit task'):editing.milestone?T('Nuevo hito','New milestone'):T('Nueva tarea','New task'),f);
  const row=el('div',undefined,f,'cx-row');
  const field=(label,id,type,value)=>{const l=el('label',undefined,row,'cx-field');el('span',label,l);const i=el('input',undefined,l);i.id=id;i.type=type;i.value=value??'';return i;};
  const title=field(T('Título','Title'),'taskTitle','text',tk?.title||'');const wbs=field(T('Código (WBS)','Code (WBS)'),'taskWbs','text',tk?.wbs||String(tasks().length+1));
  const start=field(T('Inicio','Start'),'taskStart','date',tk?.startDate||'');const end=field(T('Fin','Finish'),'taskEnd','date',tk?.endDate||'');
  const msl=el('label',undefined,f,'cx-check');const ms=el('input',undefined,msl);ms.type='checkbox';ms.id='taskMilestone';ms.checked=tk?tk.startDate===tk.endDate:!!editing.milestone;el('span',T('Es un hito: un momento de un solo día, como «Fin de obra» (la fecha de fin es la de inicio).','It is a milestone: a single-day event, such as «Works complete» (the finish date is the start date).'),msl);
  const sync=()=>{end.disabled=ms.checked;if(ms.checked)end.value=start.value;};ms.onchange=sync;start.addEventListener('input',()=>{if(ms.checked)end.value=start.value;});sync();
  // Dependencies
  const deps=el('div',undefined,f,'cx-sub');el('b',T('Dependencias','Dependencies'),deps);const depRows=[];
  const others=tasks().filter(o=>o.id!==tk?.id);
  const addDep=(d={taskId:'',type:'FS',lagDays:0})=>{const r=el('div',undefined,deps);r.dataset.dep='';const p=el('select',undefined,r);p.setAttribute('aria-label',T('Tarea anterior','Previous task'));el('option',T('Elige la tarea…','Choose the task…'),p).value='';for(const o of others){const op=el('option',`${o.wbs} ${o.title}`,p);op.value=o.id;}p.value=d.taskId;
   const ty=el('select',undefined,r);ty.setAttribute('aria-label',T('Tipo de dependencia','Dependency type'));for(const k of S.DEPENDENCY_TYPES){const op=el('option',`${DEP[k]} (${k})`,ty);op.value=k;}ty.value=d.type;
   const lag=el('input',undefined,r);lag.type='number';lag.step='1';lag.value=String(d.lagDays);lag.setAttribute('aria-label',T('Desfase en días','Lag in days'));el('span',T('días de desfase','days of lag'),r);
   const x=btn(T('Quitar','Remove'),r,'cx-link');x.onclick=()=>{r.remove();depRows.splice(depRows.indexOf(rec),1);};const rec={p,ty,lag};depRows.push(rec);};
  for(const d of tk?.dependsOn||[])addDep(d);const ad=btn(T('Añadir dependencia','Add dependency'),deps,'cx-link');ad.id='taskAddDep';ad.disabled=!others.length;ad.onclick=()=>{addDep();deps.append(ad);};
  // Elements of the saved project (only allowed roles)
  const es=el('div',undefined,f,'cx-sub');el('b',T('Elementos del proyecto','Project elements'),es);
  el('span',T('Marca los elementos que construye, reviste o demuele esta tarea. Solo se ofrecen los papeles admitidos para cada elemento según su estado (nuevo, existente, a demoler).','Tick the elements this task builds, clads or demolishes. Only the roles allowed for each element according to its status (new, existing, to be demolished) are offered.'),es,'cx-status').style.color='var(--ink-muted)';
  // N-07: a filter so a novice finds «cocina», «ventana» or «salón» among dozens of elements.
  const flt=el('input',undefined,es,'cx-filter');flt.type='search';flt.id='taskElementFilter';flt.placeholder=T('Buscar: estancia o tipo (p. ej. cocina, ventana, suelo)','Search: room or type (e.g. kitchen, window, floor)');flt.setAttribute('aria-label',T('Buscar elementos del proyecto','Search project elements'));
  const norm=v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  flt.oninput=()=>{const q=norm(flt.value.trim());for(const fs of pick.querySelectorAll('fieldset')){let any=false;for(const l of fs.querySelectorAll('label')){const show=!q||norm(l.textContent+' '+fs.querySelector('legend').textContent).includes(q)||l.querySelector('input:checked');l.hidden=!show;any=any||show;}fs.hidden=!any;}};
  const pick=el('div',undefined,es,'cx-pick');pick.id='taskElements';const chosen=new Map((tk?.elements||[]).map(e=>[e.elementId,e.role]));const elRows=[];
  const groups=new Map();for(const e of inv.elements.filter(e=>e.type!=='object'&&C.rolesFor(e).length)){const g=C.TYPE[e.type]||e.type;if(!groups.has(g))groups.set(g,[]);groups.get(g).push(e);}
  for(const [g,list] of groups){const fs=el('fieldset',undefined,pick);el('legend',`${g} (${list.length})`,fs);
   for(const e of list){const l=el('label',undefined,fs),cb=el('input',undefined,l);cb.type='checkbox';cb.value=e.key;cb.checked=chosen.has(e.key);cb.dataset.element=e.key;
    el('span',`${C.elementLabel(e,inv.levels)} · ${C.LIFE[e.lifecycle]||e.lifecycle}${e.representable?'':T(' · sin representación',' · no representation')}`,l);
    const role=el('select',undefined,l);role.setAttribute('aria-label',T('Papel de ','Role of ')+C.elementLabel(e,inv.levels));for(const r0 of C.rolesFor(e)){const o=el('option',C.ROLE[r0],role);o.value=r0;}if(chosen.has(e.key))role.value=chosen.get(e.key);elRows.push({cb,role,key:e.key});}}
  // Site resources (crane, scaffold, fence, hut): ILLUSTRATIONS linked expressly to this task, never part of the project.
  const ill=el('fieldset',undefined,pick);el('legend',T('Medios de obra (ilustración: no forman parte del proyecto)','Site resources (illustration: not part of the project)'),ill);
  for(const [kind,def] of Object.entries(A.ILLUSTRATIVE||{})){const key=A.ILLUSTRATIVE_PREFIX+kind,l=el('label',undefined,ill),cb=el('input',undefined,l);cb.type='checkbox';cb.value=key;cb.checked=chosen.has(key);cb.dataset.element=key;
   el('span',C.siteLabel(kind)+T(' · se dibuja como ilustración mientras dura la tarea',' · drawn as an illustration while the task lasts'),l);const role=el('select',undefined,l);role.setAttribute('aria-label',T('Papel de ','Role of ')+C.siteLabel(kind));for(const r0 of def.roles){const o=el('option',C.ROLE[r0],role);o.value=r0;}if(chosen.has(key))role.value=chosen.get(key);elRows.push({cb,role,key});}
  // Budget items (explicit %; project subject only)
  const bs=el('div',undefined,f,'cx-sub');el('b',T('Partidas del presupuesto','Budget items'),bs);const itRows=[];
  if(money.kind!=='project'){el('span',T('Edificio: los importes se consultan por planta. RUBIK todavía no tiene presupuesto de edificio (decisión pendiente), así que las tareas del edificio no reparten partidas.','Building: amounts are shown per level. RUBIK has no whole-building budget yet (decision pending), so the building’s tasks do not share out items.'),bs);}
  else if(!money.budget){el('span',T('Este proyecto no tiene presupuesto todavía. Ábrelo en Presupuestar para generar sus partidas.','This project has no budget yet. Open it in Budget to generate its items.'),bs);}
  else{const L=R.links(asStored());
   const addIt=(a={itemId:'',sharePercent:''})=>{const r=el('div',undefined,bs);r.dataset.alloc='';const s=el('select',undefined,r);s.setAttribute('aria-label',T('Partida','Item'));el('option',T('Elige la partida…','Choose the item…'),s).value='';
    for(const it of money.budget.items){const used=L.allocatedPercent(it.id)-((tk?.budgetAllocations||[]).find(x=>x.itemId===it.id)?.sharePercent||0);const o=el('option',T(`${it.description} · disponible ${pct(Math.max(0,100-used))}`,`${it.description} · ${pct(Math.max(0,100-used))} available`),s);o.value=it.id;o.disabled=used>=100&&it.id!==a.itemId;}
    s.value=a.itemId;const p=el('input',undefined,r);p.type='number';p.min='0.01';p.max='100';p.step='0.01';p.value=String(a.sharePercent);p.setAttribute('aria-label',T('Porcentaje de la partida','Percentage of the item'));el('span',T('% de la partida','% of the item'),r);
    const x=btn(T('Quitar','Remove'),r,'cx-link');const rec={s,p};x.onclick=()=>{r.remove();itRows.splice(itRows.indexOf(rec),1);};itRows.push(rec);
    s.onchange=()=>{if(!p.value){const used=L.allocatedPercent(s.value)-((tk?.budgetAllocations||[]).find(y=>y.itemId===s.value)?.sharePercent||0);p.value=String(Math.max(0,Math.round((100-used)*100)/100)||'');}};};
   for(const a of tk?.budgetAllocations||[])addIt(a);const ai=btn(T('Añadir partida','Add item'),bs,'cx-link');ai.id='taskAddItem';ai.onclick=()=>{addIt();bs.append(ai);};
   el('span',T('Tú decides qué parte de cada partida corresponde a esta tarea. Lo que no repartas queda pendiente; RUBIK no lo distribuye por días.','You decide what part of each item belongs to this task. Whatever you do not allocate stays pending; RUBIK does not spread it over days.'),bs,'cx-status').style.color='var(--ink-muted)';}
  const er=el('p','',f,'cx-err');er.id='taskError';er.setAttribute('role','alert');
  const acts=el('div',undefined,f);acts.style.cssText='display:flex;gap:8px;flex-wrap:wrap';
  const ok=btn(T('Guardar tarea','Save task'),acts,'btn primary');ok.id='taskSave';const cancel=btn(T('Cancelar','Cancel'),acts);cancel.onclick=()=>{editing=null;error='';draw();};
  ok.onclick=()=>{
   if(!title.value.trim()||!wbs.value.trim()){er.textContent=T('Completa el título y el código de la tarea.','Fill in the title and the code of the task.');return;}
   if(!start.value||!(ms.checked||end.value)){er.textContent=T('Indica la fecha de inicio y la de fin. RUBIK no inventa fechas.','Enter the start date and the finish date. RUBIK does not make up dates.');return;}
   const id=tk?.id||R.newId('tsk');
   const t={id,title:title.value.trim(),wbs:wbs.value.trim(),startDate:start.value,endDate:ms.checked?start.value:end.value,source:'Plan de obra · RUBIK',
    dependsOn:depRows.filter(d=>d.p.value).map(d=>({taskId:d.p.value,type:d.ty.value,lagDays:Number.parseInt(d.lag.value||'0',10)})),
    elements:elRows.filter(r=>r.cb.checked).map(r=>({elementId:r.key,role:r.role.value})),
    budgetAllocations:itRows.filter(r=>r.s.value).map(r=>({itemId:r.s.value,sharePercent:Number(r.p.value)}))};
   if(t.budgetAllocations.some(a=>!(a.sharePercent>0))){er.textContent=T('Indica el porcentaje de cada partida.','Enter the percentage of each item.');return;}
   // On a validation error the form keeps what was typed and explains it (no redraw).
   const okDone=change(d=>{const i=d.tasks.findIndex(x=>x.id===id);if(i>=0){const{elementIds,budgetItemIds,...rest}=d.tasks[i];d.tasks[i]={...rest,...t};}else d.tasks.push(t);},tk?T('Tarea actualizada.','Task updated.'):T('Tarea añadida.','Task added.'),{silent:true});
   if(okDone){editing=null;focus={taskId:id};draw();dialog.querySelector('.is-focus')?.scrollIntoView({block:'center'});}else{er.textContent=error;error='';}
  };
 }

 /* ---------- Partidas (item → tasks → elements) ---------- */
 function itemsTab(body){
  if(money.kind!=='project'){
   banner(body,'',T('Presupuestos por planta','Budgets per level'),T(' Cada planta tiene su presupuesto en Presupuestar. Se muestran por separado y no se suman: RUBIK todavía no tiene presupuesto de edificio.',' Each level has its own budget in Budget. They are shown separately and not added up: RUBIK has no whole-building budget yet.'));
   const t=el('table',undefined,el('div',undefined,body,'cx-scroll'),'cx-table');t.id='planLevelBudgets';const hr=el('tr',undefined,el('thead',undefined,t));for(const x of [T('Planta','Level'),T('Partidas','Items'),T('Base imponible conocida','Known net amount'),T('Estado','Status')])el('th',x,hr);
   const tb=el('tbody',undefined,t);for(const l of money.levels||[]){const tr=el('tr',undefined,tb);el('th',l.name,tr).scope='row';if(!l.budget){el('td',T('Sin presupuesto','No budget'),tr);el('td','—',tr,'num');el('td',T('Ábrelo en Presupuestar con esta planta activa','Open it in Budget with this level active'),tr);continue;}
    const c=B.calculateBudget(l.budget);el('td',String(l.budget.items.length),tr,'num');el('td',eur(c.totals.net.amount),tr,'num');el('td',c.totals.net.complete?T('Completo','Complete'):T('Parcial: hay partidas sin precio','Partial: some items have no price'),tr);}
   return;}
  if(!money.budget){el('p',T('Este proyecto no tiene presupuesto todavía. Ábrelo en Presupuestar para generar sus partidas.','This project has no budget yet. Open it in Budget to generate its items.'),body,'cx-empty');return;}
  const rep=money.report,c=money.calc,L=draft.tasks.length?R.links(asStored()):null;
  const k=el('dl',undefined,body,'cx-kpis');k.id='planCosts';const kpi=(label,value,sub)=>{const d=el('div',undefined,k);el('dt',label,d);const dd=el('dd',value,d);if(sub)el('small',sub,dd);};
  kpi(T('Presupuesto conocido','Known budget'),eur(c.totals.net.amount),c.totals.net.complete?T('sin IVA · completo','excl. VAT · complete'):T('sin IVA · parcial: hay partidas sin precio','excl. VAT · partial: some items have no price'));
  const anyKnown=rep?.byTask.some(t=>t.knownNet!==null);kpi(T('Asignado a tareas','Assigned to tasks'),anyKnown?eur(rep.scheduleTotals.allocatedKnownNet):rep&&rep.byTask.some(t=>t.lines.length)?T('desconocido','unknown'):eur(0),anyKnown?T('importe conocido, sin IVA','known amount, excl. VAT'):rep&&rep.byTask.some(t=>t.lines.length)?T('las partidas asignadas no tienen precio','the assigned items have no price'):T('ninguna partida asignada','no item assigned'));
  kpi(T('Pendiente de repartir','Still to allocate'),String(rep?.pendingAllocations.length||0),T('partidas repartidas en parte','partly allocated items'));
  kpi(T('Sin asignar','Not assigned'),String(rep?rep.unassignedBudgetItemIds.length:money.budget.items.length),T('partidas sin ninguna tarea','items without any task'));
  kpi(T('Precio desconocido','Unknown price'),String(c.totals.unpricedItemIds.length),T('partidas: no se cuentan como cero','items: not counted as zero'));
  if(money.reportError)banner(body,'bad',T('No se pueden calcular los repartos','The allocations cannot be calculated'),money.reportError);
  el('p',T('Los importes asignados son netos (sin IVA) y salen del presupuesto de este proyecto. Lo asignado a tareas no es el coste total de la obra.','Assigned amounts are net (excl. VAT) and come from this project’s budget. What is assigned to tasks is not the total cost of the works.'),body,'cx-status').style.color='var(--ink-muted)';
  const t=el('table',undefined,el('div',undefined,body,'cx-scroll'),'cx-table');t.id='planItems';const hr=el('tr',undefined,el('thead',undefined,t));for(const x of [T('Partida','Item'),T('Importe sin IVA','Amount excl. VAT'),T('Tareas','Tasks'),T('Elementos','Elements'),T('Estado','Status')])el('th',x,hr).scope='col';
  const tb=el('tbody',undefined,t),lines=new Map(c.lines.map(l=>[l.id,l]));
  for(const it of money.budget.items){const tr=el('tr',undefined,tb),line=lines.get(it.id);tr.dataset.item=it.id;if(focus.itemId===it.id)tr.classList.add('is-focus');
   const th=el('th',undefined,tr);th.scope='row';el('span',it.description,th);el('small',`${(money.budget.chapters.find(ch=>ch.id===it.chapterId)||{}).title||''} · ${it.quantity.value===null?T('cantidad no disponible','quantity not available'):it.quantity.value.toLocaleString(T('es-ES','en-GB'))+' '+({m2:'m²',m:'m',unit:T('ud','pcs')})[it.quantity.unit]}`,th);
   el('td',line.subtotalNet===null?T('Desconocido','Unknown'):eur(line.subtotalNet),tr,'num');
   const tc=el('td',undefined,tr),tl=el('div',undefined,tc,'cx-links'),on=L?L.byItem.get(it.id)||[]:[];
   if(!on.length)el('span',T('Sin tarea','No task'),tl,'cx-chip warn');
   for(const x of on){const share=rep?.byTask.find(b=>b.taskId===x.taskId)?.lines.find(l=>l.itemId===it.id);const b=btn(`${x.wbs} ${x.title} · ${pct(x.sharePercent)}${share?' · '+(share.allocatedNet===null?T('desconocido','unknown'):eur(share.allocatedNet)):''}`,tl,'cx-link');b.dataset.task=x.taskId;b.onclick=()=>{tab='tasks';focus={taskId:x.taskId};draw();dialog.querySelector('.is-focus')?.scrollIntoView({block:'center'});};}
   const ec=el('td',undefined,tr),eb=el('div',undefined,ec,'cx-links'),els=L?L.elementsOfItem(it.id):[];if(!els.length)el('span','—',eb);
   for(const key of els.slice(0,4)){const x=byKey.get(key);const b=btn(x?C.elementLabel(x,inv.levels):T('Elemento que ya no existe','Element that no longer exists'),eb,'cx-link');b.dataset.element=key;b.onclick=()=>{tab='elements';focus={elementKey:key};draw();dialog.querySelector('.is-focus')?.scrollIntoView({block:'center'});};}
   if(els.length>4)el('span',`+${els.length-4}`,eb,'cx-chip');
   const sc=el('td',undefined,tr),sl=el('div',undefined,sc,'cx-links'),done=L?L.allocatedPercent(it.id):0;
   chip(done===0?T('Sin asignar','Not assigned'):done<100?T(`Pendiente ${pct(100-done)}`,`${pct(100-done)} pending`):T('Repartida 100 %','100% allocated'),sl,done===100?'ok':'warn');
   if(it.unitPrice===null)chip(T('Precio desconocido','Unknown price'),sl,'warn');else if(it.review.status!=='reviewed')chip(T('Precio sin revisar','Price not reviewed'),sl);
   if(done<100&&draft.tasks.length){const a=btn(T('Asignar a una tarea…','Assign to a task…'),sl,'cx-link');a.dataset.assign=it.id;a.onclick=()=>assignItem(tr,it,done);}}
 }
 function assignItem(tr,it,done){
  const fr=el('tr',undefined);tr.after(fr);const td=el('td',undefined,fr);td.colSpan=5;const f=el('div',undefined,td,'cx-sub');const r=el('div',undefined,f);
  const s=el('select',undefined,r);s.id='assignTask';s.setAttribute('aria-label',T('Tarea','Task'));for(const t of tasks()){const o=el('option',`${t.wbs} ${t.title}`,s);o.value=t.id;}
  const p=el('input',undefined,r);p.type='number';p.id='assignPercent';p.min='0.01';p.max=String(100-done);p.step='0.01';p.value=String(Math.round((100-done)*100)/100);p.setAttribute('aria-label',T('Porcentaje','Percentage'));el('span','%',r);
  const ok=btn(T('Asignar','Assign'),r,'btn primary');ok.id='assignConfirm';ok.onclick=()=>{const v=Number(p.value);if(!(v>0)){error=T('Indica el porcentaje.','Enter the percentage.');draw();return;}
   change(d=>{const t=d.tasks.find(x=>x.id===s.value),a=t.budgetAllocations.find(x=>x.itemId===it.id);if(a)a.sharePercent=Math.round((a.sharePercent+v)*100)/100;else t.budgetAllocations.push({itemId:it.id,sharePercent:v});},T(`«${it.description}» asignada a la tarea.`,`«${it.description}» assigned to the task.`));focus={itemId:it.id};draw();};
  btn(T('Cancelar','Cancel'),r).onclick=()=>fr.remove();s.focus();
 }

 /* ---------- Elementos (element → tasks) ---------- */
 function elementsTab(body){
  const L=draft.tasks.length?R.links(asStored()):null,list=inv.elements.filter(e=>e.type!=='object');
  const unscheduled=list.filter(e=>e.representable&&!(L?.byElement.get(e.key)||[]).length).length;
  el('p',T(`${list.length} elementos del proyecto guardado · ${unscheduled} representables sin tarea. Un elemento sin tarea se muestra como pendiente en la evolución; RUBIK no le inventa fechas.`,`${list.length} elements in the saved project · ${unscheduled} can be represented and have no task. An element without a task is shown as pending in the evolution; RUBIK does not make up dates for it.`),body,'cx-status').style.color='var(--ink-muted)';
  const t=el('table',undefined,el('div',undefined,body,'cx-scroll'),'cx-table');t.id='planElements';const hr=el('tr',undefined,el('thead',undefined,t));for(const x of [T('Elemento','Element'),T('Estado','Status'),T('Tareas','Tasks'),''])el('th',x,hr).scope='col';
  const tb=el('tbody',undefined,t);
  for(const e of list){const tr=el('tr',undefined,tb);tr.dataset.element=e.key;if(focus.elementKey===e.key)tr.classList.add('is-focus');
   const th=el('th',undefined,tr);th.scope='row';el('span',C.elementLabel(e,inv.levels),th);el('small',`${C.TYPE[e.type]||e.type} · ${C.LIFE[e.lifecycle]||e.lifecycle}${e.representable?'':' · '+(C.whyNot(e.unavailableReason)||T('sin representación 3D','no 3D representation'))}`,th);
   el('td',e.representable?T('Representable','Can be represented'):T('Sin representación','No representation'),tr);
   const tc=el('td',undefined,tr),tl=el('div',undefined,tc,'cx-links'),on=L?.byElement.get(e.key)||[];if(!on.length)el('span',T('Sin tarea','No task'),tl,'cx-chip'+(e.representable?' warn':''));
   for(const x of on){const b=btn(`${x.wbs} ${x.title} · ${C.ROLE[x.role]}`,tl,'cx-link');b.dataset.task=x.taskId;b.onclick=()=>{tab='tasks';focus={taskId:x.taskId};draw();dialog.querySelector('.is-focus')?.scrollIntoView({block:'center'});};}
   const ac=el('td',undefined,tr);if(tasks().length&&C.rolesFor(e).length){const a=btn(T('Asignar a una tarea…','Assign to a task…'),ac,'cx-link');a.onclick=()=>{
    const fr=el('tr',undefined);tr.after(fr);const td=el('td',undefined,fr);td.colSpan=4;const r=el('div',undefined,el('div',undefined,td,'cx-sub'));
    const s=el('select',undefined,r);s.setAttribute('aria-label',T('Tarea','Task'));for(const t0 of tasks()){const o=el('option',`${t0.wbs} ${t0.title}`,s);o.value=t0.id;}
    const role=el('select',undefined,r);role.setAttribute('aria-label',T('Papel','Role'));for(const r0 of C.rolesFor(e)){const o=el('option',C.ROLE[r0],role);o.value=r0;}
    btn(T('Asignar','Assign'),r,'btn primary').onclick=()=>{change(d=>{d.tasks.find(x=>x.id===s.value).elements.push({elementId:e.key,role:role.value});},T('Elemento asignado a la tarea.','Element assigned to the task.'));focus={elementKey:e.key};draw();};
    btn(T('Cancelar','Cancel'),r).onclick=()=>fr.remove();s.focus();};}}
 }

 /* ---------- Comprobaciones ---------- */
 function checksTab(body){
  const broken=brokenLinks(),gone=unknownItems();
  if(broken.length){banner(body,'bad',T(`${broken.length} ${broken.length===1?'vínculo apunta':'vínculos apuntan'} a elementos que ya no existen`,`${broken.length} ${broken.length===1?'link points':'links point'} to elements that no longer exist`),T('El proyecto ha cambiado (por ejemplo, se borró un muro). Quita esos vínculos y vuelve a asignar las tareas a los elementos actuales.','The project has changed (for example, a wall was deleted). Remove those links and assign the tasks to the current elements again.'));
   const fix=btn(T('Quitar vínculos rotos','Remove broken links'),body,'btn primary');fix.id='planFixLinks';fix.onclick=()=>change(d=>{for(const t of d.tasks)t.elements=t.elements.filter(e=>e.elementId.startsWith(A.ILLUSTRATIVE_PREFIX)||byKey.has(e.elementId));},T('Vínculos rotos quitados.','Broken links removed.'));}
  if(gone.length){banner(body,'bad',T(`${gone.length} ${gone.length===1?'reparto usa una partida':'repartos usan partidas'} que ya no está en el presupuesto`,`${gone.length} ${gone.length===1?'allocation uses an item':'allocations use items'} no longer in the budget`),T('Quita esos repartos; el presupuesto actual manda.','Remove those allocations; the current budget rules.'));
   const fix=btn(T('Quitar repartos de partidas inexistentes','Remove allocations of missing items'),body,'btn');fix.id='planFixItems';const ids=new Set(money.budget.items.map(i=>i.id));fix.onclick=()=>change(d=>{for(const t of d.tasks)t.budgetAllocations=t.budgetAllocations.filter(a=>ids.has(a.itemId));},T('Repartos corregidos.','Allocations corrected.'));}
  if(!broken.length&&!gone.length)banner(body,'',T('Sin vínculos rotos','No broken links'),T('Todas las tareas apuntan a elementos y partidas que existen en el proyecto y el presupuesto actuales.','Every task points to elements and items that exist in the current project and budget.'));
  if(draft.tasks.length){const rep=S.dependencyReport(asStored());if(rep.length){el('h3',T('Dependencias','Dependencies'),body);const ul=el('ul',undefined,body);for(const d of rep)el('li',T(`${task(d.from)?.title} → ${task(d.to)?.title} · ${DEP[d.type]}${d.lagDays?`, desfase ${d.lagDays} d`:''} · margen ${d.slackDays} ${d.slackDays===1?'día':'días'}`,`${task(d.from)?.title} → ${task(d.to)?.title} · ${DEP[d.type]}${d.lagDays?`, lag ${d.lagDays} d`:''} · slack ${d.slackDays} ${d.slackDays===1?'day':'days'}`),ul);}}
  const corr=R.correspondence(snap.record,nowF?R.nowOf(snap.subject,nowF):{subject:snap.subject,revision:snap.revision});el('h3',T('Identidad y revisiones','Identity and revisions'),body);const ul=el('ul',undefined,body);ul.id='planCorrespondence';
  const TXT={plan:{absent:T('Plan: todavía no guardado','Plan: not saved yet'),match:T('Plan: guardado para la revisión actual del proyecto','Plan: saved for the current revision of the project'),obsolete:T('Plan: guardado para otra revisión del proyecto','Plan: saved for another revision of the project'),mismatch:T('Plan: pertenece a otro proyecto','Plan: belongs to another project')},
   review:{absent:T('Revisión: sin declarar','Review: not declared'),match:T('Revisión: declarada sobre el plan y el proyecto actuales','Review: declared against the current plan and project'),obsolete:T('Revisión: desactualizada (el plan, el proyecto o el presupuesto han cambiado)','Review: out of date (the plan, the project or the budget has changed)')},
   'budget-revision':{unverifiable:T('Presupuesto ↔ revisión del proyecto: no comprobable (el presupuesto no guarda la revisión del proyecto)','Budget ↔ project revision: cannot be checked (the budget does not store the project revision)')},
   delivery:{absent:T('Entregas: ninguna todavía','Deliveries: none yet'),match:T('Última entrega: corresponde al estado actual','Last delivery: matches the current state'),obsolete:T('Última entrega: desactualizada; se conserva tal como se descargó','Last delivery: out of date; it is kept as it was downloaded')}};
  for(const c of corr){const li=el('li',TXT[c.aspect]?.[c.result]||`${c.aspect}: ${c.result}`,ul);li.dataset.aspect=c.aspect;li.dataset.result=c.result;}
 }
 function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
 window.FloorPlanConstructionPlanUI={open,close,get draft(){return draft;},get dirty(){return dirty;}};
})();
