'use strict';
/* QA-10 · la etiqueta solo se compara con lo que puede tocar: mismo resultado y coste que no crece con la planta. */
const {test}=require('node:test'),assert=require('node:assert/strict');const B=require('../js/building-core.js');
const box={left:600,right:600,above:200,below:300},sq=(x,y,w,h=w)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
test('lo lejano no cambia el anclaje ni se paga',()=>{
 let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 for(let k=0;k<60;k++){const room=sq(0,0,3000+rnd()*3000),at={x:room[2].x*(.3+rnd()*.4),y:room[2].y*(.3+rnd()*.4)},zones=[sq(rnd()*3000,rnd()*3000,900)],prefer=[[sq(rnd()*4000,rnd()*4000,700),sq(rnd()*4000-800,rnd()*4000,1200)]];
  const far=[...Array(300)].map((_,i)=>sq(20000+i*900,rnd()*50000,800));
  assert.deepEqual(B.labelAnchor(room,at,box,[...zones,...far],{prefer:[[...prefer[0],...far]]}),B.labelAnchor(room,at,box,zones,{prefer}));}
 const room=sq(0,0,4000),zone=[sq(1500,1500,900)],time=far=>{const z=[...zone,...[...Array(far)].map((_,i)=>sq(20000+i*900,0,800))],s=process.hrtime.bigint();for(let i=0;i<20;i++)B.labelAnchor(room,{x:2000,y:2000},box,z);return Number(process.hrtime.bigint()-s);};
 time(0);const near=Math.min(...[1,2,3].map(()=>time(0))),many=Math.min(...[1,2,3].map(()=>time(2000)));assert.ok(many<near*8,`2.000 obstáculos lejanos: ×${(many/near).toFixed(1)}`);});
