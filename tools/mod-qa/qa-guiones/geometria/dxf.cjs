// Ida y vuelta DXF en Node (mismos módulos que la app). Compara posiciones; sin alturas/antepechos salvo aviso.
const C=require('../../js/project-core.js'),T=require('../../js/tracing-core.js'),I=require('../../js/plan-intake.js'),X=require('../../js/dxf-export.js'),P=require('../../vendor/dxf-parser/dxf-parser.js');
const {compare}=require('../../tests/helpers/ifc-compare.cjs');
function proj({walls=[],openings=[],rooms=[],names=[]}){const p=T.blank('QA');walls.forEach((w,i)=>p.walls.push({id:'wal_qaqa-'+i,start:{x:w[0],y:w[1]},end:{x:w[2],y:w[3]},thicknessMm:w[4]||100,heightMm:w[5]||2700,structure:'unknown',status:w[6]||'existing',source:{method:'manual',review:'confirmed'}}));
 openings.forEach((o,i)=>p.openings.push({id:'opn_qaqa-'+i,wallId:'wal_qaqa-'+o[0],kind:o[1],offsetMm:o[2],widthMm:o[3],sillHeightMm:o[4],heightMm:o[5],source:{method:'manual',review:'confirmed'},...(o[1]==='door'?{swing:o[6]||{hinge:'start',side:'left'}}:{})}));
 const f=p.materials.find(m=>m.category==='floor').id;rooms.forEach((r,i)=>p.rooms.push({id:'rom_qaqa-'+i,name:names[i]||'Sala '+i,family:'unspecified',polygon:r.map(([x,y])=>({x,y})),labelAt:{x:r[0][0]+100,y:r[0][1]+100},floorMaterialId:f,countsTowardArea:true,source:{method:'manual',review:'confirmed'}}));C.raiseVersion(p,'1.6.0');C.validate(p);return p;}
const box=[[0,0,6000,0],[6000,0,6000,4000],[6000,4000,0,4000],[0,4000,0,0]],room=[[[50,50],[5950,50],[5950,3950],[50,3950]]];
const cases={
 'referencia (vivienda ejemplo)':()=>C.initial(),
 'cuatro tipos de hueco':()=>proj({walls:box,rooms:room,openings:[[0,'door',300,900,0,2030],[0,'window',2000,1200,1000,1100],[1,'opening',500,1200,0,2200],[2,'sliding-door',1000,2000,0,2100]]}),
 'puerta bisagra fin / derecha':()=>proj({walls:box,rooms:room,openings:[[0,'door',300,900,0,2100,{hinge:'end',side:'right'}],[1,'door',300,900,0,2100,{hinge:'end',side:'left'}]]}),
 'hueco estrecho 250 y ventanal 4000':()=>proj({walls:box,rooms:room,openings:[[0,'window',300,250,1500,600],[0,'window',1000,4000,0,2100]]}),
 'puerta en esquina junto a muro perpendicular':()=>proj({walls:[...box,[3000,0,3000,4000]],rooms:room,openings:[[4,'door',0,800,0,2100],[0,'door',2000,900,0,2100]]}),
 'huecos apilados':()=>proj({walls:box.map(w=>[...w,100,6000]),rooms:room,openings:[[0,'door',1000,900,0,2100],[0,'window',1000,900,3900,1200]]}),
 'girado 37':()=>proj({walls:[[0,0,4792,3611],[4792,3611,2385,6805]],openings:[[0,'window',1000,1200,900,1200],[1,'door',700,900,0,2100]]}),
 'peto 400':()=>proj({walls:[...box,[2000,2000,4000,2000,100,400]],rooms:room}),
 'demolido con puerta':()=>proj({walls:[...box,[3000,0,3000,4000,100,2700,'demolished']],openings:[[4,'door',500,900,0,2100]],rooms:room}),
 'grueso 600, hueco':()=>proj({walls:box.map(w=>[...w,600]),openings:[[0,'window',1000,1200,900,1200],[1,'door',1000,900,0,2100]],rooms:[[[300,300],[5700,300],[5700,3700],[300,3700]]]}),
 'nombres':()=>proj({walls:box,rooms:room,names:['客厅']}),
 'solo demolidos':()=>proj({walls:box.map(w=>[...w,100,2700,'demolished'])}),
};
(async()=>{for(const h of [false,true])for(const [k,f] of Object.entries(cases))try{const p=f();const text=await X.exportLevel(p,{language:'es',preserveHeights:h});
 const {project:b,report:r}=await I.dxfFromText(text,{name:'x',parse:t=>new P().parseSync(t)});
 const a=structuredClone(p);a.walls=a.walls.filter(w=>w.status!=='demolished');a.openings=a.openings.filter(o=>a.walls.some(w=>w.id===o.wallId));
 const q=structuredClone(b);if(!h)for(const z of [a,q])for(const w of z.walls){w.heightMm=0;}
 const d=compare([{project:a}],[{project:q}],{names:true});
 for(const z of [a,q])for(const o of z.openings){o.sillHeightMm=0;o.heightMm=0;}
 const d2=compare([{project:a}],[{project:q}],{names:false});
 console.log((d2.length?'DIF-PLANTA ':d.length?'dif-alzado ':'OK ')+(h?'[medido] ':'')+k,'| sin colocar',r.unplaced,'| huecos',p.openings.length,'→',b.openings.length);
 for(const l of (d2.length?d2:d).slice(0,4))console.log('    ',l);
 if(k==='nombres')console.log('    TEXT:',text.match(/客|\\U\+5BA2[^\n]*/)?.[0]);
 }catch(e){console.log('EXC '+(h?'[medido] ':'')+k,e.message);}})();
