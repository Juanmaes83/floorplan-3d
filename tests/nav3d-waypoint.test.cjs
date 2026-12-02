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

// Auditoría NAV-3D (P0): la firma debe cambiar con TODO lo que cambia una ruta, no solo con recuentos.
test('NAV-10b invalidación completa: rotación de muro, vértice de estancia, puertas, ventanas y mobiliario',()=>{
 const doors=geometry.doors.map(d=>({id:d.id,open:true})),base=()=>({project:structuredClone(reference),projectId:reference.id,levelId:null,geometry:structuredClone(geometry),doorStates:doors});
 const s0=W.signature(base());assert.equal(W.signature(base()),s0,'estable');
 const cases={
  'rotación de un muro (mismo centro y largo)':b=>{b.geometry.walls[0].angle=(b.geometry.walls[0].angle||0)+0.2;},
  'vértice de una estancia (mismo número de vértices)':b=>{b.geometry.rooms[0].poly[0]=[b.geometry.rooms[0].poly[0][0]+300,b.geometry.rooms[0].poly[0][1]];},
  'ancho de una puerta (mismo centro)':b=>{b.geometry.doors[0].rect.spanMm+=200;},
  'altura de una puerta':b=>{b.geometry.doors[0].height=1.5;},
  'una ventana':b=>{if(!b.geometry.windows.length)b.geometry.windows.push({center:[0,0],angle:0,spanMm:900,thickness:150});else b.geometry.windows[0].spanMm+=100;},
  'mobiliario movido':b=>{b.project.objects[0].position={x:b.project.objects[0].position.x+500,y:b.project.objects[0].position.y};},
  'mobiliario girado':b=>{b.project.objects[0].rotationDeg=(b.project.objects[0].rotationDeg||0)+45;},
  'estado de una puerta':b=>{b.doorStates=doors.map((d,i)=>i?d:{...d,open:false});}};
 for(const [name,mutate] of Object.entries(cases)){const b=base();mutate(b);assert.notEqual(W.signature(b),s0,name);}
 // Alcance (proyecto y planta) legible aparte: decide «invalidar» frente a «recalcular».
 assert.equal(W.scope(s0),W.scope(W.signature({...base(),doorStates:doors.map((d,i)=>i?d:{...d,open:false})})));
 assert.notEqual(W.scope(s0),W.scope(W.signature({...base(),levelId:'L2'})));
});

// Auditoría NAV-3D (P1): «Caminar hasta la entrada» es una ruta desde donde estás hasta la entrada REAL; no se inventa.
test('NAV-13b caminar hasta la entrada: ruta desde la posición actual, llegada por proximidad, sin entrada no hay destino',()=>{
 const d=entry,m=[d.h[0]+d.c[0]*d.len/2,d.h[1]+d.c[1]*d.len/2];
 const spot=[700,900,1200,500].flatMap(k=>[1,-1].map(s=>[m[0]+d.o[0]*k*s,m[1]+d.o[1]*k*s])).find(p=>geometry.rooms.some(r=>W.inside(r.poly,...p)));
 assert.ok(spot,'la entrada real tiene un punto dentro de una estancia');
 const far=geometry.rooms.map(r=>({r,c:r.poly.reduce((a,p)=>[a[0]+p[0]/r.poly.length,a[1]+p[1]/r.poly.length],[0,0])})).filter(x=>!W.inside(x.r.poly,...spot))
  .map(x=>({...x,res:W.planFrom({project:reference,geometry,pose:{x:x.c[0],y:x.c[1],dx:1,dy:0},target:{point:spot},planner:Route})})).find(x=>x.res.state==='ready');
 assert.ok(far,'desde alguna estancia hay camino a pie hasta la entrada');
 const end=far.res.route.path.at(-1);assert.ok(Math.hypot(end.x-spot[0],end.y-spot[1])<1000,'la ruta termina junto a la entrada');
 assert.ok(Math.hypot(far.res.route.points[0].x-far.c[0],far.res.route.points[0].y-far.c[1])<=1200,'empieza donde está la persona');
 assert.equal(W.planFrom({project:reference,geometry,pose:{x:spot[0]+100,y:spot[1],dx:1,dy:0},target:{point:spot},planner:Route}).state,'arrived');
 assert.equal(W.progress(far.res.route,{x:spot[0]+300,y:spot[1],dx:1,dy:0},null,{arriveAt:spot}).arrived,true,'llega a menos de 60 cm');
 assert.equal(W.progress(far.res.route,{x:far.c[0],y:far.c[1],dx:1,dy:0},null,{arriveAt:spot}).arrived,false);
 assert.equal(W.planFrom({project:reference,geometry,pose:{x:spot[0],y:spot[1],dx:1,dy:0},target:{point:[-99999,-99999]},planner:Route}).code,'no_entry','un punto fuera del plano no es una entrada');
 assert.match(W.guidance({state:'unreachable',label:'la entrada',code:'no_entry'}),/entrada marcada/);
 assert.equal(W.guidance({state:'navigating',label:'la entrada',progress:{valid:true,remainingMm:3000,turn:'ahead'}}),'La entrada · 3 m · sigue de frente');
});

