// «Desde el paisaje» · suelo cercano (corte de calidad, kit de rodaje, sin Blender). Las funciones se extraen por AST de
// scripts/interop/blender-entorno.py y blender-rodaje.py: son las mismas que usa el rodaje.
// - aceras con bordillo a los dos lados de una calzada con tráfico: coronación 14 cm sobre la calzada y 3 cm sobre el terreno,
//   pisada hacia arriba, cara vista del bordillo hacia la calzada;
// - se interrumpen en cruces, edificios vecinos y huella del proyecto; siguen continuas donde una calle se parte en dos vías;
// - reparto de detalle sobre la ortofoto (césped/grava/hormigón) y detección de emplazamientos sintéticos (nunca «real»);
// - los recursos ext-* del manifiesto son CC0 de Poly Haven, con huella y dimensiones.
const {test}=require('node:test'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),path=require('node:path'),fs=require('node:fs');
const ENT=path.join(__dirname,'../scripts/interop/blender-entorno.py'),KIT=path.join(__dirname,'../scripts/interop/blender-rodaje.py');
const PY=`
import ast,json,sys
def extrae(p,nombres,consts=()):
  mod=ast.parse(open(p,encoding='utf-8').read())
  keep=[n for n in mod.body if (isinstance(n,ast.Assign) and any(getattr(t,'id','') in consts for t in n.targets)) or (isinstance(n,ast.FunctionDef) and n.name in nombres)]
  ns={};exec(compile(ast.Module(body=keep,type_ignores=[]),p,'exec'),ns);return ns
E=extrae(sys.argv[1],('en_poligono','clase_suelo','cruces','aceras'),('ACERA','CALZADAS_CON_ACERA','SENDAS','SUELO_USOS','ALBEDO'))
K=extrae(sys.argv[2],('es_sintetico',))
a=json.loads(sys.argv[3]);out={'ACERA':E['ACERA'],'CALZADAS':list(E['CALZADAS_CON_ACERA']),'USOS':list(E['SUELO_USOS'])}
def seccion(pts,w,zr=0.07):
  o=[]
  for i,(x,y) in enumerate(pts):
    p=pts[max(0,i-1)];q=pts[min(len(pts)-1,i+1)];dx,dy=q[0]-p[0],q[1]-p[1];L=(dx*dx+dy*dy)**.5 or 1
    o.append((x,y,-dy/L,dx/L,zr,zr))
  return {'w':w,'pts':o}
def recta(x0,y0,x1,y1):
  n=int(max(abs(x1-x0),abs(y1-y0)));return [(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n) for i in range(n+1)]
for nombre,esc in a['escenarios'].items():
  secs=[seccion(recta(*r['de'],*r['a']),r['w']) for r in esc['calles']]
  terreno=esc.get('terreno',0.0)
  gz=(lambda x,y,t=terreno:None if (esc.get('limite') and x>esc['limite']) else (t if not isinstance(t,list) else t[0]+t[1]*y))
  V,F,n=E['aceras'](secs,gz,esc.get('edificios',[]),[tuple(c) for c in esc.get('cajas',[])])
  out[nombre]={'V':V,'F':F,'n':n}
out['clases']={k:E['clase_suelo'](*v) for k,v in a['colores'].items()}
out['sint']={k:K['es_sintetico'](v) for k,v in a['fuentes'].items()}
out['poligono']=[E['en_poligono'](x,y,[[0,0],[4,0],[4,4],[0,4]]) for x,y in ((2,2),(5,2),(-1,-1),(3.9,.1))]
print(json.dumps(out))
`;
const PYTHONS=[...(process.env.PYTHON?[[process.env.PYTHON]]:[]),['python3'],['python'],['py','-3']];
const python=PYTHONS.find(([cmd,...pre])=>{try{return /^Python 3\./.test(execFileSync(cmd,[...pre,'--version'],{stdio:['ignore','pipe','pipe']}).toString());}catch{return false;}});
if(!python)throw Error('paisaje-suelo: no hay Python 3 (PYTHON, python3, python o py -3)');
const ESC={
 recta:{calles:[{de:[0,0],a:[40,0],w:3}]},
 cruce:{calles:[{de:[-20,0],a:[20,0],w:3},{de:[0,-20],a:[0,20],w:2.5}]},
 partida:{calles:[{de:[0,0],a:[20,0],w:3},{de:[20,0],a:[40,0],w:3}]},
 edificio:{calles:[{de:[0,0],a:[40,0],w:3}],edificios:[[[15,3.5,0],[25,3.5,0],[25,12,0],[15,12,0]]]},
 proyecto:{calles:[{de:[0,0],a:[40,0],w:3}],cajas:[[10,-12,20,-3.6]]},
 ladera:{calles:[{de:[0,0],a:[40,0],w:3}],terreno:[0.0,0.2]},
 borde:{calles:[{de:[0,0],a:[40,0],w:3}],limite:30}};
const COLORES={cesped:[.06,.12,.03],grava:[.40,.33,.22],hormigon:[.30,.30,.30]};
const FUENTES={fixture:{providerId:'fixture-terrain',sourceName:'Synthetic terrain'},sintetico:{providerId:'rubik-sintetico',sourceName:'Terreno sintético'},
 pnoa:{providerId:'ign-pnoa',sourceName:'PNOA máxima actualidad · IGN'},mdt:{providerId:'ign-mdt05',sourceName:'MDT05 · CNIG'},vacio:{}};
