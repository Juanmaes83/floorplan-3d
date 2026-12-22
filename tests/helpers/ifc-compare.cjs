// SUP-01 · Compara edificios por posición, no por tamaño: todo se mide desde un origen común del edificio completo.
// Devuelve la lista de diferencias; vacía = idénticos con tolerancia (1 mm por redondeo). No compara identificadores.
'use strict';
const walls=l=>l.project.walls,off=l=>l.offsetMm||{x:0,y:0};
function canonical(levels){
 const pts=levels.flatMap(l=>walls(l).flatMap(w=>[w.start,w.end].map(p=>({x:p.x+off(l).x,y:p.y+off(l).y}))));
 const o={x:Math.min(...pts.map(p=>p.x)),y:Math.min(...pts.map(p=>p.y))},base=Math.min(...levels.map(l=>l.elevationMm||0));
 return levels.map(l=>{const p=l.project,at=q=>[q.x+off(l).x-o.x,q.y+off(l).y-o.y];
  return {elevation:(l.elevationMm||0)-base,
   walls:p.walls.map(w=>({nums:[...at(w.start),...at(w.end),w.thicknessMm,w.heightMm,w.heightEndMm??w.heightMm,...(w.curve?at(w.curve.control):[])],text:w.curve?'curvo':'recto',
    openings:p.openings.filter(v=>v.wallId===w.id).map(v=>({nums:[v.offsetMm,v.widthMm,v.sillHeightMm,v.heightMm],text:v.kind}))})),
   orphans:p.openings.filter(v=>!p.walls.some(w=>w.id===v.wallId)).length,
   rooms:p.rooms.map(r=>({ring:r.polygon.map(at),text:r.name}))};});
}
const near=(a,b,tol)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=tol);
const ring=(a,b,tol)=>a.length===b.length&&[b,[...b].reverse()].some(q=>q.some((_,k)=>a.every((v,i)=>near(v,q[(i+k)%q.length],tol))));
function pair(kind,a,b,same,where){const rest=[...b],out=[];
 for(const x of a){const i=rest.findIndex(y=>same(x,y));if(i<0)out.push(`${where}: ${kind} sin equivalente ${JSON.stringify(x).slice(0,160)}`);else rest.splice(i,1);}
 for(const y of rest)out.push(`${where}: ${kind} de más ${JSON.stringify(y).slice(0,160)}`);return out;}
function compare(before,after,{tol=1,names=true}={}){
 const A=canonical(before),B=canonical(after),out=[];if(A.length!==B.length)return [`plantas: ${A.length} → ${B.length}`];
 A.forEach((a,i)=>{const b=B[i],at='planta '+i;if(Math.abs(a.elevation-b.elevation)>tol)out.push(`${at}: cota ${a.elevation} → ${b.elevation}`);
  if(b.orphans!==a.orphans)out.push(`${at}: huecos sin muro ${b.orphans}`);
  const open=(x,y)=>x.text===y.text&&near(x.nums,y.nums,tol);
  out.push(...pair('muro',a.walls,b.walls,(x,y)=>x.text===y.text&&near(x.nums,y.nums,tol)&&!pair('',x.openings,y.openings,open,'').length,at));
  out.push(...pair('estancia',a.rooms,b.rooms,(x,y)=>(!names||x.text===y.text)&&ring(x.ring,y.ring,tol),at));});
 return out;
}
module.exports={compare};
