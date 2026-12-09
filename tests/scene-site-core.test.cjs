// «Desde el paisaje» · entorno para la Escena para Blender: posición, escala, orientación y cota del terreno en el plano del
// modelo; política de licencias por capa; la parcela catastral nunca sale; sin emplazamiento no cambia nada.
const {test}=require('node:test'),assert=require('node:assert/strict');
const S=require('../js/scene-site-core.js'),C=require('../js/territory-integration-core.js');
const parcel={reference:'1907401VK4810H',sourceCrs:'EPSG:25830',sourceGeometry:{type:'MultiPolygon',polygons:[{rings:[[[500000,4500000],[500030,4500000],[500030,4500020],[500000,4500020]]]}]},
 frame:{sourceCrs:'EPSG:25830',originX:500015,originY:4500010,sourceUnits:'m',xAxis:'east',yAxis:'north'},source:{providerId:'synthetic',type:'derived',attribution:'Dirección General del Catastro',license:{status:'restricted'}}};
const placement={horizontal:{modelAnchorMm:{x:1300,y:-700},parcelLocalAnchorMm:{x:4200,y:9100},source:{type:'user-entered'}},vertical:{modelZeroElevationM:621.35,verticalReference:'orthometric',source:{type:'user-entered'}}};
const ok={license:{status:'verified',name:'CC BY 4.0'},attribution:'Sistema Cartográfico Nacional'};
// Malla 3×3 de 5 m centrada en el origen de la parcela; la cota sube 1 m hacia el este.
const grid={sourceCrs:'EPSG:25830',cols:3,rows:3,cellSizeX:5,cellSizeY:5,noData:null,sampleDomain:{minX:500010,minY:4500005,maxX:500020,maxY:4500015},values:[621,622,623,621,622,623,621,622,623]};
const site=(north=0,extra={})=>({parcel,northOffsetDeg:north,buildingPlacement:placement,terrain:{source:ok,productName:'MDT05',resolutionM:5},
 orthophoto:{source:{...ok,attribution:'Sistema Cartográfico Nacional'},extent:{minX:500000,minY:4500000,maxX:500030,maxY:4500020},widthPx:300,heightPx:200},...extra});
const session={terrain:{grid},orthophoto:{bytes:new Uint8Array([0xff,0xd8,0xff,0xe0])}};
const near=(a,b,t=1e-3)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);

test('sin emplazamiento: «absent» (el ZIP habitual no cambia)',()=>{assert.deepEqual(S.build({site:undefined}),{status:'absent'});assert.deepEqual(S.build({site:{northOffsetDeg:10}}),{status:'absent'});});

test('incompleto: dice qué falta (colocación, cota, terreno o ortofoto de sesión)',()=>{
 const r=S.build({site:{parcel,northOffsetDeg:0},session:{}});assert.equal(r.status,'incomplete');
 for(const k of ['buildingPlacement.horizontal','buildingPlacement.vertical','terrain','orthophoto'])assert.ok(r.missing.includes(k),k);
 const s=S.build({site:site(),session:{terrain:{grid}}});assert.equal(s.status,'incomplete');assert.deepEqual(s.missing,['orthophoto.session']);});

test('licencia restringida o sin atribución bloquea la capa (política existente)',()=>{
 const r=S.build({site:site(0,{terrain:{source:{license:{status:'restricted'},attribution:'X'}}}),session});assert.equal(r.status,'incomplete');assert.ok(r.missing.includes('terrain.licence:restricted'));
 const q=S.build({site:site(0,{orthophoto:{...site().orthophoto,source:{license:{status:'verified'},attribution:''}}}),session});assert.ok(q.missing.includes('orthophoto.licence:missing-attribution'));});

