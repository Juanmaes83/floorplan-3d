const S=process.env.S;const A=require(S+'/t1/js/project-core.js'),M=require(S+'/piedras/js/project-core.js');
const p=JSON.parse(require('fs').readFileSync(S+'/t1/tests/fixtures/tanda1/vivienda.json'));const P=p.project||p;
const id=(P.openings||P.plan?.openings||[])[0]?.id;console.log('versión',P.schemaVersion||P.version,'hueco',id);
let q;try{q=A.setOpeningMarks(P,{[id]:'P1'});q=q.project||q}catch(e){try{q=A.setOpeningMarks(P,[{id,mark:'P1'}]);q=q.project||q}catch(f){console.log(e.message,f.message)}}
console.log('con marca',q&&(q.schemaVersion||q.version));
for(const [n,C] of [['tanda1',A],['mía',M]]) for(const f of ['parseProject','validateProject','migrateProject','normalizeProject']) if(C[f]) try{const r=C[f](f==='parseProject'?JSON.stringify(q):q);console.log(n,f,JSON.stringify(r).slice(0,160))}catch(e){console.log(n,f,'ERROR',e.message.slice(0,200))}
