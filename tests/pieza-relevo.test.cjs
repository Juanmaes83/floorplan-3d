// «Pieza a pieza» · relevo de rótulos de grupo (kit de rodaje, sin Blender): sobre el guion real del núcleo, cada rótulo
// termina antes de que aparezca el siguiente (al menos un fotograma sin rótulo entre ambos) y dura lo bastante para sus
// fundidos. La función se extrae del kit (scripts/interop/blender-rodaje.py) por AST: es la misma que usa el rodaje.
const {test}=require('node:test'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),path=require('node:path');
const E=require('../js/pelicula-efectos-core.js');
const KIT=path.join(__dirname,'../scripts/interop/blender-rodaje.py');
const PY=`
import ast,json,sys
src=open(sys.argv[1],encoding='utf-8').read();mod=ast.parse(src);keep=[n for n in mod.body if (isinstance(n,ast.Assign) and any(getattr(t,'id','') in ('FUNDIDO','RELEVO_HUECO') for t in n.targets)) or (isinstance(n,ast.FunctionDef) and n.name=='relevo_rotulos')]
ns={};exec(compile(ast.Module(body=keep,type_ignores=[]),'kit','exec'),ns)
arg=json.loads(sys.argv[2])
try: print(json.dumps({'ok':True,'fundido':ns['FUNDIDO'],'hueco':ns['RELEVO_HUECO'],'relevo':ns['relevo_rotulos'](arg['S'],arg['fps'],arg['grupos'])}))
except SystemExit as e: print(json.dumps({'ok':False,'error':str(e)}))
`;
// Intérprete: PYTHON si está definido; si no, el primero que responda de python3 (Linux/macOS), python (Windows) y
// «py -3» (lanzador de Windows). Una sola vez por ejecución.
const PYTHONS=[...(process.env.PYTHON?[[process.env.PYTHON]]:[]),['python3'],['python'],['py','-3']];
const python=PYTHONS.find(([cmd,...pre])=>{try{return /^Python 3\./.test(execFileSync(cmd,[...pre,'--version'],{stdio:['ignore','pipe','pipe']}).toString());}catch{return false;}});
if(!python)throw Error('pieza-relevo: no hay Python 3 (PYTHON, python3, python o py -3)');
const run=(S,fps,grupos)=>JSON.parse(execFileSync(python[0],[...python.slice(1),'-I','-c',PY,KIT,JSON.stringify({S,fps,grupos})]).toString());
const GRUPOS=[['floors','Llegan los suelos','Suelos sobre la planta'],['walls','Llegan los muros','Muros encajados'],['openings','Llegan huecos y carpinterías','Huecos y carpinterías encajados'],['furniture','Llega el mobiliario','Mobiliario encajado']];
test('guion real de Pieza a pieza: relevo secuencial, sin solapes y con hueco',()=>{
 const s=E.script('pieza-a-pieza'),S=Object.fromEntries(s.shots.map(x=>[x.id,x.frames])),r=run(S,s.fps,GRUPOS);
 assert.equal(r.ok,true,r.error);assert.equal(r.relevo.length,8);
 for(const x of r.relevo)assert.ok(x.off-x.on>=2*r.fundido,'dura lo bastante para sus fundidos: '+JSON.stringify(x));
 for(let i=1;i<r.relevo.length;i++){const a=r.relevo[i-1],b=r.relevo[i];
  assert.ok(a.off<b.on,`«${a.texto}» termina (opacidad 0 en ${a.off}) antes de que aparezca «${b.texto}» (${b.on})`);
  assert.ok(b.on-a.off>=1,'al menos un fotograma sin rótulo');}
 // Dentro de cada grupo: «Llegan …» y luego «… encajados», con el hueco declarado.
 for(let i=0;i<r.relevo.length;i+=2)assert.equal(r.relevo[i+1].on-r.relevo[i].off,r.hueco);});
test('si el guion no deja sitio, el kit falla en vez de solapar',()=>{
 const r=run({walls:[0,20]},24,[['walls','Llegan','Encajados']]);assert.equal(r.ok,false);assert.match(r.error,/demasiado corto|solapados/);});
