/* A0 · Puerta de escritores (contrato F0.2c R1, docs/contracts/persistencia-f0-2c-r1.md §3).
   Ninguna migración de esquema es segura mientras una pestaña pueda seguir escribiendo en el formato anterior sin que se
   note. A0 no migra nada ni cambia ninguna versión de IndexedDB: solo hace que esta versión de RUBIK
     1. sepa en qué época de esquema escribe (CURRENT) y la compare, antes de escribir, con la vigente:
        · el marcador de `localStorage` (KEY), que cualquier versión con A0 lee de forma síncrona antes de cada escritura;
        · `meta.schemaEpoch` de la autoridad de persistencia, leído DENTRO de la transacción de confirmación
          (js/persistence-store.js, commit), de modo que una conmutación concurrente nunca deja escrituras mezcladas;
     2. deje de escribir —sin perder nada— si la época vigente es mayor (pestaña desactualizada) o no se puede leer
        (estado indeterminado: se falla cerrado). Los cambios quedan en esta pestaña y se pueden exportar;
     3. cierre sus conexiones IndexedDB cuando otra pestaña necesite subir la versión de una base (onversionchange), en
        lugar de bloquearla, y pase a «desactualizada»;
     4. se entere de los cambios de otras pestañas (evento `storage` y BroadcastChannel) y lo explique (UX-FIRST, Perla);
     5. registre qué épocas de escritor se han visto (`writersSeen`), la evidencia que exige la convivencia de R1-D1.
   Sin A0 (versiones ya publicadas) nada de esto se cumple: F0.2c lo cubre con un almacén de otro nombre, la detección de
   divergencias del legado y no borrar nunca el legado (R1 §5 y §6 bis). */