const R=JSON.parse(execFileSync(python[0],[...python.slice(1),'-I','-c',PY,ENT,KIT,JSON.stringify({escenarios:ESC,colores:COLORES,fuentes:FUENTES})]).toString());
const tops=r=>{const s=new Set();for(const[q,m]of r.F)if(m===1)for(const i of q)s.add(i);return[...s].map(i=>r.V[i]);};
const normal=(V,q)=>{const[a,b,c]=q.map(i=>V[i]);const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];return[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];};

test('recta: acera con bordillo a los dos lados, 14 cm sobre la calzada, pisada hacia arriba y bordillo mirando a la calzada',()=>{
 const r=R.recta,A=R.ACERA;assert.ok(r.n>=70,`tramos ${r.n}`);
 const t=tops(r);assert.ok(t.some(p=>p[1]>0)&&t.some(p=>p[1]<0),'dos lados');
 for(const p of t){assert.ok(Math.abs(p[2]-(0.07+A.alto))<1e-9,'coronación = calzada + alto');const d=Math.abs(p[1]);assert.ok(d>=3+A.bordillo-1e-9&&d<=3+A.bordillo+A.ancho+1e-9,`pisada fuera de la calzada (${d})`);}
 for(const[q,m]of r.F){const n=normal(r.V,q),ys=q.map(i=>r.V[i][1]),lado=Math.sign(ys.reduce((s,y)=>s+y,0));
  const zs=q.map(i=>r.V[i][2]),plana=Math.max(...zs)-Math.min(...zs)<1e-9;
  if(plana)assert.ok(n[2]>0,'caras horizontales hacia arriba');
  else if(Math.abs(Math.abs(ys[0])-3)<1e-9&&ys.every(y=>Math.abs(Math.abs(y)-3)<1e-9))assert.ok(Math.sign(n[1])===-lado,'cara vista del bordillo hacia la calzada');}
});
test('cruce: la acera se interrumpe sobre la otra calzada (sin pisada dentro de ninguna calzada)',()=>{
 const t=tops(R.cruce);assert.ok(t.length>0);
 for(const p of t){assert.ok(Math.abs(p[1])>=3||Math.abs(p[0])>=2.5,`pisada dentro de una calzada: ${p}`);}
 assert.ok(t.some(p=>Math.abs(p[0])<8&&Math.abs(p[1])>3.2),'la acera llega cerca del cruce');
});
test('calle partida en dos vías: la acera sigue continua en la unión',()=>{
 const t=tops(R.partida).filter(p=>p[1]>0).map(p=>p[0]).sort((a,b)=>a-b);
 let hueco=0;for(let i=1;i<t.length;i++)hueco=Math.max(hueco,t[i]-t[i-1]);assert.ok(hueco<=1.01,`hueco ${hueco} m`);
});
test('edificio vecino y huella del proyecto: sin acera dentro',()=>{
 for(const p of tops(R.edificio))assert.ok(!(p[0]>15&&p[0]<25&&p[1]>3.5&&p[1]<12),`acera dentro del edificio (tocar la fachada sí vale): ${p}`);
 assert.ok(tops(R.edificio).some(p=>p[1]>0&&(p[0]<15||p[0]>25)),'acera a ambos lados del edificio');
 for(const p of tops(R.proyecto))assert.ok(!(p[0]>=10&&p[0]<=20&&p[1]>=-12&&p[1]<=-3.6),`acera en la huella: ${p}`);
});
test('ladera: la coronación nunca queda bajo el terreno; fuera de la malla no hay acera',()=>{
 for(const p of tops(R.ladera))assert.ok(p[2]>=0.2*p[1]+0.03-1e-9,`bajo el terreno: ${p}`);
 assert.ok(tops(R.ladera).some(p=>p[2]>0.07+R.ACERA.alto+1e-6),'sube con el terreno');
 for(const p of tops(R.borde))assert.ok(p[0]<=30+1e-9,'sin terreno no se inventa cota');
});
test('reparto de detalle sobre la ortofoto: césped, grava y hormigón',()=>{
 assert.deepEqual(R.clases.cesped.map(v=>Math.round(v)),[1,0]);assert.deepEqual(R.clases.grava.map(v=>Math.round(v)),[0,1]);assert.deepEqual(R.clases.hormigon,[0,0]);
 assert.deepEqual(R.poligono,[true,false,false,true]);
 assert.deepEqual(R.CALZADAS,['primary','secondary','tertiary','unclassified','residential'],'sin aceras en autovías, servicio ni sendas');
});
test('emplazamiento sintético o de banco de pruebas: nunca se rotula como entorno real',()=>{
 assert.deepEqual(R.sint,{fixture:true,sintetico:true,pnoa:false,mdt:false,vacio:false});
});
test('manifiesto: los recursos ext-* del suelo cercano son CC0 de Poly Haven con huella, tamaño y dimensiones',()=>{
 const man=JSON.parse(fs.readFileSync(path.join(__dirname,'../scripts/interop/rodaje-recursos.json'),'utf8'));
 assert.match(man.license,/CC0/);const by=Object.fromEntries(man.assets.map(a=>[a.use,a]));
 for(const u of R.USOS){const a=by[u];assert.ok(a,`falta ${u}`);assert.match(a.page,/^https:\/\/polyhaven\.com\/a\//);assert.ok(a.dimensionsMm[0]>=1000);
  assert.deepEqual(Object.keys(a.files).sort(),['diff','nor','rough']);
  for(const f of Object.values(a.files)){assert.match(f.sha256,/^[0-9a-f]{64}$/);assert.match(f.url,/^https:\/\/dl\.polyhaven\.org\//);assert.ok(f.bytes>0);}}
 assert.equal(new Set(man.assets.map(a=>a.use)).size,man.assets.length,'un recurso por uso');
});
