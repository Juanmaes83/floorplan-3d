// «Desde el paisaje» · suelo cercano, segundo corte (revisión del emplazamiento real, 09/12): esquinas de los cruces cerradas,
// continuidad de la acera a la puerta y tono de acera/bordillo moderado. Sin Blender: las funciones se extraen por AST de
// scripts/interop/blender-entorno.py y son las mismas que usa el rodaje.
// - cruce, T, unión en ángulo, cruce agudo y cruce oblicuo: cada esquina se cierra con un cuarto de círculo de acera tangente a
//   las dos aceras (sin huecos: cada banda de acera es una sola cadena; sin solapes: ningún punto bajo dos pisadas) y el asfalto
//   entre el bordillo curvo y la esquina de las calzadas se rellena;
// - vado: el bordillo baja a 2 cm en el punto de la senda y la pisada sube en rampa; fuera del vado, 14 cm;
// - senda de acceso: recorrido en L de la puerta (en rincón) a la acera de la calle de acceso sin pisar el edificio; sin
//   recorrido libre no se inventa; la cinta queda sobre el terreno y entra en la acera a su cota;
// - tono: acera y bordillo más oscuros y desaturados que en el primer corte (crema cerca de la fachada clara del proyecto).
const {test}=require('node:test'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),path=require('node:path');
const ENT=path.join(__dirname,'../scripts/interop/blender-entorno.py');
const PY=`
import ast,json,sys,math
def extrae(p,nombres,consts=()):
  mod=ast.parse(open(p,encoding='utf-8').read())
  keep=[n for n in mod.body if (isinstance(n,ast.Assign) and any(getattr(t,'id','') in consts for t in n.targets)) or (isinstance(n,ast.FunctionDef) and n.name in nombres)]
  ns={};exec(compile(ast.Module(body=keep,type_ignores=[]),p,'exec'),ns);return ns
E=extrae(sys.argv[1],('en_poligono','cruces','aceras','senda_acceso','cinta','_dist_seg'),('ACERA','ALBEDO','SATURACION'))
a=json.loads(sys.argv[2]);out={'ACERA':E['ACERA'],'ALBEDO':E['ALBEDO'],'SATURACION':E['SATURACION']}
def seccion(pts,w,zr=0.07):
  o=[]
  for i,(x,y) in enumerate(pts):
    p=pts[max(0,i-1)];q=pts[min(len(pts)-1,i+1)];dx,dy=q[0]-p[0],q[1]-p[1];L=(dx*dx+dy*dy)**.5 or 1
    o.append((x,y,-dy/L,dx/L,zr,zr))
  return {'w':w,'pts':o}
def linea(x0,y0,x1,y1):
  n=int(math.ceil(max(abs(x1-x0),abs(y1-y0))));return [(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n) for i in range(n+1)]
for nombre,esc in a['escenarios'].items():
  secs=[seccion(linea(*r['de'],*r['a']),r['w']) for r in esc['calles']]
  info={}
  V,F,n=E['aceras'](secs,lambda x,y:0.0,vados=[tuple(v) for v in esc.get('vados',[])],info=info)
  out[nombre]={'V':V,'F':F,'n':n,'info':{k:v for k,v in info.items() if k!='vados_z'},'vz':info.get('vados_z',[])}
secs=[seccion(linea(*r['de'],*r['a']),r['w']) for r in a['escenarios']['cruce']['calles']]
for sec in secs:
  sec['pts']=[(x,y,u,v,.3+.01*x,.3+.01*x) for x,y,u,v,_,_ in sec['pts']]
V,F,n=E['aceras'](secs,lambda x,y:0.0)
out['union']=[V[q[0]] for q,m in F if m==2]
# senda: puerta en rincón (como la vivienda sintética): ala norte a 0,56 m del eje de la puerta, que mira al oeste; calle al norte
ala=[(-6.2,-2.915),(4,-2.915),(4,6),(-6.2,6)];resto=[(-1.34,-6),(4,-6),(4,-2.9),(-1.34,-2.9)]
obst=lambda x,y:E['en_poligono'](x,y,ala) or E['en_poligono'](x,y,resto)
s=E['senda_acceso']((-1.225,-3.475),(-1,0),[(-70,24.906),(0,24.906)],3.25,obst,ancho=1.2,holgura=.15,puerta_ancho=.89)
out['senda']=s
out['senda_libre']=all(not obst(x,y) for (p,q) in zip(s['eje'][1:],s['eje'][2:]) for t in range(0,101) for x,y in [(p[0]+(q[0]-p[0])*t/100,p[1]+(q[1]-p[1])*t/100)])
out['senda_bloqueada']=E['senda_acceso']((0,0),(1,0),[(-50,30),(50,30)],3,lambda x,y:x>.5)
V,F=E['cinta'](s['eje'],lambda x,y:0.1*x,1.2,z_fin=1.0)
out['cinta']={'V':V,'F':F}
print(json.dumps(out))
`;
const PYTHONS=[...(process.env.PYTHON?[[process.env.PYTHON]]:[]),['python3'],['python'],['py','-3']];
const python=PYTHONS.find(([cmd,...pre])=>{try{return /^Python 3\./.test(execFileSync(cmd,[...pre,'--version'],{stdio:['ignore','pipe','pipe']}).toString());}catch{return false;}});
if(!python)throw Error('paisaje-esquinas: no hay Python 3 (PYTHON, python3, python o py -3)');
const rad=g=>g*Math.PI/180,dir=(g,L)=>[Math.cos(rad(g))*L,Math.sin(rad(g))*L];
const ESC={
 cruce:{calles:[{de:[-20,0],a:[20,0],w:3},{de:[0,-20],a:[0,20],w:2.5}],esquinas:4,giros:0,bandas:4},
 te:{calles:[{de:[-20,0],a:[20,0],w:3},{de:[0,0],a:[0,20],w:2.5}],esquinas:2,giros:0,bandas:3},
 ele:{calles:[{de:[-20,0],a:[0,0],w:3},{de:[0,0],a:[0,20],w:3}],esquinas:1,giros:1,bandas:2},
 agudo:{calles:[{de:[-20,0],a:[20,0],w:3},{de:[0,0],a:dir(40,25),w:3}],esquinas:2,giros:0,bandas:3},
 oblicuo:{calles:[{de:[-20,0],a:[20,0],w:3},{de:dir(250,20),a:dir(70,20),w:3.25}],esquinas:4,giros:0,bandas:4},
 vado:{calles:[{de:[0,0],a:[30,0],w:3}],vados:[[15,3,.9]],esquinas:0,giros:0,bandas:2}};
