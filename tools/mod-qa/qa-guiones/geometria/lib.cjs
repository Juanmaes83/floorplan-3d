// Arnés: app real en Chromium; ida y vuelta con los módulos que usa la interfaz.
const fs=require('fs'),path=require('path');const {compare}=require('../../tests/helpers/ifc-compare.cjs');
exports.compare=compare;
exports.run=async fn=>{const kit=await require((process.env.UX07_ROOT||'../..')+'/tests/ux07/kit.cjs').start();try{
 const c=await kit.browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true,locale:'es-ES'});const page=await c.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(kit.base);await page.click('#welcomeExample');await page.waitForFunction(()=>window.FloorPlanIntake&&FloorPlanApp.project.walls.length>5);
 await page.evaluate(async()=>{
  const W=await import(new URL('vendor/web-ifc/web-ifc-api.js',document.baseURI).href);
  const T=FloorPlanTracing,C=FloorPlanCore,I=FloorPlanIntake;
  window.Q={
   // walls: [x1,y1,x2,y2,t,h,status], openings:[wallIdx,kind,offset,width,sill,height], rooms:[[x,y]...]
   proj({walls=[],openings=[],rooms=[],names=[]}){const p=T.blank('QA');walls.forEach((w,i)=>p.walls.push({id:'wal_qaqa-'+i,start:{x:w[0],y:w[1]},end:{x:w[2],y:w[3]},thicknessMm:w[4]||100,heightMm:w[5]||2700,structure:'unknown',status:w[6]||'existing',...(names[i]?{name:names[i]}:{}),source:{method:'manual',review:'confirmed'}}));
    openings.forEach((o,i)=>p.openings.push({id:'opn_qaqa-'+i,wallId:'wal_qaqa-'+o[0],kind:o[1],offsetMm:o[2],widthMm:o[3],sillHeightMm:o[4],heightMm:o[5],source:{method:'manual',review:'confirmed'},...(o[1]==='door'?{swing:{hinge:'start',side:'left'}}:{})}));
    const floor=p.materials.find(m=>m.category==='floor').id;rooms.forEach((r,i)=>p.rooms.push({id:'rom_qaqa-'+i,name:'Sala '+i,family:'unspecified',polygon:r.map(([x,y])=>({x,y})),labelAt:{x:r[0][0]+100,y:r[0][1]+100},floorMaterialId:floor,countsTowardArea:true,source:{method:'manual',review:'confirmed'}}));
    C.raiseVersion(p,'1.6.0');C.validate(p);return p;},
   lv(p,e=0,o={x:0,y:0},name='Planta'){return {name,project:p,elevationMm:e,offsetMm:o};},
   async extract(text){const api=new W.IfcAPI();api.SetWasmPath(new URL('vendor/web-ifc/',document.baseURI).href,true);await api.Init();try{return I.ifcExtract(api,W,typeof text==='string'?new TextEncoder().encode(text):text);}finally{api.Dispose?.();}},
   async read(text){const m=await Q.extract(text),levels=I.ifcLevels(m);const fl=levels.map(l=>({...I.ifcToProject(m,{levelKey:l.key}),base:l.base}));const total=I.ifcSummary(fl.map(f=>f.report));
    return {bases:levels.map(l=>l.base),floors:fl.map(f=>({project:f.project,elevationMm:Math.round(f.base-fl[0].base),offsetMm:{x:f.origin.x-fl[0].origin.x,y:f.origin.y-fl[0].origin.y}})),losses:I.ifcLosses(total),reports:fl.map(f=>f.report)};},
  };});
 page.setDefaultTimeout(60000);await fn(page,kit,errors);if(errors.length)console.log('pageerrors',errors);
}finally{await kit.stop();}};
exports.sum=r=>r.floors.map((f,i)=>({base:r.bases[i],walls:f.project.walls.map(w=>[w.start.x,w.start.y,w.end.x,w.end.y,w.thicknessMm,w.heightMm].join(',')),op:f.project.openings.map(o=>[f.project.walls.findIndex(w=>w.id===o.wallId),o.kind,o.offsetMm,o.widthMm,o.sillHeightMm,o.heightMm].join(',')),rooms:f.project.rooms.length}));
