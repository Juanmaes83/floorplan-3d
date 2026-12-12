// «Desde el paisaje» · continuidad calle → acera → puerta (hallazgo de Codex sobre be442d9c, 09/12). Sin Blender: las funciones
// se extraen por AST de scripts/interop/blender-entorno.py y son las mismas que usa el rodaje (conexion_acceso()).
// - caso válido: la senda sale de la puerta, llega a la acera GENERADA de la calle elegida y el rebaje existe en esa acera, con su
//   ancho completo, y en ningún otro bordillo; la cinta entra en la acera a su cota;
// - calle elegida sin acera junto a otra calle con acera: ni senda ni rebaje, con motivo; la acera de la otra calle no cuenta;
// - acceso bloqueado por un muro de parcela sin paso: ni senda ni rebaje, con motivo; con un hueco de 2 m en el muro, sí hay senda;
// - otra calzada entre la puerta y la calle elegida: ni senda ni rebaje;
// - acera de la calle elegida interrumpida frente a la puerta: ni senda ni rebaje (no se salta a otro tramo ni a otra calle).
const {test}=require('node:test'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),path=require('node:path');
const ENT=path.join(__dirname,'../scripts/interop/blender-entorno.py');
const PY=`
import ast,json,sys,math
def extrae(p,nombres,consts=()):
  mod=ast.parse(open(p,encoding='utf-8').read())
  keep=[n for n in mod.body if (isinstance(n,ast.Assign) and any(getattr(t,'id','') in consts for t in n.targets)) or (isinstance(n,ast.FunctionDef) and n.name in nombres)]
  ns={};exec(compile(ast.Module(body=keep,type_ignores=[]),p,'exec'),ns);return ns
E=extrae(sys.argv[1],('en_poligono','cruces','aceras','_dist_seg','llegada_acera','senda_acceso','conexion_acceso','cinta','informe_senda'),('ACERA','MOTIVOS_SENDA'))
def seccion(pts,w,acceso,zr=0.07):
  o=[]
  for i,(x,y) in enumerate(pts):
    p=pts[max(0,i-1)];q=pts[min(len(pts)-1,i+1)];dx,dy=q[0]-p[0],q[1]-p[1];L=(dx*dx+dy*dy)**.5 or 1
    o.append((x,y,-dy/L,dx/L,zr,zr))
  return {'w':w,'pts':o,'acceso':acceso}
def linea(x0,y0,x1,y1):
  n=int(math.ceil(max(abs(x1-x0),abs(y1-y0))));return [(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n) for i in range(n+1)]
# vivienda: fachada norte en y=0, puerta de 0,9 m en (0, 0) mirando al norte
casa=[(-5,-10),(5,-10),(5,0),(-5,0)]
obst=lambda x,y:E['en_poligono'](x,y,casa)
puerta={'x':0.0,'y':0.0,'fx':0.0,'fy':1.0,'ancho':.9}
out={}
for nombre,esc in json.loads(sys.argv[2]).items():
  secs=[seccion(linea(*c['de'],*c['a']),c['w'],c.get('acceso',False)) for c in esc['aceras']]
  calle=[tuple(q) for q in esc['calle']]
  V,F,n,info,acc=E['conexion_acceso'](secs,lambda x,y:0.0,puerta,calle,obst,cajas=[tuple(c) for c in esc.get('cajas',[])],
    cerramientos=[[tuple(q) for q in m] for m in esc.get('muros',[])],calzadas=[([tuple(q) for q in c['eje']],c['w']) for c in esc.get('calzadas',[])],
    sin_acera=tuple(esc['sin_acera']) if esc.get('sin_acera') else None)
  rep=E['informe_senda'](acc,{'streetName':'Calle elegida'},puerta)
  r={'informe':rep,'vz':[list(q[:4])+[list(q[4]) if q[4] else None]+list(q[5:]) for q in info.get('vados_z',[])],'tramos':len(info.get('tramos',[])),
     'curbs':[list(v) for i,v in enumerate(V) if i%5==1]}
  if acc['estado']=='propuesta':
    fin=acc['eje'][-1];tr=[t for t in info['tramos'] if tuple(t[0])==tuple(acc['acera'])]
    r['fin_a_acera']=min(E['_dist_seg'](fin,fin,t[1],t[2]) for t in tr)
    SV,SF=acc['cinta'];r['cinta_fin_z']=max(v[2] for v in SV if math.hypot(v[0]-fin[0],v[1]-fin[1])<.7)
    r['zt']=min(tr,key=lambda t:E['_dist_seg'](fin,fin,t[1],t[2]))[3]
    r['cinta_en_casa']=any(obst(v[0],v[1]) for v in SV if v[2]>=0)
    r['cruza_muro']=any(E['_dist_seg'](p,q,a,b)<.6 for p,q in zip(acc['eje'],acc['eje'][1:]) for m in esc.get('muros',[]) for a,b in zip(m,m[1:]))
  out[nombre]=r
print(json.dumps(out))
`;
const PYTHONS=[...(process.env.PYTHON?[[process.env.PYTHON]]:[]),['python3'],['python'],['py','-3']];
const python=PYTHONS.find(([cmd,...pre])=>{try{return /^Python 3\./.test(execFileSync(cmd,[...pre,'--version'],{stdio:['ignore','pipe','pipe']}).toString());}catch{return false;}});
if(!python)throw Error('paisaje-acceso: no hay Python 3 (PYTHON, python3, python o py -3)');
// calle elegida (residencial, 6,5 m) al norte, en y = 20; otra calle con acera (residencial) al este, en x = 12, de norte a sur
const ELEGIDA={de:[-40,20],a:[40,20],w:3.25,acceso:true},OTRA={de:[12,-30],a:[12,15],w:3.25},EJE=[[-40,20],[40,20]];
const ESC={
 valido:{aceras:[ELEGIDA],calle:EJE},
 sin_acera_junto_a_otra:{aceras:[OTRA],calle:EJE,sin_acera:['Calle elegida','service'],calzadas:[{eje:[[12,-30],[12,15]],w:3.25}]},
 muro:{aceras:[ELEGIDA],calle:EJE,muros:[[[-30,8],[30,8]]]},
 muro_con_hueco:{aceras:[ELEGIDA],calle:EJE,muros:[[[-30,8],[-1,8]],[[1,8],[30,8]]]},
 calzada_en_medio:{aceras:[ELEGIDA],calle:EJE,calzadas:[{eje:[[-40,9],[40,9]],w:2.5}]},
 acera_interrumpida:{aceras:[ELEGIDA],calle:EJE,cajas:[[-6,14,6,16.6]]}};