const R=JSON.parse(execFileSync(python[0],[...python.slice(1),'-I','-c',PY,ENT,JSON.stringify({escenarios:ESC})],{maxBuffer:1<<28}).toString());
const k3=p=>p.map(v=>Math.round(v*1000)).join(',');
// caras horizontales de acera (coronación del bordillo y pisada) proyectadas en planta
const planas=r=>r.F.filter(([q,m])=>m!==2&&new Set(q.map(i=>k3(r.V[i].slice(0,2)))).size>=3).map(([q])=>q.map(i=>r.V[i]));
const dentro=(p,poly,eps)=>{let sg=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<1e-9)continue;
 const c=((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/L;if(Math.abs(c)<eps)return false;const s=Math.sign(c);if(sg&&s!==sg)return false;sg=s;}return true;};

for(const [nombre,e] of Object.entries(ESC)){
 test(`${nombre}: esquinas cerradas con bordillo curvo, sin huecos ni solapes`,()=>{
  const r=R[nombre];assert.equal(r.info.esquinas,e.esquinas,'esquinas');assert.equal(r.info.giros,e.giros,'giros');
  // sin solapes: ningún punto de una rejilla de 10 cm cae a más de 1 cm dentro de dos caras
  const P=planas(r);const caja=P.map(q=>[Math.min(...q.map(v=>v[0])),Math.min(...q.map(v=>v[1])),Math.max(...q.map(v=>v[0])),Math.max(...q.map(v=>v[1]))]);
  let solapes=0;for(let x=-15;x<=15;x+=.1)for(let y=-15;y<=15;y+=.1){let n=0;for(let i=0;i<P.length;i++){const c=caja[i];if(x<c[0]||x>c[2]||y<c[1]||y>c[3])continue;if(dentro([x,y],P[i],.01))n++;}if(n>1)solapes++;}
  assert.equal(solapes,0,'solapes');
  // sin huecos: los cantos transversales de la pisada que no comparte ninguna otra cara son solo los dos extremos de cada banda
  const cnt=new Map();for(const [q,m] of r.F){if(m!==1)continue;for(const [a,b] of [[q[0],q[3]],[q[1],q[2]]]){const ka=k3(r.V[a]),kb=k3(r.V[b]);const k=ka<kb?ka+'|'+kb:kb+'|'+ka;cnt.set(k,(cnt.get(k)||0)+1);}}
  const sueltos=[...cnt.values()].filter(v=>v===1).length;assert.equal(sueltos,2*e.bandas,`extremos sueltos (${sueltos})`);
  // el asfalto de la esquina queda a la cota de la calzada y mira hacia arriba
  const asf=r.F.filter(([,m])=>m===2);assert.equal(asf.length>0,e.esquinas+e.giros>0);
  for(const [q] of asf){const [a,b,c]=q.map(i=>r.V[i]);assert.ok((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>0,'asfalto hacia arriba');for(const v of [a,b,c])assert.ok(Math.abs(v[2]-.07)<1e-9);}
  // ninguna pisada dentro de una calzada
  for(const q of P)for(const v of q)for(const c of e.calles){const [x0,y0]=c.de,[x1,y1]=c.a;const dx=x1-x0,dy=y1-y0,L2=dx*dx+dy*dy;const t=Math.max(0,Math.min(1,((v[0]-x0)*dx+(v[1]-y0)*dy)/L2));
   assert.ok(Math.hypot(v[0]-x0-dx*t,v[1]-y0-dy*t)>=c.w-1e-6,`pisada sobre la calzada: ${v}`);}
 });
}
test('vado: el bordillo baja a 2 cm en el punto de la senda y la pisada sube en rampa; fuera, 14 cm',()=>{
 const r=R.vado,A=R.ACERA;const cor=r.V.filter((v,i)=>i%5===1&&v[1]>0);   // vértice A1: coronación en la cara vista
 const en=x=>cor.find(v=>Math.abs(v[0]-x)<1e-6)[2];
 assert.ok(Math.abs(en(15)-(0.07+.02))<1e-9,'2 cm en el vado');assert.ok(Math.abs(en(2)-(0.07+A.alto))<1e-9,'14 cm lejos');
 assert.ok(en(16)>en(15)&&en(16)<en(18),'transición');assert.ok(r.vz.length>=1&&r.vz.every(q=>Math.abs(q[2]-(0.07+A.alto))<1e-9),'la cara de atrás conserva la coronación');
});
test('senda de acceso: en L desde la puerta en rincón hasta la acera de la calle de acceso, sin pisar el edificio',()=>{
 const s=R.senda;assert.ok(s,'hay senda');assert.equal(s.eje.length,3);assert.ok(R.senda_libre);
 const [u,m,f]=s.eje;assert.ok(Math.abs(u[0]-(-1.275))<1e-9,'arranca en el umbral');assert.ok(Math.abs(m[1]-u[1])<1e-9,'rellano perpendicular a la fachada');
 assert.ok(m[0]<-6.2-.6,'dobla pasada la esquina del ala');assert.ok(Math.abs(f[0]-m[0])<1e-6,'tramo perpendicular a la calle');
 assert.ok(Math.abs(f[1]-(24.906-3.25-R.ACERA.ancho-R.ACERA.bordillo))<1e-6,'termina en el borde exterior de la acera');
 assert.ok(Math.abs(s.vado[1]-(24.906-3.25))<1e-6,'vado en el bordillo');assert.ok(Math.abs(s.desplazamiento)<=.6-.445+.05+1e-9,'la senda cubre la puerta');
 assert.equal(R.senda_bloqueada,null,'sin recorrido libre no se inventa');
});
test('cinta de la senda: pisada hacia arriba, 3 cm sobre el terreno y entrada en la acera a su cota',()=>{
 const {V,F}=R.cinta;const pis=F.filter(([,m])=>m===1);assert.ok(pis.length>40);
 for(const [q] of pis){const [a,b,c]=q.map(i=>V[i]);assert.ok((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>0,'hacia arriba');}
 const tops=pis.flatMap(([q])=>q.map(i=>V[i]));for(const v of tops)assert.ok(v[2]>=0.1*v[0]+.03-1e-6||v[2]>=1.0-1e-6,`bajo el terreno: ${v}`);
 assert.ok(tops.some(v=>Math.abs(v[2]-1.0)<1e-6),'llega a la cota de la acera');
});
test('tono: acera y bordillo grises y más oscuros (antes 0,26 y 0,36 sin desaturar)',()=>{
 assert.ok(R.ALBEDO['ext-acera']<=.2&&R.ALBEDO['ext-bordillo']<=.3);assert.ok(R.SATURACION['ext-acera']<=.5&&R.SATURACION['ext-bordillo']<=.5);
 assert.equal(R.SATURACION['ext-asfalto'],1);assert.equal(R.ACERA.radio,3);
 // color medio lineal de las losetas de Poly Haven (concrete_pavers, medido): con la saturación y el albedo nuevos queda gris
 const m=[.138,.113,.087],lum=.2126*m[0]+.7152*m[1]+.0722*m[2],g=lum,s=R.SATURACION['ext-acera'],k=R.ALBEDO['ext-acera']/lum;
 const c=m.map(v=>(g+(v-g)*s)*k);assert.ok(c[0]/c[2]<1.2,`relación rojo/azul ${c[0]/c[2]}`);
});

test('Cruce en pendiente: el abanico llega a la menor cota de los dos bordes',()=>{
  assert.ok(R.union.length);
  for(const [x,y,z] of R.union){
    assert.ok(Math.abs(Math.abs(x)-2.5)<1e-6 && Math.abs(Math.abs(y)-3)<1e-6);
    assert.ok(Math.abs(z-Math.min(.3,.3+.01*x))<1e-6);
  }
});
