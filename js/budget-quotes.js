// Local requests only. A quote never changes a price or triggers a send.
window.RubikBudgetQuotes=function({app,refs,budget,dialog,tx,el,btn,download,guard,units,status}){
 const root=el('details',undefined,dialog,'budget-quotes');
 el('summary',tx('Proveedores y ofertas','Suppliers and quotations','供应商与报价'),root);
 const studio=window.RubikCatalogUI?.studioId,entry=app.entryId;
 const key='rubik-rfq-v1:'+JSON.stringify([studio,entry,app.project.id]);
 const read=()=>app.storage.getItem(key);
 let raw,records;
 try{
  raw=read();records=raw===null?[]:JSON.parse(raw);
  const text=v=>typeof v==='string'&&v.trim().length>0;
  const termsOk=t=>t===undefined||(t&&Number.isInteger(t.tax)&&t.tax>=0&&t.tax<=10000&&
   Number.isInteger(t.days)&&t.days>=0&&t.days<=36500&&typeof t.exclusions==='string'&&t.exclusions.length<=500);
  const valid=r=>termsOk(r?.terms)&&text(r?.id)&&text(r.currency)&&text(r.supplier?.code)&&text(r.supplier.name)&&text(r.supplier.email)&&
   Array.isArray(r.lines)&&r.lines.length>0&&new Set(r.lines.map(l=>l?.id)).size===r.lines.length&&
   r.lines.every(l=>text(l?.id)&&text(l.name)&&text(l.unit)&&Number.isFinite(l.qty)&&l.qty>0&&['estimated','measured'].includes(l.state))&&
   (r.prices===undefined||(Array.isArray(r.prices)&&r.prices.length===r.lines.length&&
    r.prices.every(n=>Number.isSafeInteger(n)&&n>=0)&&Number.isSafeInteger(r.prices.reduce((v,n,i)=>v+Math.round(n*r.lines[i].qty),0))));
  if(!Array.isArray(records)||!records.every(valid)||new Set(records.map(r=>r.id)).size!==records.length)throw Error();
 }catch{el('p',tx('No se puede leer el archivo de ofertas.','Cannot read the quotation archive.','无法读取报价。'),root);return}
 const note=el('p',tx('Solo en este navegador. Precios netos sin impuestos ni merma.','Local only. Net prices before tax and waste.','仅本机。未含税及损耗。'),root);
 note.setAttribute('role','status');
 const eligible=budget.items.filter(i=>i.quantity.complete&&i.quantity.value>0&&['estimated','measured'].includes(i.quantity.status));
 const amount=value=>value.toLocaleString(document.documentElement.lang||'es',{maximumSignificantDigits:12,useGrouping:false});
 const lines=eligible.map(i=>{
  const row=refs.get(i.priceSource?.label),a=row?.p.commercial;
  const product=a&&a.unit===({unit:'ud',m:'ml'}[i.quantity.unit]||i.quantity.unit)&&a.currency===budget.currency&&a.netUnitPrice===i.unitPrice&&a.verifiedAt===i.priceSource?.asOf?
   [row.catalog,row.revision,row.p.sku,row.p.productId,row.p.variantId].filter(Boolean).join(' · '):null;
  return {id:i.id,name:i.description,qty:i.quantity.value,unit:i.quantity.unit,state:i.quantity.status,product};
 });
 const same=(a,b)=>['id','qty','unit','state','product'].every(k=>(a[k]??null)===(b[k]??null)); // the name changes with the language
 const current=r=>r.currency===budget.currency&&r.lines.every(l=>lines.some(x=>same(x,l)));
 const inputs=el('div',undefined,root,'rfq-fields');
 function field(label,name,type='text'){
  const n=el('input',undefined,el('label',label,inputs));n.type=type;n.name=name;n.maxLength=100;return n;
 }
 const code=field(tx('Código de proveedor','Supplier ID','供应商代码'),'supplierId');
 const name=field(tx('Empresa','Company','公司'),'company');
 const contact=field(tx('Correo de contacto','Contact email','联系邮箱'),'email','email');
 code.onchange=()=>{
  const existing=records.find(r=>r.supplier.code===code.value.trim().toUpperCase());
  if(existing){name.value=existing.supplier.name;contact.value=existing.supplier.email;}
 };
 const list=el('fieldset',undefined,root);
 el('legend',tx('Partidas a solicitar','Requested items','询价项目'),list);
 const choices=lines.map(l=>{
  const label=el('label',undefined,list),box=el('input',undefined,label);
  box.type='checkbox';box.value=l.id;label.className='pre-choice';label.title=amount(l.qty)+' '+(units[l.unit]||l.unit);
  el('span',[l.name,l.product].filter(Boolean).join(' · ')+' · '+l.qty.toLocaleString(document.documentElement.lang||'es',{maximumFractionDigits:2,...(l.qty<.01?{maximumSignificantDigits:2}:{})})+' '+(units[l.unit]||l.unit)+' · '+status[l.state],label);
  return box;
 });
 const selected=el('p',undefined,root,'pre-count');
 const count=()=>selected.textContent=choices.filter(b=>b.checked).length+' / '+choices.length+' '+tx('partidas seleccionadas','items selected','项已选');
 list.addEventListener('change',count);count();
 const create=btn(tx('Crear solicitud agrupada','Create consolidated request','合并询价'),root);
 const history=el('div',undefined,root);
 const warn=()=>note.textContent=tx('No se guardó. Reabre el presupuesto y revisa los datos.','Not saved. Reopen the budget and review the data.','未保存，请重新检查。');
 function safe(){return guard()&&entry===app.entryId&&studio===window.RubikCatalogUI?.studioId&&raw===read()}
 function commit(next){
  try{
   if(!safe())throw Error();
   const data=JSON.stringify(next);app.storage.setItem(key,data);
   raw=data;records=next;render();
   note.textContent=tx('Guardado en este navegador.','Saved in this browser.','已保存在浏览器中。');
  }catch{warn()}
 }
 create.onclick=()=>{
  const supplier={code:code.value.trim().toUpperCase(),name:name.value.trim(),email:contact.value.trim()};
  const chosen=lines.filter((l,i)=>choices[i].checked).sort((a,b)=>a.id.localeCompare(b.id));
  const existing=records.find(r=>r.supplier.code===supplier.code);
  if(!supplier.name||!supplier.code||!supplier.email||!contact.checkValidity()||!chosen.length||new Set(chosen.map(l=>l.id)).size!==chosen.length||
    existing&&!same(existing.supplier,supplier)){
   note.textContent=tx('Comprueba código, empresa, correo y partidas. Cada código identifica un único proveedor.','Check ID, company, email and items. Each ID identifies one supplier.','请检查供应商及项目。');return;
  }
  if(records.some(r=>r.supplier.code===supplier.code&&same(r.lines,chosen)&&r.currency===budget.currency)){
   note.textContent=tx('Esta solicitud ya existe.','Request already exists.','询价已存在。');return;
  }
  commit([...records,{id:crypto.randomUUID(),supplier,lines:chosen,currency:budget.currency,at:new Date().toISOString()}]);
 };
 function render(){
  history.replaceChildren();
  const groups=new Map();
  for(const r of records){
   const group=JSON.stringify([r.currency,r.lines]);
   if(!groups.has(group))groups.set(group,[]);
   groups.get(group).push(r);
  }
  for(const rows of groups.values()){
   const section=el('section',undefined,history);
   const desc=rows[0].lines.map(l=>[l.name,l.product,amount(l.qty),units[l.unit]||l.unit,status[l.state]].filter(Boolean).join(' · '));
   el('h4',desc.join(' / '),section);
   if(!current(rows[0])){el('p',tx('Medición anterior. Crea una nueva solicitud.','Previous quantities. Create a new request.','旧数量，请重新询价。'),section);continue;}
   const cents=r=>r.prices?.reduce((sum,p,i)=>sum+Math.round(p*r.lines[i].qty),0);
   const money=n=>(n/100).toLocaleString(document.documentElement.lang||'es',{minimumFractionDigits:2,maximumFractionDigits:2})+' '+budget.currency;
   const quoted=rows.filter(r=>r.prices);
   const totals=quoted.map(cents);
   const gross=r=>cents(r)+Math.round(cents(r)*r.terms.tax/10000);
   const comparable=quoted.length>1&&quoted.every(r=>r.terms&&r.terms.exclusions===quoted[0].terms.exclusions);
   if(quoted.length>1&&!comparable)el('p',tx('Condiciones incompletas o exclusiones distintas. Revisa el alcance antes de comparar.','Terms missing or exclusions differ. Review scope before comparing.','条件不完整或排除条款不同。'),section);
   const fastest=comparable?Math.min(...quoted.map(r=>r.terms.days)):null;
   if(comparable)el('p',tx('Orden por total con impuestos. Diferencias respecto al menor importe y al plazo más corto.','Sorted by total including tax. Differences from lowest price and shortest lead time.','按含税总额排序。差值相对于最低价和最短工期。'),section,'pre-count');
   const lowest=comparable?Math.min(...quoted.map(gross)):null;
   const min=Math.min(...totals);
   if(comparable)el('p',tx('Total neto y diferencia respecto al menor importe.','Net total and difference from the lowest total.','净总额与最低价差。'),section);
   for(const r of rows.sort((a,b)=>comparable?(a.prices?gross(a):Infinity)-(b.prices?gross(b):Infinity):0)){
    const card=el('div',undefined,section,'rfq-card');
    const title=[r.supplier.code,r.supplier.name,r.supplier.email].join(' · ');
    el('strong',title,card);
    const exportBtn=btn(tx('Descargar solicitud','Download request','下载询价'),card);
    exportBtn.onclick=()=>{
     try{
      if(!safe())throw Error();
      const text=[tx('Solicitud de oferta','Request for quotation','询价'),r.id,r.at,title,...desc,
       tx('Indicar precios unitarios netos, instalación incluida, sin merma ni impuestos.','Quote net unit rates with installation, excluding waste and taxes.','单价含安装，不含损耗和税。'),r.currency].join('\n');
      download(new Blob([text],{type:'text/plain;charset=utf-8'}),'rubik-'+r.id+'.txt');
     }catch{warn()}
    };
    const fields=desc.map((d,i)=>{
     const n=el('input',undefined,el('label',d+' · '+tx('Precio unitario','Unit rate','单价')+' ('+r.currency+')',card));n.type='number';n.min='0';n.step='0.01';n.required=true;
     if(r.prices)n.value=String(r.prices[i]/100);
     return n;
    });
    const terms=el('details',undefined,card);
    el('summary',tx('Impuestos, plazo y exclusiones','Tax, lead time and exclusions','税费、工期和排除条款'),terms);
    const input=(key,label,type,value)=>{
     const n=el('input',undefined,el('label',label,terms));n.name=key;n.type=type;n.value=value??'';return n;
    };
    const tax=input('tax',tx('Impuesto (%)','Tax (%)','税率 (%)'),'number',r.terms?r.terms.tax/100:null);
    tax.min='0';tax.max='100';tax.step='0.01';
    const days=input('days',tx('Días naturales desde el pedido','Calendar days from order','下单后自然日'),'number',r.terms?.days);
    days.min='0';days.max='36500';days.step='1';
    const exclusions=input('exclusions',tx('Exclusiones declaradas','Declared exclusions','排除条款'),'text',r.terms?.exclusions);
    exclusions.maxLength=500;
    const none=el('input',undefined,el('label',tx('Sin exclusiones','No exclusions','无排除条款'),terms));
    none.type='checkbox';none.name='none';none.checked=r.terms?.exclusions==='';
    none.onchange=()=>{exclusions.disabled=none.checked};none.onchange();
    const save=btn(tx('Guardar oferta','Save quotation','保存报价'),card);
    save.onclick=()=>{
     const prices=fields.map(n=>Math.round(n.valueAsNumber*100));
     if(fields.some(n=>!n.reportValidity())||!Number.isSafeInteger(cents({...r,prices})))return;
     let quoteTerms;
     if(r.terms||tax.value||days.value||none.checked||exclusions.value.trim()||tax.validity.badInput||days.validity.badInput){
      terms.open=true;tax.required=days.required=true;exclusions.required=!none.checked;
      if(!tax.reportValidity()||!days.reportValidity()||!exclusions.reportValidity()||(!none.checked&&!exclusions.value.trim()))return;
      quoteTerms={tax:Math.round(tax.valueAsNumber*100),days:days.valueAsNumber,exclusions:none.checked?'':exclusions.value.trim()};
      if(!Number.isSafeInteger(gross({...r,prices,terms:quoteTerms})))return;
     }
     commit(records.map(x=>x===r?{...x,prices,terms:quoteTerms,quotedAt:new Date().toISOString()}:x));
    };
    if(r.prices)el('output',money(cents(r))+(comparable?' · Δ '+money(cents(r)-min):''),card);
    if(r.prices&&r.terms){
     const taxValue=gross(r)-cents(r);
     const summary=el('div',undefined,card,'rfq-total');
     el('div',tx('Impuestos','Tax','税费')+' · '+money(taxValue),summary);
     el('strong',tx('Total','Total','合计')+' · '+money(gross(r))+(comparable?' · Δ '+money(gross(r)-lowest):''),summary);
     el('div',r.terms.days+tx(' días',' days',' 天')+(comparable?' · Δ '+(r.terms.days-fastest):''),summary);
     el('div',r.terms.exclusions||tx('Sin exclusiones','No exclusions','无排除条款'),summary);
    }
   }
  }
 }
 render();
};
