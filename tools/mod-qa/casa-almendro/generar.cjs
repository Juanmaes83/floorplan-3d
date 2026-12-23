// Casa Almendro · vivienda ficticia de dos plantas, creada desde cero para la prueba completa de la plataforma.
// Uso: node tools/mod-qa/casa-almendro/generar.cjs   → casa-almendro.json (edificio de dos plantas, para abrir en Rubik)
// Todo se define en ejes de muro (mm). Las estancias son la cara interior; los muros salen de sus lados.
const fs=require('node:fs'),path=require('node:path'),R=path.resolve(__dirname,'../../..');
const C=require(R+'/js/project-core.js'),L=require(R+'/js/room-layout.js'),B=require(R+'/js/building-core.js');
const G=require(R+'/js/generic-catalog.js'),SUP=JSON.parse(fs.readFileSync(R+'/assets/materials/catalog.json','utf8')).entries;
const FECHA='2026-12-23T12:00:00.000Z',EXT=250,INT=120,src={method:'manual',review:'confirmed'};
const rect=(x,y,X,Y)=>[[x,y],[X,y],[X,Y],[x,Y]];

const PLANTAS=[{id:'baja',nombre:'Planta baja',alto:2700,
 estancias:[
  {k:'cocina',n:'Cocina y comedor',p:rect(0,0,5200,6400),s:'terrazzo-tiles'},
  {k:'zaguan',n:'Zaguán y escalera',p:[[5200,0],[8800,0],[8800,5200],[10800,5200],[10800,6400],[6600,6400],[5200,6400]],s:'interior-tiles'},
  {k:'lavado',n:'Lavandería',p:rect(8800,0,10800,2300),s:'floor-tiles-04'},
  {k:'bano',n:'Baño de invitados',p:rect(8800,2300,10800,5200),s:'marble-mosaic-tiles'},
  {k:'invitados',n:'Dormitorio de invitados',p:rect(10800,0,14600,6400),s:'diagonal-parquet'},
  {k:'salon',n:'Salón',p:rect(0,6400,6600,12000),s:'herringbone-parquet'},
  {k:'porche',n:'Porche',p:rect(6600,6400,12400,9600),s:'wood-floor-deck',fuera:1},
  {k:'patio',n:'Patio del almendro',p:rect(6600,9600,12400,12000),arco:1,s:'stone-floor',fuera:1}],
 huecos:[ // estancia a cada lado implícita: [tipo, x, y, ancho, alto, antepecho, bisagra, lado, extra]  (x,y = comienzo del hueco sobre el eje)
  ['door',5900,0,1050,2150,0,'start','right',{isEntrance:true}],
  ['opening',5200,1500,1600,2300,0],['opening',5400,6400,1000,2300,0],['opening',1300,6400,2600,2300,0],
  ['door',8800,200,780,2100,0,'end','left'],['door',9400,5200,780,2100,0,'start','left'],['door',10800,5400,820,2100,0,'end','left'],
  ['window',1200,0,2400,1100,1050],['window',0,2300,1800,1300,900],['window',9300,0,900,600,1500],
  ['window',11700,0,2000,1300,900],['window',14600,2400,1600,1400,800],['sliding-door',11300,6400,2400,2250,0],
  ['window',7300,6400,1800,1200,900],
  ['sliding-door',6600,7000,2400,2250,0],['window',6600,10000,1500,1500,700],['window',1000,12000,4200,2000,300],['window',0,8200,1200,1500,700]],
 muros:{cocina:'long-white-tiles',lavado:'floor-tiles-02',bano:'long-white-tiles',salon:'patterned-clay-plaster',invitados:'blue-plaster-wall'}},
 {id:'alta',nombre:'Planta alta',alto:2600,
 estancias:[
  {k:'vestidor',n:'Vestidor',p:rect(0,0,2400,2600),s:'rectangular-parquet'},
  {k:'banop',n:'Baño principal',p:rect(2400,0,5200,2600),s:'marble-tiles'},
  {k:'principal',n:'Dormitorio principal',p:rect(0,2600,5200,6400),s:'oak-wood-planks'},
  {k:'lectura',n:'Distribuidor y lectura',p:[[5200,0],[8800,0],[8800,5200],[10800,5200],[10800,6400],[5200,6400]],s:'wood-floor'},
  {k:'banoc',n:'Baño compartido',p:rect(8800,2300,10800,5200),s:'floor-tiles-08'},
  {k:'norte',n:'Dormitorio norte',p:[[8800,0],[14600,0],[14600,3300],[10800,3300],[10800,2300],[8800,2300]],s:'wood-planks'},
  {k:'sur',n:'Dormitorio sur',p:rect(10800,3300,14600,6400),s:'rectangular-parquet'},
  {k:'terraza',n:'Terraza sobre el salón',p:rect(0,6400,6600,12000),s:'large-floor-tiles-02',fuera:1,peto:1}],
 huecos:[
  ['door',900,2600,780,2100,0,'start','right'],['door',3000,2600,780,2100,0,'start','right'],['door',5200,5300,820,2100,0,'end','right'],
  ['door',8800,200,780,2100,0,'end','left'],['door',9400,5200,780,2100,0,'start','left'],['door',10800,5400,820,2100,0,'end','left'],
  ['sliding-door',1200,6400,2600,2200,0],['door',5400,6400,900,2200,0,'start','right'],
  ['window',3200,0,1000,700,1400],['window',0,3600,1500,1300,900],['window',6000,0,1400,1600,700],['window',11200,0,2200,1300,900],
  ['window',14600,900,1300,1300,900],['window',14600,4200,1300,1300,900],['window',11600,6400,2000,1400,800],['window',7400,6400,1800,1500,700]],
 muros:{banop:'marble-tiles',banoc:'interior-tiles',principal:'plastered-wall-03',sur:'yellow-plaster'},
 barandilla:[[7650,1000,7650,5300],[7650,1000,8740,1000]]}];

