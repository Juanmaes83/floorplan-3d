const I=require('../../js/plan-intake.js'),P=require('../../vendor/dxf-parser/dxf-parser.js'),fs=require('fs');
(async()=>{for(const n of ['mm0','cm0','m30','m_sin'])try{const {project:p,report:r}=await I.dxfFromText(fs.readFileSync(__dirname+`/dxf-${n}.dxf`,'utf8'),{name:n,parse:t=>new P().parseSync(t)});
console.log(n,p.walls.map(w=>[w.start.x,w.start.y,w.end.x,w.end.y,w.thicknessMm,'L'+Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y).toFixed(1)].join()),p.openings.map(o=>[o.kind,o.offsetMm,o.widthMm].join('/')),r.rooms,r.unplaced,r.units);}catch(e){console.log(n,'EXC',e.message);}})();
