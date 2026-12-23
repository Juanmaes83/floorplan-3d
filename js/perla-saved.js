/* UX-312 PERLA · U9 Aviso «Guardado»: la persona sabe siempre si su trabajo quedó guardado.
   Fuente real: la escritura del proyecto en el almacenamiento del navegador (clave del proyecto activo). Cada intento de
   guardar actualiza el aviso: «✓ Guardado · HH:MM» (verde) o «Cambios sin guardar» (rojo) si el navegador lo rechaza.
   Mismo sitio en todas las pantallas: junto al proyecto en el editor y junto a «Volver» en las áreas. Es un estado
   (role=status), no un botón: no añade otra navegación. */
(()=>{'use strict';
 // El proyecto activo se guarda en la colección local (rubik-sota-project-library-v1) o, sin colección, en su clave propia.
 const KEYS=new Set(['rubik-sota-floorplan-project-v1','rubik-sota-project-library-v1']);
 const tx=(es,en,zh)=>{const l=document.documentElement.lang||'es';return l.startsWith('en')?en:l.startsWith('zh')?zh:es;};
 let state=null,at=null;const chips=new Set();
 const set=Storage.prototype.setItem;
 Storage.prototype.setItem=function(k,v){if(!KEYS.has(k))return set.call(this,k,v);
  // H-13 · precedencia: error (no se ha guardado) > desactualizada (otra pestaña guardó) > guardado. Una pestaña
  // desactualizada no vuelve a decir «Guardado» hasta recargar; un guardado fallido sí se dice siempre.
  try{const r=set.call(this,k,v);if(state!=='outdated'){state='saved';at=new Date();}paint();return r;}catch(e){state='error';paint();throw e;}};
 function text(){if(state==='outdated')return tx('Hay una versión más reciente en otra pestaña','A newer version is open in another tab','\u53e6\u4e00\u4e2a\u6807\u7b7e\u9875\u4e2d\u6709\u66f4\u65b0\u7684\u7248\u672c');
  if(state==='error')return tx('Cambios sin guardar','Unsaved changes','\u672a\u4fdd\u5b58\u7684\u66f4\u6539');
  if(state==='saved'&&!at)return tx('✓ Guardado','✓ Saved','✓ 已保存');
  if(state==='saved')return tx('✓ Guardado','✓ Saved','✓ 已保存');
  return '';}
 function chip(){const c=document.createElement('span');c.className='perla-saved';c.setAttribute('role','status');c.setAttribute('aria-live','polite');chips.add(c);return c;}
 function paint(){const t=text(),title=tx('Se guarda solo en este navegador al hacer cada cambio.','Saved automatically in this browser with every change.','每次更改都会自动保存在此浏览器中。');
  // Sin hora: el aviso es un estado estable («✓ Guardado» / «Cambios sin guardar»), igual tras recargar o cambiar de idioma.
  for(const c of chips){if(!c.isConnected){chips.delete(c);continue;}c.textContent=t;c.dataset.state=state||'';c.hidden=!t;c.title=title;}}
 let editorChip=null,footChip=null;
 function place(){
  const left=document.querySelector('.perla-left'),proj=document.querySelector('.perla-project');
  if(left&&proj){if(!editorChip)editorChip=chip();editorChip.id='perlaSaved';if(editorChip.previousElementSibling!==proj)proj.after(editorChip);}
  // H-07: en el teléfono la cabecera no tiene sitio para el aviso; va al pie, junto a la ayuda (css/movil-ux.css).
  const tip=document.getElementById('tip');
  if(tip&&!footChip){footChip=chip();footChip.id='perlaSavedFoot';tip.before(footChip);}
  const head=document.querySelector('#professionalWorkspace .professional-head');
  // En las áreas: junto al nombre del proyecto, encima del título (mismo bloque en escritorio y móvil).
  if(head&&!head.querySelector('.perla-saved')){const c=chip();const ctx=head.querySelector(':scope>div');const small=ctx?.querySelector('small');if(small)small.after(c);else ctx?.prepend(c);}
  paint();}
 function start(){place();const s=document.querySelector('#professionalWorkspace');if(s)new MutationObserver(place).observe(s,{childList:true});
  document.addEventListener('rubik:languagechange',()=>queueMicrotask(paint));
  // Estado inicial: si ya hay un proyecto guardado, se dice (sin hora: no consta cuándo).
  try{if([...KEYS].some(k=>localStorage.getItem(k)!==null)&&!state){state='saved';at=null;}}catch{}paint();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(start,0));else setTimeout(start,0);
 window.FloorPlanPerlaSaved={get state(){return state;},get at(){return at;},
  // The save was refused before reaching the browser storage (validation, another tab): it must not keep saying «Guardado».
  fail(){state='error';paint();},
  // H-13 · otra pestaña guardó una revisión más nueva (persistence-store la anuncia por BroadcastChannel): esta copia ya
  // no es la última. El aviso lo dice hasta recargar; antes seguía diciendo «✓ Guardado».
  outdated(){if(state!=='error')state='outdated';paint();}};
})();