// Muebles: [estancia, tipo, nombre, x, y, ancho, fondo, giro, color]. Coordenadas del centro.
const M={baja:[
 ['cocina','counter','Encimera de cuarzo verde',1625,430,3000,600,0,'#6f8a78'],['cocina','ksink','Fregadero bajo la ventana',2000,430,800,450,0,'#c9ced3'],
 ['cocina','fridge','Frigorífico empotrado',3520,480,700,700,0,'#8f979c'],['cocina','ovencol','Columna de hornos',4240,430,620,600,0,'#4c5b53'],
 ['cocina','island','Isla con encimera',2100,2100,2400,950,0,'#8fa595'],['cocina','stove','Placa de inducción',1700,2100,750,450,0,'#22262a'],
 ['cocina','barstool','Taburete 1',1400,2880,420,420,0,'#b8763f'],['cocina','barstool','Taburete 2',2100,2880,420,420,0,'#b8763f'],['cocina','barstool','Taburete 3',2800,2880,420,420,0,'#b8763f'],
 ['cocina','roundtable','Mesa redonda de comedor',2200,4600,1340,1340,0,'#7a4e2d'],['cocina','chair','Silla norte',2200,3690,450,480,0,'#2f5d62'],['cocina','chair','Silla sur',2200,5510,450,480,180,'#2f5d62'],
 ['cocina','chair','Silla oeste',1290,4600,450,480,270,'#2f5d62'],['cocina','chair','Silla este',3110,4600,450,480,90,'#2f5d62'],['cocina','cabinet','Aparador de caña',4920,4600,1700,400,90,'#c49a66'],
 ['zaguan','shoecab','Zapatero de entrada',5450,5300,1100,350,90,'#7a4e2d'],['zaguan','plant','Ficus del zaguán',5550,600,500,500,0,'#5f8a5b'],
 ['lavado','washer','Lavadora',9160,1890,600,600,0,'#dfe4e8'],['lavado','dryer','Secadora',9800,1890,600,600,0,'#dfe4e8'],['lavado','cabinet','Armario de limpieza',10440,900,1100,350,90,'#e6dccc'],
 ['bano','shower','Ducha de invitados',9430,2860,1000,900,0,'#d8e6e4'],['bano','toilet','Inodoro',10350,3400,400,700,90,'#ffffff'],['bano','vanity','Lavabo de cemento',10450,4250,900,480,90,'#8f8a80'],
 ['invitados','bed','Cama de invitados',13400,1900,1500,2000,90,'#d98e5f'],['invitados','nightstand','Mesilla',14200,780,450,400,90,'#6b4a32'],
 ['invitados','desk','Escritorio de roble',11190,2700,1500,600,90,'#b98d5a'],['invitados','officechair','Silla de trabajo',11850,2700,600,600,90,'#33434a'],['invitados','wardrobe','Armario de invitados',11180,4400,1500,600,90,'#cdb79a'],
 ['salon','rug','Alfombra de lana',2700,9300,3000,2200,0,'#c7b299'],['salon','cornersofa','Sofá en esquina terracota',2700,10700,3000,1700,180,'#b5583c'],['salon','coffeetable','Mesa de centro de travertino',2700,9150,1200,700,0,'#d6c7ae'],
 ['salon','tvstand','Mueble bajo de nogal',2700,6760,2000,400,0,'#5c3d28'],['salon','tv','Televisor de 65"',2700,6505,1450,80,0,'#1d1d1f'],['salon','armchair','Butaca mostaza',5300,8700,850,850,90,'#d2a13a'],
 ['salon','floorlamp','Lámpara de pie',5900,9650,420,420,0,'#2b2b2b'],['salon','bookshelf','Librería de obra',300,10550,1600,320,270,'#a67c52'],['salon','plant','Monstera',6050,11450,650,650,0,'#4f7d4a'],
 ['porche','table','Mesa de exterior',9300,7900,2200,1000,0,'#8a6a48'],['porche','chair','Silla de porche 1',8700,7060,450,480,0,'#e7e0d2'],['porche','chair','Silla de porche 2',9900,7060,450,480,0,'#e7e0d2'],['porche','chair','Silla de porche 3',8700,8740,450,480,180,'#e7e0d2'],['porche','chair','Silla de porche 4',9900,8740,450,480,180,'#e7e0d2'],
 ['patio','plant','Almendro',8600,10550,1400,1400,0,'#e6b7c1'],['patio','plant','Lavanda',7150,11200,700,700,0,'#8d7bb0']],
 alta:[
 ['vestidor','wardrobe','Armario a medida oeste',430,1300,2200,600,270,'#d9c7ab'],['vestidor','dresser','Tocador',1650,360,900,450,0,'#8a5a3b'],
 ['banop','bathtub','Bañera exenta',3350,500,1500,700,0,'#f4f6f6'],['banop','vanity','Lavabo doble',4880,1650,1300,500,90,'#3f5e5a'],['banop','toilet','Inodoro suspendido',2830,1450,400,700,270,'#ffffff'],
 ['principal','bed','Cama principal de lino',1250,4550,1800,2000,270,'#a8b5a2'],['principal','nightstand','Mesilla izquierda',380,3350,450,400,270,'#5c3d28'],['principal','nightstand','Mesilla derecha',380,5750,450,400,270,'#5c3d28'],
 ['principal','rug','Alfombra del dormitorio',3000,4550,1400,2400,0,'#d8cdbb'],['principal','armchair','Butaca verde salvia',4550,3250,800,800,45,'#7d9a86'],
 ['lectura','bookshelf','Librería de lectura',5430,3000,2400,320,270,'#8a5a3b'],['lectura','armchair','Butaca de lectura',6850,2000,800,800,90,'#b5583c'],['lectura','sidetable','Mesa auxiliar',6850,2800,450,450,0,'#2f5d62'],['lectura','plant','Kentia',5600,600,600,600,0,'#4f7d4a'],
 ['banoc','shower','Ducha compartida',9430,2860,1000,900,0,'#e4d7c3'],['banoc','toilet','Inodoro',10350,3400,400,700,90,'#ffffff'],['banoc','vanity','Lavabo de roble',10450,4250,900,480,90,'#b98d5a'],
 ['norte','bed','Cama nido',13400,2400,2000,1200,0,'#6f93a8'],['norte','desk','Mesa de estudio',11800,1850,600,1200,0,'#c9a16b'],['norte','chair','Silla de estudio',12350,1100,450,480,0,'#d2a13a'],['norte','wardrobe','Armario norte',10000,1900,1500,600,180,'#e6dccc'],
 ['sur','bed','Cama individual sur',13400,4350,2000,1200,0,'#d2a13a'],['sur','nightstand','Mesilla sur',14270,5350,450,400,90,'#7a4e2d'],['sur','wardrobe','Armario sur',11620,3680,1500,600,0,'#c7b299'],['sur','beanbag','Puf',12300,5700,800,800,0,'#b5583c'],
 ['terraza','sofa','Sofá de terraza',3300,11300,2400,880,180,'#d9d2c3'],['terraza','coffeetable','Mesa baja de terraza',3300,10250,1200,600,0,'#8a6a48'],['terraza','plant','Olivo en maceta',800,11300,900,900,0,'#8aa072'],['terraza','plant','Buganvilla',6000,11400,700,700,0,'#c2477f']]};

