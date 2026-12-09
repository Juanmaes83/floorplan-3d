// «Desde el paisaje» · entorno urbano (OpenStreetMap): lectura segura del extracto, edificios vecinos con altura declarada,
// calles y anchura por clase, retirada de lo que ocupa la parcela, calle de acceso y recorrido de llegada, metadatos sin la
// referencia catastral y licencia ODbL aceptada por la política de exportación existente. Sin red.
const {test}=require('node:test'),assert=require('node:assert/strict');
const U=require('../js/urban-context-core.js'),Policy=require('../js/territory-export-policy.js');
// Marco sintético: 1e-5° ≈ 1 m (mm = grados·1e8), y hacia el sur como RUBIK. Origen en (lon 0, lat 0).
const toLocal=(lon,lat)=>[lon*1e8,-lat*1e8];
const node=(id,x,y)=>`<node id="${id}" lat="${(y/1e5).toFixed(7)}" lon="${(x/1e5).toFixed(7)}"/>`;
const way=(id,refs,tags)=>`<way id="${id}">${refs.map(r=>`<nd ref="${r}"/>`).join('')}${Object.entries(tags).map(([k,v])=>`<tag k="${k}" v="${v}"/>`).join('')}</way>`;
// Parcela 20×20 m centrada en el origen; calle «Carrer Nord» (y=+20 m, norte) de oeste a este en dos tramos; calle «Camí Sud» a 60 m;
// edificio vecino al este (con building:levels=3), otro al oeste (height=9 m), uno SOBRE la parcela (se retira) y uno a 400 m (fuera de radio).
function sample({extra=''}={}){
 const n=[node(1,-80,20),node(2,0,20),node(3,80,20),node(4,-80,-60),node(5,80,-60),
  node(10,25,-5),node(11,35,-5),node(12,35,5),node(13,25,5),
  node(20,-40,-5),node(21,-28,-5),node(22,-28,5),node(23,-40,5),
  node(30,-4,-4),node(31,4,-4),node(32,4,4),node(33,-4,4),
  node(40,400,0),node(41,410,0),node(42,410,10),node(43,400,10),node(50,5,-12),node(51,5,12),node(52,60,-20),node(53,60,20)].join('');
 const w=[way(100,[1,2],{highway:'residential',name:'Carrer Nord'}),way(101,[2,3],{highway:'residential',name:'Carrer Nord'}),way(102,[4,5],{highway:'tertiary',name:'Camí Sud',lanes:'3'}),
  way(200,[10,11,12,13,10],{building:'house','building:levels':'3'}),way(201,[20,21,22,23,20],{building:'yes',height:'9 m'}),way(202,[30,31,32,33,30],{building:'house'}),
  way(203,[40,41,42,43,40],{building:'yes'}),way(300,[50,51],{barrier:'wall'}),way(301,[52,53],{barrier:'fence'})].join('');
 return `<?xml version="1.0" encoding="UTF-8"?><osm version="0.6"><bounds minlat="-0.001" minlon="-0.001" maxlat="0.001" maxlon="0.001"/>${n}${w}<relation id="9"/>${extra}</osm>`;
}
const parcelRings=[[[-10000,-10000],[10000,-10000],[10000,10000],[-10000,10000]]];
const model=()=>U.build({osm:U.parseOsm(sample()),toLocal,parcelRings,centerMm:[0,0],radiusM:150});

test('lee XML de openstreetmap.org y JSON de Overpass con el mismo resultado',()=>{
 const x=U.parseOsm(sample());assert.equal(x.nodes.size,25);assert.equal(x.ways.length,9);assert.equal(x.relations,1);assert.ok(x.bounds);
 const json={elements:[...x.nodes].map(([id,[lon,lat]])=>({type:'node',id:Number(id),lon,lat})).concat(x.ways.map(w=>({type:'way',id:Number(w.id),nodes:w.refs.map(Number),tags:w.tags})),[{type:'relation',id:9}])};
 const j=U.parseOsm(JSON.stringify(json));assert.equal(j.nodes.size,25);assert.deepEqual(j.ways.map(w=>w.tags),x.ways.map(w=>w.tags));
 const a=U.build({osm:x,toLocal,parcelRings,centerMm:[0,0]}),b=U.build({osm:j,toLocal,parcelRings,centerMm:[0,0]});assert.deepEqual(a.counts,b.counts);});

test('rechaza lo que no es un extracto OSM, entidades XML, vacíos y tamaños excesivos (motivo explícito)',()=>{
 const reason=fn=>{try{fn();return null;}catch(e){return e.reason;}};
 assert.equal(reason(()=>U.parseOsm('<html>hola</html>')),'urban-osm-invalid');
 assert.equal(reason(()=>U.parseOsm('<!DOCTYPE osm [<!ENTITY x "y">]><osm version="0.6"></osm>')),'urban-osm-invalid');
 assert.equal(reason(()=>U.parseOsm('<osm version="0.6"></osm>')),'urban-osm-empty');
 assert.equal(reason(()=>U.parseOsm('{"elements":5}')),'urban-osm-invalid');
 assert.equal(reason(()=>U.parseOsm('<osm version="0.6">'+' '.repeat(U.LIMITS.bytes)+'</osm>')),'urban-osm-too-large');
 assert.equal(reason(()=>U.build({osm:null,toLocal,centerMm:[0,0]})),'urban-input-invalid');});

