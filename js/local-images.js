/* IndexedDB stores original bytes only. No uploads, remote refs or data URLs in project JSON. */
(function(root){
 const TL=(es,en)=>typeof FloorPlanText==='function'?FloorPlanText(es,en):es;
 let db;
 // A0: si otra pestaña sube la versión de esta base, se cierra la conexión (en lugar de bloquearla) y la pestaña queda
 // desactualizada: no vuelve a abrirla, porque una versión anterior no debe escribir en el formato nuevo.
 const E=()=>root.FloorPlanSchemaEpoch;let upgraded=false;
 function open(){if(upgraded)return Promise.reject(Error(TL('Otra pestaña está actualizando el almacenamiento de imágenes. Recarga RUBIK.','Another tab is updating the image storage. Reload RUBIK.')));
  if(!db)db=new Promise((resolve,reject)=>{const r=indexedDB.open('rubik-sota-images-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('images');
   r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>{d.close();db=null;upgraded=true;E()?.markOutdated('versionchange');};resolve(d);};
   r.onerror=()=>{db=null;reject(Error(TL('No se pudo abrir el almacenamiento de imágenes.','The image storage could not be opened.')));};});return db;}
 // A0: la escritura comprueba la época DESPUÉS de esperar la conexión y justo antes de crear la transacción (mismo turno).
 /* H-19 (revisión del PR 385): la cuota llega por cuatro caminos y todos se reconocen: el error de la petición (que sube a
    tx.onerror antes de que tx.error exista), el aborto de la transacción (Chromium aborta al confirmar un Blob que no cabe, sin
    error de petición), y un error síncrono de put. Se rechaza una sola vez, cuando la transacción termina. Los errores llevan
    `idb` (vienen de IndexedDB, no de la época) y `quota`. */
 const SPACE=()=>TL('No se pudo guardar o leer la imagen: revisa el espacio disponible.','The image could not be saved or read: check the available space.'),FAILED=()=>TL('No se pudo guardar o leer la imagen en este navegador.','The image could not be saved or read in this browser.'),CANCELLED=()=>TL('Operación de imágenes cancelada; no se ha guardado.','Image operation cancelled; nothing has been saved.');
 const isQuota=e=>e?.name==='QuotaExceededError';
 const idbError=(cause,cancelled)=>{const quota=isQuota(cause);return Object.assign(Error(quota?SPACE():cancelled?CANCELLED():FAILED()),{quota,idb:true,cause});};
 async function transact(mode,fn){const database=await open();if(mode==='readwrite')E()?.check();return new Promise((resolve,reject)=>{const tx=database.transaction('images',mode),store=tx.objectStore('images');let result,failure=null;
  try{result=fn(store);}catch(e){try{tx.abort();}catch{}reject(Object.assign(isQuota(e)?idbError(e):e,{idb:true,quota:isQuota(e)}));return;}
  tx.oncomplete=()=>resolve(result?.result);
  tx.onerror=e=>{const cause=e?.target?.error||tx.error;if(cause&&(!failure||isQuota(cause)))failure=cause;};
  tx.onabort=()=>{const cause=isQuota(tx.error)?tx.error:failure||tx.error;reject(idbError(cause,!cause));};});}
 /* F0.2 · Safe image collection. Deleting «every key this tab cannot see» deleted legitimate images: a tab only knows the
    library it loaded, an image is written BEFORE the project that refers to it is committed (imports, expediente restore,
    another tab) and localStorage reaches other tabs late. Three independent protections:
    1. it runs under the restore's Web Lock (`rubik-sota-expediente`), so it never interleaves with a restore in progress;
    2. `live()` is asked AFTER the lock is held and must read the stored state fresh (persistence authority or storage),
       and every image listed in a recovery-journal record counts as live;
    3. When exactly this tab holds its presence lock, unreferenced keys can be removed. Otherwise a pass
       only marks them. A commit that lands in between un-marks a key by referring to it.
    4. the grace period is NOT the guarantee for work held elsewhere: images referenced by the persistence authority or
       by any of its conflict records count as live, and nothing is swept while another RUBIK tab is open (each tab
       holds a `rubik-sota-tab:` Web Lock; another tab may hold unsaved work this one cannot see). Without Web Locks
       nothing is ever swept, only marked. */
 const GC_KEY='rubik-sota-images-gc-v1',GC_LOCK='rubik-sota-expediente',GRACE_MS=10*60*1000,JOURNAL='rubik-expediente-journal-v1:';
 function plan({keys,live,marks,now,graceMs=GRACE_MS}){
  const remove=[],next={};
  for(const key of keys){if(live.has(key))continue;const seen=Number.isFinite(marks[key])?marks[key]:null;if(seen!==null&&now-seen>=graceMs)remove.push(key);else next[key]=seen??now;}
  return {remove,marks:next};
 }
 const TAB_LOCK='rubik-sota-tab:';let ownTab=null;
 // SCULPT · openPlan3D (MIT, datastore.ts mutateLibrary): Firefox can report a rejecting lock callback as uncaught.
 async function lockSafely(locks,name,fn){const o=await locks.request(name,async()=>{try{return {ok:true,value:await fn()};}catch(error){return {ok:false,error};}});if(!o.ok)throw o.error;return o.value;}
 // Held for the life of the page: tells other tabs' collection that this tab may hold unsaved work.
 function holdTab(locks=globalThis.navigator?.locks){if(ownTab||!locks?.request)return ownTab;ownTab=Math.random().toString(36).slice(2);locks.request(TAB_LOCK+ownTab,()=>new Promise(()=>{})).catch(()=>{});return ownTab;}
 // References held by the persistence authority (docs and conflict records), when this page has it and it exists.
 async function authorityRefs(){const P=globalThis.FloorPlanPersistence;if(!P||root.FloorPlanPersistenceEditor&&!root.FloorPlanPersistenceEditor.session)return [];
  if(typeof indexedDB.databases==='function'&&!(await indexedDB.databases()).some(d=>d.name===P.DB))return [];
  const db=await P.open();try{return [...await P.imageRefs(db)];}finally{db.close();}}
 function readMarks(storage){try{const v=JSON.parse(storage.getItem(GC_KEY));return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}catch{return {};}}
 function journalImages(storage){const out=[];for(let i=0;i<storage.length;i++){const k=storage.key(i);if(typeof k==='string'&&k.startsWith(JOURNAL))try{const r=JSON.parse(storage.getItem(k));if(Array.isArray(r?.images))out.push(...r.images);}catch{}}return out;}
 /* P0 · H-1. `live()` and the authority list only plan images (`sourceImages[].storage.ref`), but other features keep
    their bytes in this same store: MUE-01 photos (`mue01/<sha256>`) are cited from a project extension, and removing
    a trace swept them while the project still referred to them. A stored key is therefore also live when its text
    appears in ANY state that may still use it: every localStorage value (stored library, revisions, journals), the
    persistence authority and its conflict records, the documents held in memory by the features that keep bytes here
    (`holder()`: MUE-01 registers the project on screen, the in-memory library and undo/redo) and keys pinned while
    their project is not committed yet. Matching the text is
    independent of the format and fails safe: a key cited by a version this code cannot read, or by a damaged record,
    is kept. Any state that cannot be read makes the pass fail, so nothing is deleted. */
 const pins=new Map(),holders=new Set();
 function holder(fn){holders.add(fn);return ()=>holders.delete(fn);}
 function pin(key){pins.set(key,(pins.get(key)||0)+1);let done=false;return ()=>{if(done)return;done=true;const n=pins.get(key)-1;if(n>0)pins.set(key,n);else pins.delete(key);};}
 // Every key that occurs as a substring of some text (same result as `text.includes(key)` for each pair), in ONE pass
 // per text: longest keys first, every start position tried, then the keys contained in a found key are added.
 function mentioned(keys,texts){const out=new Set();if(!keys.length)return out;
  const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),re=new RegExp([...keys].sort((a,b)=>b.length-a.length).map(esc).join('|'),'g');
  for(const t of texts){if(typeof t!=='string'||!t)continue;re.lastIndex=0;let m;while((m=re.exec(t))){out.add(m[0]);re.lastIndex=m.index+1;}}
  for(const k of keys)if(!out.has(k))for(const f of out)if(f.length>k.length&&f.includes(k)){out.add(k);break;}
  return out;}
 // P0 · H-1 (cross audit on #270): a pass reads the references once and deletes later. Storing bytes for a key and committing
 // the project that cites it must not interleave with that pass, so writers that reuse or add a key run under the SAME
 // Web Lock as `collect`: either they finish before the pass reads, or the pass finishes (and may delete) before they
 // write the bytes again. Without Web Locks a pass never deletes (it only marks), so `fn` runs directly.
 function guard(fn,locks=globalThis.navigator?.locks){return typeof locks?.request==='function'?lockSafely(locks,GC_LOCK,fn):fn();}
 function storageTexts(storage){const out=[];for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k!==GC_KEY)out.push(storage.getItem(k));}return out;}
 async function authorityTexts(){const P=globalThis.FloorPlanPersistence;if(!P)return [];
  if(typeof indexedDB.databases==='function'&&!(await indexedDB.databases()).some(d=>d.name===P.DB))return [];
  const db=await P.open();try{const {docs}=await P.load(db);return [...docs.values(),JSON.stringify(await P.conflicts(db))];}finally{db.close();}}
 async function collect({live,storage,locks=globalThis.navigator?.locks,now=()=>Date.now()}){
  const canLock=typeof locks?.request==='function';
  const run=async()=>{
   // A0: con la época mayor o indeterminada no se borra ni se marca nada (protección conservadora, R1-D4).
   if(E()&&E().read().state!=='ok')return {removed:[],marked:[],sweep:false,blocked:true};
   const keys=await api.keys(),refs=new Set([...await live(),...journalImages(storage),...await authorityRefs(),...pins.keys()]);
   const open=keys.filter(key=>!refs.has(key));
   if(open.length){const held=[];for(const fn of holders)held.push(...await fn());
    for(const key of mentioned(open,[...storageTexts(storage),...await authorityTexts(),...held.map(d=>typeof d==='string'?d:JSON.stringify(d))]))refs.add(key);}
   let sweep=false;
   if(canLock&&ownTab&&typeof locks.query==='function'){
    const tabs=(await locks.query()).held.filter(l=>l.name?.startsWith(TAB_LOCK));
    sweep=tabs.length===1&&tabs[0].name===TAB_LOCK+ownTab;
   }
   // A0: la época se vuelve a comprobar tras todas las esperas de la pasada (referencias, autoridad, locks.query).
   if(E()&&E().read().state!=='ok')return {removed:[],marked:[],sweep:false,blocked:true};
   const result=sweep
    ?{remove:keys.filter(key=>!refs.has(key)),marks:{}}
    :plan({keys,live:refs,marks:readMarks(storage),now:now(),graceMs:Infinity});
   if(result.remove.length)await api.remove(result.remove);
   if(Object.keys(result.marks).length)storage.setItem(GC_KEY,JSON.stringify(result.marks));else storage.removeItem(GC_KEY);
   return {removed:result.remove,marked:Object.keys(result.marks),sweep};
  };
  return canLock?lockSafely(locks,GC_LOCK,run):run();
 }
 /* H-19 (examen Casa Almendro): algunos navegadores no guardan un Blob en IndexedDB. Pasa en WebKit con un contexto
    efímero, como la navegación privada de Safari: la transacción falla sin decir por qué, y un ArrayBuffer sí entra.
    Si guardar los Blob falla por otra causa que el espacio, se guardan sus bytes ({rubikBytes, type}). Quien lee
    recibe siempre un Blob (get, y `decode` para quien abre la base directamente, como la migración a v2). */
 const BYTES='rubikBytes';
 const decode=v=>v&&typeof v==='object'&&!(typeof Blob==='function'&&v instanceof Blob)&&v[BYTES] instanceof ArrayBuffer?new Blob([v[BYTES]],{type:typeof v.type==='string'?v.type:''}):v;
 const putAll=entries=>transact('readwrite',s=>{for(const [key,blob]of entries)s.put(blob,key);});
 async function put(entries){
  try{return await putAll(entries);}
  // Solo con un fallo de IndexedDB que no es la cuota: sin espacio, los bytes tampoco caben (una sola escritura y aviso de espacio).
  catch(e){if(!e?.idb||e.quota||typeof Blob!=='function'||!entries.some(([,v])=>v instanceof Blob))throw e;
   return putAll(await Promise.all(entries.map(async([k,v])=>[k,v instanceof Blob?{[BYTES]:await v.arrayBuffer(),type:v.type}:v])));}}
 const api={get:key=>transact('readonly',s=>s.get(key)).then(decode),put,decode,remove:keys=>transact('readwrite',s=>{for(const key of keys)s.delete(key);}),keys:()=>transact('readonly',s=>s.getAllKeys()),collect,plan,holdTab,lockSafely,pin,holder,guard,mentioned,GC_KEY,GC_LOCK,GRACE_MS,TAB_LOCK};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.FloorPlanImages=api;
})(globalThis);
