'use strict';
(() => {
  const el=id=>document.getElementById(id);
  const dialog=el('stitchDialog'), a=el('stitchLeft'),b=el('stitchRight'),composite=el('stitchResult');
  const note=el('stitchStatus'),accept=el('stitchAccept'),save=el('stitchSave'),blend=el('stitchBlend'),saveImage=el('stitchImage');
  const ns='http://www.w3.org/2000/svg', n=new Intl.NumberFormat('es-ES',{maximumFractionDigits:2});
  let sources, left=[],right=[], solution, accepted=false, bounds;
  const next=()=>left.length===right.length?'left':'right';
  function svg(parent,tag,attributes,text) {
    const node=document.createElementNS(ns,tag);
    for(const [key,value] of Object.entries(attributes))node.setAttribute(key,value);
    if(text)node.textContent=text;
    parent.append(node);return node;
  }
  const photo=(root,file,opts={})=>svg(root,'image',{href:file.url,width:file.width,height:file.height,...opts});
  function drawPanel(root,file,points,active) {
    root.replaceChildren();root.setAttribute('viewBox','0 0 '+file.width+' '+file.height);
    root.dataset.active=String(active);
    photo(root,file);
    points.forEach(([x,y],i)=>{
      svg(root,'circle',{cx:x,cy:y,r:8,fill:'#147c70',stroke:'white','stroke-width':2});
      svg(root,'text',{x:x+12,y:y-8,fill:'#104450','font-size':23,'font-weight':700},String(i+1));
    });
  }
  function render() {
    drawPanel(a,sources.left,left,next()==='left'&&left.length<3);
    drawPanel(b,sources.right,right,next()==='right'&&right.length<3);
    accept.disabled=!solution?.valid||accepted;
    save.disabled=saveImage.disabled=!accepted;
    el('stitchPreview').hidden=!solution?.valid;
    if(!solution?.valid)return;
    const [p,q,r,s,u,v]=solution.matrix;
    const w=sources.right.width,h=sources.right.height;
    const corners=[[0,0],[w,0],[w,h],[0,h]].map(([x,y])=>[p*x+r*y+u,q*x+s*y+v]);
    const x=Math.min(0,...corners.map(p=>p[0])),y=Math.min(0,...corners.map(p=>p[1]));
    const maxX=Math.max(sources.left.width,...corners.map(p=>p[0])),maxY=Math.max(sources.left.height,...corners.map(p=>p[1]));
    bounds=[x,y,maxX-x,maxY-y];
    composite.replaceChildren();
    composite.setAttribute('viewBox',bounds.join(' '));
    photo(composite,sources.left);
    photo(composite,sources.right,{transform:'matrix('+solution.matrix.join(' ')+')',opacity:blend.value/100});
  }
  function reset() {
    left=[];right=[];solution=null;accepted=false;
    note.textContent='Marca un punto común en el recorte A y luego su pareja en B.';
    render();
  }
  el('stitchOpen').onclick=async()=>{
    dialog.showModal();
    try {
      if(!sources){
        const response=await fetch('/api/stitch-sources');
        if(!response.ok)throw Error('No se pudieron leer los recortes de ensayo.');
        sources=await response.json();
      }
      if(dialog.open)reset();
    }catch(error){note.textContent=error.message;}
  };
  el('stitchReset').onclick=()=>{if(sources)reset();};
  blend.oninput=()=>render();
  accept.onclick=()=>{
    if(!solution?.valid)return;
    accepted=true;note.textContent='Registro confirmado · error de control '+n.format(solution.residualPx)+' px.';render();
  };
  function download(blob,file) {
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');link.href=url;link.download=file;link.click();
    setTimeout(()=>URL.revokeObjectURL(url),4000);
  }
  save.onclick=()=>{
    if(!accepted)return;
    const record={source:sources.source,left:sources.left,right:sources.right,...solution,accepted:true,overlap:'reference-first'};
    download(new Blob([JSON.stringify(record,null,2)],{type:'application/json'}),'registro-recortes.json');
  };
  saveImage.onclick=async()=>{
    if(!accepted)return;
    const selected=solution,[x,y,w,h]=bounds;
    try {
      const inputs=await Promise.all([sources.left,sources.right].map(async file=>{
        const image=new Image();image.src=file.url;await image.decode();return image;
      }));
      if(!accepted||selected!==solution||!dialog.open)return;
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      canvas.width=Math.ceil(w);canvas.height=Math.ceil(h);
      ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.translate(-x,-y);
      ctx.save();ctx.transform(...selected.matrix);ctx.drawImage(inputs[1],0,0);ctx.restore();
      ctx.drawImage(inputs[0],0,0);
      canvas.toBlob(blob=>{if(blob&&accepted&&selected===solution&&dialog.open)download(blob,'recortes-registrados.png');},'image/png');
    }catch{note.textContent='No se pudo exportar la vista unida.';}
  };
  function pick(side,root,file,event) {
    if(next()!==side||right.length===3)return;
    const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(root.getScreenCTM().inverse());
    if(point.x<0||point.y<0||point.x>file.width||point.y>file.height)return;
    (side==='left'?left:right).push([point.x,point.y]);
    if(right.length===3){
      try {
        solution=LabStitch.align(left,right);
        note.textContent=solution.valid?'Error de control '+n.format(solution.residualPx)+' px. Superpone los recortes y confirma.'
          :'El punto de control discrepa '+n.format(solution.residualPx)+' px. Repite el registro.';
      }catch(error){note.textContent=error.message;}
    }else note.textContent=next()==='right'?'Marca el mismo punto en B.':'Marca el siguiente punto común en A.';
    render();
  }
  a.onclick=event=>{if(sources)pick('left',a,sources.left,event);};
  b.onclick=event=>{if(sources)pick('right',b,sources.right,event);};
})();