for(const north of [0,37,90])test('posición, escala, orientación y cota en el plano del modelo · norte '+north,()=>{
 const st=site(north),r=S.build({site:st,session});assert.equal(r.status,'ready');const t=r.doc.terrain;
 assert.equal(t.vertices.length,9);assert.equal(t.triangles.length,8);
 // Cada vértice = transformación de RUBIK de la muestra (parcela-local → modelo) y cota − cota cero del modelo.
 const v=t.vertices[4],m=C.parcelToModel(st,{x:0,y:0});near(v[0],m.x);near(v[1],m.y);near(v[2],622-621.35);
 // Escala: dos muestras vecinas a 5 m en el terreno quedan a 5000 mm en el plano, sea cual sea el giro.
 const a=t.vertices[3],b=t.vertices[5];near(Math.hypot(b[0]-a[0],b[1]-a[1]),10000,1e-2);
 // Orientación: con norte 0 el este del terreno es +x del plano; con 90 el este pasa a +y (plan y hacia abajo) o −y según convenio de RUBIK.
 const east=C.parcelToModel(st,{x:1000,y:0}),o=C.parcelToModel(st,{x:0,y:0});near((b[0]-a[0])/10000,(east.x-o.x)/1000,1e-6);near((b[1]-a[1])/10000,(east.y-o.y)/1000,1e-6);
 // Ortofoto: sus esquinas también pasan por la misma transformación.
 const nw=r.doc.orthophoto.cornersPlanMm.nw,mm=C.parcelToModel(st,C.sourceToLocal(parcel.frame,500000,4500020));near(nw[0],mm.x);near(nw[1],mm.y);});

test('la parcela catastral no sale; atribuciones y archivos declarados',()=>{
 const r=S.build({site:site(),session});const json=new TextDecoder().decode(r.files.get(S.FILE));
 assert.equal(r.doc.parcel.exported,false);assert.equal(r.doc.parcel.reference,null);assert.equal(json.includes('1907401VK4810H'),false);assert.equal(json.includes('4500020]]'),false,'sin anillos de la geometría catastral');
 assert.deepEqual(r.doc.attributions,['Sistema Cartográfico Nacional']);assert.deepEqual([...r.files.keys()],[S.FILE,S.ORTHO]);assert.equal(r.files.get(S.ORTHO),session.orthophoto.bytes);});

test('el entorno serializado conserva la ortofoto local y omite coordenadas e identificadores absolutos',()=>{
 const origin=site(37);
 const license={...ok.license,url:'https://creativecommons.org/licenses/by/4.0/'};
 const provenance={...ok,license,sourceId:'ID-INSTANCIA-PRIVADA',sourceUrl:'https://example.test/tiles?bbox=500000,4500000',derivedFrom:'ID-CATASTRAL-PRIVADO'};
 origin.orthophoto.source=provenance;
 origin.terrain.source=provenance;
 origin.terrain.coverageId=provenance.sourceId;
 origin.buildingPlacement={...placement,vertical:{...placement.vertical,source:{type:'derived',derivedFrom:'site.terrain',sourceId:provenance.sourceId,retrievedAt:'2026-01-01T00:00:00Z'}}};
 const result=S.build({site:origin,session});
 assert.equal(result.status,'ready');
 const json=new TextDecoder().decode(result.files.get(S.FILE));
 const doc=JSON.parse(json);
 for(const privateValue of ['500000','4500000','500015','4500010','621.35','sourceExtent','parcelFrame','sourceCrs',
  'example.test','ID-INSTANCIA-PRIVADA','ID-CATASTRAL-PRIVADO'])assert.equal(json.includes(privateValue),false,privateValue);
 assert.deepEqual(doc.orthophoto.source.license,license);
 assert.deepEqual(doc.attributions,[ok.attribution]);
 assert.deepEqual(doc.placement.horizontal,placement.horizontal);
 assert.equal(doc.placement.vertical.source.type,'derived');
 assert.equal(doc.terrain.uv.length,9);
 assert.equal(doc.terrain.triangles.length,8);
 assert.equal(Object.keys(doc.orthophoto.cornersPlanMm).length,4);
 assert.equal(result.files.get(S.ORTHO),session.orthophoto.bytes);
 assert.equal(origin.orthophoto.source.sourceId,provenance.sourceId);
});

test('UV de la ortofoto por vértice con la fórmula del visor (esquina noroeste = 0,0)',()=>{
 const r=S.build({site:site(),session});const uv=r.doc.terrain.uv;assert.equal(uv.length,9);
 // Primer vértice: muestra (500010, 4500015) en la extensión 500000–500030 × 4500000–4500020.
 near(uv[0][0],10/30);near(uv[0][1],5/20);near(uv[8][0],20/30);near(uv[8][1],15/20);});

