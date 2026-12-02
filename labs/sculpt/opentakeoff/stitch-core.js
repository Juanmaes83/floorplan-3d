(function(root) {
  'use strict';
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  function align(reference, moving) {
    if(![reference,moving].every(points=>Array.isArray(points)&&points.length===3&&
      points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))))throw Error('Marca tres pares de puntos válidos.');
    const [a1,a2,checkA]=reference,[b1,b2,checkB]=moving;
    const spanA=distance(a1,a2),spanB=distance(b1,b2);
    if(Math.min(spanA,spanB)<50)throw Error('Separa los dos puntos que fijan el encuadre.');
    const [x,y]=[b2[0]-b1[0],b2[1]-b1[1]], [u,v]=[a2[0]-a1[0],a2[1]-a1[1]];
    const scale=spanA/spanB;
    if(scale<.25||scale>4)throw Error('La diferencia de escala requiere otra preparación de los recortes.');
    const a=(x*u+y*v)/spanB**2,b=(x*v-y*u)/spanB**2;
    const e=a1[0]-a*b1[0]+b*b1[1],f=a1[1]-b*b1[0]-a*b1[1];
    const spread=(start,end,point)=>Math.abs((end[0]-start[0])*(point[1]-start[1])-(end[1]-start[1])*(point[0]-start[0]))/distance(start,end);
    if(spread(a1,a2,checkA)<30||spread(b1,b2,checkB)<30)throw Error('Elige el tercer punto lejos de la línea que une los dos primeros.');
    const mapped=[a*checkB[0]-b*checkB[1]+e,b*checkB[0]+a*checkB[1]+f];
    const residualPx=distance(checkA,mapped);
    return {matrix:[a,b,-b,a,e,f],scale,rotationDegrees:Math.atan2(b,a)*180/Math.PI,residualPx,valid:residualPx<=3,
      reference:reference.map(p=>p.slice()),moving:moving.map(p=>p.slice())};
  }
  if(typeof module==='object')module.exports={align};else root.LabStitch={align};
})(globalThis);
