// «Desde el paisaje» · entorno urbano (OSM) de punta a punta en la interfaz real, sin red:
// Analizar › Contexto territorial (parcela + colocación por toque, «Calles y edificios vecinos» con archivo .osm sintético,
// calle de acceso y sentido) → Entregar › P12 (casilla de entorno) → escena ZIP 1.1.0 con «urban» y «access»; sin la casilla,
// el ZIP no lleva entorno. Escritorio y móvil, ES y EN; sin texto chino visible; cambio de proyecto y recarga.
const {test,before,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{createServer}=require('node:http'),{chromium}=require('playwright');
const F=require('./fixtures/urban-context.cjs'),ROOT=path.resolve(__dirname,'..'),CJK=/[぀-ヿ㐀-鿿豈-﫿가-힯]/;let server,browser,url;
before(async()=>{server=createServer(async(req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,'http://local').pathname);if(pathname==='/favicon.ico'){res.writeHead(204);res.end();return;}const f=path.resolve(ROOT,'.'+(pathname==='/'?'/index.html':pathname));if(!f.startsWith(ROOT+path.sep))throw Error('path');res.setHeader('Content-Type',/\.m?js$/.test(f)?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.json')?'application/json':f.endsWith('.png')?'image/png':f.endsWith('.webp')?'image/webp':f.endsWith('.svg')?'image/svg+xml':f.endsWith('.wasm')?'application/wasm':'text/html');res.end(await fs.readFile(f));}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}/`;browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});});
after(async()=>{await browser?.close();await new Promise(r=>server?.close(r));});

// Proveedores sintéticos con los identificadores de la fuente guardada en el emplazamiento (el producto reutiliza esa fuente
// para la ortofoto y el terreno ampliados). Devuelven exactamente lo pedido: JPEG del tamaño pedido y malla de 5 m.
async function fixtureProviders(page){
 await page.evaluate(()=>{const reg=FloorPlanTerritoryUI.registry,Geo=FloorPlanGeoProvider,T=FloorPlanTerrainCore;
  const caps=o=>Object.freeze({search:false,parcel:false,geometry:false,coordinates:false,sourceMetadata:false,orthophoto:!!o.orthophoto,elevation:false,terrain:!!o.terrain});
  const prov=(id,label)=>({providerId:id,type:'derived',sourceName:label,sourceId:'synthetic',retrievedAt:'2026-12-08T10:00:00Z',attribution:label+' fixture credit',license:{status:'verified',name:'Synthetic permission'}});
  for(const id of ['fixture-orthophoto','fixture-terrain'])reg.unregister(id);
  const ortho=caps({orthophoto:true}),terrain=caps({terrain:true});
  reg.register({id:'fixture-orthophoto',contractVersion:Geo.CONTRACT_VERSION,getCapabilities:()=>ortho,getProviderMetadata:()=>({providerId:'fixture-orthophoto',label:'Fixture orthophoto',kind:'other',network:'none',license:{status:'verified',name:'Synthetic permission'}}),
   async getOrthophoto(q){window.__urbanCalls=(window.__urbanCalls||0)+1;const c=document.createElement('canvas');c.width=q.widthPx;c.height=q.heightPx;const x=c.getContext('2d');x.fillStyle='#6f8a5a';x.fillRect(0,0,c.width,c.height);x.fillStyle='#b9b2a3';x.fillRect(0,c.height*.3,c.width,c.height*.05);
    const imageBlob=await new Promise(r=>c.toBlob(r,'image/jpeg',.6));return {status:'available',providerId:'fixture-orthophoto',orthophoto:{sourceCrs:q.sourceCrs,extent:{...q.extent},widthPx:q.widthPx,heightPx:q.heightPx,requestedResolutionM:q.targetResolutionM,resolutionXMPerPx:q.resolutionXMPerPx,resolutionYMPerPx:q.resolutionYMPerPx,mediaType:'image/jpeg',sourcePolicy:'latest-available',imageBlob},provenance:prov('fixture-orthophoto','Synthetic orthophoto')};}});
  reg.register({id:'fixture-terrain',contractVersion:Geo.CONTRACT_VERSION,getCapabilities:()=>terrain,getProviderMetadata:()=>({providerId:'fixture-terrain',label:'Fixture terrain',kind:'other',network:'none',license:{status:'verified',name:'Synthetic permission'}}),
   async getTerrain(q){const e=q.extent,f=v=>Math.floor(v/5)*5,g=v=>Math.ceil(v/5)*5,c={minX:f(e.minX),minY:f(e.minY),maxX:g(e.maxX),maxY:g(e.maxY)},cols=(c.maxX-c.minX)/5,rows=(c.maxY-c.minY)/5;
    const terrain={sourceCrs:q.sourceCrs,requestedExtent:{...e},coverageExtent:c,sampleDomain:{minX:c.minX+2.5,minY:c.minY+2.5,maxX:c.maxX-2.5,maxY:c.maxY-2.5},cols,rows,cellSizeX:5,cellSizeY:5,noData:null,values:Array.from({length:cols*rows},(_,i)=>98+(i%cols)/cols),verticalReference:'orthometric',sampleModel:'cell-center'};
    T.normalizeGrid(terrain,q);return {status:'available',providerId:'fixture-terrain',terrain,provenance:prov('fixture-terrain','Synthetic terrain')};}});
 });
}
async function openTerritory(page){await page.evaluate(()=>{const b=document.getElementById('territoryOpen');b.closest('details')&&(b.closest('details').open=true);b.click();});await page.waitForSelector('#territoryDialog[open]');}
async function closeTerritory(page){await page.evaluate(()=>document.getElementById('territoryDialog').close());}
const visibleText=page=>page.evaluate(()=>document.body.innerText);

for(const viewport of [{width:1440,height:900},{width:390,height:844}])for(const lang of ['es','en'])
test(`paisaje urbano · ${viewport.width}x${viewport.height} · ${lang}`,{timeout:240000},async t=>{
 const mobile=viewport.width<800,en=lang==='en',context=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,acceptDownloads:true});t.after(()=>context.close());
 const page=await context.newPage(),errors=[],external=[];page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{const u=route.request().url();if(u.startsWith(url)||u.startsWith('blob:')||u.startsWith('data:'))return route.continue();external.push(new URL(u).host);return route.abort();});
 await page.goto(url);await page.waitForFunction(()=>window.FloorPlanApp?.project&&window.FloorPlanUrbanContextUI&&window.FloorPlanTerritoryUI&&window.RubikSceneExport&&window.View3D);
 await page.evaluate(()=>document.querySelector('#welcomeDialog')?.close?.());if(en)await page.evaluate(()=>setLang('en'));
 const projectId=await page.evaluate(()=>FloorPlanApp.project.id);
 // 1 · Sin parcela: la sección lo dice y no deja cargar; P12 lo declara.
 await openTerritory(page);
 assert.equal(await page.getAttribute('#territoryUrbanStatus','data-state'),'absent');
 assert.match(await page.textContent('#territoryUrbanStatus'),en?/Add a territorial parcel first/:/Añade primero una parcela/);
 assert.equal(await page.locator('#territoryUrbanLoad').isDisabled(),true);
 await closeTerritory(page);
 // La revisión (versionCode) ancla Fachada 13, Paleta 09 y la Historia del cambio: el emplazamiento y el entorno no la mueven.
 const rev=()=>page.evaluate(()=>FloorPlanReviewNotes.versionCode(FloorPlanGuide.revision(FloorPlanApp.project)));
 const rev0=await rev();assert.match(rev0,/^[0-9a-f]{8}$/);
 // 2 · Emplazamiento sintético (parcela, ortofoto y terreno de la parcela) y colocación con el toque de la persona.
 const fx=F.site();
 await page.evaluate(async({site,grid})=>{FloorPlanApp.setSite(site);const s=FloorPlanApp.project.site,session=FloorPlanTerritorySession,c=document.createElement('canvas');c.width=120;c.height=80;c.getContext('2d').fillRect(0,0,120,80);const blob=await new Promise(r=>c.toBlob(r,'image/jpeg'));session.sync(FloorPlanApp.entryId,s);session.set('terrain',s.terrain,{grid});session.set('orthophoto',s.orthophoto,{blob});},{site:fx.site,grid:fx.grid});
 await fixtureProviders(page);
 await openTerritory(page);await page.evaluate(()=>FloorPlanTerritoryPlacementUI.render());
 const pt=await page.evaluate(()=>{const svg=document.querySelector('#territoryPlacementPreview svg');svg.scrollIntoView({block:'center'});const q=svg.createSVGPoint();q.x=0;q.y=0;const s=q.matrixTransform(svg.getScreenCTM());return {x:s.x,y:s.y};});
 if(mobile)await page.touchscreen.tap(pt.x,pt.y);else await page.mouse.click(pt.x,pt.y);
 // El proyecto de ejemplo no tiene la clasificación de fachadas completa: la huella es aproximada y se declara.
 assert.equal(await page.getAttribute('#territoryPlacementStatus','data-footprint'),'approximate');
 assert.match(await page.textContent('#territoryPlacementStatus'),en?/Approximate footprint/:/Huella aproximada/);
 await page.fill('#territoryPlacementElevation','100');await page.evaluate(()=>document.getElementById('territoryPlacementSave').click());
 await page.waitForFunction(()=>FloorPlanApp.project.site?.buildingPlacement?.vertical?.modelZeroElevationM===100);
 // Piezas reales ancladas a la revisión (Paleta 09 y Fachada 13 aprobada) y huella de la Historia del cambio (P10, SHA-256 del
 // proyecto guardado). El entorno urbano es contexto de presentación: no debe dejar obsoleta ninguna de las tres.
 await page.evaluate(async()=>{const c=document.createElement('canvas');c.width=16;c.height=16;const x=c.getContext('2d');x.fillStyle='#8a6d4b';x.fillRect(0,0,16,16);const d=c.toDataURL('image/png');
  await FloorPlanDeliveryPiecesUI.add({kind:'palette',title:'Paleta · Salón',room:'Salón',swatches:[{color:'#8a6d4b',name:'Roble',use:'floor'}],images:[{dataUrl:d,role:'board',width:16,height:16}]});
  await FloorPlanDeliveryPiecesUI.add({kind:'facade',title:'Fachada y acceso',framing:'access',show:'both',priority:true,checks:Object.fromEntries(FloorPlanDeliveryPieces.FACADE_CHECKS.map(k=>[k,true])),
   images:[{dataUrl:d,role:'model-capture',width:16,height:16},{dataUrl:d,role:'render-provider',width:16,height:16,model:'simulado-prueba',style:'natural'}]});});
 const pieces=()=>page.evaluate(()=>FloorPlanDeliveryPiecesUI.list().map(p=>p.kind+':'+p.status).sort().join(','));
 const fp=()=>page.evaluate(()=>FloorPlanStoryLayers.revisionFingerprint(JSON.parse(JSON.stringify(FloorPlanApp.project)),async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(v=>v.toString(16).padStart(2,'0')).join('')));
 assert.equal(await pieces(),'facade:ok,palette:ok');
 const fp0=await fp();
 // 3 · En línea sin red: Overpass no responde → mensaje con la salida del archivo .osm; nada se guarda.
 await page.evaluate(()=>{FloorPlanUrbanContextUI.render();document.getElementById('territoryUrban').scrollIntoView();});
 assert.equal(await page.locator('#territoryUrbanLoad').isDisabled(),false);
 await page.locator('#territoryUrbanLoad').click();
 await page.waitForFunction(()=>['error','ready'].includes(document.getElementById('territoryUrbanStatus').dataset.state),null,{timeout:60000});
 assert.equal(await page.getAttribute('#territoryUrbanStatus','data-state'),'error');
 assert.match(await page.textContent('#territoryUrbanStatus'),en?/OpenStreetMap did not respond.*\.osm file/:/OpenStreetMap no ha respondido.*archivo \.osm/);
 assert.equal(await page.evaluate(()=>!!FloorPlanApp.project.extensions?.['x-urban-context']),false);
 // 4 · Archivo no válido → mensaje claro.
 await page.setInputFiles('#territoryUrbanFile',{name:'roto.osm',mimeType:'application/xml',buffer:Buffer.from('<html>no</html>')});
 await page.waitForFunction(()=>document.getElementById('territoryUrbanStatus').dataset.state==='error'&&/OSM/.test(document.getElementById('territoryUrbanStatus').textContent)&&!/OpenStreetMap (no ha|did not)/.test(document.getElementById('territoryUrbanStatus').textContent));
 assert.match(await page.textContent('#territoryUrbanStatus'),en?/not a valid OSM extract/:/no es un extracto OSM válido/);
 // 5 · Archivo válido → listo: calle más cercana con nombre, calle en escritura china mostrada con un genérico, extensión sin referencia.
 await page.setInputFiles('#territoryUrbanFile',{name:'entorno.osm',mimeType:'application/xml',buffer:Buffer.from(F.osm())});
 await page.waitForFunction(()=>['ready','error'].includes(document.getElementById('territoryUrbanStatus').dataset.state)&&FloorPlanTerritorySession.get('urban'));
 assert.equal(await page.getAttribute('#territoryUrbanStatus','data-state'),'ready');
 const options=await page.locator('#territoryUrbanStreet option').allTextContents();
 assert.match(options[0],/^Calle Mayor · /);assert.ok(options.some(o=>(en?/Street without a readable name/:/Calle sin nombre legible/).test(o)),options.join('|'));
 assert.ok(options.every(o=>!CJK.test(o)),'no CJK street names in '+lang);
 assert.match(await page.textContent('#territoryUrbanAccess'),en?/Access from Calle Mayor · arrival route/:/Acceso por Calle Mayor · recorrido de llegada/);
 assert.match(await page.textContent('#territoryUrbanMetadata'),en?/© OpenStreetMap contributors \(ODbL\)/:/© colaboradores de OpenStreetMap \(ODbL\)/);
 assert.match(await page.textContent('#territoryUrbanAccess'),en?/route 70 m · 25 m from the parcel$/:/recorrido de llegada 70 m · a 25 m de la parcela$/);
 assert.equal(await page.locator('#territoryUrbanPreview svg polyline').count()>0,true);
 const fit=await page.evaluate(()=>{const svg=document.querySelector('#territoryUrbanPreview svg'),r=svg.getBoundingClientRect(),[, , w,h]=svg.getAttribute('viewBox').split(' ').map(Number);return {box:r.width/r.height,view:w/h};});
 assert.ok(Math.abs(fit.view/fit.box-1)<.03,'the top view fills the panel without empty bands '+JSON.stringify(fit));
 const ext=await page.evaluate(()=>FloorPlanApp.project.extensions['x-urban-context']);
 assert.equal(ext.access.streetName,'Calle Mayor');assert.equal(ext.access.reverse,false);
 assert.equal(JSON.stringify(ext).includes(fx.site.parcel.reference),false,'the extension never stores the cadastral reference');
 assert.equal(ext.counts.excludedOnParcel,1);
 // 6 · Otra calle y el otro sentido: se guardan.
 await page.selectOption('#territoryUrbanStreet','Calle del Sur');
 assert.equal(await page.evaluate(()=>FloorPlanApp.project.extensions['x-urban-context'].access.streetName),'Calle del Sur');
 await page.selectOption('#territoryUrbanStreet','Calle Mayor');await page.locator('#territoryUrbanReverse').click();
 assert.equal(await page.getAttribute('#territoryUrbanReverse','aria-pressed'),'true');
 assert.deepEqual(await page.evaluate(()=>{const a=FloorPlanApp.project.extensions['x-urban-context'].access;return [a.streetName,a.reverse];}),['Calle Mayor',true]);
 if(mobile){const over=await page.evaluate(()=>{const d=document.getElementById('territoryDialog').getBoundingClientRect(),s=document.getElementById('territoryUrban');return d.left<-1||d.right>innerWidth+1||s.scrollWidth>s.clientWidth+1;});assert.equal(over,false,'no horizontal overflow on mobile');}
 assert.equal(CJK.test(await visibleText(page)),false,'no visible CJK in the territory dialog');
 await fs.mkdir(path.join(ROOT,'output/playwright/paisaje-urbano'),{recursive:true});
 // Captura de evidencia: la sección entera, sin la barra fija del diálogo encima; la ventana vuelve a su tamaño real.
 const sectionH=await page.evaluate(()=>Math.ceil(document.getElementById('territoryUrban').scrollHeight));
 await page.setViewportSize({width:viewport.width,height:Math.max(viewport.height,sectionH+400)});await page.locator('#territoryUrban').scrollIntoViewIfNeeded();
 await page.locator('#territoryUrban').screenshot({path:path.join(ROOT,'output/playwright/paisaje-urbano',`${viewport.width}-${lang}-entorno.png`),mask:[page.locator('.assistant-fab')]});
 await page.setViewportSize(viewport);
 // 7 · Cerrar y volver a abrir: se conserva.
 await closeTerritory(page);await openTerritory(page);
 assert.equal(await page.getAttribute('#territoryUrbanStatus','data-state'),'ready');
 assert.equal(await page.getAttribute('#territoryUrbanReverse','aria-pressed'),'true');
 await closeTerritory(page);
 // 8 · Entregar › P12: casilla de entorno lista; con ella, ZIP 1.1.0 con «urban» y «access»; sin ella, sin entorno.
 async function zip(withUrban){
  await page.evaluate(()=>window.RubikPeliculaEfectos.openDeliver('desde-el-paisaje'));await page.waitForSelector('#peliculaConfirm');
  assert.equal(await page.getAttribute('#peliculaUrban','data-urban'),'ready');
  assert.match(await page.textContent('#peliculaUrbanInfo'),/Calle Mayor/);
  const tog=page.locator('#peliculaUrbanToggle');if(await tog.isChecked()!==withUrban)await tog.click();assert.equal(await tog.isChecked(),withUrban);
  assert.equal(CJK.test(await visibleText(page)),false,'no visible CJK in P12');
  await page.evaluate(()=>document.getElementById('peliculaConfirm').click());await page.waitForSelector('#peliculaGo');
  const confirmUrban=page.locator('#peliculaConfirmUrban');
  if(withUrban)assert.match(await confirmUrban.textContent(),/Calle Mayor/);else assert.equal(await confirmUrban.isVisible().catch(()=>false)&&/Calle Mayor/.test(await confirmUrban.textContent()),false);
  // Sin entorno, además, sin la tarjeta T1 montada: la salida de P12 abre la exportación por su API, no por el botón de T1.
  await page.evaluate(sinT1=>{if(sinT1)document.getElementById('sceneExportCard')?.remove();document.getElementById('peliculaGo').click();},!withUrban);
  await page.waitForSelector('#sceneExportDialog[open]').catch(async e=>{throw Error(e.message+' · diagnóstico: '+JSON.stringify(await page.evaluate(()=>({t1:!!document.getElementById('sceneExportOpen'),api:typeof window.RubikSceneExport?.open,state:window.RubikSceneExport?.state,p12:window.RubikPeliculaEfectos?.state?.(),last:!!window.RubikPeliculaEfectos?._last,dialogs:[...document.querySelectorAll('dialog[open]')].map(d=>d.id)}))));});
  if(await page.evaluate(()=>window.RubikSceneExport.state)==='no3d'){await page.evaluate(()=>document.getElementById('sePrimary').click());await page.waitForFunction(()=>window.RubikSceneExport.state==='idle',null,{timeout:90000});}
  await page.evaluate(()=>document.getElementById('sePrimary').click());await page.waitForFunction(()=>['ready','error'].includes(window.RubikSceneExport.state),null,{timeout:180000});
  assert.equal(await page.evaluate(()=>window.RubikSceneExport.state),'ready');
  const site=await page.evaluate(()=>window.RubikSceneExport.result.manifest.site);
  await page.evaluate(()=>document.getElementById('sceneExportDialog').close());
  return site;
 }
 const withUrban=await zip(true);
 assert.equal(withUrban.version,'1.1.0');assert.equal(withUrban.urban.access.streetName,'Calle Mayor');assert.ok(withUrban.urban.buildings>=2&&withUrban.urban.roads>=3,JSON.stringify(withUrban.urban));
 assert.equal(JSON.stringify(withUrban).includes(fx.site.parcel.reference),false,'the ZIP manifest never carries the cadastral reference');
 const without=await zip(false);
 assert.equal(without.urban,undefined);assert.equal(without.version,undefined);assert.equal(JSON.stringify(without).includes('Calle Mayor'),false);
 assert.equal(await rev(),rev0,'site, placement and urban context leave the revision (and every piece anchored to it) unchanged');
 assert.equal(await page.evaluate(()=>FloorPlanApp.project.extensions?.['x-urban-context']?.revisionNeutral),true);
 assert.equal(await pieces(),'facade:ok,palette:ok','Fachada 13 y Paleta 09 siguen vigentes con el entorno guardado');
 assert.equal(await fp(),fp0,'la Historia del cambio (P10) no queda obsoleta por guardar el entorno');
 // 9 · Quitar el entorno: P12 lo declara ausente; volver a cargarlo con el archivo.
 await openTerritory(page);await page.locator('#territoryUrbanRemove').click();
 assert.equal(await page.getAttribute('#territoryUrbanStatus','data-state'),'absent');
 assert.equal(await page.evaluate(()=>!!FloorPlanApp.project.extensions?.['x-urban-context']),false);
 assert.equal(await fp(),fp0,'quitar el entorno devuelve exactamente el proyecto anterior');
 await page.setInputFiles('#territoryUrbanFile',{name:'entorno.osm',mimeType:'application/xml',buffer:Buffer.from(F.osm())});
 await page.waitForFunction(()=>document.getElementById('territoryUrbanStatus').dataset.state==='ready');
 await closeTerritory(page);
 // 10 · Recarga: el proyecto guarda la calle elegida, pero los datos pesados no; P12 pide volver a cargarlos.
 await page.reload();await page.waitForFunction(()=>window.FloorPlanApp?.project&&window.FloorPlanUrbanContextUI);await page.evaluate(()=>document.querySelector('#welcomeDialog')?.close?.());
 assert.equal(await page.evaluate(id=>FloorPlanApp.project.id===id&&FloorPlanApp.project.extensions?.['x-urban-context']?.access?.streetName,projectId),'Calle Mayor','the project keeps the chosen street after a reload');
 assert.equal(await page.evaluate(()=>FloorPlanTerritorySession.get('urban')),null);
 assert.equal(await rev(),rev0,'the revision survives the reload');
 assert.equal(await pieces(),'facade:ok,palette:ok','tras recargar, las piezas siguen vigentes');
 assert.equal(await fp(),fp0,'tras recargar, la historia sigue vigente');
 assert.equal(await page.evaluate(()=>FloorPlanUrbanContextUI.state().reason),'not-loaded');
 await openTerritory(page);assert.equal(await page.getAttribute('#territoryUrbanStatus','data-state'),'configured');
 assert.match(await page.textContent('#territoryUrbanStatus'),en?/Load it again for the film/:/Vuelve a cargarlo para la película/);await closeTerritory(page);
 await page.evaluate(()=>window.RubikPeliculaEfectos.openDeliver('desde-el-paisaje'));await page.waitForSelector('#peliculaConfirm');
 assert.equal(await page.getAttribute('#peliculaUrban','data-urban'),'not-loaded');assert.equal(await page.locator('#peliculaUrbanToggle').isDisabled(),true);
 await page.evaluate(()=>document.querySelector('dialog[open]')?.close());
 // 11 · Otro proyecto: el entorno de la sesión no se arrastra.
 const blank=require('../js/room-layout.js').blank('Otro (prueba paisaje urbano)');await page.locator('#fileIn').setInputFiles({name:'otro.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(blank))});await page.waitForFunction(id=>FloorPlanApp.project?.id===id,blank.id);
 assert.equal(await page.evaluate(()=>FloorPlanUrbanContextUI.state().ready),false);
 assert.deepEqual(errors,[]);assert.deepEqual([...new Set(external)].filter(h=>!/overpass/.test(h)),[],'only the blocked Overpass endpoints were attempted');
});
