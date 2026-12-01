'use strict';

function setupReviewMarks({getState, sheet, commit, act, redraw, message, drawing, onStart}) {
  const el = id => document.getElementById(id);
  const type = el('markType'), text = el('markText'), target = el('markTarget'), add = el('markAdd');
  const kindNames = {note:'Nota', dimension:'Cota de comprobación', clarification:'Aclaración'};
  const ns = 'http://www.w3.org/2000/svg';
  let anchor = [], enabled = false, focusMark = null;
  const identity = trace => JSON.stringify([trace.kind,trace.points,trace.holes]);
  const traces = () => getState().report?.traces || [];
  const liveTarget = mark => !mark.target || traces().some(trace=>identity(trace)===mark.target);
  const pending = () => getState().marks.some(mark=>mark.kind==='clarification' && mark.target && liveTarget(mark) && !mark.resolved);
  const shared = () => {
    const applied = getState().appliedReport;
    return applied ? getState().marks.filter(mark=>mark.share && mark.resolved
      && (!mark.target || applied.traces.some(trace=>identity(trace)===mark.target))) : [];
  };
  const metres = mark => mark.kind==='dimension' ? ' · ' + new Intl.NumberFormat('es-ES',{maximumFractionDigits:3})
    .format(mark.metres) + ' m' : '';
  function draw(kind, coords, label, active = false) {
    const append = (tag, attrs, value) => {
      const node = document.createElementNS(ns,tag);
      for (const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
      if(value) node.textContent=value;
      drawing.append(node);
    };
    const color = kind==='clarification'?'#9c5315':'#3e4b96';
    const [[x,y], end] = coords;
    if(end) append('line',{x1:x,y1:y,x2:end[0],y2:end[1],stroke:color,'stroke-width':2,'stroke-dasharray':'4 3'});
    append('circle',{cx:x,cy:y,r:active?8:5,fill:color,stroke:'#fff','stroke-width':2,'data-note':''});
    if(label) append('text',{x:x+9,y:y-8,fill:color,'font-size':14,'font-weight':700,stroke:'white','stroke-width':3,
      'paint-order':'stroke'},label);
  }
  function end() {
    anchor = []; enabled = false; focusMark = null; text.value='';
    el('markStatus').textContent = '';
  }
  function render(busy, canMeasure) {
    const current=getState(), list=el('markList'), selection=target.value;
    el('marksCard').hidden=!sheet().measurable;
    const choices = traces();
    target.replaceChildren(new Option('Sin partida asociada',''),...choices.map(trace=>new Option(trace.id,identity(trace))));
    target.value=choices.some(trace=>identity(trace)===selection)?selection:'';
    type.disabled=target.disabled=text.disabled=busy||!canMeasure;
    el('markStart').disabled=busy||!canMeasure;
    el('markCancel').hidden=!enabled;
    add.disabled=busy||!canMeasure||anchor.length!==(type.value==='dimension'?2:1)||(!text.value.trim()&&type.value!=='dimension');
    el('markAnnex').disabled=!shared().length;
    if(!shared().length)el('markAnnex').checked=false;
    el('markBlock').hidden=!pending();
    list.replaceChildren();
    for (const [index,mark] of current.marks.entries()) {
      draw(mark.kind,mark.points,'N'+(index+1),mark.id===focusMark);
      const li=document.createElement('li');
      const label=document.createElement('button');label.type='button';label.className='trace-link';
      label.textContent='N'+(index+1)+' · '+kindNames[mark.kind]+metres(mark)+' · '+mark.text;
      label.onclick=()=>{focusMark=mark.id; el('sheet').scrollIntoView({block:'nearest'}); redraw();};
      li.append(label);
      const status=document.createElement('span');status.textContent=mark.kind==='clarification'
        ? mark.resolved?'Resuelta':liveTarget(mark)?'Pendiente de aclaración':'La medición vinculada se retiró'
        : mark.share?'Seleccionada para anexo':'Privada';
      li.append(status);
      const edit=(title,fn)=>{
        const button=document.createElement('button');button.type='button';button.textContent=title;
        button.disabled=busy||!canMeasure;button.onclick=()=>act(async()=>{
          const next=structuredClone(getState());
          const index=next.marks.findIndex(m=>m.id===mark.id);
          if(index<0)return;
          fn(next.marks,index);
          await commit(next);message('Marcas de la hoja actualizadas.');
        });li.append(button);
      };
      if(mark.kind==='clarification' && !mark.resolved) edit('Resolver', (rows,i)=>{rows[i].resolved=true;});
      if(mark.resolved) edit(mark.share?'Quitar del anexo':'Incluir en anexo', (rows,i)=>{rows[i].share=!rows[i].share;});
      edit('Retirar marca', (rows,i)=>{rows.splice(i,1);});
      list.append(li);
    }
    if(anchor.length)draw(type.value,anchor,'',true);
  }
  el('markStart').onclick=()=>{
    onStart();
    enabled=true;anchor=[];focusMark=null;
    el('markStatus').textContent=type.value==='dimension'?'Marca dos extremos en el plano.':'Marca un punto en el plano.';
    el('sheet').scrollIntoView({block:'nearest'});redraw();
  };
  el('markCancel').onclick=()=>{end();redraw();};
  type.onchange=()=>{end();redraw();};
  text.oninput=redraw;
  add.onclick=()=>act(async()=>{
    const next=structuredClone(getState()), kind=type.value;
    const value=text.value.trim();
    if(next.marks.length>=32)throw new Error('La hoja admite hasta 32 marcas.');
    if(anchor.length!==(kind==='dimension'?2:1)||(!value&&kind!=='dimension'))throw new Error('Completa el anclaje y el texto.');
    const distance=kind==='dimension'?Math.hypot(anchor[0][0]-anchor[1][0],anchor[0][1]-anchor[1][1]):null;
    if(distance!==null && (!(distance>0)||!next.report))throw new Error('Verifica la escala y marca dos extremos distintos.');
    next.marks.push({id:crypto.randomUUID(),kind,points:anchor,text:value||'Comprobación de escala',
      target:target.value||null,resolved:kind!=='clarification',share:false,
      sourceSha256:sheet().sourceSha256,...(distance!==null?{metres:distance*next.report.metresPerPoint}:{})});
    if(kind==='clarification'&&target.value)next.approved=next.applied=false;
    await commit(next);
    end();message('Marca guardada en esta hoja y revisión.');
  });
  return {render,end,pending,shared,
    pick(point){
      if(!enabled)return false;
      const limit=type.value==='dimension'?2:1;
      if(anchor.length===limit)anchor=[];
      anchor.push(point);redraw();return true;
    }};
}
