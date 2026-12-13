'use strict';
// Recreate only the three local test inputs. Refuse existing directories.
const fs=require('node:fs'),path=require('node:path');
const output=path.resolve(process.argv[2]);
fs.mkdirSync(output);
function save(name,project){
  require('../../js/project-core').validate(project);
  fs.writeFileSync(path.join(output,name+'.json'),JSON.stringify(project),{flag:'wx'});
}
save('demo',require('../../js/project-core').initial());
const studio=structuredClone(require('../../docs/contracts/examples/floorplan-project-v1.example.json'));
delete studio.objects[1].assetRef;
studio.objects[1].position.y=3300;
save('studio',studio);
const wide=structuredClone(studio);
wide.id='prj_benchWide';
wide.scale={confidence:'estimated',method:'template'};
wide.sourceImages=[];
wide.measurements=[];
for(const point of [...wide.walls.flatMap(w=>[w.start,w.end]),...wide.rooms.flatMap(r=>r.polygon)])
  if(point.x>=4100)point.x+=1600;
wide.objects[0].position.x=4550;
wide.objects[1].position.x=1750;
wide.objects[2].position.x+=1600;
save('wide',wide);
