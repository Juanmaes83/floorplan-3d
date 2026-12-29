const I=require('../../js/plan-intake.js');
// RoomPlan: pared con hueco sin muro (dos tramos colineales) altura 2,4 m
const m=(x,y,z,ux,uz)=>[ux,0,uz,0, 0,1,0,0, -uz,0,ux,0, x,y,z,1];
const W=(id,x,z,w,ux,uz,h=2.4)=>({identifier:id,dimensions:[w,h,0],transform:m(x,h/2,z,ux,uz)});
const room={walls:[W('a',1,0,2,1,0),W('b',4.5,0,3,1,0),W('n',3,4,6,1,0),W('o',0,2,4,0,1),W('e',6,2,4,0,1)],doors:[],windows:[{identifier:'w',parentIdentifier:'n',dimensions:[4,1.2,0],transform:m(3,1.5,4,1,0)}],openings:[]};
const r=I.roomPlanToProject(room);console.log(r.project.walls.map(w=>[Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y),w.heightMm].join('x')),r.project.openings.map(o=>[o.kind,o.widthMm,o.sillHeightMm,o.heightMm].join('/')),r.report);
