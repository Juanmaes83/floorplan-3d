// NAV-3D Waypoint · núcleo puro: estados, ruta desde la posición actual, desvío, llegada, invalidación y guía.
'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const W=require('../js/nav3d-waypoint.js'),Route=require('../js/presentation-route.js'),Core=require('../js/project-core.js'),reference=require('../js/reference-project.js');
const geometry=Core.geometry(reference),entry=geometry.doors.find(d=>d.entry);
const near=c=>({x:c[0]+0,y:c[1]+0,dx:1,dy:0});
const startPose=()=>{const room=geometry.rooms.find(r=>W.inside(r.poly,...entry.rect.center))||geometry.rooms.find(r=>r.id!=='rom_master');const c=room.poly.reduce((a,p)=>[a[0]+p[0]/room.poly.length,a[1]+p[1]/room.poly.length],[0,0]);return {...near(c),roomId:room.id};};

test('NAV-01 estados: solo transiciones válidas; nada pasa de «sin destino» a «navegando»',()=>{
 assert.deepEqual(W.STATES,['none','selected','computing','ready','navigating','arrived','unreachable','invalidated','cancelled']);
 assert.equal(W.next('none','select'),'selected');assert.equal(W.next('selected','compute'),'computing');assert.equal(W.next('computing','ready'),'ready');
 assert.equal(W.next('ready','move'),'navigating');assert.equal(W.next('navigating','arrived'),'arrived');assert.equal(W.next('navigating','deviate'),'computing');
 assert.equal(W.next('navigating','invalidate'),'invalidated');assert.equal(W.next('arrived','cancel'),'cancelled');assert.equal(W.next('cancelled','reset'),'none');
 for(const [s,e] of [['none','move'],['none','arrived'],['computing','move'],['unreachable','move'],['cancelled','move'],['invalidated','arrived']])assert.equal(W.next(s,e),null,`${s} --${e}--> rechazado`);
 for(const s of W.STATES)for(const to of Object.values(W.TRANSITIONS[s]))assert.ok(W.STATES.includes(to));
});

test('NAV-02/03 ruta desde la posición ACTUAL (no desde la entrada), interior y con margen',()=>{
 const pose=startPose();assert.notEqual(pose.roomId,'rom_master');
 const r=W.planFrom({project:reference,geometry,pose,target:{roomId:'rom_master',levelId:null},planner:Route});
 assert.equal(r.state,'ready',JSON.stringify(r));assert.ok(r.route.path.length>2);assert.ok(r.route.lengthMm>1000);
 assert.ok(Math.hypot(r.route.points[0].x-pose.x,r.route.points[0].y-pose.y)<=1200,'empieza junto al visitante');
 const room=geometry.rooms.find(x=>x.id==='rom_master'),end=r.route.points.at(-1);assert.ok(W.inside(room.poly,end.x,end.y),'termina dentro del destino');
 // Desde otro punto la ruta es otra: el origen cuenta.
 const starts=geometry.rooms.filter(x=>x.id!=='rom_master'&&x.id!==pose.roomId).map(x=>{const c=x.poly.reduce((a,p)=>[a[0]+p[0]/x.poly.length,a[1]+p[1]/x.poly.length],[0,0]);return W.planFrom({project:reference,geometry,pose:near(c),target:{roomId:'rom_master'},planner:Route});}).filter(x=>x.state==='ready');
 assert.ok(starts.length>0,'hay otra estancia con camino');assert.notDeepEqual(starts[0].route.points[0],r.route.points[0]);
});

test('NAV-08 ruta imposible: estado inaccesible con motivo y alternativas, nunca un salto silencioso',()=>{
 const pose=startPose(),aerial=Route.plan(reference,geometry,'rom_kitchen');assert.equal(aerial.kind,'aerial','la cocina del ejemplo no tiene paso a pie');
 const r=W.planFrom({project:reference,geometry,pose,target:{roomId:'rom_kitchen'},planner:Route});
 if(r.state==='unreachable'){assert.ok(r.alternatives.includes('direct'));assert.equal(r.route,undefined);
  const text=W.guidance({state:'unreachable',label:'Cocina',code:r.code});assert.match(text,/No hay camino a pie hasta Cocina/);assert.match(text,/No te hemos movido/);}
 const blocked=W.planFrom({project:reference,geometry,pose,target:{roomId:'rom_master'},planner:{plan:()=>({kind:'aerial',code:'obstructed'})}});
 assert.equal(blocked.state,'unreachable');assert.deepEqual(blocked.alternatives,['open_doors','direct']);
 assert.equal(W.planFrom({project:reference,geometry,pose:null,target:{roomId:'rom_master'},planner:Route}).code,'no_pose');
 assert.equal(W.planFrom({project:reference,geometry,pose,target:{roomId:'nope'},planner:Route}).code,'no_room');
 assert.equal(W.planFrom({project:reference,geometry,pose,target:{roomId:'rom_master'},planner:{plan:()=>{throw Error('x');}}}).code,'planner_error');
});

