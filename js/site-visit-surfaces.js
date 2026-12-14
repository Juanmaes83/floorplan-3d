/* Observations reference the authoritative takeoff. No new geometry, measurements or tariffs. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.RubikVisitSurfaces=api;
})(globalThis,function(){
  'use strict';
  function bounds(low,high){
    const parse=v=>typeof v==='string'&&/^\d{1,5}(?:[.,]\d{1,2})?$/.test(v)?Math.round(Number(v.replace(',','.'))*100)/10:null;
    const a=parse(low),b=parse(high);
    return a!==null&&b!==null&&a<b?[a,b]:null;
  }
  function floorRect(ref){
    const x=bounds(ref.leftCm,ref.rightCm),y=bounds(ref.topCm,ref.bottomCm);
    return x&&y?{x0:x[0],x1:x[1],y0:y[0],y1:y[1]}:null;
  }
  function valid(ref,roomId){
    if(ref===undefined)return true; // notes made before surface selection
    if(!ref||typeof ref!=='object'||Array.isArray(ref))return false;
    const only=keys=>Object.keys(ref).every(k=>keys.includes(k));
    if(ref.kind==='detail')return only(['kind','description'])&&typeof ref.description==='string'&&
      !!ref.description.trim()&&ref.description.length<=100;
    if(!roomId)return false;
    if(ref.kind==='floorZone')return only(['kind','leftCm','rightCm','topCm','bottomCm','use'])&&['shower','other'].includes(ref.use)&&!!floorRect(ref);
    if(ref.kind==='floor')return only(['kind']);
    const band=ref.kind==='band'&&only(['kind','wallId','face','lowCm','highCm','startCm','endCm'])&&bounds(ref.lowCm,ref.highCm)&&
      ((!('startCm' in ref)&&!('endCm' in ref))||bounds(ref.startCm,ref.endCm));
    return !!(band||ref.kind==='wall'&&only(['kind','wallId','face']))&&typeof ref.wallId==='string'&&
      !!ref.wallId.trim()&&[1,-1].includes(ref.face);
  }
  function targets(project,roomId,quantities){
    const room=roomId&&project.rooms.find(r=>r.id===roomId);
    if(!room)return [];
    let q;
    try{q=quantities.room(project,room);}catch{} // missing or invalid geometry stays unmeasured
    const measured=(s,n)=>s==='measured'&&Number.isFinite(n)&&n>=0?n:null;
    const floor={ref:{kind:'floor'},area:measured(q?.floor?.status,q?.floor?.areaM2),materialId:room.floorMaterialId};
    const faces=q?.wallFaces,segments=faces?.segments||[],result=[floor];
    for(const segment of segments){
      const {wallId,face,materialId}=segment,ref={kind:'wall',wallId,face};
      if(!valid(ref,roomId)||segment.lifecycleStatus==='demolished')continue;
      if(segments.filter(s=>s.wallId===wallId&&s.face===face).length!==1)continue;
      const wall=project.walls.find(w=>w.id===wallId);
      if(!wall||wall.status==='demolished')continue;
      const exact=faces.complete&&faces.associationComplete&&faces.openingsComplete&&segment.complete;
      result.push({ref,wall,materialId,curved:!!segment.curved,
        area:exact?measured(segment.status,segment.netAreaM2):null});
    }
    return result;
  }
  function resolve(options,ref){
    return options.find(o=>o.ref.kind===(ref?.kind==='band'?'wall':ref?.kind==='floorZone'?'floor':ref?.kind)&&o.ref.wallId===ref.wallId&&o.ref.face===ref.face);
  }
  // Show the actual host wall axis for identification only. Do not depict a
  // curved wall as a straight chord or derive area from this diagram.
  function diagram(parent,room,target,label,rect){
    const points=room?.polygon;
    if(!points?.length||target?.curved||!target)return;
    const host=target.wall?[target.wall.start,target.wall.end]:[];
    const all=[...points,...host];
    if(all.some(p=>!Number.isFinite(p?.x)||!Number.isFinite(p?.y)))return;
    const xs=all.map(p=>p.x),ys=all.map(p=>p.y);
    const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
    if(!w||!h)return;
    const ns='http://www.w3.org/2000/svg';
    const node=(name,attrs,owner)=>{
      const tag=document.createElementNS(ns,name);
      for(const [k,v] of Object.entries(attrs))tag.setAttribute(k,v);
      owner.append(tag);return tag;
    };
    const m=Math.max(w,h)/14;
    const svg=node('svg',{viewBox:[x-m,y-m,w+2*m,h+2*m].join(' '),role:'img','aria-label':label},parent);
    const list=ps=>ps.map(p=>p.x+','+p.y).join(' ');
    node('polygon',{points:list(points),fill:host.length?'var(--surface-hover)':'var(--action)',
      'fill-opacity':host.length?1:.2,stroke:'var(--ink-muted)','stroke-width':m/6},svg);
    if(rect){
      node('rect',{x:rect.x0,y:rect.y0,width:rect.x1-rect.x0,height:rect.y1-rect.y0,fill:'var(--action)','fill-opacity':.8},svg);
      node('circle',{cx:x,cy:y,r:m*.5,fill:'var(--ink-muted)'},svg);
    }
    if(host.length)node('circle',{cx:host[0].x,cy:host[0].y,r:m*.55,fill:'var(--action)'},svg);
    if(host.length)node('polyline',{points:list(host),fill:'none',stroke:'var(--action)','stroke-linecap':'round','stroke-width':m/2},svg);
  }
  function compareInterventions(left,right,quantities){
    function collect({project,notes,revision,zoneData=[]}){
      const rows=new Map();
      for(const note of notes||[]){
        const ref=note.surface,id=note.roomId;
        if(note.revision!==revision||!ref||!id||!valid(ref,id)||!['band','wall','floorZone'].includes(ref.kind))continue;
        const room=project.rooms.find(r=>r.id===id);
        if(!room)continue;
        const coords=ref.kind==='band'?[bounds(ref.lowCm,ref.highCm),bounds(ref.startCm,ref.endCm)]:
          ref.kind==='floorZone'?[floorRect(ref)]:[];
        const key=JSON.stringify([id,ref.kind,ref.wallId,ref.face,...coords]);
        if(rows.has(key))continue;
        let area=null;
        try{
          if(ref.kind==='band'){
            const q=quantities.roomBand(project,id,ref.wallId,ref.face,...coords[0],coords[1]||undefined);
            if(q)area=q.netAreaM2;
          }else if(ref.kind==='floorZone'){
            const q=quantities.floorZones(project,id,coords);
            if(q?.status==='ok')area=q.assignedM2;
          }else area=resolve(targets(project,id,quantities),ref)?.area;
        }catch{/* An area without a verified supported shape stays pending. */}
        const colourKey=JSON.stringify(['rubik.colour-proposal.v1',project.id,revision,id,ref]);
        const proposedColour=zoneData.find(([key])=>key===colourKey)?.[1];
        rows.set(key,{
          room:room.name,roomId:id,ref,area:Number.isFinite(area)?area:null,
          colour:/^#[0-9a-f]{6}$/i.test(proposedColour||'')?proposedColour:null,
          commercial:note.catalogRef?{productId:note.catalogRef.productId,variantId:note.catalogRef.variantId}:null
        });
      }
      return rows;
    }
    const a=collect(left),b=collect(right);
    return [...new Set([...a.keys(),...b.keys()])].map(key=>{
      const before=a.get(key)||null,after=b.get(key)||null;
      return {room:(after||before).room,roomId:(after||before).roomId,ref:(after||before).ref,before,after};
    });
  }
  return {valid,targets,resolve,diagram,bounds,floorRect,compareInterventions};
});
