async function revisionScene({T,loader,SurfaceRenderer,credits,abort,project,s,current,draw}){
 let loaded=0,proxies=0,textured=0;
 const floorCache=Object.create(null);
 const scene=new T.Scene();scene.background=new T.Color(0xf4f3ef);
 scene.add(new T.HemisphereLight(0xffffff,0xdfd7c9,2));
 const light=new T.DirectionalLight(0xffffff,2);light.position.set(1,2,-1);scene.add(light);
 const g=FloorPlanCore.geometry(project);
 const materials=new Map(project.materials.map(m=>[m.id,m]));
 const walls=new Map(project.walls.map(w=>[w.id,w]));
 const rooms=new Map(project.rooms.map(r=>[r.id,materials.get(r.floorMaterialId)]));
 // Only fetch verified library maps for surfaces used by this revision.
 const library=window.FloorPlanSurfaces;
 const surfaces=new SurfaceRenderer(T,{get:id=>library?.get(id),status:new Map(),notify:()=>{}});
 const mapped=new T.Group();scene.add(mapped);
 const stop=()=>surfaces.disposeAll();
 abort.signal.addEventListener('abort',stop,{once:true});
 const copy={...project,objects:structuredClone(project.objects)};
 const objects=new Map(FloorPlanCore.editing(()=>copy).furniture.map(o=>[o.id,o]));
 const furniture=new T.Group();scene.add(furniture);
 const pane=new T.MeshStandardMaterial({color:0x9bd5df,transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide});
 let built=0,curvedMaps=0;
 function add(geo,color,wall){
  const finish=wall&&surfaces.get(materials.get(wall.surfaceMaterialId));
  if(finish){
   if(geo.hasAttribute('uv')&&wall.curve&&geo.getAttribute('normal')&&geo.index){
    curvedMaps++;
    finish.side=T.DoubleSide;mapped.add(new T.Mesh(geo,finish));return;
   }
   const dx=wall.end.x-wall.start.x,dz=wall.end.y-wall.start.y,len=Math.hypot(dx,dz)||1;
   const pos=geo.getAttribute('position'),uv=[];
   for(let j=0;j<pos.count;j++){
    const along=((pos.getX(j)-wall.start.x)*dx+(pos.getZ(j)-wall.start.y)*dz)/len;
    uv.push(along/1000,pos.getY(j)/1000);
   }
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   finish.side=T.DoubleSide;mapped.add(new T.Mesh(geo,finish));return;
  }
  scene.add(new T.Mesh(geo,new T.MeshStandardMaterial({color,side:T.DoubleSide})));
 }
 function extrusion(poly,base,depth,color,wall){
  const shape=new T.Shape(poly.map(([u,v])=>new T.Vector2(u,-v)));
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false});
  geo.rotateX(-Math.PI/2);geo.translate(0,base,0);add(geo,color,wall);
 }
 function piece(r,base,top){
  if(!(top>base))return;
  const wall=walls.get(r.wallId||r.id),color=materials.get(wall?.surfaceMaterialId)?.appearance?.color||0xb7afac;
  const data=FloorPlanCore.pieceMesh(r,base,top);
  if(!data)return extrusion(r.poly,base*1000,(top-base)*1000,color,wall);
  if(!data.positions.length)return;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(data.positions,3));
  // Reuse the editor's continuous path UVs and smooth normals across facet seams.
  const metres=window.FloorPlanWallGeometry.TEXTURE_TILE_MM/1000;
  geo.setAttribute('uv',new T.Float32BufferAttribute(data.uvs.map(v=>v*metres),2));
  geo.setAttribute('normal',new T.Float32BufferAttribute(data.normals,3));
  geo.setIndex(Array.from(data.indices));add(geo,color,wall);
 }
 try{
  for(const r of s.rooms){
   const material=rooms.get(r.id),a=material?.appearance,external=surfaces.get(material);
   const m=external||window.RubikRevisionFloor?.(a,floorCache);
   if(!external&&!m?.map){extrusion(r.poly,-10,10,a?.color||0xdac7ac);continue;}
   const shape=new T.Shape(r.poly.map(([u,v])=>new T.Vector2(u,-v)));
   const floor=new T.ExtrudeGeometry(shape,{depth:10,bevelEnabled:false});
   // Geometry in mm, matching the editor's metre-based texture repeats.
   const uv=floor.getAttribute('uv');
   for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)/1000,uv.getY(j)/1000);
   floor.rotateX(-Math.PI/2);floor.translate(0,-10,0);
   m.side=T.DoubleSide;(external?mapped:scene).add(new T.Mesh(floor,m));if(!external)textured++;
  }
  for(const r of g.walls)piece(r,0,r.height);
  const openings=[...g.doors,...g.slides].map(d=>d.rect).concat(g.windows,g.voids);
  for(const r of openings)if(!r.curvedHost){
   piece(r,0,Math.min(r.sill,r.height));piece(r,r.head,r.height);
  }
  for(const r of g.wallInfills||[])piece(r,r.yb||0,r.yt??r.height);
  for(const r of s.objects){
   const o=objects.get(r.id);
   if(abort.signal.aborted||!current())return;
   if(o.assetRef){
    const entry=FloorPlanAssets.resolve(window.FloorPlanAssetUI?.entries||[],o.assetRef);
    if(FloorPlanAssets.canUse(entry,o)){
     try{
      const asset=await loader.load(entry,{signal:abort.signal});
      const model=asset.scene,dim=asset.dimensionsMm;
      model.scale.set(1000*o.size.widthMm/dim.width,1000*(o.size.heightMm||o.heightMm||dim.height)/dim.height,1000*o.size.depthMm/dim.depth);
      model.position.set(o.position.x,o.elevationMm||0,o.position.y);
      model.rotation.y=-(o.rotationDeg||0)*Math.PI/180;
      scene.add(model);loaded++;
      if(asset.attribution)credits.add(asset.attribution);
      continue;
     }catch{if(abort.signal.aborted)return;}
    }
   }
   if(!o.assetRef&&window.RubikRevisionFurniture){
    const model=window.RubikRevisionFurniture(copy,o,pane);
    furniture.add(model);
    if(model.userData.proxy)proxies++;else built++;
    continue;
   }
   proxies++;
   extrusion(r.poly,o.elevationMm||0,o.size.heightMm||o.heightMm||750,o.color||0x538889);
  }
  if(!current()||abort.signal.aborted)return;
  const records=[...surfaces.cache.values()];
  await Promise.all(records.map(r=>r.promise));
  if(abort.signal.aborted||!current())return;
  const verified=records.filter(r=>r.state==='ready').length;
  return await draw({scene,verified,loaded,built,proxies,textured,curvedMaps,missing:records.length>verified});
 }finally{
  abort.signal.removeEventListener('abort',stop);
  scene.remove(mapped);mapped.traverse(o=>o.geometry?.dispose());stop();
  // Furniture shares the editor material cache. Only dispose its own geometry.
  scene.remove(furniture);furniture.traverse(o=>o.geometry?.dispose());pane.dispose();
  loader.dispose(scene);
 }
}
window.RubikRevisionMovie=async function(saved,current,progress){
 const project=JSON.parse(saved.project);
 if(project.id!==saved.projectId||saved.view?.roomId)throw Error('overview required');
 const [T,loader,{SurfaceRenderer}]=await Promise.all([import('three'),import('./asset-loader.mjs'),import('./surface-renderer.mjs')]);
 const abort=new AbortController(),credits=new Set();
 const timer=setInterval(()=>{if(!current())abort.abort()},250);
 try{
  const levels=saved.levels||[{name:'',project}];
  if(!levels.some(l=>l.project.id===project.id))throw Error('missing active floor');
  let proxies=0,missing=false;
    const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=720;
    const g=canvas.getContext('2d'),renderer=new T.WebGLRenderer({antialias:true});
    let stream,rec;
    try{
     renderer.setSize(1280,720);
     stream=canvas.captureStream(24);
     rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:5000000});
     const chunks=[];let failed=false;
     const done=new Promise(resolve=>{rec.onstop=resolve;rec.onerror=()=>{failed=true;resolve()}});
     rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
     for(const [index,level] of levels.entries()){
      const project=level.project;
      if(!current())throw Error('cancelled');
      credits.clear();
      await revisionScene({T,loader,SurfaceRenderer,project,credits,abort,current,s:FloorPlanVariants.comparisonFrame([project]).scenes[0],
       draw:async data=>{
        const {scene}=data;proxies+=data.proxies;missing||=data.missing;
    const box=new T.Box3().setFromObject(scene);
    if(box.isEmpty()||!current())throw Error('empty');
    const sphere=box.getBoundingSphere(new T.Sphere()),target=sphere.center,r=Math.max(1000,sphere.radius);
    const camera=new T.PerspectiveCamera(36,16/9,r*.01,r*10);
     const tag=saved.slot+' · '+saved.revision.slice(0,8);
     const lines=[level.name?tag+" · "+(index+1)+"/"+levels.length+" · "+level.name:tag,...credits];
     const frames=144;
     for(let i=0;i<frames;i++){
      if(!current()||failed||renderer.getContext().isContextLost())throw Error('cancelled');
      const t=i/(frames-1),angle=2*Math.PI*t+Math.PI/4,elevation=.66+.58*Math.sin(Math.PI*t)**2;
      camera.position.setFromSphericalCoords(r*3.85,Math.PI/2-elevation,angle).add(target);
      camera.lookAt(target);renderer.render(scene,camera);
      if(!i&&!index)rec.start();
      g.drawImage(renderer.domElement,0,0);
      g.fillStyle='#381c28';g.fillRect(0,720-26*lines.length-12,1280,26*lines.length+12);
      g.fillStyle='white';g.font='18px sans-serif';
      lines.forEach((v,j)=>g.fillText(String(v),18,720-26*(lines.length-j-1)-13,1240));
      progress(Math.round(100*(index+t)/levels.length));
      await new Promise(resolve=>setTimeout(resolve,1000/18));
     }
       }});
     }
     rec.stop();await done;
     if(!chunks.length||failed||!current())throw Error('failed');
     return {blob:new Blob(chunks,{type:'video/webm'}),proxies,missing};
    }finally{
     if(rec?.state==='recording')rec.stop();
     stream?.getTracks().forEach(track=>track.stop());
     renderer.dispose();renderer.forceContextLoss();
    }

 }finally{clearInterval(timer);abort.abort()}
};
window.RubikHistory=function({tx,local,el,btn,fields,first,second,show,result,note,store,loadRows,refreshActive}){
 const strip=el('div',undefined,null,'rev-strip');
 fields.before(strip);
 const selects=[first,second];
 function sync(){
  for(const b of strip.querySelectorAll('[data-side]')){
   b.setAttribute('aria-pressed',String(selects[b.dataset.side].value===b.dataset.id));
  }
  result.replaceChildren();
 }
 selects.forEach(s=>s.addEventListener('change',sync));
 async function preview(canvas,id){
  const row=await store.get(id);
  if(!canvas.isConnected)return;
  const {scenes:[s],viewBox:[x,y,w,h]}=FloorPlanVariants.comparisonFrame([JSON.parse(row.project)]);
  const c=canvas.getContext('2d'),k=Math.min(210/w,116/h);
  c.translate(112,64);c.scale(k,k);c.translate(-x-w/2,-y-h/2);
  for(const [items,color] of [[s.rooms,'#eadfca'],[s.walls,'#28383c'],[s.objects,'#729695']]){
   c.fillStyle=color;
   for(const {poly} of items){c.beginPath();for(const p of poly)c.lineTo(...p);c.fill();}
  }
 }
 function timeline(rows){
  strip.replaceChildren();
  const observer=new IntersectionObserver(entries=>{
   for(const e of entries)if(e.isIntersecting){
    observer.unobserve(e.target);
    preview(e.target,e.target.dataset.id).catch(()=>e.target.hidden=true);
   }
  },{root:strip});
  for(const row of [...rows].sort((a,b)=>b.at.localeCompare(a.at))){
   const card=el('div',undefined,strip);
   const canvas=el('canvas',undefined,card);
   canvas.width=224;canvas.height=128;canvas.dataset.id=row.id;observer.observe(canvas);
   el('strong',row.slot+' · '+row.revision.slice(0,5),card);
   el('small',new Date(row.at).toLocaleString(),card);
   selects.forEach((s,i)=>{
    const b=btn(i?'B':'A',card);
    b.dataset.side=i;b.dataset.id=row.id;
    b.onclick=()=>{s.value=row.id;sync();};
   });
   const restore=btn(tx('Restaurar copia','Restore copy','恢复副本'),card);
   restore.onclick=async()=>{
    if(!confirm(tx('¿Crear otra revisión sin sustituir el proyecto abierto?','Create another revision without replacing the open project?','创建新版本并保留当前项目？')))return;
    restore.disabled=true;
    try{
     const id=await store.restoreRevision(row.id,row.entryId);
     await refreshActive();await loadRows();first.value=row.id;second.value=id;sync();
     note.textContent=tx('Copia creada. El borrador sigue intacto.','Copy created. Draft unchanged.','已创建副本，草稿未更改。');
    }catch{restore.disabled=false;note.textContent=tx('Error al restaurar','Restore failed','恢复失败');}
   };
  }
  sync();
 }
 function inspect({plans,projects,saved,scenes,viewBox}){
  const comparison=FloorPlanRevisionCompare.compare(...projects,{relation:'library-variant'});
  const labels={added:tx('Añadidos','Added','新增'),modified:tx('Modificados','Modified','修改'),removed:tx('Eliminados','Removed','删除')};
  const names={wall:tx('Muro','Wall','墙'),room:tx('Estancia','Room','房间'),opening:tx('Hueco','Opening','洞口'),object:tx('Mueble','Furniture','家具'),material:tx('Material','Material','材料')};
  const bar=el('div',undefined,result,'rev-bar');plans.before(bar);
  const list=el('div',undefined,result,'rev-list');
  const msg=el('p',undefined,result);msg.setAttribute('role','status');
  let lines=[];
  const currency=saved[0].budget?.currency;
  if(/^[A-Z]{3}$/.test(currency)&&currency===saved[1].budget?.currency){
   try{lines=FloorPlanRevisionBudget.compareBudgets({comparison,beforeProject:projects[0],afterProject:projects[1],beforeBudget:saved[0].budget,afterBudget:saved[1].budget}).lines;}
   catch{lines=[];}
  }
  const eligible=l=>l.delta&&!l.change.includes('price')&&[l.before,l.after].filter(Boolean).every(side=>side.reviewed);
  const money=n=>new Intl.NumberFormat(undefined,{style:'currency',currency,signDisplay:'always'}).format(n);
  function locate(key){
   const keys=new Set(Array.isArray(key)?key:[key]);
   const parts=[];
   for(const p of plans.querySelectorAll('polygon')){
    p.classList.toggle('rev-hit',keys.has(p.dataset.key));
    if(keys.has(p.dataset.key))parts.push(p.getBBox());
   }
   let box=viewBox;
   if(parts.length){
    const x=Math.min(...parts.map(p=>p.x)),y=Math.min(...parts.map(p=>p.y));
    box=[x-800,y-800,Math.max(...parts.map(p=>p.x+p.width))-x+1600,Math.max(...parts.map(p=>p.y+p.height))-y+1600];
   }
   for(const svg of plans.querySelectorAll('svg'))svg.setAttribute('viewBox',box.join(' '));
   msg.textContent=key&&!parts.length?tx('Sin geometría localizable','No matching geometry','无可定位几何体'):'';
  }
  btn(tx('Ver todo','Show all','显示全部'),bar).onclick=()=>{locate(null);for(const b of list.children)b.hidden=false;};
  for(const [type,label] of Object.entries(labels)){
   const rows=comparison.changes.filter(c=>c.change===type);
   const filter=btn(label+' · '+rows.length,bar);filter.disabled=!rows.length;
   filter.onclick=()=>{locate(null);for(const b of list.children)b.hidden=b.dataset.type!==type;};
   for(const c of rows){
    const key=c.entity+':'+c.entityId;
    const matches=lines.filter(l=>l.change!=='same'&&l.explainedBy.includes(key));
    const exact=matches.length&&matches.every(l=>eligible(l)&&l.explainedBy.length===1);
    const delta=exact?money(matches.reduce((n,l)=>n+l.delta.net,0)):tx('Sin importe individual','No individual price','暂无单项金额');
    const keyName={wall:'walls',object:'objects',room:'rooms',opening:'openings',material:'materials'}[c.entity];
    const entities=projects[c.change==='removed'?0:1][keyName]||[];
    const index=entities.findIndex(v=>v.id===c.entityId);
    const title=entities[index]?.name;
    const b=btn(label+' · '+names[c.entity]+' '+(title?local(title):index+1)+' · '+delta,list);
    if(exact)b.title=matches.map(l=>local(l.description)+' · '+l.delta.net+' '+currency).join('\n');
    b.dataset.type=type;b.onclick=()=>{locate(key);plans.scrollIntoView({block:'nearest'});};
   }
  }
  el('small',tx('Variación neta de partidas revisadas con un único cambio vinculado.','Net change for reviewed items linked to one change.','仅显示与单一更改关联的已核对项目净差额。'),result);
  const shared=lines.filter(l=>l.change!=='same'&&l.explainedBy.length>1);
  if(shared.length){
   const group=el('section',undefined,result,'rev-shared');
   el('h3',tx('Partidas compartidas','Shared items','共享项目'),group);
   el('p',tx('Importe neto de toda la partida. Pulsa para localizar los cambios sin repartir el coste.','Net item change. Locate all related changes without dividing cost.','整项净差额。点击定位所有相关更改，不分摊成本。'),group);
   for(const line of shared){
    const value=eligible(line)?money(line.delta.net):tx('Pendiente de revisión','Review required','待审核');
    const action=btn(local(line.description)+' · '+line.explainedBy.length+' · '+value,group);
    action.onclick=()=>{locate(line.explainedBy);plans.scrollIntoView({block:'nearest'});};
   }
  }
  const render=btn(tx('3D · Misma cámara','3D · Same camera','3D · 相同视角'),result);
  render.onclick=async()=>{
   render.disabled=true;
   const pair=el('div',undefined,result,'rev-pair');
   let renderer;
   try{
    const [T,loader,{SurfaceRenderer}]=await Promise.all([import('three'),import('./asset-loader.mjs'),import('./surface-renderer.mjs')]);
    const credits=new Set();
    const abort=new AbortController();
    pair.closest('dialog')?.addEventListener('close',()=>abort.abort(),{once:true,signal:abort.signal});
    render._cancel=()=>abort.abort();
    renderer=new T.WebGLRenderer({antialias:true});renderer.setSize(640,480);
    const [x,y,w,h]=viewBox,d=Math.hypot(w,h)+3000;
    const camera=new T.OrthographicCamera(-d*.7,d*.7,d*.525,-d*.525,1,d*6);
    camera.position.set(x+w/2+d,d*1.6,y+h/2+d);camera.lookAt(x+w/2,1200,y+h/2);
    camera.updateMatrixWorld();
    // Fit the joint extents in camera space, without framing each option separately.
    const bounds=new T.Box3();
    scenes.forEach((s,i)=>{
     const walls=projects[i].walls;
     const height=walls.reduce((h,w)=>Math.max(h,w.heightMm||0,w.heightStartMm||0,w.heightEndMm||0),2600);
     for(const item of [...s.rooms,...s.walls,...s.objects]){
      for(const [u,v] of item.poly)for(const y of [0,height]){
       bounds.expandByPoint(new T.Vector3(u,y,v).applyMatrix4(camera.matrixWorldInverse));
      }
     }
    });
    if(!bounds.isEmpty()){
     const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
     const half=Math.max(size.x/2,size.y*2/3,1)*1.07;
     camera.left=center.x-half;camera.right=center.x+half;
     camera.top=center.y+half*.75;camera.bottom=center.y-half*.75;
     camera.updateProjectionMatrix();
    }
    for(const [i,s] of scenes.entries()){
     await revisionScene({T,loader,SurfaceRenderer,credits,abort,project:projects[i],s,current:()=>pair.isConnected,
      draw:({scene,verified,loaded,built,proxies,textured,curvedMaps,missing})=>{
      renderer.render(scene,camera);
      const fig=el('figure',undefined,pair),out=el('canvas',undefined,fig);
      out.width=640;out.height=480;out.getContext('2d').drawImage(renderer.domElement,0,0);
      out.dataset.curvedMaps=curvedMaps;out.dataset.verified=verified;out.dataset.models=loaded;out.dataset.textured=textured;out.dataset.built=built;
      el('figcaption',(i?'B':'A')+' · '+saved[i].revision.slice(0,8)+' · '+loaded+' GLB · '+built+' '+tx('muebles','furnishings','家具')+' · '+proxies+' '+tx('volúmenes','proxies','示意体块'),fig);
      if(missing)el('small',tx('Hay acabados sin textura disponible. Se muestra su color.','Some textures are unavailable. Showing base colors.','部分纹理不可用。'),fig);
     }});
    }
    for(const credit of credits)el('small',String(credit),result);
   }catch{pair.remove();render.disabled=false;msg.textContent=tx('3D no disponible','3D unavailable','3D 不可用');}
   finally{render._cancel?.();renderer?.dispose();renderer?.forceContextLoss();}
  };
 }
 return {timeline,inspect,sync};
};
