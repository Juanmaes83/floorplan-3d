// Planos de Casa Almendro en todos los formatos que acepta la plataforma. Uso: node planos.cjs   (necesita Playwright y Python con Pillow y pillow-heif)
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),{plantas}=require('./generar.cjs'),D=path.join(__dirname,'planos');fs.mkdirSync(D,{recursive:true});
const esc=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;');
// Tramos macizos de cada muro, sin sus huecos.
function piezas(p){const out=[];for(const w of p.walls){const L=Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y),u={x:(w.end.x-w.start.x)/L,y:(w.end.y-w.start.y)/L},n={x:-u.y,y:u.x},t=w.thicknessMm/2,at=(s,k)=>[w.start.x+u.x*s+n.x*k,w.start.y+u.y*s+n.y*k];
 // Esquina en L: el muro horizontal llega hasta la cara exterior del otro.
 const esq=q=>{const v=u.y===0&&p.walls.find(z=>z.start.x===z.end.x&&[z.start,z.end].some(c=>c.x===q.x&&c.y===q.y));return v?v.thicknessMm/2:0;},ini=esq(w.start),fin=esq(w.end);
 const os=p.openings.filter(o=>o.wallId===w.id).sort((a,b)=>a.offsetMm-b.offsetMm);let s=-ini;const solid=(a,b)=>b-a>1&&out.push({k:'MUROS',q:[at(a,-t),at(b,-t),at(b,t),at(a,t)]});
 for(const o of os){solid(s,o.offsetMm);const a=o.offsetMm,b=a+o.widthMm;s=b;if(o.kind==='window'||o.kind==='sliding-door')out.push({k:'VENTANAS',q:[at(a,-t),at(b,-t),at(b,t),at(a,t)],eje:[at(a,0),at(b,0)]});
  if(o.kind==='door'){const h=o.swing.hinge==='start',H=at(h?a:b,0),E=at(h?b:a,0),k=o.swing.side==='left'?-1:1,F=[H[0]+n.x*k*o.widthMm,H[1]+n.y*k*o.widthMm];out.push({k:'PUERTAS',H,E,F,r:o.widthMm});}}
 solid(s,L+fin);}return out;}
function svg(p){const xs=p.walls.flatMap(w=>[w.start.x,w.end.x]),ys=p.walls.flatMap(w=>[w.start.y,w.end.y]),x0=Math.min(...xs)-1900,y0=Math.min(...ys)-1900,W=Math.max(...xs)+1200-x0,H=Math.max(...ys)+2300-y0,P=q=>q.map(v=>v.map(Math.round).join()).join(' ');
 const X=Math.max(...xs),Y=Math.max(...ys);let s=`<svg xmlns="http://www.w3.org/2000/svg" width="${W/100}mm" height="${H/100}mm" viewBox="${x0} ${y0} ${W} ${H}"><rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="#fff"/><g stroke="#111" stroke-width="18" fill="none" font-family="Arial,sans-serif">`;
 for(const r of p.rooms.filter(r=>!r.countsTowardArea))s+=`<polygon points="${P(r.polygon.map(v=>[v.x,v.y]))}" stroke-dasharray="120 80" stroke-width="10"/>`;
 for(const z of piezas(p)){if(z.k==='MUROS')s+=`<polygon points="${P(z.q)}" fill="#111"/>`;else if(z.k==='VENTANAS')s+=`<polygon points="${P(z.q)}" fill="#fff"/><line x1="${z.eje[0][0]}" y1="${z.eje[0][1]}" x2="${z.eje[1][0]}" y2="${z.eje[1][1]}"/>`;else{const c=(z.E[0]-z.H[0])*(z.F[1]-z.H[1])-(z.E[1]-z.H[1])*(z.F[0]-z.H[0]);s+=`<path d="M${z.H.join()} L${z.F.join()} A${z.r} ${z.r} 0 0 ${c>0?0:1} ${z.E.join()}"/>`;}}
 for(let i=0;i<=17;i++)s+=`<line x1="7710" x2="8710" y1="${1050+250*i}" y2="${1050+250*i}" stroke-width="10"/>`;
 s+='<g fill="#111" stroke="none" text-anchor="middle">';for(const r of p.rooms){const q=r.polygon,a=Math.abs(q.reduce((t,v,i)=>{const z=q[(i+1)%q.length];return t+v.x*z.y-z.x*v.y},0))/2e6,b=[Math.min(...q.map(v=>v.x)),Math.max(...q.map(v=>v.x)),Math.min(...q.map(v=>v.y)),Math.max(...q.map(v=>v.y))];const ele=/zaguan|lectura/.test(r.id),nor=/norte/.test(r.id),cx=ele?6450:nor?12700:/patio/.test(r.id)?8600:(b[0]+b[1])/2,cy=ele?4100:(b[2]+b[3])/2,g=b[1]-b[0]<2600?190:240,l=r.name.split(/ (?=y |de |sobre |principal|compartido|del )/);
  l.forEach((v,i)=>s+=`<text x="${cx}" y="${cy+i*g*1.2}" font-size="${g}">${esc(v)}</text>`);s+=`<text x="${cx}" y="${cy+l.length*g*1.2}" font-size="${g*.85}">${a.toFixed(2).replace('.',',')} m²</text>`;}
 const cota=(a,b,v,h)=>h?`<path d="M${a} ${v} H${b} M${a-60} ${v+60} l120 -120 M${b-60} ${v+60} l120 -120" stroke="#111" stroke-width="10" fill="none"/><text x="${(a+b)/2}" y="${v-80}" font-size="230">${b-a}</text>`:`<path d="M${v} ${a} V${b} M${v-60} ${a+60} l120 -120 M${v-60} ${b+60} l120 -120" stroke="#111" stroke-width="10" fill="none"/><text transform="translate(${v-80} ${(a+b)/2}) rotate(-90)" font-size="230">${b-a}</text>`;
 s+=cota(0,14600,-1100,1)+cota(0,5200,-500,1)+cota(5200,8800,-500,1)+cota(8800,14600,-500,1)+cota(0,12000,-1100,0)+cota(0,6400,-500,0)+cota(6400,12000,-500,0);
 s+=`<text x="${(x0+x0+W)/2}" y="${Y+1500}" font-size="330">CASA ALMENDRO · ${p.name.split('· ')[1].toUpperCase()} · E 1:100 · cotas en mm · vivienda ficticia</text></g></g></svg>`;return {s,W,H,x0,y0};}
