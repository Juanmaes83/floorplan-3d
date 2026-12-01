'use strict';

function setupSymbolProbe({sheet, canStart, message, drawing, useDraft, redraw, onStart}) {
  const el=id=>document.getElementById(id);
  const open=el('symbolStart'), add=el('symbolUse'), items=el('symbolCandidates'), info=el('symbolStatus');
  let expectSample=false,result=null,chosen=new Set(),request=0,waiting=false;
  function reset() {
    request++;expectSample=false;result=null;chosen.clear();waiting=false;info.textContent='';
  }
  open.onclick=()=>{
    if(!canStart())return;
    onStart();
    reset();expectSample=true;info.textContent='Pulsa el símbolo de muestra dentro de la planta.';
    el('sheet').scrollIntoView({block:'nearest'});redraw();
  };
  el('symbolCancel').onclick=()=>{reset();redraw();};
  add.onclick=()=>{
    if(!result||!chosen.size||!canStart())return;
    const points=result.candidates.filter((_,i)=>chosen.has(i)).map(hit=>hit.point);
    reset();
    useDraft(points);
    message('Selección en borrador. Revisa los puntos y guarda la medición para continuar.');
  };
  function render(busy) {
    el('symbolsCard').hidden=sheet().key!=='symbols';
    const ready=canStart()&&!busy&&!waiting;
    open.disabled=!ready;
    add.disabled=!ready||!chosen.size;
    el('symbolCancel').hidden=!expectSample&&!result&&!waiting;
    if(!result){items.replaceChildren();return;}
    if(!items.children.length)result.candidates.forEach((hit,i)=>{
      const li=document.createElement('li'),label=document.createElement('label'),check=document.createElement('input');
      check.type='checkbox';check.checked=chosen.has(i);
      check.onchange=()=>{if(check.checked)chosen.add(i);else chosen.delete(i);redraw();};
      label.append(check, ' ' + (i+1) + ' · ' + hit.point.join(', ') + ' pt');li.append(label);items.append(li);
    });
    const ns='http://www.w3.org/2000/svg';
    result.candidates.forEach((hit,i)=>{
      const [x,y]=hit.point,color=chosen.has(i)?'#137c61':'#a85323';
      const c=document.createElementNS(ns,'circle'),label=document.createElementNS(ns,'text');
      for(const [key,value] of Object.entries({cx:x,cy:y,r:hit.radius+4,fill:'none',stroke:color,'stroke-width':2,'data-candidate':''}))
        c.setAttribute(key,value);
      for(const [key,value] of Object.entries({x:x+12,y:y-8,fill:color,'font-size':14,'font-weight':700}))
        label.setAttribute(key,value);
      label.textContent=String(i+1);drawing.append(c,label);
    });
  }
  async function find(sample) {
    const current=sheet(),ticket=++request;
    expectSample=false;waiting=true;result=null;chosen.clear();redraw();
    try {
      const response=await fetch('/api/symbols',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({plan:current.key,sourceSha256:current.sourceSha256,sample})});
      const data=await response.json();
      if(ticket!==request)return;
      if(!response.ok)throw Error(data.error);
      result=data;
      info.textContent=data.candidates.length+' candidatos en planta · '+data.outsideScope+' fuera del área de recuento. Selecciona solo los válidos.';
    }catch(error){if(ticket===request)info.textContent=error.message;}
    finally{if(ticket===request){waiting=false;redraw();}}
  }
  return {reset,render,pick(sample){
    if(waiting)return true;
    if(!expectSample)return false;
    find(sample);
    return true;
  }};
}
