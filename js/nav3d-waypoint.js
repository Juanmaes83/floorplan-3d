/* NAV-3D Waypoint · núcleo PURO del destino de la visita 3D (sin DOM, sin 3D, sin escritura en el proyecto).
   · Estados: none, selected, computing, ready, navigating, arrived, unreachable, invalidated, cancelled. Solo las
     transiciones de TRANSITIONS son válidas; cualquier otra se rechaza (no hay estados «imposibles» en la interfaz).
   · Ruta: la de FloorPlanPresentationRoute.plan (muros, huecos, puertas, margen de paso), calculada desde la posición
     ACTUAL del visitante (options.origin). Un resultado «aéreo» del planificador NO es una ruta: el destino queda
     inaccesible con su motivo y alternativas. Nunca hay teletransporte silencioso.
   · Plantas: la ruta solo existe dentro de la planta activa. No se inventan escaleras ni conexiones verticales.
   · Desvío: distancia a la ruta > deviateMm → nuevo cálculo, como mucho uno cada replanMs (no por fotograma).
   · Invalidación: la firma une proyecto, planta, geometría y puertas; si cambia, la ruta deja de valer.
   Coordenadas del plano en mm (las de View3D.walkPose y renderedGeometry). */
(function(root){
 'use strict';
 const STATES=Object.freeze(['none','selected','computing','ready','navigating','arrived','unreachable','invalidated','cancelled']);
 // estado → eventos admitidos → estado siguiente
 const TRANSITIONS=Object.freeze({
  none:{select:'selected'},
  selected:{compute:'computing',cancel:'cancelled',select:'selected'},
  computing:{ready:'ready',unreachable:'unreachable',arrived:'arrived',cancel:'cancelled',invalidate:'invalidated'},
  ready:{move:'navigating',arrived:'arrived',deviate:'computing',invalidate:'invalidated',cancel:'cancelled',select:'selected'},
  navigating:{arrived:'arrived',deviate:'computing',invalidate:'invalidated',cancel:'cancelled',select:'selected'},
  arrived:{select:'selected',cancel:'cancelled',leave:'computing',invalidate:'invalidated'},
  unreachable:{select:'selected',cancel:'cancelled',compute:'computing',invalidate:'invalidated'},
  invalidated:{compute:'computing',select:'selected',cancel:'cancelled'},
  cancelled:{select:'selected',reset:'none'}});
 function next(state,event){const to=TRANSITIONS[state]?.[event];return to||null;}
 const ACTIVE=new Set(['selected','computing','ready','navigating','arrived']);

 const inside=(poly,x,y)=>{let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;};
 const validPose=p=>!!p&&[p.x,p.y].every(Number.isFinite);

 // Firma de invalidación. La parte geométrica es la AUTORIDAD CANÓNICA del producto para «todo lo que cambia un recorrido»:
 // RubikPassageIndicative.signature (estancias con sus vértices, muros con centro/ángulo/largo/grosor/estado, puertas con
 // rectángulo y altura, ventanas, correderas, envolvente y mobiliario con posición/tamaño/giro). No se mantiene otra lista.
 // Se le añade lo que es de la visita: el estado abierto/cerrado de cada puerta. Formato «proyecto|planta|hash»: el
 // alcance (proyecto y planta) se lee aparte con scope() para decidir entre invalidar y recalcular.
 const Passage=typeof module==='object'&&module.exports?require('./r02a-passage-indicative.js'):root.RubikPassageIndicative;
 function signature({project,projectId,levelId,geometry,doorStates}={}){
  const pid=projectId??project?.id??'',lvl=levelId??'';
  const geo=Passage?.signature?Passage.signature(project||{id:pid},geometry,lvl||null):JSON.stringify([geometry,project?.objects]);
  const doors=(doorStates||[]).map(d=>d.id+(d.open?'+':'-')).join(';');
  return [pid,lvl,hash(geo+'#'+doors)].join('|');
 }
 const scope=sig=>String(sig||'').split('|').slice(0,2).join('|');
 function hash(s){let h=2166136261,k=0x9747b28c;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h^=c;h=Math.imul(h,16777619);k=Math.imul(k^c,2246822507);}return (h>>>0).toString(36)+(k>>>0).toString(36)+s.length.toString(36);}

 // Plan desde la posición actual. target={roomId,levelId}; activeLevelId=planta del 3D; planner=FloorPlanPresentationRoute.
 // Devuelve {state:'ready'|'arrived'|'unreachable', route?, code, reason, alternatives[]}.
 function planFrom({project,geometry,pose,target,activeLevelId=null,planner,options={}}){
  const alt=(...a)=>a;
  // Destino «punto» (la entrada real, View3D.entranceSpot): la ruta va a la estancia que lo contiene con ese punto como
  // objetivo, y se llega al estar a menos de ARRIVE_MM de él. Sin punto válido dentro de una estancia, no hay destino.
  const point=Array.isArray(target?.point)&&target.point.every(Number.isFinite)?target.point:null;
  if(!target||(!target.roomId&&!point))return {state:'unreachable',code:'no_target',alternatives:alt()};
  if((target.levelId||null)!==(activeLevelId||null))return {state:'unreachable',code:'other_level',alternatives:alt('direct','change_level')};
  let room=point?geometry?.rooms?.find(r=>r.poly?.length>=3&&inside(r.poly,point[0],point[1])):geometry?.rooms?.find(r=>r.id===target.roomId&&r.poly?.length>=3);
  if(!room)return {state:'unreachable',code:point?'no_entry':'no_room',alternatives:alt()};
  if(!validPose(pose))return {state:'unreachable',code:'no_pose',alternatives:alt('direct')};
  if(point?Math.hypot(pose.x-point[0],pose.y-point[1])<ARRIVE_MM:inside(room.poly,pose.x,pose.y))return {state:'arrived',code:'inside',alternatives:alt()};
  if(!planner?.plan)return {state:'unreachable',code:'no_planner',alternatives:alt('direct')};
  // El objetivo del planificador es room.at: para un punto se usa una copia de la geometría con ese objetivo (no se toca nada).
  const geo=point?{...geometry,rooms:geometry.rooms.map(r=>r===room?{...r,at:[point[0],point[1]]}:r)}:geometry;
  let r;try{r=planner.plan(project,geo,room.id,{...options,origin:[pose.x,pose.y]});}catch{r=null;}
  if(!r)return {state:'unreachable',code:'planner_error',alternatives:alt('direct')};
  if(r.kind!=='interior'){const code=r.code||'obstructed';return {state:'unreachable',code,alternatives:code==='obstructed'||code==='no_free'?alt('open_doors','direct'):alt('direct')};}
  const path=(r.path&&r.path.length>1?r.path:r.points).map(p=>({x:p.x,y:p.y}));
  return {state:'ready',code:'clear',route:{points:r.points.map(p=>({x:p.x,y:p.y})),path,lengthMm:Math.round(r.lengthMm||length(path)),doorIds:[...(r.doorIds||[])],visited:r.visited||0},alternatives:alt()};
 }
 const length=path=>path.reduce((s,p,i)=>i?s+Math.hypot(p.x-path[i-1].x,p.y-path[i-1].y):s,0);

 // Proyección de la posición sobre la ruta: distancia a la ruta, índice del punto más cercano y metros restantes.
 // Identidad de una ruta: su TRAZADO (puntos redondeados al mm), no su longitud redondeada ni su número de puntos. Es la
 // clave con la que el plano y el 3D deciden si repintan: una ruta nueva con la misma longitud y los mismos puntos se dibuja.
 function routeKey(route){const P=route?.path?.length?route.path:route?.points;if(!P?.length)return '';return hash(P.map(p=>Math.round(p.x)+','+Math.round(p.y)).join(';'));}
 // Distancia (mm) de un punto al borde más cercano del polígono.
 function edgeDistance(poly,x,y){let d=Infinity;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[j],b=poly[i],dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/L2));d=Math.min(d,Math.hypot(x-(a[0]+dx*t),y-(a[1]+dy*t)));}return d;}
 // Punto ACCESIBLE donde se señala una estancia (plano y 3D):
 //  1) con ruta a pie, su final, que el planificador ya validó con margen de paso y está dentro de la estancia;
 //  2) si no, el centro si está dentro y con holgura; 3) si no (polígonos cóncavos: L, U…), el punto interior más alejado
 //     de los bordes en una rejilla fina (aproximación del polo de inaccesibilidad). Nunca un punto fuera de la estancia.
 function roomAnchor(poly,route=null){
  if(!Array.isArray(poly)||poly.length<3)return null;
  const end=route?.path?.length?route.path.at(-1):route?.points?.at?.(-1);
  if(end&&Number.isFinite(end.x)&&inside(poly,end.x,end.y))return [end.x,end.y];
  const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const c=[(x0+x1)/2,(y0+y1)/2];if(inside(poly,...c)&&edgeDistance(poly,...c)>=Math.min(x1-x0,y1-y0)*.3)return c;
  let best=null,bd=-1;const n=40,sx=(x1-x0)/n,sy=(y1-y0)/n;
  for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const x=x0+i*sx,y=y0+j*sy;if(!inside(poly,x,y))continue;const d=edgeDistance(poly,x,y);if(d>bd){bd=d;best=[x,y];}}
  // Refinado local alrededor del mejor punto de la rejilla.
  if(best)for(let k=0;k<3;k++){const st=Math.max(sx,sy)/(2<<k);for(const [dx,dy] of [[st,0],[-st,0],[0,st],[0,-st],[st,st],[-st,-st],[st,-st],[-st,st]]){const x=best[0]+dx,y=best[1]+dy;if(inside(poly,x,y)){const d=edgeDistance(poly,x,y);if(d>bd){bd=d;best=[x,y];}}}}
  return best||poly[0];
 }
 const ARRIVE_MM=600;
 // roomPoly: se llega al entrar en la estancia; arriveAt [x,y]: se llega a menos de ARRIVE_MM del punto (la entrada).
 function progress(route,pose,roomPoly,{deviateMm=900,lookAheadMm=1400,arriveAt=null}={}){
  if(!route?.path?.length||!validPose(pose))return {valid:false};
  if(arriveAt?Math.hypot(pose.x-arriveAt[0],pose.y-arriveAt[1])<ARRIVE_MM:roomPoly&&inside(roomPoly,pose.x,pose.y))return {valid:true,arrived:true,deviated:false,remainingMm:0,offPathMm:0,turn:'arrived'};
  const P=route.path;let best=Infinity,at=0,tAt=0;
  for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],dx=b.x-a.x,dy=b.y-a.y,L2=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((pose.x-a.x)*dx+(pose.y-a.y)*dy)/L2));
   const d=Math.hypot(pose.x-(a.x+dx*t),pose.y-(a.y+dy*t));if(d<best){best=d;at=i;tAt=t;}}
  let remaining=Math.hypot(P[at].x-P[at-1].x,P[at].y-P[at-1].y)*(1-tAt);for(let i=at+1;i<P.length;i++)remaining+=Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y);
  // Punto de referencia ~lookAhead por delante en la ruta → giro relativo a la mirada.
  let ahead=P.at(-1),acc=0;for(let i=at;i<P.length;i++){acc+=Math.hypot(P[i].x-(i===at?pose.x:P[i-1].x),P[i].y-(i===at?pose.y:P[i-1].y));if(acc>=lookAheadMm){ahead=P[i];break;}}
  const turn=turnTo(pose,ahead);
  return {valid:true,arrived:false,deviated:best>deviateMm,offPathMm:Math.round(best),remainingMm:Math.round(remaining+best),turn,index:at};
 }
 // Plano con y hacia abajo (la misma convención que el 3D: +z a la derecha de quien mira hacia +x).
 function turnTo(pose,p){
  if(![pose.dx,pose.dy].every(Number.isFinite)||Math.hypot(pose.dx,pose.dy)<.5)return 'unknown';
  let d=Math.atan2(p.y-pose.y,p.x-pose.x)-Math.atan2(pose.dy,pose.dx);while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;
  const deg=d*180/Math.PI;return Math.abs(deg)<=30?'ahead':Math.abs(deg)>=140?'back':deg>0?'right':'left';
 }
 // Recálculo por desvío: nunca más de uno cada minMs.
 function shouldReplan({deviated,now,lastPlanAt=-Infinity,minMs=1500}){return !!deviated&&now-lastPlanAt>=minMs;}

 // Textos de la guía (ES/EN). label = nombre ya traducido (nm / FloorPlanDisplayName).
 const TURN={es:{ahead:'sigue de frente',left:'gira a la izquierda',right:'gira a la derecha',back:'date la vuelta',unknown:'sigue la línea del plano'},
  en:{ahead:'keep straight on',left:'turn left',right:'turn right',back:'turn around',unknown:'follow the line on the map'}};
 const REASON={es:{other_level:'está en otra planta y la visita no tiene escaleras ni conexiones verticales modeladas',no_room:'ya no está en esta planta',
   no_pose:'tu posición no está disponible ahora',obstructed:'muros, puertas o huecos estrechos impiden un camino a pie seguro',no_free:'no hay espacio libre para pasar junto a ti o dentro de la estancia',
   budget:'el plano es demasiado grande para calcular el camino a pie',interpolation:'el camino no conserva el margen de paso',planner_error:'no se pudo calcular el camino',no_planner:'no se pudo calcular el camino',no_target:'no hay destino',no_entry:'el plano no tiene una entrada marcada con espacio libre'},
  en:{other_level:'is on another level and the visit has no stairs or vertical links modelled',no_room:'is no longer on this level',no_pose:'your position is not available right now',
   obstructed:'walls, doors or narrow openings prevent a safe walking path',no_free:'there is no free space to pass next to you or inside the room',budget:'the plan is too large to compute a walking path',
   interpolation:'the path does not keep the passage margin',planner_error:'the path could not be computed',no_planner:'the path could not be computed',no_target:'there is no destination',no_entry:'the plan has no marked entrance with free space'}};
 const metres=(mm,lang)=>(Math.max(0,mm)/1000).toLocaleString(lang==='en'?'en-GB':'es-ES',{maximumFractionDigits:mm<10000?1:0});
 function guidance({state,label,progress:p,code,closedDoors=0,lang='es'}){
  const en=lang==='en',T=TURN[en?'en':'es'],R=REASON[en?'en':'es'];
  switch(state){
   case 'selected':case 'computing':return en?`Calculating the way to ${label}…`:`Calculando el camino a ${label}…`;
   case 'ready':case 'navigating':{if(!p?.valid)return en?`Destination: ${label}. Follow the line on the map.`:`Destino: ${label}. Sigue la línea del plano.`;
    const door=closedDoors?(en?' · a closed door is on the way: tap it to open it':' · hay una puerta cerrada en el camino: tócala para abrirla'):'';
    const head=String(label||'').charAt(0).toUpperCase()+String(label||'').slice(1);
    return `${head} · ${metres(p.remainingMm,lang)} m · ${T[p.turn]||T.unknown}`+door;}
   case 'arrived':return en?`You have reached ${label}.`:`Has llegado a ${label}.`;
   case 'unreachable':return en?`No walking path to ${label}: it ${R[code]||R.obstructed}. Nothing has moved.`:`No hay camino a pie hasta ${label}: ${code==='other_level'||code==='no_room'?'la estancia '+(R[code]):R[code]||R.obstructed}. No te hemos movido.`;
   case 'invalidated':return en?`The destination ${label} is no longer valid (the project, level or plan changed).`:`El destino ${label} ya no es válido (cambió el proyecto, la planta o el plano).`;
   case 'cancelled':return en?'Destination cancelled.':'Destino cancelado.';
   default:return '';
  }
 }
 const ALTERNATIVE={es:{direct:'Ir directamente (salto de cámara)',change_level:'Cambiar de planta',open_doors:'Abrir todas las puertas'},en:{direct:'Go directly (camera jump)',change_level:'Change level',open_doors:'Open all doors'}};
 const alternativeLabel=(a,lang='es')=>ALTERNATIVE[lang==='en'?'en':'es'][a]||a;

 const api={STATES,TRANSITIONS,ACTIVE,ARRIVE_MM,next,signature,scope,routeKey,edgeDistance,roomAnchor,planFrom,progress,turnTo,shouldReplan,guidance,alternativeLabel,inside};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.RubikNav3DWaypoint=api;
})(globalThis);