const R=JSON.parse(execFileSync(python[0],[...python.slice(1),'-I','-c',PY,ENT,JSON.stringify(ESC)],{maxBuffer:1<<28}).toString());
const sinRebaje=r=>{assert.equal(r.vz.length,0,'ningún bordillo rebajado');assert.ok(r.curbs.every(v=>v[2]>.2),'todo el bordillo a 14 cm');};

test('caso válido: puerta → acera de la calle elegida → rebaje presente en esa acera y en ningún otro bordillo',()=>{
  const r=R.valido,s=r.informe;
  assert.equal(s.estado,'propuesta');assert.equal(s.naturaleza,'propuesta visual de RUBIK (inferida, no documentada)');
  assert.deepEqual(s.acera,[0,-1],'acera sur de la calle elegida (lado de la puerta)');
  assert.ok(Math.hypot(...s.eje[0])<.1,'la senda sale de la puerta');
  assert.ok(r.fin_a_acera<.05,`llega al borde exterior de la acera generada (${r.fin_a_acera})`);
  assert.ok(s.rebaje&&s.rebaje.ancho>=1.7,'rebaje con su ancho completo (senda + 0,3 m a cada lado)');
  assert.ok(s.rebaje.cotaBordillo<=.021,'bordillo a 2 cm sobre la calzada en el rebaje');
  const llenos=r.vz.filter(q=>q[3]>=.99);
  assert.ok(llenos.length>=2&&llenos.every(q=>q[4][0]===0&&q[4][1]===-1),'las secciones rebajadas son de la acera alcanzada');
  assert.ok(r.vz.every(q=>Math.abs(q[6]-16.75)<1e-6&&Math.abs(q[5])<=.9+.9+1e-6),'rebaje y transición solo frente a la senda');
  for(const q of llenos)assert.ok(r.curbs.some(v=>Math.abs(v[0]-q[5])<1e-9&&Math.abs(v[1]-q[6])<1e-9&&Math.abs(v[2]-q[7])<1e-9),'el rebaje está en la geometría');
  assert.ok(r.curbs.filter(v=>v[1]>20).every(v=>v[2]>.2),'la acera del otro lado no se rebaja');
  assert.ok(Math.abs(r.cinta_fin_z-r.zt)<.005,'la cinta entra en la acera a su coronación');
  assert.equal(r.cinta_en_casa,false);
  assert.equal(s.motivo,null);
});

test('calle elegida sin acera junto a otra calle con acera: ni senda ni rebaje, con motivo',()=>{
  const r=R.sin_acera_junto_a_otra,s=r.informe;
  assert.equal(s.estado,'omitida');assert.equal(s.causa,'calle-sin-acera');
  assert.match(s.motivo,/calle elegida \(«Calle elegida»\) no lleva acera .*\(clase service\).*no se dibuja una senda hacia la acera de otra calle/);
  assert.ok(r.tramos>0,'la otra calle sí tiene su acera');
  sinRebaje(r);assert.equal(s.rebaje,undefined);assert.equal(s.eje,undefined);
});

test('acceso bloqueado por un muro de parcela sin paso: ni senda ni rebaje, con motivo; con un hueco de 2 m, sí',()=>{
  const r=R.muro,s=r.informe;
  assert.equal(s.estado,'omitida');assert.equal(s.causa,'cerramiento');assert.match(s.motivo,/muro o valla de parcela sin paso/);
  assert.ok(s.descartes.solo_cerramiento>0);sinRebaje(r);
  const h=R.muro_con_hueco;
  assert.equal(h.informe.estado,'propuesta');assert.ok(h.informe.rebaje);assert.equal(h.cruza_muro,false,'pasa por el hueco sin tocar el muro');
});

test('otra calzada entre la puerta y la calle elegida: ni senda ni rebaje',()=>{
  const r=R.calzada_en_medio;assert.equal(r.informe.estado,'omitida');assert.equal(r.informe.causa,'calzada');sinRebaje(r);
});

test('acera de la calle elegida interrumpida frente a la puerta: ni senda ni rebaje',()=>{
  const r=R.acera_interrumpida;assert.equal(r.informe.estado,'omitida');assert.equal(r.informe.causa,'acera-discontinua');sinRebaje(r);
  assert.match(r.informe.motivo,/no es continua frente a la puerta/);
});
