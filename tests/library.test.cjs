const {test}=require('node:test'),assert=require('node:assert/strict');
const Core=require('../js/project-core.js'),Library=require('../js/project-library.js');
function fixture(){const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};return {storage,library:Library.load(storage,Core.initial()),map};}
test('create/open/rename/duplicate/delete persist independently after reload',()=>{
 const {storage,library}=fixture(),first=library.activeId();library.save(Core.initial());library.create('Second');const second=library.activeId();
 const p=library.project();p.objects.pop();library.save(p);library.rename(second,'Renamed');library.duplicate(second,'Copy');const copy=library.activeId();
 assert.notEqual(library.project().id,p.id);library.open(first);assert.equal(library.project().objects.length,46);
 const reload=Library.load(storage,Core.initial());reload.open(second);assert.equal(reload.project().objects.length,45);assert.equal(reload.list().find(e=>e.id===second).name,'Renamed');reload.remove(second);assert.equal(reload.list().length,2);reload.open(copy);assert.equal(reload.project().objects.length,45);
});
test('failed storage writes and invalid names preserve collection atomically',()=>{const {storage,library,map}=fixture();library.save(Core.initial());const before=JSON.stringify(library.list()),saved=map.get(Library.KEY);storage.setItem=()=>{throw Error('quota');};assert.throws(()=>library.create('Other'),/quota/);assert.equal(JSON.stringify(library.list()),before);assert.equal(map.get(Library.KEY),saved);assert.throws(()=>library.rename(library.activeId(),' '));assert.throws(()=>library.remove(library.activeId()),/al menos/);});
test('collection rejects corruption without overwriting source',()=>{const {storage,map}=fixture();map.set(Library.KEY,'{"version":1,"entries":[]}');assert.throws(()=>Library.load(storage,Core.initial()));assert.equal(map.get(Library.KEY),'{"version":1,"entries":[]}');});
test('renaming a project updates its portable name without altering independent projects',()=>{const {library,storage}=fixture();library.save(Core.initial());const first=library.activeId(),original=library.project();library.create('Second');const second=library.activeId();library.rename(second,'Vivienda');assert.equal(library.project().name,'Vivienda');const reloaded=Library.load(storage,Core.initial());reloaded.open(second);assert.equal(reloaded.project().name,'Vivienda');reloaded.open(first);assert.deepEqual(reloaded.project(),original);});
test('file import preserves the visible original atomically, even when the incoming document has the same ID',()=>{
 const {library,storage}=fixture(),originalId=library.activeId(),visible=library.project();visible.objects.pop();
 const incoming=Core.initial();incoming.name='Importado';let writes=0;const write=storage.setItem;storage.setItem=(k,v)=>{writes++;write(k,v);};
 const imported=library.importProject(visible,incoming,'Importado');assert.equal(writes,1);assert.notEqual(library.activeId(),originalId);
 // Identity contract: same content, never the id of a project already stored (they would share one budget).
 assert.notEqual(imported.id,incoming.id);assert.match(imported.id,/^prj_[0-9a-f]{32}$/);assert.deepEqual({...imported,id:incoming.id},incoming);assert.equal(library.origin(),incoming.id);
 const reloaded=Library.load(storage,Core.initial());assert.equal(reloaded.list().length,2);reloaded.open(originalId);assert.deepEqual(reloaded.project(),visible);
});
test('failed or invalid file imports leave every entry and the active project unchanged',()=>{
 const {library,storage,map}=fixture();library.save(Core.initial());const visible=library.project(),before=library.all(),active=library.activeId(),saved=map.get(Library.KEY);
 const invalid=Core.initial();invalid.rooms[0].polygon=[];assert.throws(()=>library.importProject(visible,invalid,'Inválido'));assert.deepEqual(library.all(),before);
 storage.setItem=()=>{throw Error('quota');};visible.objects.pop();assert.throws(()=>library.importProject(visible,Core.initial(),'Nuevo'),/quota/);
 assert.equal(library.activeId(),active);assert.deepEqual(library.all(),before);assert.equal(map.get(Library.KEY),saved);
});
test('identity: before the collection is ever written, the initial entry keeps the same id on every load (records keyed by entry survive a reload)',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)},seed=Core.initial();
 const a=Library.load(storage,seed),b=Library.load(storage,Core.clone(seed));
 assert.equal(map.has(Library.KEY),false,'loading alone writes nothing');assert.equal(a.activeId(),b.activeId(),'same entry identity across loads');
 a.save(a.project());const c=Library.load(storage,Core.initial());assert.equal(c.activeId(),a.activeId(),'the first write keeps that identity');
 c.create('Otro');assert.notEqual(c.activeId(),a.activeId(),'new entries still get their own identity');assert.match(c.activeId(),/^prj_[0-9a-f]{32}$/);
});

test('B5 creates three independent project and budget drafts from the same existing project',()=>{
 const {library,storage,map}=fixture(),original=library.project(),root=library.activeId();
 const key='rubik-budget-v1',budget={id:'bud_'+original.id,subject:{type:'project',id:original.id},items:[{unitPrice:12.5}]};
 storage.setItem(key,JSON.stringify({[original.id]:budget}));
 library.createSculptAlternatives(original);
 const family=library.sculptAlternatives();
 assert.equal(family.original.id,root);assert.equal(family.activeId,root);
 assert.deepEqual(family.alternatives.map(a=>a.slot),['A','B','C']);
 assert.deepEqual(library.project(),original);
 const projects=family.alternatives.map(a=>library.all().find(e=>e.id===a.id).project);
 assert.equal(new Set([original.id,...projects.map(p=>p.id)]).size,4);
 const saved=JSON.parse(map.get(key));
 for(const p of projects)assert.equal(saved[p.id].subject.id,p.id);
 library.open(family.alternatives[1].id);
 const edited=library.project();edited.objects.pop();library.save(edited);
 const reload=Library.load(storage,Core.initial());
 assert.equal(reload.project().objects.length,original.objects.length-1);
 for(const item of [family.original,family.alternatives[0],family.alternatives[2]]){
  reload.open(item.id);assert.equal(reload.project().objects.length,original.objects.length);
 }
 assert.throws(()=>reload.createSculptAlternatives(reload.project()),/changed/);
});
test('H-13 · activeChangedElsewhere: avisa solo si otra pestaña cambió el proyecto abierto aquí (sin escribir ni lanzar)',()=>{
 const {storage,library,map}=fixture();library.save(Core.initial());const first=library.activeId();library.create('Segundo');const second=library.activeId();library.open(first);
 assert.equal(library.activeChangedElsewhere(),false,'sin cambios fuera, no avisa');
 // Otra pestaña (otra carga de la misma colección) cambia SOLO el segundo proyecto: esta puede seguir.
 const other=Library.load(storage,Core.initial());other.open(second);const p2=other.project();p2.objects.pop();other.save(p2);
 assert.equal(library.activeChangedElsewhere(),false,'otro proyecto cambiado: no hay que avisar');
 // La otra pestaña cambia el proyecto abierto aquí: ahora sí.
 const saved=map.get(Library.KEY);other.open(first);const p1=other.project();p1.objects.pop();other.save(p1);
 assert.equal(library.activeChangedElsewhere(),true,'mismo proyecto cambiado fuera: avisa');
 assert.notEqual(map.get(Library.KEY),saved);const after=map.get(Library.KEY);library.activeChangedElsewhere();assert.equal(map.get(Library.KEY),after,'preguntar no escribe');
 map.set(Library.KEY,'{roto');assert.equal(library.activeChangedElsewhere(),true,'colección ilegible: se avisa, no se lanza');
});
