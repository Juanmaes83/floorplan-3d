/* Phase B7: «Material board» in Entregar. Composes one 1600×1100 image from FloorPlanMoodboard.derive: the real 3D
   overview when it is prepared, the floor finishes (real catalog samples, or the material colour) with m² and rooms,
   the wall finishes and the furniture palette. Preview and download are the same canvas. Colours are orientative. */
(function(){
 'use strict';
 const app=window.FloorPlanApp,M=window.FloorPlanMoodboard;if(!app||!M)return;
 const tx=(es,en,zh)=>({es,en,zh})[typeof LANG==='string'?LANG:'es']||es;
 const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;parent?.append(n);return n;};
 const btn=(text,parent,cls='btn')=>{const b=el('button',text,parent,cls);b.type='button';return b;};
 const local=v=>typeof nm==='function'?nm(v):v;
 const W=1600,H=1100,INK='#1f2326',MUTED='#5b6266',PAPER='#ffffff',RULE='#d5d9db',ACCENT='#2b3034';
 const num=(n,d=1)=>n.toLocaleString(typeof LANG==='string'&&LANG==='en'?'en-GB':'es-ES',{maximumFractionDigits:d});
 const slug=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w]+/g,'-').replace(/^-|-$/g,'').toLowerCase().slice(0,50)||'proyecto';
 const loadImage=src=>new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>res(null);i.src=src;});
 const data=()=>M.derive(app.project,{catalog:window.FloorPlanSurfaces,name:local});
 function fit(ctx,text,max){if(ctx.measureText(text).width<=max)return text;let t=text;while(t.length>1&&ctx.measureText(t+'…').width>max)t=t.slice(0,-1);return t+'…';}
 // A swatch: the real sample tiled, or the colour with a light pattern that says what kind of finish it is.
 function tile(ctx,x,y,s,sw,img){
  ctx.save();ctx.beginPath();ctx.rect(x,y,s,s);ctx.clip();ctx.fillStyle=sw.color;ctx.fillRect(x,y,s,s);
  if(img){const p=ctx.createPattern(img,'repeat');ctx.fillStyle=p;ctx.translate(x,y);ctx.fillRect(0,0,s,s);ctx.translate(-x,-y);}
  else{ctx.strokeStyle='rgba(0,0,0,.08)';ctx.lineWidth=2;const k=String(sw.preset||'');
   if(/wood|walnut|oak/.test(k))for(let i=0;i<s;i+=s/7){ctx.beginPath();ctx.moveTo(x,y+i);ctx.lineTo(x+s,y+i);ctx.stroke();}
   else if(/tile|ceramic/.test(k)){const n=/800/.test(k)?2:/600/.test(k)?3:5;for(let i=1;i<n;i++){ctx.beginPath();ctx.moveTo(x+i*s/n,y);ctx.lineTo(x+i*s/n,y+s);ctx.moveTo(x,y+i*s/n);ctx.lineTo(x+s,y+i*s/n);ctx.stroke();}}
   else if(/terrazzo/.test(k)){ctx.fillStyle='rgba(0,0,0,.12)';for(let i=0;i<70;i++){const a=(i*97)%s,b=(i*53)%s;ctx.fillRect(x+a,y+b,5,4);}}
   else if(/marble/.test(k)){ctx.strokeStyle='rgba(90,90,90,.18)';for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(x,y+s*(.2+i*.2));ctx.bezierCurveTo(x+s*.3,y+s*(.1+i*.2),x+s*.6,y+s*(.35+i*.2),x+s,y+s*(.15+i*.2));ctx.stroke();}}}
  ctx.restore();ctx.strokeStyle=RULE;ctx.lineWidth=2;ctx.strokeRect(x,y,s,s);
 }
 async function compose(){
  const d=data(),c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');
  ctx.fillStyle=PAPER;ctx.fillRect(0,0,W,H);
  const snap=window.FloorPlanBrandUI?.snapshot?.(),brand=snap?.profile?.name||'',title=snap?.title||local(app.project.name);
  ctx.fillStyle=ACCENT;ctx.font='600 20px system-ui,sans-serif';ctx.fillText(tx('MATERIAL BOARD','MATERIAL BOARD','材料板'),64,74);
  ctx.fillStyle=INK;ctx.font='600 44px system-ui,sans-serif';ctx.fillText(fit(ctx,title,900),64,128);
  if(brand){ctx.font='600 22px system-ui,sans-serif';ctx.textAlign='right';ctx.fillText(fit(ctx,brand,500),W-64,74);ctx.textAlign='left';}
  ctx.fillStyle=RULE;ctx.fillRect(64,154,W-128,2);
  // Right column: the real 3D overview when prepared (so the board shows the home, not only swatches).
  const overview=(window.FloorPlanProjectViews?.current()||[]).find(v=>v.kind==='overview');let left=W-128;
  if(overview){const img=await loadImage(overview.dataUrl);if(img){const w=620,h=Math.round(w*img.naturalHeight/img.naturalWidth);ctx.drawImage(img,W-64-w,186,w,Math.min(h,520));ctx.strokeStyle=RULE;ctx.strokeRect(W-64-w,186,w,Math.min(h,520));ctx.fillStyle=MUTED;ctx.font='15px system-ui,sans-serif';ctx.fillText(tx('Vista 3D real del proyecto','Real 3D view of the project','项目真实三维视图'),W-64-w,186+Math.min(h,520)+24);left=W-128-w-48;}}
  let y=200;const S=176,G=28;
  const section=(label)=>{ctx.fillStyle=ACCENT;ctx.font='600 18px system-ui,sans-serif';ctx.fillText(label.toUpperCase(),64,y);y+=18;};
  async function swatches(list,detail){let x=64;for(const sw of list){if(x+S>64+left){x=64;y+=S+92;}const img=sw.sample?await loadImage(sw.sample):null;tile(ctx,x,y,S,sw,img);
    ctx.fillStyle=INK;ctx.font='600 18px system-ui,sans-serif';ctx.fillText(fit(ctx,sw.name,S),x,y+S+26);ctx.fillStyle=MUTED;ctx.font='15px system-ui,sans-serif';const [a,b]=detail(sw);ctx.fillText(fit(ctx,a,S),x,y+S+48);if(b)ctx.fillText(fit(ctx,b,S),x,y+S+68);x+=S+G;}y+=S+104;}
  section(tx('Suelos','Floors','地面'));
  if(d.floors.length)await swatches(d.floors.slice(0,8),f=>[`${num(f.areaM2)} m² · ${f.rooms.length} ${f.rooms.length===1?tx('estancia','room','个房间'):tx('estancias','rooms','个房间')}`,f.rooms.join(', ')]);
  else{ctx.fillStyle=MUTED;ctx.font='17px system-ui,sans-serif';ctx.fillText(tx('Sin acabados de suelo asignados.','No floor finishes assigned.','未分配地面材料。'),64,y+24);y+=60;}
  section(tx('Paredes','Walls','墙面'));
  if(d.walls.length||d.parapet)await swatches([...d.walls.slice(0,d.parapet?5:6),...(d.parapet?[d.parapet]:[])],w=>w===d.parapet?[tx('Peto de cubierta','Roof parapet','屋顶女儿墙'),'']:[`${num(w.lengthM)} m ${tx('de pared','of wall','墙长')}`,`${w.count} ${w.count===1?tx('tramo','segment','段'):tx('tramos','segments','段')}`]);
  else{ctx.fillStyle=MUTED;ctx.font='17px system-ui,sans-serif';ctx.fillText(tx('Acabado de pared predeterminado (sin asignar).','Default wall finish (not assigned).','默认墙面（未分配）。'),64,y+24);y+=60;}
  // Furniture palette, weighted by footprint.
  section(tx('Mobiliario · paleta','Furniture · palette','家具 · 配色'));
  let x=64;ctx.font='15px system-ui,sans-serif';
  for(const p of d.palette){ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(x+34,y+40,34,0,Math.PI*2);ctx.fill();ctx.strokeStyle=RULE;ctx.lineWidth=2;ctx.stroke();ctx.fillStyle=INK;ctx.fillText(fit(ctx,p.names.join(', '),150),x,y+100);ctx.fillStyle=MUTED;ctx.fillText(p.color.toUpperCase(),x,y+120);x+=168;if(x>W-200)break;}
  if(!d.palette.length){ctx.fillStyle=MUTED;ctx.fillText(tx('Sin mobiliario.','No furniture.','无家具。'),64,y+24);}
  ctx.fillStyle=RULE;ctx.fillRect(64,H-74,W-128,2);ctx.fillStyle=MUTED;ctx.font='15px system-ui,sans-serif';
  ctx.fillText(tx('Generado con Rubik Sota a partir de los materiales y el mobiliario del proyecto. Colores y texturas orientativos.','Generated with Rubik Sota from the project materials and furniture. Colours and textures are orientative.','由 Rubik Sota 根据项目材料和家具生成。颜色与纹理仅供参考。'),64,H-42);
  return {canvas:c,data:d};
 }
 const dialog=el('dialog',undefined,document.body,'ai-render-dialog moodboard-dialog');dialog.id='moodboardDialog';dialog.setAttribute('data-assistant-inline','');dialog.setAttribute('aria-labelledby','moodboardTitle');
 let returnFocus=null;dialog.addEventListener('close',()=>returnFocus?.focus?.({preventScroll:true}));
 async function open(options){if(!dialog.open)returnFocus=document.activeElement;dialog.replaceChildren();const head=el('div',undefined,dialog,'ai-render-head');el('h2',tx('Material board','Material board','材料板'),head).id='moodboardTitle';
  const top=btn(tx('↑ Inicio','↑ Top','↑ 顶部'),head);
  top.onclick=()=>{dialog.scrollTop=0;dialog.querySelector('.mb-quick button')?.focus({preventScroll:true})};
  const close=btn(tx('Cerrar','Close','关闭'),head);close.id='moodboardClose';close.onclick=()=>dialog.close();
  el('p',tx('Composición con los acabados y el mobiliario que ya tiene el proyecto: nada se inventa. Si cambias materiales, vuelve a abrirla.','A composition of the finishes and furniture the project already has: nothing is invented. If you change materials, open it again.','用项目现有的材料和家具组成，不会虚构。'),dialog,'ai-render-note').id='moodboardNote';
  const status=el('p',tx('Preparando…','Preparing…','正在准备…'),dialog,'ai-render-status');status.id='moodboardStatus';status.setAttribute('role','status');
  dialog.showModal();
  try{
   const filename=slug(local(app.project.name));
   const last=await compose();
   if(!dialog.open||!status.isConnected)return;
   const img=el('img',undefined,dialog,'moodboard-preview');img.id='moodboardPreview';img.alt=tx('Material board del proyecto','Project material board','项目材料板');img.src=last.canvas.toDataURL('image/png');
   const d=last.data;status.textContent=d.empty?tx('El proyecto no tiene acabados ni mobiliario con color todavía.','The project has no finishes or coloured furniture yet.','项目尚无材料或带颜色的家具。'):tx(`${d.floors.length} suelos · ${d.walls.length} acabados de pared · ${d.palette.length} colores de mobiliario`,`${d.floors.length} floors · ${d.walls.length} wall finishes · ${d.palette.length} furniture colours`,`${d.floors.length} 种地面 · ${d.walls.length} 种墙面 · ${d.palette.length} 种家具颜色`);
   const row=el('div',undefined,dialog,'tour-video-actions mb-quick');dialog.insertBefore(row,img);const dl=btn(tx('Descargar material board (PNG)','Download material board (PNG)','\u4e0b\u8f7d\u6750\u6599\u677f (PNG)'),row,'btn primary');dl.id='moodboardDownload';dl.onclick=()=>download(img.src,filename);
   const go=(label,target)=>{const b=btn(label,row);b.onclick=()=>{const node=target();if(!node)return;if(node.tagName==='DETAILS')node.open=true;node.tabIndex=-1;node.scrollIntoView({block:'start'});node.focus({preventScroll:true});};return b;};
  if(window.RubikSiteVisit?.products){
   const products=btn(tx('Productos por zona · 3D','Products by zone · 3D','Products by zone · 3D'),row);
   products.id='mbZoneProducts';
   products.onclick=()=>{
    const saved=options?.zoneReturn;
    const view=saved&&saved.entry===app.entryId&&saved.project===app.project.id&&saved.view?.roomId===options.visitRoomId?saved.view:undefined;
    dialog.close();
    window.RubikSiteVisit.products(options?.visitRoomId,(roomId,selected)=>open({
     ...options,visitRoomId:roomId,zoneReturn:{entry:app.entryId,project:app.project.id,view:selected}
    }),view);
   };
  }
  const family=app.sculptAlternatives?.();
  if(family){
   const section=el('details',undefined,dialog,'mb-alternatives');
   section.open=!!options?.alternativesOpen;
   go(tx('Alternativas A/B/C','Alternatives A/B/C','Alternatives A/B/C'),()=>section);
   dialog.insertBefore(section,img);
   el('summary',tx('Alternativas de reforma','Renovation alternatives','Renovation alternatives'),section);
   el('p',tx('Cada opción parte del estado actual y se edita de forma independiente.','Each option starts from the existing project and can be edited independently.','Each option is edited independently.'),section,'ai-render-note');
   const controls=el('div',undefined,section,'tour-video-actions');
   const notice=el('p',undefined,section,'ai-render-status');notice.setAttribute('role','status');
   const paint=current=>{
    controls.replaceChildren();
    if(!current.alternatives.length){
     const create=btn(tx('Crear opciones A, B y C','Create options A, B and C','Create options A, B and C'),controls,'btn perla-wine-primary');
     create.onclick=async event=>{
      create.disabled=true;
      try{
       const next=await app.createSculptAlternatives(event);
       paint(next);revisionTools(next);notice.textContent=tx('Opciones creadas','Options created','Options created');
      }
      catch{notice.textContent=tx('No se pudieron guardar las opciones. Revisa el proyecto y vuelve a intentarlo.','Options could not be saved. Check the project and try again.','Options could not be saved.');}
      finally{create.disabled=false;}
     };
     return;
    }
    const items=[{id:current.original.id,label:tx('Estado actual','Existing project','Existing project')},
     ...current.alternatives.map(item=>({id:item.id,label:tx('Opción ','Option ','Option ')+item.slot}))];
    for(const item of items){
     const control=btn('',controls,'btn mb-option');
     el('strong',item.label,control);
     el('small',item.id===current.activeId?tx('En edición','Editing','Editing'):tx('Abrir opción','Open option','Open option'),control);
     control.setAttribute('aria-label',item.label);
     if(item.id===current.activeId){control.classList.add('primary');control.setAttribute('aria-current','true');control.disabled=true;}
     else control.onclick=async event=>{
      try{if(await app.openSculptAlternative(item.id,event)){dialog.close();await open({...options,alternativesOpen:true});}}
      catch{notice.textContent=tx('No se pudo abrir la opción.','Could not open the option.','Could not open the option.');}
     };
    }
   };
   paint(family);
   revisionTools(family);
   function revisionTools(family){
    if(!family.alternatives.length||!window.RubikSculptRevisionStore)return;
    const compare=mountSculptComparison(section,family,()=>refresh());
    const store=window.RubikSculptRevisionStore;
    const history=el('div',undefined,section,'mb-revisions');
    if(family.activeId!==family.original.id){
     const carry=btn(tx('Copiar visita del estado actual','Copy visit from the existing project','Copy visit from the existing project'),history);
     carry.onclick=async event=>{
     carry.disabled=true;
     try{
      await app.persistence.requireSaved(event);
      await store.copyVisit(()=>dialog.open&&history.isConnected);
      notice.textContent=tx('Visita copiada a esta opción','Visit copied to this option','Visit copied to this option');
     }catch(error){
      const messages={
       existing:tx('Esta opción ya tiene una visita guardada.','This option already has a saved visit.','This option already has a saved visit.'),
       geometry:tx('La opción tiene otra revisión de geometría o acabados. Conserva la visita original como referencia.','This option has a different model revision. Keep the original visit as a reference.','The model revision changed.'),
       none:tx('El estado actual no tiene fichas o notas de esta revisión.','The existing project has no visit records for this revision.','No visit records for this revision.')
      };
      notice.textContent=messages[error.message]||tx('No se pudo copiar la visita.','The visit could not be copied.','The visit could not be copied.');
     }finally{carry.disabled=false;}
     };
    }
    const view=el('select',undefined,el('label',tx('Vista para las salidas','View for outputs','View for outputs'),history));
    el('option',tx('Vista general','Overview','Overview'),view).value='';
    for(const room of app.project.rooms)el('option',local(room.name),view).value=room.id;
    if(app.project.rooms.some(room=>room.id===options?.visitRoomId))view.value=options.visitRoomId;
    const capture=btn(family.activeId===family.original.id?tx('Guardar estado actual','Save existing state','Save existing state'):
     tx('Guardar revisión de esta opción','Save revision of this option','Save revision of this option'),history);
    capture.classList.add('ent-save');const list=el('div',undefined,history);
    const identity=()=>[app.entryId,JSON.stringify(app.project)];
    const refresh=async()=>{
     const rows=await store.list(family.activeId);
     if(!dialog.open||!history.isConnected||app.entryId!==family.activeId)return;
     list.replaceChildren();
     for(const row of rows){
      const choice=el('details',undefined,list);
      const date=new Date(row.at).toLocaleString(typeof LANG==='string'&&LANG==='en'?'en-GB':'es-ES');
      el('summary',date+' · '+row.revision.slice(0,8),choice);
      const body=el('div',undefined,choice);
      choice.ontoggle=async()=>{
       if(!choice.open||body.childNodes.length)return;
       try{
        const saved=await store.get(row.id);
        if(!saved||!choice.isConnected||saved.entryId!==app.entryId)return;
        const img=el('img',undefined,body,'moodboard-preview');
        img.alt=tx('Material board de la revisión guardada','Saved revision material board','Saved revision material board');
        const src=URL.createObjectURL(new Blob([saved.board],{type:'image/png'}));
        img.onload=img.onerror=()=>URL.revokeObjectURL(src);img.src=src;
        el('p',(row.budget?tx('Presupuesto guardado','Saved budget','Saved budget'):tx('Presupuesto pendiente','Budget pending','Budget pending'))+' · '+
         row.items+' '+tx('fichas','records','records')+' · '+row.notes+' '+tx('notas','notes','notes'),body);
        mountRevisionOutputs(body,saved,compare);
       }catch{el('p',tx('No se pudo abrir la revisión.','Could not open the saved revision.','Could not open the saved revision.'),body);}
      };
     }
    };
    capture.onclick=async event=>{
     capture.disabled=true;
     try{
      await app.persistence.requireSaved(event);
      const [entryId,project]=identity();
      const current=()=>dialog.open&&history.isConnected&&entryId===app.entryId&&project===JSON.stringify(app.project);
      const {canvas}=await compose();
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!blob||!current())throw Error('changed');
      await store.save(await blob.arrayBuffer(),{isCurrent:current,roomId:view.value||null});
      await refresh();
      await compare?.reload?.();
      notice.textContent=tx('Revisión guardada en este navegador','Revision saved in this browser','Revision saved in this browser');
     }catch{notice.textContent=tx('No se pudo guardar la revisión. Comprueba el proyecto y vuelve a intentarlo.','Could not save the revision. Check the project and try again.','Could not save the revision.');}
     finally{capture.disabled=false;}
    };
    refresh().catch(()=>{if(history.isConnected)notice.textContent=tx('No se pudieron leer las revisiones locales.','Could not read local revisions.','Could not read local revisions.');});
   }
  }
  const zoom=btn(tx('Ampliar tablero','Enlarge board','放大材料板'),row);
  const frame=el('div',undefined,dialog,'ent-board');
  dialog.insertBefore(frame,img);frame.append(img);
  zoom.setAttribute('aria-pressed','false');
  zoom.onclick=()=>{
   const large=frame.classList.toggle('expanded');
   zoom.setAttribute('aria-pressed',String(large));
   zoom.textContent=large?tx('Ajustar tablero','Fit board','适应画布'):tx('Ampliar tablero','Enlarge board','放大材料板');
   frame.tabIndex=0;frame.focus({preventScroll:true});frame.scrollIntoView({block:'nearest'});
  };
  window.mountRoom360?.(dialog,options?.visitRoomId);
  go(tx('Comparar mis acabados en 360°','Compare my finishes in 360°','Compare my finishes in 360°'),()=>dialog.querySelector('[data-room-comparison]'));
  const compare360=el('a',tx('Ver ejemplo 360°','View 360° example','360° 示例'),row,'btn');
  row.prepend(zoom,compare360);compare360.href='salon360/index.html';compare360.target='_blank';compare360.rel='noopener';compare360.dataset.compare360='sample';
   window.FloorPlanPaletteReferenceUI?.mount?.(dialog);
   go(tx('Paleta desde una imagen','Palette from an image','Palette from an image'),()=>dialog.querySelector('#paletteOpen'));// ENT-09: paleta propuesta desde una referencia
   // Auditoría 14/12 · corte 3: la banda de fases abre aquí «Alternativas A/B/C» o «Comparar revisiones» con el foco en su
   // bloque. Sin revisiones, el foco queda en las alternativas, que dicen qué falta (crear A/B/C y guardar revisiones).
   if(options?.alternativesOpen||options?.compareOpen){const alt=dialog.querySelector('.mb-alternatives'),cmp=options.compareOpen&&dialog.querySelector('.mb-compare');
    const target=cmp||alt;
    if(options.compareOpen&&!cmp&&alt){const n=alt.querySelector(':scope>.ai-render-status');if(n)n.textContent=tx('Para comparar hacen falta dos revisiones guardadas: crea las opciones A, B y C y guarda una revisión de cada una.','Comparing needs two saved revisions: create options A, B and C and save a revision of each.','Comparing needs two saved revisions.');}
    if(target){if(alt)alt.open=true;target.open=true;const sum=target.querySelector('summary');sum.scrollIntoView({block:'start'});sum.focus({preventScroll:true});}}}
  catch(e){status.textContent=e.message||String(e);}
 }
 function mountSculptComparison(parent,family,refreshActive){
  const store=window.RubikSculptRevisionStore;
  const compare=window.FloorPlanRevisionBudget?.compareCapturedFloors;
  if(!store||!compare||!window.FloorPlanVariants)return;
  const panel=el('details',undefined,parent,'mb-compare');
  el('summary',tx('Comparar revisiones guardadas','Compare saved revisions','Compare saved revisions'),panel);
  const fields=el('div',undefined,panel,'mb-compare-fields');
  const first=el('select',undefined,el('label',tx('Primera revisión','First revision','First revision'),fields));
  const second=el('select',undefined,el('label',tx('Segunda revisión','Second revision','Second revision'),fields));
  const show=btn(tx('Comparar','Compare','Compare'),panel);
  const note=el('p',undefined,panel,'ai-render-status');note.setAttribute('role','status');
  const result=el('div',undefined,panel);
  const history=window.RubikHistory({tx,local,el,btn,fields,first,second,show,result,note,store,loadRows,refreshActive});
  let rows=[];
  async function loadRows(){
   if(!panel.open)return;
   try{
    const familyRows=[{id:family.original.id,slot:tx('Actual','Existing','Existing')},...family.alternatives];
    const options=await Promise.all(familyRows.map(async item=>(await store.list(item.id)).map(row=>({...row,entryId:item.id,slot:item.slot}))));
    if(!panel.isConnected)return;
    const previous=[first.value,second.value];
    rows=options.flat();
    for(const [index,select] of [first,second].entries()){
     select.replaceChildren();
     for(const row of rows){
      const date=new Intl.DateTimeFormat(undefined,{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).format(new Date(row.at));
      el('option',row.slot+' · '+date+' · '+row.revision.slice(0,5),select).value=row.id;
     }
     if(rows.some(row=>row.id===previous[index]))select.value=previous[index];
     else if(index===1&&rows.length>1)select.selectedIndex=Math.max(1,rows.findIndex(row=>row.slot!==rows[0].slot));
    }
    history.timeline(rows);
    show.disabled=rows.length<2;
    note.textContent=Math.min(rows.length,2)+' / 2 · '+(rows.length<2?tx('Guarda al menos dos revisiones para comparar.','Save at least two revisions to compare.','Save at least two revisions to compare.'):tx('Listas para comparar','Ready to compare','可比较'));
    let jump=panel.querySelector('.ent-jump');
    if(!jump){
     jump=btn(tx('Ir a guardar revisión','Go to save revision','前往保存版本'),panel);
     jump.classList.add('ent-jump');
     jump.onclick=()=>{const save=parent.querySelector('.ent-save');save?.scrollIntoView({block:'center'});save?.focus({preventScroll:true})};
    }
    jump.hidden=rows.length>=2;
   }catch{note.textContent=tx('No se pudieron leer las revisiones.','Could not read the revisions.','Could not read the revisions.');}
  }
  panel.ontoggle=loadRows;
  show.disabled=true;
  show.onclick=async()=>{
   result.replaceChildren();
   if(first.value===second.value){note.textContent=tx('Elige dos revisiones distintas.','Choose two different revisions.','Choose two different revisions.');return;}
   show.disabled=true;
   try{
    const saved=await Promise.all([store.get(first.value),store.get(second.value)]);
    if(!panel.isConnected||saved.some(s=>!s||s.entryId!==family.original.id&&!family.alternatives.some(item=>item.id===s.entryId)))return;
    const projects=saved.map(s=>JSON.parse(s.project));
    const zones=Promise.all(saved.map(async (s,i)=>{
     if(!s.visit)return {project:projects[i],revision:s.revision,notes:[]};
     const key=window.RubikSiteVisitCore.scope(s.entryId,s.projectId);
     const empty=window.RubikSiteVisitCore.read(undefined,key);
     const visit=await window.RubikSiteVisitStore.restore(new Blob([s.visit.bytes]),s.visit.code,empty,s.revision);
     return {project:projects[i],revision:s.revision,notes:visit.notes||[],zoneData:s.zoneData};
    })).then(([a,b])=>window.RubikVisitSurfaces.compareInterventions(a,b,window.FloorPlanQuantities),()=>null);
    const {viewBox,scenes}=window.FloorPlanVariants.comparisonFrame(projects);
    const plans=el('div',undefined,result,'mb-compare-plans');
    scenes.forEach((scene,i)=>{
     const g=FloorPlanCore.geometry(projects[i]);
     const openings=[...g.doors,...g.slides].map(d=>d.rect).concat(g.windows,g.voids);
     const frame=el('figure',undefined,plans);
     const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
     svg.setAttribute('viewBox',viewBox.join(' '));
     svg.setAttribute('role','img');
     svg.setAttribute('aria-label',tx('Planta a la misma escala','Same-scale floor plan','Same-scale floor plan'));
     for(const [kind,items,color] of [['room',scene.rooms,'#ede5d7'],['wall',scene.walls,'#28383c'],['opening',openings.map(r=>({poly:r.poly,id:r.openingId})),'#fff'],['object',scene.objects,'#8eaaab']]){
      for(const {poly,id} of items){
       const polygon=document.createElementNS(svg.namespaceURI,'polygon');
       polygon.dataset.key=kind+':'+id;
       polygon.setAttribute('points',poly.map(p=>p.join(',')).join(' '));
       polygon.setAttribute('fill',color);svg.append(polygon);
      }
     }
     frame.append(svg);el('figcaption',saved[i].slot+' · '+saved[i].revision.slice(0,8),frame);
    });
    history.inspect({plans,projects,saved,scenes,viewBox});
    const reasons={
     'absent-room':tx('La estancia falta en una revisión','Room missing in one revision','Room missing'),
     'missing-material':tx('Acabado pendiente','Finish pending','Finish pending'),
     'shared-line':tx('Partida agrupada en varias estancias','Item groups several rooms','Grouped item'),
     'missing-line':tx('Falta una partida guardada','Saved item missing','Saved item missing'),
     quantity:tx('Cantidad o unidad sin validar','Quantity or unit unverified','Quantity or unit unverified'),
     price:tx('Precio pendiente de revisión','Price pending review','Price pending review'),
     scope:tx('Cobertura pendiente de documentar','Coverage undocumented','Coverage undocumented'),
     'scope-different':tx('Coberturas distintas','Different coverage','Different coverage'),
     tax:tx('Tratamiento fiscal distinto o pendiente','Tax treatment differs or is pending','Tax treatment differs'),
     currency:tx('Monedas distintas','Different currencies','Different currencies')
    };
    el('h3',tx('Pavimentos por estancia','Floors by room','Floors by room'),result);
    const cards=el('div',undefined,result,'mb-compare-results');
    for(const row of compare(...saved)){
     const card=el('article',undefined,cards);
     el('h4',local(row.name),card);
     const quantity=item=>Number.isFinite(item.quantity)?String(Number(item.quantity.toFixed(3)))+' m²':'—';
     el('p',saved[0].slot+' '+quantity(row.before)+' · '+saved[1].slot+' '+quantity(row.after),card);
     const delta=row.delta===null?reasons[row.reason]:new Intl.NumberFormat(undefined,{style:'currency',currency:row.currency,signDisplay:'exceptZero'}).format(row.delta)+' '+tx('sin IVA, segunda menos primera','excl. VAT, second minus first','excl. VAT, second minus first');
     el('strong',delta,card);
    }
    const interventions=await zones;
    if(!result.isConnected)return;
    el('h3',tx('Intervenciones por zona','Changes by area','Changes by area'),result);
    if(!interventions?.length)el('p',interventions?
     tx('Estas revisiones no tienen zonas parciales registradas.','These revisions have no recorded partial areas.','These revisions have no recorded partial areas.'):
     tx('No se pudo leer la evidencia de las zonas.','The area evidence could not be read.','The area evidence could not be read.'),result);
    for(const row of interventions||[]){
     const ref=row.ref,card=el('article',undefined,result,'mb-zone-comparison');
     const zone=ref.kind==='band'?tx('Franja','Wall band','Wall band')+' '+ref.lowCm+'–'+ref.highCm+' cm'+(ref.startCm?' · '+ref.startCm+'–'+ref.endCm+' cm':''):
      ref.kind==='floorZone'?tx('Zona de suelo','Floor area','Floor area')+' · X '+ref.leftCm+'–'+ref.rightCm+' · Y '+ref.topCm+'–'+ref.bottomCm+' cm':
      tx('Cara de pared','Wall face','Wall face')+' '+local(ref.wallId)+' · '+ref.face;
     el('h4',local(row.room)+' · '+zone,card);
     for(const [index,entry] of [row.before,row.after].entries()){
      const amount=entry?(Number.isFinite(entry.area)?String(Number(entry.area.toFixed(3)))+' m²':tx('Medición pendiente','Measurement pending','Measurement pending')):
       tx('Zona sin registrar','Area not recorded','Area not recorded');
      const linked=entry?.commercial?[entry.commercial.productId,entry.commercial.variantId].filter(Boolean).map(local).join(' · '):'';
      const label=el('p',[saved[index].slot,amount,linked,entry?.colour].filter(Boolean).join(' · '),card);
      if(entry?.colour){
       const swatch=el('span',undefined,null,'mb-zone-swatch');
       swatch.style.backgroundColor=entry.colour;swatch.setAttribute('aria-hidden','true');label.prepend(swatch);
      }
     }
     el('small',tx('Precio de la zona pendiente de una partida propia.','Area price needs its own budget item.','Area price needs its own budget item.'),card);
    }
    note.textContent='';
   }catch{note.textContent=tx('No se pudieron comparar las revisiones.','Could not compare the revisions.','Could not compare the revisions.');}
   finally{show.disabled=false;}
  };
  const run=async id=>{
   panel.open=true;await loadRows();
   const existing=rows.find(row=>row.slot===tx('Actual','Existing','Existing'));
   if(!existing){note.textContent=tx('Guarda una revisión del estado actual para comparar.','Save an existing-state revision to compare.','Save an existing-state revision to compare.');return;}
   if(existing.id===id)return;
   first.value=existing.id;second.value=id;history.sync();panel.scrollIntoView({block:'nearest'});await show.onclick();
  };
  run.reload=loadRows;return run;
 }
 function mountRevisionOutputs(parent,saved,compare){
  const outputs=el('div',undefined,parent,'mb-revision-outputs');
  const room=saved.view?.roomId||null;
  const name=room?local(JSON.parse(saved.project).rooms.find(r=>r.id===room)?.name):tx('Vista general','Overview','Overview');
  el('p',tx('Vista guardada','Saved view','Saved view')+' · '+name,outputs);
  const state=el('p',undefined,outputs,'ai-render-status');state.setAttribute('role','status');
  const current=()=>app.entryId===saved.entryId&&app.project.id===saved.projectId&&JSON.stringify(app.project)===saved.project;
  const stale=()=>{state.textContent=tx('La opción ha cambiado. Guarda una nueva revisión para preparar sus salidas.','The option changed. Save a new revision to prepare its outputs.','Save a new revision to prepare its outputs.');};
  if(!current())stale();
  const row=el('div',undefined,outputs,'tour-video-actions');
  const ai=btn(tx('Preparar Render IA','Prepare AI render','Prepare AI render'),row);
  ai.onclick=()=>{
   if(!current())return stale();
   if(!window.RubikRenderFlow?.open){state.textContent=tx('Render IA no está disponible.','AI render is unavailable.','AI render is unavailable.');return;}
   dialog.close();
   window.RubikRenderFlow.open({origin:room?'visit':'material-board',visitRoomId:room,stopId:room?null:'overview',initialOutput:'ai',expected:current,
    note:tx('Imagen propuesta con IA. Se prepara a partir de la vista del modelo de esta revisión.','AI proposal image. Prepared from the model view of this revision.','AI proposal image.')});
  };
  const panorama=btn(tx('Abrir 360° de la estancia','Open room 360°','Open room 360°'),row);
  panorama.onclick=()=>{
   if(!current())return stale();
   if(!room){state.textContent=tx('Guarda una revisión con una estancia para abrir su 360°.','Save a room revision to open its 360° view.','Save a room revision to open its 360° view.');return;}
   const prior=outputs.querySelector('[data-room-comparison]');if(prior){prior.open=true;return;}
   if(!window.mountRoom360){state.textContent=tx('La vista 360° no está disponible.','The 360° view is unavailable.','The 360° view is unavailable.');return;}
   window.mountRoom360(outputs,room);
   const panel=outputs.querySelector('[data-room-comparison]');if(panel)panel.open=true;
  };
  if(compare&&saved.slot!=='actual'){
   const changes=btn(tx('Antes y después en planta','Before and after in plan','Before and after in plan'),row);
   changes.onclick=()=>compare(saved.id);
  }
  if(saved.slot!=='actual'&&window.RubikRenovationClient){
   const deliver=btn(tx('Entregar revisión','Deliver revision','Deliver revision'),row);
   deliver.onclick=()=>{dialog.close();window.RubikRenovationClient.open(saved.id);};
  }
  const film=btn(tx('Preparar película','Prepare film','Prepare film'),row);
  film.onclick=()=>{
   if(!current())return stale();
   if(room){state.textContent=tx('La película usa el proyecto completo. Guarda una revisión de vista general.','The film uses the whole project. Save an overview revision.','Save an overview revision for the film.');return;}
   if(!window.RubikPeliculaEfectos?.open){state.textContent=tx('El selector de películas no está disponible.','The film selector is unavailable.','The film selector is unavailable.');return;}
   dialog.close();window.RubikPeliculaEfectos.open();
  };
 }
 function download(src,filename){const a=document.createElement('a');a.href=src;a.download=`rubik-sota-material-board-${filename}.png`;document.body.append(a);a.click();a.remove();}
 window.FloorPlanMoodboardUI={open,compose};
})();