// DXF R12 escrito a mano, en mm y con la Y hacia arriba: no pasa por el exportador de Rubik.
function dxf(p){const o=[],c=(...a)=>{for(let i=0;i<a.length;i+=2)o.push(String(a[i]).padStart(3),a[i+1]);},f=v=>(Math.round(v*10)/10).toFixed(1),ln=(k,a,b)=>c(0,'LINE',8,k,10,f(a[0]),20,f(-a[1]),30,'0.0',11,f(b[0]),21,f(-b[1]),31,'0.0');
 c(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES');
 for(const z of piezas(p)){if(z.q)z.q.forEach((a,i)=>ln(z.k,a,z.q[(i+1)%4]));if(z.eje)ln(z.k,...z.eje);if(z.H){ln(z.k,z.H,z.F);const g=q=>(Math.atan2(-(q[1]-z.H[1]),q[0]-z.H[0])*180/Math.PI+360)%360;let a=g(z.E),b=g(z.F);if((b-a+360)%360>180)[a,b]=[b,a];c(0,'ARC',8,z.k,10,f(z.H[0]),20,f(-z.H[1]),30,'0.0',40,f(z.r),50,f(a),51,f(b));}}
 for(const r of p.rooms){const q=r.polygon;c(0,'TEXT',8,'TEXTOS',10,f(q.reduce((s,v)=>s+v.x,0)/q.length),20,f(-q.reduce((s,v)=>s+v.y,0)/q.length),30,'0.0',40,'200.0',1,r.name.normalize('NFD').replace(/[\u0300-\u036f]/g,''));}
 c(0,'ENDSEC',0,'EOF');return o.join('\n')+'\n';}
// Escaneo RoomPlan (metros, Y hacia arriba), como el que exporta un iPhone con LiDAR.
function roomplan(p){const m=v=>Math.round(v)/1000,sf=(id,cat,w,s,l,z,h,parent)=>{const L=Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y),ux=(w.end.x-w.start.x)/L,uy=(w.end.y-w.start.y)/L,c=s+l/2;return {identifier:id,...(parent?{parentIdentifier:parent}:{}),category:cat,dimensions:[m(l),m(h),0],transform:[ux,0,uy,0,0,1,0,0,-uy,0,ux,0,m(w.start.x+ux*c),m(z+h/2),m(w.start.y+uy*c),1]};};
 const W=new Map(p.walls.map(w=>[w.id,w])),o={version:2,walls:p.walls.map(w=>sf(w.id,{wall:{}},w,0,Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y),0,w.heightMm)),doors:[],windows:[],openings:[],objects:[]};
 for(const q of p.openings){const k=q.kind==='window'?'windows':q.kind==='opening'?'openings':'doors';o[k].push(sf(q.id,k==='doors'?{door:{isOpen:false}}:{[k.slice(0,-1)]:{}},W.get(q.wallId),q.offsetMm,q.widthMm,q.sillHeightMm,q.heightMm,q.wallId));}return o;}
