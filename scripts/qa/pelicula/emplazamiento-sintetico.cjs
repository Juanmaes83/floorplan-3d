// «Desde el paisaje» con un EMPLAZAMIENTO SINTÉTICO, por la interfaz real y el empaquetador real de RUBIK.
// Sin red ni datos reales: parcela ficticia en coordenadas EPSG:25830 en mar abierto (≈ 60 km de costa, ningún lugar
// habitado), terreno MDT de 5 m generado por una función analítica y ortofoto dibujada en un lienzo. Las capas llevan
// atribución y licencia sintéticas (CC0) y pasan por la política de exportación existente; la parcela, como la catastral,
// no sale del proyecto. El resto del camino es el de un usuario: ejemplo → proyecto propio → contexto → Entregar › Vídeo ›
// Desde el paisaje › Revisión › Escena para Blender.
// uso: node emplazamiento-sintetico.cjs <raíz del repo> <salida>   (CHROME=ruta opcional al navegador)
// Variables: NORTE (grados, por defecto 37), PENDIENTE (subida del terreno lejos de la casa, m por m; 0.06), LOMA (altura de
// la loma del camino, m; 3), CAMINO (altura de un montículo de prueba SOBRE EL ACCESO, sin la meseta; 0 = sin montículo),
// CAMINO_D (su distancia a la puerta real hacia fuera, m; 8,5) y CAMINO_S (σ, m; 2). Sirve para comprobar que la cámara
// mantiene su altura sobre el terreno; «huella.desnivelM» del informe dice si el montículo alcanza la casa.
const path=require('path'),fs=require('fs/promises'),{createServer}=require('http'),{chromium}=require('playwright');
const [root,out]=process.argv.slice(2);if(!root||!out){console.error('uso: node emplazamiento-sintetico.cjs <repo> <salida>');process.exit(2);}
const NORTE=+(process.env.NORTE??37),PENDIENTE=+(process.env.PENDIENTE??0.06),LOMA=+(process.env.LOMA??3),CAMINO=+(process.env.CAMINO??0),CAMINO_D=+(process.env.CAMINO_D??8.5),CAMINO_S=+(process.env.CAMINO_S??2);
const X0=500000,Y0=4000000,LADO=140,ANCLA={x:5900,y:5280};  // parcela ficticia de 140 × 140 m; ancla de la huella en el plano
(async()=>{await fs.mkdir(out,{recursive:true});
const T={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm'};
const s=createServer(async(q,r)=>{try{const p=decodeURIComponent(new URL(q.url,'http://l').pathname),f=path.resolve(root,'.'+(p.endsWith('/')?p+'index.html':p));r.setHeader('Content-Type',T[path.extname(f)]||'application/octet-stream');r.end(await fs.readFile(f));}catch{r.statusCode=404;r.end();}});
await new Promise(r=>s.listen(0,'127.0.0.1',r));
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await b.newContext({viewport:{width:1440,height:900},acceptDownloads:true});const page=await ctx.newPage();const errs=[],red=[];
page.on('pageerror',e=>errs.push(e.message));
await page.route('**/*',r=>{const u=r.request().url();if(/^(http:\/\/127\.0\.0\.1|blob:|data:)/.test(u))return r.continue();red.push(u);return r.abort();});  // sin red exterior
await page.goto(`http://127.0.0.1:${s.address().port}/`);await page.locator('#welcomeExample').click();
await page.waitForFunction(()=>document.documentElement.dataset.editorReady==='true'&&window.FloorPlanTerritoryUI);
// 1 · La vivienda ficticia del ejemplo como proyecto propio.
const json=await page.evaluate(()=>{const p=structuredClone(FloorPlanApp.project);p.id='prj_demo-entorno-sintetico';p.name='Proyecto de demostración sobre entorno sintético';delete p.site;return JSON.stringify(p);});
const pf=path.join(out,'demo-sin-emplazamiento.json');await fs.writeFile(pf,json);
await page.locator('#uploadIn').setInputFiles(pf);
await page.waitForFunction(()=>FloorPlanApp.project?.id==='prj_demo-entorno-sintetico'&&document.documentElement.dataset.editorReady==='true');
// 2 · Parcela, terreno, colocación y ortofoto sintéticos, por los adaptadores y validadores del producto.
const res=await page.evaluate(async([X0,Y0,L,N,PEN,LOMA,M,CAM,CD,CSIG])=>{
 const app=FloorPlanApp,P=FloorPlanParcelCore,TC=FloorPlanTerrainCore,OC=FloorPlanOrthophotoCore,TA=FloorPlanTerrainSiteAdapter,OA=FloorPlanOrthophotoSiteAdapter,C=FloorPlanTerritoryIntegration,SES=FloorPlanTerritorySession;
 const now=new Date().toISOString(),PID='rubik-sintetico',ATR='Terreno y ortofoto sintéticos · RUBIK (QA, sin lugar real)';
 const lic={status:'verified',name:'CC0 1.0',note:'Datos generados para QA; no representan ningún lugar.'};
 const ring=[[X0,Y0],[X0+L,Y0],[X0+L,Y0+L],[X0,Y0+L],[X0,Y0]];
 const parcel={...P.normalizeParcel({reference:'SINTETICO00001',sourceCrs:'EPSG:25830',sourceGeometry:{type:'MultiPolygon',polygons:[{rings:[ring]}]}}),
  source:{providerId:PID,type:'derived',sourceName:'Parcela sintética de RUBIK',sourceId:'SINTETICO00001',retrievedAt:now,derivedFrom:'generador de QA',attribution:'Parcela sintética · RUBIK',license:{status:'restricted',name:'Uso interno de QA',note:'Como la catastral: no sale del proyecto.'}}};
 app.setSite({parcel});SES.sync(app.entryId,app.project.site);
 // Terreno: rejilla de 5 m sobre la parcela (centro de celda), meseta alrededor de la casa, pendiente y una loma en el camino.
 const q=TC.requestFromParcel(parcel),e=q.extent,cs=5,cov={minX:Math.floor(e.minX/cs)*cs,minY:Math.floor(e.minY/cs)*cs,maxX:Math.ceil(e.maxX/cs)*cs,maxY:Math.ceil(e.maxY/cs)*cs};
 const cols=Math.round((cov.maxX-cov.minX)/cs),rows=Math.round((cov.maxY-cov.minY)/cs),dom={minX:cov.minX+cs/2,minY:cov.minY+cs/2,maxX:cov.maxX-cs/2,maxY:cov.maxY-cs/2};
 const cx=X0+L/2,cy=Y0+L/2,Z0=20;
 let MONT=null;  // montículo de prueba sobre el acceso (CAMINO), se fija cuando se conoce la puerta en coordenadas de la fuente
 const elev=(x,y)=>{const d=Math.hypot(x-cx,y-cy),fuera=Math.max(0,d-16);return +(Z0+PEN*fuera+LOMA*Math.exp(-((x-(cx-34))**2+(y-(cy-30))**2)/(2*12**2))*Math.min(1,fuera/8)+0.25*Math.sin(x/9)*Math.cos(y/11)*Math.min(1,fuera/8)
  +(MONT?MONT.h*Math.exp(-((x-MONT.x)**2+(y-MONT.y)**2)/(2*CSIG**2)):0)).toFixed(3);};
 let values,grid;const rejilla=()=>{values=[];for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)values.push(elev(dom.minX+c*cs,dom.maxY-r*cs));
  grid=TC.normalizeGrid({sourceCrs:q.sourceCrs,requestedExtent:q.extent,coverageExtent:cov,sampleDomain:dom,cols,rows,cellSizeX:cs,cellSizeY:cs,values,noData:null,verticalReference:'orthometric',sampleModel:'cell-center'},q);};
 rejilla();
 const prov={providerId:PID,type:'derived',sourceName:'Terreno sintético de RUBIK (QA)',sourceId:'rubik-sintetico-mdt5',retrievedAt:now,version:'1',derivedFrom:'función analítica de QA',attribution:ATR,license:lic};
 let terrain=TA.toSiteTerrain({status:'available',providerId:PID,terrain:grid,provenance:prov},parcel);
 app.setSite({...app.project.site,terrain});SES.sync(app.entryId,app.project.site);SES.set('terrain',app.project.site.terrain,{grid});
 // Colocación: norte y ancla de la huella en el centro de la parcela; cota cero del modelo = terreno en el ancla.
 const site=app.project.site,local=C.sourceToLocal(site.parcel.frame,cx,cy),z=TC.sampleElevation(grid,cx,cy);
 app.setSite({...site,northOffsetDeg:N,buildingPlacement:{horizontal:{modelAnchorMm:M,parcelLocalAnchorMm:{x:Math.round(local.x),y:Math.round(local.y)},source:{type:'user-entered'}},vertical:{modelZeroElevationM:z.elevationM,verticalReference:'orthometric',source:{type:'user-entered'}}}});
 SES.sync(app.entryId,app.project.site);SES.set('terrain',app.project.site.terrain,{grid});
 const s2=app.project.site,toSrc=pt=>C.localToSource(s2.parcel.frame,C.modelToParcel(s2,pt));
 const o=app.project.openings.find(o=>o.isEntrance),w=app.project.walls.find(w=>w.id===o.wallId),mid={x:(w.start.x+w.end.x)/2,y:(w.start.y+w.end.y)/2},door=toSrc(mid);
 let montiN=null;
 if(CAM>0){  // lado de fuera de la puerta: la normal del muro cuyo punto a 1 m no cae en ninguna estancia
  const dentro=(p,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)c=!c;}return c;};
  const ux=w.end.x-w.start.x,uy=w.end.y-w.start.y,ul=Math.hypot(ux,uy),n=[{x:-uy/ul,y:ux/ul},{x:uy/ul,y:-ux/ul}].find(n=>!app.project.rooms.some(r=>dentro({x:mid.x+n.x*1000,y:mid.y+n.y*1000},r.polygon)));
  const c=toSrc({x:mid.x+n.x*CD*1000,y:mid.y+n.y*CD*1000});MONT={x:c.x,y:c.y,h:CAM};montiN=n;rejilla();
  terrain=TA.toSiteTerrain({status:'available',providerId:PID,terrain:grid,provenance:prov},parcel);
  const z2=TC.sampleElevation(grid,cx,cy);app.setSite({...app.project.site,terrain,buildingPlacement:{...app.project.site.buildingPlacement,vertical:{...app.project.site.buildingPlacement.vertical,modelZeroElevationM:z2.elevationM}}});
  SES.sync(app.entryId,app.project.site);SES.set('terrain',app.project.site.terrain,{grid});
 }
 const foot=app.project.walls.flatMap(w=>[w.start,w.end]).map(toSrc);
 // Ortofoto: lienzo con prados, bancales, camino de grava hasta la puerta real y árboles; JPEG como el del proveedor.
 const oq=OC.requestFromParcel(parcel),cv=document.createElement('canvas');cv.width=oq.widthPx;cv.height=oq.heightPx;const g=cv.getContext('2d');
 const px=p=>OC.sourceToPixel([p.x,p.y],{extent:oq.extent,widthPx:oq.widthPx,heightPx:oq.heightPx});
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 g.fillStyle='#8f9a5c';g.fillRect(0,0,cv.width,cv.height);
 for(let i=0;i<9;i++){g.fillStyle=['#a3a866','#7f8c4f','#b3a46c','#94a060'][i%4];g.save();g.translate(cv.width/2,cv.height/2);g.rotate(0.35);g.fillRect(-cv.width,-cv.height+i*cv.height/4.5,cv.width*2,cv.height/9);g.restore();}
 for(let i=0;i<1800;i++){g.fillStyle=`rgba(${60+rnd()*40|0},${70+rnd()*40|0},${30+rnd()*20|0},.25)`;g.fillRect(rnd()*cv.width,rnd()*cv.height,2+rnd()*4,2+rnd()*4);}
 const hp=foot.map(px),hx=[Math.min(...hp.map(p=>p[0])),Math.max(...hp.map(p=>p[0]))],hy=[Math.min(...hp.map(p=>p[1])),Math.max(...hp.map(p=>p[1]))];
 g.fillStyle='#cfc8b8';g.fillRect(hx[0]-25,hy[0]-25,hx[1]-hx[0]+50,hy[1]-hy[0]+50);  // explanada de la casa
 const dp=px(door),ini=px({x:X0+4,y:Y0+18});g.strokeStyle='#d8ccb0';g.lineWidth=26;g.lineCap='round';g.beginPath();g.moveTo(ini[0],ini[1]);
 g.bezierCurveTo(ini[0]+cv.width*.25,ini[1]-cv.height*.05,dp[0]-cv.width*.15,dp[1]+cv.height*.12,dp[0],dp[1]);g.stroke();
 for(let i=0;i<60;i++){const x=rnd()*cv.width,y=rnd()*cv.height;if(x>hx[0]-60&&x<hx[1]+60&&y>hy[0]-60&&y<hy[1]+60)continue;g.fillStyle='#3f5a2c';g.beginPath();g.arc(x,y,8+rnd()*10,0,7);g.fill();}
 const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',0.9));
 const ortho=OA.toSiteOrthophoto({status:'available',providerId:PID,orthophoto:{sourceCrs:oq.sourceCrs,extent:oq.extent,widthPx:oq.widthPx,heightPx:oq.heightPx,requestedResolutionM:oq.targetResolutionM,resolutionXMPerPx:oq.resolutionXMPerPx,resolutionYMPerPx:oq.resolutionYMPerPx,mediaType:'image/jpeg',sourcePolicy:'latest-available'},
  provenance:{...prov,sourceName:'Ortofoto sintética de RUBIK (QA)',sourceId:'rubik-sintetico-orto'}},parcel);
 app.setSite({...app.project.site,orthophoto:ortho});SES.sync(app.entryId,app.project.site);SES.set('terrain',app.project.site.terrain,{grid});SES.set('orthophoto',app.project.site.orthophoto,{blob});
 // Comprobaciones de nivel: desnivel bajo la huella y en la puerta respecto de la cota cero.
 const z0=app.project.site.buildingPlacement.vertical.modelZeroElevationM,dz=p=>{const v=TC.sampleElevation(grid,p.x,p.y);return v.status==='available'?+(v.elevationM-z0).toFixed(2):null;};
 const zs=foot.map(dz).filter(v=>v!==null);
 return {parcela:{referencia:parcel.reference,ladoM:L,nota:'ficticia, en mar abierto'},rejilla:{cols,rows,celdaM:cs,min:Math.min(...values),max:Math.max(...values)},norteDeg:N,cotaCeroM:z0,
  huella:{muestras:zs.length,desnivelM:+(Math.max(...zs)-Math.min(...zs)).toFixed(2)},puerta:{id:o.id,desnivelM:dz(door)},
  montiAcceso:MONT?{alturaM:MONT.h,sigmaM:CSIG,aMetrosDeLaPuerta:CD,normalPlano:montiN,cimaSobreCotaCeroM:dz({x:MONT.x,y:MONT.y})}:null,orto:{px:[oq.widthPx,oq.heightPx],bytes:blob.size},
  sesion:{terreno:!!SES.get('terrain'),orto:!!SES.get('orthophoto')}};
},[X0,Y0,LADO,NORTE,PENDIENTE,LOMA,ANCLA,CAMINO,CAMINO_D,CAMINO_S]);
console.log(JSON.stringify(res));await fs.writeFile(path.join(out,'emplazamiento.json'),JSON.stringify(res,null,1));
// 3 · Entregar › Vídeo › Desde el paisaje › Revisión › Escena para Blender.
await page.evaluate(e=>window.RubikPeliculaEfectos.openDeliver(e),'desde-el-paisaje');await page.waitForSelector('#peliculaEfectosDialog[open]');
await page.locator('#peliculaDlgTab-desde-el-paisaje').click();await page.locator('#peliculaProfile').selectOption('revision');await page.locator('#peliculaConfirm').click();
await page.screenshot({path:path.join(out,'01-confirmar.png')});
await page.locator('#peliculaGo').click();await page.waitForFunction(()=>document.querySelector('#sceneExportDialog[open]'));
if(await page.locator('#sceneExportDialog').getAttribute('data-state')==='no3d'){await page.locator('#sePrimary').click();await page.waitForFunction(()=>document.querySelector('#sceneExportDialog').dataset.state==='idle',null,{timeout:120000});}
await page.locator('#sePrimary').click();await page.waitForFunction(()=>window.RubikSceneExport.state==='ready',null,{timeout:300000});
await page.screenshot({path:path.join(out,'02-escena-lista.png')});
const app=await page.evaluate(async()=>{const p=FloorPlanApp.project,canon=RubikSceneDelivery.canonical(p),h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canon)))).map(x=>x.toString(16).padStart(2,'0')).join('');
 return {projectId:p.id,entryId:FloorPlanApp.entryId,updatedAt:p.updatedAt||null,canonicalSha256:h,film:document.querySelector('#sceneExportFilm')?.textContent||null,
  ids:{walls:p.walls.map(w=>w.id).sort(),openings:p.openings.map(o=>o.id).sort(),objects:p.objects.map(o=>o.id).sort(),rooms:p.rooms.map(r=>r.id).sort()},openingKinds:Object.fromEntries(p.openings.map(o=>[o.id,o.kind]))};});
const [d]=await Promise.all([page.waitForEvent('download'),page.locator('#sePrimary').click()]);const zip=path.join(out,await d.suggestedFilename());await d.saveAs(zip);
await fs.writeFile(path.join(out,'app-al-exportar.json'),JSON.stringify({...app,zip:path.basename(zip),errors:errs,peticionesExternasBloqueadas:red},null,1));
await fs.writeFile(path.join(out,'proyecto-al-exportar.json'),await page.evaluate(()=>JSON.stringify(FloorPlanApp.project)));
console.log(JSON.stringify({zip,projectId:app.projectId,entryId:app.entryId,film:app.film,errs,externas:red.length}));
await b.close();s.close();})().catch(e=>{console.error(e);process.exit(1);});
