'use strict';

function setupPdfLayers(active) {
  const el=id=>document.getElementById(id);
  const dialog=el('layersDialog'),list=el('layersList'),stage=el('layersCanvas'),status=el('layersStatus');
  let sequence=0, renderSequence=0, task, page, config;
  async function draw() {
    const ticket=++renderSequence, lifecycle=sequence, source=page, cfg=config;
    const canvas=document.createElement('canvas'),vp=source.getViewport({scale:1.5});
    canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
    await source.render({canvasContext:canvas.getContext('2d'),viewport:vp,optionalContentConfigPromise:Promise.resolve(cfg)}).promise;
    if(ticket!==renderSequence||lifecycle!==sequence||!dialog.open)return;
    stage.width=canvas.width;stage.height=canvas.height;stage.getContext('2d').drawImage(canvas,0,0);
    stage.dataset.rendered=String(ticket);
  }
  el('layersOpen').onclick=async()=>{
    const sheet=active(), ticket=++sequence;
    dialog.showModal();
    list.replaceChildren();stage.hidden=true;status.textContent='Leyendo las capas del PDF…';
    try {
      const loaded=await openVerifiedSheet(sheet);
      if(ticket!==sequence||!dialog.open){await loaded.destroy();return;}
      task=loaded;
      const doc=await task.promise;
      const opened=await doc.getPage(sheet.page), optional=await doc.getOptionalContentConfig({intent:'display'});
      if(ticket!==sequence||!dialog.open)return;
      page=opened;config=optional;
      const ids=entries=>(entries||[]).flatMap(entry=>typeof entry==='string'?[entry]:ids(entry?.order));
      const groups=[...new Set(ids(config.getOrder()))].map(id=>[id,config.getGroup(id)]).filter(([,group])=>group);
      if(!groups.length){status.textContent='El PDF no contiene capas de visualización.';return;}
      status.textContent=sheet.id+' · '+sheet.revision+' · '+groups.length+' capas de visualización';
      for (const [id,group] of groups) {
        const label=document.createElement('label'),check=document.createElement('input');
        check.type='checkbox';check.checked=group.visible;
        check.onchange=()=>{
          config.setVisibility(id,check.checked);
          draw().catch(error=>{if(ticket===sequence&&dialog.open)status.textContent=error.message;});
        };
        label.append(check,' '+group.name);list.append(label);
      }
      await draw();if(ticket===sequence&&dialog.open)stage.hidden=false;
    }catch(error){if(ticket===sequence&&dialog.open)status.textContent=error.message;}
  };
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    sequence++;
    task?.destroy().catch(()=>{});task=page=config=null;
  });
}
