(function(root,factory){
  const api=factory();
  if(typeof module==='object')module.exports=api;
  else root.FloorPlanRollPlan=api;
})(globalThis,function(){
  'use strict';
  const KEY='x-roll-plan';
  const mm=(n,min=1)=>Number.isSafeInteger(n)&&n>=min&&n<=1000000;
  const up=(n,step)=>step?Math.ceil(n/step)*step:n;

  function layout(model){
    const {width,limit,step,repeat,trim,pieces}=model;
    if(!mm(width)||!mm(limit)||!mm(step)||!mm(repeat,0)||!mm(trim,0)||!Array.isArray(pieces)||pieces.length<1||pieces.length>48)
      throw Error('dimensions');
    const parts=pieces.map((p,i)=>{
      if(!mm(p.width)||!mm(p.length))throw Error('dimensions');
      const cutWidth=p.width+2*trim,cutLength=p.length+2*trim;
      if(cutWidth>width)throw Error('wide');
      return {id:i+1,width:p.width,length:p.length,cutWidth,cutLength};
    });
    const bands=[];
    const sorted=parts.slice().sort((a,b)=>b.cutLength-a.cutLength||b.cutWidth-a.cutWidth||a.id-b.id);
    for(const p of sorted){
      let band=bands.find(r=>r.used+p.cutWidth<=width);
      if(!band){band={used:0,length:p.cutLength,parts:[]};bands.push(band);}
      band.parts.push({...p,x:band.used});
      band.used+=p.cutWidth;
    }
    let cut=0;
    for(const b of bands){
      b.start=up(cut,repeat);b.alignment=b.start-cut;cut=b.start+b.length;
    }
    const purchase=up(cut,step);
    if(purchase>limit)throw Error('stock');
    const netArea=parts.reduce((s,p)=>s+p.width*p.length,0)/1e6;
    const purchaseArea=purchase*width/1e6;
    return {width,limit,step,repeat,trim,bands,cut,purchase,netArea,purchaseArea,
      difference:(purchase*width-parts.reduce((s,p)=>s+p.width*p.length,0))/1e6,direction:'locked',method:'first-fit-length'};
  }

  return {KEY,layout};
});
