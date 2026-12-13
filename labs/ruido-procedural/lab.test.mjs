import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {bakeNoise,FAMILIES,seamStats,CATALOG} from './recetas-ruido.mjs';
const catalog=JSON.parse(readFileSync(new URL('../../assets/materials/catalog.json',import.meta.url))).entries;
const mean=[150,130,110];
test('FastNoise Lite 1.1.1 MIT, original npm bytes',()=>{
 const bytes=readFileSync(new URL('vendor/FastNoiseLite-1.1.1.mjs',import.meta.url));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'83cdfcdc9f65e02b4a8ea6fc157283119379b316b28b0021e9cc0f4d15de01bb');
});
test('Reject unsafe dimensions, missing colour and unknown recipes',()=>{
 for(const args of [['other',mean],['granite',null],['slate',mean,{x:Infinity,y:1}],['marble',mean,undefined,{size:0}]])assert.throws(()=>bakeNoise(...args));
});
for(const f of FAMILIES){
 const e=catalog.find(t=>t.id===CATALOG[f]);
 test(f+' · deterministic and bounded',()=>{
  assert.deepEqual(Object.keys(e.maps),['baseColor']);
  const make=()=>bakeNoise(f,mean,e.repeatMm,{size:256});
  const a=make(),b=make();
  for(const key of ['color','height','normal','roughness'])assert.deepEqual(a[key],b[key]);
  assert.ok(a.height.every(x=>Number.isFinite(x)&&Math.abs(x)<.005));
  const peak=a.normal.reduce((m,v,i)=>i%4<2?Math.max(m,Math.abs(v-127.5)):m,0);
  // Preserve the measured limitation of polished recipes. Do not infer visible relief from roughness.
  if(f==='granite'||f==='marble') assert.equal(peak,.5);
  else assert.ok(peak>.5);
  assert.ok(new Set(a.roughness.filter((_,i)=>i%4===1)).size>5);
 });
 for(const repeat of [e.repeatMm,{x:1200,y:600}])test(f+' · periodic vs raw '+repeat.x+'x'+repeat.y,()=>{
  const b=bakeNoise(f,mean,repeat),raw=bakeNoise(f,mean,repeat,{seamless:false});
  for(const [key,c] of [['height',1],['color',4],['roughness',4]]){
   const s=seamStats(b[key],512,c);
   assert.ok(s.rank<.99,key+' rank '+s.rank);
   assert.ok(s.ratio<seamStats(raw[key],512,c).ratio,key);
  }
 });
}
