// Proveedor del extracto OSM: Overpass desde el navegador (sin credenciales ni referrer, servidor alternativo ante fallo, límite
// de tamaño, cancelación) y archivo aportado por el profesional. Nunca lanza. Red simulada.
const {test}=require('node:test'),assert=require('node:assert/strict');
const P=require('../js/osm-urban-provider.js');
const area={lat:38.366795,lon:-0.457539,radiusM:150};
const res=(status,body,type='application/json')=>({ok:status>=200&&status<300,status,headers:{get:k=>k.toLowerCase()==='content-type'?type:null},text:async()=>body});
const now=()=>new Date('2026-12-08T10:00:00Z');

test('consulta Overpass: POST sin credenciales ni referrer, edificios, calles y muros en el radio',async()=>{
 const calls=[];const r=await P.fetchArea(area,{now,fetch:async(u,o)=>{calls.push([u,o]);return res(200,'{"elements":[]}');}});
 assert.equal(r.status,'available');assert.equal(r.providerId,'osm-overpass');assert.equal(r.source.retrievedAt,'2026-12-08T10:00:00.000Z');assert.equal(r.source.host,'overpass-api.de');
 const [u,o]=calls[0];assert.equal(u,P.ENDPOINTS[0]);assert.equal(o.method,'POST');assert.equal(o.credentials,'omit');assert.equal(o.referrerPolicy,'no-referrer');assert.equal(o.redirect,'error');
 const q=decodeURIComponent(o.body.slice(5));assert.match(q,/way\["building"\]\(around:150,38\.366795,-0\.457539\)/);assert.match(q,/way\["highway"\]\(around:188,/);assert.match(q,/barrier/);});

test('servidor alternativo ante error, respuesta no JSON o error de ejecución; «unavailable» si fallan todos',async()=>{
 let n=0;const r=await P.fetchArea(area,{now,fetch:async()=>[res(504,'x'),res(200,'<html>','text/html'),res(200,'{"remark":"runtime error: timeout","elements":[]}'),res(200,'{"elements":[1]}')][n++]||res(500,'') ,endpoints:['https://a.test/i','https://b.test/i','https://c.test/i','https://d.test/i']});
 assert.equal(r.status,'available');assert.equal(r.source.host,'d.test');assert.deepEqual(r.tried.map(t=>t.status),[504,200,'service-error']);
 const f=await P.fetchArea(area,{fetch:async()=>{throw new TypeError('Failed to fetch');}});assert.equal(f.status,'unavailable');assert.equal(f.reason,'network-unavailable');assert.equal(f.tried.length,P.ENDPOINTS.length);
 const big=await P.fetchArea(area,{fetch:async()=>res(200,'{"elements":['+' '.repeat(P.MAX_BYTES)+']}'),endpoints:['https://a.test/i']});assert.equal(big.status,'unavailable');assert.equal(big.tried[0].status,'too-large');});

test('cancelación y entradas no válidas',async()=>{
 const c=new AbortController();c.abort();assert.equal((await P.fetchArea(area,{signal:c.signal,fetch:async()=>res(200,'{"elements":[]}')})).status,'cancelled');
 const c2=new AbortController();const r=await P.fetchArea(area,{signal:c2.signal,fetch:(u,o)=>new Promise((_,rej)=>{o.signal.addEventListener('abort',()=>rej(new Error('abort')));c2.abort();})});assert.equal(r.status,'cancelled');
 assert.equal((await P.fetchArea({lat:NaN,lon:0,radiusM:100})).reason,'urban-area-invalid');assert.equal((await P.fetchArea({...area,radiusM:5000})).reason,'urban-area-invalid');
 assert.equal((await P.fetchArea(area,{fetch:null})).status,'unavailable');});

test('archivo del profesional: no sale del navegador; tamaño máximo; nunca lanza',async()=>{
 const ok=await P.fromFile({size:20,text:async()=>'<osm version="0.6"/>'},{now});assert.equal(ok.status,'available');assert.equal(ok.providerId,'osm-file');assert.equal(ok.text,'<osm version="0.6"/>');
 assert.equal((await P.fromFile({size:P.MAX_BYTES+1,text:async()=>''})).reason,'urban-osm-too-large');
 assert.equal((await P.fromFile({size:1,text:async()=>{throw new Error('x');}})).reason,'urban-osm-invalid');assert.equal((await P.fromFile(null)).status,'invalid');});