(function(root){
 'use strict';
 const CURRENT=1,KEY='rubik-sota-schema-epoch-v1',SEEN='rubik-sota-writers-seen-v1',CHANNEL='rubik-sota-schema';
 const listeners=new Set();let forced=null,lastSeen=0,last=null;

 // ── Estado ─────────────────────────────────────────────────────────────────────────────────────────────────────────
 // Marcador ausente: nadie ha anunciado otra época, la vigente es esta. Ilegible o inválido: indeterminado (fallo cerrado).
 function parse(raw){
  if(raw===null||raw===undefined)return {state:'ok',epoch:CURRENT};
  let v;try{v=typeof raw==='string'?JSON.parse(raw):raw;}catch{return {state:'indeterminate',reason:'marker-unreadable'};}
  if(!v||typeof v!=='object'||!Number.isInteger(v.epoch)||v.epoch<1)return {state:'indeterminate',reason:'marker-invalid'};
  return v.epoch>CURRENT?{state:'outdated',epoch:v.epoch,reason:'epoch'}:{state:'ok',epoch:v.epoch};
 }
 function read(storage=root.localStorage){
  if(forced)return forced;
  let raw;try{raw=storage?.getItem(KEY);}catch{return {state:'indeterminate',reason:'storage-unreadable'};}
  return parse(raw??null);
 }
 // `meta.schemaEpoch` de la autoridad, ya leído dentro de una transacción.
 const fromMeta=value=>forced||parse(value===undefined?null:value);
 // Idioma de la interfaz: el mismo criterio que el editor (LANG si ya arrancó; si no, el idioma guardado; si no, español).
 // A0 se muestra también antes de que arranque el editor (arranque bloqueado de F0.2b), así que no depende de él.
 const LANG_KEY='rubik-sota-floorplan-lang',LANGS=['es','en','zh'];
 function lang(){try{if(typeof LANG==='string'&&LANGS.includes(LANG))return LANG;}catch{}
  try{const v=root.localStorage?.getItem(LANG_KEY);if(LANGS.includes(v))return v;}catch{}return 'es';}
 const L=(es,en,zh)=>({es,en,zh})[lang()]||es;
 const message=state=>state==='outdated'
  ?L('Esta pestaña usa una versión anterior de RUBIK y ya no puede guardar. Tus cambios siguen en esta pestaña.','This tab uses an older version of RUBIK and can no longer save. Your changes stay in this tab.','此标签页使用的是旧版本的 RUBIK，已无法保存。您的更改仍保留在此标签页中。')
  :L('RUBIK no puede comprobar con qué versión se guardan tus datos y no guarda nada para no dañarlos. Tus cambios siguen en esta pestaña.','RUBIK cannot check which version stores your data, so it saves nothing to avoid damaging it. Your changes stay in this tab.','RUBIK 无法确认由哪个版本保存您的数据，为避免损坏不会保存任何内容。您的更改仍保留在此标签页中。');
 function error(s){const e=new Error(message(s.state));e.name='SchemaEpochError';e.code='schema-'+s.state;e.reason=s.reason;e.epoch=s.epoch;return e;}
 // Lanza (y avisa) si esta pestaña no debe escribir. Lo llaman todos los escritores antes de escribir.
 function check(storage){const s=read(storage);if(s.state!=='ok'){emit(s);throw error(s);}return s;}
 const writable=storage=>read(storage).state==='ok';
 // Una conexión IndexedDB se cerró porque otra pestaña sube la versión de la base: esta pestaña queda desactualizada.
 function markOutdated(reason='versionchange'){if(forced?.state==='outdated')return;forced={state:'outdated',reason};emit(forced);}
 // La autoridad respondió dentro de su transacción con una época mayor o ilegible: esta pestaña queda así hasta recargar.
 function force(s){if(s.state==='ok'||forced?.state==='outdated')return;forced={state:s.state,reason:s.reason,epoch:s.epoch};emit(forced);}

 // ── Evidencia de convivencia (R1-D1): qué épocas han escrito y cuándo ───────────────────────────────────────────────
 // Granularidad de DÍA (la convivencia se mide en días): como mucho una escritura de este registro por día y época, y solo
 // tras un cambio real de datos. Así A0 no muta localStorage en operaciones que no cambian nada (capturas, lecturas).
 function recordWriter(storage=root.localStorage,now=Date.now()){
  const day=new Date(now).toISOString().slice(0,10);if(lastSeen===day)return;
  try{let all={};try{const v=JSON.parse(storage.getItem(SEEN));if(v&&typeof v==='object'&&!Array.isArray(v))all=v;}catch{}
   lastSeen=day;if(all[CURRENT]===day)return;all[CURRENT]=day;storage.setItem(SEEN,JSON.stringify(all));}catch{}
 }

 // ── Puerta sobre un Storage (origen normal: localStorage es la autoridad de las cinco claves) ─────────────────────────
 // Si esta pestaña no puede escribir, lo que se iba a guardar queda en memoria (y se lee de ahí), nunca en el almacén.
 // No lanza: como la sesión de F0.2b, retiene el cambio y avisa (aviso persistente), sin romper a quien llama.
 function guardStorage(storage){
  const overlay=new Map(),DELETED=Symbol('deleted');
  const facade={
   getItem(k){if(overlay.has(k)){const v=overlay.get(k);return v===DELETED?null:v;}return storage.getItem(k);},
   setItem(k,v){v=String(v);if(writable(storage)&&!overlay.size){const changed=storage.getItem(k)!==v;storage.setItem(k,v);if(changed)recordWriter(storage);return;}overlay.set(k,v);emit(read(storage));},
   removeItem(k){if(writable(storage)&&!overlay.size){const changed=storage.getItem(k)!==null;storage.removeItem(k);if(changed)recordWriter(storage);return;}overlay.set(k,DELETED);emit(read(storage));},
   key:i=>storage.key(i),get length(){return storage.length;},
   // Cambios retenidos en esta pestaña (para la exportación de emergencia).
   pending:()=>Object.fromEntries([...overlay].map(([k,v])=>[k,v===DELETED?null:v])),
   guarded:true};
  return facade;
 }

 // ── Coordinación entre pestañas ─────────────────────────────────────────────────────────────────────────────────────
 function emit(s){const key=JSON.stringify(s);if(key===last)return;last=key;for(const f of [...listeners])try{f(s);}catch{}}
 function subscribe(f){listeners.add(f);return ()=>listeners.delete(f);}
 function reevaluate(){emit(read());}
 const channel=typeof BroadcastChannel==='function'?new BroadcastChannel(CHANNEL):null;
 if(channel){channel.onmessage=()=>reevaluate();channel.unref?.();} // unref: no mantiene vivo un proceso de Node (pruebas)
 root.addEventListener?.('storage',e=>{if(e.key===KEY||e.key===null)reevaluate();});
 // Solo para F0.2c (conmutación) y pruebas: anuncia una época nueva a todas las pestañas. A0 no la llama.
 function announce(epoch,storage=root.localStorage){storage.setItem(KEY,JSON.stringify({epoch,at:new Date().toISOString()}));channel?.postMessage({epoch});reevaluate();}

 // ── Interfaz (UX-FIRST: qué ocurrió, por qué, dónde, cómo resolverlo, alternativa segura y estado de los datos; Perla) ──
 function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
 async function emergencyBlob(){
  const R=root.FloorPlanPersistenceEditor;
  if(R?.session)return R.session.emergencyExport();
  const st=R?.storage,keys=root.FloorPlanPersistence?.KEYS||[],docs={};
  for(const k of keys){try{const v=st?st.getItem(k):root.localStorage.getItem(k);if(v!==null)docs[k]=v;}catch{}}
  return new Blob([JSON.stringify({format:'rubik-sota.emergency',version:1,exportedAt:new Date().toISOString(),reason:'schema-'+(read().state),docs,unsaved:st?.pending?.()||{},
   note:'Copia de emergencia de los datos de proyecto de esta pestaña. Las imágenes y fotos siguen en este navegador; esta copia no las incluye.'})],{type:'application/json'});
 }
 // Huella de todo lo que la pestaña tiene sin guardar: proyecto en pantalla y cambios retenidos (puerta o sesión).
 function changeStamp(){const R=root.FloorPlanPersistenceEditor;let s='';
  try{s+=JSON.stringify(root.FloorPlanApp?.project??null);}catch{}
  try{s+=JSON.stringify(R?.storage?.pending?.()??null);}catch{}
  try{const st=R?.session?.state?.();s+=JSON.stringify([st?.pending,st?.revision]);for(const k of root.FloorPlanPersistence?.KEYS||[])s+=String(R.session.storage.getItem(k));}catch{}
  return s;}
 let banner=null,shown=null;
 function style(){if(document.getElementById('a0Style'))return;const s=document.createElement('style');s.id='a0Style';
  s.textContent=`.a0-banner{position:fixed;inset:12px 12px auto 12px;z-index:2147483000;max-width:760px;margin:0 auto;padding:16px 18px;border-radius:10px;
   background:var(--warn-soft,#fff4dc);color:var(--ink,#1d2124);border:1px solid var(--warn,#7a5200);box-shadow:0 8px 28px rgba(0,0,0,.18);font:inherit}
   .a0-banner[data-state=indeterminate]{background:var(--danger-soft,#fbe9e7);border-color:var(--danger,#a3261b)}
   .a0-banner h2{margin:0 0 6px;font-size:1.05rem;display:flex;gap:8px;align-items:center}
   .a0-banner p{margin:4px 0}.a0-banner .a0-data{font-weight:600}.a0-banner .a0-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
   .a0-banner .a0-msg:empty{display:none}
   .a0-banner .a0-primary{background:var(--action,#1f5a66);border-color:var(--action-pressed,#174650);color:var(--action-ink,#fff);font-weight:600}
   .a0-banner .btn:focus-visible{outline:3px solid var(--focus,#1f5a66);outline-offset:2px}`;document.head.append(s);}
 function render(s){
  if(typeof document==='undefined'||!document.body)return;
  shown=s;if(s.state==='ok'){banner?.remove();banner=null;return;}
  style();
  if(!banner){banner=document.createElement('section');banner.className='a0-banner';banner.id='a0Banner';banner.setAttribute('role','alert');banner.setAttribute('aria-labelledby','a0Title');document.body.append(banner);}
  banner.dataset.state=s.state;banner.replaceChildren();
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;banner.append(n);return n;};
  const outdated=s.state==='outdated';
  const h=el('h2');h.id='a0Title';const icon=document.createElement('span');icon.setAttribute('aria-hidden','true');icon.textContent=outdated?'⟳':'⚠';
  h.append(icon,document.createTextNode(outdated?L('Esta pestaña ya no puede guardar','This tab can no longer save','此标签页已无法保存'):L('RUBIK ha dejado de guardar para proteger tus datos','RUBIK has stopped saving to protect your data','RUBIK 已停止保存以保护您的数据')));
  el('p',null,outdated
   ?(s.reason==='versionchange'?L('Otra pestaña de RUBIK está actualizando el almacenamiento de este navegador.','Another RUBIK tab is updating this browser’s storage.','另一个 RUBIK 标签页正在更新此浏览器的存储。'):L('Otra pestaña ha abierto una versión más nueva de RUBIK, que guarda los datos de otra forma.','Another tab has opened a newer version of RUBIK, which stores data differently.','另一个标签页打开了较新版本的 RUBIK，它以不同的方式保存数据。'))
   :L('No se puede leer qué versión de RUBIK guarda los datos en este navegador.','RUBIK cannot tell which version stores the data in this browser.','无法确定此浏览器中由哪个版本的 RUBIK 保存数据。'));
  el('p',null,outdated?L('Si esta pestaña siguiera guardando, mezclaría tu trabajo con el formato nuevo.','If this tab kept saving, it would mix your work with the new format.','如果此标签页继续保存，会将您的工作与新格式混在一起。'):L('Guardar sin saberlo podría dañar tu trabajo.','Saving without knowing could damage your work.','在不确定的情况下保存可能会损坏您的工作。'));
  el('p','a0-data',L('Estado de tus datos: lo ya guardado está intacto. Los cambios que hagas ahora se quedan en esta pestaña hasta que la recargues.','Your data: what is already saved is intact. Changes you make now stay in this tab until you reload it.','数据状态：已保存的内容完好无损。您现在所做的更改会保留在此标签页中，直到重新加载。'));
  el('p',null,outdated?L('Qué hacer: exporta una copia de emergencia y recarga RUBIK; la versión nueva abrirá tu trabajo guardado.','What to do: export an emergency copy and reload RUBIK; the new version will open your saved work.','怎么做：导出应急副本并重新加载 RUBIK；新版本会打开您已保存的工作。')
   :L('Qué hacer: exporta una copia de emergencia y recarga RUBIK. Si el aviso vuelve, cierra las demás pestañas de RUBIK y vuelve a abrirlo.','What to do: export an emergency copy and reload RUBIK. If the notice comes back, close the other RUBIK tabs and open it again.','怎么做：导出应急副本并重新加载 RUBIK。如果提示再次出现，请关闭其他 RUBIK 标签页后重新打开。'));
  const msg=el('p','a0-msg','');msg.setAttribute('role','status');
  const actions=el('div','a0-actions');
  const btn=(label,cls,fn)=>{const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;
   b.onclick=async()=>{b.disabled=true;msg.textContent='';try{await fn();}catch(e){msg.textContent=e.message;}finally{b.disabled=false;}};actions.append(b);return b;};
  // La copia exportada solo autoriza recargar mientras nada haya cambiado después: se guarda la huella de lo exportado.
  let exported=null;
  btn(L('Exportar copia de emergencia','Export emergency copy','导出应急副本'),'btn a0-primary',async()=>{const at=changeStamp();download(await emergencyBlob(),'rubik-copia-emergencia.json');exported=at;msg.textContent=L('Copia descargada. Ya puedes recargar RUBIK.','Copy downloaded. You can now reload RUBIK.','副本已下载。现在可以重新加载 RUBIK。');});
  btn(L('Recargar RUBIK','Reload RUBIK','重新加载 RUBIK'),'btn',()=>{
   const pending=Object.keys(root.FloorPlanPersistenceEditor?.storage?.pending?.()||{}).length||root.FloorPlanPersistenceEditor?.session?.state?.().pending;
   const covered=exported!==null&&exported===changeStamp();
   if(pending&&!covered&&!confirm(exported!==null?L('Has hecho cambios después de exportar la copia de emergencia y no están en ella. Si recargas, se perderán. ¿Recargar de todos modos?','You made changes after exporting the emergency copy and they are not in it. If you reload, they will be lost. Reload anyway?','导出应急副本后您又做了更改，这些更改不在副本中。重新加载会丢失它们。仍要重新加载吗？'):L('Hay cambios que solo están en esta pestaña. Si recargas sin exportar la copia de emergencia, se perderán. ¿Recargar de todos modos?','Some changes exist only in this tab. If you reload without exporting the emergency copy, they will be lost. Reload anyway?','有些更改只在此标签页中。如果不导出应急副本就重新加载，它们会丢失。仍要重新加载吗？')))return;
   location.reload();});
 }
 subscribe(render);
 // El aviso sigue al idioma de la interfaz si la persona lo cambia con el aviso a la vista.
 root.document?.addEventListener?.('rubik:languagechange',()=>{if(banner&&shown)render(shown);});

 const api={CURRENT,KEY,SEEN,CHANNEL,parse,read,fromMeta,check,writable,error,message,lang,markOutdated,force,recordWriter,guardStorage,subscribe,announce,
  _reset(){forced=null;last=null;lastSeen=0;}};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.FloorPlanSchemaEpoch=api;
})(typeof globalThis!=='undefined'?globalThis:this);
