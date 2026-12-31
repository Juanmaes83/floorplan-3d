/* Upload intake: format detection by content and conversion of vector/scan sources to FloorPlanProjectV1. */
(function(root){
 const C=typeof module==='object'?require('./project-core.js'):root.FloorPlanCore;
 const T=typeof module==='object'?require('./tracing-core.js'):root.FloorPlanTracing;
 const DxfIntegrity=typeof module==='object'?require('./dxf-integrity.js'):root.FloorPlanDxfIntegrity;
 const LIMITS={uploadBytes:200*1024*1024,rasterSide:T.LIMITS.pixels,rasterPixels:40e6,dxfSegments:6000,margin:1000};
 const tx=(es,en)=>{const f=root.FloorPlanText;return f?f(es,en):es;};
 const LABELS={pdf:'PDF',png:'PNG',jpeg:'JPEG',webp:'WebP',gif:'GIF',bmp:'BMP',tiff:'TIFF',heic:'HEIC/HEIF',avif:'AVIF',svg:'SVG',dxf:'DXF','dxf-binary':'DXF binario',dwg:'DWG',ifc:'IFC',step:'STEP',zip:'ZIP',usdz:'USDZ',json:'JSON',unknown:'desconocido'};
 const latin=(b,n)=>Array.from(b.subarray(0,Math.min(n,b.length)),c=>String.fromCharCode(c)).join('');

 // The file name never decides the format; it is only used to distinguish a USDZ package from a plain ZIP.
 function sniff(bytes,name=''){
  const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes),at=(sig,off=0)=>b.length>=off+sig.length&&sig.every((v,i)=>b[off+i]===v);
  if(!b.length)return 'unknown';
  const head=latin(b,4096);
  if(head.startsWith('%PDF-'))return 'pdf';
  if(at([137,80,78,71,13,10,26,10]))return 'png';
  if(at([255,216,255]))return 'jpeg';
  if(head.startsWith('RIFF')&&head.slice(8,12)==='WEBP')return 'webp';
  if(head.startsWith('GIF87a')||head.startsWith('GIF89a'))return 'gif';
  if(head.startsWith('BM')&&b.length>=26&&[12,40,52,56,64,108,124].includes(b[14]|b[15]<<8|b[16]<<16|b[17]<<24))return 'bmp';
  if(at([0x49,0x49,0x2a,0])||at([0x4d,0x4d,0,0x2a]))return 'tiff';
  if(head.slice(4,8)==='ftyp'){const box=((b[0]<<24)|(b[1]<<16)|(b[2]<<8)|b[3])>>>0,brands=head.slice(8,Math.max(12,Math.min(box,64)));if(/avif|avis/.test(brands))return 'avif';if(/hei[cxms]|hev[cx]|mif1|msf1/.test(brands))return 'heic';}
  if(at([0x50,0x4b,3,4]))return /\.usdz$/i.test(name)||/\.usd[ac]?\b/.test(latin(b,512))?'usdz':'zip';
  if(/^AC10\d\d/.test(head))return 'dwg';
  if(head.startsWith('AutoCAD Binary DXF'))return 'dxf-binary';
  const t=head.replace(/^\xEF\xBB\xBF/,'').trimStart();
  if(t.startsWith('ISO-10303-21'))return /FILE_SCHEMA\s*\(\s*\(\s*'IFC/i.test(head)?'ifc':'step';
  if(/^0\s*\r?\n\s*SECTION\s*\r?\n/.test(t)||/^999\s*\r?\n/.test(t))return 'dxf';
  if(/^(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/i.test(t))return 'svg';
  if(t.startsWith('{')||t.startsWith('['))return 'json';
  return 'unknown';
 }
 function classifyJson(value){
  if(value&&typeof value==='object'&&!Array.isArray(value)){
   if(Array.isArray(value.walls)&&value.walls.length&&value.walls.every(w=>rpMatrix(w?.transform)&&Array.isArray(w.dimensions)))return 'roomplan';
   if(value.type==='FeatureCollection'||value.type==='Feature')return 'geojson';
  }
  return 'project';
 }
 // Uniform reduction keeping the aspect ratio; the plan is calibrated afterwards, so no scale is lost.
 function fitRaster(width,height,maxSide=LIMITS.rasterSide,maxPixels=LIMITS.rasterPixels){
  if(!(width>0&&height>0))throw Error(tx('Dimensiones de imagen no válidas.','Invalid image dimensions.'));
  const factor=Math.min(1,maxSide/Math.max(width,height),Math.sqrt(maxPixels/(width*height)));
  return {factor,width:Math.max(1,Math.floor(width*factor)),height:Math.max(1,Math.floor(height*factor))};
 }

 const UNIT_MM={1:25.4,2:304.8,4:1,5:10,6:1000,14:100};
 const UNIT_NAME={0:'sin unidades (se asumen mm)',1:'pulgadas',2:'pies',4:'mm',5:'cm',6:'m',14:'dm'};
 const WALL_LAYER=/mur|wall|tabiq|pared|cerram|fachad|partition|a-wal/i,DOOR=/door|puert/i,WINDOW=/window|ventan/i;
 function segmentsOf(entity){
  const v=entity.vertices||[],out=[];
  if(entity.type==='LINE'&&v.length>=2)out.push([v[0],v[1]]);
  if((entity.type==='LWPOLYLINE'||entity.type==='POLYLINE')&&v.length>=2){for(let i=0;i+1<v.length;i++)out.push([v[i],v[i+1]]);if(entity.shape&&v.length>2)out.push([v[v.length-1],v[0]]);}
  return out.filter(([a,b])=>[a?.x,a?.y,b?.x,b?.y].every(Number.isFinite));
 }
 // Two parallel overlapping faces 50–600 mm apart are one wall: centre line plus measured thickness.
 function pairFaces(segments){
  const n=segments.length,used=new Uint8Array(n),walls=[];
  const info=segments.map(([a,b])=>{const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);return {a,b,len,ux:dx/len,uy:dy/len};});
  for(let i=0;i<n;i++){
   if(used[i])continue;const s=info[i];let best=null;
   for(let j=i+1;j<n;j++){
    if(used[j])continue;const o=info[j];
    if(Math.abs(s.ux*o.uy-s.uy*o.ux)>0.0175)continue;
    const dist=Math.abs((o.a.x-s.a.x)*-s.uy+(o.a.y-s.a.y)*s.ux);if(dist<50||dist>600)continue;
    const p0=(o.a.x-s.a.x)*s.ux+(o.a.y-s.a.y)*s.uy,p1=(o.b.x-s.a.x)*s.ux+(o.b.y-s.a.y)*s.uy,omin=Math.min(p0,p1),omax=Math.max(p0,p1);
    if(Math.min(s.len,omax)-Math.max(0,omin)<0.5*Math.min(s.len,o.len))continue;
    // The centre line ends halfway between both faces, so outer and inner corners meet on the wall axis.
    if(!best||dist<best.dist)best={j,dist,lo:omin/2,hi:(s.len+omax)/2};
   }
   if(best){
    used[i]=used[best.j]=1;const o=info[best.j],side=Math.sign((o.a.x-s.a.x)*-s.uy+(o.a.y-s.a.y)*s.ux)||1,nx=-s.uy*side*best.dist/2,ny=s.ux*side*best.dist/2;
    walls.push({a:{x:s.a.x+s.ux*best.lo+nx,y:s.a.y+s.uy*best.lo+ny},b:{x:s.a.x+s.ux*best.hi+nx,y:s.a.y+s.uy*best.hi+ny},thickness:best.dist,paired:true});
   }
  }
  for(let i=0;i<n;i++)if(!used[i])walls.push({a:info[i].a,b:info[i].b,thickness:null,paired:false});
  return walls;
 }
 // Drawings where every wall piece is its own closed rectangle (four consecutive sides): the rectangle already says which two
 // faces belong together. Only used when nearly the whole wall layer is drawn that way; otherwise null and pairFaces decides.
 function rectangleWalls(segments){
  const rects=[],rest=[],near=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)<=2;
  for(let i=0;i<segments.length;){
   const q=segments.slice(i,i+4),v=q.map(([a,b])=>({x:b.x-a.x,y:b.y-a.y})),L=v.map(p=>Math.hypot(p.x,p.y));
   if(q.length===4&&q.every((s,k)=>near(s[1],q[(k+1)%4][0]))&&Math.abs(v[0].x*v[1].x+v[0].y*v[1].y)<=0.0175*L[0]*L[1]&&Math.abs(L[0]-L[2])<=2&&Math.abs(L[1]-L[3])<=2){rects.push({c:q.map(s=>s[0]),L});i+=4;}
   else rest.push(segments[i++]);
  }
  if(rects.length<3||rest.length*4>segments.length)return null;
  const mid=(p,q)=>({x:(p.x+q.x)/2,y:(p.y+q.y)/2}),axis=({c,L},k)=>({a:mid(c[k],c[(k+3)%4]),b:mid(c[k+1],c[(k+2)%4]),thickness:L[1-k],paired:true}),long=r=>r.L[0]>=r.L[1]?0:1;
  if(rects.some(r=>Math.min(...r.L)<50||Math.min(...r.L)>600))return null;
  // A stub shorter than the wall it continues runs along that wall, not across it.
  const main=rects.map(r=>axis(r,long(r))),walls=rects.map((r,i)=>{const other=axis(r,1-long(r)),fits=w=>main.some((m,j)=>j!==i&&len2(m.a,m.b)>len2(w.a,w.b)&&Math.abs(m.thickness-w.thickness)<=5&&parallel(m,w)&&across(m,w.a)<=5);return other.thickness<=600&&!fits(main[i])&&fits(other)?other:main[i];});
  return [...walls,...pairFaces(rest)];
 }
 // ---- Plan assembly shared by DXF, vector PDF and IFC: walls (axis + thickness) → openings → rooms. ----
 const DEFAULT_T=100,len2=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
 const frame=w=>{const L=len2(w.a,w.b)||1;return {L,ux:(w.b.x-w.a.x)/L,uy:(w.b.y-w.a.y)/L};};
 const along=(w,p)=>{const f=frame(w);return (p.x-w.a.x)*f.ux+(p.y-w.a.y)*f.uy;};
 const across=(w,p)=>{const f=frame(w);return Math.abs((p.x-w.a.x)*-f.uy+(p.y-w.a.y)*f.ux);};
 const at=(w,t)=>{const f=frame(w);return {x:w.a.x+f.ux*t,y:w.a.y+f.uy*t};};
 const thick=w=>w.thickness||DEFAULT_T;
 const parallel=(v,w)=>{const a=frame(v),b=frame(w);return Math.abs(a.ux*b.uy-a.uy*b.ux)<0.0175;};
 function lineHit(w,h){const a=frame(w),b=frame(h),den=a.ux*b.uy-a.uy*b.ux;if(Math.abs(den)<1e-9)return null;const dx=h.a.x-w.a.x,dy=h.a.y-w.a.y,t=(dx*b.uy-dy*b.ux)/den,u=(dx*a.uy-dy*a.ux)/den;return {t,u,point:{x:w.a.x+a.ux*t,y:w.a.y+a.uy*t}};}
 // Double-line drawings: jambs and end caps are short unpaired lines; single faces inside a paired wall are duplicates.
 function cleanWalls(input){
  const anyPaired=input.some(w=>w.paired);
  let walls=input.map(w=>({...w,openings:[...(w.openings||[])]})).filter(w=>len2(w.a,w.b)>=50&&(!anyPaired||w.paired||len2(w.a,w.b)>=400));
  if(anyPaired)walls=walls.filter(w=>w.paired||!walls.some(h=>h!==w&&h.paired&&[w.a,w.b].every(p=>across(h,p)<=thick(h)/2+5&&along(h,p)>=-5&&along(h,p)<=frame(h).L+5)));
  walls=walls.filter((w,i)=>!walls.some((h,j)=>j!==i&&parallel(h,w)&&Math.abs(thick(h)-thick(w))<=30&&[w.a,w.b].every(p=>across(h,p)<=30&&along(h,p)>=-5&&along(h,p)<=frame(h).L+5)&&(len2(h.a,h.b)>len2(w.a,w.b)||j<i)));
  // T-junctions and corners: extend an end to the axis of the wall it touches (within that wall's half thickness).
  for(const w of walls)for(const end of ['a','b']){
   let best=null;
   for(const h of walls){
    if(h===w||parallel(h,w))continue;const hit=lineHit(w,h);if(!hit)continue;
    const move=len2(w[end],hit.point),tol=thick(h)/2+60,L=frame(h).L;
    if(move>tol||hit.u<-tol||hit.u>L+tol)continue;
    if(!best||move<best.move)best={move,point:hit.point,h,u:hit.u};
   }
   if(best){w[end]=best.point;const h=best.h,L=frame(h).L;if(best.u<0)h.a=best.point;else if(best.u>L)h.b=best.point;}
  }
  return walls;
 }
 // Two collinear pieces of similar thickness separated by 0.45–2.7 m are one wall with an opening in the gap. A wider gap
 // (up to 8 m) only counts when a window drawn on its own layer fills it.
 function mergeGaps(walls,hints=[]){
  const drawn=hints.filter(h=>h.kind==='window'&&h.points.length===2);
  const filled=(v,gap)=>drawn.some(h=>h.points.every(p=>across(v,p)<=thick(v)/2+30)&&Math.min(...h.points.map(p=>along(v,p)))<=gap[0]+60&&Math.max(...h.points.map(p=>along(v,p)))>=gap[1]-60);
  let merged=true;
  while(merged){
   merged=false;
   outer:for(let i=0;i<walls.length;i++)for(let j=i+1;j<walls.length;j++){
    const v=walls[i],w=walls[j];
    if(!parallel(v,w)||across(v,w.a)>30||across(v,w.b)>30||Math.abs(thick(v)-thick(w))>30)continue;
    const L=frame(v).L,ja=along(v,w.a),jb=along(v,w.b),lo=Math.min(ja,jb),hi=Math.max(ja,jb);
    let gap=null;if(lo>L)gap=[L,lo];else if(hi<0)gap=[hi,0];if(!gap)continue;
    const g=gap[1]-gap[0];if(g<450||g>8000||g>2700&&!filled(v,gap))continue;
    // Another piece of the same wall standing inside the gap means these two are not neighbours.
    if(walls.some(h=>h!==v&&h!==w&&parallel(v,h)&&across(v,h.a)<=30&&across(v,h.b)<=30&&Math.min(gap[1],Math.max(along(v,h.a),along(v,h.b)))-Math.max(gap[0],Math.min(along(v,h.a),along(v,h.b)))>1))continue;
    const start=Math.min(0,lo),end=Math.max(L,hi);
    const next={a:at(v,start),b:at(v,end),thickness:Math.max(thick(v),thick(w)),paired:v.paired||w.paired,height:Math.max(v.height||0,w.height||0)||undefined,openings:[...v.openings,...w.openings,{p1:at(v,gap[0]),p2:at(v,gap[1]),kind:'opening',gap:true}]};
    walls.splice(j,1);walls.splice(i,1,next);merged=true;break outer;
   }
  }
  return walls;
 }
 // H-15 · A door drawn against a corner leaves no wall piece on its other side: the wall stops at the door and the rooms on
 // both sides run together. Only a drawn door that fills the space between a loose wall end and the wall facing it closes
 // that space: the end is carried to the facing wall's axis, with the door in it.
 function cornerDoors(walls,hints){
  const doors=hints.filter(h=>h.kind==='door'&&!h.wallRef);if(!doors.length)return walls;
  const touches=(w,p)=>walls.some(h=>h!==w&&!parallel(h,w)&&across(h,p)<=thick(h)/2+5&&along(h,p)>=-thick(h)&&along(h,p)<=frame(h).L+thick(h));
  for(const w of walls)for(const end of ['a','b']){
   if(touches(w,w[end]))continue;
   const other=end==='a'?'b':'a',axis={a:w[other],b:w[end]},L=frame(axis).L;let best=null;
   for(const d of doors){
    const on=d.points.filter(p=>across(axis,p)<=thick(w)/2+150).map(p=>along(axis,p));if(on.length<2)continue;
    const t0=Math.min(...on),t1=Math.max(...on);if(Math.abs(t0-L)>150||t1-t0<500||t1-t0>1300)continue;
    for(const h of walls){
     if(h===w||parallel(h,w))continue;const hit=lineHit(axis,h),tol=thick(h)/2+60;if(!hit||hit.u<-tol||hit.u>frame(h).L+tol)continue;
     const rest=hit.t-t1;if(rest<-60||rest>thick(h)/2+150)continue;
     if(!best||hit.t<best.t)best={t:hit.t,point:hit.point,h,from:Math.max(L,t0),to:t1};
    }
   }
   if(!best)continue;
   // The door never enters the facing wall.
   const p1=at(axis,best.from),p2=at(axis,Math.min(best.to,best.t-thick(best.h)/2));if(len2(p1,p2)<400)continue;
   w[end]=best.point;w.openings.push({p1,p2,kind:'door'});
   // Two pieces of the facing wall that overlap at this junction meet at its axis.
   for(const h of walls)if(h!==w&&parallel(h,best.h)&&across(best.h,h.a)<=30&&across(best.h,h.b)<=30)for(const e of ['a','b'])if(len2(h[e],best.point)<=thick(w)/2+60&&len2(h[e],best.point)>1)h[e]=best.point;
  }
  return walls;
 }
 // Door/window evidence (CAD blocks, swing arcs, BIM elements) becomes an opening on the wall it sits on.
 function placeHints(walls,hints){
  let placed=0,upgraded=0,skipped=0;
  for(const hint of hints){
   let best=null;const pool=hint.wallRef&&walls.some(w=>w.ref===hint.wallRef)?walls.filter(w=>w.ref===hint.wallRef):walls;
   for(const w of pool){
    const L=frame(w).L,ts=hint.points.map(p=>along(w,p)),near=Math.min(...hint.points.map(p=>across(w,p)));
    const t0=Math.max(0,Math.min(...ts)),t1=Math.min(L,Math.max(...ts));
    if(near>thick(w)/2+150||t1-t0<(w.ref!==undefined&&w.ref===hint.wallRef?50:300))continue;
    if(!best||near<best.near)best={w,t0,t1,near};
   }
   if(!best){skipped++;continue;}
   const {w,t0,t1}=best,existing=w.openings.find(o=>{if(o.meta&&hint.meta&&(o.meta.sillHeightMm+o.meta.heightMm<=hint.meta.sillHeightMm||hint.meta.sillHeightMm+hint.meta.heightMm<=o.meta.sillHeightMm))return false;const a=Math.min(along(w,o.p1),along(w,o.p2)),b=Math.max(along(w,o.p1),along(w,o.p2));return Math.min(b,t1)-Math.max(a,t0)>=0.5*Math.min(b-a,t1-t0);});
   if(existing){if(existing.kind==='opening'||hint.strong&&!(hint.windowLine))existing.kind=hint.kind;if(hint.meta)existing.meta=hint.meta;upgraded++;continue;}
   if(hint.weak){skipped++;continue;}
   const width=hint.meta?t1-t0:Math.max(400,Math.min(3000,t1-t0)),mid=(t0+t1)/2;
   w.openings.push({p1:at(w,mid-width/2),p2:at(w,mid+width/2),kind:hint.kind,meta:hint.meta});placed++;
  }
  return {placed,upgraded,skipped};
 }
 function signedArea(poly){let s=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];s+=a.x*b.y-b.x*a.y;}return s/2;}
 function inside(p,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)c=!c;}return c;}
 // Rooms are the bounded faces of the wall-axis graph, shrunk by half of each bounding wall's thickness.
 // H-15 (examen Casa Almendro): el PDF imprime un nombre largo en varias líneas, cada una un texto suelto. Se juntan las líneas
 // apiladas dentro de la misma estancia (a menos de 700 mm en vertical y 1500 mm en horizontal de otra del grupo), de arriba
 // abajo (en el espacio del PDF la y crece hacia arriba: la primera línea es la de mayor y). Solo lo pide el lector de PDF: en DXF y RoomPlan cada estancia trae su nombre en un texto.
 function stackedName(words,first){
  const group=[first];for(let added=true;added;){added=false;for(const w of words)if(!group.includes(w)&&group.some(g=>Math.abs(g.point.y-w.point.y)<=700&&Math.abs(g.point.x-w.point.x)<=1500)){group.push(w);added=true;}}
  group.sort((a,b)=>b.point.y-a.point.y);
  return {name:group.map(w=>w.text.trim()).join(' '),at:{x:group.reduce((s,w)=>s+w.point.x,0)/group.length,y:group.reduce((s,w)=>s+w.point.y,0)/group.length}};
 }
 function findRooms(walls,labels=[],{joinLines=false}={}){
  const cuts=walls.map(w=>[0,frame(w).L]);
  for(let i=0;i<walls.length;i++)for(let j=i+1;j<walls.length;j++){const hit=lineHit(walls[i],walls[j]);if(!hit)continue;const Li=frame(walls[i]).L,Lj=frame(walls[j]).L;if(hit.t>=-2&&hit.t<=Li+2&&hit.u>=-2&&hit.u<=Lj+2){cuts[i].push(Math.max(0,Math.min(Li,hit.t)));cuts[j].push(Math.max(0,Math.min(Lj,hit.u)));}}
  const nodes=[],key=p=>{let n=nodes.findIndex(q=>len2(q,p)<=5);if(n<0){nodes.push({x:p.x,y:p.y});n=nodes.length-1;}return n;},edges=new Map();
  walls.forEach((w,i)=>{const ts=[...new Set(cuts[i].map(t=>Math.round(t)))].sort((a,b)=>a-b);for(let k=0;k+1<ts.length;k++){if(ts[k+1]-ts[k]<5)continue;const u=key(at(w,ts[k])),v=key(at(w,ts[k+1]));if(u===v)continue;const id=u<v?`${u}-${v}`:`${v}-${u}`;if(!edges.has(id))edges.set(id,{u,v,t:thick(w)});}});
  let list=[...edges.values()];
  for(let pruned=true;pruned;){pruned=false;const deg=new Map();for(const e of list){deg.set(e.u,(deg.get(e.u)||0)+1);deg.set(e.v,(deg.get(e.v)||0)+1);}const kept=list.filter(e=>deg.get(e.u)>1&&deg.get(e.v)>1);if(kept.length<list.length){list=kept;pruned=true;}}
  const out=new Map();for(const e of list){for(const [a,b]of [[e.u,e.v],[e.v,e.u]]){if(!out.has(a))out.set(a,[]);out.get(a).push({to:b,t:e.t,angle:Math.atan2(nodes[b].y-nodes[a].y,nodes[b].x-nodes[a].x)});}}
  for(const arr of out.values())arr.sort((x,y)=>x.angle-y.angle);
  const seen=new Set(),faces=[];
  for(const [start,arr]of out)for(const first of arr){
   if(seen.has(`${start}>${first.to}`))continue;const poly=[],thicknesses=[];let u=start,e=first,guard=0;
   while(!seen.has(`${u}>${e.to}`)&&guard++<1000){seen.add(`${u}>${e.to}`);poly.push(nodes[u]);thicknesses.push(e.t);const v=e.to,around=out.get(v),back=around.findIndex(x=>x.to===u);const next=around[(back-1+around.length)%around.length];u=v;e=next;}
   if(poly.length>=3)faces.push({poly,thicknesses,area:signedArea(poly)});
  }
  if(!faces.length)return [];
  const outerSign=Math.sign(faces.reduce((m,f)=>Math.abs(f.area)>Math.abs(m.area)?f:m).area),rooms=[];
  for(const f of faces){
   if(Math.sign(f.area)===outerSign||Math.abs(f.area)<1e6)continue;
   // Merge collinear consecutive edges (a jog under 1 mm is drawing noise; offset, it would fold the outline), then offset every edge inwards by half its wall thickness.
   const pts=[],ts=[];for(let i=0;i<f.poly.length;i++){const a=f.poly[(i-1+f.poly.length)%f.poly.length],b=f.poly[i],c=f.poly[(i+1)%f.poly.length],cross=(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);if(Math.abs(cross)>1e-6*len2(a,b)*len2(b,c)&&Math.abs(cross)>len2(a,c)){pts.push(b);ts.push(f.thicknesses[i]);}}
   if(pts.length<3)continue;const ccw=signedArea(pts)>0,lines=pts.map((a,i)=>{const b=pts[(i+1)%pts.length],L=len2(a,b),nx=(ccw?-1:1)*(b.y-a.y)/L,ny=(ccw?1:-1)*(b.x-a.x)/L,d=ts[i]/2;return {a:{x:a.x+nx*d,y:a.y+ny*d},b:{x:b.x+nx*d,y:b.y+ny*d}};});
   const poly=lines.map((l,i)=>{const prev=lines[(i-1+lines.length)%lines.length],hit=lineHit(prev,l);return hit?hit.point:l.a;});
   if(Math.abs(signedArea(poly))<0.5e6||poly.length>200)continue;
   const words=labels.filter(l=>inside(l.point,poly)&&!/\d/.test(l.text)&&l.text.trim()),label=words[0];
   // Con joinLines (PDF), la etiqueta va donde el plano imprime el nombre: en una estancia en L la media de los vértices puede
   // caer junto a otra estancia y las etiquetas se pisan.
   const stacked=label&&joinLines?stackedName(words,label):null;
   rooms.push({polygon:poly,name:label?(stacked?stacked.name:label.text.trim()).slice(0,100):null,...(stacked?{at:stacked.at}:{})});
  }
  return rooms;
 }
 // PSC-37 · A leaf read from IFC (its local X, Y up; it opens towards local +Y) as the swing of a wall running along u (Y down).
 function swingOn(ux,uy,leaf){const along=leaf.x*ux-leaf.y*uy>0;return {hinge:along===leaf.left?'start':'end',side:along?'left':'right'};}
 // What the file declares about a wall. Only an explicit statement is taken; anything else stays undeclared.
 function declaredWall(properties,own){
  const get=(set,name)=>{const v=properties.find(p=>p.set===set&&p.name===name);return v?.values?v.values.length===1?v.values[0].value:undefined:v?.value;},yes=v=>v===true||v==='T',no=v=>v===false||v==='F',out={};
  const status={NEW:'new',EXISTING:'existing',DEMOLISH:'demolished'}[String(get('Pset_WallCommon','Status')||'').toUpperCase()];if(status)out.status=status;
  if(own){const s=get('Rubik_Wall','Structure'),from=get('Rubik_Wall','StructureSource');if(['load-bearing','exterior','partition','low','unknown','other'].includes(s))out.structure=s;if(['professional','imported','pending-review'].includes(from))out.structureSource=from;return out;}
  const bears=get('Pset_WallCommon','LoadBearing');
  if(yes(bears))Object.assign(out,{structure:'load-bearing',structureSource:'imported'});
  else if(no(bears)&&no(get('Pset_WallCommon','IsExternal')))Object.assign(out,{structure:'partition',structureSource:'imported'});
  return out;
 }
 function tidyOutline(points){
  let q=points.slice();
  for(let changed=true;changed&&q.length>3;){changed=false;
   for(let i=0;i<q.length&&q.length>3;i++){const a=q[(i-1+q.length)%q.length],b=q[i],c=q[(i+1)%q.length],ab=len2(a,b),bc=len2(b,c),cross=(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);
    if(ab<20||Math.abs(cross)<=1e-3*ab*bc){q.splice(i,1);changed=true;i--;}}
  }
  return q;
 }
 function buildProject({name,walls,rooms,map,scale,wallStatus='new'}){
  const p=T.blank(name),ids=[],guids={};let skippedOpenings=0;
  for(const w of walls){const a=C.point(map(w.a)),b=C.point(map(w.b));if(len2(a,b)<10){ids.push(null);continue;}const id=C.id('wal');ids.push(id);p.walls.push({id,start:a,end:b,thicknessMm:Math.max(10,Math.min(1500,Math.round(thick(w)))),heightMm:w.height>=100&&w.height<=100000?Math.round(w.height):p.defaults.wallHeightMm,structure:'unknown',status:wallStatus,source:{method:'imported',review:'unreviewed'}});}
  walls.forEach((w,i)=>{if(!ids[i]){skippedOpenings+=(w.openings||[]).length;return;}for(const o of w.openings||[]){const c=map({x:(o.p1.x+o.p2.x)/2,y:(o.p1.y+o.p2.y)/2}),width=Math.round(len2(o.p1,o.p2));try{const made=T.opening(p,ids[i],c,o.kind,width),wallHeight=p.walls.find(x=>x.id===ids[i]).heightMm,m=o.meta;made.source={method:'imported',review:'unreviewed'};if(m?.guid)guids[made.id]=m.guid;if(m?.leaf&&made.kind==='door'){const v=p.walls.find(x=>x.id===ids[i]);made.swing=swingOn(v.end.x-v.start.x,v.end.y-v.start.y,m.leaf);}if(m&&m.heightMm>0){const sill=m.sillHeightMm??made.sillHeightMm;if(sill>=0&&m.heightMm+sill<=wallHeight){made.heightMm=m.heightMm;made.sillHeightMm=sill;}}}catch{skippedOpenings++;}}});
  const floor=p.materials.find(m=>m.category==='floor').id;let n=0;
  for(const r of rooms){const polygon=r.polygon.map(q=>C.point(map(q)));const printed=r.at?C.point(map(r.at)):null,labelAt=printed&&inside(printed,polygon)?printed:C.point({x:polygon.reduce((s,v)=>s+v.x,0)/polygon.length,y:polygon.reduce((s,v)=>s+v.y,0)/polygon.length});const id=C.id('rom');if(r.guid)guids[id]={space:r.guid};p.rooms.push({id,name:r.name||(++n,tx(`Estancia ${n}`,`Room ${n}`)),family:r.family||'unspecified',polygon,labelAt,floorMaterialId:floor,countsTowardArea:r.counts!==false,source:{method:'imported',review:'unreviewed'}});}
  // A room outline that the project cannot hold is left out and counted; walls and openings are still imported.
  let skippedRooms=0;
  // H-15 (examen Casa Almendro): donde se juntan muros de grosores distintos, el contorno desplazado hacia dentro puede dejar un
  // pico de pocos milímetros que vuelve sobre sí mismo; el validador lo rechaza como autointersección y la estancia se perdía
  // (el salón del PDF). Solo si la estancia no valida, se quitan los vértices repetidos (< 20 mm) y los alineados o de ida y
  // vuelta, y se valida otra vez. Lo que ya validaba no cambia.
  const fits=r=>{try{const only=T.blank(name);only.rooms=[r];C.raiseVersion(only,'1.6.0');C.validate(only);return true;}catch{return false;}};
  p.rooms=p.rooms.filter(r=>{if(fits(r))return true;const polygon=tidyOutline(r.polygon);if(polygon.length>=3&&polygon.length<r.polygon.length&&fits({...r,polygon})){r.polygon=polygon;return true;}skippedRooms++;return false;});
  if(p.rooms.length)C.raiseVersion(p,'1.6.0');
  p.scale=scale;C.validate(p);
  const kinds={door:0,window:0,opening:0};for(const o of p.openings)kinds[o.kind==='sliding-door'?'door':o.kind]++;
  return {project:p,openings:kinds,skippedOpenings,skippedRooms,guids};
 }
 // H-15 (examen Casa Almendro), estancias: con joinLines, el nombre impreso en varias líneas se une entero (stackedName).
 // Las puertas junto a un muro perpendicular ya las cierra cornerDoors; closeDoorEnds de claude/examen-arreglos no se trae.
 function assemble(rawWalls,{hints=[],labels=[],joinLines=false}={}){
  const walls=cornerDoors(mergeGaps(cleanWalls(rawWalls),hints),hints),evidence=placeHints(walls,hints),rooms=findRooms(walls,labels,{joinLines});
  return {walls,rooms,evidence};
 }
 function bounds(walls){const xs=walls.flatMap(w=>[w.a.x,w.b.x]),ys=walls.flatMap(w=>[w.a.y,w.b.y]);return {minX:Math.min(...xs),maxX:Math.max(...xs),minY:Math.min(...ys),maxY:Math.max(...ys)};}

 // H-17 · Imports whose file has no rooms: outdoor names that ended up counting as usable area, and outdoor labels with no
 // room around them (a porch or a yard is open on one side). Only reported; nothing is decided from a name.
 // With joined multi-line names (PDF), a printed line that starts a room's full name («Terraza» of «Terraza sobre el salón»)
 // belongs to that room: it is not missing.
 function exteriors(project,labels=[]){
  const latin=t=>!/[\u3400-\u9fff\uf900-\ufaff]/.test(t),names=project.rooms.map(r=>r.name),clean=[...new Set(labels.map(l=>String(l.text||'').trim().slice(0,100)))];
  return {counted:project.rooms.filter(r=>r.countsTowardArea!==false&&latin(r.name)&&C.exteriorName(r.name)).map(r=>r.name),
   missing:clean.filter(t=>t.length>=3&&t.length<=40&&latin(t)&&!/\d/.test(t)&&C.exteriorName(t)&&!names.some(n=>n===t||n.startsWith(t+' ')))};
 }

 // Extent of the swept part only (end points plus the quadrant points inside the sweep), not the full circle.
 function arcPoints(e){
  const {center:c,radius:r}=e;if(e.type!=='ARC')return [{x:c.x-r,y:c.y-r},{x:c.x+r,y:c.y+r}];
  const start=e.startAngle,end=e.endAngle>start?e.endAngle:e.endAngle+2*Math.PI,angles=[start,end];
  for(let k=Math.ceil(start/(Math.PI/2));k*Math.PI/2<end;k++)angles.push(k*Math.PI/2);
  return [c,...angles.map(a=>({x:c.x+r*Math.cos(a),y:c.y+r*Math.sin(a)}))];
 }
 function blockPoints(block){
  const pts=[];for(const e of block?.entities||[]){if(e.vertices)pts.push(...e.vertices);if(e.center&&e.radius)pts.push(...arcPoints(e));if(e.position)pts.push(e.position);}
  return pts.filter(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y));
 }
 function insertFootprint(e,block,toMm){
  const pts=blockPoints(block);if(!pts.length)return null;const base=block.position||{x:0,y:0},xs=pts.map(p=>p.x-base.x),ys=pts.map(p=>p.y-base.y);
  const corners=[[Math.min(...xs),Math.min(...ys)],[Math.max(...xs),Math.min(...ys)],[Math.max(...xs),Math.max(...ys)],[Math.min(...xs),Math.max(...ys)]],r=(e.rotation||0)*Math.PI/180,sx=e.xScale??1,sy=e.yScale??1;
  return corners.map(([x,y])=>{const X=x*sx,Y=y*sy;return {x:(e.position.x+X*Math.cos(r)-Y*Math.sin(r))*toMm,y:(e.position.y+X*Math.sin(r)+Y*Math.cos(r))*toMm};});
 }
 // G-02 DXF carries explicit architectural footprints. Other DXF files retain the face pairing heuristic.
 function rubikDxfGeometry(dxf,labels){
  if(dxf.header?.$INSUNITS!==4||!Object.hasOwn(dxf.tables?.layer?.layers||{},DxfIntegrity.auxiliaryLayer))return null;
  const walls=[],rooms=[],mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const polygon=e=>e.type==='LWPOLYLINE'&&e.shape&&e.vertices?.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&!p.bulge)?e.vertices:null;
  for(const e of dxf.entities){
   if(e.layer===DxfIntegrity.auxiliaryLayer){
    const v=polygon(e);if(v?.length!==4)return null;
    const a=mid(v[0],v[3]),b=mid(v[1],v[2]),thickness=len2(v[0],v[3]),l=len2(a,b),tol=0.01;
    if(l<10||thickness<10||thickness>1500||Math.abs(len2(v[1],v[2])-thickness)>tol||
       Math.abs(len2(v[0],v[1])-l)>tol||Math.abs(len2(v[2],v[3])-l)>tol||
       Math.abs((b.x-a.x)*(v[0].x-v[3].x)+(b.y-a.y)*(v[0].y-v[3].y))/l>tol)return null;
    walls.push({a,b,thickness,paired:true,openings:[]});
   }else if(e.layer==='ROOMS'){
    const poly=polygon(e);
    if(poly?.length>=3&&Math.abs(signedArea(poly))>0){
     const label=labels.find(label=>label.layer==='ROOMS'&&inside(label.point,poly));
     // H-09 · El DXF de RUBIK marca en la capa SURFACES las estancias que no computan («… m² · No computa», en/zh igual):
     // se respeta al volver a importarlo para que porches y patios no sumen a la superficie útil.
     const area=labels.find(l=>l.layer==='SURFACES'&&inside(l.point,poly)&&/m\u00b2/.test(l.text));
     const excluded=!!area&&/\u00b7\s*(No computa|Excluded|\u4e0d\u8ba1\u5165)\s*$/.test(area.text);
     rooms.push({polygon:poly,name:label?.text,...(excluded?{counts:false}:{})});
    }
   }
  }
  return {walls,rooms};
 }
 const auxiliaryLayer=layer=>typeof layer==='string'&&layer.toUpperCase()===DxfIntegrity.auxiliaryLayer;
 function dxfToProject(dxf,options){return convertDxf(dxf,options);}
 async function dxfFromText(text,{parse,name}){
  let dxf;
  try{dxf=parse(text);}catch{throw Error(tx('No se pudo leer el DXF. Guárdalo como DXF ASCII (R2000 o posterior) y súbelo de nuevo.','The DXF could not be read. Save it as ASCII DXF (R2000 or later) and upload it again.'));}
  const seal=await DxfIntegrity.inspect(text);
  if(seal.verified)seal.heights=Array.from(text.matchAll(/^999\r?\nRUBIK-HEIGHT-MM (\d{3,6})\r?$/gm),m=>Number(m[1]));
  if(seal.verified)seal.holes=Array.from(text.matchAll(/^999\r?\nRUBIK-OPENING (\d+) (door|sliding-door|window|opening) ([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+) (start|end|-) (left|right|-)\r?$/gm),m=>({wall:+m[1],kind:m[2],offsetMm:+m[3],widthMm:+m[4],sillHeightMm:+m[5],heightMm:+m[6],hinge:m[7],side:m[8]}));
  return convertDxf(dxf,{name},seal);
 }
 function convertDxf(dxf,{name='Plano DXF'}={},{marked=false,verified=false,heights=[],holes=[]}={}){
  if(!dxf||!Array.isArray(dxf.entities))throw Error(tx('El DXF no contiene entidades legibles.','The DXF has no readable entities.'));
  const units=dxf.header?.$INSUNITS??0,toMm=units===0?1:UNIT_MM[units];
  if(!toMm)throw Error(tx(`Unidades DXF no admitidas ($INSUNITS=${units}). Exporta el plano en mm, cm o m.`,`DXF units not supported ($INSUNITS=${units}). Export the plan in mm, cm or m.`));
  const all=[],hints=[],labels=[],inserts={doors:0,windows:0};
  const layers=dxf.tables?.layer?.layers||{};
  const hasAuxiliary=Object.keys(layers).some(auxiliaryLayer)||dxf.entities.some(e=>auxiliaryLayer(e.layer));
  const editedRubik=(marked||hasAuxiliary)&&!verified;
  const hiddenLayers=new Set(Object.entries(layers).filter(([,layer])=>layer.visible===false||layer.frozen).map(([name])=>name.toUpperCase()));
  for(const e of dxf.entities){
   if(auxiliaryLayer(e.layer)||editedRubik&&hiddenLayers.has(e.layer?.toUpperCase()))continue;
   if(e.type==='INSERT'){const key=`${e.layer||''} ${e.name||''}`,kind=DOOR.test(key)?'door':WINDOW.test(key)?'window':null;if(!kind)continue;inserts[kind+'s']++;const points=insertFootprint(e,dxf.blocks?.[e.name],toMm);if(points)hints.push({kind,points,strong:true});continue;}
   if(e.type==='ARC'&&e.radius*toMm>=500&&e.radius*toMm<=1300&&Math.abs(((e.endAngle-e.startAngle)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI/2)<0.35){const c={x:e.center.x*toMm,y:e.center.y*toMm},R=e.radius*toMm;hints.push({kind:'door',points:[c,{x:c.x+R*Math.cos(e.startAngle),y:c.y+R*Math.sin(e.startAngle)},{x:c.x+R*Math.cos(e.endAngle),y:c.y+R*Math.sin(e.endAngle)}],weak:!DOOR.test(e.layer||'')});continue;}
   if((e.type==='TEXT'||e.type==='MTEXT')&&e.text){const q=e.startPoint||e.position;if(q)labels.push({layer:e.layer,text:String(e.text).replace(/\\[A-Za-z][^;]*;|[{}]/g,'').replace(/\\P/g,' '),point:{x:q.x*toMm,y:q.y*toMm}});continue;}
   for(const seg of segmentsOf(e))all.push({layer:e.layer||'0',seg:[{x:seg[0].x*toMm,y:seg[0].y*toMm},{x:seg[1].x*toMm,y:seg[1].y*toMm}]});
  }
  const onWallLayers=all.filter(s=>WALL_LAYER.test(s.layer));
  const chosen=(onWallLayers.length||editedRubik?onWallLayers:all).filter(s=>len2(s.seg[0],s.seg[1])>=50);
  if(chosen.length>LIMITS.dxfSegments)throw Error(tx(`El DXF tiene ${chosen.length} líneas candidatas (máximo ${LIMITS.dxfSegments}). Exporta solo la planta o la capa de muros.`,`The DXF has ${chosen.length} candidate lines (maximum ${LIMITS.dxfSegments}). Export only the floor plan or the wall layer.`));
  const explicit=verified?rubikDxfGeometry(dxf,labels):null;
  if(explicit&&heights.length===explicit.walls.length&&heights.every(h=>h>=100&&h<=100000)){
   explicit.walls.forEach((w,i)=>{w.height=heights[i];});
  }
  if(explicit&&!explicit.walls.length&&!explicit.rooms.length)throw Error(tx('No se encontraron muros activos ni estancias en el DXF de RUBIK.','No active walls or rooms were found in the RUBIK DXF.'));
  if(editedRubik&&!chosen.length)throw Error(tx('El DXF de RUBIK está modificado o sin verificación y no tiene muros visibles en capas reconocibles. Revisa las capas de muros en CAD y vuelve a importar.','The RUBIK DXF was modified or is not verified and has no visible walls on recognisable layers. Check the wall layers in CAD and import it again.'));
  if(!explicit&&!chosen.length&&units===0&&all.length&&all.every(s=>[...s.seg].every(q=>Math.abs(q.x-all[0].seg[0].x)<500&&Math.abs(q.y-all[0].seg[0].y)<500)))throw Error(tx('El DXF no declara unidades y parece dibujado en metros. Indica las unidades en tu programa CAD (orden UNITS) y vuelve a exportarlo.','The DXF does not state its units and seems to be drawn in metres. Set the units in your CAD program (UNITS command) and export it again.'));
  if(!explicit&&!chosen.length)throw Error(tx('No se encontraron líneas de muro (LINE/LWPOLYLINE/POLYLINE) en el DXF.','No wall lines (LINE/LWPOLYLINE/POLYLINE) were found in the DXF.'));
  const exact=!!explicit&&holes.length>0&&holes.every(h=>explicit.walls[h.wall]);
  if(exact)hints.length=0;
  else if(explicit){for(const {layer,seg:points} of all)if(layer==='WINDOWS'||layer==='DOORS_HIDDEN')hints.push({kind:layer==='WINDOWS'?'window':'opening',points});}
  // Foreign CAD: a window drawn with plain lines on a window layer is as good as a block. Its cross ticks are left out.
  else if(!editedRubik)for(const {layer,seg:points} of all)if(WINDOW.test(layer)&&len2(...points)>=400)hints.push({kind:'window',points,weak:true});
  const {walls,rooms,evidence}=explicit?{...explicit,evidence:placeHints(explicit.walls,hints)}:assemble(rectangleWalls(chosen.map(s=>s.seg))||pairFaces(chosen.map(s=>s.seg)),{hints,labels});
  const b=walls.length||!explicit?bounds(walls):bounds(rooms.flatMap(r=>r.polygon.map(a=>({a,b:a}))));
  if(b.maxX-b.minX>200000||b.maxY-b.minY>200000)throw Error(tx('El dibujo mide más de 200 m: revisa las unidades del DXF o exporta solo la planta.','The drawing is over 200 m long: check the DXF units or export only the floor plan.'));
  const built=buildProject({name,walls,rooms,map:q=>({x:q.x-b.minX+LIMITS.margin,y:b.maxY-q.y+LIMITS.margin}),scale:{confidence:'estimated',method:'declared-ratio',note:`Medidas tomadas del DXF (${UNIT_NAME[units]}). Revisa el resultado antes de usarlo como medida real.`}});
  if(exact){
   const p=built.project,b0=q=>({x:q.x-b.minX+LIMITS.margin,y:b.maxY-q.y+LIMITS.margin});
   for(const {wall,hinge,side,...h} of holes){
    const w=walls[wall],own=p.walls.find(v=>len2(v.start,b0(w.a))<2&&len2(v.end,b0(w.b))<2);
    if(own&&!w.height)own.heightMm=Math.max(own.heightMm,h.sillHeightMm+h.heightMm);
    const L=own?len2(own.start,own.end):0;
    if(!own||h.offsetMm>=L){built.skippedOpenings++;continue;}
    p.openings.push({id:C.id('opn'),wallId:own.id,...h,widthMm:Math.min(h.widthMm,L-h.offsetMm),...(h.kind==='door'?{swing:{hinge:hinge==='-'?'start':hinge,side:side==='-'?'left':side}}:{}),source:{method:'imported',review:'unreviewed'}});
    built.openings[h.kind==='sliding-door'?'door':h.kind]++;
   }
   C.validate(p);
  }
  return {project:built.project,report:{units:UNIT_NAME[units],assumedUnits:units===0,layerFilter:onWallLayers.length>0,editedRubik,walls:built.project.walls.length,paired:walls.filter(w=>w.paired).length,openings:built.openings,rooms:built.project.rooms.length,roomNames:built.project.rooms.map(r=>r.name),inserts,unplaced:evidence.skipped+built.skippedOpenings,omittedRooms:built.skippedRooms,exteriors:exteriors(built.project,labels)}};
 }

 // ---- IFC (BIM). web-ifc returns metres with Y up; the plan is (x, -z). ----
 function ifcExtract(api,W,data){
  const m=api.OpenModel(data);if(m<0)throw Error(tx('No se pudo abrir el IFC.','The IFC could not be opened.'));
  try{
   const ids=type=>{if(type===undefined)return [];const v=api.GetLineIDsWithType(m,type),out=[];for(let i=0;i<v.size();i++)out.push(v.get(i));return out;};
   const meshOf=id=>{const verts=[],tris=[];const mesh=api.GetFlatMesh(m,id);
    for(let g=0;g<mesh.geometries.size();g++){const pg=mesh.geometries.get(g),geo=api.GetGeometry(m,pg.geometryExpressID),v=api.GetVertexArray(geo.GetVertexData(),geo.GetVertexDataSize()),ix=api.GetIndexArray(geo.GetIndexData(),geo.GetIndexDataSize()),t=pg.flatTransformation,base=verts.length;
     for(let k=0;k<v.length;k+=6){const x=v[k],y=v[k+1],z=v[k+2];verts.push({x:(t[0]*x+t[4]*y+t[8]*z+t[12])*1000,y:-(t[2]*x+t[6]*y+t[10]*z+t[14])*1000,h:(t[1]*x+t[5]*y+t[9]*z+t[13])*1000});}
     for(let k=0;k<ix.length;k+=3)tris.push([base+ix[k],base+ix[k+1],base+ix[k+2]]);geo.delete?.();}
    return {verts,tris};};
   const span=verts=>({minH:Math.min(...verts.map(v=>v.h)),maxH:Math.max(...verts.map(v=>v.h))});
   function slope(verts){
    const {minH,maxH}=span(verts);
    if(verts.length>5000||verts.filter(v=>v.h>minH+1&&v.h<maxH-1).length===0)return;
    const {a,b}=wallFromPoints(verts),length=len2(a,b);
    if(length<100)return;
    const along=v=>((v.x-a.x)*(b.x-a.x)+(v.y-a.y)*(b.y-a.y))/length;
    const height=d=>Math.round(Math.max(...verts.filter(v=>Math.abs(along(v)-d)<1).map(v=>v.h-minH)));
    const h=height(0),end=height(length);
    if(h===end||Math.min(h,end)<500||Math.max(h,end)>100000)return;
    if(verts.some(v=>v.h-minH>h+(end-h)*along(v)/length+1))return;
    if(!verts.every(v=>v.h-minH<1||Math.abs(v.h-minH-h-(end-h)*along(v)/length)<1))return;
    return {h,end};
   }
   const hosts=new Map();
   for(const id of ids(W.IFCRELVOIDSELEMENT)){
    const rel=api.GetLine(m,id);
    hosts.set(rel.RelatedOpeningElement.value,rel.RelatingBuildingElement.value);
   }
   // Recover paired stations from IFC4 ribbons, without relying on names or custom properties.
   // Accept only millimetre geometry that matches the actual mesh after translation.
   function stations(src,verts){
    const read=ref=>Number.isSafeInteger(ref?.value)&&ref.value>0?line(ref.value):null;
    const reps=read(src?.Representation)?.Representations;
    if(reps?.length!==1)return;
    const items=read(reps[0])?.Items;
    if(items?.length!==1)return;
    const item=read(items[0]),coords=read(item?.Coordinates)?.CoordList;
    const poly=read(read(item?.SweptArea)?.OuterCurve)?.Points;
    const xy=row=>({x:row[0].value,y:row[1].value});
    const rows=[];
    if(coords?.length>=8&&coords.length<=4100&&coords.length%4===0){
     for(let i=0;i<coords.length;i+=4){
      const [a,b,c,d]=coords.slice(i,i+4);
      if(![a,b,c,d].every(r=>r?.length===3)||a[2].value!==coords[0][2].value||b[2].value!==a[2].value||
        c[2].value!==d[2].value||len2(xy(a),xy(c))>.01||len2(xy(b),xy(d))>.01)return;
      rows.push([xy(a),xy(b),c[2].value-a[2].value]);
     }
    }else if(poly?.length>=35&&poly.length<=2051&&poly.length%2===1){
     const pts=poly.map(p=>read(p)?.Coordinates);
     if(!pts.every(r=>r?.length===2)||len2(xy(pts[0]),xy(pts.at(-1)))>.01)return;
     for(let i=0;i<(pts.length-1)/2;i++)rows.push([xy(pts[i]),xy(pts[pts.length-2-i]),item.Depth?.value]);
    }else return;
    const {minH,maxH}=span(verts);
    if(Math.abs(Math.max(...rows.map(r=>r[2]))-(maxH-minH))>.5)return;
    const edge=rows.flatMap(([a,b])=>[a,b]);
    for(const k of ['x','y']){
     const axis=verts.map(p=>p[k]),raw=edge.map(p=>p[k]);
     const delta=Math.min(...axis)-Math.min(...raw);
     if(!Number.isFinite(delta)||Math.abs(Math.max(...raw)+delta-Math.max(...axis))>.5)return;
     for(const pt of edge)pt[k]+=delta;
    }
    const grid=new Set(verts.map(v=>Math.round(v.x)+','+Math.round(v.y)));
    if(!edge.every(p=>grid.has(Math.round(p.x)+','+Math.round(p.y))))return;
    return rows.map(([a,b,h])=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2,h,a,b}));
   }
   function quadratic(rows){
    if(!rows||rows.length<17||rows.some(p=>!Number.isFinite(p.h)))return;
    const start=rows[0],end=rows.at(-1),n=rows.length-1,i=Math.floor(n/2),t=i/n;
    const control={};
    for(const k of ['x','y'])control[k]=(rows[i][k]-(1-t)**2*start[k]-t*t*end[k])/(2*t*(1-t));
    const thicknessMm=Math.round(len2(start.a,start.b));
    const shape={start,end,curve:{control},heightMm:Math.round(start.h),heightEndMm:Math.round(end.h),thicknessMm};
    const G=root.FloorPlanWallGeometry;
    if(!G||G.validateWall(shape).length)return;
    const path=G.centreline(shape,C.WALL_PATH);
    if(path.length!==rows.length)return;
    const l=G.offsetMiter(path,thicknessMm/2),r=G.offsetMiter(path,-thicknessMm/2);
    if(!rows.every((p,j)=>len2(p,path[j])<.1&&len2(p.a,r[j])<.6&&len2(p.b,l[j])<.6&&
     Math.abs(p.h-start.h-(end.h-start.h)*j/n)<.6))return;
    return shape;
   }
   const fills=new Map();for(const id of ids(W.IFCRELFILLSELEMENT)){const r=api.GetLine(m,id);fills.set(r.RelatingOpeningElement.value,r.RelatedBuildingElement.value);}
   const kindOf=id=>{if(id===undefined)return 'opening';const type=api.GetLineType(m,id);if((type===W.IFCDOOR||type===W.IFCDOORSTANDARDCASE)&&/^SLIDING/.test(String(api.GetLine(m,id)?.OperationType?.value||'')))return 'sliding-door';return type===W.IFCDOOR||type===W.IFCDOORSTANDARDCASE?'door':type===W.IFCWINDOW||type===W.IFCWINDOWSTANDARDCASE?'window':'opening';};
   const guidOf=id=>id===undefined?null:api.GetLine(m,id)?.GlobalId?.value||null;
   // Hinges and opening side of a door leaf, from its operation and its placement. Null when the file does not say.
   const leafOf=id=>{
    if(id===undefined||kindOf(id)!=='door')return null;
    const door=api.GetLine(m,id),type=door.OperationType?.value||(typeOf.has(id)?api.GetLine(m,typeOf.get(id))?.OperationType?.value:null),op=/^SINGLE_SWING_(LEFT|RIGHT)$/.exec(String(type||''));
    if(!op)return null;
    let x=1,y=0,at=door.ObjectPlacement;
    for(let n=0;at?.value&&n<16;n++){const pl=api.GetLine(m,at.value),ax=pl?.RelativePlacement?.value?api.GetLine(m,pl.RelativePlacement.value):null,up=ax?.Axis?.value?api.GetLine(m,ax.Axis.value).DirectionRatios.map(v=>v?.value??v):[0,0,1],r=ax?.RefDirection?.value?api.GetLine(m,ax.RefDirection.value).DirectionRatios.map(v=>v?.value??v):[1,0,0],l=Math.hypot(r[0],r[1]);
     // A leaf placed upside down or lying flat is not a plan reading.
     if(up[2]<.99*Math.hypot(...up)||l<.5*Math.hypot(...r))return null;
     [x,y]=[(x*r[0]-y*r[1])/l,(x*r[1]+y*r[0])/l];at=pl.PlacementRelTo;}
    return {x,y,left:op[1]==='LEFT'};
   };
   const typeOf=new Map();for(const id of ids(W.IFCRELDEFINESBYTYPE)){const r=api.GetLine(m,id);for(const o of r.RelatedObjects||[])typeOf.set(o.value,r.RelatingType?.value);}
   // A straight wall whose mesh leaves its rectangular footprint, or whose top is not level, is only an approximation.
   function irregular(verts){
    const f=wallFromPoints(verts),L=len2(f.a,f.b),t=f.thickness,{maxH}=span(verts);
    if(L<100||t<10)return false;
    const ux=(f.b.x-f.a.x)/L,uy=(f.b.y-f.a.y)/L,edge=Math.min(1.5*t,L/4);
    let first=-Infinity,last=-Infinity,inner=false;
    for(const v of verts){
     const s=(v.x-f.a.x)*ux+(v.y-f.a.y)*uy,n=Math.abs((v.y-f.a.y)*ux-(v.x-f.a.x)*uy);
     if(s>edge&&s<L-edge&&n<t/2-5){inner=true;break;}
     if(s<t+1)first=Math.max(first,v.h);
     if(s>L-t-1)last=Math.max(last,v.h);
    }
    return inner||Math.min(first,last)<maxH-5;
   }
   // Straight wall written by RUBIK: its uncut box. An opening reaching an end or the top would otherwise shorten it.
   function ownBox(src){
    const rd=r=>r?.value?line(r.value):null,n=v=>v?.value??v;
    const reps=rd(src.Representation)?.Representations,it=rd(rd(reps?.[0])?.Items?.[0]),pr=rd(it?.SweptArea);
    const pl=rd(src.ObjectPlacement),up=rd(pl?.PlacementRelTo),a=rd(pl?.RelativePlacement),b=rd(up?.RelativePlacement);
    if(!pr?.XDim||!pr.YDim||!it.Depth||!a||!b||up.PlacementRelTo)return null;
    const p=rd(a.Location).Coordinates.map(n),q=rd(b.Location).Coordinates.map(n),d=a.RefDirection?rd(a.RefDirection).DirectionRatios.map(n):[1,0];
    const X=p[0]+q[0],Y=p[1]+q[1],H=p[2]+q[2],l=n(pr.XDim)/2,t=n(pr.YDim)/2;
    return {points:[[-l,-t],[l,-t],[l,t],[-l,t]].map(([u,v])=>({x:X+u*d[0]-v*d[1],y:Y+u*d[1]+v*d[0]})),minH:H,maxH:H+n(it.Depth)};
   }
   const mine=ids(W.IFCPROJECT).some(id=>api.GetLine(m,id)?.Name?.value==='RUBIK');
   let lostWalls=0,lostOpenings=0,lostSpaces=0;
   const walls=[],openings=[],spaces=[];
   const props=new Map();
   const line=id=>api.GetLine(m,id);
   const units=ids(W.IFCUNITASSIGNMENT).flatMap(id=>line(id)?.Units||[]).map(u=>line(u.value));
   const text=v=>String(v?.value||'').slice(0,128);
   function scalar(v,unit){
    const value=v?.value,type=v?.name;
    if(!['string','boolean','number'].includes(typeof value)||!type)return null;
    const out={type,value:typeof value==='string'?value.slice(0,512):value};
    const kind={IFCLENGTHMEASURE:'LENGTHUNIT',IFCPOSITIVELENGTHMEASURE:'LENGTHUNIT',IFCAREAMEASURE:'AREAUNIT',IFCVOLUMEMEASURE:'VOLUMEUNIT'}[type];
    if(kind){
     const u=unit?line(unit.value):units.find(x=>x?.UnitType?.value===kind);
     const factor={MILLI:.001,CENTI:.01,DECI:.1,KILO:1000,NONE:1}[u?.Prefix?.value||'NONE'];
     const power={METRE:1,SQUARE_METRE:2,CUBIC_METRE:3}[u?.Name?.value];
     if(!factor||!power||u.UnitType?.value!==kind)return {...out,type:'IFCTEXT',value:String(value)+' (unidad original)'};
     out.value=value*factor**power*(power===1?1000:1);
    }
    return out;
   }
   function property(ref,set,depth,limit){
    if(depth>4||--limit.n<0)return null;
    const item=line(ref.value);
    if(!item?.Name)return null;
    const base={set,name:text(item.Name)};
    if(item.HasProperties){
     const children=item.HasProperties.slice(0,64).map(p=>property(p,set,depth+1,limit)).filter(Boolean);
     return children.length?{...base,usage:text(item.UsageName),children}:null;
    }
    const list=item.ListValues||item.EnumerationValues;
    if(list){
     const values=list.slice(0,64).map(v=>scalar(v,item.Unit));
     return values.length&&values.every(Boolean)?{...base,values,enumerated:!!item.EnumerationValues}:null;
    }
    const v=scalar(item.NominalValue,item.Unit);
    return v?{...base,...v}:null;
   }
   for(const id of ids(W.IFCRELDEFINESBYPROPERTIES)){
    const rel=line(id),ref=rel.RelatingPropertyDefinition?.value;
    if(!ref)continue;
    const set=line(ref);
    if(!set?.HasProperties)continue;
    const limit={n:128};
    const entries=set.HasProperties.slice(0,128).map(p=>property(p,text(set.Name),0,limit)).filter(Boolean);
    for(const obj of rel.RelatedObjects||[])props.set(obj.value,[...(props.get(obj.value)||[]),...entries].slice(0,128));
   }
   for(const id of [...ids(W.IFCWALL),...ids(W.IFCWALLSTANDARDCASE)]){const {verts}=meshOf(id);const src=line(id);const rows=verts.length?stations(src,verts):null,box=mine?ownBox(src):null;if(!verts.length&&!box){lostWalls++;continue;}const incline=rows||box?null:slope(verts),native=quadratic(rows);const pl=src?.ObjectPlacement?.value?line(src.ObjectPlacement.value):null,ax=pl?.RelativePlacement?.value?line(pl.RelativePlacement.value):null,ref=ax?.RefDirection?.value?line(ax.RefDirection.value).DirectionRatios.map(v=>v?.value??v):null;
    walls.push({express:id,tag:src?.Tag?.value||null,dir:ref&&Math.hypot(ref[0],ref[1])>.5?{x:ref[0],y:ref[1]}:null,slope:incline,irregular:!box&&!native&&!incline&&(!!rows||irregular(verts)),native,bim:{guid:src?.GlobalId?.value||null,name:src?.Name?.value||null,properties:props.get(id)||[]},points:verts.map(({x,y})=>({x,y})),...(box?{}:span(verts)),...box});}
   // An opening in a slab is not a door or window left out: the slab itself is already reported as not imported.
   const slabIds=new Set([...ids(W.IFCSLAB),...ids(W.IFCSLABSTANDARDCASE)]);
   for(const id of [...ids(W.IFCOPENINGELEMENT),...ids(W.IFCOPENINGSTANDARDCASE)]){if(slabIds.has(hosts.get(id)))continue;const {verts}=meshOf(id);if(!verts.length)lostOpenings++;else openings.push({host:hosts.get(id),ends:stations(line(id),verts),kind:kindOf(fills.get(id)),leaf:leafOf(fills.get(id)),undeclared:kindOf(fills.get(id))==='door'&&api.GetLine(m,fills.get(id)).OperationType?.value==='NOTDEFINED',entrance:(props.get(fills.get(id))||[]).some(v=>v.set==='Rubik_Opening'&&v.name==='IsEntrance'&&(v.value===true||v.value==='T')),guid:{hole:guidOf(id),fill:guidOf(fills.get(id))},points:verts.map(({x,y})=>({x,y})),...span(verts)});}
   // A door as wide as its wall leaves only the lintel: the wall still starts where that opening starts.
   for(const o of openings){const w=o.host===undefined?null:walls.find(x=>x.express===o.host);if(w&&o.minH<w.minH-50&&Math.abs(o.maxH-w.minH)<=5)w.lintel=Math.min(w.lintel??Infinity,o.minH);}
   for(const w of walls)if(w.lintel!==undefined){w.minH=w.lintel;delete w.lintel;}
   // RUBIK marks its own files (project name plus one tag per wall): there every wall and host is explicit.
   const own=ids(W.IFCPROJECT).some(id=>line(id)?.Name?.value==='RUBIK')&&walls.length>0&&walls.every(w=>w.tag);
   const hosted=new Set(fills.values());
   for(const id of [...ids(W.IFCDOOR),...ids(W.IFCWINDOW)]){if(hosted.has(id))continue;const {verts}=meshOf(id);if(!verts.length)lostOpenings++;else openings.push({kind:kindOf(id),leaf:leafOf(id),guid:{hole:null,fill:guidOf(id)},points:verts.map(({x,y})=>({x,y})),...span(verts)});}
   const spaceUse=id=>{const of=n=>(props.get(id)||[]).find(v=>v.set==='Rubik_Space'&&v.name===n)?.value,counts=of('CountsTowardArea');return mine?{family:of('Family'),counts:!(counts===false||counts==='F')}:{};};
   for(const id of ids(W.IFCSPACE)){const line=api.GetLine(m,id),{verts,tris}=meshOf(id);if(!verts.length){lostSpaces++;continue;}const s=span(verts),polygon=bottomOutline(verts,tris,s.minH);if(!polygon)lostSpaces++;else spaces.push({express:id,guid:guidOf(id),...spaceUse(id),name:String(line.LongName?.value||line.Name?.value||'').trim(),polygon,...s});}
   if(own){
    const storey=new Map();
    for(const [type,from,to] of [[W.IFCRELCONTAINEDINSPATIALSTRUCTURE,'RelatingStructure','RelatedElements'],[W.IFCRELAGGREGATES,'RelatingObject','RelatedObjects']])for(const id of ids(type)){
     const r=line(id),at=r?.[from]?.value,e=at?line(at):null;
     if(e?.Elevation!=null)for(const x of r[to]||[])storey.set(x.value,{storey:at,storeyBase:e.Elevation.value,storeyName:String(e.Name?.value??'').trim()});
    }
    for(const x of [...walls,...spaces])Object.assign(x,storey.get(x.express));
   }
   const OTHER={slabs:['IFCSLAB','IFCSLABSTANDARDCASE'],roofs:['IFCROOF'],stairs:['IFCSTAIR'],columns:['IFCCOLUMN','IFCCOLUMNSTANDARDCASE'],beams:['IFCBEAM','IFCBEAMSTANDARDCASE'],curtainWalls:['IFCCURTAINWALL'],coverings:['IFCCOVERING'],furniture:['IFCFURNISHINGELEMENT','IFCFURNITURE'],materials:['IFCMATERIAL']};
   const ignored={};for(const [k,types]of Object.entries(OTHER)){const n=types.reduce((sum,t)=>sum+ids(W[t]).length,0);if(n)ignored[k]=n;}
   const levelGuids=new Map(ids(W.IFCBUILDINGSTOREY).map(id=>[line(id)?.Elevation?.value,guidOf(id)]));
   return {container:{top:guidOf(ids(W.IFCPROJECT)[0]),host:guidOf(ids(W.IFCBUILDING)[0])},levelGuids,walls,openings,spaces,lostWalls,lostOpenings,lostSpaces,ignored,own};
  }finally{api.CloseModel(m);}
 }
 // Outline of the lowest face of a mesh: edges used by exactly one bottom triangle, chained into the longest loop.
 function bottomOutline(verts,tris,minH){
  const key=v=>`${Math.round(v.x)},${Math.round(v.y)}`,count=new Map(),pt=new Map();
  for(const t of tris){if(!t.every(i=>Math.abs(verts[i].h-minH)<=5))continue;for(let k=0;k<3;k++){const a=verts[t[k]],b=verts[t[(k+1)%3]],ka=key(a),kb=key(b);if(ka===kb)continue;pt.set(ka,a);pt.set(kb,b);const e=ka<kb?`${ka}|${kb}`:`${kb}|${ka}`;count.set(e,(count.get(e)||0)+1);}}
  const next=new Map();for(const [e,n]of count){if(n!==1)continue;const [a,b]=e.split('|');(next.get(a)||next.set(a,[]).get(a)).push(b);(next.get(b)||next.set(b,[]).get(b)).push(a);}
  let best=null;const used=new Set();
  for(const start of next.keys()){if(used.has(start))continue;const loop=[start];used.add(start);let prev=null,cur=start;
   for(let guard=0;guard<5000;guard++){const cand=(next.get(cur)||[]).find(n=>n!==prev&&(!used.has(n)||n===start&&loop.length>2));if(!cand||cand===start)break;loop.push(cand);used.add(cand);prev=cur;cur=cand;}
   if(loop.length>=3&&(!best||loop.length>best.length))best=loop;}
  if(!best)return null;
  const poly=best.map(k=>({x:pt.get(k).x,y:pt.get(k).y}));
  return poly.filter((b,i)=>{const a=poly[(i-1+poly.length)%poly.length],c=poly[(i+1)%poly.length];return Math.abs((b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x))>1e-3*len2(a,b)*len2(b,c);});
 }
 // Oriented footprint of a wall: minimum-area rectangle of its plan points (exact for straight walls, robust to opening reveals).
 function hull(points){
  const pts=[...new Map(points.map(p=>[`${Math.round(p.x)},${Math.round(p.y)}`,p])).values()].sort((a,b)=>a.x-b.x||a.y-b.y);if(pts.length<3)return pts;
  const cross=(o,a,b)=>(a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x),lower=[],upper=[];
  for(const p of pts){while(lower.length>=2&&cross(lower[lower.length-2],lower[lower.length-1],p)<=0)lower.pop();lower.push(p);}
  for(const p of pts.reverse()){while(upper.length>=2&&cross(upper[upper.length-2],upper[upper.length-1],p)<=0)upper.pop();upper.push(p);}
  return lower.slice(0,-1).concat(upper.slice(0,-1));
 }
 function wallFromPoints(points){
  const h=hull(points);let best=null;
  for(let i=0;i<h.length;i++){
   const a=h[i],b=h[(i+1)%h.length],L=len2(a,b);if(L<1e-6)continue;const ux=(b.x-a.x)/L,uy=(b.y-a.y)/L,ts=h.map(p=>p.x*ux+p.y*uy),ns=h.map(p=>-p.x*uy+p.y*ux);
   const t0=Math.min(...ts),t1=Math.max(...ts),n0=Math.min(...ns),n1=Math.max(...ns),area=(t1-t0)*(n1-n0);
   if(!best||area<best.area-1e-6)best={area,ux,uy,t0,t1,n0,n1};
  }
  if(!best)return {a:points[0],b:points[0],thickness:0,paired:true};
  let {ux,uy,t0,t1,n0,n1}=best;
  if(n1-n0>t1-t0){[ux,uy]=[-uy,ux];[t0,t1,n0,n1]=[n0,n1,-t1,-t0];}
  const mid=(n0+n1)/2,pt=t=>({x:ux*t-uy*mid,y:uy*t+ux*mid});
  return {a:pt(t0),b:pt(t1),thickness:n1-n0,paired:true};
 }
 // Axis of a wall written by RUBIK: its placement keeps the start, the direction and walls shorter than their thickness.
 function ownAxis(w){
  const rect=wallFromPoints(w.points);if(!w.dir)return rect;
  const l=Math.hypot(w.dir.x,w.dir.y),ux=w.dir.x/l,uy=w.dir.y/l,ts=w.points.map(p=>p.x*ux+p.y*uy),ns=w.points.map(p=>p.y*ux-p.x*uy);
  const t0=Math.min(...ts),t1=Math.max(...ts),n0=Math.min(...ns),n1=Math.max(...ns),mid=(n0+n1)/2,pt=t=>({x:ux*t-uy*mid,y:uy*t+ux*mid});
  if((t1-t0)*(n1-n0)>1.02*len2(rect.a,rect.b)*rect.thickness)return rect;
  return {a:pt(t0),b:pt(t1),thickness:n1-n0,paired:true};
 }
 // Candidate elevations inferred from geometry, not IfcBuildingStorey identities.
 // RUBIK's own file names the storey of every wall: two storeys closer than a band are still two storeys.
 const storeyed=model=>!!model.own&&model.walls.every(w=>w.storey!==undefined);
 const levelKeyOf=(model,w)=>storeyed(model)?w.storey:Math.round(w.minH/500);
 function ifcLevels(model){
  const bands=new Map();
  for(const w of model.walls){
   if(!Number.isFinite(w.minH))continue;
   const key=levelKeyOf(model,w),band=bands.get(key)||{key,base:w.storeyBase??w.minH,count:0,...(w.storeyName?{name:w.storeyName}:{})};
   band.base=Math.min(band.base,w.storeyBase??w.minH);band.count++;bands.set(key,band);
  }
  return [...bands.values()].sort((a,b)=>a.base-b.base);
 }
 // Every opening and space belongs to one elevation at most: that of its host wall, or the highest one that reaches it.
 function ifcLevelOf(e,model,levels){
  const host=e.host===undefined?null:model.walls.find(w=>w.express===e.host);
  if(host)return levelKeyOf(model,host);
  if(storeyed(model)&&e.storey!==undefined)return levels.find(l=>l.key===e.storey)?.key;
  return levels.filter((l,i)=>e.minH>=l.base-300&&e.minH<Math.min(l.base+2600,levels[i+1]?.base??Infinity)).at(-1)?.key;
 }
 function ifcToProject(model,{name='Modelo IFC',levelKey}={}){
  const levels=ifcLevels(model);
  if(!levels.length)throw Error(tx('El IFC no contiene muros (IfcWall) con geometría.','The IFC has no walls (IfcWall) with geometry.'));
  const level=levelKey===undefined?levels.reduce((a,b)=>a.count>=b.count?a:b):levels.find(l=>l.key===levelKey);
  if(!level)throw Error(tx('Cota IFC desconocida.','Unknown IFC elevation.'));
  const base=level.base,onLevel=e=>ifcLevelOf(e,model,levels)===level.key;
  // Keep matched curves out of straight-axis snapping and merging.
  const selected=model.walls.filter(w=>levelKeyOf(model,w)===level.key);
  const active=C.wallFeaturesActive();
  const curves=new Map(selected.filter(w=>active&&w.native).map(w=>[w.express,w]));
  const own=!!model.own,walls=selected.filter(w=>!curves.has(w.express)).map(w=>({...(own?ownAxis(w):wallFromPoints(w.points)),height:w.maxH-w.minH,express:w.express,ref:w.express})).filter(w=>w.thickness>=10&&w.thickness<=1500&&len2(w.a,w.b)>=(own?10:100));
  if(!walls.length&&!curves.size)throw Error(tx('Los muros del IFC no tienen una planta reconocible.','The IFC walls have no recognisable floor plan.'));
  const hints=model.openings.filter(o=>onLevel(o)&&!curves.has(o.host)).map(o=>({kind:o.kind,wallRef:o.host,points:o.points,strong:o.kind!=='opening',meta:{leaf:o.leaf,guid:o.guid,heightMm:Math.round(o.maxH-o.minH),sillHeightMm:Math.max(0,Math.round(o.minH-base))}}));
  const spaces=model.spaces.filter(onLevel),assembled=own?{walls:walls.map(w=>({...w,openings:[]})),rooms:spaces.length?[]:assemble(walls,{hints}).rooms,evidence:{skipped:0}}:assemble(walls,{hints}),rooms=spaces.length?spaces.map(s=>({polygon:s.polygon,name:s.name||null,guid:s.guid,family:s.family,counts:s.counts})):assembled.rooms;
  const nativeIds=new Map();
  for(const [id,{native:w}] of curves){
   nativeIds.set(id,assembled.walls.length);
   assembled.walls.push({a:w.start,b:w.end,thickness:w.thicknessMm,height:w.heightMm,openings:[]});
  }
  const b=bounds(assembled.walls);
  for(const {native:w} of curves.values()){
   b.minX=Math.min(b.minX,w.curve.control.x);
   b.maxY=Math.max(b.maxY,w.curve.control.y);
  }
  const map=q=>({x:q.x-b.minX+LIMITS.margin,y:b.maxY-q.y+LIMITS.margin});
  const built=buildProject({name,walls:assembled.walls,rooms,wallStatus:'existing',map,scale:{confidence:'estimated',method:'declared-ratio',note:'Medidas tomadas del modelo IFC (BIM). Revisa el resultado antes de usarlo como medida real.'}});
  const p=built.project,G=root.FloorPlanWallGeometry;
  if(curves.size)C.raiseVersion(p,'2.0.0');
  const finish=(opening,o,ux,uy)=>{
   if(o.guid)built.guids[opening.id]=o.guid;
   if(o.entrance)opening.isEntrance=true;
   if(o.kind==='door'&&!o.undeclared)opening.swing=o.leaf?swingOn(ux,uy,o.leaf):{hinge:'start',side:'left'};
  };
  const declare=(wall,w)=>{const {status,structure,structureSource}=declaredWall(w.bim.properties||[],own);if(status)wall.status=status;if(structure)wall.structure=structure;if(structureSource){wall.structureSource=structureSource;C.raiseVersion(p,'1.5.0');}};
  for(const [id,{native:w,minH}] of curves){
   const wall=p.walls[nativeIds.get(id)];
   if(!wall||len2(wall.start,map(w.start))>1)throw Error('No se pudo reconstruir el eje curvo IFC.');
   wall.curve={control:C.point(map(w.curve.control))};
   wall.thicknessMm=w.thicknessMm;
   wall.heightMm=w.heightMm;
   if(w.heightEndMm!==w.heightMm)wall.heightEndMm=w.heightEndMm;
   const path=G.pathProfile(w,C.WALL_PATH);
   function distance(q){
    for(const s of path.spans){
     const d=len2(s.start,q);
     if(Math.abs(d+len2(q,s.end)-s.length)<.001)return s.from+d;
    }
    throw Error('Hueco IFC fuera de la curva.');
   }
   for(const o of model.openings.filter(o=>o.host===id)){
    if(!o.ends)throw Error('No se puede asociar el hueco al muro curvo IFC. Se conserva el original.');
    const left=distance(o.ends[0]),right=distance(o.ends.at(-1));
    const offsetMm=Math.round(left),widthMm=Math.round(right-left);
    const opening={id:C.id('opn'),wallId:wall.id,kind:o.kind,offsetMm,widthMm,
     sillHeightMm:Math.max(0,Math.round(o.minH-minH)),heightMm:Math.round(o.maxH-o.minH),
     source:{method:'imported',review:'unreviewed'}};
    const e0=o.ends[0],e1=o.ends.at(-1);finish(opening,o,e1.x-e0.x,e0.y-e1.y);
    p.openings.push(opening);
    built.openings[o.kind==='sliding-door'?'door':o.kind]++;
   }
  }
  if(own){const kept=new Set([...curves.keys(),...walls.map(w=>w.express)]);built.skippedOpenings+=model.openings.filter(o=>onLevel(o)&&!kept.has(o.host)).length;}
  if(own)for(const w of assembled.walls){
   const wall=p.walls.find(v=>len2(v.start,map(w.a))<1&&len2(v.end,map(w.b))<1&&v.thicknessMm===Math.round(w.thickness));
   for(const o of curves.has(w.express)||w.express===undefined?[]:model.openings.filter(o=>o.host===w.express)){
    const ts=o.points.map(q=>along(w,q)),offsetMm=wall?Math.max(0,Math.round(Math.min(...ts))):0,length=wall?Math.hypot(wall.end.x-wall.start.x,wall.end.y-wall.start.y):0;
    const widthMm=Math.min(Math.round(Math.max(...ts)-Math.min(...ts)),Math.floor(length-offsetMm+.01));
    if(!wall||widthMm<1){built.skippedOpenings++;continue;}
    const opening={id:C.id('opn'),wallId:wall.id,kind:o.kind,offsetMm,widthMm,sillHeightMm:Math.max(0,Math.round(o.minH-model.walls.find(x=>x.express===w.express).minH)),heightMm:Math.round(o.maxH-o.minH),source:{method:'imported',review:'unreviewed'}};
    finish(opening,o,wall.end.x-wall.start.x,wall.end.y-wall.start.y);
    p.openings.push(opening);built.openings[o.kind==='sliding-door'?'door':o.kind]++;
   }
  }
  // Ambiguous or split axes stay in the source inventory only.
  const source=model.walls.filter(w=>levelKeyOf(model,w)===level.key&&w.bim).map(w=>{
   if(curves.has(w.express)){declare(p.walls[nativeIds.get(w.express)],w);return {...w.bim,wallId:p.walls[nativeIds.get(w.express)].id};}
   const axis=own?ownAxis(w):wallFromPoints(w.points);
   const same=(p,q)=>{
    const dx=p.x-b.minX+LIMITS.margin-q.x,dy=b.maxY-p.y+LIMITS.margin-q.y;
    const length=len2(axis.a,axis.b);
    return length>0&&Math.hypot(dx,dy)<=Math.min(length/4,axis.thickness+2)&&
     Math.abs(dx*(axis.b.y-axis.a.y)+dy*(axis.b.x-axis.a.x))<=2*length;
   };
   const hit=built.project.walls.filter(v=>Math.abs(axis.thickness-v.thicknessMm)<=2&&
    ((same(axis.a,v.start)&&same(axis.b,v.end))||(same(axis.b,v.start)&&same(axis.a,v.end))));
   if(active&&hit.length===1&&w.slope){
    C.raiseVersion(p,'2.0.0');
    const v=hit[0],forward=same(axis.a,v.start);
    v.heightMm=forward?w.slope.h:w.slope.end;
    v.heightEndMm=forward?w.slope.end:w.slope.h;
   }
   if(hit.length===1)declare(hit[0],w);
   return hit.length===1?{...w.bim,wallId:hit[0].id}:w.bim;
  });
  C.validate(p);
  if(source.length)built.project.extensions={...built.project.extensions,'x-rubik-ifc':{version:1,baseMm:base,source,fileIds:{...model.container,own:model.levelGuids?.get(base)||null},guids:built.guids}};
  return {origin:{x:b.minX,y:-b.maxY},project:built.project,report:{approximateShapes:selected.some(w=>w.irregular||!active&&(w.native||w.slope)),tallWalls:own?0:selected.filter(w=>w.maxH>(levels[levels.indexOf(level)+1]?.base??Infinity)+1000).length,omittedWalls:selected.length-curves.size-walls.length,
   // Lost for the whole file, not for this elevation: ifcLosses() counts them once.
   global:{walls:model.lostWalls||0,openings:(model.lostOpenings||0)+model.openings.filter(o=>ifcLevelOf(o,model,levels)===undefined).length,rooms:(model.lostSpaces||0)+model.spaces.filter(s=>ifcLevelOf(s,model,levels)===undefined).length},
   omittedRooms:built.skippedRooms,unknownSwing:model.openings.filter(o=>onLevel(o)&&o.kind==='door'&&!o.leaf&&!o.undeclared).length,ignored:model.ignored||{},walls:built.project.walls.length,openings:built.openings,rooms:built.project.rooms.length,roomNames:built.project.rooms.map(r=>r.name),roomsFrom:spaces.length?'IfcSpace':'muros',storeys:levels.length,baseMm:base,unplaced:assembled.evidence.skipped+built.skippedOpenings}};
 }

 // ---- Vector PDF: pdf.js operator list → segments in page points (y up). DrawOPS: 0 move, 1 line, 2 cubic, 3 quadratic, 4 close. ----
 function pdfVectorExtract(list,OPS){
  const FILL=new Set([OPS.fill,OPS.eoFill,OPS.fillStroke,OPS.eoFillStroke,OPS.closeFillStroke,OPS.closeEOFillStroke].filter(n=>n!==undefined));
  const STROKE=new Set([OPS.stroke,OPS.closeStroke,OPS.fillStroke,OPS.eoFillStroke,OPS.closeFillStroke,OPS.closeEOFillStroke].filter(n=>n!==undefined));
  // H-15 · el color de relleno vigente: un relleno blanco (el hueco de una ventana, el fondo) no es un muro.
  let ctm=[1,0,0,1,0,0],lineWidth=1,fillLight=false;const stack=[],paths=[];
  const light01=v=>Number.isFinite(v)&&v>=0.94,lightColor=a=>{if(typeof a?.[0]==='string'){const m=/^#?([0-9a-f]{6})$/i.exec(a[0]);return !!m&&[0,2,4].every(i=>parseInt(m[1].slice(i,i+2),16)>=240);}
   const v=a?.slice?.(0,3).map(Number)||[];if(v.length<3)return false;const k=v.some(x=>x>1)?255:1;return v.every(x=>light01(x/k));};
  const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
  const tp=(x,y)=>({x:ctm[0]*x+ctm[2]*y+ctm[4],y:ctm[1]*x+ctm[3]*y+ctm[5]});
  for(let i=0;i<list.fnArray.length;i++){
   const fn=list.fnArray[i],args=list.argsArray[i];
   if(fn===OPS.save)stack.push([ctm,lineWidth,fillLight]);else if(fn===OPS.restore){const s=stack.pop();if(s)[ctm,lineWidth,fillLight]=s;}
   else if(fn===OPS.setFillRGBColor)fillLight=lightColor(args);else if(fn===OPS.setFillGray)fillLight=light01(Number(args?.[0]));
   else if(fn===OPS.setFillCMYKColor){const v=(args||[]).map(Number),k=v.some(x=>x>1)?255:1;fillLight=v.length===4&&v.every(x=>x/k<=0.06);}
   else if(OPS.setFillColorN!==undefined&&fn===OPS.setFillColorN)fillLight=false;   // un tramado no es blanco
   else if(fn===OPS.transform)ctm=mul(ctm,args);else if(fn===OPS.setLineWidth)lineWidth=args[0];
   else if(fn===OPS.constructPath){
    const op=args[0],data=args[1]?.[0];if(!data||!data.length||!(FILL.has(op)||STROKE.has(op)))continue;
    if(FILL.has(op)&&!STROKE.has(op)&&fillLight)continue;   // H-15: relleno blanco, nunca muro
    const scale=Math.sqrt(Math.abs(ctm[0]*ctm[3]-ctm[1]*ctm[2]))||1,segs=[],curves=[],subs=[];let start=null,cur=null,sub=null;
    for(let k=0;k<data.length;){
     const c=data[k++];
     if(c===0){cur=start=tp(data[k],data[k+1]);k+=2;sub=[cur];subs.push(sub);}
     else if(c===1){const p=tp(data[k],data[k+1]);k+=2;if(cur)segs.push([cur,p]);cur=p;sub?.push(p);}
     else if(c===2){const p1=tp(data[k],data[k+1]),p2=tp(data[k+2],data[k+3]),p=tp(data[k+4],data[k+5]);k+=6;if(cur)curves.push([cur,p1,p2,p]);cur=p;sub?.push(p);}   // H-15: un arco partido en muchas curvas también es una polilínea
     else if(c===3){const p=tp(data[k+2],data[k+3]);k+=4;cur=p;}
     else if(c===4){if(cur&&start&&(cur.x!==start.x||cur.y!==start.y))segs.push([cur,start]);cur=start;}
     else break;
    }
    // H-15: un trazo discontinuo impreso como relleno son muchos trocitos cerrados de 4 o 5 vértices; no es un muro. Cada
    // trocito mide menos de 5 mm en el papel (14,2 puntos): muchos muros agrupados en un solo relleno no lo son.
    const dashed=FILL.has(op)&&!curves.length&&subs.length>=8&&subs.every(s=>s.length<=6&&Math.hypot(Math.max(...s.map(p=>p.x))-Math.min(...s.map(p=>p.x)),Math.max(...s.map(p=>p.y))-Math.min(...s.map(p=>p.y)))<14.2);
    paths.push({filled:FILL.has(op)&&!dashed,dashed,width:lineWidth*scale,segs,curves,subs,closed:segs.length===4&&!curves.length&&segs.every((sg,j)=>len2(sg[1],segs[(j+1)%4][0])<1e-3)});
   }
  }
  const strokeWidths=paths.filter(p=>!p.filled).map(p=>p.width),maxStroke=strokeWidths.length?Math.max(...strokeWidths):0;
  const heavy=p=>p.filled||(maxStroke>0&&p.width>=0.7*maxStroke&&p.width>=0.5);
  // A filled, closed, elongated rectangle is a wall by itself; it is kept apart from loose face lines.
  const isRect=p=>p.filled&&p.closed&&p.segs.every((sg,j)=>{const n=p.segs[(j+1)%4],a={x:sg[1].x-sg[0].x,y:sg[1].y-sg[0].y},b={x:n[1].x-n[0].x,y:n[1].y-n[0].y};return Math.abs(a.x*b.x+a.y*b.y)<=0.02*Math.hypot(a.x,a.y)*Math.hypot(b.x,b.y);});
  const rects=paths.filter(isRect).map(p=>p.segs.map(sg=>sg[0]));
  // H-15: el arco de una puerta impreso como polilínea o como una cadena de curvas cortas (sobre una circunferencia, ~90°).
  const arcs=paths.filter(p=>!p.filled&&!p.dashed).flatMap(p=>p.subs.map(polylineQuarterArc).filter(Boolean));
  return {rects,heavy:paths.filter(p=>heavy(p)&&!isRect(p)&&!p.dashed).flatMap(p=>p.segs),light:paths.filter(p=>!heavy(p)&&!p.dashed).flatMap(p=>p.segs),curves:paths.flatMap(p=>p.curves),arcs};
 }
 // Drawing scale printed on the sheet ("ESCALA 1:50", "E 1/100"). Several different values are ambiguous.
 function pdfScaleFromText(texts){
  const found=new Set();for(const t of texts){for(const m of String(t).matchAll(/(?:^|[^\d.,])1\s*[:\/]\s*(\d{1,4})(?!\d)/g)){const n=Number(m[1]);if([1,2,5,10,20,25,50,75,100,125,150,200,250,500,1000].includes(n))found.add(n);}}
  return found.size===1?[...found][0]:null;
 }
 // H-15 · A polyline that is a quarter circle (a door swing printed as short segments). The door drawing is often the leaf
 // (hinge → leaf end) followed by the arc: the hinge is then the centre. Otherwise the centre comes from three arc points.
 function polylineQuarterArc(pts){
  if(!pts||pts.length<6)return null;
  const circle=(a,b,c)=>{const d=2*(a.x*(b.y-c.y)+b.x*(c.y-a.y)+c.x*(a.y-b.y));if(Math.abs(d)<1e-12)return null;const s=q=>q.x*q.x+q.y*q.y;
   return {x:(s(a)*(b.y-c.y)+s(b)*(c.y-a.y)+s(c)*(a.y-b.y))/d,y:(s(a)*(c.x-b.x)+s(b)*(a.x-c.x)+s(c)*(b.x-a.x))/d};};
  const test=(c,arc)=>{const r=arc.map(q=>len2(c,q)),R=r.reduce((x,y)=>x+y,0)/r.length;if(!(R>0)||r.some(v=>Math.abs(v-R)>0.04*R))return null;
   const p0=arc[0],p3=arc[arc.length-1],ang=Math.acos(Math.max(-1,Math.min(1,((p0.x-c.x)*(p3.x-c.x)+(p0.y-c.y)*(p3.y-c.y))/(len2(c,p0)*len2(c,p3)))));
   return Math.abs(ang-Math.PI/2)<0.3?{center:c,p0,p3,radius:R}:null;};
  // Hoja + arco: el primer punto es la bisagra y el segundo, el extremo de la hoja (radio = hoja).
  const leaf=pts.length>=7?test(pts[0],pts.slice(1)):null;if(leaf)return leaf;
  const m=pts[Math.floor(pts.length/2)],c=circle(pts[0],m,pts[pts.length-1]);return c?test(c,pts):null;
 }
 // A cubic that is a quarter circle (door swing): centre where the end normals meet, equal radii, ~90°.
 function quarterArc([p0,p1,p2,p3]){
  const t0={x:p1.x-p0.x,y:p1.y-p0.y},t3={x:p3.x-p2.x,y:p3.y-p2.y},den=t0.x*t3.y-t0.y*t3.x;if(Math.abs(den)<1e-9)return null;
  // centre c satisfies (c-p0)·t0=0 and (c-p3)·t3=0
  const b0=p0.x*t0.x+p0.y*t0.y,b3=p3.x*t3.x+p3.y*t3.y,cx=(b0*t3.y-b3*t0.y)/den,cy=(t0.x*b3-t3.x*b0)/den,c={x:cx,y:cy},r0=len2(c,p0),r3=len2(c,p3);
  if(!(r0>0)||Math.abs(r0-r3)>0.08*r0)return null;const angle=Math.acos(Math.max(-1,Math.min(1,((p0.x-cx)*(p3.x-cx)+(p0.y-cy)*(p3.y-cy))/(r0*r3))));
  return Math.abs(angle-Math.PI/2)<0.3?{center:c,p0,p3,radius:r0}:null;
 }
 function pdfToProject(vec,{name='Plano PDF',scale,labels=[]}={}){
  if(!(scale>=1))throw Error(tx('Indica la escala del plano (por ejemplo 1:50 o 1:100).','State the plan scale (for example 1:50 or 1:100).'));
  const k=25.4/72*scale,mm=p=>({x:p.x*k,y:p.y*k});
  const segs=vec.heavy.map(s=>[mm(s[0]),mm(s[1])]).filter(s=>len2(s[0],s[1])>=50);
  const rectWalls=(vec.rects||[]).map(r=>wallFromPoints(r.map(mm))).filter(w=>w.thickness>=50&&w.thickness<=600&&len2(w.a,w.b)>=1.5*w.thickness);
  if(segs.length+4*rectWalls.length<4)throw Error(tx('El PDF no contiene suficientes líneas de muro vectoriales.','The PDF does not have enough vector wall lines.'));
  if(segs.length>LIMITS.dxfSegments)throw Error(tx(`El PDF tiene ${segs.length} trazos candidatos (máximo ${LIMITS.dxfSegments}); impórtalo como imagen.`,`The PDF has ${segs.length} candidate strokes (maximum ${LIMITS.dxfSegments}); import it as an image.`));
  const hints=[];
  for(const arc of [...vec.curves.map(quarterArc),...(vec.arcs||[])]){if(!arc)continue;const R=arc.radius*k;if(R<500||R>1300)continue;hints.push({kind:'door',points:[mm(arc.center),mm(arc.p0),mm(arc.p3)],weak:true});}
  for(const s of vec.light){const a=mm(s[0]),b=mm(s[1]);if(len2(a,b)>=400)hints.push({kind:'window',points:[a,b],weak:true,windowLine:true});}
  const {walls,rooms,evidence}=assemble([...rectWalls,...pairFaces(segs)],{hints,labels:labels.map(l=>({text:l.text,point:mm(l.point)})),joinLines:true});
  if(walls.length<3)throw Error(tx('No se reconocen muros en el dibujo vectorial; impórtalo como imagen.','No walls are recognised in the vector drawing; import it as an image.'));
  const b=bounds(walls);
  if(b.maxX-b.minX>200000||b.maxY-b.minY>200000)throw Error(tx('Con esa escala el dibujo mide más de 200 m: revisa la escala.','At that scale the drawing is over 200 m long: check the scale.'));
  const built=buildProject({name,walls,rooms,map:q=>({x:q.x-b.minX+LIMITS.margin,y:b.maxY-q.y+LIMITS.margin}),scale:{confidence:'estimated',method:'declared-ratio',declaredRatio:`1:${scale}`,note:`Medidas del dibujo vectorial del PDF a escala 1:${scale}. Revisa el resultado antes de usarlo como medida real.`}});
  return {project:built.project,report:{scale,walls:built.project.walls.length,openings:built.openings,rooms:built.project.rooms.length,roomNames:built.project.rooms.map(r=>r.name),unplaced:built.skippedOpenings,omittedRooms:built.skippedRooms,exteriors:exteriors(built.project,labels)}};
 }

 // ---- Raster plans: walls are dark bands of uniform thickness. Thin strokes (text, furniture, dimensions) are ignored. ----
 function rasterWallBands({width,height,data},{minThick=3,maxThick=60,minLength=30}={}){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||data.length!==width*height*4)throw Error('Raster de análisis no válido.');
  const gray=new Uint8Array(width*height);let low=255,high=0;
  for(let i=0;i<gray.length;i++){const a=data[i*4+3]/255,v=Math.round((.299*data[i*4]+.587*data[i*4+1]+.114*data[i*4+2])*a+255*(1-a));gray[i]=v;if(v<low)low=v;if(v>high)high=v;}
  if(high-low<60)return [];
  const thr=Math.min(160,(low+high)/2),out=[],dark=new Uint8Array(gray.length);for(let i=0;i<gray.length;i++)dark[i]=gray[i]<=thr?1:0;
  // Cross thickness of the dark stroke through each pixel: a horizontal wall pixel must be part of a tall enough vertical run, and vice versa.
  const crossRun=vertical=>{const run=new Uint16Array(gray.length),major=vertical?width:height,minor=vertical?height:width,idx=(i,j)=>vertical?j*width+i:i*width+j;
   for(let j=0;j<minor;j++){let i=0;while(i<major){if(!dark[idx(i,j)]){i++;continue;}let e=i;while(e<major&&dark[idx(e,j)])e++;for(let k=i;k<e;k++)run[idx(k,j)]=Math.min(65535,e-i);i=e;}}return run;};
  const tall=crossRun(false),wide=crossRun(true);
  for(const vertical of [false,true]){
   const major=vertical?height:width,minor=vertical?width:height,closed=[];let open=[];
   for(let r=0;r<minor;r++){
    const runs=[];let s=-1;
    for(let c=0;c<=major;c++){const i=vertical?c*width+r:r*width+c,on=c<major&&dark[i]&&(vertical?wide[i]:tall[i])>=minThick;if(on&&s<0)s=c;if(!on&&s>=0){if(c-s>=minLength)runs.push([s,c-1]);s=-1;}}
    const next=[];
    for(const [rs,re]of runs){const b=open.find(b=>!b.taken&&Math.abs(b.s-rs)<=2&&Math.abs(b.e-re)<=2);if(b){b.taken=true;b.r1=r;next.push(b);}else next.push({s:rs,e:re,r0:r,r1:r,taken:true});}
    for(const b of open)if(!b.taken)closed.push(b);
    for(const b of next)b.taken=false;open=next;
   }
   closed.push(...open);
   for(const b of closed){const t=b.r1-b.r0+1;if(t<minThick||t>maxThick)continue;const mid=(b.r0+b.r1+1)/2;out.push(vertical?{a:{x:mid,y:b.s},b:{x:mid,y:b.e+1},thickness:t}:{a:{x:b.s,y:mid},b:{x:b.e+1,y:mid},thickness:t});}
  }
  return out;
 }

 // RoomPlan CapturedRoom (Codable JSON): metres, y up; transform = 4 columns (flat 16 or nested 4×4), column 0 = right, column 3 = position.
 const RP_ROOM={livingRoom:'Salón',bedroom:'Dormitorio',kitchen:'Cocina',bathroom:'Baño',diningRoom:'Comedor'};
 const rpMatrix=t=>Array.isArray(t)&&t.length===16&&t.every(Number.isFinite)?t:Array.isArray(t)&&t.length===4&&t.every(c=>Array.isArray(c)&&c.length===4&&c.every(Number.isFinite))?t.flat():null;
 function rpSurfaces(list){
  return (Array.isArray(list)?list:[]).map(s=>{const m=rpMatrix(s?.transform),d=s?.dimensions;if(!m||!Array.isArray(d)||!Number.isFinite(d[0]))return null;const l=Math.hypot(m[0],m[2])||1;return {id:s.identifier??null,parent:s.parentIdentifier??null,x:m[12]*1000,y:m[14]*1000,z:m[13]*1000,ux:m[0]/l,uy:m[2]/l,width:d[0]*1000,height:(d[1]||0)*1000};}).filter(Boolean);
 }
 function roomPlanToProject(room,{name='Escaneo RoomPlan'}={}){
  const walls=rpSurfaces(room.walls).filter(w=>w.width>=50&&Number.isFinite(w.x+w.y)).map(w=>({a:{x:w.x-w.ux*w.width/2,y:w.y-w.uy*w.width/2},b:{x:w.x+w.ux*w.width/2,y:w.y+w.uy*w.width/2},thickness:null,paired:false,height:w.height,ref:w.id}));
  if(!walls.length)throw Error(tx('El escaneo RoomPlan no contiene muros válidos.','The RoomPlan scan has no valid walls.'));
  const floor=Math.min(...rpSurfaces(room.walls).map(w=>w.z-w.height/2));
  const hints=[];for(const [list,kind]of [[room.doors,'door'],[room.windows,'window'],[room.openings,'opening']])for(const s of rpSurfaces(list)){const half=s.width/2;hints.push({kind,strong:true,wallRef:s.parent,points:[{x:s.x-s.ux*half,y:s.y-s.uy*half},{x:s.x+s.ux*half,y:s.y+s.uy*half}],meta:s.height>0?{heightMm:Math.round(s.height),sillHeightMm:Number.isFinite(floor)?Math.max(0,Math.round(s.z-s.height/2-floor)):null}:null});}
  const labels=(Array.isArray(room.sections)?room.sections:[]).filter(x=>Array.isArray(x?.center)&&RP_ROOM[x.label]).map(x=>({text:RP_ROOM[x.label],point:{x:x.center[0]*1000,y:x.center[2]*1000}}));
  const {walls:built,rooms,evidence}=assemble(walls,{hints,labels}),b=bounds(built);
  const out=buildProject({name,walls:built,rooms,wallStatus:'existing',map:q=>({x:q.x-b.minX+LIMITS.margin,y:q.y-b.minY+LIMITS.margin}),scale:{confidence:'estimated',method:'declared-ratio',note:'Medidas de escaneo LiDAR (Apple RoomPlan). Revisa el resultado antes de usarlo como medida real.'}});
  return {project:out.project,report:{walls:out.project.walls.length,openings:out.project.openings.length,rooms:out.project.rooms.length,roomNames:out.project.rooms.map(r=>r.name),skippedOpenings:evidence.skipped+out.skippedOpenings}};
 }

 const DWG_VERSIONS={AC1012:'R13',AC1014:'R14',AC1015:'2000–2002',AC1018:'2004–2006',AC1021:'2007–2009',AC1024:'2010–2012',AC1027:'2013–2017',AC1032:'2018 o posterior'};
 function dwgVersion(bytes){const tag=String.fromCharCode(...bytes.subarray(0,6));return DWG_VERSIONS[tag]||null;}
 const GUIDANCE={
  get dwg(){return tx('DWG no se puede abrir en el navegador. Expórtalo a DXF (AutoCAD: Guardar como › DXF; o el conversor gratuito ODA File Converter) y súbelo de nuevo.','DWG cannot be opened in the browser. Export it to DXF (AutoCAD: Save as › DXF; or the free ODA File Converter) and upload it again.');},
  get 'dxf-binary'(){return tx('DXF binario no admitido. Guárdalo como DXF ASCII y súbelo de nuevo.','Binary DXF is not supported. Save it as ASCII DXF and upload it again.');},
  get step(){return tx('STEP no es un plano de planta. Exporta la planta a DXF, PDF o imagen.','STEP is not a floor plan. Export the floor to DXF, PDF or an image.');},
  get usdz(){return tx('USDZ de RoomPlan no se importa directamente. Exporta el escaneo como JSON (CapturedRoom) desde la app y súbelo.','RoomPlan USDZ is not imported directly. Export the scan as JSON (CapturedRoom) from the app and upload it.');},
  get geojson(){return tx('GeoJSON no es un proyecto de plano. Sube un PDF, imagen, DXF o un proyecto JSON de Rubik Sota.','GeoJSON is not a floor plan project. Upload a PDF, image, DXF or a Rubik Sota JSON project.');},
  get unknown(){return tx('Formato no reconocido. Sube PDF, imagen (PNG, JPG, WebP, HEIC, TIFF, BMP, GIF, AVIF), SVG, DXF, IFC, escaneo RoomPlan (JSON) o un proyecto JSON/ZIP de Rubik Sota.','Format not recognised. Upload a PDF, image (PNG, JPG, WebP, HEIC, TIFF, BMP, GIF, AVIF), SVG, DXF, IFC, RoomPlan scan (JSON) or a Rubik Sota JSON/ZIP project.');}
 };
 // What an IFC import leaves out or simplifies, in the user's words. Empty when nothing was lost.
 function ifcLosses(reports){
  const list=[].concat(reports),global=list[0]?.global||{},sum=(k,g)=>list.reduce((n,r)=>n+(r[k]||0),global[g]||0),n=(v,es,en)=>`${v} ${tx(es[v===1?0:1],en[v===1?0:1])}`,out=[];
  if(list.some(r=>r.approximateShapes))out.push(tx('Curvas, pendientes o remates aproximados como muros rectos.','Curves, slopes or wall ends approximated as straight walls.'));
  const walls=sum('omittedWalls','walls'),rooms=sum('omittedRooms','rooms'),openings=sum('unplaced','openings'),tall=sum('tallWalls'),other=list[0]?.ignored||{};
  if(walls)out.push(`${n(walls,['muro omitido','muros omitidos'],['wall left out','walls left out'])} ${tx('por su forma','because of their shape')}.`);
  if(tall)out.push(`${n(tall,['muro de varias plantas figura','muros de varias plantas figuran'],['multi-level wall appears','multi-level walls appear'])} ${tx(`solo en la planta donde ${tall===1?'arranca':'arrancan'}`,`only on the level where ${tall===1?'it starts':'they start'}`)}.`);
  if(openings)out.push(`${n(openings,['hueco sin colocar','huecos sin colocar'],['opening not placed','openings not placed'])}.`);
  if(rooms)out.push(`${n(rooms,['estancia omitida','estancias omitidas'],['room left out','rooms left out'])} ${tx('por su contorno','because of their outline')}.`);
  const NAMES={slabs:[['forjado','forjados'],['slab','slabs']],roofs:[['cubierta','cubiertas'],['roof','roofs']],stairs:[['escalera','escaleras'],['stair','stairs']],columns:[['pilar','pilares'],['column','columns']],beams:[['viga','vigas'],['beam','beams']],curtainWalls:[['muro cortina','muros cortina'],['curtain wall','curtain walls']],coverings:[['revestimiento','revestimientos'],['covering','coverings']],furniture:[['mueble','muebles'],['furniture item','furniture items']],materials:[['material','materiales'],['material','materials']]};
  const rest=Object.entries(NAMES).filter(([k])=>other[k]).map(([k,v])=>n(other[k],...v));
  if(rest.length)out.push(`${tx('No se importan','Not imported')}: ${rest.join(', ')}.`);
  const swing=sum('unknownSwing');if(swing)out.push(`${n(swing,['puerta sin sentido de apertura','puertas sin sentido de apertura'],['door without an opening direction','doors without an opening direction'])} ${tx(`en el archivo: se ${swing===1?'dibuja':'dibujan'} con uno provisional`,`in the file: drawn with a provisional one`)}.`);
  if(out.length)out.push(tx('Conserva el IFC original.','Keep the original IFC.'));
  return out.join(' ');
 }
 // One report for the whole building: the import report must not show the ground floor alone.
 function ifcSummary(reports){
  const sum=k=>reports.reduce((n,r)=>n+(r[k]||0),0),g=reports[0].global,o=k=>reports.reduce((n,r)=>n+r.openings[k],0);
  return {...reports[0],approximateShapes:reports.some(r=>r.approximateShapes),walls:sum('walls'),rooms:sum('rooms'),roomNames:reports.flatMap(r=>r.roomNames),
   openings:{door:o('door'),window:o('window'),opening:o('opening')},omittedWalls:sum('omittedWalls')+g.walls,omittedRooms:sum('omittedRooms')+g.rooms,unknownSwing:sum('unknownSwing'),unplaced:sum('unplaced')+g.openings,tallWalls:sum('tallWalls'),
   global:{walls:0,openings:0,rooms:0},imported:reports.length};
 }
 const api={LIMITS,LABELS,GUIDANCE,sniff,classifyJson,fitRaster,pairFaces,assemble,findRooms,buildProject,dxfToProject,dxfFromText,ifcExtract,ifcLevels,ifcToProject,ifcLosses,ifcSummary,pdfVectorExtract,pdfScaleFromText,pdfToProject,rasterWallBands,dwgVersion,roomPlanToProject};
 if(typeof module==='object')module.exports=api;else root.FloorPlanIntake=api;
})(typeof globalThis!=='undefined'?globalThis:this);
