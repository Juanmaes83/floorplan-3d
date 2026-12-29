const {run,compare,sum}=require('./lib.cjs');
const box=[[0,0,6000,0],[6000,0,6000,4000],[6000,4000,0,4000],[0,4000,0,0]];
const room=[[[50,50],[5950,50],[5950,3950],[50,3950]]];
const cases={
 'hueco altura total en extremo inicial':{walls:box,openings:[[0,'opening',0,1000,0,2700]],rooms:room},
 'hueco altura total en extremo final':{walls:box,openings:[[0,'opening',5000,1000,0,2700]],rooms:room},
 'ventana del ancho del muro hasta arriba':{walls:[...box,[2000,2000,3000,2000]],openings:[[4,'window',0,1000,900,1800]],rooms:room},
 'puerta altura total ocupa el muro':{walls:[...box,[2000,2000,3000,2000]],openings:[[4,'door',0,1000,0,2700]],rooms:room},
 'huecos apilados en el mismo muro':{walls:box.map(w=>[...w,100,6000]),openings:[[0,'door',1000,900,0,2100],[0,'window',1000,900,3900,1200]],rooms:room},
 'huecos contiguos altura total':{walls:box,openings:[[0,'opening',0,3000,0,2700],[0,'window',3000,3000,900,1200]],rooms:room},
 'demolido':{walls:[...box,[3000,0,3000,4000,100,2700,'demolished']],openings:[[4,'door',500,900,0,2100]],rooms:room},
 'muro girado 37 grados':{walls:[[0,0,4792,3611],[4792,3611,2385,6805]],openings:[[0,'window',1000,1200,900,1200]],rooms:[]},
 'cruce X y T':{walls:[...box,[3000,0,3000,4000],[0,2000,6000,2000]],openings:[[4,'door',300,900,0,2100],[5,'sliding-door',3500,1500,0,2100]],rooms:room},
 'dos muros solapados con hueco en el 2o':{walls:[...box,[0,0,6000,0]],openings:[[4,'door',300,900,0,2100]],rooms:room},
 'muro bajo 400 mm (murete)':{walls:[...box,[2000,2000,4000,2000,100,400]],openings:[],rooms:room},
 'pieza con hueco (sala concava)':{walls:box,rooms:[[[50,50],[5950,50],[5950,3950],[3000,3950],[3000,2000],[50,2000]]]},
 'nombres raros':{walls:box,names:["O'Brien \\ñ 😀;#1","北墙","A\nB"," "],rooms:room},
};
run(async page=>{
 for(const [k,c] of Object.entries(cases)){try{
  const r=await page.evaluate(async c=>{const p=Q.proj(c);const text=RubikIfcExport([Q.lv(p)]);const back=await Q.read(text);return {p,back,wn:text.match(/=IFCWALL\([^\n]*/g).map(s=>s.split(',')[2])};},c);
  const act=structuredClone(r.p);act.walls=act.walls.filter(w=>w.status!=='demolished');act.openings=act.openings.filter(o=>act.walls.some(w=>w.id===o.wallId));
  const d=compare([{project:act,elevationMm:0,offsetMm:{x:0,y:0}}],r.back.floors);
  console.log((d.length?'DIF ':'OK  ')+k,'| avisos:',r.back.losses||'(ninguno)');if(d.length){console.log(d.join('\n'));console.log(JSON.stringify(sum(r.back)));}if(c.names)console.log(r.wn);
 }catch(e){console.log('EXC '+k,e.message.split('\n')[0]);}}
 // varias plantas y cotas
 for(const [e1,off] of [[2750,{x:0,y:0}],[-2750,{x:0,y:0}],[3250,{x:500,y:-300}],[2700,{x:0,y:0}],[400,{x:0,y:0}],[3000,{x:-1234.5,y:777}]])try{
  const r=await page.evaluate(async([c,e1,off])=>{const p=Q.proj(c);return {p,back:await Q.read(RubikIfcExport([Q.lv(p),Q.lv(structuredClone(p),e1,off,'Alta')]))};},[{walls:box,openings:[[0,'door',300,900,0,2100],[1,'window',1000,1200,900,1200]],rooms:room},e1,off]);
  const L=[{project:r.p,elevationMm:0,offsetMm:{x:0,y:0}},{project:r.p,elevationMm:e1,offsetMm:off}].sort((a,b)=>a.elevationMm-b.elevationMm);
  const d=compare(L,r.back.floors);console.log((d.length?'DIF ':'OK  ')+'cota '+e1,r.back.bases,r.back.losses,d.slice(0,4));
 }catch(e){console.log('EXC cota '+e1,e.message.split('\n')[0]);}
});
