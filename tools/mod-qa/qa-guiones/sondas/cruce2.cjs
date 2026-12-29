const S=process.env.S;const A=require(S+'/t1/js/project-core.js'),M=require(S+'/piedras/js/project-core.js');
const P0=JSON.parse(require('fs').readFileSync(S+'/t1/tests/fixtures/tanda1/vivienda.json'));const P=P0.project||P0;
let q=A.setOpeningMarks(P,{'opn_v-salon':'V1'});q=q.project||q;
console.log(Object.keys(M).filter(k=>/valid|parse|import|migr|read|load|normal/i.test(k)));
const run=(t,C,x)=>{for(const f of ['validateProject','validate','importProject','migrateProject','parse']) if(typeof C[f]==='function')try{const r=C[f](x);console.log(t,f,JSON.stringify(r)?.slice(0,170))}catch(e){console.log(t,f,'RECHAZA:',e.message.slice(0,220))}};
run('proyecto con marca -> tanda1',A,q);run('proyecto con marca -> piedras',M,q);
const m=structuredClone(P);m.extensions={...m.extensions,'x-rubik-carpentry':{schema:1,marks:{'opn_v-salon':'V9'}}};run('marcas de piedras -> tanda1',A,m);
