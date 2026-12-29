import sys
f=sys.argv[1]+'/js/plan-intake.js';s=open(f).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]);s=s.replace(a,b)
# P1 altura baja y altura al unir
r("w.height>=500&&w.height<=100000","w.height>=100&&w.height<=100000")
r("paired:v.paired||w.paired,openings:[...v","paired:v.paired||w.paired,height:Math.max(v.height||0,w.height||0)||undefined,openings:[...v")
r("heights.every(h=>h>=500&&","heights.every(h=>h>=100&&")
# medidas BIM exactas y huecos en vertical distinta
r("if(near>thick(w)/2+150||t1-t0<300)continue;","if(near>thick(w)/2+150||t1-t0<(w.ref!==undefined&&w.ref===hint.wallRef?50:300))continue;")
r("const width=Math.max(400,Math.min(3000,t1-t0))","const width=hint.meta?t1-t0:Math.max(400,Math.min(3000,t1-t0))")
r("existing=w.openings.find(o=>{const a","existing=w.openings.find(o=>{if(o.meta&&hint.meta&&(o.meta.sillHeightMm+o.meta.heightMm<=hint.meta.sillHeightMm||hint.meta.sillHeightMm+hint.meta.heightMm<=o.meta.sillHeightMm))return false;const a")
# IFC propio: caja del muro sin recortar
r("   let lostWalls=0,lostOpenings=0,lostSpaces=0;","""   // Straight wall written by RUBIK: its uncut box. An opening reaching an end or the top would otherwise shorten it.
   function ownBox(src){
    const rd=r=>r?.value?line(r.value):null,n=v=>v?.value??v;
    const reps=rd(src.Representation)?.Representations,it=rd(rd(reps?.[0])?.Items?.[0]),pr=rd(it?.SweptArea);
    const pl=rd(src.ObjectPlacement),up=rd(pl?.PlacementRelTo),a=rd(pl?.RelativePlacement),b=rd(up?.RelativePlacement);
    if(!pr?.XDim||!pr.YDim||!it.Depth||!a||!b||up.PlacementRelTo)return null;
    const p=rd(a.Location).Coordinates.map(n),q=rd(b.Location).Coordinates.map(n),d=a.RefDirection?rd(a.RefDirection).DirectionRatios.map(n):[1,0];
    const X=p[0]+q[0],Y=p[1]+q[1],H=p[2]+q[2],l=n(pr.XDim)/2,t=n(pr.YDim)/2;
    return {points:[[-l,-t],[l,-t],[l,t],[-l,t]].map(([u,v])=>({x:X+u*d[0]-v*d[1],y:Y+u*d[1]+v*d[0]})),minH:H,maxH:H+n(it.Depth)};
   }
   const mine=ids(W.IFCPROJECT).some(id=>api.GetLine(m,id)?.Name?.value==='RUBIK');
   let lostWalls=0,lostOpenings=0,lostSpaces=0;""")
r("const rows=verts.length?stations(src,verts):null;if(!verts.length){lostWalls++;continue;}","const rows=verts.length?stations(src,verts):null,box=mine?ownBox(src):null;if(!verts.length&&!box){lostWalls++;continue;}")
r("const incline=rows?null:slope(verts)","const incline=rows||box?null:slope(verts)")
r("irregular:!native&&!incline&&(","irregular:!box&&!native&&!incline&&(")
r("points:verts.map(({x,y})=>({x,y})),...span(verts)});}\n   for(const id of ids(W.IFCOPENINGELEMENT))","points:verts.map(({x,y})=>({x,y})),...(box?{}:span(verts)),...box});}\n   for(const id of [...ids(W.IFCOPENINGELEMENT),...ids(W.IFCOPENINGSTANDARDCASE)])")
r("height:w.maxH-w.minH,express:w.express}","height:w.maxH-w.minH,express:w.express,ref:w.express}")
r("map(o=>({kind:o.kind,points:o.points,strong","map(o=>({kind:o.kind,wallRef:o.host,points:o.points,strong")
# DXF: arcos de puerta que cruzan 0 grados
r("Math.abs((e.angleLength??Math.abs(e.endAngle-e.startAngle))-Math.PI/2)<0.35","Math.abs(((e.endAngle-e.startAngle)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI/2)<0.35")
open(f,'w').write(s)
