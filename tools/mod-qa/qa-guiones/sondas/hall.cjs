const r=process.argv[2]+'/js/',C=require(r+'project-core.js'),Q=require(r+'quantity-core.js');let T={},M={};try{T=require(r+'material-tokens-core.js')}catch(e){console.log('tok',e.message)}try{M=require(r+'moodboard-core.js')}catch(e){console.log('mood',e.message)}
const p=C.initial();console.log('ini',p.walls.length,p.openings.length,Object.keys(p).join());
// solape
if(p.openings.length){const q=C.clone(p),o=C.clone(q.openings[0]);o.id=C.id('opn');q.openings.push(o);try{C.validate(q);console.log('SOLAPE aceptado por el contrato');}catch(e){console.log('SOLAPE rechazado',e.message.slice(0,120));}}
// sourceUrl
for(const u of ['javascript:alert(1)','https://a.es/x']){const q=C.clone(p);q.site=q.site||{};console.log('site',JSON.stringify(q.site).slice(0,100));break;}
const f=Q.home?Q.home(p):null;let two=0,inter=0;for(const w of p.walls){if(w.status==='demolished')continue;const x=Q.wall(p,w.id).quantities;two+=x.wallSurfaceNetAreaM2||0;}
for(const rm of p.rooms){const wf=Q.room(p,rm.id).wallFaces;if(wf?.netAreaM2)inter+=wf.netAreaM2;}
console.log('PINTURA dos caras',two.toFixed(2),'caras que dan a estancia',inter.toFixed(2));
console.log('tok',Object.keys(T).join(),'| mood',Object.keys(M).join());