// ── Entorno urbano (1.1.0): calle de acceso y edificios vecinos de OpenStreetMap en el plano del modelo ──────────────────────
const U=require('../js/urban-context-core.js');
const urbanFixture=()=>{
 // Extracto mínimo en el marco local de la parcela (mm): calle al norte y un edificio vecino al este.
 const model={radiusM:150,centerMm:[0,0],buildings:[{id:'w1',kind:'house',ring:[[25000,-5000],[35000,-5000],[35000,5000],[25000,5000]],heightM:6.5,heightSource:'type-default'}],
  roads:[{id:'w2',name:'Carrer Nord',highway:'residential',widthM:6.5,widthSource:'class-estimate',refs:['1','2'],points:[[-80000,-20000],[80000,-20000]]}],barriers:[],
  counts:{buildings:1,roads:1,namedRoads:1,barriers:0,heightTagged:0,heightFromLevels:0,heightByType:1,excludedOnParcel:0,relationsIgnored:0}};
 const access={...U.access(model,'Carrer Nord',[0,0]),source:'osm'};
 const big={sourceCrs:'EPSG:25830',cols:3,rows:3,cellSizeX:100,cellSizeY:100,noData:null,sampleDomain:{minX:499915,minY:4499910,maxX:500115,maxY:4500110},values:[620,621,622,620,621,622,620,621,622]};
 return {model,access,source:U.osmSource({retrievedAt:'2026-12-08T00:00:00Z'}),orthophoto:{bytes:new Uint8Array([0xff,0xd8,0xff,0xdb]),extent:{minX:499865,minY:4499860,maxX:500165,maxY:4500160},widthPx:1200,heightPx:1200,source:ok},terrain:{grid:big,source:ok,productName:'MDT05',resolutionM:5}};};

test('entorno urbano: 1.1.0 con edificios, calles y acceso en el plano del modelo; terreno y ortofoto ampliados',()=>{
 const st=site(37),u=urbanFixture(),r=S.build({site:st,session,urban:u});assert.equal(r.status,'ready');const d=r.doc;
 assert.equal(d.version,S.URBAN_VERSION);assert.equal(d.terrain.coverage,'urban-context');assert.equal(d.terrain.cols,3);assert.equal(r.files.get(S.ORTHO),u.orthophoto.bytes,'la ortofoto ampliada sustituye a la de la parcela');
 assert.equal(d.orthophoto.widthPx,1200);
 const b=d.urban.buildings[0],m=C.parcelToModel(st,{x:25000,y:-5000});near(b.ringPlanMm[0][0],Math.round(m.x),1);near(b.ringPlanMm[0][1],Math.round(m.y),1);
 assert.equal(b.roofUv.length,4);assert.ok(b.roofUv.every(([uu,vv])=>uu>=0&&uu<=1&&vv>=0&&vv<=1));
 assert.equal(d.access.streetName,'Carrer Nord');assert.equal(d.access.roadWidthM,6.5);assert.equal(d.access.distanceToSiteM,20);
 const sp=C.parcelToModel(st,{x:0,y:-20000});near(d.access.streetPointPlanMm[0],Math.round(sp.x),1);near(d.access.streetPointPlanMm[1],Math.round(sp.y),1);
 assert.deepEqual(d.attributions,['Sistema Cartográfico Nacional',U.ATTRIBUTION]);assert.equal(d.layers.urban.canExport,true);
 const json=new TextDecoder().decode(r.files.get(S.FILE));for(const v of ['1907401VK4810H','500015','4500010','499865','x-urban-context','parcelKey'])assert.equal(json.includes(v),false,v);});

test('sin entorno urbano el documento es exactamente el 1.0.0 de siempre',()=>{
 const a=S.build({site:site(37),session}),b=S.build({site:site(37),session,urban:null});
 assert.equal(a.doc.version,'1.0.0');assert.equal(a.doc.urban,undefined);assert.equal(a.doc.access,undefined);assert.equal(a.doc.terrain.coverage,'parcel');
 assert.deepEqual(new TextDecoder().decode(a.files.get(S.FILE)),new TextDecoder().decode(b.files.get(S.FILE)));});

test('entorno urbano incompleto o sin licencia: dice qué falta y no exporta',()=>{
 const u=urbanFixture();
 assert.deepEqual(S.build({site:site(),session,urban:{...u,terrain:null}}).missing,['urban.terrain']);
 assert.deepEqual(S.build({site:site(),session,urban:{...u,orthophoto:{...u.orthophoto,bytes:null}}}).missing,['urban.orthophoto']);
 assert.deepEqual(S.build({site:site(),session,urban:{...u,model:null}}).missing,['urban.model']);
 assert.ok(S.build({site:site(),session,urban:{...u,source:{...u.source,attribution:''}}}).missing.includes('urban.licence:missing-attribution'));
 // sin colocación sigue faltando lo de siempre
 assert.ok(S.build({site:{parcel,northOffsetDeg:0},session,urban:u}).missing.includes('buildingPlacement.horizontal'));});
