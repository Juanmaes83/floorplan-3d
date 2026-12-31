/* FT3D-8 · M2 (S2 inside Presupuestar): reference prices over the AUTHENTIC budget of the open project.
   Reuses M1 FloorPlanCostCatalog (search by code/text/family, provenance, compare, explicit apply, edition update,
   strict units) over the existing providers (BC3 reader, BCCA adapter, budget bridge, C1–C4). The budget is read and
   written only through FloorPlanBudgetUI (same storage and validation as Presupuestar); every applied change is also
   kept in the construction record history (before/after, revision tags). Managed BCCA stays blocked (legal gate).
   Files are read locally: RUBIK neither uploads nor stores them. */
(function(){
 'use strict';
 const T=(es,en)=>typeof FloorPlanText==='function'?FloorPlanText(es,en):es;
 const app=window.FloorPlanApp,Cat=window.FloorPlanCostCatalog,B=window.FloorPlanBudget,UI=window.FloorPlanBudgetUI,Ctx=window.FloorPlanConstructionContext;
 if(!app||!Cat||!B||!UI||!Ctx)return;
 const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;parent?.append(n);return n;};
 const btn=(text,parent,cls='btn')=>{const b=el('button',text,parent,cls);b.type='button';return b;};
 const chip=(text,parent,tone='')=>el('span',text,parent,'cx-chip'+(tone?' '+tone:''));
 const eur=v=>v===null||v===undefined?T('desconocido','unknown'):v.toLocaleString(T('es-ES','en-GB'),{style:'currency',currency:'EUR',useGrouping:'always'});
 const UNIT={m2:'m²',m:'m',get unit(){return T('ud','pcs');},get ud(){return T('ud','pcs');},ml:'m','m²':'m²'},uq=u=>UNIT[u]||u;
 const fmtDate=d=>d?new Date(d+'T00:00:00Z').toLocaleDateString(T('es-ES','en-GB'),{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):T('sin fecha','no date');
 const licenseText=l=>({'not-applicable':T('no aplica (datos de prueba)','not applicable (test data)'),unknown:T('desconocida: responde quien aporta el archivo','unknown: whoever supplies the file is responsible'),verified:T('verificada','verified'),restricted:T('restringida','restricted')})[l]||l;
 const nice=l0=>{const l=typeof l0==='string'?l0.replace(/^Tarifa(?= )/,T('Tarifa','Price list')):l0;return /^SYNTHETIC TEST ONLY/.test(l||'')?T('BCCA de prueba · datos inventados','Test BCCA · made-up data'):l;};
 const BLOCK={get 'unit-incompatible'(){return Cat.STATES['unit-incompatible'].detail;},get 'currency-mismatch'(){return Cat.STATES['currency-mismatch'].detail;},get unauthorized(){return Cat.STATES.unauthorized.detail;},
  get 'active-reference-price'(){return T('Esta partida ya usa un precio de referencia: para cambiarlo, usa «Usar como precio».','This item already uses a reference price: to change it, use «Use as price».');},get 'budget-upgrade-required'(){return T('El presupuesto necesita actualizarse a la versión 1.1 para guardar referencias.','The budget needs to be updated to version 1.1 to store references.');},get 'invalid-quote'(){return T('La referencia no es válida.','The reference is not valid.');}};
 // Sources live only for this session (files are never stored): the budget keeps what was applied, with provenance.
 const state={budget:null,projectId:null,selected:null,sources:[],columns:{},quotes:[],preview:null,proposal:null,msg:'',err:''};
 const dialog=el('dialog',undefined,document.body,'cx-dialog');dialog.id='pricesDialog';dialog.setAttribute('aria-labelledby','pricesTitle');
 const item=id=>state.budget?.items.find(i=>i.id===id);

 function open({itemId=null}={}){
  const c=UI.current();if(!c?.budget){window.toast?.(T('El presupuesto no está disponible para este proyecto.','The budget is not available for this project.'),5000);return;}
  if(state.projectId!==app.project.id){state.sources=[];state.columns={};state.proposal=null;}   // never carry sources across projects
  state.budget=c.budget;state.projectId=app.project.id;state.selected=itemId||state.selected&&item(state.selected)?.id||c.budget.items[0]?.id||null;state.quotes=[];state.preview=null;state.msg='';state.err='';
  // CAT-04: «Mi catálogo» (sheets of the current studio) is always a source, refreshed on every open; for a catalogue
  // item its own sheet quote is shown at once for comparison. Nothing is applied until «Confirmar».
  const C4=window.RubikCat04;if(C4){state.sources=[...C4.priceSources(),...state.sources.filter(s=>s.source.kind!=='studio-catalog')];state.detail=undefined;
   catalogQuote();}
  draw();if(!dialog.open)dialog.showModal();dialog.querySelector('#pricesTitle').focus();
 }
 // CAT-04: for a catalogue item, its own sheet quote (same identity) is put in the comparison; still nothing applied.
 function catalogQuote(){const C4=window.RubikCat04;if(!C4?.isCatalogItem(state.selected))return;const q=C4.quoteFor(state.selected),src=state.sources.find(s=>s.source.kind==='studio-catalog'&&s.source.catalogId===q.catalogId);
  if(src&&q.code){state.quotes=[{source:src.source,code:q.code,state:q.state,quote:q.quote}];state.detail=q.quote?0:undefined;}}
 async function record(change,label){
  try{const snap=await Ctx.snapshot();Ctx.store().addPriceChange(snap.entry.id,snap.subject,app.project.id,{label,...change});}catch(e){state.err=T('El cambio se aplicó al presupuesto, pero no se pudo anotar en el historial: ','The change was applied to the budget, but it could not be noted in the history: ')+(window.FloorPlanConstructionRecord?.human(e)||e.message);}
 }
 function commit(next){state.budget=UI.commit(next);}

 function draw(){
  const keep=dialog.querySelector('.cx-body')?.scrollTop||0;dialog.replaceChildren();
  const head=el('div',undefined,dialog,'cx-head'),hl=el('div',undefined,head);const h=el('h2',T('Precios de referencia','Reference prices'),hl);h.id='pricesTitle';h.tabIndex=-1;
  const sub=el('p',undefined,hl,'cx-subject');el('b',typeof nm==='function'?nm(app.project.name):app.project.name,sub);el('span',T('· presupuesto de este proyecto · versión ','· budget of this project · version ')+Cat.revisionTag(state.budget),sub).id='pricesRevision';
  btn(T('Cerrar','Close'),head).onclick=()=>dialog.close();
  const body=el('div',undefined,dialog,'cx-body');
  const cov=Cat.coverage(state.budget),bn=el('div',undefined,body,'cx-banner'+(cov.netComplete?'':' warn'));bn.id='pricesCoverage';
  el('b',cov.netKnown===null?T('Todavía no hay ninguna partida con precio: no hay importe conocido.','No item has a price yet: there is no known amount.'):T(`${cov.label}: ${eur(cov.netKnown)} sin IVA`,`${cov.label}: ${eur(cov.netKnown)} excl. VAT`),bn);
  if(!cov.netComplete)el('span',T(`${cov.unpriced.length} ${cov.unpriced.length===1?'partida':'partidas'} sin precio: el importe conocido no es el total de la obra.`,`${cov.unpriced.length} ${cov.unpriced.length===1?'item':'items'} without a price: the known amount is not the total of the works.`),bn);
  const grid=el('div',undefined,body);grid.style.cssText='display:grid;grid-template-columns:minmax(260px,1fr) minmax(320px,1.4fr);gap:16px;align-items:start';grid.className='cx-prices-grid';
  const left=el('div',undefined,grid),right=el('div',undefined,grid);
  // Items of the real budget
  el('h3',T('Partidas del presupuesto','Budget items'),left);const ul=el('div',undefined,left,'cx-links');ul.style.flexDirection='column';ul.style.alignItems='stretch';ul.id='pricesItems';
  const calc=B.calculateBudget(state.budget),lines=new Map(calc.lines.map(l=>[l.id,l]));
  for(const it of state.budget.items){const b=btn('',ul,'cx-link');b.style.cssText='text-align:left;border-radius:6px;padding:8px 10px';b.dataset.item=it.id;b.setAttribute('aria-pressed',String(it.id===state.selected));
   if(it.id===state.selected)b.style.background='var(--action-soft)';el('strong',it.description,b).style.display='block';
   const ref=it.priceReference,src=it.priceSource?.type==='provider-reference'?T('Precio de referencia · ','Reference price · ')+(ref?.code||''):it.priceSource?.type==='manual'?it.priceSource.label||T('Precio propio','Own price'):T('Sin precio','No price');
   el('small',T(`${it.unitPrice===null?'Sin precio':eur(it.unitPrice)+' / '+uq(it.quantity.unit)} · ${src} · importe ${lines.get(it.id).subtotalNet===null?'desconocido':eur(lines.get(it.id).subtotalNet)}${it.unitPrice!==null&&it.review.status!=='reviewed'?' · sin revisar':''}`,`${it.unitPrice===null?'No price':eur(it.unitPrice)+' / '+uq(it.quantity.unit)} · ${src} · amount ${lines.get(it.id).subtotalNet===null?'unknown':eur(lines.get(it.id).subtotalNet)}${it.unitPrice!==null&&it.review.status!=='reviewed'?' · not reviewed':''}`),b).style.display='block';
   b.onclick=()=>{state.selected=it.id;state.saved=null;state.quotes=[];state.preview=null;state.detail=undefined;catalogQuote();draw();};}
  // Sources
  el('h3',T('Fuentes de precios','Price sources'),right);
  const srow=el('div',undefined,right);srow.style.cssText='display:flex;flex-wrap:wrap;gap:8px';
  const fileBtn=(label,id,make,what)=>{const l=el('label',label,srow,'btn');const i=el('input',undefined,l);i.type='file';i.accept='.bc3,.BC3';i.hidden=true;i.id=id;
   i.onchange=async()=>{const f=i.files[0];i.value='';if(!f)return;if(f.size>Cat.LIMITS.fileBytes){state.err=T(`${what}: el archivo supera ${Cat.LIMITS.fileBytes/1048576} MB.`,`${what}: the file is over ${Cat.LIMITS.fileBytes/1048576} MB.`);draw();return;}
    const made=make(new Uint8Array(await f.arrayBuffer()),f.name);if(made.status!=='available'){const d=Cat.describe(made.state||'catalog-unavailable');state.err=`${what}: ${d.title}. ${d.detail}`;draw();return;}
    state.err='';state.sources.push(made);if(made.source.column!==null)state.columns[made.source.id]=made.source.column;state.msg=T(`Catálogo leído: «${nice(made.source.label)}» · ${made.source.count} ${made.source.count===1?'referencia disponible':'referencias disponibles'} para buscar. Todavía no se ha aplicado ningún precio al proyecto.`,`Catalogue read: «${nice(made.source.label)}» · ${made.source.count} ${made.source.count===1?'reference available':'references available'} to search. No price has been applied to the project yet.`);draw();};};
  fileBtn(T('BC3 de la BCCA aportado por ti','BCCA BC3 supplied by you'),'pricesBcca',(bytes,name)=>Cat.bccaSource({bytes,fileName:name,datasetMode:'user-supplied',source:{label:`BCCA · ${name}`,sourceName:'Base de Costes de la Construcción de Andalucía (BC3 aportado por el profesional)',sourceUrl:null,edition:null,attribution:null,licenseName:null,licenseUrl:null}}),T('BC3 de la BCCA','BCCA BC3'));
  fileBtn(T('Otro BC3','Another BC3'),'pricesBc3',(bytes,name)=>Cat.bc3Source({bytes,fileName:name,kind:'bc3'}),'BC3');
  fileBtn(T('Tarifa del estudio (BC3)','Studio price list (BC3)'),'pricesTariff',(bytes,name)=>Cat.bc3Source({bytes,fileName:name,kind:'tariff'}),T('Tarifa','Price list'));
  el('p',T('Los archivos se leen en este navegador: RUBIK no los sube ni los guarda. Cuando aportas un BC3, tú respondes de su licencia de uso.','Files are read in this browser: RUBIK neither uploads nor stores them. When you supply a BC3, you are responsible for its licence of use.'),right,'cx-status').style.color='var(--ink-muted)';
  const managed=Cat.managedStatus(),mg=el('div',undefined,right,'cx-banner warn');mg.id='pricesManaged';mg.dataset.enabled=String(managed.enabled);
  el('b',T('Catálogo BCCA gestionado por RUBIK: no disponible','BCCA catalogue managed by RUBIK: not available'),mg);el('span',T(`RUBIK no descarga, aloja ni actualiza la BCCA mientras el permiso de ese uso no esté documentado (estado legal: ${managed.legal==='UNKNOWN'?'sin acreditar':managed.legal}). Puedes usar el BC3 de la BCCA que tú obtengas.`,`RUBIK does not download, host or update the BCCA while permission for that use is not documented (legal status: ${managed.legal==='UNKNOWN'?'not accredited':managed.legal}). You can use the BCCA BC3 that you obtain yourself.`),mg);
  if(state.sources.length){const sl=el('ul',undefined,right);sl.id='pricesSources';
   for(const s of state.sources){const src=s.source,li=el('li',undefined,sl);li.dataset.source=src.id;chip(src.kind==='bcca'?'BCCA':src.kind==='tariff'?T('Tarifa propia','Own price list'):src.kind==='studio-catalog'?T('Mi catálogo','My catalogue'):'BC3',li,'info');el('b',' '+nice(src.label),li);
    el('small',T(` · ${src.edition?'edición '+src.edition+' · ':''}precios a ${fmtDate(src.asOf)} · ${src.count} partidas · licencia ${src.kind==='studio-catalog'?'no aplica (fichas de tu estudio)':licenseText(src.license.status)}`,` · ${src.edition?'edition '+src.edition+' · ':''}prices as of ${fmtDate(src.asOf)} · ${src.count} items · licence ${src.kind==='studio-catalog'?'not applicable (your studio’s sheets)':licenseText(src.license.status)}`),li);
    if(src.columns.length>1&&(state.columns[src.id]===undefined||state.columns[src.id]===null)){const w=el('p',T('Falta elegir la columna de precios de este catálogo (por ejemplo, la zona) antes de ver precios.','Choose this catalogue’s price column (for example, the zone) before viewing prices.'),li,'cx-status');w.dataset.needsColumn=src.id;w.style.color='var(--warn,#8a5a00)';}
    if(src.columns.length>1){const l=el('label',undefined,li,'cx-field');el('span',T('Columna de precios','Price column'),l);const sel=el('select',undefined,l);sel.dataset.col=src.id;el('option',T('Elige una columna…','Choose a column…'),sel).value='';src.columns.forEach((c,i)=>{const o=el('option',c,sel);o.value=String(i);});sel.value=state.columns[src.id]===undefined||state.columns[src.id]===null?'':String(state.columns[src.id]);sel.onchange=()=>{state.columns[src.id]=sel.value===''?null:Number(sel.value);draw();dialog.querySelector(`[data-col="${src.id}"]`)?.focus();};}
    if(src.edition){const u=btn(T('Comprobar actualización con esta edición','Check for updates with this edition'),li,'cx-link');u.dataset.update=src.id;u.onclick=async()=>{state.proposal=await Cat.proposeEditionUpdate(state.budget,s);draw();dialog.querySelector('#pricesUpdates')?.scrollIntoView({block:'nearest'});};}}}
  // Search for the selected item
  const it=item(state.selected);
  // §5.2 · El recorrido completo, visible: dónde estás y qué falta.
  {const step=state.preview?4:state.detail!==undefined?3:state.quotes.length?2:1,ol=el('ol',undefined,right,'prices-steps');ol.id='pricesSteps';ol.setAttribute('aria-label',T('Pasos para aplicar un precio','Steps to apply a price'));
   [T('Buscar','Search'),T('Comparar','Compare'),T('Revisar procedencia','Check the source'),T('Aplicar y confirmar','Apply and confirm')].forEach((t,i)=>{const li=el('li',t,ol);if(i+1===step)li.setAttribute('aria-current','step');else if(i+1<step)li.dataset.done='true';});}
  el('h3',it?T(`Buscar referencia para «${it.description}»`,`Search a reference for «${it.description}»`):T('Buscar referencia','Search a reference'),right);
  const form=el('form',undefined,right,'cx-row');form.id='pricesSearch';form.setAttribute('role','search');
  const lq=el('label',undefined,form,'cx-field');el('span',T('Código o texto','Code or text'),lq);const q=el('input',undefined,lq);q.type='search';q.id='pricesQuery';q.minLength=2;q.value=state.lastQuery||(it?it.description.replace(/\(.*\)/,'').trim().split(/\s+/).slice(0,2).join(' '):'');
  const lf=el('label',undefined,form,'cx-field');el('span',T('Familia','Family'),lf);const fam=el('select',undefined,lf);fam.id='pricesFamily';el('option',T('Todas','All'),fam).value='';for(const f of [...new Set(state.sources.flatMap(s=>s.source.families))].sort((a,b)=>a.localeCompare(b,'es')))el('option',f,fam).value=f;
  const lu=el('label',undefined,form,'cx-check');const su=el('input',undefined,lu);su.type='checkbox';su.id='pricesSameUnit';su.checked=state.sameUnit!==false;su.onchange=()=>{state.sameUnit=su.checked;};el('span',T('Solo la unidad de la partida','Only the item’s unit'),lu);
  const go=btn(T('Buscar','Search'),form,'btn primary');go.type='submit';
  const ss=el('p',state.searchStatus||'',right,'cx-status');ss.id='pricesSearchStatus';ss.setAttribute('role','status');
  const res=el('div',undefined,right);res.id='pricesResults';if(state.groups)results(res);
  form.onsubmit=async e=>{e.preventDefault();state.lastQuery=q.value.trim();
   if(!state.sources.length){state.searchStatus=T('Carga primero una fuente de precios (BC3).','Load a price source (BC3) first.');draw();return;}
   if(state.lastQuery.length<Cat.LIMITS.queryMinChars){state.searchStatus=T('Escribe al menos dos caracteres.','Type at least two characters.');draw();return;}
   const r=await Cat.searchAll(state.sources,{text:state.lastQuery,family:fam.value||null});
   // Same unit by NOTATION only (ud ≡ unit, m² ≡ m2): never a conversion.
   state.hiddenUnits=0;if(su.checked&&it)for(const g of r.groups){if(g.status!=='available')continue;const n0=g.items.length;g.items=g.items.filter(x=>Cat.unitCheck(it.quantity.unit,x.unit).ok);state.hiddenUnits+=n0-g.items.length;g.state=g.items.length?'found':'not-found';}
   state.sameUnit=su.checked;
   const n=r.groups.reduce((a,g)=>a+g.items.length,0);state.groups=r.groups;state.searchStatus=n?`${n} ${n===1?T('referencia encontrada','reference found'):T('referencias encontradas','references found')}.`:T('No hay referencias con esos criterios.','There are no references matching those criteria.');draw();};
  if(state.saved){const sv=state.saved,b=el('div',undefined,right,'cx-banner ok');b.id='pricesSaved';b.setAttribute('role','status');
   el('b',sv.as==='price'?T('Precio aplicado y guardado','Price applied and saved'):T('Referencia guardada','Reference saved'),b);el('span',T(` · «${sv.description}»: ${eur(sv.unitPrice)} / ${uq(sv.unit)}${sv.subtotal!=null?' · importe '+eur(sv.subtotal)+' sin IVA':''}${sv.source?' · '+sv.source:''}. Queda «sin revisar» hasta que lo revises en el presupuesto.`,` · «${sv.description}»: ${eur(sv.unitPrice)} / ${uq(sv.unit)}${sv.subtotal!=null?' · amount '+eur(sv.subtotal)+' excl. VAT':''}${sv.source?' · '+sv.source:''}. It stays «not reviewed» until you review it in the budget.`),b);
   const go=btn(T('Revisar en el presupuesto','Review in the budget'),b,'btn');go.onclick=()=>{dialog.close();UI.open();};}
  if(state.quotes.length&&it)compare(right,it);
  if(state.proposal)updates(right);
  history(body);
  const foot=el('div',undefined,dialog,'cx-foot');const st=el('p',state.msg,foot,'cx-status cx-grow');st.id='pricesStatus';st.setAttribute('role','status');st.setAttribute('aria-live','polite');const er=el('p',state.err,foot,'cx-err cx-grow');er.id='pricesError';er.setAttribute('role','alert');
  const ob=btn(T('Abrir presupuesto','Open budget'),foot);ob.onclick=()=>{dialog.close();UI.open();};
  dialog.querySelector('.cx-body').scrollTop=keep;
 }
 function results(res){
  // §5.2 · El filtro por unidad no esconde nada en silencio: dice cuántas coincidencias oculta y deja verlas.
  if(state.hiddenUnits>0){const n=el('p',undefined,res,'cx-banner warn');n.id='pricesHiddenUnits';n.setAttribute('role','status');
   el('span',T(`${state.hiddenUnits} ${state.hiddenUnits===1?'coincidencia oculta':'coincidencias ocultas'} por estar en otra unidad que la partida. `,`${state.hiddenUnits} ${state.hiddenUnits===1?'match hidden':'matches hidden'} because the unit differs from the item’s. `),n);
   const show=btn(T('Mostrar otras unidades','Show other units'),n,'btn');show.id='pricesShowUnits';show.onclick=()=>{const c=dialog.querySelector('#pricesSameUnit');if(c){c.checked=false;c.form?.requestSubmit();}};}
  for(const g of state.groups){const sec=el('section',undefined,res);sec.dataset.group=g.source.id;const h=el('h4',nice(g.source.label),sec);if(g.source.edition)chip('ed. '+g.source.edition,h);if(g.state!=='found')chip(Cat.describe(g.state).title,h,Cat.STATES[g.state]?.tone==='bad'?'bad':'warn');
   const ul=el('ul',undefined,sec);for(const x of g.items){const li=el('li',undefined,ul);el('code',x.code,li);el('span',` ${x.description}${x.family?' · '+x.family:''} · ${uq(x.unit)} `,li);
    const b=btn(T('Ver precio','See price'),li,'cx-link');b.dataset.quote=x.code;b.dataset.src=g.source.id;b.onclick=async()=>{const s=state.sources.find(z=>z.source.id===g.source.id),r=await s.quote(x.code,{column:state.columns[s.source.id]??null});
     state.quotes=state.quotes.filter(z=>!(z.source.id===s.source.id&&z.code===x.code));state.quotes.push({source:s.source,code:x.code,state:r.state,quote:r.quote||null});state.preview=null;draw();focusOption(state.quotes.length-1);};}}
 }
 // La referencia elegida queda centrada y su acción «Revisar procedencia» enfocada y a la vista.
 function focusOption(i){const li=dialog.querySelector(`#pricesOptions [data-option="${i}"]`);if(!li)return;li.scrollIntoView({block:'center'});(li.querySelector('[data-detail]')||li).focus?.({preventScroll:true});}
 function compare(parent,it){
  const box=el('section',undefined,parent);box.id='pricesCompare';el('h3',T('Comparar y decidir','Compare and decide'),box);
  const latest=state.sources.filter(s=>s.source.providerId==='bcca-es'&&s.source.edition).map(s=>s.source.edition).sort().at(-1)||null;
  const cmp=Cat.compare(state.budget,it.id,state.quotes.map(q=>({source:q.source,quote:q.quote,state:q.state})),{today:new Date().toISOString().slice(0,10),latestEdition:latest});
  el('p',T(`Precio actual: ${eur(cmp.current.unitPrice)}${cmp.current.label?' ('+nice(cmp.current.label)+')':''}. Comparar no cambia nada.`,`Current price: ${eur(cmp.current.unitPrice)}${cmp.current.label?' ('+nice(cmp.current.label)+')':''}. Comparing changes nothing.`),box,'cx-status').style.color='var(--ink-muted)';
  // §5.2 · Cada referencia en su tarjeta: fuente, código, precio, diferencia, estado y la acción completa, sin desplazar.
  const list=el('ul',undefined,box,'prices-options');list.id='pricesOptions';cmp.options.forEach((o,i)=>{const li=el('li',undefined,list,'prices-option');li.dataset.option=String(i);if(state.detail===i)li.setAttribute('aria-current','true');
   const head=el('div',undefined,li,'prices-option-head');el('b',nice(o.label)+(o.edition?' · ed. '+o.edition:''),head);chip(Cat.describe(o.state).title,head,Cat.STATES[o.state]?.tone==='ok'?'ok':'warn');
   const dl=el('dl',undefined,li,'prices-option-data');for(const [k,v] of [[T('Código','Code'),o.code||state.quotes[i].code],[T('Precio','Price'),o.unitPrice===null||o.unitPrice===undefined?T('Desconocido','Unknown'):eur(o.unitPrice)+(o.unit?' / '+uq(o.unit):'')],[T('Diferencia con el actual','Difference from current'),o.delta===null||o.delta===undefined?'—':(o.delta>0?'+':'')+eur(o.delta)]]){const d=el('div',undefined,dl);el('dt',k,d);el('dd',v,d);}
   const blocked=(()=>{const qu=state.quotes[i]?.quote?.unit;return !!qu&&!Cat.unitCheck(it.quantity.unit,qu).ok;})();
   {const qu=state.quotes[i]?.quote?.unit;if(blocked){const w=el('p',T(`No se puede aplicar a esta partida: la referencia se mide en ${uq(qu)} y la partida en ${uq(it.quantity.unit)}. RUBIK no convierte unidades; el presupuesto y el historial no cambian.`,`It cannot be applied to this item: the reference is measured in ${uq(qu)} and the item in ${uq(it.quantity.unit)}. RUBIK does not convert units; the budget and the history do not change.`),li,'cx-banner bad');w.dataset.unitBlock='1';}}
   if(o.unitPrice!==null&&o.unitPrice!==undefined){const b=btn(state.detail===i?T('Procedencia revisada abajo','Source checked below'):blocked?T('Ver procedencia (no aplicable)','See the source (not applicable)'):T('Revisar procedencia y decidir','Check the source and decide'),li,state.detail===i||blocked?'btn':'btn primary');b.dataset.detail=String(i);b.onclick=()=>{state.detail=i;draw();dialog.querySelector('#pricesProvenance')?.scrollIntoView({block:'nearest'});};}});
  if(state.detail!==undefined&&state.quotes[state.detail]?.quote){const q=state.quotes[state.detail],s=q.quote.source,u=Cat.unitCheck(it.quantity.unit,q.quote.unit),dl=el('dl',undefined,box,'cx-prov');dl.id='pricesProvenance';
   for(const [k,v] of [[T('Fuente','Source'),nice(s.label)],[T('Tipo','Type'),q.source.kindLabel],[T('Código','Code'),q.quote.code],[T('Descripción','Description'),q.quote.description],[T('Unidad','Unit'),uq(q.quote.unit)+(u.ok?'':T(' · distinta de la partida',' · different from the item'))],[T('Moneda','Currency'),q.quote.currency],[T('Precio','Price'),eur(q.quote.unitPrice)+T(' sin IVA',' excl. VAT')],[T('Edición','Edition'),s.edition||T('no indicada','not stated')],[T('Región o columna','Region or column'),s.region||T('no indicada','not stated')],[T('Fecha del precio','Price date'),fmtDate(s.asOf)],[T('Licencia','Licence'),q.source.kind==='studio-catalog'?T('no aplica (fichas de tu estudio; el origen se indica en «Atribución»)','not applicable (your studio’s sheets; the origin is stated in «Attribution»)'):licenseText(s.licenseStatus)],[T('Atribución','Attribution'),s.attribution||T('no indicada por la fuente','not stated by the source')]]){el('dt',k,dl);el('dd',v,dl);}
   el('p',T('Es un precio de referencia: no es una oferta ni un coste de obra ejecutada.','It is a reference price: it is neither an offer nor an actual works cost.'),box,'cx-status').style.color='var(--ink-muted)';
   const acts=el('div',undefined,box);acts.style.cssText='display:flex;gap:8px;flex-wrap:wrap';
   const asP=btn(T('Usar como precio de la partida…','Use as the item’s price…'),acts,'btn primary');asP.id='pricesAsPrice';asP.onclick=()=>{state.preview=Cat.previewApply(state.budget,it.id,q.quote,{as:'price',upgrade:true});draw();dialog.querySelector('#pricesPreview')?.scrollIntoView({block:'nearest'});};
   const asR=btn(T('Guardar solo como referencia…','Save as a reference only…'),acts);asR.id='pricesAsReference';asR.onclick=()=>{state.preview=Cat.previewApply(state.budget,it.id,q.quote,{as:'reference',upgrade:true});draw();};}
  const p=state.preview;if(!p)return;const pv=el('div',undefined,box,'cx-form');pv.id='pricesPreview';
  if(!p.ok){el('h3',T('No se puede aplicar','It cannot be applied'),pv);el('p',p.blockers.map(b=>BLOCK[b]||b).join(' '),pv);el('p',T('Tu presupuesto no ha cambiado.','Your budget has not changed.'),pv,'cx-status');return;}
  el('h3',p.as==='price'?T('Vas a usar este precio en la partida','You are about to use this price in the item'):T('Vas a guardar esta referencia junto a la partida','You are about to save this reference next to the item'),pv);
  {const q=p.quote,src=q?.source,dst=item(p.itemId),cat=state.quotes[state.detail]?.source||state.sources.find(z=>z.source.id===src?.id)?.source||src,ci=cat?state.columns[cat.id]:null,col=cat&&cat.columns?.length>1&&ci!=null?cat.columns[ci]:null,sum=el('dl',undefined,pv,'cx-prov');sum.id='pricesTarget';
   for(const [k,v] of [[T('Partida destino','Target item'),dst?.description||p.itemId],[T('Cantidad de la partida','Item quantity'),dst?`${(Math.round(dst.quantity.value*100)/100).toLocaleString(T('es-ES','en-GB'),{maximumFractionDigits:2})} ${uq(dst.quantity.unit)}`:'—'],[T('Fuente','Source'),src?nice(src.label):'—'],[T('Columna','Column'),col||T('única','single')],[T('Unidad','Unit'),q?uq(q.unit):'—'],[T('Precio','Price'),q?eur(q.unitPrice)+T(' sin IVA',' excl. VAT'):'—']]){el('dt',k,sum);el('dd',v,sum);}
   // §5.2 · Desglose del importe de ESTA partida: el importe es el que calcula el presupuesto para la vista previa (p.after).
   if(dst&&p.as==='price'&&q){const wq=dst.quantity.value===null?null:dst.quantity.value*(1+(dst.wastePercent||0)/100),L={budgetQuantity:wq,subtotalNet:p.after.subtotalNet},u=uq(dst.quantity.unit),n2=v=>v.toLocaleString(T('es-ES','en-GB'),{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:'always'});
    const bd=el('section',undefined,pv,'prices-breakdown');bd.id='pricesBreakdown';el('h4',T('Cómo se calcula el importe de la partida','How the item’s amount is calculated'),bd);const t=el('dl',undefined,bd,'cx-prov');
    for(const [k,v] of [[T('Superficie medida','Measured quantity'),`${n2(dst.quantity.value)} ${u}`],[T('Merma','Waste'),`${(dst.wastePercent||0).toLocaleString(T('es-ES','en-GB'))} %`],[T('Cantidad presupuestada','Budgeted quantity'),L.budgetQuantity===null?'—':`${n2(L.budgetQuantity)} ${u} (= ${n2(dst.quantity.value)} × ${(1+(dst.wastePercent||0)/100).toLocaleString(T('es-ES','en-GB'))})`],[T('Precio unitario','Unit price'),eur(p.after.unitPrice)+' / '+u+T(' sin IVA',' excl. VAT')],[T('Importe de la partida','Item amount'),L.subtotalNet===null?T('desconocido','unknown'):eur(L.subtotalNet)+T(' sin IVA',' excl. VAT')]]){const d=el('div',undefined,t);el('dt',k,d);el('dd',v,d);}
    bd.dataset.subtotal=String(L.subtotalNet);
    el('p',T(`Las cantidades se muestran con 2 decimales; el cálculo usa la medida completa (${dst.quantity.value.toLocaleString(T('es-ES','en-GB'),{maximumFractionDigits:6})} ${u}) y redondea solo el importe final al céntimo. Por eso ${n2(dst.quantity.value)} × ${(1+(dst.wastePercent||0)/100).toLocaleString(T('es-ES','en-GB'))} × ${n2(p.after.unitPrice)} puede diferir en algún céntimo.`,`Quantities are shown with 2 decimals; the calculation uses the full measurement (${dst.quantity.value.toLocaleString(T('es-ES','en-GB'),{maximumFractionDigits:6})} ${u}) and only rounds the final amount to the cent. That is why ${n2(dst.quantity.value)} × ${(1+(dst.wastePercent||0)/100).toLocaleString(T('es-ES','en-GB'))} × ${n2(p.after.unitPrice)} may differ by a cent or so.`),bd,'cx-status').style.color='var(--ink-muted)';}}
  const ba=el('div',undefined,pv,'cx-ba');for(const [k,v] of [[T('Ahora','Now'),p.before],[T('Después','After'),p.after]]){const d=el('div',undefined,ba);el('b',k,d);el('span',eur(v.unitPrice),d);el('small',T(' · importe ',' · amount ')+(v.subtotalNet===null?T('desconocido','unknown'):eur(v.subtotalNet)+T(' sin IVA',' excl. VAT')),d);}
  el('p',T(`${p.as==='price'?'El precio quedará «sin revisar» hasta que lo revises en el presupuesto.':'El precio actual de la partida no cambia.'} Importe conocido de todo el presupuesto después: ${eur(p.after.coverage.netKnown)}${p.after.coverage.netComplete?'':' (presupuesto parcial: hay partidas sin precio)'} — no es el importe de esta partida.`,`${p.as==='price'?'The price will stay «not reviewed» until you review it in the budget.':'The item’s current price does not change.'} Known amount of the whole budget afterwards: ${eur(p.after.coverage.netKnown)}${p.after.coverage.netComplete?'':' (partial budget: some items have no price)'} — it is not the amount of this item.`),pv,'cx-status').style.color='var(--ink-muted)';
  let consent=null;if(p.requiresConsent){const l=el('label',undefined,pv,'cx-check');consent=el('input',undefined,l);consent.type='checkbox';consent.id='pricesConsent';el('span',T('Sustituir el precio que ya había revisado','Replace the price already reviewed'),l);}
  const acts=el('div',undefined,pv,'prices-decide');acts.setAttribute('role','group');acts.setAttribute('aria-label',T('Decidir','Decide'));const ok=btn(T('Confirmar','Confirm'),acts,'btn primary');ok.id='pricesConfirm';const no=btn(T('Cancelar','Cancel'),acts,'btn');no.id='pricesCancel';
  no.onclick=()=>{const keepI=state.detail;state.preview=null;state.msg=T('Cancelado: el presupuesto no ha cambiado. Sigues con la misma partida, búsqueda y referencia.','Cancelled: the budget has not changed. You are still on the same item, search and reference.');draw();if(keepI!==undefined)focusOption(keepI);};
  requestAnimationFrame(()=>acts.scrollIntoView({block:'nearest'}));
  ok.onclick=async()=>{try{const before=Cat.revisionTag(state.budget),out=Cat.apply(state.budget,p,{confirmed:true,replaceReviewed:!!consent?.checked,decidedAt:new Date().toISOString()});commit(out.budget);
    await record({itemId:p.itemId,description:item(p.itemId).description,as:p.as,before:{unitPrice:p.before.unitPrice},after:{unitPrice:p.after.unitPrice},code:p.quote?.code||null,source:p.quote?.source?.label||null,revBefore:before,revAfter:Cat.revisionTag(state.budget)},p.as==='price'?'Precio aplicado':'Referencia guardada');
    const done=item(p.itemId);state.saved={as:p.as,description:done?.description||'',unitPrice:p.after.unitPrice,unit:p.quote?.unit||done?.quantity.unit||'',subtotal:p.after.subtotalNet,source:p.quote?.source?nice(p.quote.source.label):''};
    state.preview=null;state.quotes=[];state.detail=undefined;state.msg=T('Cambio aplicado y guardado en el presupuesto del proyecto. La versión anterior queda en el historial.','Change applied and saved in the project’s budget. The previous version stays in the history.');draw();dialog.querySelector('#pricesSaved')?.scrollIntoView({block:'nearest'});}
   catch(err){state.err=/explicit consent/.test(err.message)?T('Marca la casilla para sustituir un precio revisado.','Tick the box to replace a reviewed price.'):/changed since/.test(err.message)?T('El presupuesto cambió mientras tanto: prepara de nuevo la decisión.','The budget changed in the meantime: prepare the decision again.'):err.message;draw();}};
 }
 function updates(parent){
  const p=state.proposal,box=el('section',undefined,parent);box.id='pricesUpdates';el('h3',T(`Actualización de edición: ${p.newEdition}`,`Edition update: ${p.newEdition}`),box);
  el('p',Cat.STATES['update-available'].detail,box,'cx-banner');
  if(!p.rows.length){el('p',T('Ninguna partida del presupuesto usa precios de esta fuente.','No budget item uses prices from this source.'),box);return;}
  const ROW={'price-changed':[T('Precio distinto','Different price'),'info'],unchanged:[T('Sin cambios','No changes'),'ok'],'unit-incompatible':[T('Unidad cambiada: no aplicable','Unit changed: not applicable'),'bad'],'missing-in-new':[T('No existe en la edición nueva','Not in the new edition'),'warn'],'no-price':[T('Sin precio en la edición nueva','No price in the new edition'),'warn']};
  const t=el('table',undefined,el('div',undefined,box,'cx-scroll'),'cx-table'),tb=el('tbody',undefined,t);
  for(const r of p.rows){const tr=el('tr',undefined,tb),c=el('td',undefined,tr),cb=el('input',undefined,c);cb.type='checkbox';cb.dataset.accept=r.itemId;cb.disabled=!(r.applicable&&r.state==='price-changed');cb.setAttribute('aria-label',T('Aceptar ','Accept ')+(item(r.itemId)?.description||r.itemId));
   el('td',item(r.itemId)?.description||r.itemId,tr);el('td',r.code,tr);el('td',eur(r.oldPrice),tr,'num');el('td',eur(r.newPrice),tr,'num');chip(...(ROW[r.state]||[r.state,'']),el('td',undefined,tr));}
  const l=el('label',undefined,box,'cx-check'),conf=el('input',undefined,l);conf.type='checkbox';conf.id='pricesUpdateConfirm';el('span',T('He revisado los cambios y quiero aplicar los seleccionados','I have checked the changes and want to apply the selected ones'),l);
  const acts=el('div',undefined,box);acts.style.cssText='display:flex;gap:8px';const ok=btn(T('Aplicar seleccionados','Apply selected'),acts,'btn primary');ok.id='pricesUpdateApply';btn(T('Ahora no','Not now'),acts).onclick=()=>{state.proposal=null;draw();};
  ok.onclick=async()=>{const ids=[...box.querySelectorAll('[data-accept]:checked')].map(x=>x.dataset.accept);if(!ids.length){state.err=T('Selecciona al menos una partida.','Select at least one item.');draw();return;}if(!conf.checked){state.err=T('Confirma que has revisado los cambios.','Confirm that you have checked the changes.');draw();return;}
   try{const before=Cat.revisionTag(state.budget),out=Cat.applyEditionUpdate(state.budget,p,ids,{confirmed:true,decidedAt:new Date().toISOString()});commit(out.budget);
    await record({edition:p.newEdition,items:out.change.changes.map(c=>c.itemId),revBefore:before,revAfter:Cat.revisionTag(state.budget)},`Edición ${p.newEdition} aplicada`);state.proposal=null;state.err='';state.msg=T(`Edición ${p.newEdition} aplicada a ${out.change.changes.length} ${out.change.changes.length===1?'partida':'partidas'}.`,`Edition ${p.newEdition} applied to ${out.change.changes.length} ${out.change.changes.length===1?'item':'items'}.`);draw();}
   catch(err){state.err=/changed since/.test(err.message)?T('El presupuesto cambió: vuelve a preparar la actualización.','The budget changed: prepare the update again.'):err.message;draw();}};
 }
 // Los cambios se guardan con su etiqueta en español; aquí se muestran en el idioma elegido.
 const saved=l=>T(l,{'Precio aplicado':'Price applied','Referencia guardada':'Reference saved'}[l]||String(l).replace(/^Edición (.+) aplicada$/,'Edition $1 applied'));
 function history(body){
  const box=el('details',undefined,body);box.id='pricesHistory';box.style.marginTop='14px';const sm=el('summary',T('Historial de cambios de precio','Price change history'),box);sm.style.cssText='font-weight:700;cursor:pointer;min-height:36px';
  Ctx.snapshot().then(snap=>{const list=(snap.record?.priceHistory?.[app.project.id]||[]).slice().reverse();sm.textContent=T(`Historial de cambios de precio (${list.length})`,`Price change history (${list.length})`);
   if(!list.length){el('p',T('Todavía no hay cambios aplicados desde aquí.','No changes have been applied from here yet.'),box);return;}const ol=el('ol',undefined,box);
   for(const h of list)el('li',`${new Date(h.at).toLocaleString(T('es-ES','en-GB'),{dateStyle:'short',timeStyle:'short'})} · ${saved(h.label)}${h.description?' · '+h.description:''}${h.after?` · ${eur(h.before?.unitPrice)} → ${eur(h.after.unitPrice)}`:''} · ${h.revBefore} → ${h.revAfter}`,ol);}).catch(()=>{});
 }
 window.FloorPlanReferencePricesUI={open,get state(){return state;}};
})();
