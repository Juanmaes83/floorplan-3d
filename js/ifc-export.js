// IFC4 subset. Local millimetres, relative storeys, drawing Y points down.
window.RubikIfcExport=function(levels){
 const rows=[];
 function add(s){const id='#'+(rows.length+1);rows.push(id+'='+s+';');return id;}
 function guid(){
  let n=BigInt('0x'+crypto.randomUUID().replaceAll('-','')),s='';
  for(let i=0;i<22;i++){s='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$'[Number(n%64n)]+s;n/=64n;}
  return "'"+s+"'";
 }
 const str=v=>"'"+String(v).replace(/'/g,"''").replace(/[\\^\u0000-\u001f\u007f-\uffff]/g,c=>'\\X2\\'+c.charCodeAt(0).toString(16).padStart(4,'0').toUpperCase()+'\\X0\\')+"'";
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
 function wallBody(w,l){
  const h=w.heightMm,end=w.heightEndMm??h,t=w.thicknessMm;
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
  const floor=add('IFCBUILDINGSTOREY('+root(name)+',$,'+base+',$,$,.ELEMENT.,'+mm(e)+')');
  const items=[];
  for(const w of p.walls){
   if(w.status==='demolished')continue;
   if(w.curve&&((w.heightEndMm??w.heightMm)!==w.heightMm||p.openings.some(o=>o.wallId===w.id)))throw Error('IFC no admite curvas con pendiente o con huecos. Se canceló la exportación.');
   const a=w.start,b=w.end,dx=b.x-a.x,dy=a.y-b.y,l=Math.hypot(dx,dy);
   const pos=w.curve?placement(base,0,0,0):placement(base,(a.x+b.x)/2,-(a.y+b.y)/2,0,dx/l,dy/l);
   const wall=add('IFCWALL('+root(w.name||'Muro')+',$,'+pos+','+wallBody(w,l)+','+str(w.id)+',.NOTDEFINED.)');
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
    const hp=placement(pos,h.offsetMm+(h.widthMm-l)/2,0,h.sillHeightMm);
    const hole=add('IFCOPENINGELEMENT('+root(h.kind)+',$,'+hp+','+body(h.widthMm,w.thicknessMm+2,h.heightMm)+','+str(h.id)+',.OPENING.)');
    add('IFCRELVOIDSELEMENT('+guid()+',$,$,$,'+wall+','+hole+')');
    if(['window','door'].includes(h.kind)){
     const fill=add('IFC'+h.kind.toUpperCase()+'('+root(h.kind)+',$,'+placement(hp,0,0,0)+',$,$,'+mm(h.heightMm)+','+mm(h.widthMm)+',$,$,$)');
     items.push(fill);add('IFCRELFILLSELEMENT('+guid()+',$,$,$,'+hole+','+fill+')');
    }
   }
  }
  if(items.length)add('IFCRELCONTAINEDINSPATIALSTRUCTURE('+guid()+',$,$,$,('+items+'),'+floor+')');
  return floor;
 });
 if(!count)throw Error('Sin muros activos para exportar');
 aggregate(building,floors);
 return "ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('RUBIK walls and openings'),'2;1');\nFILE_NAME('RUBIK.ifc','"+new Date().toISOString()+"',('RUBIK'),('RUBIK'),'RUBIK','RUBIK','');\nFILE_SCHEMA(('IFC4'));\nENDSEC;\nDATA;\n"+rows.join('\n')+"\nENDSEC;\nEND-ISO-10303-21;\n";
};