const ARCO=Array.from({length:9},(_,i)=>[Math.round(6725+5675*Math.sin(Math.PI/2*(8-i)/8)),Math.round(9600+2275*Math.sin(Math.PI/2*i/8))]);
const FAM={"cocina": "kitchen", "zaguan": "hallway", "lavado": "laundry", "bano": "bathroom", "invitados": "bedroom", "salon": "living", "porche": "terrace", "patio": "terrace", "vestidor": "storage", "banop": "bathroom", "principal": "bedroom", "lectura": "hallway", "banoc": "bathroom", "norte": "bedroom", "sur": "bedroom", "terraza": "terrace"};
const sup=id=>SUP.find(e=>e.id==='surface-'+id)||(()=>{throw Error('Acabado '+id)})();
function planta(f){
 const p=L.blank('Casa Almendro · '+f.nombre.toLowerCase());p.id='prj_almendro-'+f.id;p.createdAt=p.updatedAt=FECHA;
 p.scale={confidence:'estimated',method:'declared-ratio',declaredRatio:'1:100'};p.defaults={wallHeightMm:f.alto,wallThicknessMm:EXT};p.materials=[];
 const mat=(id,kind)=>{const e=sup(id),m='mat_'+e.id+'-'+kind;if(!p.materials.some(x=>x.id===m))p.materials.push({id:m,name:e.name,category:kind,appearance:{color:e.color,preset:e.id,repeatMm:{...e.repeatMm}}});return m;};
 // 1. Lados de todas las estancias, partidos en cada cruce.
 const pts=[];f.estancias.forEach(r=>r.p.forEach(q=>pts.push(q)));const seg=new Map();
 for(const r of f.estancias)r.p.forEach((a,i)=>{const b=r.p[(i+1)%r.p.length],h=a[1]===b[1],k=h?0:1,lo=Math.min(a[k],b[k]),hi=Math.max(a[k],b[k]),c=a[1-k];
  const cut=[...new Set([lo,hi,...pts.filter(q=>q[1-k]===c&&q[k]>lo&&q[k]<hi).map(q=>q[k])])].sort((x,y)=>x-y);
  for(let j=1;j<cut.length;j++){const key=[h?'h':'v',c,cut[j-1],cut[j]].join();(seg.get(key)||seg.set(key,[]).get(key)).push(r);}});
 const grosor=new Map(),muro=[];
 for(const [key,rs] of seg){const [d,c,a,b]=key.split(',').map((v,i)=>i?+v:v),dentro=rs.filter(r=>!r.fuera);
  if(!dentro.length&&!rs.some(r=>r.peto))continue; // porche y patio, abiertos
  const peto=!dentro.length,t=peto?150:dentro.length===2?INT:EXT;grosor.set(key,t);
  const acab=dentro.map(r=>f.muros[r.k]).find(Boolean),s=d==='h'?{x:a,y:c}:{x:c,y:a},e=d==='h'?{x:b,y:c}:{x:c,y:b};
  muro.push({d,c,a,b,w:{id:`wal_almendro-${f.id}-${muro.length+1}`,start:s,end:e,thicknessMm:t,heightMm:peto?1050:f.alto,...(acab?{surfaceMaterialId:mat(acab,'wall')}:{}),structure:peto?'low':t===EXT?'exterior':'partition',status:'new',source:src}});}
 // 2. Un muro por tramo recto con el mismo grosor, altura y acabado: menos piezas y huecos sin cortes.
 muro.sort((x,y)=>x.d.localeCompare(y.d)||x.c-y.c||x.a-y.a);const igual=(x,y)=>x.d===y.d&&x.c===y.c&&x.b===y.a&&x.w.thicknessMm===y.w.thicknessMm&&x.w.heightMm===y.w.heightMm&&x.w.surfaceMaterialId===y.w.surfaceMaterialId;
 const lista=[];for(const m of muro){const u=lista.at(-1);if(u&&igual(u,m)&&!f.estancias.some(r=>r.p.some((q,i)=>{const z=r.p[(i+1)%r.p.length],k=m.d==='h'?0:1;return q[k]===m.a&&z[k]===m.a&&(q[1-k]===m.c||z[1-k]===m.c)&&!r.fuera;}))){u.b=m.b;u.w.end=m.w.end;}else lista.push(m);}
 // Muro curvo del jardín en el formato 1.x: cuarto de elipse en ocho tramos rectos encadenados.
 if(f.id==='baja')ARCO.slice(1).forEach((q,i)=>lista.push({w:{id:`wal_almendro-baja-arco-${i+1}`,start:{x:ARCO[i][0],y:ARCO[i][1]},end:{x:q[0],y:q[1]},thicknessMm:200,heightMm:1800,surfaceMaterialId:mat('mixed-stone-tiles','wall'),structure:'low',status:'new',source:src}}));
 for(const [x,y,X,Y] of f.barandilla||[])lista.push({w:{id:`wal_almendro-${f.id}-baranda-${x}-${Y}`,start:{x,y},end:{x:X,y:Y},thicknessMm:80,heightMm:1000,structure:'low',status:'new',source:src}});
 p.walls=lista.map((m,i)=>({...m.w,id:/baranda|arco/.test(m.w.id)?m.w.id:`wal_almendro-${f.id}-${i+1}`}));
 // 3. Cara interior: cada lado se mete medio grosor de su muro.
 const lado=(a,b)=>{const h=a[1]===b[1],k=h?0:1,lo=Math.min(a[k],b[k]),hi=Math.max(a[k],b[k]);let t=0;for(const [key,v] of grosor){const [d,c,s,e]=key.split(',');if(d===(h?'h':'v')&&+c===a[1-k]&&+s>=lo&&+e<=hi)t=Math.max(t,v);}return t/2;};
 p.rooms=f.estancias.map(r=>{const n=r.p.length,off=r.p.map((a,i)=>{const b=r.p[(i+1)%n],g=lado(a,b);return a[1]===b[1]?{h:1,v:a[1]+(b[0]>a[0]?g:-g)}:{h:0,v:a[0]+(b[1]>a[1]?-g:g)};});
  return {id:`rom_almendro-${f.id}-${r.k}`,name:r.n,family:FAM[r.k],polygon:r.p.map((_,i)=>{const e=off[i],q=off[(i+n-1)%n];if(e.h===q.h){const v=r.p[i];return e.h?[{x:v[0]+60,y:q.v},{x:v[0]+60,y:e.v}]:[{x:q.v,y:v[1]},{x:e.v,y:v[1]}];}return e.h?{x:q.v,y:e.v}:{x:e.v,y:q.v};}).flat(),floorMaterialId:mat(r.s,'floor'),countsTowardArea:!r.fuera,source:src};});
 // 4. Huecos sobre su muro.
 p.openings=f.huecos.map(([kind,x,y,w,h,sill,hinge,side,extra],i)=>{const m=p.walls.find(q=>{const H=q.start.y===q.end.y;return H?(q.start.y===y&&q.start.x<=x&&q.end.x>=x+w&&((x!==q.start.x)||true)&&f._eje(kind,x,y,w)==='h'):(q.start.x===x&&q.start.y<=y&&q.end.y>=y+w&&f._eje(kind,x,y,w)==='v');});
  if(!m)throw Error(`${f.id}: hueco sin muro ${[kind,x,y,w]}`);const off=m.start.y===m.end.y?x-m.start.x:y-m.start.y;
  return {id:`opn_almendro-${f.id}-${i+1}`,kind,wallId:m.id,offsetMm:off,widthMm:w,heightMm:h,sillHeightMm:sill,...(hinge?{swing:{hinge,side}}:{}),...(extra||{}),source:src};});
 // 5. Muebles.
 p.objects=M[f.id].map(([k,type,name,x,y,w,d,r,color],i)=>({id:`obj_almendro-${f.id}-${i+1}`,type,name,position:{x,y},size:{widthMm:w,depthMm:d,heightMm:G.heights[type]},rotationDeg:r,color,roomId:`rom_almendro-${f.id}-${k}`,...(type==='stove'?{elevationMm:900}:type==='ksink'?{elevationMm:800}:type==='tv'?{elevationMm:500}:{})}));
 p.schemaVersion='1.13.0';
 const patio=p.rooms.find(r=>r.id.endsWith('-patio'));if(patio)patio.polygon=[{x:6725,y:9600},...ARCO.map(([x,y])=>({x,y}))];
 C.validate(p,{strict:true});return completar(p,f);
}
// Techos (altura y elementos), interior del armario, capas de muro y peto de cubierta: con las mismas funciones que usa el editor.
const TECHO={baja:[['cocina','pendant',2200,4600],['cocina','pendant',1500,2100],['cocina','pendant',2700,2100],['salon','ceilinglight',2700,9300],['salon','curtaintrack',3100,11780,0,4200],['salon','acwall',5200,6640,0],['zaguan','ceilinglight',6500,3000],['bano','bathheater',9800,4400],['invitados','ceilinglight',12800,3200],['invitados','curtainbox',12700,240,0,2400]],
 alta:[['principal','pendant',2900,4550],['principal','acwall',5010,4400,90],['lectura','pendant',6700,2000],['banop','bathheater',3700,1500],['banoc','ceilinglight',9800,4300],['norte','ceilinglight',12300,1700],['sur','ceilinglight',12700,4900],['vestidor','ceilinglight',1500,1300]]};
