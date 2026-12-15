/* Quantity Engine (Point 7A): derived, non-monetary quantities from persisted FloorPlanProjectV1 data.
   It deliberately does not persist totals and it reuses FloorPlanSurfaceMetrics as the only floor-area authority. */
(function(root){
 'use strict';
 const Surface=typeof module==='object'?require('./surface-core.js'):root.FloorPlanSurfaceMetrics;
 if(!Surface)throw Error('FloorPlanQuantities requires FloorPlanSurfaceMetrics.');
 // OP-07 · S3: curved and sloped walls are measured by the single geometric core with the project's single resolution
 // (project-core WALL_PATH). A wall without curve/heightEndMm never reaches it: its figures are byte-identical.
 const Walls=typeof module==='object'?require('./wall-geometry-core.js'):root.FloorPlanWallGeometry;
 const wallPath=()=>(typeof module==='object'?require('./project-core.js'):root.FloorPlanCore).WALL_PATH;
 const shaped=w=>!!(w&&(w.curve||w.heightEndMm!==undefined));
 const STATUS=Object.freeze(['measured','estimated','unavailable']);
 const FACE_TOLERANCE_MM=3,PARALLEL_SIN_TOLERANCE=1e-4,COVERAGE_TOLERANCE_MM=3,EPS=1e-7;
 const KINDS=Object.freeze(['door','sliding-door','window','opening']);
 const finite=n=>Number.isFinite(n),point=p=>p&&finite(p.x)&&finite(p.y);
 const distanceMm=(a,b)=>point(a)&&point(b)?Math.hypot(b.x-a.x,b.y-a.y):null;
 const measurementStatus=project=>Surface.statusOfScale(project);
 function assertProject(project){
  if(!project||typeof project!=='object'||!Array.isArray(project.rooms)||!Array.isArray(project.walls)||!Array.isArray(project.openings))throw new TypeError('FloorPlanQuantities: expected a FloorPlanProjectV1-like project.');
  return project;
 }
 function polygonPerimeterM(polygon){
  if(!Array.isArray(polygon)||polygon.length<3||!polygon.every(point))return null;
  let mm=0;
  for(let i=0;i<polygon.length;i++){const d=distanceMm(polygon[i],polygon[(i+1)%polygon.length]);if(!(d>0))return null;mm+=d;}
  return mm>0?mm/1000:null;
 }
 function mergeIntervals(intervals,tolerance=EPS){
  const sorted=(intervals||[]).filter(x=>finite(x?.[0])&&finite(x?.[1])&&x[1]-x[0]>tolerance).map(x=>[Math.min(x[0],x[1]),Math.max(x[0],x[1])]).sort((a,b)=>a[0]-b[0]);
  const out=[];
  for(const current of sorted){const last=out.at(-1);if(last&&current[0]<=last[1]+tolerance)last[1]=Math.max(last[1],current[1]);else out.push(current.slice());}
  return out;
 }
 function intervalLength(intervals){return mergeIntervals(intervals).reduce((s,[a,b])=>s+b-a,0);}
 function rectangleUnionAreaMm2(rectangles){
  const rs=(rectangles||[]).filter(r=>finite(r?.x0)&&finite(r?.x1)&&finite(r?.y0)&&finite(r?.y1)&&r.x1-r.x0>EPS&&r.y1-r.y0>EPS);
  if(!rs.length)return 0;
  const xs=[...new Set(rs.flatMap(r=>[r.x0,r.x1]))].sort((a,b)=>a-b);let area=0;
  for(let i=0;i<xs.length-1;i++){const x0=xs[i],x1=xs[i+1];if(x1-x0<=EPS)continue;const mid=(x0+x1)/2;
   const ys=rs.filter(r=>r.x0<mid+EPS&&r.x1>mid-EPS).map(r=>[r.y0,r.y1]);
   area+=(x1-x0)*intervalLength(ys);
  }
  return area;
 }
 function openingCounts(openings){
  const byKind=Object.fromEntries(KINDS.map(k=>[k,0]));
  for(const o of openings||[])if(Object.hasOwn(byKind,o?.kind))byKind[o.kind]++;
  return {total:(openings||[]).length,byKind,unit:'unit'};
 }
 function openingRectangles(project,wall,clipIntervals=null){
  const length=distanceMm(wall.start,wall.end),height=wall.heightMm,all=(project.openings||[]).filter(o=>o.wallId===wall.id),invalid=[];
  if(!(length>0)||!(finite(height)&&height>0))return {rectangles:[],invalid:all.map(o=>o.id||null),openings:all};
  const rectangles=[];
  for(const o of all){
   const ok=finite(o.offsetMm)&&o.offsetMm>=0&&finite(o.widthMm)&&o.widthMm>0&&finite(o.heightMm)&&o.heightMm>0&&finite(o.sillHeightMm)&&o.sillHeightMm>=0&&o.offsetMm+o.widthMm<=length+EPS&&o.sillHeightMm+o.heightMm<=height+EPS;
   if(!ok){invalid.push(o.id||null);continue;}
   const base={x0:Math.max(0,o.offsetMm),x1:Math.min(length,o.offsetMm+o.widthMm),y0:o.sillHeightMm,y1:o.sillHeightMm+o.heightMm,id:o.id,kind:o.kind};
   if(!clipIntervals){rectangles.push(base);continue;}
   for(const [a,b] of mergeIntervals(clipIntervals)){const x0=Math.max(base.x0,a),x1=Math.min(base.x1,b);if(x1-x0>EPS)rectangles.push({...base,x0,x1});}
  }
  return {rectangles,invalid,openings:all};
 }
 function wall(project,wallOrId){
  assertProject(project);const w=typeof wallOrId==='string'?project.walls.find(x=>x.id===wallOrId):wallOrId;
  if(!w)throw new RangeError('FloorPlanQuantities: wall not found.');
  const lengthMm=distanceMm(w.start,w.end),heightMm=w.heightMm,scaleStatus=measurementStatus(project),dimsOk=lengthMm>0&&finite(heightMm)&&heightMm>0;
  const linked=(project.openings||[]).filter(o=>o.wallId===w.id),counts=openingCounts(linked);
  if(!dimsOk)return {id:w.id,lifecycleStatus:w.status??null,structure:w.structure??null,surfaceMaterialId:w.surfaceMaterialId??null,status:'unavailable',complete:false,
   quantities:{lengthM:null,heightM:null,faceGrossAreaM2:null,faceOpeningAreaM2:null,faceNetAreaM2:null,wallSurfaceGrossAreaM2:null,wallSurfaceOpeningAreaM2:null,wallSurfaceNetAreaM2:null},openings:{...counts,invalid:linked.map(o=>o.id||null)},reason:'invalid-wall-geometry'};
  if(shaped(w))return shapedWall(project,w,linked,counts,scaleStatus);
  const {rectangles,invalid}=openingRectangles(project,w),grossMm2=lengthMm*heightMm,openingMm2=invalid.length?null:rectangleUnionAreaMm2(rectangles),netMm2=openingMm2===null?null:Math.max(0,grossMm2-openingMm2);
  const m2=v=>v===null?null:v/1e6;
  return {id:w.id,lifecycleStatus:w.status??null,structure:w.structure??null,surfaceMaterialId:w.surfaceMaterialId??null,status:scaleStatus,complete:invalid.length===0,
   quantities:{lengthM:lengthMm/1000,heightM:heightMm/1000,faceGrossAreaM2:m2(grossMm2),faceOpeningAreaM2:m2(openingMm2),faceNetAreaM2:m2(netMm2),wallSurfaceGrossAreaM2:m2(grossMm2*2),wallSurfaceOpeningAreaM2:openingMm2===null?null:m2(openingMm2*2),wallSurfaceNetAreaM2:netMm2===null?null:m2(netMm2*2)},
   openings:{...counts,invalid},...(invalid.length?{reason:'invalid-opening-geometry'}:{})};
 }
 // D-OP07-2: each face measured on its own. faceGross/faceNet keep today's meaning (the wall along its axis: partitions,
 // demolition); wallSurface* is left face + right face, which equals 2 × axis exactly (the mitre terms cancel), so an
 // aggregated budget does not change; `faces` says how it splits. Reveals (jambs, head, sill) are reported apart.
 function shapedWall(project,w,linked,counts,scaleStatus){
  const f=Walls.faceAreas(w,linked,wallPath()),ok=f.complete,m2=v=>v===null||v===undefined?null:v/1e6;
  const face=F=>({lengthM:F.lengthMm/1000,grossAreaM2:m2(F.grossMm2),openingAreaM2:m2(F.openingsMm2),netAreaM2:m2(F.netMm2)});
  const geometryOk=!f.wallIssues.length,invalid=ok?[]:f.invalid.length?f.invalid:linked.map(o=>o.id||null);
  const sum=k=>ok||k==='grossMm2'?f.left[k]+f.right[k]:null;
  return {id:w.id,lifecycleStatus:w.status??null,structure:w.structure??null,surfaceMaterialId:w.surfaceMaterialId??null,status:geometryOk?scaleStatus:'unavailable',complete:ok,
   quantities:{lengthM:geometryOk?f.lengthMm/1000:null,heightM:w.heightMm/1000,heightEndM:Walls.endHeight(w)/1000,faceGrossAreaM2:geometryOk?m2(f.grossMm2):null,faceOpeningAreaM2:m2(f.openingsMm2),faceNetAreaM2:m2(f.netMm2),
    wallSurfaceGrossAreaM2:geometryOk?m2(sum('grossMm2')):null,wallSurfaceOpeningAreaM2:m2(sum('openingsMm2')),wallSurfaceNetAreaM2:m2(sum('netMm2')),revealsAreaM2:m2(f.revealsMm2)},
   faces:geometryOk?{left:face(f.left),right:face(f.right),facets:f.facets}:null,
   openings:{...counts,invalid},...(geometryOk?(ok?{}:{reason:'invalid-opening-geometry'}):{reason:'invalid-wall-geometry'})};
 }
 function matchEdgeToWall(a,b,w){
  if(!point(a)||!point(b)||!point(w?.start)||!point(w?.end)||!(finite(w.thicknessMm)&&w.thicknessMm>0))return null;
  const wx=w.end.x-w.start.x,wy=w.end.y-w.start.y,wl=Math.hypot(wx,wy),ex=b.x-a.x,ey=b.y-a.y,el=Math.hypot(ex,ey);if(!(wl>0&&el>0))return null;
  const parallel=Math.abs(wx*ey-wy*ex)/(wl*el);if(parallel>PARALLEL_SIN_TOLERANCE)return null;
  const ux=wx/wl,uy=wy/wl,nx=-uy,ny=ux;
  const d1=(a.x-w.start.x)*nx+(a.y-w.start.y)*ny,d2=(b.x-w.start.x)*nx+(b.y-w.start.y)*ny,avg=(d1+d2)/2;
  if(Math.sign(d1||avg)!==Math.sign(d2||avg)||Math.abs(d1-d2)>FACE_TOLERANCE_MM*2||Math.abs(Math.abs(avg)-w.thicknessMm/2)>FACE_TOLERANCE_MM)return null;
  const s1=(a.x-w.start.x)*ux+(a.y-w.start.y)*uy,s2=(b.x-w.start.x)*ux+(b.y-w.start.y)*uy,start=Math.max(0,Math.min(s1,s2)),end=Math.min(wl,Math.max(s1,s2));if(end-start<=EPS)return null;
  const eux=ex/el,euy=ey/el,toEdge=s=>{const x=w.start.x+ux*s,y=w.start.y+uy*s;return (x-a.x)*eux+(y-a.y)*euy;};
  const t1=toEdge(start),t2=toEdge(end);
  return {wallId:w.id,face:avg>=0?1:-1,wallStartMm:start,wallEndMm:end,edgeStartMm:Math.max(0,Math.min(t1,t2)),edgeEndMm:Math.min(el,Math.max(t1,t2)),lengthMm:end-start};
 }
 function nearPolygon(w,polygon){const b=Walls.bounds(w),pad=Math.max(COVERAGE_TOLERANCE_MM,w.thicknessMm);return polygon.some(p=>p.x>=b.minX-pad&&p.x<=b.maxX+pad&&p.y>=b.minY-pad&&p.y<=b.maxY+pad);}
 // OP-07 · S3b: a room's face on a curved wall, from the facets its canonical ring follows (Core.roomRing): per facet,
 // the core's trapezoid and openings (profileSpans) scaled by that face's mitred length (offsetMiter), times the part of
 // the facet inside the room. The whole face of a wall gives exactly faceAreas() of that side.
 function curvedRoomFace(project,w,face,scaleStatus){
  const opts=wallPath(),own=(project.openings||[]).filter(o=>o.wallId===w.id),base={wallId:w.id,face:face.side,materialId:w.surfaceMaterialId??null,lifecycleStatus:w.status??null,curved:true};
  if(Walls.validateWall(w).length)return {...base,lengthM:null,grossAreaM2:null,openingAreaM2:null,netAreaM2:null,status:'unavailable',complete:false,reason:'invalid-wall-geometry'};
  const invalid=own.filter(o=>Walls.validateOpening(w,o,opts).length),spans=new Map(Walls.profileSpans(w,invalid.length?[]:own,opts).map(s=>[s.index,s]));
  const f=Walls.offsetMiter(Walls.centreline(w,opts),face.side*w.thicknessMm/2);let len=0,gross=0,net=0;
  for(const {index,fraction} of face.facets){const s=spans.get(index);if(!s)continue;const k=Math.hypot(f[index+1].x-f[index].x,f[index+1].y-f[index].y)/s.length;
   len+=fraction*s.length*k;gross+=fraction*k*s.length*(s.startHeight+s.endHeight)/2;net+=fraction*k*s.segments.reduce((a,x)=>a+x.width*((x.topYLeft+x.topYRight)/2-x.bottomY),0);}
  const ok=!invalid.length;
  return {...base,lengthM:len/1000,grossAreaM2:gross/1e6,openingAreaM2:ok?(gross-net)/1e6:null,netAreaM2:ok?net/1e6:null,status:scaleStatus,complete:ok,...(ok?{}:{reason:'invalid-opening-geometry'})};
 }
 const coreOf=()=>typeof module==='object'?require('./project-core.js'):root.FloorPlanCore;
 function roomWallFaces(project,room,onStraightFace){
  const ring=room?.polygon?coreOf().roomRing(project,room):{points:room?.polygon,faces:[],edgeWalls:[]},polygon=ring.points;if(!Array.isArray(polygon)||polygon.length<3||!polygon.every(point))return {status:'unavailable',complete:false,associationComplete:false,openingsComplete:false,grossAreaM2:null,openingAreaM2:null,netAreaM2:null,matchedBoundaryM:null,missingBoundaryM:null,segments:[],reason:'invalid-room-polygon'};
  const scaleStatus=measurementStatus(project),edges=[],matches=[];let perimeterMm=0,ambiguous=false;
  for(let i=0;i<polygon.length;i++){
   const a=polygon[i],b=polygon[(i+1)%polygon.length],len=distanceMm(a,b);if(!(len>0))return {status:'unavailable',complete:false,associationComplete:false,openingsComplete:false,grossAreaM2:null,openingAreaM2:null,netAreaM2:null,matchedBoundaryM:null,missingBoundaryM:null,segments:[],reason:'invalid-room-polygon'};
   perimeterMm+=len;const edgeMatches=[];
   if(ring.edgeWalls[i]){edges.push({lengthMm:len,coverageMm:len});continue;}   // on a curved wall's face (S3b)
   for(const w of project.walls){if(w.status==='demolished'||Walls.isCurved(w))continue;const m=matchEdgeToWall(a,b,w);if(m)edgeMatches.push(m);}
   const sorted=edgeMatches.slice().sort((x,y)=>x.edgeStartMm-y.edgeStartMm);
   for(let j=1;j<sorted.length;j++)if(sorted[j].edgeStartMm<sorted[j-1].edgeEndMm-COVERAGE_TOLERANCE_MM&&sorted[j].wallId!==sorted[j-1].wallId)ambiguous=true;
   const coverage=intervalLength(edgeMatches.map(m=>[m.edgeStartMm,m.edgeEndMm]));edges.push({lengthMm:len,coverageMm:Math.min(len,coverage)});matches.push(...edgeMatches);
  }
  if(ambiguous)return {status:'unavailable',complete:false,associationComplete:false,openingsComplete:false,grossAreaM2:null,openingAreaM2:null,netAreaM2:null,matchedBoundaryM:null,missingBoundaryM:null,segments:[],reason:'ambiguous-wall-face-association'};
  const matchedBoundaryMm=edges.reduce((s,e)=>s+e.coverageMm,0),missingBoundaryMm=Math.max(0,perimeterMm-matchedBoundaryMm);if(!matches.length&&!ring.faces.length)return {status:'unavailable',complete:false,associationComplete:false,openingsComplete:false,grossAreaM2:null,openingAreaM2:null,netAreaM2:null,matchedBoundaryM:0,missingBoundaryM:perimeterMm/1000,segments:[],reason:'room-wall-association-not-demonstrable'};
  const groups=new Map();for(const m of matches){const key=`${m.wallId}:${m.face}`,g=groups.get(key)||{wallId:m.wallId,face:m.face,intervals:[]};g.intervals.push([m.wallStartMm,m.wallEndMm]);groups.set(key,g);}
  const segments=[];let grossMm2=0,openingMm2=0,openingsComplete=true,wallGeometryComplete=true;
  for(const g of groups.values()){
   const w=project.walls.find(x=>x.id===g.wallId),intervals=mergeIntervals(g.intervals),lengthMm=intervalLength(intervals),heightOk=finite(w?.heightMm)&&w.heightMm>0;
   if(!heightOk){wallGeometryComplete=false;openingsComplete=false;segments.push({wallId:w.id,face:g.face,lengthM:lengthMm/1000,grossAreaM2:null,openingAreaM2:null,netAreaM2:null,materialId:w.surfaceMaterialId??null,lifecycleStatus:w.status??null,status:'unavailable',complete:false,reason:'invalid-wall-geometry'});continue;}
   // A sloped straight wall: trapezoid over each interval, and openings checked under their lower edge (no clipping).
   const sloped=shaped(w),wl=distanceMm(w.start,w.end),hAt=x=>w.heightMm+(Walls.endHeight(w)-w.heightMm)*x/wl;
   if(sloped&&!(finite(Walls.endHeight(w))&&Walls.endHeight(w)>0)){wallGeometryComplete=false;openingsComplete=false;segments.push({wallId:w.id,face:g.face,lengthM:lengthMm/1000,grossAreaM2:null,openingAreaM2:null,netAreaM2:null,materialId:w.surfaceMaterialId??null,lifecycleStatus:w.status??null,status:'unavailable',complete:false,reason:'invalid-wall-geometry'});continue;}
   const gross=sloped?intervals.reduce((t,[a,b])=>t+(b-a)*(hAt(a)+hAt(b))/2,0):lengthMm*w.heightMm,host=sloped?{...w,heightMm:Math.max(w.heightMm,Walls.endHeight(w))}:w;
   const r=openingRectangles(project,host,intervals),invalid=sloped?[...r.invalid,...project.openings.filter(o=>o.wallId===w.id&&Walls.validateOpening(w,o).length).map(o=>o.id)]:r.invalid,rectangles=r.rectangles;
   const opening=invalid.length?null:rectangleUnionAreaMm2(rectangles),net=opening===null?null:Math.max(0,gross-opening);
   if(onStraightFace&&!sloped&&opening!==null)onStraightFace(w,g.face,lengthMm,rectangles,intervals);
   grossMm2+=gross;if(opening===null)openingsComplete=false;else openingMm2+=opening;
   segments.push({wallId:w.id,face:g.face,lengthM:lengthMm/1000,grossAreaM2:gross/1e6,openingAreaM2:opening===null?null:opening/1e6,netAreaM2:net===null?null:net/1e6,materialId:w.surfaceMaterialId??null,lifecycleStatus:w.status??null,status:scaleStatus,complete:opening!==null});
  }
  for(const face of ring.faces){const s=curvedRoomFace(project,project.walls.find(x=>x.id===face.wallId),face,scaleStatus);segments.push(s);
   if(s.grossAreaM2===null){wallGeometryComplete=false;openingsComplete=false;continue;}grossMm2+=s.grossAreaM2*1e6;if(s.openingAreaM2===null)openingsComplete=false;else openingMm2+=s.openingAreaM2*1e6;}
  const associationComplete=missingBoundaryMm<=COVERAGE_TOLERANCE_MM*polygon.length,complete=associationComplete&&wallGeometryComplete&&openingsComplete;
  // OP-07: a curved wall near the room that its ring does not follow (the room was not drawn against it) is named, never
  // guessed or measured by its chord.
  const followed=new Set(ring.faces.map(f=>f.wallId)),pendingCurvedWalls=associationComplete?[]:project.walls.filter(w=>Walls.isCurved(w)&&w.status!=='demolished'&&!followed.has(w.id)&&nearPolygon(w,polygon)).map(w=>w.id);
  return {status:scaleStatus,complete,associationComplete,openingsComplete,...(pendingCurvedWalls.length?{pendingCurvedWalls}:{}),grossAreaM2:grossMm2/1e6,openingAreaM2:openingsComplete?openingMm2/1e6:null,netAreaM2:openingsComplete?(grossMm2-openingMm2)/1e6:null,matchedBoundaryM:matchedBoundaryMm/1000,missingBoundaryM:missingBoundaryMm/1000,segments,
   ...(!associationComplete?{reason:'partial-room-wall-association'}:!wallGeometryComplete?{reason:'invalid-wall-geometry'}:!openingsComplete?{reason:'invalid-opening-geometry'}:{})};
 }
 // Optional horizontal range measured from the first point of one contiguous face.
 // No changes to the existing room takeoff or inferred heights on shaped hosts.
 function facePatches(project,roomId,wallId,face,span,range,{visualContext=false}={}){
  const rooms=project.rooms.filter(r=>r.id===roomId);
  if(rooms.length!==1)return [];
  const patches=[];
  const faces=roomWallFaces(project,rooms[0],(w,side,length,cuts,intervals)=>{
   if(w.id!==wallId||side!==face||w.status==='demolished'||span&&intervals.length!==1)return;
   const [low,high]=range||[0,w.heightMm],len=distanceMm(w.start,w.end);
   if(!len||low<0||high>w.heightMm||!(high>low))return;
   const ux=(w.end.x-w.start.x)/len,uy=(w.end.y-w.start.y)/len,offset=side*w.thicknessMm/2;
   const at=(s,h)=>[w.start.x+ux*s-uy*offset,w.start.y+uy*s+ux*offset,h];
   for(const [a,b] of intervals){
    const l=span?a+span[0]:a,r=span?a+span[1]:b;
    if(l<a||r>b||!(r>l))return;
    const boundaries=(from,to,axis)=>[...new Set([from,to,...cuts.flatMap(c=>[c[axis+'0'],c[axis+'1']]).filter(v=>v>from&&v<to)])].sort((a,b)=>a-b);
    const xs=boundaries(l,r,'x'),ys=boundaries(low,high,'y');
    for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
     const x=xs[i-1],u=xs[i],y=ys[j-1],v=ys[j];
     if(cuts.some(c=>c.x0<u&&c.x1>x&&c.y0<v&&c.y1>y))continue;
     patches.push([at(x,y),at(u,y),at(u,v),at(x,v)]);
    }
   }
  });
  // A supported face can be shown even where the open room boundary has gaps.
  const visualFace=visualContext&&!span&&!range&&['estimated','measured'].includes(faces.status);
  return visualFace||faces.complete&&faces.status==='measured'?patches:[];
 }
 function roomBand(project,roomId,wallId,face,lowMm,highMm,span){
  assertProject(project);
  if(!finite(lowMm)||!finite(highMm)||lowMm<0||highMm<=lowMm||![1,-1].includes(face))return null;
  const rooms=project.rooms.filter(r=>r.id===roomId);
  if(rooms.length!==1||project.walls.filter(w=>w.id===wallId).length!==1)return null;
  let band;
  const faces=roomWallFaces(project,rooms[0],(w,side,length,openings,intervals)=>{
   if(w.id!==wallId||side!==face||w.status==='demolished'||highMm>w.heightMm)return;
   // A proposal partitions one face. Other notes may be alternatives, never sum them.
   const partial=span!==undefined;
   if(partial&&(intervals.length!==1||!Array.isArray(span)||span.length!==2||!span.every(finite)||span[0]<0||span[1]<=span[0]||span[1]>length))return;
   const [start,end]=partial?span:[0,length],origin=intervals[0][0];
   const slice=(fromMm,toMm,left=0,right=length)=>{
    const cuts=left===right?[]:openings.map(o=>({...o,x0:partial?Math.max(o.x0,origin+left):o.x0,x1:partial?Math.min(o.x1,origin+right):o.x1,y0:Math.max(fromMm,o.y0),y1:Math.min(toMm,o.y1)})).filter(o=>o.y1>o.y0&&o.x1>o.x0);
    const gross=(right-left)*(toMm-fromMm),deduction=rectangleUnionAreaMm2(cuts);
    return {fromMm,toMm,grossAreaM2:gross/1e6,openingAreaM2:deduction/1e6,netAreaM2:Math.max(0,gross-deduction)/1e6};
   };
   band={lengthM:length/1000,...slice(lowMm,highMm,start,end),before:slice(lowMm,highMm,0,start),after:slice(lowMm,highMm,end,length),below:slice(0,lowMm),above:slice(highMm,w.heightMm)};
  });
  if(!faces.complete||faces.status!=='measured'||!band)return null;
  const matches=faces.segments.filter(s=>s.wallId===wallId&&s.face===face);
  if(matches.length!==1)return null;
  const total=matches[0];
  for(const field of ['grossAreaM2','openingAreaM2','netAreaM2']){
   const sum=band.before[field]+band.after[field]+band.below[field]+band[field]+band.above[field];
   if(!finite(sum)||!finite(total[field])||Math.abs(sum-total[field])>1e-8)return null;
  }
  return {...band,faceNetM2:total.netAreaM2,remainingNetM2:band.before.netAreaM2+band.after.netAreaM2+band.below.netAreaM2+band.above.netAreaM2};
 }
 // Only compare explicitly selected zones on one verified face. An overlap
 // entirely inside an opening does not consume any material.
 function roomBandSet(project,roomId,wallId,face,zones){
  if(!Array.isArray(zones)||!zones.length)return null;
  let assigned=0,total,union;
  const rects=[];
  for(const z of zones){
   if(!z)return null;
   const band=roomBand(project,roomId,wallId,face,z.low,z.high,z.span);
   if(!band)return null;
   total=band.faceNetM2;assigned+=band.netAreaM2;
  }
  roomWallFaces(project,project.rooms.find(r=>r.id===roomId),(wall,side,length,openings,intervals)=>{
   if(wall.id!==wallId||side!==face)return;
   for(const z of zones){
    const ranges=z.span?[[intervals[0][0]+z.span[0],intervals[0][0]+z.span[1]]]:intervals;
    for(const [x0,x1] of ranges)rects.push({x0,x1,y0:z.low,y1:z.high});
   }
   union=(rectangleUnionAreaMm2([...rects,...openings])-rectangleUnionAreaMm2(openings))/1e6;
  });
  if(!finite(union)||union< -1e-8||union>total+1e-8||union>assigned+1e-8)return null;
  if(assigned-union>1e-8)return {status:'overlap',assignedM2:null,remainingM2:null};
  return {status:'ok',assignedM2:Math.max(0,union),remainingM2:Math.max(0,total-union)};
 }
 // Proposed axis-aligned floor rectangles in mm from the top left of the plan bounds.
 // Keep the measured floor as authority. An edge entering the open rectangle
 // disqualifies even a concave notch missed by a four-corner test.
 function floorZones(project,roomId,zones){
  assertProject(project);
  const rooms=project.rooms.filter(r=>r.id===roomId);
  if(rooms.length!==1||!Array.isArray(zones)||!zones.length||!rooms[0].polygon?.every?.(point))return null;
  const ring=coreOf().roomRing(project,rooms[0]),pts=ring.points;
  if(ring.faces.length||pts.length<3||rooms[0].holes?.length)return null;
  const floor=Surface.level(project).rooms.find(r=>r.id===roomId);
  if(floor?.status!=='measured'||!(floor.areaM2>0))return null;
  const left=Math.min(...pts.map(p=>p.x)),top=Math.min(...pts.map(p=>p.y));
  const edges=pts.map((p,i)=>[p,pts[(i+1)%pts.length]]);
  const side=(a,b,c)=>Math.sign((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x));
  for(let i=0;i<edges.length;i++){
   const [a,b]=edges[i],c=edges[(i+1)%edges.length][1];
   if(!distanceMm(a,b)||(!side(a,b,c)&&(a.x-b.x)*(c.x-b.x)+(a.y-b.y)*(c.y-b.y)>0))return null;
   for(let j=i+2;j<edges.length;j++){
    if(i===0&&j===edges.length-1)continue;
    const [u,v]=edges[j];
    if(['x','y'].some(k=>Math.max(a[k],b[k])<Math.min(u[k],v[k])||Math.min(a[k],b[k])>Math.max(u[k],v[k])))continue;
    if(side(a,b,u)*side(a,b,v)<=0&&side(u,v,a)*side(u,v,b)<=0)return null;
   }
  }
  let sum=0;
  const rects=[];
  for(const z of zones){
   if(!z||![z.x0,z.y0,z.x1,z.y1].every(finite)||z.x0<0||z.y0<0||z.x1<=z.x0||z.y1<=z.y0)return null;
   const x0=left+z.x0,x1=left+z.x1,y0=top+z.y0,y1=top+z.y1,x=(x0+x1)/2,y=(y0+y1)/2;
   let inside=false;
   for(const [a,b] of edges){
    const dx=b.x-a.x,dy=b.y-a.y;
    if((a.y>y)!==(b.y>y)&&x<a.x+dx*(y-a.y)/dy)inside=!inside;
    if(Math.max(a.x,b.x)<=x0||Math.min(a.x,b.x)>=x1||Math.max(a.y,b.y)<=y0||Math.min(a.y,b.y)>=y1)continue;
    const tx=dx?[(x0-a.x)/dx,(x1-a.x)/dx]:[0,1],ty=dy?[(y0-a.y)/dy,(y1-a.y)/dy]:[0,1];
    if(Math.max(0,Math.min(...tx),Math.min(...ty))<Math.min(1,Math.max(...tx),Math.max(...ty)))return null;
   }
   if(!inside)return null;
   rects.push({x0,x1,y0,y1});sum+=(x1-x0)*(y1-y0);
  }
  const union=rectangleUnionAreaMm2(rects);
  if(!finite(union)||union<=0||union/1e6>floor.areaM2+1e-9)return null;
  if(sum-union>1e-5)return {status:'overlap',assignedM2:null,remainingM2:null};
  return {status:'ok',assignedM2:union/1e6,remainingM2:Math.max(0,floor.areaM2-union/1e6),rects};
 }
 function room(project,roomOrId){
  assertProject(project);const r=typeof roomOrId==='string'?project.rooms.find(x=>x.id===roomOrId):roomOrId;if(!r)throw new RangeError('FloorPlanQuantities: room not found.');
  const surface=Surface.level(project).rooms.find(x=>x.id===r.id),perimeterM=polygonPerimeterM(coreOf().roomRing(project,r).points),perimeterStatus=perimeterM===null?'unavailable':measurementStatus(project);
  return {id:r.id,name:r.name??'',family:r.family??null,counted:r.countsTowardArea!==false,floorMaterialId:r.floorMaterialId??null,status:surface?.status??'unavailable',
   floor:{areaM2:surface?.areaM2??null,status:surface?.status??'unavailable',source:'FloorPlanSurfaceMetrics'},
   perimeter:{lengthM:perimeterM,status:perimeterStatus,complete:perimeterM!==null,source:'room.polygon',openingDeduction:'none'},
   wallFaces:roomWallFaces(project,r)};
 }
 function aggregateMetric(items,field,unit){
  const known=items.filter(i=>finite(i?.quantities?.[field])),missing=items.filter(i=>!finite(i?.quantities?.[field])).map(i=>i.id),value=known.length?known.reduce((s,i)=>s+i.quantities[field],0):null;
  return {value,unit,status:!known.length?'unavailable':known.some(i=>i.status==='estimated')?'estimated':'measured',complete:known.length===items.length,missing};
 }
 function aggregateRoomPerimeter(rooms){
  const known=rooms.filter(r=>finite(r?.perimeter?.lengthM)),missing=rooms.filter(r=>!finite(r?.perimeter?.lengthM)).map(r=>r.id);
  return {lengthM:known.length?known.reduce((s,r)=>s+r.perimeter.lengthM,0):null,unit:'m',status:!known.length?'unavailable':known.some(r=>r.perimeter.status==='estimated')?'estimated':'measured',complete:known.length===rooms.length,missing,scope:'sum-of-room-interior-perimeters'};
 }
 function aggregateWalls(walls){
  const metric=(field,unit)=>aggregateMetric(walls,field,unit);
  return {count:walls.length,wallLength:metric('lengthM','m'),faceGrossArea:metric('faceGrossAreaM2','m2'),faceOpeningArea:metric('faceOpeningAreaM2','m2'),faceNetArea:metric('faceNetAreaM2','m2'),wallSurfaceGrossArea:metric('wallSurfaceGrossAreaM2','m2'),wallSurfaceOpeningArea:metric('wallSurfaceOpeningAreaM2','m2'),wallSurfaceNetArea:metric('wallSurfaceNetAreaM2','m2')};
 }
 function floorMaterials(rooms){
  const groups=new Map();for(const r of rooms){const id=r.floorMaterialId??null,key=id??'__none__',g=groups.get(key)||{materialId:id,roomIds:[],values:[],statuses:[],missing:[]};g.roomIds.push(r.id);if(finite(r.floor.areaM2)){g.values.push(r.floor.areaM2);g.statuses.push(r.floor.status);}else g.missing.push(r.id);groups.set(key,g);}
  return [...groups.values()].map(g=>({materialId:g.materialId,areaM2:g.values.length?g.values.reduce((a,b)=>a+b,0):null,status:!g.values.length?'unavailable':g.statuses.includes('estimated')?'estimated':'measured',complete:g.missing.length===0,missing:g.missing,roomIds:g.roomIds}));
 }
 function level(project,{levelId=null,name=null}={}){
  assertProject(project);const surface=Surface.level(project,{levelId,name}),rooms=project.rooms.map(r=>room(project,r)),walls=project.walls.map(w=>wall(project,w));
  const byStatus=Object.fromEntries(['existing','new','demolished'].map(s=>[s,aggregateWalls(walls.filter(w=>w.lifecycleStatus===s))]));
  return {levelId,name,status:surface.status,rooms,walls,quantities:{
   floor:{areaM2:surface.areaM2,status:surface.status,complete:surface.complete,missing:surface.missing,excluded:surface.excluded,source:'FloorPlanSurfaceMetrics'},
   roomPerimeter:aggregateRoomPerimeter(rooms),walls:aggregateWalls(walls),wallsByStatus:byStatus,openings:openingCounts(project.openings),floorMaterials:floorMaterials(rooms)
  }};
 }
 function combineLevelWalls(levels){return levels.flatMap(l=>l.walls);}
 function combineLevelRooms(levels){return levels.flatMap(l=>l.rooms);}
 function home(source){
  if(!source||typeof source!=='object')throw new TypeError('FloorPlanQuantities: expected project or building.');
  const isBuilding=Array.isArray(source.levels)&&source.levels.every(l=>l?.project),levels=isBuilding?[...source.levels].sort((a,b)=>(a.order??0)-(b.order??0)).map(l=>level(l.project,{levelId:l.id,name:l.name})):[level(assertProject(source))],surface=Surface.home(source),walls=combineLevelWalls(levels),rooms=combineLevelRooms(levels),byStatus=Object.fromEntries(['existing','new','demolished'].map(s=>[s,aggregateWalls(walls.filter(w=>w.lifecycleStatus===s))]));
  return {levels,status:surface.status,quantities:{floor:{areaM2:surface.areaM2,status:surface.status,complete:surface.complete,missing:surface.missing,excluded:surface.excluded,source:'FloorPlanSurfaceMetrics'},roomPerimeter:aggregateRoomPerimeter(rooms),walls:aggregateWalls(walls),wallsByStatus:byStatus,openings:{total:levels.reduce((s,l)=>s+l.quantities.openings.total,0),byKind:Object.fromEntries(KINDS.map(k=>[k,levels.reduce((s,l)=>s+l.quantities.openings.byKind[k],0)])),unit:'unit'},floorMaterials:floorMaterials(rooms)}};
 }
 const api={STATUS,FACE_TOLERANCE_MM,PARALLEL_SIN_TOLERANCE,COVERAGE_TOLERANCE_MM,distanceMm,polygonPerimeterM,matchEdgeToWall,openingRectangles,mergeIntervals,intervalLength,wall,room,roomBand,roomBandSet,floorZones,facePatches,level,home};
 if(typeof module==='object')module.exports=api;else root.FloorPlanQuantities=api;
})(globalThis);
