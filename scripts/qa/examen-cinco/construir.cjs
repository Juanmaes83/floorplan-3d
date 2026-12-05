'use strict';
/* Examen de cinco proyectos · entradas sintéticas y fichas de referencia.
   Uso: node scripts/qa/examen-cinco/construir.cjs [--check]
   Escribe docs/qa/examen-cinco/entradas/*, fichas/*.md y referencia.json. Con --check no escribe: compara con lo
   publicado y sale con código 1 si algo cambiaría (las entradas son deterministas).

   La ficha es INDEPENDIENTE de RUBIK: superficies, perímetros y longitudes se calculan aquí con la fórmula del área
   de Gauss y la distancia euclídea sobre las coordenadas que este script define o recibe. No se usa ningún cálculo
   de superficie, medición o presupuesto de RUBIK. Los módulos de RUBIK solo se usan para CONSTRUIR y VALIDAR el
   archivo de entrada (room-layout, project-core y building-core), igual que haría el producto al guardar.
   Ningún proyecto es real: nombres, coordenadas y ubicación son inventados. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ROOT=path.resolve(__dirname,'..','..','..');
const C=require(path.join(ROOT,'js/project-core.js')),L=require(path.join(ROOT,'js/room-layout.js'));
const B=require(path.join(ROOT,'js/building-core.js')),P=require(path.join(ROOT,'js/project-package.js')),T=require(path.join(ROOT,'js/tracing-core.js'));
const reference=require(path.join(ROOT,'js/reference-project.js')),irregularHome=require(path.join(ROOT,'tests/helpers/irregular-home.cjs'));
const buildingFixture=require(path.join(ROOT,'tests/fixtures/building-fixture.cjs'));
const OUT=path.join(ROOT,'docs/qa/examen-cinco'),CHECK=process.argv.includes('--check');
const STAMP='2026-12-03T23:00:00.000Z';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');

// ---------- Cálculo independiente ----------
const area=poly=>Math.abs(poly.reduce((s,p,i)=>{const q=poly[(i+1)%poly.length];return s+p.x*q.y-q.x*p.y;},0))/2;
const perimeter=poly=>poly.reduce((s,p,i)=>{const q=poly[(i+1)%poly.length];return s+Math.hypot(q.x-p.x,q.y-p.y);},0);
const len=w=>Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y);
const m2=mm2=>Math.round(mm2/1e4)/100;           // mm² → m², 2 decimales
const m=mm=>Math.round(mm/10)/100;                // mm → m, 2 decimales
const es=(n,d=2)=>Number(n).toFixed(d).replace('.',',');
const bbox=poly=>{const xs=poly.map(p=>p.x),ys=poly.map(p=>p.y);return {w:Math.max(...xs)-Math.min(...xs),d:Math.max(...ys)-Math.min(...ys)};};
const orthogonal=poly=>poly.every((p,i)=>{const q=poly[(i+1)%poly.length];return p.x===q.x||p.y===q.y;});

function truth(project){
 const rooms=project.rooms.map(r=>{const b=bbox(r.polygon),rect=r.polygon.length===4&&orthogonal(r.polygon);
  return {id:r.id,nombre:r.name,vertices:r.polygon.length,forma:rect?'rectangular':orthogonal(r.polygon)?'ortogonal no rectangular':'con lados oblicuos',
   cotas:rect?`${es(m(b.w))} × ${es(m(b.d))} m`:`envolvente ${es(m(b.w))} × ${es(m(b.d))} m`,superficieM2:m2(area(r.polygon)),perimetroM:m(perimeter(r.polygon)),computa:r.countsTowardArea!==false};});
 const walls={};for(const w of project.walls){const k=w.status||'sin estado';walls[k]=walls[k]||{n:0,longitudM:0};walls[k].n++;walls[k].longitudM=Math.round((walls[k].longitudM+len(w)/1000)*100)/100;}
 const openings={};for(const o of project.openings||[])openings[o.kind]=(openings[o.kind]||0)+1;
 return {rooms,// Total = suma exacta redondeada (como la calcula RUBIK); la suma de los redondeos por estancia puede diferir en 0,01.
  superficieUtilM2:m2(project.rooms.filter(r=>r.countsTowardArea!==false).reduce((s,r)=>s+area(r.polygon),0)),sumaRedondeosM2:Math.round(rooms.filter(r=>r.computa).reduce((s,r)=>s+r.superficieM2,0)*100)/100,muros:walls,huecos:openings,
  alturaMuroMm:[...new Set(project.walls.map(w=>w.heightMm))],grosorMuroMm:[...new Set(project.walls.map(w=>w.thicknessMm))],
  escala:{confianza:project.scale.confidence,metodo:project.scale.method,...(project.scale.declaredRatio?{declarada:project.scale.declaredRatio}:{})},
  norte:project.site?.northOffsetDeg??null,ubicacion:project.site?.location?{latitud:project.site.location.latitude,longitud:project.site.location.longitude,zona:project.site.location.timeZone,origen:project.site.location.source.type}:null,
  mobiliario:(project.objects||[]).length};
}
const fixed=p=>{p.createdAt=p.updatedAt=STAMP;return p;};
const door=(id,wall,offsetMm,widthMm=800)=>({id,kind:'door',wallId:wall.id,offsetMm,widthMm,heightMm:2100,sillHeightMm:0,swing:{hinge:'start',side:'left'}});
const win=(id,wall,offsetMm,widthMm=1200)=>({id,kind:'window',wallId:wall.id,offsetMm,widthMm,heightMm:1200,sillHeightMm:900});
// El muro cuyo eje coincide con el segmento dado (en mm, con tolerancia de 1 mm).
const wallAt=(p,a,b)=>{const near=(q,r)=>Math.abs(q.x-r.x)<=1&&Math.abs(q.y-r.y)<=1;const w=p.walls.find(w=>(near(w.start,a)&&near(w.end,b))||(near(w.start,b)&&near(w.end,a)));if(!w)throw Error(`sin muro ${JSON.stringify([a,b])}`);return w;};
const SITE_E1={northOffsetDeg:0,location:{latitude:40.4168,longitude:-3.7038,timeZone:'Europe/Madrid',source:{providerId:'examen-cinco',type:'user-entered',sourceName:'Coordenadas de ciudad inventadas para el examen; no es una dirección'}}};

// ---------- E1 · Planta regular ----------
function e1(){
 let p=L.blank('Examen E1 · Piso regular');p.id='prj_examen-e1-regular';p.defaults.wallHeightMm=2700;
 p.scale={confidence:'estimated',method:'declared-ratio',declaredRatio:'1:50',note:'Cotas del plano sintético del examen (sin imagen de origen).'};
 p=L.create(p,{name:'Salón',width:5000,depth:4000,x:0,y:0}).project;
 const salon=p.rooms[0].id;p=L.create(p,{name:'Dormitorio',width:3500,depth:4000,neighborId:salon,side:'right'}).project;
 const dorm=p.rooms[1].id;p=L.create(p,{name:'Cocina',width:5000,depth:2600,neighborId:salon,side:'bottom'}).project;
 // El baño comparte dos muros (con Dormitorio y con Cocina): room-layout solo une por un lado, así que se trazan
 // sus dos muros propios y la estancia con las mismas primitivas de trazado del editor.
 p=C.clone(p);T.wall(p,{x:8860,y:4120},{x:8860,y:6960});T.wall(p,{x:5120,y:6960},{x:8860,y:6960});
 T.room(p,[{x:5240,y:4240},{x:8740,y:4240},{x:8740,y:6840},{x:5240,y:6840}],'Baño');void dorm;
 for(const [i,r] of p.rooms.entries())r.id=['rom_e1-salon','rom_e1-dormitorio','rom_e1-cocina','rom_e1-bano'][i];
 p.walls.forEach((w,i)=>{w.id=`wal_e1-${String(i).padStart(2,'0')}`;w.heightMm=2700;});
 const W=(ax,ay,bx,by)=>wallAt(p,{x:ax,y:ay},{x:bx,y:by});
 p.openings.push(door('opn_e1-entrada',W(-120,-120,-120,4120),1200,900),door('opn_e1-salon-dormitorio',W(5120,-120,5120,4120),2800),
  door('opn_e1-salon-cocina',W(-120,4120,5120,4120),3600),door('opn_e1-dormitorio-bano',W(5120,4120,8860,4120),600),
  win('opn_e1-ventana-salon',W(-120,-120,5120,-120),1900,1500),win('opn_e1-ventana-dormitorio',W(5120,-120,8860,-120),1300),win('opn_e1-ventana-cocina',W(-120,6960,5120,6960),2000,1000));
 p.site=structuredClone(SITE_E1);C.raiseVersion(p,'1.7.0');
 return fixed(p);
}

// ---------- E2 · Planta irregular (vivienda de referencia girada 30° y dormitorio cóncavo) ----------
const E2_NAMES={rom_master:'Dormitorio principal',rom_mbath:'Baño principal',rom_kid:'Dormitorio infantil',rom_gbath:'Baño de invitados',rom_laundry:'Galería de lavado',
 rom_child:'Dormitorio juvenil',rom_kitchen:'Cocina',rom_dining:'Comedor',rom_hall:'Pasillo',rom_living:'Salón',rom_balcony:'Terraza',rom_bay1:'Mirador del dormitorio principal',rom_bay2:'Mirador del dormitorio juvenil'};
// Punto interior para el rótulo de una estancia cóncava: el de la rejilla más alejado de los lados (determinista).
function interiorPoint(poly){const inside=(x,y)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)c=!c;}return c;};
 const seg=(x,y,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)));return Math.hypot(x-a.x-t*dx,y-a.y-t*dy);};
 const xs=poly.map(p=>p.x),ys=poly.map(p=>p.y),x0=Math.min(...xs),y0=Math.min(...ys),sx=(Math.max(...xs)-x0)/60,sy=(Math.max(...ys)-y0)/60;let best=null,bd=-1;
 for(let i=1;i<60;i++)for(let j=1;j<60;j++){const x=x0+i*sx,y=y0+j*sy;if(!inside(x,y))continue;const d=Math.min(...poly.map((p,k)=>seg(x,y,p,poly[(k+1)%poly.length])));if(d>bd){bd=d;best={x:Math.round(x),y:Math.round(y)};}}return best;}
function e2(){
 const p=irregularHome(reference,{angleDeg:30,id:'prj_examen-e2-irregular'});p.name='Examen E2 · Vivienda irregular girada';
 for(const r of p.rooms)r.name=E2_NAMES[r.id]||'Estancia';
 // El ayudante deja sin punto de rótulo la estancia cóncava; RUBIK no rotula en 2D una estancia sin labelAt (incidencia EX-01).
 for(const r of p.rooms)if(!r.labelAt&&r.countsTowardArea!==false)r.labelAt=interiorPoint(r.polygon);
 p.site={northOffsetDeg:120};C.raiseVersion(p,'1.7.0');
 return fixed(p);
}

// ---------- E3 · Reforma parcial sobre E1 ----------
function e3(){
 const p=structuredClone(e1());p.id='prj_examen-e3-reforma';p.name='Examen E3 · Reforma parcial del piso regular';
 for(const w of p.walls)w.status='existing';
 // Cocina abierta: se derriba el muro Salón–Cocina (y su puerta).
 const derribo=wallAt(p,{x:-120,y:4120},{x:5120,y:4120});derribo.status='demolished';derribo.structure='partition';
 p.openings=p.openings.filter(o=>o.wallId!==derribo.id);
 // Vestidor nuevo dentro del dormitorio: tabique de 100 mm y su puerta de 700 mm.
 const dorm=p.rooms.find(r=>r.id==='rom_e1-dormitorio');dorm.id='rom_e3-dormitorio';dorm.polygon=[{x:5240,y:0},{x:7640,y:0},{x:7640,y:4000},{x:5240,y:4000}];dorm.labelAt={x:6440,y:2000};
 p.rooms.push({id:'rom_e3-vestidor',name:'Vestidor',family:'unspecified',polygon:[{x:7740,y:0},{x:8740,y:0},{x:8740,y:4000},{x:7740,y:4000}],labelAt:{x:8240,y:2000},floorMaterialId:dorm.floorMaterialId,countsTowardArea:true,source:{method:'manual',review:'unreviewed'}});
 const tabique={id:'wal_e3-tabique-vestidor',start:{x:7690,y:0},end:{x:7690,y:4000},thicknessMm:100,heightMm:2700,structure:'partition',status:'new',source:{method:'manual',review:'unreviewed'}};
 p.walls.push(tabique);p.openings.push(door('opn_e3-vestidor',tabique,2900,700));
 for(const r of p.rooms)if(r.id.startsWith('rom_e1-'))r.id=r.id.replace('rom_e1-','rom_e3-');
 for(const w of p.walls)if(w.id.startsWith('wal_e1-'))w.id=w.id.replace('wal_e1-','wal_e3-');
 for(const o of p.openings){if(o.id.startsWith('opn_e1-'))o.id=o.id.replace('opn_e1-','opn_e3-');o.wallId=o.wallId.replace('wal_e1-','wal_e3-');}
 return fixed(p);
}

// ---------- E5 · Datos incompletos ----------
function e5(){
 let p=L.blank('Examen E5 · Vivienda con datos incompletos');p.id='prj_examen-e5-incompleto';
 // Escala pendiente (sin calibrar), sin norte, sin ubicación, sin huecos ni mobiliario, estructura desconocida.
 p=L.create(p,{name:'Estancia principal',width:4200,depth:3600,x:0,y:0}).project;
 p=L.create(p,{name:'Habitación',width:3000,depth:3600,neighborId:p.rooms[0].id,side:'right'}).project;
 p.rooms[0].id='rom_e5-principal';p.rooms[1].id='rom_e5-habitacion';p.walls.forEach((w,i)=>{w.id=`wal_e5-${String(i).padStart(2,'0')}`;});
 return fixed(p);
}

function validate(p){C.validate(p,{strict:true});return p;}

// ---------- Fichas ----------
const CASES=[
 {id:'E1',slug:'planta-regular',title:'Planta regular',file:'E1-planta-regular.json',build:e1,
  presentes:['Cuatro estancias rectangulares con cotas','Siete huecos (cuatro puertas y tres ventanas)','Norte (0°, arriba en el plano)','Ubicación a nivel de ciudad, introducida por la persona (inventada)','Altura de muros 2,70 m y grosor 240 mm','Escala declarada 1:50, sin calibrar'],
  ausentes:['Imagen o plano de origen','Calibración confirmada','Mobiliario','Estructura de los muros (desconocida)','Parcela, ortofoto y terreno'],
  esperado:['Las cuatro superficies coinciden con la ficha con tolerancia de ±0,01 m²','Las medidas se rotulan como orientativas (escala estimada)','El estudio solar usa el norte declarado y la ubicación introducida','3D, Presentación y entregables muestran las cuatro estancias con sus nombres']},
 {id:'E2',slug:'planta-irregular',title:'Planta irregular',file:'E2-planta-irregular.json',build:e2,
  presentes:['Trece estancias: dormitorio principal cóncavo (seis vértices), comedor y pasillo no rectangulares y miradores','Planta entera girada 30° en el sentido de las agujas: casi todos los muros son oblicuos al plano','Norte declarado a 120°','Mobiliario de la vivienda de referencia'],
  ausentes:['Ubicación (latitud, longitud y zona horaria)','Mediciones de referencia (se vacían al girar)','Calibración (escala de plantilla 1:60, estimada)'],
  esperado:['Las trece superficies coinciden con la ficha con tolerancia de ±0,05 m², pese a los lados oblicuos','El dormitorio principal conserva su forma cóncava en 2D, 3D y entregables','Sin ubicación no se inventa una: el estudio solar lo dice y no muestra horas de sol','Los nombres visibles en ES/EN no contienen chino']},
 {id:'E3',slug:'reforma-parcial',title:'Reforma parcial',file:'E3-reforma-parcial.json',build:e3,
  presentes:['Piso de E1 con todos los muros existentes','Un muro derribado (Salón–Cocina, 5,24 m) y su puerta retirada','Un tabique nuevo de 100 mm que crea un vestidor, con su puerta de 700 mm','Norte y ubicación de E1'],
  ausentes:['Presupuesto con precios propios (se usan los de la base)','Fecha de obra'],
  esperado:['El muro derribado no se levanta en 3D ni bloquea el paso, y figura como demolición','El tabique nuevo figura como obra nueva y el vestidor suma 4,00 m²','Dormitorio 9,60 m² y vestidor 4,00 m²: la suma (13,60) más 0,10 m × 4,00 m del tabique (0,40 m²) explica los 14,00 m² del dormitorio original','Las cantidades de demolición y de tabique nuevo coinciden con la ficha']},
 {id:'E4',slug:'varias-plantas',title:'Varias plantas',file:'E4-varias-plantas.zip',
  presentes:['Dos plantas: baja con Cocina y Estar, primera con Dormitorio','Escala confirmada en la planta baja y estimada (1:100) en la primera','Planta primera a +3,10 m, forjado de 0,30 m y desplazada 2,60 m','Escalera recta de 14 contrahuellas desde Estar','Una puerta en baja y una ventana en primera; sofá y cama'],
  ausentes:['Norte y ubicación','Cubierta'],
  esperado:['Cada planta muestra sus estancias y superficies, y la planta activa se conserva al guardar y reabrir','La escalera conecta las dos plantas en 3D','Los entregables por planta nombran la planta correcta','La escala confirmada y la estimada se rotulan de forma distinta']},
 {id:'E5',slug:'datos-incompletos',title:'Datos incompletos',file:'E5-datos-incompletos.json',build:e5,
  presentes:['Dos estancias rectangulares con cotas','Muros con altura y grosor por defecto'],
  ausentes:['Escala (pendiente de calibrar)','Norte','Ubicación','Puertas y ventanas','Mobiliario','Estructura de los muros'],
  esperado:['Las superficies coinciden con la ficha, pero se rotulan como orientativas y pendientes de calibrar','No aparece norte, ubicación, horas de sol ni dirección inventados','Los entregables declaran que las medidas son orientativas','Los avisos indican qué falta, sin bloquear el guardado']},
];

const ESC={real:'confirmada',estimated:'estimada',pending:'pendiente de calibrar'};
function fichaMd(c,t,extra=''){
 const rows=t.rooms.map(r=>`| ${r.nombre} | ${r.forma} | ${r.cotas} | ${es(r.superficieM2)} | ${es(r.perimetroM)} | ${r.computa?'sí':'no'} |`).join('\n');
 const muros=Object.entries(t.muros).map(([k,v])=>`${{existing:'existentes',new:'nuevos (estado del dibujo)',demolished:'derribados'}[k]||k}: ${v.n} (${es(v.longitudM)} m de eje)`).join(' · ');
 const huecos=Object.entries(t.huecos).map(([k,v])=>`${{door:'puertas',window:'ventanas'}[k]||k}: ${v}`).join(' · ')||'ninguno';
 return `# ${c.id} · ${c.title}

Ficha de referencia **independiente** de RUBIK: superficies y perímetros calculados con la fórmula del área de Gauss sobre las coordenadas de la entrada (\`scripts/qa/examen-cinco/construir.cjs\`). Proyecto **sintético**: no es una vivienda real.

- **Entrada:** [\`entradas/${c.file}\`](../entradas/${c.file}) · SHA-256 \`${c.sha256}\`
- **Escala:** ${ESC[t.escala.confianza]}${t.escala.declarada?` · declarada ${t.escala.declarada}`:''} (\`${t.escala.confianza}\`, método \`${t.escala.metodo}\`)
- **Orientación:** ${t.norte===null?'**ausente**':`norte a ${t.norte}° en el sentido de las agujas desde arriba del plano`}
- **Ubicación:** ${t.ubicacion?`${t.ubicacion.latitud}, ${t.ubicacion.longitud} · ${t.ubicacion.zona} · ${t.ubicacion.origen} (inventada)`:'**ausente**'}
- **Muros:** ${muros} · altura ${t.alturaMuroMm.map(h=>es(h/1000)).join(' y ')} m · grosor ${t.grosorMuroMm.join(' y ')} mm
- **Huecos:** ${huecos} · **mobiliario:** ${t.mobiliario} piezas
${extra}
| Estancia | Forma | Cotas | Superficie m² | Perímetro m | Computa |
|---|---|---|---:|---:|---|
${rows}
| **Superficie útil** | | | **${es(t.superficieUtilM2)}** | | |

## Datos presentes

${c.presentes.map(x=>'- '+x).join('\n')}

## Datos ausentes (deben seguir ausentes)

${c.ausentes.map(x=>'- '+x).join('\n')}

## Resultado esperado

${c.esperado.map(x=>'- '+x).join('\n')}
`;
}

async function main(){
 const files=new Map(),ref={generado:'scripts/qa/examen-cinco/construir.cjs',casos:{}};
 for(const c of CASES){
  if(c.id==='E4'){
   const fx=buildingFixture.build();
   // El fixture genera IDs aleatorios: se renombran de forma estable (y la fecha) para que el ZIP sea reproducible.
   let txt=JSON.stringify(fx.building);
   fx.building.levels.forEach((l,li)=>{l.project.walls.forEach((w,i)=>{txt=txt.split(w.id).join(`wal_e4-${li}-${String(i).padStart(2,'0')}`);});
    l.project.rooms.forEach((r,i)=>{txt=txt.split(r.id).join(`rom_e4-${li}-${i}`);});});
   const b=JSON.parse(txt);for(const l of b.levels)l.project.createdAt=l.project.updatedAt=STAMP;B.validate(b);
   const {entries}=await B.packageEntries(b,im=>fx.bytesFor(im.id),T.imageInfo);
   const zip=Buffer.from(await P.zip(entries,{check:B.packagePath}).arrayBuffer());
   c.sha256=sha(zip);files.set(`entradas/${c.file}`,zip);
   const levels=b.levels.map(l=>({planta:l.name,cota:l.elevationMm,forjado:l.slabThicknessMm??null,desplazamiento:l.offsetMm??null,...truth(l.project)}));
   const stair=b.stairs?.[0];
   ref.casos[c.id]={archivo:c.file,sha256:c.sha256,tipo:'edificio',edificio:b.id,plantas:levels,escalera:stair?{contrahuellas:stair.risers,anchoMm:stair.widthMm,recorridoMm:stair.runLengthMm}:null,
    norte:b.site?.northOffsetDeg??null,ubicacion:b.site?.location?true:null};
   const parts=levels.map(l=>{const md=fichaMd({...c,title:`${c.title} · ${l.planta}`},l).split('\n');return md.slice(md.findIndex(x=>x.startsWith('| Estancia'))-1,md.findIndex(x=>x.startsWith('| **Superficie útil**'))+1).join('\n');});
   const head=fichaMd(c,{...levels[0],rooms:[],superficieUtilM2:levels.reduce((s,l)=>s+l.superficieUtilM2,0)}).split('\n| Estancia')[0];
   const tail=fichaMd(c,levels[0]).split('## Datos presentes')[1];
   const plantas=levels.map(l=>`**${l.planta}** · cota ${es(l.cota/1000)} m${l.desplazamiento?` · desplazada ${es(l.desplazamiento.x/1000)} m`:''} · escala ${ESC[l.escala.confianza]}${l.escala.declarada?' '+l.escala.declarada:''}`).join('\n\n');
   const porPlanta=levels.map(l=>{const md=fichaMd(c,l);return `  - ${l.planta}: `+md.match(/- \*\*Muros:\*\* (.*)/)[1]+' · '+md.match(/- \*\*Huecos:\*\* (.*)/)[1];}).join('\n');
   files.set(`fichas/${c.id}-${c.slug}.md`,Buffer.from(head.replace(/- \*\*Escala:\*\*.*\n/,'- **Escala:** por planta, ver abajo\n').replace(/- \*\*Muros:\*\*.*\n- \*\*Huecos:\*\*.*\n/,'- **Muros, huecos y mobiliario por planta:**\n'+porPlanta+'\n')+`- **Escalera:** ${stair.risers} contrahuellas · ancho ${stair.widthMm} mm · recorrido ${stair.runLengthMm} mm\n- **Origen:** \`tests/fixtures/building-fixture.cjs\` (edificio sintético de las pruebas multiplanta)\n\n${plantas}\n\n`+parts.join('\n\n')+`\n\n**Superficie útil del edificio: ${es(levels.reduce((s,l)=>s+l.superficieUtilM2,0))} m²**\n\n## Datos presentes`+tail));
   continue;
  }
  const p=validate(c.build()),json=Buffer.from(JSON.stringify(p,null,1)+'\n');
  c.sha256=sha(json);files.set(`entradas/${c.file}`,json);
  const t=truth(p);ref.casos[c.id]={archivo:c.file,sha256:c.sha256,tipo:'proyecto',proyecto:p.id,...t};
  files.set(`fichas/${c.id}-${c.slug}.md`,Buffer.from(fichaMd(c,t)));
 }
 files.set('referencia.json',Buffer.from(JSON.stringify(ref,null,1)+'\n'));
 let changed=0;
 for(const [rel,buf] of files){const f=path.join(OUT,rel),same=fs.existsSync(f)&&fs.readFileSync(f).equals(buf);
  if(CHECK){if(!same){changed++;console.log('cambiaría',rel);}continue;}
  if(!same){fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,buf);console.log('escrito',rel);}}
 if(CHECK){console.log(changed?`${changed} archivos cambiarían`:'entradas y fichas al día');process.exit(changed?1:0);}
}
main().catch(e=>{console.error(e);process.exit(1);});