function completar(p,f){
 const X=require(R+'/js/r02a-ceiling-contract.js'),K=require(R+'/js/r03-cabinet-core.js'),A=require(R+'/js/r03-cabinet-contract.js'),W=require(R+'/js/mod-inspector.js');
 const ok=r=>{if(!r||r.ok===false){if(process.env.VER){console.log(f.id,JSON.stringify(r?.issues||r).slice(0,300));return p;}throw Error(`${f.id}: ${JSON.stringify(r?.issues||r)}`);};return r.project||r;};
 p=ok(X.setVerticalReference(p,{scope:'project',clearHeightMm:f.alto,reference:'finished-floor',source:'Proyecto ficticio Casa Almendro'}));
 if(f.id==='baja')p=ok(X.setVerticalReference(p,{scope:'room',roomId:'rom_almendro-baja-bano',clearHeightMm:2400,reference:'finished-floor',source:'Falso techo del baño de invitados'}));
 TECHO[f.id].forEach(([k,type,x,y,rot=0,w],i)=>{const c=require(R+'/js/r02a-ceiling-core.js').CATALOG[type];
  p=ok(X.confirmItem(p,{id:`cei_almendro-${f.id}-${i+1}`,type,roomId:`rom_almendro-${f.id}-${k}`,position:{x,y},rotationDeg:rot,size:{widthMm:w||c.widthMm,depthMm:c.depthMm,heightMm:c.heightMm},dropMm:type==='acwall'?200:0,...(/curtain/.test(type)?{curtainLengthMm:f.alto-150}:{})},{confirm:true,confirmedAt:FECHA}));});
 for(const o of p.objects.filter(o=>o.type==='wardrobe'))p=ok(A.write(p,o.id,K.defaultCabinet('wardrobe',{w:o.size.widthMm,d:o.size.depthMm}),{provenance:{height:'edited',boards:'edited',layout:'edited'},updatedAt:FECHA}));
 for(const w of p.walls.filter(w=>w.thicknessMm===EXT&&w.structure==='exterior'))p=ok(W.revised(p,w.id,CAPAS));
 if(f.id==='alta')p=C.setRoofParapet(p,{enabled:true,heightMm:450});
 C.validate(p,{strict:true});return p;
}
const CAPAS=[{name:'Enlucido de yeso',mm:15,eurM3:210},{name:'Ladrillo hueco',mm:70,eurM3:95},{name:'Lana mineral',mm:80,eurM3:120},{name:'Termoarcilla',mm:70,eurM3:110},{name:'Mortero de cal',mm:15,eurM3:260}];
// El eje de cada hueco se deduce del muro en el que cae; si caben los dos, manda la lista de verticales.
for(const f of PLANTAS)f._eje=(k,x,y,w)=>{const v=f.estancias.some(r=>r.p.some((a,i)=>{const b=r.p[(i+1)%r.p.length];return a[0]===b[0]&&a[0]===x&&Math.min(a[1],b[1])<y&&Math.max(a[1],b[1])>=y+w;}));return v?'v':'h';};

