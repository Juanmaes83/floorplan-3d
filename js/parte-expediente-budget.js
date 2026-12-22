/* Auditoría UI-UX 14/12/2026 · corte 7.4b · Llevar a Presupuestar las partidas aceptadas del expediente, CON REVISIÓN.
   - Las partidas entran por el mismo canal que los productos de «Mis catálogos» (extraLines del borrador de
     budget-draft-core): mismo cálculo, misma validación (FloorPlanBudget), mismos precios conservados por partida.
   - Nada entra sin revisión: Presupuestar muestra qué se añade, qué cambia de cantidad y qué se quita (con su precio),
     y solo al pulsar «Añadir al presupuesto» se guarda. Cancelar no cambia nada.
   - Cantidad medida → «medido» con su fuente; pendiente → «no disponible», sin importe hasta medirla. Sin precios.
   - Almacén: rubik-budget-expediente-v1 {projectId: [instantánea por línea]} en el almacén del proyecto (app.storage).
   Textos en ES/EN; nunca chino visible. */
(()=>{'use strict';
 const X=window.RubikParteExpediente;if(!X)return;
 const STORE='rubik-budget-expediente-v1',EXP='rubik-parte-expediente-v1:';
 const app=()=>window.FloorPlanApp;
 const lang=()=>typeof LANG==='string'&&LANG==='en'?'en':'es';
 const tx=(es,en)=>lang()==='en'?en:es;
 const st=()=>app()?.storage||window.localStorage;
 function readAll(){try{const v=JSON.parse(st().getItem(STORE));return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch{return {};}}
 const stored=pid=>(Array.isArray(readAll()[pid])?readAll()[pid]:[]).map(X.normSnap).filter(Boolean);
 // A damaged document is never replaced: the write is refused and the caller says it was not saved.
 function damaged(){const raw=st().getItem(STORE);if(raw===null||raw===undefined)return false;try{const v=JSON.parse(raw);return !v||typeof v!=='object'||Array.isArray(v);}catch{return true;}}
 function writeLines(pid,lines){if(damaged())return false;const all=readAll();if(lines.length)all[pid]=lines;else delete all[pid];try{st().setItem(STORE,JSON.stringify(all));return true;}catch{return false;}}
 // Para budget-ui load(): líneas y capítulo del expediente del proyecto abierto.
 function extra(pid){const lines=stored(pid).map(l=>X.budgetLine(l,lang())).filter(Boolean);
  return {lines,chapters:lines.length?[{id:X.BUDGET_CHAPTER,title:tx('Expediente del parte','Report case file')}]:[]};}
 // Expedientes de ESTE proyecto (entrada de la biblioteca) guardados en este navegador.
 function candidates(){const out=[],entry=app()?.entryId||'';try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k||!k.startsWith(EXP))continue;
   const e=X.normalize(JSON.parse(localStorage.getItem(k)));if(e.parteId&&e.entryId&&e.entryId===entry)out.push(e);}}catch{}
  return out.sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')));}
 const display=(n,t)=>typeof window.FloorPlanDisplayName==='function'?window.FloorPlanDisplayName(n,t):'';
 let review=null; // {parteId, unchecked:Set}
 const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;parent?.append(n);return n;};
 const btn=(text,parent,cls='btn')=>{const b=el('button',text,parent,cls);b.type='button';return b;};

 /* Se monta desde budget-ui draw(): un botón en la fila de acciones y, si hay revisión abierta, la sección de revisión.
    ctx: {row, dialog, canSave():bool, reload(focusId), say(msg)} */
 function mount({row,dialog,canSave,reload,say}){
  const pid=app()?.project?.id;if(!pid)return;
  const open=btn(tx('Traer partidas del expediente…','Bring work items from the case file…'),row);open.id='budgetExpImport';
  open.onclick=()=>{const c=candidates();review={parteId:c[0]?.parteId||'',unchecked:new Set()};reload('budgetExpReviewTitle');dialog.querySelector('#budgetExpReview')?.scrollIntoView({block:'start'});};
  if(!review)return;
  const cands=candidates(),exp=cands.find(e=>e.parteId===review.parteId)||cands[0]||null;if(exp)review.parteId=exp.parteId;
  const box=el('section',null,null,'budget-warn budget-exp-review');box.id='budgetExpReview';box.setAttribute('role','group');box.setAttribute('aria-labelledby','budgetExpReviewTitle');
  row.after(box);
  const h=el('h3',tx('Traer partidas del expediente · revisa antes de añadir','Bring work items from the case file · review before adding'),box);h.id='budgetExpReviewTitle';h.tabIndex=-1;
  const actions=()=>el('div',null,box,'tour-video-actions');
  const cancel=parent=>{const b=btn(tx('Cancelar','Cancel'),parent);b.id='budgetExpCancel';b.onclick=()=>{review=null;reload('budgetExpImport');say(tx('Sin cambios: el presupuesto sigue igual.','No changes: the budget is unchanged.'));};return b;};
  if(!exp){el('p',tx('No hay expedientes de este proyecto en este navegador. Abre el parte (paso 5 · «Expediente») y acepta las partidas que quieras presupuestar.',
   'There are no case files for this project in this browser. Open the report (step 5 · «Case file») and accept the work items you want to budget.'),box).id='budgetExpEmpty';cancel(actions());return;}
  if(cands.length>1){const l=el('label',null,box);el('span',tx('Expediente','Case file'),l);const s=el('select',null,l);s.id='budgetExpPick';
   for(const c of cands){const o=el('option',`${c.title||tx('Sin título','Untitled')}`,s);o.value=c.parteId;}s.value=exp.parteId;s.onchange=()=>{review={parteId:s.value,unchecked:new Set()};reload('budgetExpPick');};}
  else el('p',(exp.title||tx('Sin título','Untitled')),box,'budget-exp-title');
  const all=X.budgetSnapshot(exp,{display}),cur=stored(pid),curKeys=new Set(cur.filter(l=>l.parteId===exp.parteId).map(l=>l.key));
  const chosen=all.filter(l=>!review.unchecked.has(l.key)),diff=X.budgetDiff(cur,chosen,exp.parteId),L=lang();
  if(!all.length&&!curKeys.size){el('p',tx('Este expediente no tiene partidas aceptadas. Acéptalas en el expediente y vuelve aquí.','This case file has no accepted work items. Accept them in the case file and come back.'),box).id='budgetExpEmpty';cancel(actions());return;}
  el('p',tx('Marca lo que entra. Las partidas llegan sin precio: pónselo en la tabla y márcalo revisado. Las que tienen la medida pendiente entran sin importe hasta medirlas.',
   'Tick what goes in. Items arrive without a price: set it in the table and mark it reviewed. Items with a pending measurement go in without an amount until measured.'),box);
  const ul=el('ul',null,box,'budget-exp-list');ul.id='budgetExpList';
  const tag=k=>diff.added.includes(k)?['new',tx('Nueva','New')]:diff.updated.includes(k)?['updated',tx('Cambia la cantidad: tu precio se conserva y la revisión se retira','Quantity changes: your price is kept and the review is withdrawn')]:diff.kept.includes(k)?['kept',tx('Ya está en el presupuesto','Already in the budget')]:['out',curKeys.has(k)?tx('Se quita del presupuesto, con su precio','Removed from the budget, with its price'):tx('No entra','Not added')];
  for(const l of all){const li=el('li',null,ul,'budget-exp-line');li.dataset.key=l.key;const [state,label]=tag(l.key);li.dataset.state=state;
   const lab=el('label',null,li),cb=el('input',null,lab);cb.type='checkbox';cb.checked=!review.unchecked.has(l.key);cb.dataset.key=l.key;
   cb.onchange=()=>{cb.checked?review.unchecked.delete(l.key):review.unchecked.add(l.key);reload(null);dialog.querySelector(`#budgetExpList input[data-key="${CSS.escape(l.key)}"]`)?.focus({preventScroll:true});};
   const line=X.budgetLine(l,L);el('strong',line.description,lab);
   el('small',line.quantity.status==='measured'?X.measureText({measure:{unit:l.unit,status:l.status,value:l.value,source:l.source,by:l.by}},L):tx('Medida pendiente: sin importe hasta medirla','Measurement pending: no amount until measured'),li,'budget-exp-q');
   el('small',X.originText({origin:{field:l.field,by:l.originBy}},L),li,'budget-source');el('span',label,li,'budget-exp-tag');}
  for(const k of diff.removed.filter(k=>!all.some(l=>l.key===k))){const old=cur.find(l=>l.key===k),li=el('li',null,ul,'budget-exp-line');li.dataset.key=k;li.dataset.state='out';
   el('strong',X.budgetLine(old,L).description,li);el('span',tx('Ya no está aceptada en el expediente: se quita del presupuesto, con su precio','No longer accepted in the case file: removed from the budget, with its price'),li,'budget-exp-tag');}
  const n=diff.added.length,u=diff.updated.length,r=diff.removed.length;
  const sum=el('p',n+u+r?tx(`Se añaden ${n} · cambian ${u} · se quitan ${r}.`,`${n} added · ${u} changed · ${r} removed.`):tx('No hay cambios que llevar.','There are no changes to bring.'),box,'budget-exp-sum');sum.id='budgetExpSummary';sum.dataset.changes=String(n+u+r);
  const act=actions(),ok=btn(tx('Añadir al presupuesto','Add to the budget'),act,'btn primary');ok.id='budgetExpConfirm';ok.disabled=!(n+u+r)||!canSave();
  if(!canSave())el('p',tx('El presupuesto está bloqueado: no se puede guardar ahora.','The budget is locked: it cannot be saved now.'),box,'budget-exp-why');
  ok.onclick=()=>{if(!canSave()||app()?.project?.id!==pid){review=null;reload('budgetExpImport');say(tx('El proyecto ha cambiado: vuelve a abrir la revisión.','The project changed: open the review again.'));return;}
   const fresh=candidates().find(e=>e.parteId===exp.parteId);const again=fresh?X.budgetSnapshot(fresh,{display}).filter(l=>!review.unchecked.has(l.key)):[];
   if(JSON.stringify(again)!==JSON.stringify(chosen)){reload('budgetExpConfirm');say(tx('El expediente ha cambiado desde la revisión: revísalo de nuevo.','The case file changed since the review: review it again.'));return;}
   if(!writeLines(pid,X.budgetMerge(cur,chosen,exp.parteId))){say(tx('No se pudo guardar en este navegador.','Could not save in this browser.'));return;}
   review=null;reload('budgetExpImport');
   say(tx(`Partidas del expediente en el presupuesto: ${n} añadidas, ${u} cambiadas, ${r} quitadas. Ponles precio y márcalas revisadas.`,`Case file items in the budget: ${n} added, ${u} changed, ${r} removed. Set their prices and mark them reviewed.`));};
  cancel(act);
 }
 // En la tabla de Presupuestar, la cantidad de una partida del expediente dice su fuente y su origen.
 function decorateQuantity(td,it){if(!String(it?.id||'').startsWith('exp:')||it.quantity?.source?.type!=='manual')return;const s=el('small',it.quantity.source.label,td,'budget-source budget-exp-source');s.dataset.expSource='';}
 function close(){review=null;}
 // Desde el expediente: abre Presupuestar con la revisión de ese parte ya preparada. No guarda nada.
 function openReview(parteId){const U=window.FloorPlanBudgetUI;if(!U?.open)return false;U.open();review={parteId:String(parteId||''),unchecked:new Set()};U.refresh();
  const d=document.querySelector('#budgetDialog');d?.querySelector('#budgetExpReview')?.scrollIntoView({block:'start'});d?.querySelector('#budgetExpReviewTitle')?.focus({preventScroll:true});return true;}
 window.RubikExpedienteBudget=Object.freeze({STORE,extra,candidates,mount,close,openReview,decorateQuantity,stored});
})();
