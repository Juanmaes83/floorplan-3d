// Session-only inspection. No writes to the project, price book or assistant transcript.
(()=>{
 const imports=new Map(),layers=new Map();
 function record(format,report){
  const app=window.FloorPlanApp;
  if(!app?.project)return;
  imports.set(app.entryId,{project:app.project.id,format,report:structuredClone(report)});
 }
 function mount({app,el,btn,tx,chips,closePanel}){
  if(window.RUBIK_DELIVERY)return;
  const entry=app.entryId,id=app.project.id;
  const current=()=>app.entryId===entry&&app.project.id===id;
  const selected=()=>app.capturePresentationEntry()?.selection;
  const selectedWall=()=>{const s=selected();return s?.kind==='wall'?app.project.walls.find(w=>w.id===s.id):null;};
  function inspect(title){
   closePanel();
   const dialog=el('dialog',undefined,document.body,'mod-inspector');
   dialog.setAttribute('aria-label',title);
   const close=btn(tx('Cerrar','Close','关闭'),dialog);close.style.float='right';close.onclick=()=>dialog.close();
   dialog.onclose=()=>{dialog.remove();if(current())window.RubikAssistantUI.open();};
   el('h2',title,dialog);dialog.showModal();return dialog;
  }
  function download(root,filename,value){
   btn(tx('Descargar JSON','Download JSON','下载 JSON'),root).onclick=()=>{
    const a=el('a'),url=URL.createObjectURL(new Blob([JSON.stringify(value(),null,2)],{type:'application/json'}));
    a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
   };
  }
  const w=selectedWall();
  if(w){
   const number=app.project.walls.indexOf(w)+1;
   const title=tx('Muro','Wall','墙')+' '+number+' · '+w.thicknessMm+' mm';
   const command=btn(title+' · '+tx('Capas','Layers','图层'),chips,'chip mod-action');command.id='modWallContext';
   command.onclick=()=>{
    if(!current()||selectedWall()?.id!==w.id){closePanel();return;}
    const wall=selectedWall(),q=FloorPlanQuantities.wall(app.project,wall).quantities;
    const dialog=inspect(title);
    el('p',(wall.curve?tx('Curvo','Curved','曲线'):tx('Recto','Straight','直线'))+' · '+q.lengthM+' m · '+tx('Cara neta','Net face','净面')+' '+(q.faceNetAreaM2??'—')+' m²',dialog);
    el('p',tx('Estudio de capas de A a B. Solo en esta sesión. No altera el muro ni el presupuesto.','Layers from A to B. Session only. Wall and budget unchanged.','从 A 至 B 的图层。本次会话有效，不更改墙体或预算。'),dialog);
    const key=JSON.stringify([entry,id,app.levelContext?.levelId,w.id,wall.thicknessMm]);
    const rows=el('div',undefined,dialog),bar=el('div',undefined,dialog,'mod-layer-bar'),status=el('output',undefined,dialog);
    const add=btn(tx('Añadir capa','Add layer','添加图层'),dialog);
    const data=()=>[...rows.children].map(r=>({name:r.children[0].value.trim(),mm:r.children[1].valueAsNumber}));
    function update(){
     const parts=data(),delta=wall.thicknessMm-parts.reduce((n,r)=>n+r.mm,0);
     const valid=parts.every(r=>r.name&&Number.isFinite(r.mm)&&r.mm>0)&&Math.abs(delta)<.001;
     status.textContent=valid?tx('Espesor completo','Thickness matched','厚度匹配'):tx('Por ajustar','Remaining','差值')+' '+(Number.isFinite(delta)?Number(delta.toFixed(3)):'—')+' mm';
     bar.replaceChildren();
     parts.forEach((r,i)=>{
      const seg=el('span',undefined,bar);seg.title=r.name+' · '+r.mm+' mm';
      seg.style.flexGrow=String(Math.max(r.mm||0,0));seg.style.background=['#783B4B','#28676b','#c79b61','#77818a'][i%4];
     });
     save.disabled=!valid;exportBtn.disabled=!valid;
    }
    function row(name,mm){
     const line=el('div',undefined,rows,'mod-layer');
     const label=el('input',undefined,line);label.value=name;label.maxLength=80;label.setAttribute('aria-label',tx('Capa','Layer','图层'));
     const width=el('input',undefined,line);width.type='number';width.step='any';width.min='0.001';width.value=mm;width.setAttribute('aria-label','mm');
     const remove=btn('×',line);remove.setAttribute('aria-label',tx('Eliminar capa','Remove layer','删除图层'));
     remove.onclick=()=>{if(rows.children.length>1)line.remove();update();};
    }
    for(const part of layers.get(key)||[{name:tx('Núcleo','Core','芯层'),mm:wall.thicknessMm}])row(part.name,part.mm);
    add.onclick=()=>{row('',0);update();rows.lastChild.firstChild.focus();};
    const save=btn(tx('Guardar en sesión','Save in session','保存到会话'),dialog,'btn primary');
    save.onclick=()=>{layers.set(key,data());dialog.close();};
    download(dialog,'rubik-layers.json',()=>({wallId:wall.id,thicknessMm:wall.thicknessMm,layers:data()}));
    const exportBtn=dialog.lastChild;
    rows.oninput=update;update();
   };
   const qty=btn(tx('Medir este muro','Measure this wall','测量这面墙'),chips,'chip mod-action');
   qty.onclick=()=>{
    if(!current()||selectedWall()?.id!==w.id)return closePanel();
    const ids=RubikViews.wallSelection();ids.add(w.id);RubikViews.markWalls();
    closePanel();FloorPlanQuantityUI.open();
    const only=document.querySelector('#onlyWalls');if(only&&!only.checked)only.click();
   };
  }
  const origin=imports.get(entry);
  if(origin?.project===id){
   const title=tx('Informe de importación','Import report','导入报告')+' · '+origin.format;
   const action=btn(title,chips,'chip mod-action');action.id='modImportReport';
   action.onclick=()=>{
    if(!current())return closePanel();
    const d=inspect(title),r=origin.report;
    el('p',tx('Resultado al importar. Los cambios posteriores no se incluyen.','Import snapshot. Later changes excluded.','导入快照，不包含后续修改。'),d);
    for(const [label,value] of [[tx('Muros','Walls','墙'),r.walls],[tx('Estancias','Rooms','房间'),r.rooms],[tx('Puertas','Doors','门'),r.openings?.door],[tx('Ventanas','Windows','窗'),r.openings?.window],[tx('Pasos','Passages','通道'),r.openings?.opening],[tx('Sin ubicar','Unplaced','未定位'),r.unplaced??r.skippedOpenings],[tx('Unidades','Units','单位'),r.units]]){
     if(value!=null)el('p',label+' · '+value,d);
    }
    if(r.assumedUnits||r.editedRubik||r.unplaced||r.skippedOpenings)el('strong',tx('Revisa unidades, capas y elementos sin ubicar.','Check units, layers and unplaced elements.','检查单位、图层和未定位构件。'),d);
    download(d,'rubik-'+origin.format+'.json',()=>origin);
   };
  }
 }
 window.RubikModInspector={record,mount};
})();