const [baja,alta]=PLANTAS.map(planta);
let b=B.create(baja,{name:'Casa Almendro',levelName:'Planta baja'});b.id='bld_casa-almendro';b.levels[0].id='lvl_almendro-baja';
b=B.addLevel(b,alta,{name:'Planta alta',elevationMm:3000,slabThicknessMm:300});b.levels[1].id='lvl_almendro-alta';
b=B.setStair(b,{id:'str_almendro-1',fromLevelId:'lvl_almendro-baja',toLevelId:'lvl_almendro-alta',startMm:{x:8210,y:1050},rotationDeg:90,widthMm:1000,runLengthMm:4250,risers:17});
b=B.setSite(b,{northOffsetDeg:25,location:{latitude:40.75,longitude:-4.02,timeZone:'Europe/Madrid',source:{providerId:'manual',type:'user-entered',sourceName:'Dirección ficticia: Camino de los Almendros 7, Valdealmendro'}}});b.createdAt=b.updatedAt=FECHA;B.validate(b);
// Segunda versión: la misma casa con muros curvos e inclinados de verdad (formato 2.x). Solo se puede editar con la función activada.
function curva(){
 globalThis.RUBIK_OP07_STATE='active';const n=C.clone(b),paso=(p,r)=>{if(!r.ok)throw Error(JSON.stringify(r));return r.project;};
 const sur=(p,y)=>p.walls.find(w=>w.start.y===y&&w.end.y===y&&Math.abs(w.end.x-w.start.x)>5000);
 for(const l of n.levels){const w=sur(l.project,12000);l.project=paso(0,C.setWallCurve(l.project,w.id,{x:(w.start.x+w.end.x)/2,y:12000+1800}));}
 const a=n.levels[0].project,arco=a.walls.filter(w=>w.id.includes('-arco-')).at(-1);n.levels[0].project=paso(0,C.setWallEndHeight(a,arco.id,900));
 n.id='bld_casa-almendro-curva';n.name='Casa Almendro · fachada curva';n.levels.forEach(l=>{l.project.id+='-curva';l.project.updatedAt=FECHA;});B.validate(n);return n;
}
if(require.main===module){fs.writeFileSync(path.join(__dirname,'casa-almendro-curva.json'),JSON.stringify(curva(),null,1)+'\n');const out=path.join(__dirname,'casa-almendro.json');fs.writeFileSync(out,JSON.stringify(b,null,1)+'\n');
 const a=q=>q.rooms.map(r=>[r.name,Math.abs(r.polygon.reduce((s,v,i)=>{const z=r.polygon[(i+1)%r.polygon.length];return s+v.x*z.y-z.x*v.y;},0))/2e6,r.countsTowardArea]);
 for(const q of [baja,alta]){console.log(q.name,q.walls.length,'muros',q.openings.length,'huecos',q.objects.length,'muebles',a(q).map(x=>x[0]+' '+x[1].toFixed(2)).join(' · '),'| útil',a(q).filter(x=>x[2]).reduce((s,x)=>s+x[1],0).toFixed(2));}
 console.log(B.stairInfo?JSON.stringify(B.stairInfo(b,b.stairs[0])):'');for(const w of B.warnings(b))console.log(w.code,w.message);}
module.exports={edificio:b,curva,plantas:[baja,alta]};
