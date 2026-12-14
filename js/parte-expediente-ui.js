/* Auditoría UI-UX 14/12/2026 · cortes 7.2, 7.5 y 7.6 · Expediente del parte en una sola pantalla:
   - 7.2 · Cadena de pasos con responsable, semáforo (color + icono + texto) y «le toca a»; traspaso por archivo.
   - 7.5 · Validación del cliente: «Conforme» o «Pido cambios» con nombre y fecha sobre la versión exacta del parte.
   - 7.6 · Fecha por paso, calendario .ics y línea de tiempo para el cliente.
   Una sola acción principal vino por pantalla: la del paso al que le toca. Se guarda en este navegador (por parte).
   No cambia el plano ni el presupuesto. Datos visibles en ES/EN; nunca chino. */
(()=>{'use strict';
 const X=window.RubikParteExpediente;if(!X)return;
 const tx=(es,en)=>typeof L3==='function'?L3(es,en,en):es;
 const lang=()=>typeof LANG==='string'&&LANG==='en'?'en':'es';
 const el=(parent,tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;parent?.append(n);return n;};
 const button=(parent,label,fn,cls)=>{const b=el(parent,'button',label,cls);b.type='button';if(fn)b.onclick=fn;return b;};
 const KEY='rubik-parte-expediente-v1:';
 const load=id=>{try{const t=localStorage.getItem(KEY+id);return t?X.normalize(JSON.parse(t)):null;}catch{return null;}};
 const save=e=>{try{localStorage.setItem(KEY+e.parteId,JSON.stringify(e));return true;}catch{return false;}};
 const ICON={ok:'✓',pend:'◐',req:'○'};
 const STATE={todo:['Sin hacer','Not done'],doing:['En curso','In progress'],done:['Hecho','Done']};
 const day=iso=>{const d=new Date(iso);return isNaN(d)?'':d.toLocaleDateString(lang()==='en'?'en-GB':'es-ES');};
 const stamp=()=>new Date().toISOString().slice(0,10);
 function download(name,type,text){const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([text],{type}));document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
 let dialog=null;

 function open({parte}={}){
  if(!parte?.id)return null;if(dialog?.isConnected)dialog.remove();
  let exp=load(parte.id)||X.fromParte(parte);save(exp);
  dialog=el(document.body,'dialog',null,'sv parte-dialog exp-dialog');dialog.id='expedienteDialog';dialog.setAttribute('aria-labelledby','expTitle');
  const head=el(dialog,'header',null,'sv-head parte-head');const h=el(head,'h2',tx('Expediente','Case file'));h.id='expTitle';h.tabIndex=-1;
  button(head,tx('Cerrar','Close'),()=>dialog.close()).id='expClose';
  const body=el(dialog,'div',null,'sv-body parte-body exp-body');
  const foot=el(dialog,'footer',null,'sv-foot parte-foot exp-foot');
  const status=el(dialog,'p',null,'parte-saved exp-status');status.setAttribute('role','status');status.id='expStatus';
  dialog.addEventListener('close',()=>{dialog?.remove();dialog=null;});
  const commit=(next,msg)=>{exp=next;save(exp);paint();if(msg)status.textContent=msg;};
  const EN={'Indica quién lo ha hecho.':'Say who did it.','Escribe tu nombre para validar.':'Write your name to validate.','Fecha no válida.':'Invalid date.','Paso no encontrado.':'Step not found.',
   'El parte ha cambiado desde que se preparó el expediente: revisa la versión nueva.':'The report has changed since the case file was prepared: review the new version.'};
  const tryDo=(fn,msg)=>{try{commit(fn(),msg);}catch(e){status.textContent=lang()==='en'?EN[e.message]||e.message:e.message;status.dataset.error='1';}};

  function paint(){
   body.replaceChildren();foot.replaceChildren();delete status.dataset.error;const L=lang(),turn=X.turn(exp,L),c=X.counts(exp),total=c.ok+c.pend+c.req;
   el(body,'p',(exp.title||tx('Sin título','Untitled'))+' · '+tx('del parte de ','from the report by ')+(parte.author||'—'),'parte-lead exp-title');
   // «Le toca a»: lo primero que se lee.
   const t=el(body,'p',turn.text,'exp-turn');t.id='expTurn';t.dataset.state=turn.done?'done':turn.state;
   // Semáforo del expediente: color + icono + texto.
   const sem=el(body,'p',null,'exp-sem');sem.id='expSem';sem.setAttribute('aria-label',tx('Estado del expediente','Case file status'));
   el(sem,'strong',`${total?Math.round(c.ok/total*100):0} % `+tx('hecho','done'));
   for(const [k,s] of [['ok','done'],['pend','doing'],['req','todo']])if(c[k]){const span=el(sem,'span',null,'exp-k');span.dataset.sem=k;el(span,'i',ICON[k]).setAttribute('aria-hidden','true');span.append(` ${tx(...STATE[s])}: ${c[k]}`);}
   // Cadena de pasos.
   const ol=el(body,'ol',null,'exp-steps');ol.setAttribute('aria-label',tx('Pasos del expediente','Case file steps'));
   for(const s of exp.steps){const li=el(ol,'li',null,'exp-step');li.dataset.step=s.id;li.dataset.sem=X.SEM[s.state];if(s.id===turn.stepId)li.dataset.turn='true';
    const top=el(li,'div',null,'exp-step-top');el(top,'span',ICON[X.SEM[s.state]],'exp-icon').setAttribute('aria-hidden','true');
    const txt=el(top,'span',null,'exp-step-text');el(txt,'strong',X.label(s,L));
    el(txt,'small',tx('Responsable: ','Responsible: ')+X.role(s.owner,L)+' · '+tx(...STATE[s.state])+(s.state==='done'&&s.at?` · ${s.by} · ${day(s.at)}`:s.state==='doing'&&s.by?` · ${s.by}`:''));
    const row=el(li,'div',null,'exp-step-row');
    const dl=el(row,'label',null,'exp-date');el(dl,'span',tx('Fecha prevista','Planned date'));const di=el(dl,'input');di.type='date';di.value=s.date||'';di.dataset.step=s.id;
    di.onchange=()=>tryDo(()=>X.setDate(exp,s.id,di.value),tx('Fecha guardada.','Date saved.'));
    if(s.kind==='validacion')continue; // la validación la hace el cliente, abajo.
    if(s.state!=='done'){
     const by=el(row,'label',null,'exp-by');el(by,'span',tx('Quién lo hace','Who does it'));const bi=el(by,'input');bi.type='text';bi.maxLength=X.LIMITS.who;bi.value=s.by||(s.kind==='parte'?parte.author||'':'');bi.autocomplete='name';
     if(s.state==='todo')button(row,tx('Empezar','Start'),()=>tryDo(()=>X.mark(exp,s.id,'doing',{by:bi.value}),tx('Paso empezado.','Step started.')),'exp-start');
     button(row,tx('Marcar hecho','Mark done'),()=>{if(!bi.value.trim()){status.textContent=tx('Escribe quién lo ha hecho.','Write who did it.');status.dataset.error='1';bi.focus();return;}
      tryDo(()=>X.mark(exp,s.id,'done',{by:bi.value}),tx('Paso hecho. ','Step done. ')+X.turn(X.mark(exp,s.id,'done',{by:bi.value}),L).text);},s.id===turn.stepId?'sv-main exp-done':'exp-done');}
    else button(row,tx('Reabrir','Reopen'),()=>tryDo(()=>X.mark(exp,s.id,'doing',{by:s.by}),tx('Paso reabierto.','Step reopened.')),'sv-subtle exp-reopen');}
   // 7.5 · Validación del cliente sobre la versión exacta.
   const v=el(body,'section',null,'exp-validate');v.setAttribute('aria-labelledby','expValTitle');el(v,'h3',tx('Validación del cliente','Client validation')).id='expValTitle';
   const vs=X.validationState(exp,parte);
   el(v,'p',tx(`El cliente confirma el parte y el brief en esta versión (${exp.parteVersion}). Si el parte cambia, hay que volver a validarlo.`,`The client confirms the report and brief in this version (${exp.parteVersion}). If the report changes, it must be validated again.`),'parte-lead');
   const vstate=el(v,'p',vs==='none'?tx('Sin validar todavía.','Not validated yet.'):vs==='stale'?tx('La validación era de otra versión del parte: hay que repetirla.','The validation was for another version of the report: it must be repeated.')
    :vs==='conforme'?tx(`Conforme: ${exp.validation.name} · ${day(exp.validation.at)}`,`Approved: ${exp.validation.name} · ${day(exp.validation.at)}`):tx(`Pide cambios: ${exp.validation.name} · ${day(exp.validation.at)} · «${exp.validation.note}»`,`Changes requested: ${exp.validation.name} · ${day(exp.validation.at)} · «${exp.validation.note}»`),'exp-val-state');
   vstate.id='expValState';vstate.dataset.state=vs;
   const nl=el(v,'label',null,'parte-field');el(nl,'span',tx('Nombre de quien valida','Name of the person validating'));const ni=el(nl,'input');ni.id='expValName';ni.type='text';ni.maxLength=X.LIMITS.who;ni.autocomplete='name';
   const cl=el(v,'label',null,'parte-field');el(cl,'span',tx('Cambios que pide (si los hay)','Changes requested (if any)'));const ci=el(cl,'textarea');ci.id='expValNote';ci.rows=2;ci.maxLength=X.LIMITS.note;
   const vr=el(v,'div',null,'exp-val-row');
   button(vr,tx('Conforme','Approve'),()=>tryDo(()=>X.validate(exp,parte,{name:ni.value}),tx('Validación guardada: conforme.','Validation saved: approved.')),'exp-ok').id='expValOk';
   button(vr,tx('Pido cambios','Request changes'),()=>{if(!ci.value.trim()){status.textContent=tx('Escribe qué cambios pides.','Write the changes you request.');status.dataset.error='1';ci.focus();return;}
    tryDo(()=>X.validate(exp,parte,{name:ni.value,verdict:'changes',note:ci.value}),tx('Cambios pedidos y guardados.','Changes requested and saved.'));},'exp-changes').id='expValChanges';
   // 7.6 · Línea de tiempo para el cliente.
   const tl=el(body,'section',null,'exp-timeline');el(tl,'h3',tx('Línea de tiempo','Timeline'));const tol=el(tl,'ol');tol.id='expTimeline';
   for(const r of X.timeline(exp,L)){const li=el(tol,'li',null,'exp-tl');li.dataset.sem=r.sem;el(li,'span',r.date?day(r.date+'T00:00:00Z'):tx('Sin fecha','No date'),'exp-tl-date');el(li,'span',`${ICON[r.sem]} ${r.label} · ${r.owner}`);}
   // Pie: traspaso y calendario (neutros; la acción principal es la del paso al que le toca).
   button(foot,tx('Guardar y enviar al siguiente','Save and send to the next person'),()=>{download(`RUBIK-expediente-${stamp()}.json`,'application/json',X.toFile(exp,parte));
    status.textContent=tx('Expediente descargado. Envíalo por tu canal habitual: el siguiente lo abre en su RUBIK.','Case file downloaded. Send it through your usual channel: the next person opens it in their RUBIK.');}).id='expSend';
   const dated=exp.steps.some(s=>s.date);const ics=button(foot,tx('Calendario (.ics)','Calendar (.ics)'),()=>{download(`RUBIK-expediente-${stamp()}.ics`,'text/calendar',X.ics(exp,{lang:L}));
    status.textContent=tx('Calendario descargado: ábrelo con tu calendario o compártelo con el cliente.','Calendar downloaded: open it with your calendar or share it with the client.');});ics.id='expIcs';ics.disabled=!dated;
   if(!dated){ics.setAttribute('aria-describedby','expIcsWhy');el(body,'p',tx('Pon una fecha a algún paso para descargar el calendario.','Set a date on a step to download the calendar.'),'parte-lead exp-why').id='expIcsWhy';}
   const imp=el(body,'label',null,'btn exp-import');el(imp,'span',tx('Abrir expediente recibido','Open received case file'));const fi=el(imp,'input');fi.type='file';fi.accept='.json,application/json';fi.id='expImport';fi.className='sr-only';
   fi.onchange=async()=>{const f=fi.files?.[0];if(!f)return;try{const r=X.fromFile(await f.text());if(r.expediente.parteId!==parte.id)throw Error(tx('Este expediente es de otro parte.','This case file belongs to another report.'));
    commit(r.expediente,tx('Expediente recibido abierto: ','Received case file opened: ')+X.turn(r.expediente,L).text);}catch(e){status.textContent=e.message;status.dataset.error='1';}fi.value='';};
  }
  paint();dialog.showModal();h.focus({preventScroll:true});return dialog;
 }
 window.RubikParteExpedienteUI=Object.freeze({open,load});
})();