(async()=>{const b=await require('playwright').chromium.launch();const pg=await b.newPage();
 for(const p of plantas){const n='planta-'+p.id.split('-')[1],q=svg(p);fs.writeFileSync(`${D}/${n}.svg`,q.s);fs.writeFileSync(`${D}/${n}.dxf`,dxf(p),'latin1');
  await pg.setContent(`<style>@page{size:${q.W/100}mm ${q.H/100}mm;margin:0}body{margin:0}svg{display:block}</style>`+q.s);await pg.pdf({path:`${D}/${n}.pdf`,preferCSSPageSize:true,pageRanges:'1'});
  fs.writeFileSync(`${D}/${n}-roomplan.json`,JSON.stringify(roomplan(p),null,1));const w=Math.round(q.W/10),h=Math.round(q.H/10);await pg.setViewportSize({width:w,height:h});await pg.setContent('<style>body{margin:0}svg{display:block;width:'+w+'px;height:'+h+'px}</style>'+q.s);await pg.screenshot({path:`${D}/${n}.png`});}
 // PDF de dos páginas: las dos plantas juntas.
 const [u,v]=plantas.map(svg);await pg.setContent(`<style>@page{size:${u.W/100}mm ${u.H/100}mm;margin:0}body{margin:0}svg{display:block;break-after:page}svg:last-child{break-after:auto}</style>`+u.s+v.s);await pg.pdf({path:`${D}/dos-plantas.pdf`,preferCSSPageSize:true});
 await pg.setViewportSize({width:480,height:160});await pg.setContent(`<body style="margin:0"><svg width="480" height="160" viewBox="0 0 480 160"><rect width="480" height="160" fill="#fff"/><path d="M78 130V84M78 96C52 92 38 70 44 44C66 48 78 66 78 92M78 88C84 60 100 40 124 36C128 66 108 86 78 92" fill="none" stroke="#b5583c" stroke-width="9" stroke-linecap="round"/><text x="150" y="84" font-family="Georgia,serif" font-size="42" fill="#2f4a3f">Taller Almendro</text><text x="152" y="116" font-family="Arial" font-size="18" fill="#6b7a70">Arquitectura ficticia de prueba</text></svg>`);await pg.screenshot({path:path.join(__dirname,'logo-taller-almendro.png')});
 await b.close();
 execFileSync('python3',['-c',`
import sys
from PIL import Image
import pillow_heif;pillow_heif.register_heif_opener()
d=sys.argv[1]
i=Image.open(d+'/planta-baja.png').convert('RGB')
i.save(d+'/planta-baja.jpg',quality=88);i.save(d+'/planta-baja.webp',quality=85);i.save(d+'/planta-baja.avif',quality=70);i.save(d+'/planta-baja.heic',quality=70)
i.convert('L').save(d+'/planta-baja.tif',compression='tiff_lzw');i.quantize(16).save(d+'/planta-baja.gif');i.convert('L').quantize(16).save(d+'/planta-baja.bmp')
f=Image.new('RGB',(i.width+300,i.height+300),(172,160,140));f.paste(i,(150,150));f=f.rotate(1.6,expand=True,fillcolor=(172,160,140),resample=Image.BICUBIC).transpose(Image.ROTATE_90)
e=Image.Exif();e[274]=6;f.save(d+'/foto-movil-girada.jpg',quality=82,exif=e)
a=Image.open(d+'/planta-alta.png').convert('RGB');a.save(d+'/planta-alta.jpg',quality=88)
`,D]);
 fs.writeFileSync(`${D}/no-valido-autocad.dwg`,Buffer.concat([Buffer.from('AC1032'),Buffer.alloc(250)]));fs.writeFileSync(`${D}/no-valido-danado.pdf`,'%PDF-1.4\nesto no es un PDF\n');
})();
