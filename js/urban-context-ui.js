/* «Desde el paisaje» · Analizar › Contexto territorial › «Calles y edificios vecinos».
 * Carga, en un radio alrededor de la parcela guardada, el extracto OpenStreetMap (Overpass o archivo .osm del profesional), la
 * ortofoto PNOA y el terreno MDT05 AMPLIADOS; propone la calle de acceso (la más cercana, con nombre) y deja elegir otra o el
 * sentido de llegada. Nada de esto sitúa la vivienda: el emplazamiento es el que introduce el profesional.
 * Persistencia: solo metadatos pequeños en project.extensions['x-urban-context'] (sin cambiar el esquema); los datos pesados
 * viven en FloorPlanTerritorySession ('urban') y se vuelven a cargar en otra sesión. */
(function(){
 'use strict';
 const app=window.FloorPlanApp,U=window.FloorPlanUrbanContext,OSM=window.FloorPlanOsmUrbanProvider,T=window.FloorPlanTerritoryIntegration,Ortho=window.FloorPlanOrthophotoCore,Geo=window.FloorPlanGeoProvider,S=window.FloorPlanTerritorySession;
 if(!app||!U||!OSM||!T||!S)return;
 const lang=()=>typeof LANG==='string'?LANG:'es';
 // Una traducción vacía es válida (p. ej. «a » no tiene equivalente en inglés): solo se cae al español si falta la clave.
 const t=(es,en,zh)=>{const v=({es,en,zh})[lang()];return v===undefined?es:v;};
 // La atribución se guarda con la fórmula española de la política existente; se muestra en el idioma de la interfaz.
 const credit=a=>a===U.ATTRIBUTION?t(a,'© OpenStreetMap contributors (ODbL)','© OpenStreetMap 贡献者 (ODbL)'):a;
 const CJK=/[぀-ヿ㐀-鿿豈-﫿가-힯]/;
 // Nombres de calle de OSM: se muestran tal cual salvo que, en ES/EN, traigan escritura china/japonesa/coreana (regla de idioma visible).
 const num=v=>lang()==='es'?String(v).replace('.',','):String(v);
 const streetLabel=name=>name&&!(lang()!=='zh'&&CJK.test(name))?name:t('Calle sin nombre legible','Street without a readable name','无可读名称的街道');
 const el=(tag,parent,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;parent?.append(n);return n;};
 const site=()=>app.levelContext?window.FloorPlanBuildingUI?.site:app.project?.site;
 let section=null,ui=null,busy=false,controller=null,error='',note='';
 function mount(){
  if(section?.isConnected)return true;
  const after=document.getElementById('territoryTerrain');if(!after)return false;
  section=el('section');section.id='territoryUrban';section.className='territory-orthophoto territory-urban';
  const title=el('h3',section),intro=el('p',section),caution=el('p',section);caution.className='territory-caution';
  const radiusLabel=el('label',section),radiusText=el('span',radiusLabel),radius=el('select',radiusLabel);radius.id='territoryUrbanRadius';
  for(const r of [100,150,200]){const o=el('option',radius,r+' m');o.value=String(r);}radius.value='150';
  const actions=el('div',section);actions.className='territory-orthophoto-actions';
  const load=el('button',actions),importBtn=el('button',actions),remove=el('button',actions),file=el('input',actions);
  load.id='territoryUrbanLoad';importBtn.id='territoryUrbanImport';remove.id='territoryUrbanRemove';file.id='territoryUrbanFile';file.type='file';file.accept='.osm,.xml,.json,application/xml,application/json,text/xml';file.hidden=true;
  for(const b of [load,importBtn,remove]){b.type='button';b.className='btn';}
  const status=el('p',section);status.id='territoryUrbanStatus';status.setAttribute('role','status');
  const meta=el('dl',section);meta.id='territoryUrbanMetadata';
  const streetLabelEl=el('label',section),streetText=el('span',streetLabelEl),street=el('select',streetLabelEl);street.id='territoryUrbanStreet';
  const reverse=el('button',section);reverse.id='territoryUrbanReverse';reverse.type='button';reverse.className='btn';reverse.setAttribute('aria-pressed','false');
  const summary=el('p',section);summary.id='territoryUrbanAccess';
  const preview=el('div',section);preview.id='territoryUrbanPreview';preview.className='territory-preview territory-urban-preview';
  const legend=el('p',section);legend.className='territory-caution';legend.id='territoryUrbanLegend';
  after.after(section);
  ui={title,intro,caution,radiusText,radius,load,importBtn,remove,file,status,meta,streetText,street,reverse,summary,preview,legend,streetLabelEl};
  load.onclick=()=>run(null);
  importBtn.onclick=()=>{file.value='';file.click();};
  file.onchange=()=>{const f=file.files[0];if(f)run(f);};
  remove.onclick=removeAll;
  street.onchange=()=>choose(street.value,false);
  reverse.onclick=()=>{const a=S.get('urban');if(a?.access)choose(a.access.streetName,!a.access.reverse);};
  return true;
 }
 const code=(reason,layer)=>Object.assign(Error(reason),{reason,layer});
 function message(e){
  const layer={osm:t('OpenStreetMap','OpenStreetMap','OpenStreetMap'),orthophoto:t('la ortofoto','the orthophoto','正射影像'),terrain:t('el terreno','the terrain','地形')}[e.layer];
  if(e.reason==='network-unavailable'&&e.layer==='osm')return t('OpenStreetMap no ha respondido. Puedes usar un archivo .osm exportado de openstreetmap.org (Exportar) con «Usar archivo OSM».','OpenStreetMap did not respond. You can use an .osm file exported from openstreetmap.org (Export) with «Use OSM file».','OpenStreetMap 未响应。');
  if(/^urban-osm-/.test(e.reason||''))return t('El archivo no es un extracto OSM válido (XML de openstreetmap.org o JSON de Overpass) o supera 8 MB.','The file is not a valid OSM extract (openstreetmap.org XML or Overpass JSON) or exceeds 8 MB.','文件不是有效的 OSM 数据。');
  if(e.reason==='orthophoto-extent-too-large'||e.reason==='terrain-extent-too-large')return t('El radio es demasiado grande para la ortofoto o el terreno; elige uno menor.','The radius is too large for the orthophoto or terrain; choose a smaller one.','半径过大。');
  if(layer)return t('No se pudo cargar ','Could not load ','无法加载 ')+layer+t('. El resto del contexto no cambia; inténtalo más tarde.','. The rest of the context is unchanged; try again later.','。');
  return t('No se pudo preparar el entorno urbano: ','Could not prepare the urban context: ','无法准备城市环境：')+(e.reason||e.message);
 }
 async function run(fileInput){
  const s=site();if(!s?.parcel||busy)return;
  const owner=app.entryId,parcel=s.parcel,key=U.parcelKey(parcel);controller?.abort();controller=new AbortController();const signal=controller.signal;
  busy=true;error='';note=t('Cargando calles, edificios vecinos, ortofoto y terreno del entorno…','Loading streets, neighbouring buildings, orthophoto and terrain…','正在加载街道、周边建筑、正射影像和地形…');render();
  const t0=performance.now();
  try{
   const radius=Number(ui.radius.value)||150,ext=U.extentAround(parcel,radius),extent={minX:ext.minX,minY:ext.minY,maxX:ext.maxX,maxY:ext.maxY};
   const adapter=await import('./territory-map-adapter.mjs'),proj=await adapter.loadProjection();
   const [lon,lat]=adapter.parcelPoint(parcel.sourceCrs,[ext.centerX,ext.centerY],proj);
   const reg=window.FloorPlanTerritoryUI?.registry;if(!reg)throw code('urban-providers-missing');
   const orthoId=(s.orthophoto?.source?.providerId)||reg.list({capability:'orthophoto'})[0]?.providerId,terrainId=(s.terrain?.source?.providerId)||reg.list({capability:'terrain'})[0]?.providerId;
   if(!orthoId||!terrainId)throw code('urban-providers-missing');
   // Resolución de la ortofoto: 0,25 m si cabe; si no, la que deja el lado en ≤ 1800 px (límite del proveedor 2048).
   const res=Math.max(Ortho.LIMITS.targetResolutionM,Math.ceil(2*ext.radiusM/1800*100)/100);
   const [osm,ortho,terrain]=await Promise.all([fileInput?OSM.fromFile(fileInput):OSM.fetchArea({lat,lon,radiusM:ext.radiusM},{signal}),
    reg.getOrthophoto(orthoId,{sourceCrs:parcel.sourceCrs,extent,targetResolutionM:res},{signal}),reg.getTerrain(terrainId,{sourceCrs:parcel.sourceCrs,extent},{signal})]);
   if(signal.aborted||owner!==app.entryId||U.parcelKey(site()?.parcel)!==key)return;
   if(osm.status!=='available')throw code(osm.reason||'network-unavailable','osm');
   if(ortho.status!=='available')throw code(ortho.reason||'network-unavailable','orthophoto');
   if(terrain.status!=='available')throw code(terrain.reason||'network-unavailable','terrain');
   const frame=parcel.frame,toLocal=(lo,la)=>{const [x,y]=adapter.sourcePoint(parcel.sourceCrs,[lo,la],proj),l=T.sourceToLocal(frame,x,y);return [l.x,l.y];};
   let parsed;try{parsed=U.parseOsm(osm.text);}catch(e){throw code(e.reason||'urban-osm-invalid','osm-file');}
   const rings=parcel.sourceGeometry.polygons.flatMap(p=>p.rings.map(r=>r.map(([x,y])=>{const l=T.sourceToLocal(frame,x,y);return [l.x,l.y];})));
   const c=T.sourceToLocal(frame,ext.centerX,ext.centerY),target=[c.x,c.y];
   const model=U.build({osm:parsed,toLocal,parcelRings:rings,centerMm:target,radiusM:ext.radiusM});
   const streets=U.streets(model,target),saved=U.fromProject(app.project);
   const keep=saved&&!saved.stale&&saved.access&&streets.find(x=>x.name===saved.access.streetName)?saved.access:null;
   const access=streets.length?U.access(model,keep?keep.streetName:streets[0].name,target,{reverse:!!keep?.reverse}):null;
   const orthoSrc=Geo.normalizeParcelSource(ortho.provenance,ortho.providerId),terrainSrc=Geo.normalizeParcelSource(terrain.provenance,terrain.providerId);
   S.sync(app.entryId,site());
   S.set('urban',null,{model,streets,target,access:access?{...access,source:'osm'}:null,radiusM:ext.radiusM,extent,
    source:U.osmSource({providerId:osm.providerId,sourceName:osm.source.sourceName,retrievedAt:osm.source.retrievedAt}),
    orthophoto:{blob:ortho.orthophoto.imageBlob,extent:ortho.orthophoto.extent,widthPx:ortho.orthophoto.widthPx,heightPx:ortho.orthophoto.heightPx,source:orthoSrc},
    terrain:{grid:terrain.terrain,source:terrainSrc,productName:terrainSrc.sourceName,resolutionM:5},
    timing:{prepareMs:Math.round(performance.now()-t0),osmBytes:osm.text.length,orthoBytes:ortho.orthophoto.imageBlob.size,terrainSamples:terrain.terrain.cols*terrain.terrain.rows}});
   persist();
   note=access?'':t('No hay calles con nombre a menos de 90 m: la película usará el acercamiento aéreo de siempre.','No named street within 90 m: the film will use the usual aerial approach.','90 米内没有命名街道。');
  }catch(e){if(!signal.aborted){error=message(e);note='';}}
  finally{if(controller?.signal===signal){controller=null;busy=false;}render();}
 }
 function persist(){
  const a=S.get('urban'),s=site();if(!a||!s?.parcel)return;
  const ext=U.toExtension({parcel:s.parcel,radiusM:a.radiusM,extent:a.extent,sources:{osm:a.source,orthophoto:a.orthophoto.source,terrain:a.terrain.source},counts:a.model.counts,access:a.access});
  // createdContainer: el entorno creó `extensions`; al quitarlo, el proyecto vuelve a quedar exactamente como estaba.
  const r=app.applyExtension(p=>{const had=p.extensions&&typeof p.extensions==='object',created=!had||p.extensions[U.KEY]?.createdContainer===true;p.extensions={...(had?p.extensions:{}),[U.KEY]:created?{...ext,createdContainer:true}:ext};return {ok:true,project:p};});
  if(!r?.ok)error=t('El entorno está cargado en esta sesión, pero no se pudo guardar la calle de acceso en el proyecto.','The context is loaded in this session, but the access street could not be saved in the project.','无法保存入口街道。');
 }
 function choose(name,reverse){
  const a=S.get('urban');if(!a||busy)return;
  const access=U.access(a.model,name,a.target,{reverse});if(!access)return;
  const {snapshot,parcel,url,...value}=a;S.set('urban',null,{...value,access:{...access,source:'osm'}});persist();render();
 }
 function removeAll(){
  S.clear('urban');
  if(app.project?.extensions?.[U.KEY])app.applyExtension(p=>{const e={...(p.extensions||{})},created=e[U.KEY]?.createdContainer===true;delete e[U.KEY];if(created&&!Object.keys(e).length)delete p.extensions;else p.extensions=e;return {ok:true,project:p};});
  error='';note=t('Entorno urbano quitado. La película usará el fondo de siempre.','Urban context removed. The film will use the usual background.','已移除城市环境。');render();
 }
 /** Para Entregar › Películas: entorno listo para exportar (o null) y explicación de lo que falta. */
 function state(){
  const s=site(),a=S.get('urban'),saved=U.fromProject(app.project);
  if(!s?.parcel)return {ready:false,reason:'parcel'};
  if(!a)return {ready:false,reason:saved&&!saved.stale?'not-loaded':'absent',saved};
  return {ready:true,asset:a,access:a.access,counts:a.model.counts};
 }
 function render(){
  if(!mount())return;
  const s=site(),a=S.get('urban'),saved=U.fromProject(app.project),{title,intro,caution,radiusText,radius,load,importBtn,remove,status,meta,streetText,street,reverse,summary,preview,legend,streetLabelEl}=ui;
  title.textContent=t('Calles y edificios vecinos','Streets and neighbouring buildings','街道与周边建筑');
  intro.textContent=t('Para «Desde el paisaje» (Entregar › Películas): la calle de acceso, los edificios vecinos y una ortofoto y un terreno de mayor radio, para que el cliente reconozca la calle y la entrada.','For «From the landscape» (Deliver › Films): the access street, neighbouring buildings and a wider orthophoto and terrain, so the client recognises the street and the entrance.','用于“从景观开始”影片。');
  caution.textContent=t('Datos de OpenStreetMap (ODbL): volúmenes orientativos; las alturas sin etiqueta se estiman y se declaran. No sitúa ni modifica la vivienda.','OpenStreetMap data (ODbL): indicative volumes; untagged heights are estimated and declared. It does not position or change the home.','OpenStreetMap 数据，仅供参考。');
  radiusText.textContent=t('Radio alrededor de la parcela','Radius around the parcel','地块周边半径');
  load.textContent=a?t('Volver a cargar','Reload','重新加载'):t('Cargar entorno urbano','Load urban context','加载城市环境');
  importBtn.textContent=t('Usar archivo OSM…','Use OSM file…','使用 OSM 文件…');remove.textContent=t('Quitar entorno','Remove context','移除环境');
  load.disabled=importBtn.disabled=!s?.parcel||busy;remove.disabled=busy||!(a||saved);radius.disabled=busy;
  if(a)radius.value=String(a.radiusM);
  status.textContent=!s?.parcel?t('Añade primero una parcela territorial.','Add a territorial parcel first.','请先添加地块。'):busy?note:error||note||(a?t('Entorno cargado en esta sesión.','Context loaded in this session.','本次会话已加载。'):saved?.stale?t('El entorno guardado era de otra parcela; vuelve a cargarlo.','The saved context belonged to another parcel; load it again.','已保存的环境属于其他地块。'):saved?t('Entorno configurado','Context configured','已配置')+(saved.access?' ('+t('acceso por ','access from ','入口：')+streetLabel(saved.access.streetName)+')':'')+t('; datos no cargados en esta sesión. Vuelve a cargarlo para la película.','; data not loaded in this session. Load it again for the film.','；本次会话未加载数据。'):t('Entorno urbano no cargado.','Urban context not loaded.','未加载城市环境。'));
  status.dataset.state=error?'error':busy?'busy':a?'ready':saved?(saved.stale?'stale':'configured'):'absent';
  meta.replaceChildren();street.replaceChildren();preview.replaceChildren();
  const show=!!a;streetLabelEl.hidden=reverse.hidden=summary.hidden=preview.hidden=legend.hidden=meta.hidden=!show;
  if(!a)return;
  const c=a.model.counts,line=(k,v)=>{el('dt',meta,k);el('dd',meta,v);};
  line(t('Edificios vecinos','Neighbouring buildings','周边建筑'),c.buildings+' · '+t('altura etiquetada ','tagged height ','标注高度 ')+c.heightTagged+' · '+t('por plantas ','from levels ','按楼层 ')+c.heightFromLevels+' · '+t('estimada por tipo ','estimated by type ','按类型估算 ')+c.heightByType);
  line(t('Calles','Streets','街道'),c.roads+' · '+t('con nombre ','named ','有名称 ')+c.namedRoads+(c.barriers?' · '+t('muros y vallas ','walls and fences ','围墙 ')+c.barriers:''));
  if(c.excludedOnParcel)line(t('Retirados de la parcela','Removed from the parcel','已从地块移除'),String(c.excludedOnParcel)+t(' (la ocupa el proyecto)',' (the project occupies it)','（由项目占用）'));
  line(t('Radio','Radius','半径'),a.radiusM+' m · '+t('ortofoto ','orthophoto ','正射影像 ')+a.orthophoto.widthPx+'×'+a.orthophoto.heightPx+' px · '+t('terreno ','terrain ','地形 ')+a.terrain.grid.cols+'×'+a.terrain.grid.rows);
  line(t('Atribución','Attribution','署名'),[credit(a.source.attribution),a.orthophoto.source.attribution,a.terrain.source.attribution].filter(Boolean).join(' · '));
  streetText.textContent=t('Calle de acceso','Access street','入口街道');
  if(a.streets.length){for(const x of a.streets){const o=el('option',street,streetLabel(x.name)+' · '+num(x.distanceM)+' m');o.value=x.name;}street.value=a.access?.streetName||a.streets[0].name;}
  else{const o=el('option',street,t('Sin calles con nombre cerca','No named streets nearby','附近没有命名街道'));o.value='';}
  street.disabled=busy||!a.streets.length;
  reverse.textContent=t('Llegar desde el otro extremo','Arrive from the other end','从另一端到达');reverse.disabled=busy||!a.access;reverse.setAttribute('aria-pressed',String(!!a.access?.reverse));
  summary.textContent=a.access?t('Acceso por ','Access from ','入口：')+streetLabel(a.access.streetName)+' · '+t('recorrido de llegada ','arrival route ','到达路线 ')+num(a.access.lengthM)+' m · '+t('a ','','距离 ')+num(a.access.distanceM)+t(' m de la parcela',' m from the parcel',' 米')+(a.access.short?' · '+t('tramo corto: la llegada será breve','short stretch: a brief arrival','路段较短'):''):t('Sin calle de acceso: la película usará el acercamiento aéreo de siempre.','No access street: the film will use the usual aerial approach.','无入口街道。');
  drawPreview(a,s);
  legend.textContent=t('Vista cenital, norte arriba: ortofoto, edificios vecinos (contorno rojo), calles (amarillo), recorrido de llegada (verde) y parcela (blanco).','Top view, north up: orthophoto, neighbouring buildings (red outline), streets (yellow), arrival route (green) and parcel (white).','俯视图，北朝上。');
 }
 function drawPreview(a,s){
  const NS='http://www.w3.org/2000/svg',e=a.extent,f=s.parcel.frame,x0=(e.minX-f.originX)*1000,y0=(f.originY-e.maxY)*1000,w=(e.maxX-e.minX)*1000,h=(e.maxY-e.minY)*1000;
  // Ventana: la parcela y el recorrido de llegada con margen (mín. 120 m), dentro de la extensión cargada; así se leen la calle y el acceso.
  const focus=(a.access?.pathMm||[]).concat([a.target]),fx=focus.map(p=>p[0]),fy=focus.map(p=>p[1]),half=Math.min(w/2,h/2,Math.max(60000,(Math.max(...fx)-Math.min(...fx))/2+25000,(Math.max(...fy)-Math.min(...fy))/2+25000));
  // El recuadro sigue la proporción del panel (apaisado en escritorio): se amplía el lado largo dentro de lo cargado, sin bandas vacías.
  const box=ui.preview.getBoundingClientRect(),ratio=box.width>0&&box.height>0?box.width/box.height:1,hx=Math.min(w/2,half*Math.max(1,ratio)),hy=Math.min(h/2,half*Math.max(1,1/ratio));
  const cx=Math.min(x0+w-hx,Math.max(x0+hx,(Math.max(...fx)+Math.min(...fx))/2)),cy=Math.min(y0+h-hy,Math.max(y0+hy,(Math.max(...fy)+Math.min(...fy))/2));
  const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox',`${cx-hx} ${cy-hy} ${2*hx} ${2*hy}`);svg.setAttribute('preserveAspectRatio','xMidYMid slice');svg.setAttribute('role','img');
  svg.setAttribute('aria-label',t('Entorno urbano y recorrido de llegada, norte arriba','Urban context and arrival route, north up','城市环境与到达路线，北朝上'));
  const node=(tag,attrs)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));svg.append(n);return n;};
  const pts=list=>list.map(p=>p.join(',')).join(' ');
  const clip=node('clipPath',{id:'territoryUrbanClip'});const rc=document.createElementNS(NS,'rect');for(const [k,v] of Object.entries({x:x0,y:y0,width:w,height:h}))rc.setAttribute(k,v);clip.append(rc);
  const g=node('g',{'clip-path':'url(#territoryUrbanClip)'}),add=(tag,attrs)=>{const n=node(tag,attrs);g.append(n);return n;};
  if(a.url)add('image',{href:a.url,x:x0,y:y0,width:w,height:h,preserveAspectRatio:'none'});
  for(const r of a.model.roads)add('polyline',{points:pts(r.points),fill:'none',stroke:'#ffd21a','stroke-opacity':.55,'stroke-width':Math.max(1500,r.widthM*1000),'stroke-linecap':'round','stroke-linejoin':'round'});
  for(const b of a.model.buildings)add('polygon',{points:pts(b.ring),fill:'#ffffff','fill-opacity':.35,stroke:'#d02020','stroke-width':half/250});
  for(const p of s.parcel.sourceGeometry.polygons)for(const r of p.rings)node('polygon',{points:pts(r.map(([x,y])=>{const l=T.sourceToLocal(f,x,y);return [l.x,l.y];})),fill:'#ffffff','fill-opacity':.25,stroke:'#ffffff','stroke-width':half/120});
  if(a.access){add('polyline',{points:pts(a.access.pathMm),fill:'none',stroke:'#11a36a','stroke-width':half/45,'stroke-linecap':'round'});const [px,py]=a.access.streetPointMm;add('circle',{cx:px,cy:py,r:half/30,fill:'#11a36a',stroke:'#fff','stroke-width':half/200});}
  ui.preview.append(svg);
 }
 S.subscribe?.(()=>{if(section?.isConnected&&document.getElementById('territoryDialog')?.open&&!busy)render();});
 document.getElementById('territoryDialog')?.addEventListener('close',()=>{controller?.abort();controller=null;busy=false;});
 window.FloorPlanUrbanContextUI=Object.freeze({render,state,mount,streetLabel});
})();
