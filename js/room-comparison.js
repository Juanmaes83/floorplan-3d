window.mountRoom360=function(parent){
  const app=window.FloorPlanApp;
  const es=document.documentElement.lang!=='en';
  const text=(a,b)=>es?a:b;
  const panel=document.createElement('details');
  panel.style.cssText='max-width:100%;width:100%;padding:10px 0';
  parent.append(panel);
  const el=(tag,content,target=panel)=>{
    const node=document.createElement(tag);node.textContent=content;target.append(node);return node;
  };
  el('summary',text('Comparar dos suelos de mi proyecto · 360°','Compare two floors in my project · 360°')).style.cursor='pointer';
  let built=false;
  panel.ontoggle=()=>{
    if(!panel.open||built)return;
    const api=window.View3D;if(!api)return;
    built=true;
    const {rooms,materials}=api.options360();
    function select(label,values){
      const wrap=el('label',label);wrap.style.display='block';
      const box=el('select','',wrap);box.style.cssText='width:100%;min-height:44px;margin:4px 0 8px';
      for(const [id,title] of values)box.add(new Option(title,id));
      return box;
    }
    const room=select(text('Estancia','Room'),rooms);
    const a=select(text('Suelo A','Floor A'),materials),b=select(text('Suelo B','Floor B'),materials);
    room.onchange=()=>{
      const current=app.project.rooms.find(r=>r.id===room.value)?.floorMaterialId;
      if(materials.some(([id])=>id===current))a.value=current;
      b.value=materials.find(([id])=>id==='mat_walnut'&&id!==a.value)?.[0]||materials.find(([id])=>id!==a.value)?.[0]||'';
    };room.onchange();
    const button=el('button',text('Generar vistas 360°','Generate 360° views'));
    button.className='btn primary';button.type='button';button.disabled=!room.value||materials.length<2;
    const msg=el('p',text('Vista orientativa de la planta activa. Se conserva el proyecto.','Illustrative view of the active level. Your project stays unchanged.'));
    msg.role='status';
    button.onclick=async()=>{
      button.disabled=true;
      msg.textContent=text('Preparando la escena 3D…','Preparing the scene…');
      try{
        const data=await api.compareRoom360(room.value,[a.value,b.value]);
        const modal=document.createElement('dialog');
        modal.setAttribute('data-assistant-inline','');
        modal.style.cssText='display:flex;flex-direction:column;padding:0;border:0;width:96vw;height:92dvh;background:#102829;color:white';
        const close=el('button',text('Volver al proyecto','Back to project'),modal);
        close.className='btn';close.type='button';close.onclick=()=>modal.close();
        const frame=el('iframe','',modal);
        frame.style.cssText='width:100%;flex:1;min-height:0;border:0';
        frame.title=data.title;
        frame.src='salon360/index.html?proyecto';
        const ready=e=>{
          if(e.origin!==location.origin||e.source!==frame.contentWindow||e.data!=='pair-ready')return;
          frame.contentWindow.postMessage({type:'pair',data},location.origin);
          window.removeEventListener('message',ready);
        };
        window.addEventListener('message',ready);
        modal.onclose=()=>{window.removeEventListener('message',ready);modal.remove();button.focus()};
        document.body.append(modal);modal.showModal();msg.textContent=data.title;
      }catch(e){msg.textContent=e.message}
      finally{button.disabled=false}
    };
  };
};
