// Layer specifications use a namespaced project extension. Import reports stay in memory.
((window)=>{
 const imports=new Map();
 const field='x-rubik-wall-layers';
 function validParts(parts,mm){
  return Array.isArray(parts)&&parts.length>0&&parts.length<=64&&parts.every(p=>typeof p?.name==='string'&&p.name.trim()&&p.name.length<=80&&Number.isFinite(p.mm)&&p.mm>=0.001&&(p.eurM3===undefined||(Number.isFinite(p.eurM3)&&p.eurM3>=0&&p.eurM3<=1e9)))&&Math.abs(parts.reduce((sum,p)=>sum+p.mm,0)-mm)<1e-6;
 }
 function takeoff(parts,thickness,net){
  if(!validParts(parts,thickness)||!Number.isFinite(net)||net<0)return null;
  return parts.map(({name,mm})=>({name:name.trim(),mm,netM2:net,estimatedM3:net*mm/1000}));
 }
 // Miter offsets vary linearly across each valid facet. Integrate at the layer midpoint.
 function layerVolumes(project,wall,parts,net){
  const base=takeoff(parts,wall.thicknessMm,net);
  if(!base||!wall.curve)return base;
  const openings=project.openings.filter(o=>o.wallId===wall.id);
  const a=window.FloorPlanWallGeometry.faceAreas(wall,openings,window.FloorPlanCore.WALL_PATH);
  if(a.status!=='ok')return null;
  let depth=0;
  return base.map(row=>{
   const t=(depth+row.mm/2)/wall.thicknessMm;
   depth+=row.mm;
   const netM2=((1-t)*a.left.netMm2+t*a.right.netMm2)/1e6;
   return {...row,netM2,estimatedM3:netM2*row.mm/1000};
  });
 }
 function revised(project,wallId,parts){
  const wall=project.walls.find(w=>w.id===wallId);
  if(!wall||!validParts(parts,wall.thicknessMm))return null;
  const previous=project.extensions?.[field];
  if(previous!==undefined&&(previous?.version!==1||!Array.isArray(previous.records)))return null;
  const records=(previous?.records||[]).filter(r=>r?.wallId!==wallId&&project.walls.some(w=>w.id===r?.wallId));
  records.push({wallId,thicknessMm:wall.thicknessMm,layers:parts.map(({name,mm,eurM3})=>({name:name.trim(),mm,...(eurM3===undefined?{}:{eurM3})}))});
  return {...project,extensions:{...project.extensions,[field]:{version:1,records}}};
 }
 function profile(wall,parts){
  const W=window.FloorPlanWallGeometry,axis=W.centreline(wall,window.FloorPlanCore.WALL_PATH);
  let edge=wall.thicknessMm/2;
  return parts.map(part=>{
   const a=W.offsetMiter(axis,edge);
   edge-=part.mm;
   return [...a,...W.offsetMiter(axis,edge).reverse()];
  });
 }
 // Closed cells in project millimetres, Z up. Neighbouring cells share their cut faces.
 function cells(project,wall,parts){
  const W=window.FloorPlanWallGeometry,opts=window.FloorPlanCore.WALL_PATH;
  if(!validParts(parts,wall.thicknessMm))return [];
  const holes=project.openings.filter(o=>o.wallId===wall.id);
  if(W.faceAreas(wall,holes,opts).status!=='ok')return [];
  const spans=W.profileSpans(wall,holes,opts),out=[];
  for(const [layer,poly] of profile(wall,parts).entries()){
   const n=poly.length;
   for(const {index:i,length,segments} of spans){
    const at=(a,b,t,z)=>[a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,z];
    for(const seg of segments){
     const l=(seg.offsetX-seg.width/2)/length,r=(seg.offsetX+seg.width/2)/length;
     const ring=(u,v)=>[at(poly[i],poly[i+1],l,u),at(poly[n-i-1],poly[n-i-2],l,u),
      at(poly[n-i-1],poly[n-i-2],r,v),at(poly[i],poly[i+1],r,v)];
     out.push({layer,vertices:[...ring(seg.bottomY,seg.bottomY),...ring(seg.topYLeft,seg.topYRight)]});
    }
   }
  }
  return out;
 }
 // Partition the union by wall order. Each earlier solid owns its overlap once.
 function jointTakeoff(project,wall,parts,blocks){
  const area=p=>p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a[0]*b[1]-a[1]*b[0]},0)/2;
  const prism=b=>{
   const p=b.vertices.slice(0,4).map(v=>v.slice(0,2));
   if(area(p)<0)p.reverse();
   const [a,,,d]=b.vertices.slice(4);
   const dx=d[0]-a[0],dy=d[1]-a[1],s=(d[2]-a[2])/(dx*dx+dy*dy);
   const h=d[2]===a[2]?a[2]:[s*dx,s*dy,a[2]-s*(dx*a[0]+dy*a[1])];
   return {p,z:b.vertices[0][2],h,layer:b.layer};
  };
  const at=(f,v)=>typeof f==='number'?f:f[0]*v[0]+f[1]*v[1]+f[2];
  // Match Manifold.hull's upper surface. A mitred span may have a
  // twisted roof. Clip each layer against the same full-width triangles.
  function prisms(w,blocks){
   if(!w.curve || (w.heightEndMm??w.heightMm)===w.heightMm)return blocks.map(prism);
   const full=cells(project,w,[{name:'core',mm:w.thicknessMm}]);
   if(!full.length)return [];
   return blocks.flatMap((block,i)=>{
    const roof=full[i%full.length].vertices.slice(4);
    if(roof[0][2]===roof[3][2])return [prism(block)];
    const {upperTriangles,roofPlane}=window.FloorPlanWallGeometry;
    const triangles=upperTriangles(roof).map(ids=>ids.map(j=>roof[j]));
    const base=prism(block);
    return triangles.flatMap(tri=>{
     const h=roofPlane(...tri);
     if(area(tri)<0)tri.reverse();
     let p=base.p;
     for(let j=0;j<3;j++)p=split(p,tri[j],tri[(j+1)%3])[0];
     return area(p)>1e-6?[{...base,p,h}]:[];
    });
   });
  }
  if(wall.status==='demolished'||!blocks.length)return null;
  let pieces=prisms(wall,blocks);
  if(!pieces.length)return null;
  function split(poly,a,b){
   const side=v=>(b[0]-a[0])*(v[1]-a[1])-(b[1]-a[1])*(v[0]-a[0]);
   const inside=[],outside=[];
   for(let i=0;i<poly.length;i++){
    const u=poly[i],v=poly[(i+1)%poly.length],x=side(u),y=side(v);
    (x>=0?inside:outside).push(u);
    if((x>=0)!==(y>=0)){
     const t=x/(x-y),pt=[u[0]+t*(v[0]-u[0]),u[1]+t*(v[1]-u[1])];
     inside.push(pt);outside.push(pt);
    }
   }
   return [inside,outside];
  }
  // A sloping elevation is an affine function ax + by + c. Split at
  // crossings before integrating each triangle at its three vertices.
  function clip(p,low,high){
   const q=[];
   for(let i=0;i<p.length;i++){
    const u=p[i],v=p[(i+1)%p.length],x=at(high,u)-at(low,u),y=at(high,v)-at(low,v);
    if(x>=0)q.push(u);
    if((x>=0)!==(y>=0)){
     const t=x/(x-y);q.push([u[0]+t*(v[0]-u[0]),u[1]+t*(v[1]-u[1])]);
    }
   }
   return q;
  }
  function volume({p,z,h}){
   let total=0;
   for(let i=2;i<p.length;i++){
    const tri=[p[0],p[i-1],p[i]];
    total+=area(tri)*tri.reduce((n,v)=>n+Math.max(0,at(h,v)-at(z,v)),0)/3;
   }
   return total;
  }
  function subtract(a,b){
   if([0,1].some(k=>Math.max(...a.p.map(v=>v[k]))<=Math.min(...b.p.map(v=>v[k]))||Math.min(...a.p.map(v=>v[k]))>=Math.max(...b.p.map(v=>v[k]))))return [a];
   let p=a.p;
   const result=[];
   for(let i=0;i<b.p.length;i++){
    const [inside,outside]=split(p,b.p[i],b.p[(i+1)%b.p.length]);
    if(area(inside)<1e-6)return [a];
    if(area(outside)>1e-6)result.push({...a,p:outside});
    p=inside;
   }
   // Below b and above b, restricted to the original vertical interval.
   function keep(poly,z,h){
    const visible=clip(poly,z,h);
    if(area(visible)>1e-6&&visible.some(v=>at(h,v)>at(z,v)+1e-8))result.push({...a,p:visible,z,h});
   }
   if(p.every(v=>at(a.h,v)<=b.z))return [a];
   if(p.every(v=>at(b.h,v)<=at(a.z,v)))return [a];
   if(b.z>0){
    keep(clip(p,a.h,b.z),a.z,a.h);
    keep(clip(p,b.z,a.h),a.z,b.z);
   }
   if(p.every(v=>at(a.z,v)>=at(b.h,v)))keep(p,a.z,a.h);
   else{
    keep(clip(p,a.z,b.h),b.h,a.h);
    keep(clip(p,b.h,a.z),a.z,a.h);
   }
   return result;
  }
  for(const w of project.walls){
   if(w.id===wall.id)break;
   if(w.status==='demolished')continue;
   const cuts=cells(project,w,[{name:'core',mm:w.thicknessMm}]);
   if(!cuts.length)return null;
   for(const box of prisms(w,cuts)){
    pieces=pieces.flatMap(piece=>subtract(piece,box));
    if(pieces.length>10000)return null;
   }
  }
  const layers=parts.map(part=>({...part,volumeM3:0}));
  for(const cell of pieces)layers[cell.layer].volumeM3+=volume(cell)/1e9;
  for(const layer of layers)layer.netEUR=layer.eurM3===undefined?null:Math.round(layer.eurM3*layer.volumeM3*100)/100;
  return {pieces,layers};
 }
 function drawCells(canvas,blocks,bar,reverse){
  const ctx=canvas.getContext('2d');ctx.resetTransform();ctx.clearRect(0,0,840,380);
  if(!blocks.length)return;
  const faces=[],sign=reverse?-1:1;
  let left=Infinity,right=-Infinity,low=Infinity,high=-Infinity;
  for(const {vertices,layer} of blocks){
   const pts=vertices.map(([x,y,z])=>{
    const u=sign*(.866*x-.5*y),d=sign*(.5*x+.866*y),v=.4*d-.916*z;
    left=Math.min(u,left);right=Math.max(u,right);low=Math.min(low,v);high=Math.max(high,v);
    return [u,v,.916*d+.4*z];
   });
   for(const ids of [[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]){
    const points=ids.map(i=>pts[i]);
    faces.push({points,layer,depth:points.reduce((d,p)=>d+p[2],0)});
   }
  }
  const scale=Math.min(810/(right-left),350/(high-low));
  ctx.translate(420,190);ctx.scale(scale,scale);ctx.translate(-(left+right)/2,-(low+high)/2);
  ctx.strokeStyle='#30252888';ctx.lineWidth=.6/scale;
  for(const {points,layer} of faces.sort((a,b)=>a.depth-b.depth)){
   ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x,y);
   ctx.closePath();ctx.fillStyle=bar.children[layer].style.background;ctx.fill();ctx.stroke();
  }
 }
 function record(format,report){
  const app=window.FloorPlanApp;
  if(!app?.project)return;
  imports.set(app.entryId,{project:app.project.id,format,report:structuredClone(report)});
 }
 function mount({app,el,btn,tx,chips,closePanel}){
  if(window.RUBIK_DELIVERY)return;
  const exportIfc=btn(tx('Exportar IFC · muros, huecos, estancias, forjados y escalera','Export IFC · walls, openings, rooms, slabs and stairs','导出 IFC · 墙体、洞口、房间、楼板和楼梯'),chips,'chip mod-action');
  exportIfc.id='modIfcExport';
  exportIfc.title=tx('No incluye muebles, materiales ni capas. El forjado es el que se dibuja en 3D, sin valor estructural. Conserva también el proyecto de RUBIK.','Furniture, materials and layers are not included. The slab is the one drawn in 3D, with no structural meaning. Keep the RUBIK project too.','不含家具、材料和构造层。楼板仅为三维示意，无结构含义。请同时保留 RUBIK 项目。');
  exportIfc.onclick=()=>{
   try{
    const building=window.FloorPlanBuildingUI?.snapshot?.(),levels=building?.levels||[{name:'Planta',project:app.project,elevationMm:0,offsetMm:{x:0,y:0}}];
    const url=URL.createObjectURL(new Blob([window.RubikIfcExport(levels,building?.stairs)],{type:'application/x-step'}));
    const a=document.createElement('a');a.href=url;a.download='RUBIK-muros.ifc';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
   }catch(e){window.alert(e.message);}
  };
  const entry=app.entryId,id=app.project.id;
  const level=app.levelContext?.levelId;
  const current=()=>app.entryId===entry&&app.project.id===id&&app.levelContext?.levelId===level;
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
  const selection=selected();
  if(selection?.kind==='room'&&app.project.rooms.some(r=>r.id===selection.id)){
   const measure=btn(tx('Medir paredes de la estancia','Measure room walls','测量房间墙面'),chips,'chip mod-action');
   measure.id='modRoomMeasure';
   measure.onclick=()=>{
    const active=selected();
    if(!current()||active?.kind!=='room'||active.id!==selection.id||!app.project.rooms.some(r=>r.id===active.id))return closePanel();
    closePanel();FloorPlanQuantityUI.open();
    const scope=document.querySelector('#wallScope');
    if(scope){scope.value=active.id;scope.dispatchEvent(new Event('change'));}
   };
   if(window.FloorPlanSurfaceUI){
   const finish=btn(tx('Acabado del suelo','Floor finish','地面饰材'),chips,'chip mod-action');
   finish.id='modRoomFinish';
   finish.onclick=()=>{
    if(!current()||selected()?.kind!=='room'||selected()?.id!==selection.id)return closePanel();
    closePanel();FloorPlanSurfaceUI.open({kind:'floor',id:selection.id});
   };
   }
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
    el('p',tx('Capas de A a B. Las capas con tarifa pasan al presupuesto. En muros nuevos sustituyen la partida por superficie del muro.','Layers from A to B. Priced layers enter the budget and replace the new partition area for this wall.','从 A 至 B 的图层。有价格的图层将计入预算。'),dialog);
    const snapshot=JSON.stringify(app.project);
    const ext=app.project.extensions?.[field];
    const record=Array.isArray(ext?.records)&&ext.records.find(r=>r?.wallId===wall.id);
    const existing=ext?.version===1&&validParts(record?.layers,wall.thicknessMm)?record.layers:null;
    if(record&&!existing)el('strong',tx('Revisa la composición. El espesor ya no coincide.','Review layers after thickness change.','厚度已变化，请检查图层。'),dialog);
    const rows=el('div',undefined,dialog),bar=el('div',undefined,dialog,'mod-layer-bar'),status=el('output',undefined,dialog);
    const canvas=el('canvas',undefined,dialog);
    canvas.width=840;canvas.height=240;canvas.style.width='100%';
    canvas.setAttribute('aria-label',tx('Sección horizontal continua, sin huecos','Continuous plan section, without openings','连续水平截面，不含洞口'));
    const caption=el('small',canvas.getAttribute('aria-label'),dialog);
    const preview=el('canvas',undefined,dialog);preview.width=840;preview.height=380;preview.style.width='100%';
    preview.setAttribute('aria-label',tx('Despiece 3D con huecos','3D cells with openings','三维墙体分层'));
    const flip=btn(tx('Ver cara opuesta','Opposite face','查看反面'),dialog);
    let reverse=false,blocks=[],joint=null;
    flip.onclick=()=>{reverse=!reverse;drawCells(preview,blocks,bar,reverse)};
    const estimate=el('div',undefined,dialog,'mod-takeoff');
    const add=btn(tx('Añadir capa','Add layer','添加图层'),dialog);
    const data=()=>[...rows.children].map(r=>({name:r.children[0].value.trim(),mm:r.children[1].valueAsNumber,...(r.children[3].value||r.children[3].validity.badInput?{eurM3:r.children[3].valueAsNumber}:{})}));
    function update(){
     const parts=data(),delta=wall.thicknessMm-parts.reduce((n,r)=>n+r.mm,0);
     const valid=validParts(parts,wall.thicknessMm);
     add.disabled=parts.length>=64;
     status.textContent=valid?tx('Espesor completo','Thickness matched','厚度匹配'):tx('Por ajustar','Remaining','差值')+' '+(Number.isFinite(delta)?Number(delta.toFixed(3)):'—')+' mm';
     estimate.replaceChildren();
     const amounts=layerVolumes(app.project,wall,parts,q.faceNetAreaM2);
     if(amounts){
      el('small',tx('Volumen orientativo por capa · área neta a mitad de capa × espesor, sin ajustar encuentros.','Estimated layer volumes · net mid-layer area × thickness, excluding joint corrections.','估算体积，未校正接缝。'),estimate);
      for(const row of amounts)el('div',row.name+' · '+row.estimatedM3.toLocaleString(undefined,{maximumSignificantDigits:5})+' m³',estimate);
     }
     bar.replaceChildren();
     parts.forEach((r,i)=>{
      const seg=el('span',undefined,bar);seg.title=r.name+' · '+r.mm+' mm';
      seg.style.flexGrow=String(Math.max(r.mm||0,0));seg.style.background=['#783B4B','#28676b','#c79b61','#77818a'][i%4];
     });
     canvas.hidden=caption.hidden=!valid;
     if(valid){
      const polys=profile(wall,parts),points=polys.flat();
      const bounds=axis=>points.reduce(([lo,hi],p)=>[Math.min(lo,p[axis]),Math.max(hi,p[axis])],[Infinity,-Infinity]);
      const [x,x2]=bounds('x'),[y,y2]=bounds('y');
      const scale=Math.min(810/(x2-x),210/(y2-y));
      const ctx=canvas.getContext('2d');ctx.resetTransform();ctx.clearRect(0,0,840,240);
      ctx.translate(420,120);ctx.scale(scale,scale);ctx.translate(-(x+x2)/2,-(y+y2)/2);
      polys.forEach((poly,i)=>{
       ctx.fillStyle=bar.children[i].style.background;ctx.beginPath();
       for(const p of poly)ctx.lineTo(p.x,p.y);
       ctx.closePath();ctx.fill();
      });
     }
     blocks=valid?cells(app.project,wall,parts):[];
     joint=valid?jointTakeoff(app.project,wall,parts,blocks):null;
     if(joint){
      estimate.replaceChildren();
      el('small',tx('Encuentros asignados al primer muro del plano. Coste neto orientativo, sin merma ni impuestos.','Earlier walls own overlaps. Estimated net cost before waste and taxes.','交接部分仅归首墙，估价不含损耗和税。'),estimate);
      for(const row of joint.layers)el('div',row.name+' · '+row.volumeM3.toFixed(5)+' m³ · '+(row.netEUR===null?'—':row.netEUR.toFixed(2)+' €'),estimate);
     }
     preview.hidden=flip.hidden=!blocks.length;
     drawCells(preview,blocks,bar,reverse);
     save.disabled=!valid;exportBtn.disabled=!valid;
    }
    function row(name,mm,eurM3){
     const line=el('div',undefined,rows,'mod-layer');
     const label=el('input',undefined,line);label.value=name;label.maxLength=80;label.setAttribute('aria-label',tx('Capa','Layer','图层'));
     const width=el('input',undefined,line);width.type='number';width.step='any';width.min='0.001';width.value=mm;width.setAttribute('aria-label','mm');
     const remove=btn('×',line);remove.setAttribute('aria-label',tx('Eliminar capa','Remove layer','删除图层'));
     const rate=el('input',undefined,line);rate.type='number';rate.min='0';rate.max='1000000000';rate.step='any';rate.placeholder='€/m³';rate.setAttribute('aria-label',tx('Precio neto por m³','Net rate per m³','每立方米单价'));
     rate.style.gridColumn='1/-1';rate.value=eurM3??'';
     remove.onclick=()=>{if(rows.children.length>1)line.remove();update();};
    }
    for(const part of existing||[{name:tx('Núcleo','Core','芯层'),mm:wall.thicknessMm}])row(part.name,part.mm,part.eurM3);
    add.onclick=()=>{row('',0);update();rows.lastChild.firstChild.focus();};
    const save=btn(tx('Guardar en proyecto','Save to project','保存到项目'),dialog,'btn primary');
    save.onclick=()=>{
     const saved=current()&&app.applyExtension(p=>{
      if(JSON.stringify(p)!==snapshot)return {ok:false};
      const next=revised(p,wall.id,data());
      return {ok:!!next,project:next};
     },{requireSave:true,requireCurrentLibrary:true});
     if(saved?.ok)dialog.close();
     else status.textContent=tx('No se guardó. Comprueba el proyecto y vuelve a abrir el muro.','Not saved. Check project and reopen the wall.','未保存，请重新打开墙体。');
    };
    download(dialog,'rubik-layers.json',()=>({wallId:wall.id,thicknessMm:wall.thicknessMm,layers:data(),cellsMmZUp:blocks,joint,estimates:layerVolumes(app.project,wall,data(),q.faceNetAreaM2)}));
    const exportBtn=dialog.lastChild;
    const solid=btn(tx('Unir muros de la planta · OBJ','Union of storey walls · OBJ','合并本层墙体 · OBJ'),dialog,'btn');
    const info=el('p','',dialog);
    solid.onclick=async()=>{
     solid.disabled=true;
     try{
      const {wallUnion}=await import('./wall-union.mjs');
      const result=await wallUnion(JSON.parse(snapshot));
      if(!current()||!dialog.open||JSON.stringify(app.project)!==snapshot)throw Error();
      const url=URL.createObjectURL(new Blob([result.obj],{type:'text/plain'}));
      const link=document.createElement('a');link.download='rubik-muros-mm.obj';link.href=url;link.click();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
      info.textContent=result.volumeM3.toFixed(5)+' m³';
     }catch{info.textContent=tx('No se pudo unir la planta. Revisa los muros y vuelve a abrir el inspector.','Cannot merge. Check the walls and reopen.','合并失败。');}
     finally{solid.disabled=false;}
    };
    rows.oninput=update;update();
   };
   const qty=btn(tx('Medir este muro','Measure this wall','测量这面墙'),chips,'chip mod-action');
   qty.onclick=()=>{
    if(!current()||selectedWall()?.id!==w.id)return closePanel();
    closePanel();FloorPlanQuantityUI.open({singleWallId:w.id});
   };
   if(window.FloorPlanSurfaceUI&&w.status!=='demolished'){
    const finish=btn(tx('Acabado de este muro','Finish this wall','墙面饰材'),chips,'chip mod-action');
    finish.id='modWallFinish';
    finish.onclick=()=>{
     if(!current()||selectedWall()?.id!==w.id||selectedWall()?.status==='demolished')return closePanel();
     closePanel();FloorPlanSurfaceUI.open({kind:'wall',wallId:w.id});
    };
   }
  }
  const count=window.RubikViews?.wallSelection().size||0;
  if(count>1){
   const group=btn(tx('Medir muros marcados','Measure marked walls','测量标记墙体')+' ('+count+')',chips,'chip mod-action');
   group.id='modMeasureGroup';
   group.onclick=()=>{
    if(!current()||!RubikViews.wallSelection().size)return closePanel();
    closePanel();FloorPlanQuantityUI.open({selectedOnly:true});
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
    for(const [label,value] of [[tx('Muros','Walls','墙'),r.walls],[tx('Estancias','Rooms','房间'),r.rooms],[tx('Puertas','Doors','门'),r.openings?.door],[tx('Ventanas','Windows','窗'),r.openings?.window],[tx('Pasos','Passages','通道'),r.openings?.opening],[tx('Sin ubicar','Unplaced','未定位'),r.unplaced??r.skippedOpenings],[tx('Muros omitidos','Omitted walls','省略墙体'),r.omittedWalls||null],[tx('Estancias omitidas','Omitted rooms','省略房间'),r.omittedRooms||null],[tx('Unidades','Units','单位'),r.units]]){
     if(value!=null)el('p',label+' · '+value,d);
    }
    if(r.imported>1)el('strong',tx('Plantas importadas','Imported storeys','导入楼层')+' · '+r.imported,d);
    else if(r.storeys>1)el('strong',tx('Cota estimada importada','Imported estimated elevation','导入标高')+' · '+(r.baseMm/1000).toLocaleString(document.documentElement.lang||'es',{maximumFractionDigits:6,useGrouping:false})+' m',d);
    if(r.assumedUnits||r.editedRubik||r.unplaced||r.skippedOpenings)el('strong',tx('Revisa unidades, capas y elementos sin ubicar.','Check units, layers and unplaced elements.','检查单位、图层和未定位构件。'),d);
    el('small',tx('DXF 2D con altura inicial para RUBIK. Las curvas se dividen en tramos.','2D DXF with start heights for RUBIK. Curves are segmented.','二维 DXF 包含起始高度，曲线会分段。'),d);
    const cad=btn(tx('Exportar planta actual en DXF','Export current plan to DXF','导出当前楼层 DXF'),d);
    cad.onclick=()=>{if(current())window.RubikExportMeasuredDxf();};
    download(d,'rubik-'+origin.format+'.json',()=>origin);
   };
  }
 }
 function pricedLayers(project){
  const ext=project.extensions?.[field],out=[];
  if(ext?.version!==1||!Array.isArray(ext.records))return out;
  for(const w of project.walls){
   if(w.status==='demolished')continue;
   const parts=ext.records.find(r=>r?.wallId===w.id)?.layers;
   if(!validParts(parts,w.thicknessMm)||!parts.some(l=>l.eurM3!==undefined))continue;
   const take=jointTakeoff(project,w,parts,cells(project,w,parts));
   if(take)out.push({wall:w,layers:take.layers});
  }
  return out;
 }
 if(typeof module==="object"&&module.exports)module.exports={pricedLayers,revised};
 window.RubikModInspector={pricedLayers,record,mount,revised,profile,takeoff,layerVolumes,cells,jointTakeoff};
 })(typeof module==='object'&&module.exports?{FloorPlanCore:require('./project-core.js'),FloorPlanWallGeometry:require('./wall-geometry-core.js')}:window);
