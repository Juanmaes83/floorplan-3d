const {run,compare,sum}=require('./lib.cjs'),fs=require('fs');
run(async page=>{
 for(const e of [2750,3250,2600,5750]){const r=await page.evaluate(async e=>{const p=structuredClone(FloorPlanApp.project);for(const r of p.rooms)r.name=FloorPlanDisplayName(r.name,'room');const t=RubikIfcExport([Q.lv(p),Q.lv(p,e,{x:0,y:0},'Alta')]);return {p,back:await Q.read(t)};},e);
  console.log('ejemplo x2 cota',e,r.back.bases,r.back.losses,compare([{project:r.p,elevationMm:0},{project:r.p,elevationMm:e}],r.back.floors).slice(0,3));}
 const box=[[0,0,6000,0],[6000,0,6000,4000],[6000,4000,0,4000],[0,4000,0,0]],room=[[[50,50],[5950,50],[5950,3950],[50,3950]]];
 for(const [n,up,e] of [['alta sin muros, con estancia',{walls:[],rooms:room},3000],['alta sin muros, cota 2500',{walls:[],rooms:room},2500],['alta demolida con estancia',{walls:box.map(w=>[...w,100,2700,'demolished']),rooms:room},3000],['alta demolida cota 2500',{walls:box.map(w=>[...w,100,2700,'demolished']),rooms:room},2500],['desnivel 200',{walls:box,rooms:room},200],['baja 6m altura, alta 3000',{walls:box,rooms:room},3000]])try{
  const r=await page.evaluate(async([a,b,e])=>{const t=RubikIfcExport([Q.lv(Q.proj(a)),Q.lv(Q.proj(b),e,{x:0,y:0},'Alta')]);return Q.read(t);},[{walls:box,rooms:room},up,e]);
  console.log(n,'→ cotas',r.bases,'estancias',r.floors.map(f=>f.project.rooms.length),'muros',r.floors.map(f=>f.project.walls.length),'avisos:',r.losses||'(ninguno)');}catch(x){console.log(n,'EXC',x.message.split('\n')[0]);}
 // fichero para lector independiente: demolidos, desplazado, nombres
 const t=await page.evaluate(([w,r])=>{const p=Q.proj({walls:[...w,[3000,0,3000,4000,100,2700,'demolished']],openings:[[0,'door',300,900,0,2100],[1,'window',1000,1200,900,1200],[0,'opening',5000,1000,0,2700]],rooms:r,names:["O'Brien ñ 😀","北墙"]});return RubikIfcExport([Q.lv(p),Q.lv(p,2750,{x:1500,y:-700},'Ático 😀')]);},[box,room]);
 fs.writeFileSync(__dirname+'/own-edificio.txt',t);
});
