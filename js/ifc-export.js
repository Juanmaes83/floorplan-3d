// IFC4 subset. Local millimetres, relative storeys, drawing Y points down.
window.RubikIfcExport=function(levels){
 const rows=[];
 function add(s){const id='#'+(rows.length+1);rows.push(id+'='+s+';');return id;}
 function guid(){
  let n=BigInt('0x'+crypto.randomUUID().replaceAll('-','')),s='';
  for(let i=0;i<22;i++){s='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$'[Number(n%64n)]+s;n/=64n;}
  return "'"+s+"'";
 }
 const str=v=>"'"+String(v).replace(/'/g,"''").replace(/[\\^\u0000-\u001f\u007f-\u{10ffff}]/gu,c=>{const n=c.codePointAt(0),x=n>0xffff?8:4;return '\\X'+x/2+'\\'+n.toString(16).padStart(x,'0').toUpperCase()+'\\X0\\';})+"'";
 // Every visible name follows the language of the interface, never the stored source text.
 const shown=(name,type)=>(window.FloorPlanDisplayName||String)(name||'',type);
 function mm(x){if(!Number.isFinite(x))throw Error('Coordenadas IFC inválidas');return x.toFixed(7);}
 const root=name=>guid()+',$,'+str(name)+',$';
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
 const project=add('IFCPROJECT('+root('RUBIK')+',$,$,$,('+ctx+'),'+units+')');
 const building=add('IFCBUILDING('+root('RUBIK')+',$,$,$,$,.ELEMENT.,$,$,$)');
 const aggregate=(p,children)=>add('IFCRELAGGREGATES('+guid()+',$,$,$,'+p+',('+children+'))');
 aggregate(project,[building]);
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
 let count=0;
 const floors=levels.map(({name,project:p,elevationMm:e,offsetMm:o})=>{
  const base=placement('$',o.x,-o.y,e);
  const floor=add('IFCBUILDINGSTOREY('+root(shown(name,'level'))+',$,'+base+',$,$,.ELEMENT.,'+mm(e)+')');
  const items=[];
  for(const w of p.walls){
   if(w.status==='demolished')continue;
   if(w.curve&&window.FloorPlanWallGeometry.faceAreas(w,p.openings.filter(o=>o.wallId===w.id),window.FloorPlanCore.WALL_PATH).status!=='ok')throw Error('Geometría curva IFC inválida');
   const a=w.start,b=w.end,dx=b.x-a.x,dy=a.y-b.y,l=Math.hypot(dx,dy);
   const pos=w.curve?placement(base,0,0,0):placement(base,(a.x+b.x)/2,-(a.y+b.y)/2,0,dx/l,dy/l);
   const wall=add('IFCWALL('+root(w.name?shown(w.name,'wall'):'Muro')+',$,'+pos+','+wallBody(w,l)+','+str(w.id)+',.NOTDEFINED.)');
   items.push(wall);count++;
   const sources=p.extensions?.['x-rubik-ifc']?.source;
   const matches=Array.isArray(sources)?sources.filter(s=>s?.wallId===w.id):[];
   if(matches.length===1){
    const src=matches[0];
    const fields=[['Source GUID',src.guid],['Source name',src.name]];
    const sets=new Map();
    if(Array.isArray(src.properties))for(const v of src.properties.slice(0,128)){
     if(!v||typeof v.name!=='string'||v.set==='Rubik_SourceIFC')continue;
     const key=v.set||'Rubik_Imported';
     if(!sets.has(key))sets.set(key,new Map());
     const props=sets.get(key);
     if(!props.has(v.name))props.set(v.name,property(v));
    }
    for(const [name,props] of sets){
     const set=add('IFCPROPERTYSET('+root(name)+',('+[...props.values()]+'))');
     add('IFCRELDEFINESBYPROPERTIES('+guid()+',$,$,$,('+wall+'),'+set+')');
    }
    const refs=fields.filter(([,v])=>v!=null).map(([k,v])=>add('IFCPROPERTYSINGLEVALUE('+str(k.slice(0,240))+',$,IFCTEXT('+str(v)+'),$)'));
    if(refs.length){
     const set=add('IFCPROPERTYSET('+root('Rubik_SourceIFC')+',('+refs+'))');
     add('IFCRELDEFINESBYPROPERTIES('+guid()+',$,$,$,('+wall+'),'+set+')');
    }
   }
   for(const h of p.openings.filter(h=>h.wallId===w.id)){
    const hp=w.curve?placement(pos,0,0,0):placement(pos,h.offsetMm+(h.widthMm-l)/2,0,h.sillHeightMm);
    const hole=add('IFCOPENINGELEMENT('+root(h.kind)+',$,'+hp+','+(w.curve?ribbon(w,h):body(h.widthMm,w.thicknessMm+2,h.heightMm))+','+str(h.id)+',.OPENING.)');
    add('IFCRELVOIDSELEMENT('+guid()+',$,$,$,'+wall+','+hole+')');
    if(['window','door','sliding-door'].includes(h.kind)){
     let fillPos;
     if(w.curve){
      const path=window.FloorPlanWallGeometry.pathProfile(w,window.FloorPlanCore.WALL_PATH);
      const mid=h.offsetMm+h.widthMm/2,pt=path.sample(mid).point;
      const span=path.spans.find(s=>s.length>0&&s.to>=mid);
      fillPos=placement(pos,pt.x,-pt.y,h.sillHeightMm||0,(span.end.x-span.start.x)/span.length,(span.start.y-span.end.y)/span.length);
     }
     else fillPos=placement(hp,0,0,0);
     const fill=add('IFC'+(h.kind==='window'?'WINDOW':'DOOR')+'('+root(h.kind)+',$,'+fillPos+',$,$,'+mm(h.heightMm)+','+mm(h.widthMm)+(h.kind==='sliding-door'?',.DOOR.,.SLIDING_TO_LEFT.,$)':',$,$,$)'));
     items.push(fill);add('IFCRELFILLSELEMENT('+guid()+',$,$,$,'+hole+','+fill+')');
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
   return add('IFCSPACE('+root(label)+',$,'+placement(base,0,0,0)+','+add('IFCPRODUCTDEFINITIONSHAPE($,$,('+shape+'))')+','+str(label)+',.ELEMENT.,.INTERNAL.,$)');
  });
  if(spaces.length)aggregate(floor,spaces);
  if(items.length)add('IFCRELCONTAINEDINSPATIALSTRUCTURE('+guid()+',$,$,$,('+items+'),'+floor+')');
  return floor;
 });
 if(!count)throw Error('Sin muros activos para exportar');
 aggregate(building,floors);
 return "ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('RUBIK walls and openings'),'2;1');\nFILE_NAME('RUBIK.ifc','"+new Date().toISOString()+"',('RUBIK'),('RUBIK'),'RUBIK','RUBIK','');\nFILE_SCHEMA(('IFC4'));\nENDSEC;\nDATA;\n"+rows.join('\n')+"\nENDSEC;\nEND-ISO-10303-21;\n";
};
