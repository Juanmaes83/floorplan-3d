const {run,sum}=require('./lib.cjs'),fs=require('fs');const D=__dirname+'/ifc/';
run(async page=>{for(const f of fs.readdirSync(D).filter(f=>f.endsWith('.ifc')&&(!process.argv[2]||f.includes(process.argv[2]))))try{
 const r=await page.evaluate(t=>Q.read(t),fs.readFileSync(D+f,'utf8'));
 console.log('\n== '+f,r.bases.map(b=>+b.toFixed(3)),'| avisos:',r.losses||'(ninguno)');
 for(const x of sum(r)){console.log(' base',Math.round(x.base),'estancias',x.rooms);const p=r.floors.find((_,i)=>r.bases[i]===x.base).project;p.walls.forEach((w,i)=>console.log('  M'+i,x.walls[i],'L',Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y).toFixed(1)));console.log('  H',x.op.join(' | '),'\n  sup',p.rooms.map(r=>Math.abs(r.polygon.reduce((s,a,i)=>{const b=r.polygon[(i+1)%r.polygon.length];return s+a.x*b.y-b.x*a.y;},0)/2e6).toFixed(3)).join());}
}catch(e){console.log('\n== '+f,'EXC',e.message.split('\n')[0]);}});
