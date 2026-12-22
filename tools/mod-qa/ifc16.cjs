// CIERRE-16 · Lectura de IFC ajenos y ciclo exportar → leer → guardar → reabrir. Uso: ifc16.py generar; ifc16.cjs; ifc16.py revisar
const fs=require('node:fs'),kit=require('../../tests/ux07/kit.cjs');
const D='output/ifc16/',FILES=['recto','recto2x3m','plantas','arco','ele','hastial'];
(async()=>{const {base,browser,stop}=await kit.start(),out={};
try{
 for(const state of ['integrated','active']){
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(s=>window.RUBIK_OP07_STATE=s,state);await page.goto(base);await page.waitForFunction(()=>window.FloorPlanIntake&&window.FloorPlanApp);
  await page.click('#welcomeExample');await page.waitForFunction(()=>FloorPlanApp.project.walls.length>5);
  const r=await page.evaluate(async files=>{
   const W=await import('/vendor/web-ifc/web-ifc-api.js'),api=new W.IfcAPI();api.SetWasmPath(location.origin+'/vendor/web-ifc/',true);await api.Init();
   const I=FloorPlanIntake,read=b=>I.ifcExtract(api,W,b),L=w=>Math.round(Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y));
   const sum=p=>({version:p.schemaVersion,walls:p.walls.map(w=>[L(w),w.thicknessMm,w.heightMm,w.heightEndMm??null,w.curve?'curva':''].join('/')).sort(),openings:p.openings.map(o=>[o.kind,o.offsetMm,o.widthMm,o.sillHeightMm,o.heightMm].join('/')).sort(),rooms:p.rooms.length});
   const ext={},exp={};
   for(const f of files){try{const m=read(new Uint8Array(await(await fetch('/output/ifc16/'+f+'.ifc')).arrayBuffer()));
     ext[f]=I.ifcLevels(m).map(l=>{const x=I.ifcToProject(m,{levelKey:l.key});return {leidos:m.walls.length,...sum(x.project),report:x.report};});}catch(e){ext[f]='ERROR '+e.message;}}
   const cycle=(name,levels)=>{const text=RubikIfcExport(levels);exp[name]=text;const m=read(new TextEncoder().encode(text));
     const lv=I.ifcLevels(m);if(lv.length!==levels.length)return {cotas:lv,sospechosos:m.walls.filter(w=>Math.round(w.minH/500)%6).map(w=>({guid:w.bim.name,minH:w.minH,maxH:w.maxH}))};
     return lv.map((l,i)=>{const x=I.ifcToProject(m,{levelKey:l.key});const back=RubikIfcExport([{name:'v',project:x.project,elevationMm:0,offsetMm:{x:0,y:0}}]);const y=I.ifcToProject(read(new TextEncoder().encode(back)));
      return {origen:sum(levels[i].project),vuelta:sum(x.project),segunda:sum(y.project),unplaced:x.report.unplaced};});};
   const p=FloorPlanApp.project,ground={name:'Baja',project:p,elevationMm:0,offsetMm:{x:0,y:0}};
   const ej=cycle('rubik-ejemplo',[ground]),dos=cycle('rubik-dos-plantas',[ground,{...ground,name:'Alta',elevationMm:3000,offsetMm:{x:500,y:300}}]);
   return {ext,exp,ej,dos};
  },FILES);
  for(const [n,t] of Object.entries(r.exp))if(state==='integrated')fs.writeFileSync(D+n+'.ifc',t);delete r.exp;
  out[state]={...r,errors};await page.close();
 }
}finally{await stop()}
fs.writeFileSync(D+'resultado.json',JSON.stringify(out,null,1));
for(const [s,r] of Object.entries(out)){console.log('##',s,r.errors);for(const [f,v] of Object.entries(r.ext))console.log(f,JSON.stringify(v).slice(0,900));
 for(const k of ['ej','dos'])if(!Array.isArray(r[k]))console.log(k,JSON.stringify(r[k]));else r[k].forEach((c,i)=>{const d=(a,b)=>JSON.stringify([a.filter(x=>!b.includes(x)),b.filter(x=>!a.includes(x))]);console.log(k,i,c.origen.walls.length,c.vuelta.walls.length,c.segunda.walls.length,'huecos',c.origen.openings.length,c.vuelta.openings.length,c.segunda.openings.length,'estancias',c.origen.rooms,c.vuelta.rooms,c.segunda.rooms,'unplaced',c.unplaced,'\n muros',d(c.origen.walls,c.vuelta.walls),'\n huecos',d(c.origen.openings,c.vuelta.openings),'\n 2ª',d(c.vuelta.walls,c.segunda.walls),d(c.vuelta.openings,c.segunda.openings))})}
})().catch(e=>{console.error(e);process.exit(1)});
