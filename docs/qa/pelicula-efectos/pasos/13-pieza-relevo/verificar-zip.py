# Verifica que las piezas del ZIP de RUBIK corresponden al modelo y la revisión abiertos al exportar.
import json,hashlib,struct,sys,collections
zipdir,appf,outf=sys.argv[1:4];app=json.load(open(appf));P=lambda n:open(f"{zipdir}/{n}",'rb').read()
man=json.loads(P('manifest.json'));guion=json.loads(P('rubik-pelicula-guion.json'))
chk=[];ok=lambda name,cond,detail=None:chk.append({'comprobacion':name,'ok':bool(cond),'detalle':detail})
src=man.get('source',{})
ok('manifiesto: proyecto = el abierto al exportar',src.get('projectId')==app['projectId'],[src.get('projectId'),app['projectId']])
ok('manifiesto: huella canónica del proyecto = la de la app',src.get('observedProjectSha256')==app['canonicalSha256'],[src.get('observedProjectSha256'),app['canonicalSha256']])
ok('manifiesto: película declarada = Pieza a pieza · revision',(man.get('film') or {}).get('effect')=='pieza-a-pieza' and (man.get('film') or {}).get('profile')=='revision',man.get('film'))
rv=guion.get('revision') or {}
ok('guion: efecto y perfil',guion.get('effect')=='pieza-a-pieza' and guion.get('profile')=='revision',[guion.get('effect'),guion.get('profile')])
ok('guion: revisión (proyecto, entrada, fecha)',rv.get('projectId')==app['projectId'] and rv.get('entryId')==app['entryId'] and rv.get('updatedAt')==app['updatedAt'],rv)
bad=[n for n,f in man['files'].items() if f.get('sha256') and hashlib.sha256(P(n)).hexdigest()!=f['sha256']]
ok('cada fichero del ZIP = su huella en el manifiesto',not bad and len(man['files'])>0,{'ficheros':len(man['files']),'distintos':bad})
g=P('scene.glb');L=struct.unpack('<I',g[12:16])[0];gj=json.loads(g[20:20+L])
by=collections.defaultdict(set)
for n in gj.get('nodes',[]):
  e=n.get('extras') or {}
  if e.get('rubik_role') and e.get('rubik_id'):by[e['rubik_role']].add(e['rubik_id'])
roles={k:sorted(v) for k,v in by.items()}
for role,key in (('wall','walls'),('room','rooms'),('object','objects')):
  a=set(roles.get(role,[])),set(app['ids'][key]);ok(f'piezas «{role}» del glTF = {key} del modelo',a[0]==a[1],{'glTF':len(a[0]),'modelo':len(a[1]),'solo_glTF':sorted(a[0]-a[1])[:8],'solo_modelo':sorted(a[1]-a[0])[:8]})
K=app['openingKinds'];joinery={i for i,k in K.items() if k!='opening'};free=sorted(i for i,k in K.items() if k=='opening')
op=set(roles.get('opening',[]))
ok('huecos con carpintería del modelo (puertas, ventanas, correderas) = piezas «opening» del glTF',op==joinery,{'glTF':len(op),'modelo':len(joinery),'solo_glTF':sorted(op-joinery)[:8],'solo_modelo':sorted(joinery-op)[:8]})
ok('huecos libres (kind «opening», sin carpintería): vacío en su muro, sin pieza propia; su muro sí está en el glTF',all(i not in op for i in free),{'huecos_libres':free})
leaf=set(roles.get('opening-leaf',[]));ok('hojas de carpintería: cada una pertenece a un hueco del modelo',all(any(l==o or l.startswith(o) for o in app['ids']['openings']) for l in leaf),{'hojas':len(leaf),'ejemplos':sorted(leaf)[:4]})
res={'zip':app.get('zip'),'manifestSha256':hashlib.sha256(P('manifest.json')).hexdigest(),'guionSha256':hashlib.sha256(P('rubik-pelicula-guion.json')).hexdigest(),'rolesGlTF':{k:len(v) for k,v in roles.items()},'comprobaciones':chk,'todas':all(c['ok'] for c in chk)}
json.dump(res,open(outf,'w'),ensure_ascii=False,indent=1);print(json.dumps({'todas':res['todas'],'roles':res['rolesGlTF']},ensure_ascii=False))
for c in chk:print(('OK ' if c['ok'] else 'NO ')+c['comprobacion'],'' if c['ok'] else json.dumps(c['detalle'],ensure_ascii=False)[:300])
