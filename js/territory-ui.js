/* 8C-B: neutral, read-only parcel context. File input never leaves this browser. */
(function(){
 'use strict';
 const app=window.FloorPlanApp,Geo=window.FloorPlanGeoProvider,Parcel=window.FloorPlanParcelCore,Adapter=window.FloorPlanParcelSiteAdapter,Ortho=window.FloorPlanOrthophotoCore,OrthoAdapter=window.FloorPlanOrthophotoSiteAdapter,Terrain=window.FloorPlanTerrainCore,TerrainAdapter=window.FloorPlanTerrainSiteAdapter;
 const registry=Geo.createDefaultRegistry();
 const t=(es,en,zh)=>({es,en,zh})[LANG]||es;
 // Descripciones que los proveedores redactan en español. Los nombres oficiales (organismos, productos, licencias) no se traducen.
 const PLAIN={'consulta por referencia catastral':'search by cadastral reference','servicio de visualización':'viewing service','primera cobertura':'first coverage',
  'Uso propio permitido; difusión de información original sin transformación no autorizada.':'Own use permitted; distribution of the original information without transformation is not authorised.'};
 const shown=text=>typeof LANG==='string'&&LANG!=='es'?Object.entries(PLAIN).reduce((s,[es,en])=>s.split(es).join(en),String(text??'')):text;
 const el=(tag,parent,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;parent?.append(node);return node;};
 let territoryStylesLoaded=false;
 function ensureTerritoryStyles(){
  if(territoryStylesLoaded||document.querySelector('link[data-territory-styles]')){territoryStylesLoaded=true;return;}
  const link=el('link',document.head);link.rel='stylesheet';link.href='css/territory.css';link.dataset.territoryStyles='';territoryStylesLoaded=true;
 }
 const entry=el('button');entry.id='territoryOpen';entry.type='button';entry.className='btn';document.querySelector('#solarOpen').before(entry);
 const dialog=el('dialog',document.body);dialog.id='territoryDialog';dialog.className='territory-dialog';dialog.setAttribute('aria-labelledby','territoryTitle');
 const header=el('div',dialog),title=el('h2',header),close=el('button',header);header.className='territory-header';title.id='territoryTitle';close.type='button';close.className='btn';close.id='territoryClose';
 const body=el('div',dialog);body.className='territory-body';
 const intro=el('p',body),providerRow=el('div',body),providerLabel=el('span',providerRow),providerChoice=el('select',providerRow);
 providerRow.className='territory-provider';providerChoice.id='territoryProvider';
 const documentSection=el('section',body),fileLabel=el('label',documentSection),file=el('input',fileLabel),selectLabel=el('label',documentSection),selectRef=el('input',selectLabel),importButton=el('button',documentSection);
 documentSection.id='territoryDocument';file.id='territoryFile';file.type='file';file.accept='.gml,.xml,application/xml,text/xml';selectRef.id='territorySelectReference';selectRef.type='text';selectRef.maxLength=32;importButton.id='territoryImport';importButton.type='button';importButton.className='btn';
 const referenceSection=el('section',body),lookupLabel=el('label',referenceSection),lookup=el('input',lookupLabel),lookupButton=el('button',referenceSection);
 referenceSection.id='territoryReference';lookup.id='territoryLookupReference';lookup.type='text';lookup.maxLength=32;lookupButton.id='territoryLookup';lookupButton.type='button';lookupButton.className='btn';
 const status=el('p',body);status.id='territoryStatus';status.setAttribute('role','status');
 const card=el('section',body),cardTitle=el('h3',card),metadata=el('dl',card),preview=el('div',card),caution=el('p',card);
 card.id='territoryCard';preview.id='territoryPreview';preview.className='territory-preview';caution.className='territory-caution';
 const mapPanel=el('div',body),mapToggle=el('button',mapPanel),mapContent=el('div',mapPanel),mapTools=el('div',mapContent);
 const mapLabel=el('label',mapTools),mapChoice=el('select',mapLabel),mapConfirm=el('button',mapTools),mapIn=el('button',mapTools),mapOut=el('button',mapTools),mapReset=el('button',mapTools),mapTilt=el('button',mapTools),mapBase=el('button',mapTools);
 const mapCanvas=el('div',mapContent),mapStatus=el('p',mapContent),mapAttribution=el('a',mapContent,'© Instituto Geográfico Nacional');
 mapAttribution.href='https://www.ign.es/';mapAttribution.target='_blank';mapAttribution.rel='noopener noreferrer';mapAttribution.hidden=true;
 mapBase.id='territoryMapBasemap';mapBase.setAttribute('aria-pressed','false');
 mapPanel.className='territory-map-panel';mapTools.className='territory-map-tools';mapCanvas.className='territory-map';
 mapToggle.id='territoryMapToggle';mapContent.id='territoryMapContent';mapChoice.id='territoryMapChoice';mapConfirm.id='territoryMapConfirm';
 mapToggle.setAttribute('aria-controls',mapContent.id);mapToggle.setAttribute('aria-expanded','false');mapContent.hidden=true;
 mapStatus.setAttribute('role','status');mapTilt.setAttribute('aria-pressed','false');
 for(const button of [mapToggle,mapConfirm,mapIn,mapOut,mapReset,mapTilt,mapBase]){button.type='button';button.className='btn';}
 let mapView=null,mapRequest=null,mapDocument=null;
 function closeMap(){
  mapRequest?.abort();mapRequest=null;mapView=null;mapDocument=null;
  mapContent.hidden=true;mapToggle.setAttribute('aria-expanded','false');mapTilt.setAttribute('aria-pressed','false');
  mapCanvas.replaceChildren();mapBase.setAttribute('aria-pressed','false');mapAttribution.hidden=true;
 }
 function renderMapLabels(){
  mapToggle.textContent=mapContent.hidden?t('Ver mapa de parcelas','Open parcel map','打开地块地图'):t('Cerrar mapa','Close map','关闭地图');
  mapCanvas.setAttribute('aria-label',t('Mapa de parcelas','Parcel map','地块地图'));
  mapChoice.setAttribute('aria-label',t('Referencia de parcela','Parcel reference','地块参考号'));
  mapConfirm.textContent=t('Preparar parcela','Review parcel','审核地块');
  mapIn.textContent='+';mapIn.setAttribute('aria-label',t('Acercar mapa','Zoom in','放大地图'));
  mapOut.textContent='−';mapOut.setAttribute('aria-label',t('Alejar mapa','Zoom out','缩小地图'));
  mapReset.textContent=t('Encuadrar','Fit parcels','适应地块');
  mapBase.textContent=t('Mapa base IGN','IGN basemap','IGN 底图');
  mapTilt.textContent=t('Vista inclinada','Tilted view','倾斜视图');
  mapPanel.hidden=!(pending||site()?.parcel||(!documentSection.hidden&&file.files[0]));
 }
 mapToggle.onclick=async()=>{
  if(!mapContent.hidden){closeMap();renderMapLabels();return;}
  const request=mapRequest=new AbortController(),entryId=app.entryId;
  mapContent.hidden=false;mapToggle.setAttribute('aria-expanded','true');renderMapLabels();
  mapConfirm.hidden=true;mapTools.hidden=true;mapCanvas.hidden=false;mapChoice.replaceChildren();
  mapStatus.textContent=t('Preparando mapa…','Preparing map…','正在准备地图…');
  try{
   const input=!documentSection.hidden&&file.files[0];
   if(input?.size>Parcel.LIMITS.documentBytes)throw Error(message({reason:'invalid-parcel-input'}));
   const text=input?await input.text():null;
   if(request.signal.aborted||entryId!==app.entryId||!dialog.open)return;
   const parcels=text?window.FloorPlanCatastroParcel.listDocumentParcels(text):[pending||site().parcel];
   mapDocument=text;
   for(const parcel of parcels){const option=el('option',mapChoice,parcel.reference);option.value=parcel.reference;}
   if(selectRef.value&&parcels.some(p=>p.reference===selectRef.value))mapChoice.value=selectRef.value;
   const map=await import('./territory-map-adapter.mjs');
   mapView=await map.openParcelMap(mapCanvas,parcels,{signal:request.signal,initialReference:mapChoice.value,onPick:reference=>{mapChoice.value=reference;mapView?.select(reference);},
    onBasemapError:()=>{mapStatus.textContent=t('El IGN no ha respondido. La parcela sigue disponible.','IGN did not respond. The parcel remains available.','IGN 未响应，仍可查看地块。');}});
   if(request.signal.aborted||entryId!==app.entryId||!dialog.open){request.abort();return;}
   mapTools.hidden=false;mapConfirm.hidden=!mapDocument;
   mapStatus.textContent=t('Geometría de la fuente, sin mapa base.','Source geometry, without a basemap.','来源几何，无底图。');
  }catch(error){
   if(request.signal.aborted)return;
   mapCanvas.hidden=true;mapTools.hidden=!mapChoice.options.length;mapConfirm.hidden=!mapDocument;
   mapStatus.textContent=mapChoice.options.length?t('Mapa no disponible. Puedes elegir la referencia en la lista.','Map unavailable. Select the reference from the list.','地图不可用，请从列表选择参考号。'):
    message({reason:error.reason||'invalid-source-document'});
  }
 };
 mapBase.onclick=()=>{
  const active=mapBase.getAttribute('aria-pressed')!=='true';
  if(!mapView?.basemap(active))return;
  mapBase.setAttribute('aria-pressed',String(active));mapAttribution.hidden=!active;
  mapStatus.textContent=active?t('Mapa base del IGN y geometría de la fuente.','IGN basemap and source geometry.','IGN 底图与来源几何。'):t('Geometría de la fuente, sin mapa base.','Source geometry, without a basemap.','来源几何，无底图。');
 };
 mapChoice.onchange=()=>mapView?.select(mapChoice.value);
 mapIn.onclick=()=>mapView?.zoom(1);mapOut.onclick=()=>mapView?.zoom(-1);
 mapReset.onclick=()=>{mapTilt.setAttribute('aria-pressed','false');mapView?.reset();};
 mapTilt.onclick=()=>{const next=mapTilt.getAttribute('aria-pressed')!=='true';mapView?.tilt(next);if(mapView)mapTilt.setAttribute('aria-pressed',String(next));};
 mapConfirm.onclick=()=>{
  if(!mapDocument||!mapChoice.value||busy)return;
  const input={mode:'document',text:mapDocument,reference:mapChoice.value};
  selectRef.value=mapChoice.value;
  closeMap();renderMapLabels();importButton.focus();void run(input);
 };
 file.addEventListener('change',()=>{closeMap();renderMapLabels();});
 const surroundings=el('section',body),surroundingsTitle=el('h3',surroundings),surroundingsInfo=el('p',surroundings),surroundingsLinks=el('div',surroundings),queryHost=el('div',surroundings);
 surroundings.id='territorySurroundings';surroundings.className='territory-orthophoto';
 surroundingsLinks.className='territory-orthophoto-actions';
 let focusedParcel=null,contextSequence=0,disposeContextQuery=null;
 function clearContextQuery(){disposeContextQuery?.();disposeContextQuery=null;queryHost.replaceChildren();}
 function renderSurroundings(){
  const saved=site()?.parcel;
  surroundingsTitle.textContent=t('Entorno y accesos','Surroundings and access','周边与交通');
  surroundingsInfo.textContent=saved?t('Consulta servicios cercanos, cómo llegar y la vista de calle en Google Maps. Los enlaces abren en otra pestaña.','Check nearby services, directions and street view on Google Maps. Links open in a new tab.','在 Google 地图中查看周边服务、路线和街景。链接在新标签页中打开。'):t('Guarda una parcela para consultar su entorno.','Save a parcel to explore its surroundings.','保存地块后可查看周边。');
  const key=saved?[saved.reference,saved.sourceCrs,saved.frame.originX,saved.frame.originY,LANG].join('|'):null;
  if(focusedParcel===key){for(const link of surroundingsLinks.children)labelSurroundings(link);return;}
  focusedParcel=key;
  const sequence=++contextSequence;
  surroundingsLinks.replaceChildren();clearContextQuery();
  if(!saved)return;
  Promise.all([import('./territory-map-adapter.mjs'), import('./territory-context-links.mjs'),import('./territory-context-query.mjs')]).then(async ([adapter,links,queries])=>{
   const projection=await adapter.loadProjection();
   if(sequence!==contextSequence)return;
   // Preparado con el diálogo cerrado (al abrir un proyecto): no se dibuja, pero se vuelve a preparar cuando la persona lo abra.
   if(!dialog.open){focusedParcel=null;return;}
   const {originX,originY}=saved.frame;
   const point=adapter.parcelPoint(saved.sourceCrs,[originX,originY],projection);
   for(const [kind,href] of Object.entries(links.googleContextLinks(point))){
    const link=el('a',surroundingsLinks);
    link.href=href;link.target='_blank';link.rel='noopener noreferrer';link.className='btn';
    link.dataset.contextLink=kind;labelSurroundings(link);
   }
   disposeContextQuery=queries.mountContextQueries(queryHost,point,LANG);
  }).catch(()=>{
   if(sequence!==contextSequence||!dialog.open)return;
   surroundingsInfo.textContent=t('No se pudo preparar la ubicación de la parcela.','Could not prepare the parcel location.','无法准备地块位置。');
  });
 }
 function labelSurroundings(link){
  link.textContent={
   map:t('Explorar entorno','Explore surroundings','探索周边'),
   directions:t('Cómo llegar','Directions','路线'),
   street:t('Ver calle','Street view','查看街景')
  }[link.dataset.contextLink];
 }
 const orthoSection=el('section',body),orthoTitle=el('h3',orthoSection),orthoIntro=el('p',orthoSection),orthoProviderRow=el('div',orthoSection),orthoProviderLabel=el('span',orthoProviderRow),orthoProviderChoice=el('select',orthoProviderRow),orthoStatus=el('p',orthoSection),orthoMetadata=el('dl',orthoSection),orthoControls=el('div',orthoSection),orthoLoad=el('button',orthoControls),orthoSave=el('button',orthoControls),orthoRemove=el('button',orthoControls);
 orthoSection.id='territoryOrthophoto';orthoSection.className='territory-orthophoto';orthoProviderRow.className='territory-orthophoto-provider';orthoProviderChoice.id='territoryOrthophotoProvider';orthoStatus.id='territoryOrthophotoStatus';orthoStatus.setAttribute('role','status');orthoMetadata.id='territoryOrthophotoMetadata';orthoControls.className='territory-orthophoto-actions';orthoLoad.id='territoryOrthophotoLoad';orthoSave.id='territoryOrthophotoSave';orthoRemove.id='territoryOrthophotoRemove';for(const button of [orthoLoad,orthoSave,orthoRemove]){button.type='button';button.className='btn';}
 const terrainSection=el('section',body),terrainTitle=el('h3',terrainSection),terrainIntro=el('p',terrainSection),terrainProviderRow=el('div',terrainSection),terrainProviderLabel=el('span',terrainProviderRow),terrainProviderChoice=el('select',terrainProviderRow),terrainStatus=el('p',terrainSection),terrainMetadata=el('dl',terrainSection),terrainControls=el('div',terrainSection),terrainLoad=el('button',terrainControls),terrainSave=el('button',terrainControls),terrainRemove=el('button',terrainControls);
 terrainSection.id='territoryTerrain';terrainSection.className='territory-orthophoto';terrainProviderRow.className='territory-orthophoto-provider';terrainProviderChoice.id='territoryTerrainProvider';terrainStatus.id='territoryTerrainStatus';terrainStatus.setAttribute('role','status');terrainMetadata.id='territoryTerrainMetadata';terrainControls.className='territory-orthophoto-actions';terrainLoad.id='territoryTerrainLoad';terrainSave.id='territoryTerrainSave';terrainRemove.id='territoryTerrainRemove';for(const button of [terrainLoad,terrainSave,terrainRemove]){button.type='button';button.className='btn';}
 const actions=el('div',dialog),save=el('button',actions),remove=el('button',actions);actions.className='territory-actions';save.id='territorySave';remove.id='territoryRemove';save.type=remove.type='button';save.className='btn primary';remove.className='btn';
 let parcelRequest=null;
 let pending=null,owner=null,busy=false,returnFocus=null,loaded=null,pendingOrtho=null,orthoBusy=false,orthoError='',orthoController=null,loadedTerrain=null,pendingTerrain=null,terrainBusy=false,terrainError='',terrainController=null;
 const providers=()=>registry.list({capability:'parcel'});
 const orthoProviders=()=>registry.list({capability:'orthophoto'});
 const terrainProviders=()=>registry.list({capability:'terrain'});
 const site=()=>app.levelContext?window.FloorPlanBuildingUI.site:app.project.site;
 function releaseRaster(){if(loaded?.url)URL.revokeObjectURL(loaded.url);loaded=null;}
 function orthoDescriptor(){const current=site()?.orthophoto;const list=orthoProviders();const id=current?.source?.providerId||(list.length===1?list[0].providerId:orthoProviderChoice.value);return registry.inspect(id);}
 function terrainDescriptor(){const current=site()?.terrain;const list=terrainProviders();const id=current?.source?.providerId||(list.length===1?list[0].providerId:terrainProviderChoice.value);return registry.inspect(id);}
 function descriptor(){
  const list=providers();
  const id=list.length===1?list[0].providerId:providerChoice.value;
  return registry.inspect(id);
 }
 function line(label,value){const dt=el('dt',metadata,label),dd=el('dd',metadata,shown(String(value)));return [dt,dd];}
 function orthoLine(label,value){el('dt',orthoMetadata,label);el('dd',orthoMetadata,shown(String(value)));}
 function terrainLine(label,value){el('dt',terrainMetadata,label);el('dd',terrainMetadata,shown(String(value)));}
 function renderPreview(parcel){
  preview.replaceChildren();
  if(loaded&&(loaded.orthophoto.sourceCrs!==parcel.sourceCrs||!['minX','minY','maxX','maxY'].every(key=>loaded.orthophoto.extent[key]===Ortho.extentFromParcel(parcel)[key])))releaseRaster();
  const raster=loaded?.orthophoto,local=raster?null:Parcel.toLocalGeometry(parcel),polygons=raster?parcel.sourceGeometry.polygons:local.polygons,points=polygons.flatMap(p=>p.rings.flat());
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const pad=raster?0:Math.max(maxX-minX,maxY-minY)*.07||1000,svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox',raster?`0 0 ${raster.widthPx} ${raster.heightPx}`:`${minX-pad} ${minY-pad} ${maxX-minX+2*pad} ${maxY-minY+2*pad}`);
  svg.setAttribute('role','img');svg.setAttribute('aria-label',t('Geometría fuente de la parcela, norte arriba','Source parcel geometry, north up','地块源几何，北朝上'));
  if(raster){const image=document.createElementNS('http://www.w3.org/2000/svg','image');image.setAttribute('href',loaded.url);image.setAttribute('x','0');image.setAttribute('y','0');image.setAttribute('width',String(raster.widthPx));image.setAttribute('height',String(raster.heightPx));image.setAttribute('preserveAspectRatio','none');image.id='territoryOrthophotoRaster';svg.append(image);}
  if(loadedTerrain&&loadedTerrain.terrain.sourceCrs===parcel.sourceCrs&&['minX','minY','maxX','maxY'].every(k=>loadedTerrain.terrain.requestedExtent[k]===Terrain.extentFromParcel(parcel)[k])){const surface=Terrain.deriveSurface(loadedTerrain.terrain,parcel.frame),valid=surface.vertices.map(v=>v.elevationM).filter(v=>v!==null),low=valid.reduce((a,b)=>Math.min(a,b),Infinity),high=valid.reduce((a,b)=>Math.max(a,b),-Infinity);for(const tri of surface.triangles){const nodes=tri.map(i=>surface.vertices[i]),shape=document.createElementNS('http://www.w3.org/2000/svg','path'),coords=nodes.map(v=>raster?Ortho.sourceToPixel([v.sourceX,v.sourceY],raster):[v.xMm,v.yMm]),avg=nodes.reduce((n,v)=>n+v.elevationM,0)/3,shade=high===low?.5:(avg-low)/(high-low);shape.setAttribute('d','M '+coords.map(p=>p.join(' ')).join(' L ')+' Z');shape.setAttribute('fill',`hsl(${215-175*shade} 65% 48%)`);shape.setAttribute('fill-opacity',raster?'.55':'.75');shape.classList.add('territory-terrain-triangle');svg.append(shape);}}
  for(const polygon of polygons){
   const shape=document.createElementNS('http://www.w3.org/2000/svg','path');
   shape.setAttribute('d',polygon.rings.map(r=>'M '+r.map(point=>{const [x,y]=raster?Ortho.sourceToPixel(point,raster):point;return x+' '+y;}).join(' L ')+' Z').join(' '));
   shape.setAttribute('fill-rule','evenodd');shape.setAttribute('class',raster?'territory-shape territory-shape-overlay':'territory-shape');svg.append(shape);
  }
  preview.append(svg);
 }
 function render(){
  if(owner&&owner!==app.entryId){closeMap();releaseRaster();pendingOrtho=null;orthoError='';loadedTerrain=null;pendingTerrain=null;terrainError='';owner=app.entryId;}
  const current=pending||site()?.parcel,selected=descriptor(),list=providers();
  entry.textContent=t('Contexto territorial','Territorial context','地理背景');title.textContent=entry.textContent;close.textContent=t('Cerrar','Close','关闭');
  intro.textContent=t('Parcela fuente para contexto. No posiciona ni modifica la vivienda.','Source parcel for context. It does not position or change the home.','地块仅作背景，不定位或修改住宅。');
  providerLabel.textContent=t('Fuente','Source','来源');
  providerChoice.replaceChildren();
  if(list.length>1){for(const d of list){const option=el('option',providerChoice,shown(d.label));option.value=d.providerId;}if(selected)providerChoice.value=selected.providerId;}
  else providerLabel.textContent+=list[0]?' · '+shown(list[0].label):' · '+t('No disponible','Unavailable','不可用');
  providerChoice.hidden=list.length<=1;
  const modes=selected?.parcelInputModes||[];
  documentSection.hidden=!modes.includes('document');referenceSection.hidden=!modes.includes('reference');
  renderMapLabels();renderSurroundings();
  fileLabel.firstChild?.nodeType===3?fileLabel.firstChild.textContent=t('Documento GML/XML de parcela','Parcel GML/XML document','地块 GML/XML 文件'):fileLabel.prepend(document.createTextNode(t('Documento GML/XML de parcela','Parcel GML/XML document','地块 GML/XML 文件')));
  selectLabel.firstChild?.nodeType===3?selectLabel.firstChild.textContent=t('Referencia opcional si hay varias parcelas','Optional reference if there are several parcels','多个地块时可填参考号'):selectLabel.prepend(document.createTextNode(t('Referencia opcional si hay varias parcelas','Optional reference if there are several parcels','多个地块时可填参考号')));
  lookupLabel.firstChild?.nodeType===3?lookupLabel.firstChild.textContent=t('Referencia de parcela','Parcel reference','地块参考号'):lookupLabel.prepend(document.createTextNode(t('Referencia de parcela','Parcel reference','地块参考号')));
  importButton.textContent=t('Importar documento','Import document','导入文件');lookupButton.textContent=t('Cargar referencia','Load reference','加载参考号');
  card.hidden=!current;cardTitle.textContent=t('Parcela territorial fuente','Territorial source parcel','地理来源地块');
  metadata.replaceChildren();preview.replaceChildren();
  if(current){
   line(t('Referencia','Reference','参考号'),current.reference);line('CRS',current.sourceCrs);
   line(t('Fuente','Source','来源'),current.source.sourceName||current.source.providerId);
   if(current.source.retrievedAt)line(t('Recuperado','Retrieved','获取时间'),current.source.retrievedAt);
   if(current.source.attribution)line(t('Atribución','Attribution','署名'),current.source.attribution);
   if(current.source.license)line(t('Licencia','License','许可'),[current.source.license.name,current.source.license.status,current.source.license.note].filter(Boolean).join(' · '));
   renderPreview(current);
  }
  caution.textContent=t('Geometría catastral orientativa; no es lindero legal certificado ni posición del edificio. No difundas información original sin revisar la licencia de la fuente.','Indicative cadastral geometry; not a certified legal boundary or building position. Check source terms before sharing original data.','地籍几何仅供参考，不代表法定边界或建筑位置。分享原始数据前请核对来源条款。');
  const orthoCurrent=pendingOrtho||site()?.orthophoto,orthoList=orthoProviders(),orthoSelected=orthoDescriptor();
  orthoTitle.textContent=t('Ortofoto','Orthophoto','正射影像');orthoIntro.textContent=t('Contexto PNOA en el marco de la parcela. La imagen no se guarda en el proyecto ni sitúa la vivienda. Fecha de vuelo no disponible para esta solicitud.','PNOA context in the parcel frame. Image pixels are not saved or used to position the home. Flight date is unavailable for this request.','正射影像使用地块坐标系；图像像素不保存，也不定位住宅。此请求无航拍日期。');
  orthoProviderLabel.textContent=t('Fuente','Source','来源');orthoProviderChoice.replaceChildren();
  if(orthoList.length>1){for(const d of orthoList){const option=el('option',orthoProviderChoice,shown(d.label));option.value=d.providerId;}if(orthoSelected)orthoProviderChoice.value=orthoSelected.providerId;}
  else orthoProviderLabel.textContent+=' · '+(shown(orthoList[0]?.label)||t('No disponible','Unavailable','不可用'));
  orthoProviderChoice.hidden=orthoList.length<=1;
  orthoStatus.textContent=!site()?.parcel?t('Añade primero una parcela territorial.','Add a territorial parcel first.','请先添加地块。'):orthoBusy?t('Cargando ortofoto…','Loading orthophoto…','正在加载正射影像…'):orthoError||(!orthoSelected&&orthoCurrent)?orthoError||t('La fuente guardada no está disponible en esta sesión.','The saved source is unavailable in this session.','保存的来源在本次会话不可用。'):loaded?t('Disponible en esta sesión; guarda los metadatos si deseas conservar la configuración.','Available in this session; save metadata to retain the configuration.','本次会话可用；保存元数据以保留配置。'):orthoCurrent?t('Ortofoto configurada; imagen no cargada en esta sesión.','Orthophoto configured; image not loaded in this session.','已配置正射影像；本次会话未加载图像。'):t('Ortofoto no configurada.','Orthophoto not configured.','未配置正射影像。');
  orthoMetadata.replaceChildren();if(orthoCurrent){orthoLine('CRS',orthoCurrent.sourceCrs);orthoLine(t('Fuente','Source','来源'),orthoCurrent.source.sourceName||orthoCurrent.source.providerId);orthoLine(t('Recuperada','Retrieved','获取时间'),orthoCurrent.source.retrievedAt);orthoLine(t('Atribución','Attribution','署名'),orthoCurrent.source.attribution);orthoLine(t('Licencia','License','许可'),[orthoCurrent.source.license?.name,orthoCurrent.source.license?.status].filter(Boolean).join(' · '));if(orthoCurrent.source.license?.url){el('dt',orthoMetadata,t('Condiciones','Terms','条款'));const dd=el('dd',orthoMetadata),a=el('a',dd,t('Ver licencia','View license','查看许可'));a.href=orthoCurrent.source.license.url;a.target='_blank';a.rel='noopener noreferrer';}}
  orthoLoad.textContent=orthoCurrent?t('Cargar / actualizar ortofoto','Load / update orthophoto','加载／更新正射影像'):t('Cargar ortofoto','Load orthophoto','加载正射影像');orthoSave.textContent=t('Guardar configuración','Save configuration','保存配置');orthoRemove.textContent=t('Eliminar ortofoto','Remove orthophoto','删除正射影像');
  orthoLoad.disabled=!site()?.parcel||!orthoSelected||orthoBusy;orthoSave.disabled=!pendingOrtho||orthoBusy;orthoRemove.disabled=!site()?.orthophoto||orthoBusy;
  const terrainCurrent=pendingTerrain||site()?.terrain,terrainList=terrainProviders(),terrainSelected=terrainDescriptor();terrainTitle.textContent=t('Terreno / elevación','Terrain / elevation','地形／高程');terrainIntro.textContent=t('Cotas contextuales MDT05 primera cobertura; no es topografía certificada ni sitúa la vivienda.','Contextual MDT05 first-coverage elevations; not certified topography or building placement.','MDT05 首次覆盖高程仅供参考。');terrainProviderLabel.textContent=t('Fuente','Source','来源');terrainProviderChoice.replaceChildren();if(terrainList.length>1){for(const d of terrainList){const option=el('option',terrainProviderChoice,d.label);option.value=d.providerId;}if(terrainSelected)terrainProviderChoice.value=terrainSelected.providerId;}else terrainProviderLabel.textContent+=' · '+(terrainList[0]?.label||t('No disponible','Unavailable','不可用'));terrainProviderChoice.hidden=terrainList.length<=1;
  terrainStatus.textContent=!site()?.parcel?t('Añade primero una parcela territorial.','Add a territorial parcel first.','请先添加地块。'):terrainBusy?t('Cargando terreno…','Loading terrain…','正在加载地形…'):terrainError||(!terrainSelected&&terrainCurrent)?terrainError||t('La fuente guardada no está disponible en esta sesión.','The saved source is unavailable in this session.','保存的来源在本次会话不可用。'):loadedTerrain?t('Disponible en esta sesión.','Available in this session.','本次会话可用。'):terrainCurrent?t('Terreno configurado; datos no cargados en esta sesión.','Terrain configured; data not loaded in this session.','地形已配置；本次会话未加载数据。'):t('Terreno no configurado.','Terrain not configured.','未配置地形。');terrainMetadata.replaceChildren();if(terrainCurrent){terrainLine(t('Producto','Product','产品'),terrainCurrent.productName);terrainLine(t('Cobertura','Coverage','覆盖'),terrainCurrent.coverageId);terrainLine('CRS',terrainCurrent.sourceCrs);terrainLine(t('Resolución de malla','Grid resolution','网格分辨率'),terrainCurrent.resolutionM+' m');terrainLine(t('Referencia vertical','Vertical reference','垂直参考'),terrainCurrent.verticalReference);terrainLine(t('Recuperada','Retrieved','获取时间'),terrainCurrent.source.retrievedAt);terrainLine(t('Atribución','Attribution','署名'),terrainCurrent.source.attribution);terrainLine(t('Licencia','License','许可'),terrainCurrent.source.license?.name||terrainCurrent.source.license?.status);}if(loadedTerrain){const valid=loadedTerrain.terrain.values.filter(v=>v!==null);if(valid.length){terrainLine(t('Mínimo en sesión','Session minimum','最小值'),valid.reduce((a,b)=>Math.min(a,b),Infinity).toFixed(3)+' m');terrainLine(t('Máximo en sesión','Session maximum','最大值'),valid.reduce((a,b)=>Math.max(a,b),-Infinity).toFixed(3)+' m');}}
  terrainLoad.textContent=terrainCurrent?t('Cargar / actualizar terreno','Load / update terrain','加载／更新地形'):t('Cargar terreno','Load terrain','加载地形');terrainSave.textContent=t('Guardar configuración','Save configuration','保存配置');terrainRemove.textContent=t('Eliminar terreno','Remove terrain','删除地形');terrainLoad.disabled=!site()?.parcel||!terrainSelected||terrainBusy;terrainSave.disabled=!pendingTerrain||terrainBusy;terrainRemove.disabled=!site()?.terrain||terrainBusy;
  const saved=!pending&&!!site()?.parcel;
  save.textContent=saved?t('Parcela guardada','Parcel saved','地块已保存'):t('Guardar parcela','Save parcel','保存地块');
  save.classList.toggle('primary',!!pending&&!busy);remove.textContent=t('Eliminar parcela','Remove parcel','删除地块');
  save.disabled=!pending||busy;remove.disabled=!site()?.parcel||busy;importButton.disabled=lookupButton.disabled=busy;
  window.FloorPlanUrbanContextUI?.render?.();/* «Desde el paisaje»: calles y edificios vecinos (urban-context-ui.js) */
 }
 function message(result){return ({'multiple-parcels-require-selection':t('El GML contiene varias parcelas: indica una referencia.','The GML contains several parcels: enter a reference.','文件含多个地块，请输入参考号。'),'unsupported-source-crs':t('CRS de fuente no soportado.','Source CRS is not supported.','不支持来源坐标系。'),'invalid-source-geometry':t('La geometría de fuente no es válida.','Source geometry is invalid.','来源几何无效。'),'invalid-source-document':t('El GML no es válido o no contiene una parcela INSPIRE CP.','The GML is invalid or has no INSPIRE CP parcel.','GML 无效或缺少 INSPIRE CP 地块。'),
  // FT3D-8 M2 (S3): plain language for the official lookup by reference (no technical codes on screen).
  'parcel-not-found':t('El Catastro no tiene ninguna parcela con esa referencia (se han consultado todos los husos oficiales). Comprueba la referencia o abre el GML descargado de la Sede Electrónica del Catastro.','The Cadastre has no parcel with that reference. Check it or open the GML downloaded from the Cadastre.','地籍中没有该参考号的地块。'),
  'invalid-parcel-reference':t('La referencia catastral no es válida: debe tener 14 o 20 caracteres.','The cadastral reference is not valid: it must have 14 or 20 characters.','地籍参考号无效。'),
  'network-unavailable':t('No se ha podido consultar el Catastro ahora. Tu parcela guardada no cambia; inténtalo más tarde o abre el GML descargado de la Sede Electrónica del Catastro.','The Cadastre could not be reached. Your saved parcel is unchanged; try later or open the downloaded GML.','暂时无法连接地籍服务。'),
  cancelled:t('Consulta cancelada. No ha cambiado nada.','Lookup cancelled. Nothing changed.','已取消。')})[result.reason]||t('No se pudo incorporar la parcela: ','Could not load parcel: ','无法加载地块：')+result.reason;}
 async function run(input){
  const d=descriptor();if(!d){status.textContent=t('No hay fuente de parcela disponible.','No parcel source available.','没有可用的地块来源。');return;}
  const request=parcelRequest=new AbortController(),entryId=app.entryId;
  busy=true;status.textContent=t('Procesando documento…','Processing document…','正在处理文件…');render();
  try{const result=await registry.getParcel(d.providerId,input,{signal:request.signal});if(request.signal.aborted||entryId!==app.entryId||!dialog.open)return;if(result.status!=='available')throw Error(message(result));releaseRaster();pendingOrtho=null;loadedTerrain=null;pendingTerrain=null;pending=Adapter.toSiteParcel(result);status.textContent=t('Parcela preparada; guarda para incorporarla al proyecto.','Parcel ready; save to add it to the project.','地块已准备，保存后加入项目。');}
  catch(error){if(!request.signal.aborted&&entryId===app.entryId&&dialog.open){status.textContent=error.message;pending=null;}}
  finally{if(parcelRequest===request){parcelRequest=null;busy=false;if(dialog.open)render();}}
 }
 importButton.onclick=async()=>{const selected=file.files[0];if(!selected){status.textContent=t('Selecciona un GML/XML.','Select a GML/XML file.','请选择 GML/XML 文件。');return;}if(selected.size>Parcel.LIMITS.documentBytes){status.textContent=t('El documento supera el límite local de 2 MB.','Document exceeds the local 2 MB limit.','文件超过本地 2 MB 限制。');return;}await run({mode:'document',text:await selected.text(),...(selectRef.value.trim()?{reference:selectRef.value}:null)});};
 lookupButton.onclick=()=>run({mode:'reference',reference:lookup.value});
 save.onclick=()=>{if(!pending)return;try{const next={...site(),parcel:pending};delete next.orthophoto;delete next.terrain;delete next.buildingPlacement;app.setSite(next);closeMap();pending=null;releaseRaster();pendingOrtho=null;loadedTerrain=null;pendingTerrain=null;status.textContent=t('Parcela guardada.','Parcel saved.','地块已保存。');render();window.FloorPlanProfessionalUI?.refreshAnalyze?.();window.FloorPlanTerritoryPlacementUI?.render?.();/* M2: placement offered right away */}catch(error){status.textContent=error.message;}};
 remove.onclick=()=>{try{const next={...site()};delete next.parcel;delete next.orthophoto;delete next.terrain;delete next.buildingPlacement;app.setSite(Object.keys(next).length?next:undefined);closeMap();pending=null;releaseRaster();pendingOrtho=null;loadedTerrain=null;pendingTerrain=null;status.textContent=t('Parcela eliminada.','Parcel removed.','地块已删除。');render();window.FloorPlanProfessionalUI?.refreshAnalyze?.();}catch(error){status.textContent=error.message;}};
 async function runOrtho(){
  const parcel=site()?.parcel,d=orthoDescriptor();if(!parcel||!d)return;
  const controller=new AbortController();orthoController=controller;orthoBusy=true;orthoError='';render();
  try{
   const result=await registry.getOrthophoto(d.providerId,Ortho.requestFromParcel(parcel),{signal:controller.signal});
   if(controller.signal.aborted||owner!==app.entryId||!dialog.open)return;
   if(result.status!=='available')throw Error(result.reason);
   const metadata=OrthoAdapter.toSiteOrthophoto(result,parcel),url=URL.createObjectURL(result.orthophoto.imageBlob);
   releaseRaster();loaded={orthophoto:result.orthophoto,url};pendingOrtho=metadata;
  }catch(error){if(!controller.signal.aborted)orthoError=error.message||'network-unavailable';}
  finally{if(orthoController===controller){orthoController=null;orthoBusy=false;render();}}
 }
 orthoLoad.onclick=runOrtho;
 orthoSave.onclick=()=>{if(!pendingOrtho)return;try{app.setSite({...site(),orthophoto:pendingOrtho});window.FloorPlanTerritorySession.sync(app.entryId,site());window.FloorPlanTerritorySession.set('orthophoto',site().orthophoto,{blob:loaded.orthophoto.imageBlob});pendingOrtho=null;orthoError='';render();}catch(error){orthoError=error.message;render();}};
 orthoRemove.onclick=()=>{try{const next={...site()};delete next.orthophoto;app.setSite(next);releaseRaster();pendingOrtho=null;orthoError='';render();}catch(error){orthoError=error.message;render();}};
 orthoProviderChoice.onchange=()=>{releaseRaster();pendingOrtho=null;orthoError='';render();};
 terrainLoad.onclick=async()=>{const parcel=site()?.parcel,d=terrainDescriptor();if(!parcel||!d)return;const controller=new AbortController();terrainController=controller;terrainBusy=true;terrainError='';render();try{const result=await registry.getTerrain(d.providerId,Terrain.requestFromParcel(parcel),{signal:controller.signal});if(controller.signal.aborted||owner!==app.entryId||!dialog.open)return;if(result.status!=='available')throw Error(result.reason);pendingTerrain=TerrainAdapter.toSiteTerrain(result,parcel);loadedTerrain=result;}catch(error){if(!controller.signal.aborted)terrainError=error.message||'network-unavailable';}finally{if(terrainController===controller){terrainController=null;terrainBusy=false;render();}}};
 terrainSave.onclick=()=>{if(!pendingTerrain)return;try{app.setSite({...site(),terrain:pendingTerrain});window.FloorPlanTerritorySession.sync(app.entryId,site());window.FloorPlanTerritorySession.set('terrain',site().terrain,{grid:loadedTerrain.terrain});pendingTerrain=null;terrainError='';render();}catch(error){terrainError=error.message;render();}};
 terrainRemove.onclick=()=>{try{const next={...site()};delete next.terrain;app.setSite(next);loadedTerrain=null;pendingTerrain=null;terrainError='';render();}catch(error){terrainError=error.message;render();}};
 terrainProviderChoice.onchange=()=>{loadedTerrain=null;pendingTerrain=null;terrainError='';render();};
 providerChoice.onchange=()=>{closeMap();pending=null;render();};
 function open(){ensureTerritoryStyles();if(!document.querySelector('link[data-map-territory-styles]')){const link=el('link',document.head);link.rel='stylesheet';link.href='css/territory-map.css';link.dataset.mapTerritoryStyles='';}owner=app.entryId;pending=null;releaseRaster();pendingOrtho=null;orthoError='';loadedTerrain=null;pendingTerrain=null;terrainError='';status.textContent='';returnFocus=document.activeElement;render();dialog.showModal();close.focus();}
 entry.onclick=open;close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>{closeMap();contextSequence++;focusedParcel=null;surroundingsLinks.replaceChildren();clearContextQuery();parcelRequest?.abort();parcelRequest=null;busy=false;orthoController?.abort();terrainController?.abort();releaseRaster();pendingOrtho=null;loadedTerrain=null;pendingTerrain=null;const opener=returnFocus?.isConnected?returnFocus:document.querySelector('#professionalWorkspace [data-route="territory"]');opener?.focus({preventScroll:true});});
 window.FloorPlanTerritoryUI={open,registry,render};
 render();
})();