test('NAV-09 multiplanta: destino en otra planta → sin escaleras inventadas; alternativas explícitas',()=>{
 const r=W.planFrom({project:reference,geometry,pose:startPose(),target:{roomId:'rom_master',levelId:'L2'},activeLevelId:'L1',planner:Route});
 assert.equal(r.state,'unreachable');assert.equal(r.code,'other_level');assert.deepEqual(r.alternatives,['direct','change_level']);
 assert.match(W.guidance({state:'unreachable',label:'Dormitorio',code:'other_level'}),/otra planta.*escaleras/);
 assert.match(W.guidance({state:'unreachable',label:'Bedroom',code:'other_level',lang:'en'}),/another level.*stairs/);
});

test('NAV-05/06 progreso: restante, giro relativo a la mirada, desvío y llegada',()=>{
 const route={path:[{x:0,y:0},{x:4000,y:0},{x:4000,y:4000}]},poly=[[3500,3500],[4500,3500],[4500,4500],[3500,4500]];
 const p=W.progress(route,{x:500,y:50,dx:1,dy:0},poly);assert.equal(p.arrived,false);assert.equal(p.deviated,false);assert.equal(p.turn,'ahead');assert.ok(Math.abs(p.remainingMm-7550)<120,String(p.remainingMm));
 assert.equal(W.progress(route,{x:3800,y:0,dx:1,dy:0},poly).turn,'right','hacia +x, el +y (abajo en el plano) queda a la derecha');
 assert.equal(W.progress(route,{x:3800,y:0,dx:-1,dy:0},poly).turn,'left');
 assert.equal(W.progress(route,{x:500,y:0,dx:-1,dy:0},poly).turn,'back');
 const off=W.progress(route,{x:2000,y:1500,dx:1,dy:0},poly);assert.equal(off.deviated,true);assert.equal(off.offPathMm,1500);
 const at=W.progress(route,{x:4000,y:4000,dx:0,dy:1},poly);assert.equal(at.arrived,true);assert.equal(at.remainingMm,0);
 assert.equal(W.progress(route,null,poly).valid,false);assert.equal(W.progress(route,{x:1,y:1,dx:0,dy:0},poly).turn,'ahead'.replace('ahead','unknown'));
});

test('PERF-01 recálculo por desvío con límite de frecuencia (no por fotograma)',()=>{
 assert.equal(W.shouldReplan({deviated:false,now:10000,lastPlanAt:0}),false);
 assert.equal(W.shouldReplan({deviated:true,now:1000,lastPlanAt:0}),false);
 assert.equal(W.shouldReplan({deviated:true,now:1500,lastPlanAt:0}),true);
 let plans=0,last=-Infinity;for(let f=0;f<600;f++){const now=f*16.7;if(W.shouldReplan({deviated:true,now,lastPlanAt:last})){plans++;last=now;}}
 assert.ok(plans<=7,`10 s desviado a 60 fps → ${plans} cálculos`);
 const pose=startPose(),t0=performance.now();W.planFrom({project:reference,geometry,pose,target:{roomId:'rom_master'},planner:Route});
 assert.ok(performance.now()-t0<400,'un cálculo cabe en un gesto');
});

test('NAV-10 invalidación: cambian proyecto, planta, geometría o puertas → otra firma',()=>{
 const doors=geometry.doors.map(d=>({id:d.id,open:true})),base={projectId:'p',levelId:'L1',geometry,doorStates:doors},s=W.signature(base);
 assert.equal(W.signature(structuredClone(base)),s,'estable');
 assert.notEqual(W.signature({...base,projectId:'q'}),s);assert.notEqual(W.signature({...base,levelId:'L2'}),s);
 assert.notEqual(W.signature({...base,doorStates:doors.map((d,i)=>i?d:{...d,open:false})}),s);
 const g=structuredClone(geometry);g.walls[0].center=[g.walls[0].center[0]+500,g.walls[0].center[1]];assert.notEqual(W.signature({...base,geometry:g}),s);
 const g2=structuredClone(geometry);g2.rooms.pop();assert.notEqual(W.signature({...base,geometry:g2}),s);
});

test('NAV-11 guía en ES/EN sin chino y alternativas con nombre',()=>{
 const p={valid:true,remainingMm:6240,turn:'left'};
 assert.equal(W.guidance({state:'navigating',label:'Cocina',progress:p}),'Cocina · 6,2 m · gira a la izquierda');
 assert.equal(W.guidance({state:'navigating',label:'Kitchen',progress:p,lang:'en'}),'Kitchen · 6.2 m · turn left');
 assert.match(W.guidance({state:'ready',label:'Cocina',progress:p,closedDoors:1}),/puerta cerrada en el camino/);
 assert.equal(W.guidance({state:'arrived',label:'Cocina'}),'Has llegado a Cocina.');
 assert.match(W.guidance({state:'invalidated',label:'Cocina'}),/ya no es válido/);
 assert.equal(W.alternativeLabel('direct'),'Ir directamente (salto de cámara)');assert.equal(W.alternativeLabel('change_level','en'),'Change level');
 for(const s of W.STATES)for(const lang of ['es','en'])assert.doesNotMatch(W.guidance({state:s,label:'X',progress:p,code:'obstructed',lang}),/[㐀-鿿]/);
});
