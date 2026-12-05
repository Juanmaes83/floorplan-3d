// «Pieza a pieza» · llegadas y relevo de rótulos (kit de rodaje, sin Blender). Sobre el guion real del núcleo y los recuentos
// del proyecto de ejemplo (70 muros, 20 huecos con carpintería + 6 hojas, 46 muebles):
// - cada rótulo termina antes de que aparezca el siguiente (al menos un fotograma sin rótulo entre ambos);
// - «… encajados» aparece DESPUÉS del último encaje del grupo y de la retirada de su última guía (G7 sobre 0fbc5d37), y
//   se lee a opacidad plena el mínimo declarado; los suelos (sin llegadas) llevan un único rótulo.
// Las funciones se extraen del kit (scripts/interop/blender-rodaje.py) por AST: son las mismas que usa el rodaje.
const {test}=require('node:test'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),path=require('node:path');
const E=require('../js/pelicula-efectos-core.js');
const KIT=path.join(__dirname,'../scripts/interop/blender-rodaje.py');
const PY=`
import ast,json,sys
src=open(sys.argv[1],encoding='utf-8').read();mod=ast.parse(src)
C=('FUNDIDO','RELEVO_HUECO','RETIRO_GUIA','CONFIRMA','LECTURA')
keep=[n for n in mod.body if (isinstance(n,ast.Assign) and any(getattr(t,'id','') in C for t in n.targets)) or (isinstance(n,ast.FunctionDef) and n.name in ('relevo_rotulos','reparto_grupo'))]
ns={};exec(compile(ast.Module(body=keep,type_ignores=[]),'kit','exec'),ns)
arg=json.loads(sys.argv[2]);k={c:ns[c] for c in C}
try:
  if arg.get('modo')=='relevo': print(json.dumps({'ok':True,**k,'relevo':ns['relevo_rotulos'](arg['S'],arg['fps'],arg['grupos'],arg['fin'])}))
  else:
    S,fps=arg['S'],arg['fps'];reserva=k['RETIRO_GUIA']+k['RELEVO_HUECO']+k['CONFIRMA'];out={};fin={'floors':None}
    for sh,roles in arg['grupos'].items():
      a,b=S[sh];enc=[]
      for n,dur in roles: enc+=ns['reparto_grupo'](a,b,n,int(dur*fps),reserva)[1]
      out[sh]={'ultimoEncaje':max(enc)};fin[sh]=max(enc)+(0 if sh=='walls' else k['RETIRO_GUIA'])
    G=[['floors','','Suelos'],['walls','Llegan los muros','Muros encajados'],['openings','Llegan huecos','Huecos encajados'],['furniture','Llega el mobiliario','Mobiliario encajado']]
    print(json.dumps({'ok':True,**k,'grupos':out,'fin':fin,'relevo':ns['relevo_rotulos'](S,fps,G,fin)}))
except SystemExit as e: print(json.dumps({'ok':False,'error':str(e)}))
`;
// Intérprete: PYTHON si está definido; si no, el primero que responda de python3 (Linux/macOS), python (Windows) y
// «py -3» (lanzador de Windows). Una sola vez por ejecución.
const PYTHONS=[...(process.env.PYTHON?[[process.env.PYTHON]]:[]),['python3'],['python'],['py','-3']];
const python=PYTHONS.find(([cmd,...pre])=>{try{return /^Python 3\./.test(execFileSync(cmd,[...pre,'--version'],{stdio:['ignore','pipe','pipe']}).toString());}catch{return false;}});
if(!python)throw Error('pieza-relevo: no hay Python 3 (PYTHON, python3, python o py -3)');
const run=arg=>JSON.parse(execFileSync(python[0],[...python.slice(1),'-I','-c',PY,KIT,JSON.stringify(arg)]).toString());
const s=E.script('pieza-a-pieza'),S=Object.fromEntries(s.shots.map(x=>[x.id,x.frames]));
const ROLES={walls:[[70,1.2]],openings:[[20,.8],[6,.8]],furniture:[[46,.8]]};
test('guion real: la confirmación de cada grupo aparece tras el último encaje y la retirada de su última guía, legible y sin solapes',()=>{
 const r=run({S,fps:s.fps,grupos:ROLES});assert.equal(r.ok,true,r.error);
 const conf=r.relevo.filter(x=>x.tipo==='encajados');assert.deepEqual(conf.map(x=>x.grupo),['walls','openings','furniture'],'mobiliario incluido');
 for(const c of conf){const g=r.grupos[c.grupo],f=r.fin[c.grupo];
  assert.ok(c.on>f&&f>=g.ultimoEncaje,`«${c.texto}» empieza en ${c.on}, después de colocado (${f}; último encaje ${g.ultimoEncaje})`);
  assert.ok(c.off-c.on-2*r.FUNDIDO>=r.LECTURA,`«${c.texto}» se lee ${c.off-c.on-2*r.FUNDIDO} fotogramas a opacidad plena`);
  assert.ok(c.off===S[c.grupo][1],'la confirmación dura hasta el final de su plano');}
 const suelos=r.relevo.filter(x=>x.grupo==='floors');assert.equal(suelos.length,1);assert.equal(suelos[0].tipo,'unico');assert.doesNotMatch(suelos[0].texto,/Llegan/);
 for(let i=1;i<r.relevo.length;i++){const a=r.relevo[i-1],b=r.relevo[i];
  assert.ok(a.off<b.on,`«${a.texto}» termina (opacidad 0 en ${a.off}) antes de que aparezca «${b.texto}» (${b.on})`);}});
test('si el plano no deja sitio a la confirmación, el kit falla en vez de adelantarla o solaparla',()=>{
 const r=run({modo:'relevo',S:{walls:[0,40]},fps:24,grupos:[['walls','Llegan','Encajados']],fin:{walls:30}});
 assert.equal(r.ok,false);assert.match(r.error,/demasiado corto|solapados/);});
test('el kit define a nivel de módulo los globales de estado que usa el rodaje (un NameError solo saldría en Blender)',()=>{
 const src=`
import ast,json,sys
m=ast.parse(open(sys.argv[1],encoding='utf-8').read())
top={t.id for n in m.body if isinstance(n,ast.Assign) for t in n.targets if isinstance(t,ast.Name)}
usados=set()
for f in [n for n in ast.walk(m) if isinstance(n,(ast.FunctionDef,ast.Lambda))]:
  local={a.arg for a in f.args.args+f.args.kwonlyargs}
  for n in ast.walk(f):
    if isinstance(n,ast.Name) and isinstance(n.ctx,ast.Store): local.add(n.id)
  for n in ast.walk(f):
    v=None
    if isinstance(n,ast.Attribute) and isinstance(n.value,ast.Name) and n.attr in ('clear','update','append','items','get'): v=n.value.id
    if isinstance(n,ast.Subscript) and isinstance(n.value,ast.Name) and isinstance(n.ctx,ast.Store): v=n.value.id
    if v and v.isupper() and v not in local: usados.add(v)
print(json.dumps(sorted(usados-top)))`;
 const faltan=JSON.parse(execFileSync(python[0],[...python.slice(1),'-I','-c',src,KIT]).toString());
 assert.deepEqual(faltan,[],'globales sin definir: '+faltan.join(', '));});
