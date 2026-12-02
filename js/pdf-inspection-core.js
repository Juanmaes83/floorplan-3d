(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;
  else root.FloorPlanPdfInspection=api;
})(globalThis,function(){
  'use strict';
  const words=value=>String(value??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

  function citations(content,viewport,wanted){
    const hits=[];
    let line=[];
    const flush=()=>{
      const indexed=line.flatMap((item,i)=>words(item.text).map(value=>({value,i}))), seen=new Set();
      for(let i=0;i+wanted.length<=indexed.length;i++){
        if(!wanted.every((w,j)=>w===indexed[i+j].value))continue;
        const start=indexed[i].i,end=indexed[i+wanted.length-1].i,key=start+':'+end;
        if(seen.has(key))continue;
        seen.add(key);
        const parts=line.slice(start,end+1);
        hits.push({text:parts.map(p=>p.text).join(' '),bbox:[0,1,2,3].map(i=>Math[i<2?'min':'max'](...parts.map(p=>p.bbox[i])))});
        if(hits.length>=100)break;
      }
      line=[];
    };
    if(!wanted.length)return hits;
    for(const item of content.items){
      if(item.str?.trim()&&Array.isArray(item.transform)){
        const [a,b,c,d,x,y]=item.transform,w=Math.hypot(a,b), style=content.styles[item.fontName];
        if(w&&Math.hypot(c,d)&&item.width>0){
          const end=[x+a/w*item.width,y+b/w*item.width];
          const corners=[[x,y],end].flatMap(([px,py])=>[style?.ascent??0.8,style?.descent??-0.2]
            .map(f=>viewport.convertToViewportPoint(px+c*f,py+d*f)));
          const bbox=[0,1,2,3].map(i=>Math.min(i%2?viewport.height:viewport.width,
            Math.max(0,Math[i<2?'min':'max'](...corners.map(p=>p[i%2])))));
          if(bbox[2]>bbox[0]&&bbox[3]>bbox[1])line.push({text:item.str.trim(),bbox});
        }
      }
      if(item.hasEOL&&line.length)flush();
      if(hits.length>=100)break;
    }
    if(line.length&&hits.length<100)flush();
    return hits;
  }

  function symbolCandidates(outlines,viewport){
    const segments=[...outlines.heavy,...outlines.light];
    if(segments.length>25000||outlines.curves.length>12000)throw Error('dense');
    const xy=p=>viewport.convertToViewportPoint(p.x,p.y);
    const lines=segments.map(path=>{
      const [a,b]=path.map(xy),length=dist(a,b);
      return {mid:[(a[0]+b[0])/2,(a[1]+b[1])/2],length,axis:length?[(b[0]-a[0])/length,(b[1]-a[1])/length]:[0,0]};
    }).filter(e=>e.length>=1.4&&e.length<=49.5);
    const bins=new Map(),cell=16;
    const bin=(x,y)=>x+':'+y;
    for(const line of lines){
      const key=bin(Math.floor(line.mid[0]/cell),Math.floor(line.mid[1]/cell));
      if(!bins.has(key))bins.set(key,[]);
      bins.get(key).push(line);
    }
    const curves=outlines.curves.map(c=>c.map(xy)), hits=[];
    for(let i=0;i+3<curves.length;i++){
      const arcs=curves.slice(i,i+4), corners=arcs.map(a=>a[0]);
      if(!arcs.every((a,j)=>dist(a[3],corners[(j+1)%4])<0.02))continue;
      const center=[0,1].map(k=>corners.reduce((sum,p)=>sum+p[k],0)/4);
      const radii=corners.map(p=>dist(p,center)),r=radii.reduce((sum,n)=>sum+n,0)/4;
      if(r<=2||r>=30||radii.some(n=>Math.abs(n/r-1)>.03))continue;
      if(!arcs.every(([a,b,c,d])=>Math.abs(dist(a,d)/r-Math.SQRT2)<.05
        && Math.abs(dist(a,b)/r-.5523)<.09 && Math.abs(dist(d,c)/r-.5523)<.09
        && dist(b,center)>r && dist(c,center)>r))continue;
      const [x,y]=center.map(v=>Math.floor(v/cell)), axes=[];
      for(let a=x-1;a<=x+1;a++)for(let b=y-1;b<=y+1;b++)
        for(const line of bins.get(bin(a,b))||[])if(line.length>=.7*r&&line.length<=1.65*r&&dist(line.mid,center)<.22*r)axes.push(line.axis);
      if(axes.some(([a,b],k)=>axes.slice(k+1).some(([x,y])=>Math.abs(a*x+b*y)<.22))
        && !hits.some(hit=>dist(hit.point,center)<.05))hits.push({point:center,radius:r});
      i+=3;
    }
    return hits;
  }

  function sweep(candidates,first,last,sample){
    const left=Math.min(first[0],last[0]),right=Math.max(first[0],last[0]);
    const top=Math.min(first[1],last[1]),bottom=Math.max(first[1],last[1]);
    const inside=([x,y])=>x>=left&&x<=right&&y>=top&&y<=bottom;
    const seed=inside(sample)&&candidates.filter(o=>inside(o.point)&&dist(o.point,sample)<=o.radius)
      .sort((a,b)=>dist(a.point,sample)-dist(b.point,sample))[0];
    if(!seed)throw Error('sample');
    const matches=candidates.filter(o=>Math.abs(o.radius/seed.radius-1)<=.15);
    return {hits:matches.filter(o=>inside(o.point)).sort((a,b)=>a.point[1]-b.point[1]||a.point[0]-b.point[0]),
      excluded:matches.filter(o=>!inside(o.point)).length};
  }

  function align(reference,moving){
    const [a1,a2,checkA]=reference,[b1,b2,checkB]=moving;
    const spanA=dist(a1,a2),spanB=dist(b1,b2);
    if(Math.min(spanA,spanB)<50)throw Error('pair');
    const [x,y]=[b2[0]-b1[0],b2[1]-b1[1]], [u,v]=[a2[0]-a1[0],a2[1]-a1[1]];
    const scale=spanA/spanB;
    if(scale<.25||scale>4)throw Error('scale');
    const a=(x*u+y*v)/spanB**2,b=(x*v-y*u)/spanB**2;
    const e=a1[0]-a*b1[0]+b*b1[1],f=a1[1]-b*b1[0]-a*b1[1];
    const spread=(start,end,p)=>Math.abs((end[0]-start[0])*(p[1]-start[1])-(end[1]-start[1])*(p[0]-start[0]))/dist(start,end);
    if(spread(a1,a2,checkA)<30||spread(b1,b2,checkB)<30)throw Error('control');
    const residualPx=dist(checkA,[a*checkB[0]-b*checkB[1]+e,b*checkB[0]+a*checkB[1]+f]);
    return {matrix:[a,b,-b,a,e,f],residualPx,valid:residualPx<=3};
  }

  return {words,citations,symbolCandidates,sweep,align};
});
