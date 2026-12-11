// Sesión del entorno urbano ('urban'): exige ortofoto (Blob), terreno y modelo; vive mientras la PARCELA no cambie (no depende
// de la ortofoto/terreno de la parcela) y su URL se revoca al sustituirlo, quitarlo o cambiar de proyecto.
const {test}=require('node:test'),assert=require('node:assert/strict');const R=require('../js/territory-runtime.js');
const parcel={reference:'1907401VK4810H',frame:{originX:1,originY:2}};
const urban=()=>({model:{counts:{}},orthophoto:{blob:new Blob([new Uint8Array([1])])},terrain:{grid:{cols:1,rows:1}}});
test('urban: requisitos, parcela como única dependencia y URLs revocadas',()=>{
 const revoked=[];let n=0;const s=R.create({makeURL:()=>'blob:'+(n++),revokeURL:u=>revoked.push(u)});
 assert.throws(()=>s.set('urban',null,urban()),/does not match/,'sin parcela sincronizada');
 s.sync('a',{parcel});
 assert.throws(()=>s.set('urban',null,{...urban(),model:null}),/requires orthophoto, terrain and model/);
 assert.throws(()=>s.set('urban',null,{...urban(),orthophoto:{blob:'x'}}),/requires orthophoto, terrain and model/);
 const a=s.set('urban',null,urban());assert.equal(a.url,'blob:0');
 s.sync('a',{parcel,orthophoto:{source:{retrievedAt:'otra'}},terrain:{x:1}});assert.ok(s.get('urban'),'guardar ortofoto o terreno de la parcela no lo invalida');
 s.set('urban',null,urban());assert.deepEqual(revoked,['blob:0'],'sustituirlo revoca la URL anterior');
 s.sync('a',{parcel:{...parcel,reference:'0000000AA0000A'}});assert.equal(s.get('urban'),null,'otra parcela: fuera');assert.deepEqual(revoked,['blob:0','blob:1']);
 s.sync('a',{parcel});s.set('urban',null,urban());s.sync('b',{parcel});assert.equal(s.get('urban'),null,'otro proyecto: fuera');
 s.sync('b',{parcel});s.set('urban',null,urban());s.clear('urban');assert.equal(s.get('urban'),null);});
