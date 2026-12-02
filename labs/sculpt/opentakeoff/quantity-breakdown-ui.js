'use strict';

function setupQuantityBreakdown({sheet, sheetList, savedReport, measures, assign, jsonDownload}) {
  const el=id=>document.getElementById(id);
  const dialog=el('quantityBreakdown'), kinds={area:'Superficie',line:'Longitud',count:'Recuento'};
  const units={m2:'m²',m:'m',unit:'ud'}, number=new Intl.NumberFormat('es-ES',{maximumFractionDigits:3});
  let summary;
  const qty=(n,unit)=>number.format(n)+' '+units[unit];
  const row=(id,values)=>{
    const r=el(id).insertRow();for(const value of values)r.insertCell().textContent=value;
  };
  el('breakdownOpen').onclick=()=>{
    const current=sheet();
    const rows=[],sheets=[],totals=new Map(),groups=new Map();
    for (const candidate of sheetList().filter(s=>s.document===current.document&&s.revision===current.revision)) {
      const applied=candidate.measurable?savedReport(candidate):null;
      const match=applied?.sourceSha256===candidate.sourceSha256&&applied.plan===candidate.key;
      const status=!candidate.measurable?'excluded':match&&applied.traces.length?'applied':'unmeasured';
      sheets.push({sheet:candidate.id,page:candidate.page,status,sha256:candidate.sourceSha256});
      if(status!=='applied')continue;
      for (const trace of applied.traces) {
        const {id,kind,unit,value,scope}=trace;
        rows.push({id,kind,unit,value,scope:scope||null,sheet:candidate.id,page:candidate.page,sha256:candidate.sourceSha256});
        totals.set(unit,(totals.get(unit)||0)+Math.round(value*1000));
        const key=JSON.stringify([candidate.id,scope||null,unit]);
        const group=groups.get(key)||{sheet:candidate.id,scope:scope||null,unit,value:0,traces:[]};
        group.value+=Math.round(value*1000);group.traces.push(id);groups.set(key,group);
      }
    }
    summary={document:current.document,revision:current.revision,sheets,traces:rows,
      groups:Array.from(groups.values(),group=>({...group,value:group.value/1000})),
      totals:Array.from(totals,([unit,number])=>({unit,value:number/1000}))};
    for(const id of ['breakdownSheets','breakdownRows','breakdownGroups'])el(id).replaceChildren();
    const labels={applied:'Con mediciones aplicadas',unmeasured:'Sin medición aplicada',excluded:'Excluida del cómputo'};
    for(const source of sheets)row('breakdownSheets',[source.sheet,source.page,labels[source.status]]);
    for(const trace of rows)row('breakdownRows',[trace.sheet,trace.scope||'Sin estancia asignada',
      kinds[trace.kind],trace.id,qty(trace.value,trace.unit)]);
    for(const group of summary.groups)row('breakdownGroups',[group.sheet,group.scope||'Sin estancia asignada',qty(group.value,group.unit)]);
    el('breakdownStatus').textContent=current.revision+' · '+(summary.totals.length?
      summary.totals.map(({value,unit})=>qty(value,unit)).join(' · '):'Sin cantidades aplicadas en esta revisión');
    dialog.showModal();
  };
  el('breakdownExport').onclick=()=>jsonDownload(summary,'desglose-'+summary.revision.toLowerCase()+'.json');
  return busy=>{
    const list=el('breakdownAssignments');list.replaceChildren();
    for(const [index,trace] of measures().entries()){
      const li=document.createElement('li'),label=document.createElement('label'),input=document.createElement('input');
      label.textContent=trace.id+' · '+kinds[trace.kind]+' ';
      input.type='text';input.maxLength=80;input.placeholder='Estancia indicada por el profesional';input.value=trace.scope||'';
      input.disabled=busy;label.append(input);li.append(label);
      const save=document.createElement('button');save.type='button';save.textContent='Guardar estancia';save.disabled=busy;
      save.onclick=()=>assign(index,input.value.trim());
      li.append(save);list.append(li);
    }
  };
}
