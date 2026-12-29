const R=process.cwd()+'/js/',C=require(R+'project-core.js'),V=require(R+'plan-validation-core.js'),p=C.initial();
const q=C.clone(p),d=C.geometry(q).doors[0],o=C.clone(q.objects.find(x=>x.type==='sofa'));o.id='obj_psc05000';o.size={...o.size,widthMm:400,depthMm:400};o.rotationDeg=0;o.position={...o.position,x:Math.round(d.h[0]+d.c[0]*d.len*.6+d.o[0]*230),y:Math.round(d.h[1]+d.c[1]*d.len*.6+d.o[1]*230)};q.objects.push(o);
const k=x=>{const r=V.inspectPlan(x,{});return {k:r.rules.map(r=>r.code+'|'+r.ids),s:r.rulesSkipped.map(s=>s.family+'|'+s.id+'|'+s.reason)}};const a=k(q),b=k(p);
console.log('con mueble y no sin él',a.k.filter(x=>!b.k.includes(x)));console.log('al quitarlo aparece',b.k.filter(x=>!a.k.includes(x)));console.log(b.s);
