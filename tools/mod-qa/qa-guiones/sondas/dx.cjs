const R=process.cwd(),I=require(R+'/js/plan-intake.js'),D=require(R+'/vendor/dxf-parser/dxf-parser.js'),fs=require('fs');
for(const n of ['baja','alta']){const {project:p,report:r}=I.dxfToProject(new D().parseSync(fs.readFileSync(R+`/tools/mod-qa/casa-almendro/planos/planta-${n}.dxf`,'latin1')));console.log(n,r.walls,r.paired,JSON.stringify(r.openings),r.rooms,r.roomNames.join(),r.unplaced);
console.log(p.walls.map(w=>[w.start.x-500,w.start.y-500,w.end.x-500,w.end.y-500,w.thicknessMm].join()).join(' | '))}
