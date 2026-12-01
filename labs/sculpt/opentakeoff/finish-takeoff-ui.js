'use strict';
(() => {
  const el=id=>document.getElementById(id);
  const dialog=el('finishDialog'), svg=el('finishMap'), download=el('finishDownload');
  const n=new Intl.NumberFormat('es-ES',{maximumFractionDigits:2});
  const ns='http://www.w3.org/2000/svg';
  let result;
  const row=(id,values)=>{
    const r=el(id).insertRow();
    for (const value of values) r.insertCell().textContent=value;
  };
  const draw=(tag,attrs,text)=>{
    const node=document.createElementNS(ns,tag);
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
    if(text)node.textContent=text;
    svg.append(node);
  };
  const length=value=>n.format(value)+' m';
  el('finishOpen').onclick=async()=>{
    dialog.showModal();
    if(result)return;
    try {
      const response=await fetch('/api/finishes');
      if(!response.ok)throw new Error('No se pudo calcular el modelo de ensayo.');
      result=await response.json();
      svg.replaceChildren();
      for (const room of result.geometry) {
        draw('polygon',{points:room.ring.map(p=>p.join(',')).join(' '),
          fill:room.material==='Madera'?'#f3d9b8':'#d7e9ef',stroke:'#324755','stroke-width':'.035'});
        const [x,y]=room.ring[0];
        draw('text',{x:x+.25,y:y+.5,'font-size':'.28',fill:'#172d32'},room.name+' · '+room.material);
      }
      for (const room of result.rooms) for (const coords of room.segments) draw('polyline',{
        points:coords.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#964918','stroke-width':'.12','stroke-linecap':'round',
      });
      for (const joint of result.joints) for (const coords of joint.segments) draw('polyline',{
        points:coords.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#075b64','stroke-width':'.07','stroke-dasharray':'.13 .09',
      });
      for(const r of result.rooms)row('finishSkirting',[r.name,length(r.gross),length(r.deducted),length(r.net)]);
      for(const j of result.joints)row('finishJoints',[j.rooms.join(' / '),j.materials.join(' / '),length(j.length)]);
      for(const r of result.recipes)row('finishRecipes',[r.name,n.format(r.baseArea)+' m²',
        n.format(r.rate)+' '+r.unit+'/m²',n.format(r.waste)+' %',n.format(r.required)+' '+r.unit,
        r.packages+' × '+n.format(r.package)+' '+r.unit,n.format(r.purchased)+' '+r.unit]);
      el('finishTotal').textContent=length(result.skirtingTotal)+' de rodapié neto · '+length(result.jointTotal)+' de juntas';
      download.disabled=false;
    } catch (error) {el('finishTotal').textContent=error.message;}
  };
  download.onclick=()=>{
    if(!result)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download='acabados-modelo-sintetico.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),4000);
  };
})();