test('edificios vecinos: altura por etiqueta, por plantas o por tipo (siempre declarada); fuera la parcela y el radio',()=>{
 const m=model(),by=id=>m.buildings.find(b=>b.id===id);
 assert.deepEqual([by('w200').heightM,by('w200').heightSource],[9.5,'levels']);
 assert.deepEqual([by('w201').heightM,by('w201').heightSource],[9,'height']);
 assert.equal(by('w202'),undefined,'el edificio sobre la parcela se retira: la ocupa el proyecto');
 assert.equal(by('w203'),undefined,'fuera del radio');
 assert.equal(m.counts.excludedOnParcel,2,'edificio y muro que cruzan la parcela');assert.equal(m.counts.relationsIgnored,1);assert.equal(m.counts.heightFromLevels,1);assert.equal(m.counts.heightTagged,1);
 for(const b of m.buildings)assert.ok(U._geom.area2(b.ring)>0,'contorno orientado de forma estable');
 assert.deepEqual(m.barriers.map(b=>[b.id,b.kind,b.heightM]),[['w301','fence',U.BARRIER_HEIGHT?.fence??1.6]],'el muro que cruza la parcela (sin nodos dentro) se retira; la valla vecina se conserva');});

test('calles: anchura por clase (estimación declarada) o por carriles; tramos con el mismo nombre se unen',()=>{
 const m=model(),nord=m.roads.filter(r=>r.name==='Carrer Nord'),sud=m.roads.find(r=>r.name==='Camí Sud');
 assert.equal(nord.length,2);assert.equal(nord[0].widthM,U.ROAD_WIDTH.residential);assert.equal(nord[0].widthSource,'class-estimate');
 assert.equal(sud.widthM,9.6,'3 carriles × 3,2 m');
 const ch=U.chains(m.roads,'Carrer Nord');assert.equal(ch.length,1);assert.deepEqual(ch[0].ids.sort(),['w100','w101']);assert.equal(ch[0].pts.length,3);});

test('calle de acceso: la más cercana primero; recorrido de llegada hasta el punto más cercano y sentido contrario',()=>{
 const m=model(),st=U.streets(m,[0,0]);
 assert.deepEqual(st.map(s=>[s.name,s.distanceM]),[['Carrer Nord',20],['Camí Sud',60]]);
 const a=U.access(m,'Carrer Nord',[0,0]),b=U.access(m,'Carrer Nord',[0,0],{reverse:true});
 assert.deepEqual(a.streetPointMm,[0,-20000]);assert.equal(a.distanceM,20);assert.equal(a.lengthM,70);assert.deepEqual(a.pathMm.at(-1),[0,-20000]);
 assert.notDeepEqual(a.pathMm[0],b.pathMm[0]);assert.equal(Math.sign(a.pathMm[0][0]),-Math.sign(b.pathMm[0][0]),'llega desde el otro extremo');
 assert.equal(U.access(m,'No existe',[0,0]),null);
 // Tramo corto: la calle acaba cerca del punto de acceso por los dos lados.
 const short=U.build({osm:U.parseOsm(`<osm version="0.6">${node(1,-10,20)}${node(2,10,20)}${way(1,[1,2],{highway:'residential',name:'Corta'})}</osm>`),toLocal,centerMm:[0,0]});
 assert.equal(U.access(short,'Corta',[0,0]).short,true);
 // Calles con nombre a más de 90 m no son candidatas.
 assert.deepEqual(U.streets(U.build({osm:U.parseOsm(`<osm version="0.6">${node(1,-10,120)}${node(2,10,120)}${way(1,[1,2],{highway:'residential',name:'Lejos'})}</osm>`),toLocal,centerMm:[0,0]}),[0,0]),[]);});

test('metadatos del proyecto: pequeños, sin la referencia catastral y «stale» si cambia la parcela',()=>{
 const parcel={reference:'1907401VK4810H',sourceCrs:'EPSG:25830',frame:{originX:500015,originY:4500010},sourceGeometry:{polygons:[{rings:[[[500000,4500000],[500030,4500000],[500030,4500020],[500000,4500020]]]}]}};
 const m=model(),acc=U.access(m,'Carrer Nord',[0,0]),ext=U.toExtension({parcel,radiusM:150,extent:U.extentAround(parcel,150),sources:{osm:U.osmSource({retrievedAt:'2026-12-08T00:00:00Z'})},counts:m.counts,access:{...acc,source:'osm'}});
 const json=JSON.stringify(ext);assert.equal(json.includes('1907401VK4810H'),false);assert.ok(json.length<2000,json.length);
 assert.match(ext.parcelKey,/^p[0-9a-f]{8}$/);assert.deepEqual(ext.access,{streetName:'Carrer Nord',reverse:false,source:'osm'});
 const project={site:{parcel},extensions:{[U.KEY]:ext}};assert.equal(U.fromProject(project).stale,false);
 assert.equal(U.fromProject({site:{parcel:{...parcel,reference:'0000000AA0000A'}},extensions:{[U.KEY]:ext}}).stale,true);
 assert.equal(U.fromProject({site:{parcel},extensions:{[U.KEY]:{...ext,version:99}}}),null);
 assert.throws(()=>U.toExtension({parcel:null}),/urban-requires-parcel/);
 const e=U.extentAround(parcel,999);assert.equal(e.radiusM,U.LIMITS.radiusM.max);assert.equal(e.maxX-e.minX,2*U.LIMITS.radiusM.max);});

test('licencia ODbL con atribución: exportable con la política existente; sin atribución, no',()=>{
 const src=U.osmSource();assert.equal(Policy.layer(src,true).canExport,true);assert.deepEqual(Policy.attributions([Policy.layer(src,true)]),[U.ATTRIBUTION]);
 assert.equal(Policy.layer({...src,attribution:''},true).canExport,false);});