// Auditoría 2 · punto 1: la identidad de una ruta es su trazado, no su longitud redondeada ni su número de puntos.
test('NAV-22 routeKey: misma longitud y mismos puntos, trazado distinto → otra clave',()=>{
 const a={lengthMm:5000,path:[{x:0,y:0},{x:2500,y:0},{x:5000,y:0}]},b={lengthMm:5000,path:a.path.map(p=>({x:p.x,y:p.y+50}))};
 assert.equal(W.routeKey(a),W.routeKey(structuredClone(a)),'estable');assert.notEqual(W.routeKey(a),W.routeKey(b),'desplazada 5 cm');
 assert.notEqual(W.routeKey(a),W.routeKey({...a,path:[a.path[0],{x:2500,y:40},a.path[2]]}),'un vértice movido 4 cm');
 assert.equal(W.routeKey(null),'');
});
// Auditoría 2 · punto 3: el marcador de una estancia cae en un punto accesible, también en polígonos cóncavos.
test('NAV-23 roomAnchor: dentro de la estancia y lejos de sus bordes, incluidos polígonos cóncavos',()=>{
 const L=[[0,0],[6000,0],[6000,1000],[1000,1000],[1000,6000],[0,6000]];   // L delgada: el centroide de vértices cae fuera
 const avg=L.reduce((a,p)=>[a[0]+p[0]/L.length,a[1]+p[1]/L.length],[0,0]);assert.equal(W.inside(L,...avg),false,'el centroide simple queda FUERA (caso que fallaba)');
 const p=W.roomAnchor(L);assert.ok(W.inside(L,p[0],p[1]),'dentro');assert.ok(W.edgeDistance(L,p[0],p[1])>=400,'con holgura: '+W.edgeDistance(L,p[0],p[1]));
 const U=[[0,0],[5000,0],[5000,5000],[3800,5000],[3800,1200],[1200,1200],[1200,5000],[0,5000]];const q=W.roomAnchor(U);
 assert.ok(W.inside(U,q[0],q[1])&&W.edgeDistance(U,q[0],q[1])>=500,'U: '+q);
 const sq=[[0,0],[4000,0],[4000,4000],[0,4000]];assert.deepEqual(W.roomAnchor(sq).map(Math.round),[2000,2000],'convexo: el centro');
 // Con ruta, el final de la ruta (ya validado con margen de paso por el planificador) es el punto del destino.
 assert.deepEqual(W.roomAnchor(L,{path:[{x:9000,y:9000},{x:500,y:3000}]}),[500,3000]);
 assert.notDeepEqual(W.roomAnchor(L,{path:[{x:9000,y:9000},{x:3000,y:3000}]}),[3000,3000],'un final fuera de la estancia no se usa');
 for(const r of geometry.rooms.filter(r=>r.poly?.length>=3)){const a=W.roomAnchor(r.poly);assert.ok(W.inside(r.poly,a[0],a[1]),r.id);}
});
