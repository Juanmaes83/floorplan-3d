(function (root, factory) {
  const api = factory(typeof module === 'object' ? require('./quantity-core.js') : root.FloorPlanQuantities);
  if (typeof module === 'object') module.exports = api;
  else root.FloorPlanFinishTakeoff = api;
})(globalThis, function (Q) {
  'use strict';
  const KEY = 'x-finish-takeoff';
  const UNITS = ['kg','l','m','m2','unit'];
  const PASSAGES = new Set(['door','sliding-door','opening']);
  const TOL = Q.COVERAGE_TOLERANCE_MM;
  const EPS = 1e-6;
  const round = n => Number(n.toFixed(6));
  const overlap = (a,b) => [Math.max(a[0],b[0]),Math.min(a[1],b[1])];
  const positive = ([a,b]) => b-a > EPS;
  const length = Q.intervalLength;
  const point = p => p && Number.isFinite(p.x) && Number.isFinite(p.y);
  const projectOn = (p,a,u) => (p.x-a.x)*u.x + (p.y-a.y)*u.y;
  const at = (a,u,t) => ({x:a.x+u.x*t,y:a.y+u.y*t});
  const normal = u => ({x:-u.y,y:u.x});
  const unit = (a,b,d) => ({x:(b.x-a.x)/d,y:(b.y-a.y)/d});
  const span = (a,b) => [Math.min(a,b),Math.max(a,b)];

  const cross = (a,b,p) => (b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
  const properCross = (a,b) => cross(a.a,a.b,b.a)*cross(a.a,a.b,b.b)<-EPS
    && cross(b.a,b.b,a.a)*cross(b.a,b.b,a.b)<-EPS;
  function strictlyInside(p,edges) {
    let inside=false;
    for(const {a,b} of edges){
      if(Math.abs(cross(a,b,p))<=EPS && p.x>=Math.min(a.x,b.x) && p.x<=Math.max(a.x,b.x)
        && p.y>=Math.min(a.y,b.y) && p.y<=Math.max(a.y,b.y)) return false;
      if((a.y>p.y)!==(b.y>p.y) && p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x) inside=!inside;
    }
    return inside;
  }
  function bounds(edges) {
    return edges.reduce(([left,top,right,bottom],{a}) =>
      [Math.min(left,a.x),Math.min(top,a.y),Math.max(right,a.x),Math.max(bottom,a.y)],[Infinity,Infinity,-Infinity,-Infinity]);
  }
  function overlapping(a,b) {
    const samples = (from,to) => from.some(e=>{
      const mid=at(e.a,e.u,e.size/2), inward=at(mid,normal(e.u),e.winding*0.01);
      return strictlyInside(e.a,to) || (strictlyInside(inward,from) && strictlyInside(inward,to));
    });
    return a.some(e=>b.some(f=>properCross(e,f))) || samples(a,b) || samples(b,a);
  }

  function edges(room) {
    const path = room.polygon;
    if (!Array.isArray(path) || path.length < 3 || !path.every(point)) return null;
    const winding = Math.sign(path.reduce((sum,a,i) => {
      const b = path[(i+1)%path.length];
      return sum + a.x*b.y - b.x*a.y;
    },0));
    if (!winding) return null;
    const result = path.map((a,i) => {
      const b = path[(i+1)%path.length], size = Q.distanceMm(a,b);
      const u = unit(a,b,size);
      return {a,b,u,size,winding,room,known:[],gaps:[],uncertain:false};
    });
    const unique = new Set(path.map(p=>p.x+':'+p.y)).size === path.length;
    return unique && result.every(e=>e.size>EPS && !result.some(f=>properCross(e,f))) ? result : null;
  }

  function boundsOnLine(position,rate,min,max) {
    if (Math.abs(rate) <= EPS) return position < min-EPS || position > max+EPS ? [0,0] : [-Infinity,Infinity];
    return span((min-position)/rate,(max-position)/rate);
  }

  function wallOnEdge(w, edge) {
    const u = w.u, n = normal(u), e = edge.u;
    const across = boundsOnLine(projectOn(edge.a,w.start,n),e.x*n.x+e.y*n.y,-w.thicknessMm/2,w.thicknessMm/2);
    const along = boundsOnLine(projectOn(edge.a,w.start,u),e.x*u.x+e.y*u.y,0,w.length);
    return overlap(across,along);
  }

  function subtract(interval, blockers) {
    let cursor = interval[0];
    const clear = [];
    for (const [a,b] of Q.mergeIntervals(blockers.map(x => overlap(interval,x)))) {
      if (a-cursor > EPS) clear.push([cursor,a]);
      cursor = Math.max(cursor,b);
    }
    if (interval[1]-cursor > EPS) clear.push([cursor,interval[1]]);
    return clear;
  }

  function sharedEdge(a,b) {
    const n = normal(a.u), dot = a.u.x*b.u.x + a.u.y*b.u.y;
    if (dot*a.winding*b.winding > -1+EPS || Math.abs(projectOn(b.a,a.a,n)) > EPS
      || Math.abs(projectOn(b.b,a.a,n)) > EPS) return null;
    const common = overlap([0,a.size],span(projectOn(b.a,a.a,a.u),projectOn(b.b,a.a,a.u)));
    return positive(common) ? common : null;
  }

  function calculate(project, quantities = Q.level(project).quantities) {
    const walls = (project.walls ?? []).filter(w => w.status !== 'demolished' && point(w.start) && point(w.end)
      && Q.distanceMm(w.start,w.end) > EPS && Number.isFinite(w.thicknessMm) && w.thicknessMm > 0)
      .map(w => {
        const length = Q.distanceMm(w.start,w.end), data = Q.openingRectangles(project,w);
        return {...w,length,u:unit(w.start,w.end,length),faces:[],
          open:data.rectangles.filter(o => o.y0 === 0),invalid:data.invalid};
      });
    const invalidWalls = (project.walls ?? []).some(w => w.status !== 'demolished' && !walls.some(row => row.id === w.id));
    const rooms = project.rooms.map(room => ({room,edges:edges(room)}));
    const invalidRooms=new Set(rooms.filter(row=>!row.edges).map(row=>row.room.id));
    const boxes=rooms.map(row=>row.edges&&bounds(row.edges));
    rooms.forEach(({room,edges},i)=>{
      if(!edges)return;
      const [x0,y0,x1,y1]=boxes[i];
      for(let j=i+1;j<rooms.length;j++){
        const row=rooms[j], box=boxes[j];
        if(!box || x0>=box[2] || x1<=box[0] || y0>=box[3] || y1<=box[1])continue;
        if(overlapping(edges,row.edges)){invalidRooms.add(room.id);invalidRooms.add(row.room.id);}
      }
    });
    const allEdges = rooms.filter(row=>!invalidRooms.has(row.room.id)).flatMap(row => row.edges), rawJoints = [];
    const materials = new Set((project.materials ?? []).map(m => m.id));
    let unknownJoint = invalidWalls;

    function joint(a,b,start,end,kind,wallId = null,openingIds = []) {
      if (!materials.has(a.floorMaterialId) || !materials.has(b.floorMaterialId)) { unknownJoint = true; return; }
      if (a.floorMaterialId === b.floorMaterialId) return;
      rawJoints.push({roomIds:[a.id,b.id],materialIds:[a.floorMaterialId,b.floorMaterialId],start,end,lengthM:round(Q.distanceMm(start,end)/1000),
        kind,wallId,openingIds});
    }

    for (const edge of allEdges) {
      const matches = [];
      for (const wall of walls) {
        const m = Q.matchEdgeToWall(edge.a,edge.b,wall);
        if (m) matches.push({wall,m});
      }
      edge.uncertain = matches.some(({m},i) => matches.slice(i+1).some(({m:other}) => {
        const [a,b] = overlap([m.edgeStartMm,m.edgeEndMm],[other.edgeStartMm,other.edgeEndMm]);
        return b-a > TOL;
      }));
      if (edge.uncertain) continue;
      for (const {wall,m} of matches) {
        edge.known.push([m.edgeStartMm,m.edgeEndMm]);
        wall.faces.push({room:edge.room,face:m.face,span:[m.wallStartMm,m.wallEndMm]});
        if (wall.invalid.length) edge.uncertain = true;
        for (const o of wall.open) {
          const s = overlap([o.x0,o.x1],[m.wallStartMm,m.wallEndMm]);
          if (positive(s)) edge.gaps.push(span(...s.map(x => projectOn(at(wall.start,wall.u,x),edge.a,edge.u))));
        }
      }
    }

    // Split each threshold into intervals before pairing opposite faces. A duplicate opening is counted once.
    for (const wall of walls) {
      const passages = wall.open.filter(o => PASSAGES.has(o.kind));
      if (!passages.length || wall.invalid.length) continue;
      const cuts = [...new Set([...passages.flatMap(o=>[o.x0,o.x1]),...wall.faces.flatMap(f=>f.span)])].sort((a,b)=>a-b);
      for (let i=1;i<cuts.length;i++) {
        const start = cuts[i-1], end = cuts[i], mid = (start+end)/2;
        if (end-start <= EPS) continue;
        const opens = passages.filter(o=>o.x0<=mid&&o.x1>=mid);
        if (!opens.length) continue;
        const atFace = side => [...new Map(wall.faces.filter(f=>f.face===side&&f.span[0]<=mid&&f.span[1]>=mid).map(f=>[f.room.id,f.room])).values()];
        const a = atFace(1), b = atFace(-1);
        if (a.length > 1 || b.length > 1 || (a[0] && a[0].id === b[0]?.id)) { unknownJoint = true; continue; }
        if (a[0] && b[0]) joint(a[0],b[0],at(wall.start,wall.u,start),at(wall.start,wall.u,end),'threshold',wall.id,opens.map(o=>o.id));
      }
    }

    for (let i=0;i<allEdges.length;i++) {
      const a = allEdges[i];
      for (let k=i+1;k<allEdges.length;k++) {
        const b=allEdges[k];
        if (a.room.id===b.room.id || a.uncertain || b.uncertain) continue;
        const common = sharedEdge(a,b);
        if (!common) continue;
        // A standing wall footprint makes that interval a wall boundary, even if the room outlines touch there.
        for (const [start,end] of subtract(common,walls.map(w=>wallOnEdge(w,a)))) {
          const p = at(a.a,a.u,start), q = at(a.a,a.u,end);
          const second = span(projectOn(p,b.a,b.u),projectOn(q,b.a,b.u));
          if (a.seams?.some(s=>positive(overlap(s,[start,end]))) || b.seams?.some(s=>positive(overlap(s,second)))) {
            a.uncertain = b.uncertain = unknownJoint = true;
            continue;
          }
          (a.seams ??= []).push([start,end]);
          (b.seams ??= []).push(second);
          a.gaps.push([start,end]); a.known.push([start,end]);
          b.gaps.push(second); b.known.push(second);
          joint(a.room,b.room,p,q,'open');
        }
      }
    }

    const metrics = rooms.map(({room,edges}) => {
      if (invalidRooms.has(room.id)) return {roomId:room.id,grossM:null,deductedM:null,netM:null,unresolvedM:null,complete:false};
      let gross = 0, deducted = 0, unresolved = 0;
      for (const e of edges) {
        gross += e.size;
        if (e.uncertain) { unresolved += e.size; continue; }
        deducted += length(e.gaps.map(s=>overlap(s,[0,e.size])));
        unresolved += Math.max(0,e.size-length(e.known));
      }
      return {roomId:room.id,grossM:round(gross/1000),deductedM:round(deducted/1000),
        netM:round((gross-deducted)/1000),unresolvedM:round(unresolved/1000),
        complete:!invalidWalls && !edges.some(e=>e.uncertain) && unresolved<=TOL*edges.length};
    });
    const total = field => round(metrics.reduce((sum,row)=>sum+(row[field] ?? 0),0));
    const complete = metrics.length>0 && metrics.every(row=>row.complete);
    const floorStatus = quantities.roomPerimeter.status;
    return {
      rooms:metrics, floorMaterials:quantities.floorMaterials.map(m=>m.roomIds.some(id=>invalidRooms.has(id))?{...m,complete:false}:m),
      skirting:{grossM:total('grossM'),deductedM:total('deductedM'),netM:total('netM'),unresolvedM:total('unresolvedM'),
        unknownRooms:metrics.filter(r=>!r.complete).map(r=>r.roomId),complete,status:floorStatus},
      joints:{rows:rawJoints,totalM:round(rawJoints.reduce((sum,row)=>sum+row.lengthM,0)),
        complete:complete&&!unknownJoint,status:floorStatus},
    };
  }

  function recipe(input) {
    const {id,name,unit,rate,waste,pack} = input;
    if (typeof id !== 'string' || !/^recipe-[\da-z-]+$/.test(id) || typeof name !== 'string'
      || !name.trim() || name.trim().length>100 || !UNITS.includes(unit)
      || !Number.isFinite(rate) || rate<0.000001 || rate>100000 || !Number.isFinite(pack) || pack<0.000001 || pack>100000
      || !Number.isFinite(waste) || waste<0 || waste>100) throw Error('recipe');
    return {id,name:name.trim(),unit,rate:round(rate),waste:round(waste),pack:round(pack)};
  }

  function purchase(recipeInput, area) {
    const r = recipe(recipeInput);
    if (!Number.isFinite(area) || area<0 || area>1000000) throw Error('area');
    // Integer millionths keep exact pack boundaries when decimal inputs reach a whole number of packs.
    const micron = n => BigInt(Math.round(n*1e6));
    const need = micron(area)*micron(r.rate)*(100000000n+micron(r.waste));
    const divisor = micron(r.pack)*100000000000000n;
    const packages = Number((need+divisor-1n)/divisor);
    if (!Number.isSafeInteger(packages)) throw Error('area');
    const base = round(area*r.rate), required = round(area*r.rate*(1+r.waste/100));
    return {base,required,packages,purchased:round(r.pack*packages)};
  }

  function settings(project) {
    const value = project.extensions?.[KEY];
    if (value?.version!==1 || value.projectId!==project.id) return {version:1,projectId:project.id,net:false,joints:false,purchases:[]};
    const purchases=Array.isArray(value.purchases)?value.purchases.slice(0,100).flatMap(entry=>{
      if(typeof entry?.materialId!=='string')return [];
      try{return [{materialId:entry.materialId,recipe:recipe(entry.recipe)}];}catch{return [];}
    }):[];
    const byMaterialAndRecipe=new Map(purchases.map(entry=>[JSON.stringify([entry.materialId,entry.recipe.id]),entry]));
    return {version:1,projectId:project.id,net:value.net===true,joints:value.joints===true,purchases:[...byMaterialAndRecipe.values()]};
  }

  // The same recipe and product keep their price if rate/merma change. A different pack is a different priced unit.
  const itemKey = (materialId,r) => 'finish:recipe:'+encodeURIComponent(materialId)+':'+r.id+':'+r.unit+':'+r.pack;

  return {KEY,UNITS,calculate,recipe,purchase,settings,itemKey};
});
