// «Desde el paisaje» · descarga de los recursos del suelo cercano (hallazgo de Codex sobre 7c29ea94, sin Blender ni red).
// Los cinco recursos ext-* (≈ 52,5 MB) solo se descargan cuando el rodaje usa el suelo PBR de «Desde el paisaje»
// (guion desde-el-paisaje y --suelo pbr, el valor por defecto). Los demás rodajes (Maqueta abierta, Pieza a pieza,
// Del plano a la vivienda, planos sueltos) y «Desde el paisaje» con --suelo modelo se ahorran esa descarga.
// Se ejecutan las funciones reales de scripts/interop/blender-rodaje.py (extraídas por AST) con urlopen sustituido:
// se cuentan las URL pedidas y los bytes, y se comprueba que lo descargado verifica su huella.
const {test}=require('node:test'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),path=require('node:path'),fs=require('node:fs');
const KIT=path.join(__dirname,'../scripts/interop/blender-rodaje.py'),MAN=path.join(__dirname,'../scripts/interop/rodaje-recursos.json');
const PY=`
import ast,json,sys,os,hashlib,tempfile,pathlib,urllib.request
p=sys.argv[1];mod=ast.parse(open(p,encoding='utf-8').read())
keep=[n for n in mod.body if (isinstance(n,ast.FunctionDef) and n.name in ('usa_suelo_ext','recursos_a_descargar','descargar','manifiesto_recursos'))]
ns={'os':os,'json':json,'hashlib':hashlib};exec(compile(ast.Module(body=keep,type_ignores=[]),p,'exec'),ns)
man=json.load(open(sys.argv[2],encoding='utf-8'))
# Manifiesto de prueba: mismos usos y URL que el real; el contenido servido es sintético y su huella se recalcula.
cuerpo=lambda url:('rubik:'+url).encode()
for a in man['assets']:
  for f in a['files'].values(): f['sha256']=hashlib.sha256(cuerpo(f['url'])).hexdigest()
pedidas=[]
class Resp:
  def __init__(s,b): s.b=b
  def read(s): return s.b
def falso(req,timeout=None):
  url=req.full_url if hasattr(req,'full_url') else req;pedidas.append(url);return Resp(cuerpo(url))
urllib.request.urlopen=falso
out={'decision':{}, 'casos':{}}
for k,(ef,su) in {'paisaje-pbr':('desde-el-paisaje','pbr'),'paisaje-defecto':('desde-el-paisaje',None),'paisaje-modelo':('desde-el-paisaje','modelo'),
                  'maqueta-abierta':('maqueta-abierta','pbr'),'pieza-a-pieza':('pieza-a-pieza','pbr'),'plano-a-vivienda':(None,'pbr')}.items():
  out['decision'][k]=ns['usa_suelo_ext'](ef,su)
for caso,con in (('sin-suelo',False),('con-suelo',True),('sin-suelo-por-defecto',None)):
  pedidas.clear();d=pathlib.Path(tempfile.mkdtemp())/'tex'
  msg=ns['descargar'](man,d) if con is None else ns['descargar'](man,d,con)
  ficheros=sorted(x.name for x in d.iterdir() if x.name!='rodaje-recursos.json')
  ok=all(hashlib.sha256((d/f['file']).read_bytes()).hexdigest()==f['sha256'] for a in man['assets'] for f in a['files'].values() if (d/f['file']).exists())
  # segunda pasada: lo ya verificado no se vuelve a pedir
  pedidas2=[];n=len(pedidas);ns['descargar'](man,d,bool(con));pedidas2=pedidas[n:]
  out['casos'][caso]={'pedidas':list(pedidas[:n]),'msg':msg,'ficheros':ficheros,'huellas':ok,'repetidas':pedidas2,'manifiesto':(d/'rodaje-recursos.json').exists()}
# Carpeta de texturas de un kit anterior (manifiesto sin ext-*): manda el manifiesto del kit; la copia solo si el kit no trae uno.
base=pathlib.Path(tempfile.mkdtemp());kit=base/'kit';tex=base/'rodaje-texturas';kit.mkdir();tex.mkdir()
(tex/'rodaje-recursos.json').write_text('{"assets":[]}');m={}
m['sin-kit']=str(ns['manifiesto_recursos'](tex,kit/'rubik_blender_rodaje.py')).replace(str(base),'')
(kit/'rodaje-recursos.json').write_text('{}');m['repo']=str(ns['manifiesto_recursos'](tex,kit/'blender-rodaje.py')).replace(str(base),'')
(kit/'rubik_rodaje_recursos.json').write_text('{}');m['zip']=str(ns['manifiesto_recursos'](tex,kit/'rubik_blender_rodaje.py')).replace(str(base),'')
(tex/'rodaje-recursos.json').unlink();(kit/'rodaje-recursos.json').unlink();(kit/'rubik_rodaje_recursos.json').unlink()
m['ninguno']=ns['manifiesto_recursos'](tex,kit/'rubik_blender_rodaje.py');out['manifiesto']=m
print(json.dumps(out))
`;
const PYTHONS=[...(process.env.PYTHON?[[process.env.PYTHON]]:[]),['python3'],['python'],['py','-3']];
const python=PYTHONS.find(([cmd,...pre])=>{try{return /^Python 3\./.test(execFileSync(cmd,[...pre,'--version'],{stdio:['ignore','pipe','pipe']}).toString());}catch{return false;}});
if(!python)throw Error('paisaje-suelo-descarga: no hay Python 3 (PYTHON, python3, python o py -3)');
const R=JSON.parse(execFileSync(python[0],[...python.slice(1),'-I','-c',PY,KIT,MAN],{maxBuffer:1<<24}).toString());
const man=JSON.parse(fs.readFileSync(MAN,'utf8'));
const ext=man.assets.filter(a=>a.use.startsWith('ext-')),resto=man.assets.filter(a=>!a.use.startsWith('ext-'));
const urls=as=>as.flatMap(a=>Object.values(a.files).map(f=>f.url)).sort();
const bytes=as=>as.flatMap(a=>Object.values(a.files)).reduce((s,f)=>s+f.bytes,0);

