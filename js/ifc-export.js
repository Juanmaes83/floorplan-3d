// IFC4 subset. Local millimetres, relative storeys, drawing Y points down.
window.RubikIfcExport=function(levels,stairs=[]){
 const rows=[];
 function add(s){const id='#'+(rows.length+1);rows.push(id+'='+s+';');return id;}
 // Identity (PSC-37): every GlobalId is derived from the project ids, so exporting twice gives the same elements and
 // another BIM program can follow them between deliveries. An identity that arrived in an imported file is kept.
 const used=new Set(),owner=levels[0]?.project.id||'rubik';
 const kept=g=>typeof g==='string'&&/^[0-3][0-9A-Za-z_$]{21}$/.test(g)&&!used.has(g)?g:null;
 function gid(seed,source){
  let g=kept(source);
  for(let k=0;!g;k++){
   const h=window.RubikCatalogProduct.sha256('rubik-ifc:'+seed+(k?'#'+k:''));
   let n=BigInt('0x'+h.slice(0,12)+'5'+h.slice(13,16)+'89ab'[parseInt(h[16],16)&3]+h.slice(17,32)),s='';
   for(let i=0;i<22;i++){s='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$'[Number(n%64n)]+s;n/=64n;}
   g=kept(s);
  }
  used.add(g);
  return "'"+g+"'";
 }
 const str=v=>"'"+String(v).replace(/'/g,"''").replace(/[\\^\u0000-\u001f\u007f-\u{10ffff}]/gu,c=>{const n=c.codePointAt(0),x=n>0xffff?8:4;return '\\X'+x/2+'\\'+n.toString(16).padStart(x,'0').toUpperCase()+'\\X0\\';})+"'";
 // Every visible name follows the language of the interface, never the stored source text.
 const shown=(name,type)=>(window.FloorPlanDisplayName||String)(name||'',type);
 function mm(x){if(!Number.isFinite(x))throw Error('Coordenadas IFC inválidas');return x.toFixed(7);}
 const root=(name,seed,source)=>gid(seed,source)+',$,'+str(name)+',$';
 const point=(...v)=>add('IFCCARTESIANPOINT(('+v.map(mm)+'))');
 const dir=(...v)=>add('IFCDIRECTION(('+v.map(mm)+'))');
 const z=dir(0,0,1),origin=add('IFCAXIS2PLACEMENT3D('+point(0,0,0)+',$,$)');
 const xy=add('IFCAXIS2PLACEMENT2D('+point(0,0)+',$)');
 const ctx=add("IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,0.00001,"+origin+",$)");
 const unit=add('IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.)');
 const square=add('IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.)'),cube=add('IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_METRE.)');
 const units=add('IFCUNITASSIGNMENT(('+[unit,square,cube]+'))');
 function typed(v){
  const t=v.type,x=v.value;
  if(['IFCLABEL','IFCTEXT','IFCIDENTIFIER'].includes(t))return t+'('+str(x)+')';
  if(t==='IFCBOOLEAN'&&[true,false,'T','F'].includes(x))return 'IFCBOOLEAN('+(x===true||x==='T'?'.T.':'.F.')+')';
  if(t==='IFCINTEGER'&&Number.isSafeInteger(x))return 'IFCINTEGER('+x+')';
  if(['IFCREAL','IFCLENGTHMEASURE','IFCPOSITIVELENGTHMEASURE','IFCAREAMEASURE','IFCVOLUMEMEASURE','IFCRATIOMEASURE'].includes(t)&&Number.isFinite(x))return t+'('+mm(x)+')';
  return 'IFCTEXT('+str(x)+')';
 }
 function property(v,depth=0){
  if(depth>4||!v||typeof v.name!=='string')throw Error('Propiedad IFC inválida');
  const name=str(v.name.slice(0,128));
  if(Array.isArray(v.children)&&v.children.length){
   const nested=v.children.map(c=>property(c,depth+1));
   return add('IFCCOMPLEXPROPERTY('+name+',$,'+str(v.usage||v.name)+',('+nested+'))');
  }
  if(Array.isArray(v.values)&&v.values.length){
   const kind=v.enumerated?'IFCPROPERTYENUMERATEDVALUE':'IFCPROPERTYLISTVALUE';
   return add(kind+'('+name+',$,('+v.values.map(typed)+'),$)');
  }
  return add('IFCPROPERTYSINGLEVALUE('+name+',$,'+typed(v)+',$)');
 }
 const origin0=levels[0]?.project.extensions?.['x-rubik-ifc']?.fileIds||{};
 const project=add('IFCPROJECT('+root('RUBIK',owner+':project',origin0.top)+',$,$,$,('+ctx+'),'+units+')');
 const building=add('IFCBUILDING('+root('RUBIK',owner+':building',origin0.host)+',$,$,$,$,.ELEMENT.,$,$,$)');
 const aggregate=(p,children,seed)=>add('IFCRELAGGREGATES('+gid(seed)+',$,$,$,'+p+',('+children+'))');
 aggregate(project,[building],owner+':in-project');
 function placement(parent,x,y,h,dx=1,dy=0){
  const axis=add('IFCAXIS2PLACEMENT3D('+point(x,y,h)+','+z+','+dir(dx,dy,0)+')');
  return add('IFCLOCALPLACEMENT('+parent+','+axis+')');
 }
 function body(l,t,h){
  const profile=add('IFCRECTANGLEPROFILEDEF(.AREA.,$,'+xy+','+mm(l)+','+mm(t)+')');
  const solid=add('IFCEXTRUDEDAREASOLID('+profile+','+origin+','+z+','+mm(h)+')');
  const shape=add("IFCSHAPEREPRESENTATION("+ctx+",'Body','SweptSolid',("+solid+"))");
  return add('IFCPRODUCTDEFINITIONSHAPE($,$,('+shape+'))');
 }
 // Closed ribbon in storey coordinates. Shared stations prevent cracks between facets.
 function ribbon(w,hole){
  const W=window.FloorPlanWallGeometry,opts=window.FloorPlanCore.WALL_PATH;
  const path=W.pathProfile(w,opts),axis=W.centreline(w,opts);
  const sides=[1,-1].map(sign=>W.offsetMiter(axis,sign*(w.thicknessMm/2+(hole?1:0))));
  const left=hole?hole.offsetMm:0,right=hole?left+hole.widthMm:path.length;
  const bottom=hole?(hole.sillHeightMm||0):0;
  const points=[],faces=[];
  function station(span,d){
   const f=(d-span.from)/span.length;
   const top=hole?bottom+hole.heightMm:span.startHeight+(span.endHeight-span.startHeight)*f;
   const pair=sides.map(side=>{
    const a=side[span.index],b=side[span.index+1];
    return [a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f];
   });
   for(const z of [bottom,top])for(const [x,y] of pair)points.push([x,y,z]);
  }
  const quad=(a,b,c,d)=>faces.push([a,b,c],[a,c,d]);
  for(const [index,source] of path.spans.entries()){
   const span={...source,index};
   const a=Math.max(left,span.from),b=Math.min(right,span.to);
   if(b-a<1e-7)continue;
   if(!points.length){station(span,a);quad(0,1,3,2);}
   const i=points.length-4;
   station(span,b);
   quad(i,i+4,i+5,i+1);
   quad(i,i+2,i+6,i+4);
   quad(i+1,i+5,i+7,i+3);
   const ids=[i+2,i+3,i+7,i+6];
   for(const tri of W.upperTriangles(ids.map(k=>points[k])))faces.push(tri.map(k=>ids[k]));
  }
  if(!points.length)throw Error('Tramo IFC vacío');
  const j=points.length-4;
  quad(j,j+2,j+3,j+1);
  // Reflect drawing Y and reverse the winding in IFC.
  const list=add('IFCCARTESIANPOINTLIST3D(('+points.map(([x,y,z])=>'('+[x,-y,z].map(mm)+')').join(',')+'))');
  const indices=faces.map(f=>'('+f.reverse().map(k=>k+1)+')').join(',');
  const solid=add('IFCTRIANGULATEDFACESET('+list+',$,.T.,('+indices+'),$)');
  const shape=add("IFCSHAPEREPRESENTATION("+ctx+",'Body','Tessellation',("+solid+"))");
  return add('IFCPRODUCTDEFINITIONSHAPE($,$,('+shape+'))');
 }
 function wallBody(w,l){
  const h=w.heightMm,end=w.heightEndMm??h,t=w.thicknessMm;
  if(w.curve&&h!==end)return ribbon(w);
  if(!w.curve&&h===end)return body(l,t,h);
  let profile,axis=origin,depth=h;
  if(w.curve){
   const W=window.FloorPlanWallGeometry;
   const path=W.centreline(w,window.FloorPlanCore.WALL_PATH);
   profile=[...W.offsetMiter(path,t/2),...W.offsetMiter(path,-t/2).reverse()].map(v=>point(v.x,-v.y));
  }else{
   // Local profile X/Z. Extrude through the thickness from +Y towards -Y.
   profile=[point(-l/2,0),point(l/2,0),point(l/2,end),point(-l/2,h)];
   axis=add('IFCAXIS2PLACEMENT3D('+point(0,t/2,0)+','+dir(0,-1,0)+','+dir(1,0,0)+')');
   depth=t;
  }
  const loop=add('IFCPOLYLINE(('+[...profile,profile[0]].join(',')+'))');
  const area=add('IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,'+loop+')');
  const solid=add('IFCEXTRUDEDAREASOLID('+area+','+axis+','+z+','+mm(depth)+')');
  const shape=add("IFCSHAPEREPRESENTATION("+ctx+",'Body','SweptSolid',("+solid+"))");
  return add('IFCPRODUCTDEFINITIONSHAPE($,$,('+shape+'))');
 }
 function define(seed,element,name,props){
  const set=add('IFCPROPERTYSET('+root(name,seed+':set:'+name)+',('+props+'))');
  add('IFCRELDEFINESBYPROPERTIES('+gid(seed+':has:'+name)+',$,$,$,('+element+'),'+set+')');
 }
 // IFC reads the swing from the leaf: it opens towards its local +Y and LEFT means hinges on the left looking that way.
 function leaf(h){
  if(h.kind==='sliding-door')return {turn:1,type:'.DOOR.,.SLIDING_TO_LEFT.,$'};
  if(!h.swing)return {turn:1,type:'.DOOR.,.NOTDEFINED.,$'};
  const left=h.swing.side==='left';
  return {turn:left?1:-1,type:'.DOOR.,.SINGLE_SWING_'+((h.swing.hinge==='start')===left?'LEFT':'RIGHT')+'.,$'};
 }
 function prism(points,axis,depth){
  const loop=add('IFCPOLYLINE(('+[...points,points[0]].join(',')+'))');
  return add('IFCEXTRUDEDAREASOLID('+add('IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,'+loop+')')+','+axis+','+z+','+mm(depth)+')');
 }
 const solids=list=>add('IFCPRODUCTDEFINITIONSHAPE($,$,('+add('IFCSHAPEREPRESENTATION('+ctx+",'Body','SweptSolid',("+list+'))')+'))');
 const below=h=>add('IFCAXIS2PLACEMENT3D('+point(0,0,-h)+',$,$)');
 // The slab RUBIK draws under an upper storey: one solid per room and one real opening per arriving stair, so holes
 // that touch a wall or cross two rooms stay valid. It is a visual thickness, never declared as load-bearing.
 function slab(level,base,at){
  const depth=level.slabThicknessMm,rooms=(level.project.rooms||[]).map(r=>r.polygon).filter(q=>q?.length>=3);
  if(!(depth>0)||!rooms.length)return null;
  const drop=below(depth),item=add('IFCSLAB('+root('Forjado',at('slab',''))+',$,'+placement(base,0,0,0)+','+solids(rooms.map(q=>prism(q.map(v=>point(v.x,-v.y)),drop,depth)))+','+str(level.id||'slab')+',.FLOOR.)');
  define(at('slab',''),item,'Rubik_Slab',[property({name:'VisualOnly',type:'IFCBOOLEAN',value:true}),property({name:'Basis',type:'IFCLABEL',value:'Room outlines'}),property({name:'Thickness',type:'IFCPOSITIVELENGTHMEASURE',value:depth})]);
  const B=window.FloorPlanBuilding,cut=window.FloorPlanLayoutReview.intersection;
  for(const s of stairs.filter(s=>s.toLevelId===level.id)){
   const foot=B.toLocal(B.stairFootprint(s),level);
   if(!rooms.some(q=>{const c=cut(q,foot);return c.length>=3&&Math.abs(c.reduce((n,v,i)=>{const w=c[(i+1)%c.length];return n+v.x*w.y-w.x*v.y;},0))>2;}))continue;
   const hole=add('IFCOPENINGELEMENT('+root('Hueco de escalera',at('stair-hole',s.id))+',$,'+placement(base,0,0,0)+','+solids([prism(foot.map(v=>point(v.x,-v.y)),below(depth+1),depth+2)])+','+str(s.id)+',.OPENING.)');
   add('IFCRELVOIDSELEMENT('+gid(at('stair-voids',s.id))+',$,$,$,'+item+','+hole+')');
  }
  return item;
 }
 // Straight flight as drawn in 3D: as many steps as risers, the last one level with the storey above.
 function flight(s,level,base,at){
  const to=levels.find(l=>l.id===s.toLevelId);
  if(!to)return null;
  const riser=(to.elevationMm-level.elevationMm)/s.risers,tread=s.runLengthMm/s.risers,a=s.rotationDeg*Math.PI/180;
  const side=[point(0,0)];
  for(let i=0;i<s.risers;i++)side.push(point(i*tread,(i+1)*riser),point((i+1)*tread,(i+1)*riser));
  side.push(point(s.runLengthMm,0));
  const axis=add('IFCAXIS2PLACEMENT3D('+point(0,s.widthMm/2,0)+','+dir(0,-1,0)+','+dir(1,0,0)+')');
  const pos=placement(base,s.startMm.x-level.offsetMm.x,level.offsetMm.y-s.startMm.y,0,Math.cos(a),-Math.sin(a));
  const stair=add('IFCSTAIR('+root('Escalera',at('stair',s.id))+',$,'+pos+',$,'+str(s.id)+',.STRAIGHT_RUN_STAIR.)');
  const run=add('IFCSTAIRFLIGHT('+root('Tramo',at('flight',s.id))+',$,'+placement(pos,0,0,0)+','+solids([prism(side,axis,s.widthMm)])+','+str(s.id)+','+s.risers+','+s.risers+','+mm(riser)+','+mm(tread)+',.STRAIGHT.)');
  aggregate(stair,[run],at('stair-parts',s.id));
  return stair;
 }
 let count=0;
 const floors=levels.map(level=>{
  const {name,project:p,elevationMm:e,offsetMm:o}=level;
  const ext=p.extensions?.['x-rubik-ifc'],known=ext?.guids||{};
  const at=(kind,id)=>p.id+':'+kind+':'+id;
  const base=placement('$',o.x,-o.y,e);
  const floor=add('IFCBUILDINGSTOREY('+root(shown(name,'level'),at('storey',''),ext?.fileIds?.own)+',$,'+base+',$,$,.ELEMENT.,'+mm(e)+')');
  const items=[];
  for(const w of p.walls){
   if(w.status==='demolished')continue;
   if(w.curve&&window.FloorPlanWallGeometry.faceAreas(w,p.openings.filter(o=>o.wallId===w.id),window.FloorPlanCore.WALL_PATH).status!=='ok')throw Error('Geometría curva IFC inválida');
   const a=w.start,b=w.end,dx=b.x-a.x,dy=a.y-b.y,l=Math.hypot(dx,dy);
   const pos=w.curve?placement(base,0,0,0):placement(base,(a.x+b.x)/2,-(a.y+b.y)/2,0,dx/l,dy/l);
   const sources=ext?.source;
   const matches=Array.isArray(sources)?sources.filter(s=>s?.wallId===w.id):[];
   const src=matches.length===1?matches[0]:null;
   const wall=add('IFCWALL('+root(w.name?shown(w.name,'wall'):'Muro',at('wall',w.id),src?.guid)+',$,'+pos+','+wallBody(w,l)+','+str(w.id)+',.NOTDEFINED.)');
   items.push(wall);count++;
   const sets=new Map(),into=name=>{if(!sets.has(name))sets.set(name,new Map());return sets.get(name);};
   if(Array.isArray(src?.properties))for(const v of src.properties.slice(0,128)){
    // Rubik_* sets describe the project itself: they are written again from the current project.
    if(!v||typeof v.name!=='string'||/^Rubik_(SourceIFC|Wall)$/.test(v.set))continue;
    const props=into(v.set||'Rubik_Imported');
    if(!props.has(v.name))props.set(v.name,property(v));
   }
   // Works status and declared use, in the standard set other programs read. An undeclared use writes nothing.
   const common=into('Pset_WallCommon'),flag=(name,value)=>common.set(name,property({name,type:'IFCBOOLEAN',value}));
   common.set('Status',property({name:'Status',enumerated:true,values:[{type:'IFCLABEL',value:w.status==='new'?'NEW':'EXISTING'}]}));
   if(w.structure==='load-bearing')flag('LoadBearing',true);
   if(w.structure==='partition')flag('LoadBearing',false);
   if(w.structure==='exterior')flag('IsExternal',true);
   if(['partition','low'].includes(w.structure))flag('IsExternal',false);
   const own=into('Rubik_Wall');
   own.set('Structure',property({name:'Structure',type:'IFCLABEL',value:w.structure}));
   if(w.structureSource)own.set('StructureSource',property({name:'StructureSource',type:'IFCLABEL',value:w.structureSource}));
   if(src)for(const [k,v] of [['Source GUID',src.guid],['Source name',src.name]])if(v!=null)into('Rubik_SourceIFC').set(k,property({name:k,type:'IFCTEXT',value:v}));
   for(const [name,props] of sets)define(at('wall',w.id),wall,name,[...props.values()]);
   for(const h of p.openings.filter(h=>h.wallId===w.id)){
    const hp=w.curve?placement(pos,0,0,0):placement(pos,h.offsetMm+(h.widthMm-l)/2,0,h.sillHeightMm);
    const hole=add('IFCOPENINGELEMENT('+root(h.kind,at('hole',h.id),known[h.id]?.hole)+',$,'+hp+','+(w.curve?ribbon(w,h):body(h.widthMm,w.thicknessMm+2,h.heightMm))+','+str(h.id)+',.OPENING.)');
    add('IFCRELVOIDSELEMENT('+gid(at('voids',h.id))+',$,$,$,'+wall+','+hole+')');
    if(['window','door','sliding-door'].includes(h.kind)){
     const door=h.kind!=='window',{turn,type}=door?leaf(h):{turn:1};
     let fillPos,wide=h.widthMm;
     if(w.curve){
      const path=window.FloorPlanWallGeometry.pathProfile(w,window.FloorPlanCore.WALL_PATH);
      const mid=h.offsetMm+h.widthMm/2,pt=path.sample(mid).point;
      const span=path.spans.find(s=>s.length>0&&s.to>=mid);
      fillPos=placement(pos,pt.x,-pt.y,h.sillHeightMm||0,turn*(span.end.x-span.start.x)/span.length,turn*(span.start.y-span.end.y)/span.length);
      const p1=path.sample(h.offsetMm).point,p2=path.sample(h.offsetMm+h.widthMm).point;wide=Math.hypot(p2.x-p1.x,p2.y-p1.y);
     }
     else fillPos=placement(hp,0,0,0,turn,0);
     const fill=add('IFC'+(door?'DOOR':'WINDOW')+'('+root(h.kind,at('fill',h.id),known[h.id]?.fill)+',$,'+fillPos+','+body(wide,Math.min(door?45:60,w.thicknessMm),h.heightMm)+','+str(h.id)+','+mm(h.heightMm)+','+mm(h.widthMm)+','+(door?type:'.WINDOW.,$,$')+')');
     if(h.isEntrance)define(at('fill',h.id),fill,'Rubik_Opening',[property({name:'IsEntrance',type:'IFCBOOLEAN',value:true})]);
     items.push(fill);add('IFCRELFILLSELEMENT('+gid(at('fills',h.id))+',$,$,$,'+hole+','+fill+')');
    }
   }
  }
  // Rooms: prisms of the drawn outline. Their name follows the visible language, never the stored source text.
  const spaces=(p.rooms||[]).filter(r=>r.polygon?.length>=3).map(r=>{
   const pts=r.polygon.map(q=>point(q.x,-q.y));
   const area=add('IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,'+add('IFCPOLYLINE(('+[...pts,pts[0]].join(',')+'))')+')');
   const solid=add('IFCEXTRUDEDAREASOLID('+area+','+origin+','+z+','+mm(p.defaults?.wallHeightMm||2700)+')');
   const shape=add("IFCSHAPEREPRESENTATION("+ctx+",'Body','SweptSolid',("+solid+"))");
   const label=shown(r.name,'room');
   const space=add('IFCSPACE('+root(label,at('space',r.id),known[r.id]?.space)+',$,'+placement(base,0,0,0)+','+add('IFCPRODUCTDEFINITIONSHAPE($,$,('+shape+'))')+','+str(label)+',.ELEMENT.,.INTERNAL.,$)');
   define(at('space',r.id),space,'Rubik_Space',[...(r.family?[property({name:'Family',type:'IFCLABEL',value:r.family})]:[]),property({name:'CountsTowardArea',type:'IFCBOOLEAN',value:!!r.countsTowardArea})]);
   return space;
  });
  if(spaces.length)aggregate(floor,spaces,at('storey','spaces'));
  items.push(...[slab(level,base,at),...stairs.filter(s=>s.fromLevelId===level.id).map(s=>flight(s,level,base,at))].filter(Boolean));
  if(items.length)add('IFCRELCONTAINEDINSPATIALSTRUCTURE('+gid(at('storey','contains'))+',$,$,$,('+items+'),'+floor+')');
  return floor;
 });
 if(!count)throw Error('Sin muros activos para exportar');
 aggregate(building,floors,owner+':in-building');
 return "ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('RUBIK walls and openings'),'2;1');\nFILE_NAME('RUBIK.ifc','"+new Date().toISOString()+"',('RUBIK'),('RUBIK'),'RUBIK','RUBIK','');\nFILE_SCHEMA(('IFC4'));\nENDSEC;\nDATA;\n"+rows.join('\n')+"\nENDSEC;\nEND-ISO-10303-21;\n";
};