test('decisión: solo «Desde el paisaje» con suelo PBR (también por defecto) usa los recursos ext-*',()=>{
 assert.deepEqual(R.decision,{'paisaje-pbr':true,'paisaje-defecto':true,'paisaje-modelo':false,'maqueta-abierta':false,'pieza-a-pieza':false,'plano-a-vivienda':false});
});
test('los demás rodajes se ahorran la descarga del suelo exterior: ninguna URL ext-* pedida, el resto sí',()=>{
 assert.equal(ext.length,5,'cinco recursos de suelo cercano');
 const mb=bytes(ext)/1e6;assert.ok(mb>50&&mb<55,`ext-* ≈ 52,5 MB (${mb.toFixed(1)} MB)`);
 for(const caso of ['sin-suelo','sin-suelo-por-defecto']){const c=R.casos[caso];
  assert.deepEqual(c.pedidas.slice().sort(),urls(resto),`${caso}: pide exactamente los recursos de interior y cielo`);
  for(const u of urls(ext))assert.ok(!c.pedidas.includes(u),`${caso}: no debe pedir ${u}`);
  assert.ok(!c.ficheros.some(f=>ext.some(a=>Object.values(a.files).some(x=>x.file===f))),`${caso}: sin ficheros ext-* en disco`);
  assert.match(c.msg,/5 de suelo exterior \(ext-\*\) no descargados/,'el informe declara el ahorro');
  assert.ok(c.huellas&&c.manifiesto);}
});
test('«Desde el paisaje» con suelo PBR descarga también los cinco ext-* y verifica sus huellas',()=>{
 const c=R.casos['con-suelo'];
 assert.deepEqual(c.pedidas.slice().sort(),urls(man.assets),'todos los recursos');
 assert.ok(c.huellas,'cada fichero verifica su sha256');assert.doesNotMatch(c.msg,/no descargados/);
 assert.equal(c.ficheros.length,man.assets.reduce((s,a)=>s+Object.keys(a.files).length,0));
});
test('lo ya verificado en disco no se vuelve a pedir',()=>{
 for(const c of Object.values(R.casos))assert.deepEqual(c.repetidas,[]);
});
test('el rodaje fija la decisión tras resolver guion y cronología, con el mismo --suelo que usa el suelo cercano',()=>{
 const src=fs.readFileSync(KIT,'utf8');
 assert.match(src,/SUELO_EXT\[0\] = shot == "pelicula" and usa_suelo_ext\(\(\(TL or \{\}\)\.get\("guion"\) or \{\}\)\.get\("effect"\), arg\("--suelo", "pbr"\)\)/);
 assert.match(src,/descargar\(json\.loads\(man_p\.read_text\(\)\), tex, SUELO_EXT\[0\]\)/);
 assert.match(src,/modo = arg\("--suelo", "pbr"\)/,'suelo_cercano usa el mismo valor por defecto');
 const iDec=src.indexOf('SUELO_EXT[0] = shot'),iTL=src.indexOf('TL = json.loads(tlp.read_bytes())'),iReal=src.indexOf('declared.extend(realismo(');
 assert.ok(iTL<iDec&&iDec<iReal,'decidido antes de descargar y después de conocer el efecto');
});
test('una carpeta de texturas de un kit anterior no oculta los recursos nuevos: manda el manifiesto del kit',()=>{
 const sep=path.sep;
 assert.deepEqual(R.manifiesto,{'sin-kit':`${sep}rodaje-texturas${sep}rodaje-recursos.json`,repo:`${sep}kit${sep}rodaje-recursos.json`,zip:`${sep}kit${sep}rubik_rodaje_recursos.json`,ninguno:null});
 const src=fs.readFileSync(KIT,'utf8');
 assert.equal((src.match(/manifiesto_recursos\(tex, HERE\)/g)||[]).length,2,'realismo y suelo cercano leen el mismo manifiesto');
 assert.doesNotMatch(src,/next\(\(\w+ for \w+ in \(tex \/ "rodaje-recursos\.json"/,'ninguna lectura antepone la copia de la carpeta de texturas');
});
