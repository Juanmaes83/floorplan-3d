'use strict';
/* A0 · cronología de ResizeObserver (node --require, después de browser-select-preload.cjs). Solo prueba: no cambia el
   producto ni las pruebas.
   En cada contexto (normal o persistente) registra, con milisegundos desde la carga de la página:
   - cada entrega de cada observador: su código (inicio), los elementos y tamaños recibidos (contentRect), las mutaciones
     del DOM que hizo dentro de la devolución y los tamaños de sus elementos al terminar;
   - cada aviso «ResizeObserver loop…» que llegue a la ventana (evento error).
   RO_TIMELINE_DEFER=<selector>[,<selector>…] difiere al siguiente fotograma la devolución de los observadores que observan
   algún elemento que coincida (control: p. ej. svg#plan). RO_TIMELINE_OUTPUT=<archivo.jsonl> recibe una línea por página
   al cerrar su contexto: {url, defer, deliveries:[…], errors:[…]}. Usar un archivo nuevo en cada ejecución. */
const fs=require('node:fs'),pw=require('playwright'),OUT=process.env.RO_TIMELINE_OUTPUT,DEFER=(process.env.RO_TIMELINE_DEFER||'').split(',').map(s=>s.trim()).filter(Boolean);
const init=defer=>{const RO=window.ResizeObserver;if(!RO)return;const t=()=>Math.round(performance.now()*10)/10;
 window.__roTimeline={defer,deliveries:[],errors:[]};const T=window.__roTimeline;
 addEventListener('error',e=>{if(/ResizeObserver/i.test(e.message||''))T.errors.push({t:t(),message:e.message,focus:document.activeElement?.id||document.activeElement?.tagName||null});},true);
 const name=n=>n?(n.id?(n.tagName||'').toLowerCase()+'#'+n.id:(n.tagName||n.nodeName||'').toLowerCase()):'?';
 const size=n=>{const r=n.getBoundingClientRect();return Math.round(r.width)+'x'+Math.round(r.height);};
 window.ResizeObserver=class extends RO{constructor(cb){const label=cb.toString().replace(/\s+/g,' ').slice(0,110),targets=new Set();let deferred=null;
  const run=(entries,o,mode)=>{const mo=new MutationObserver(()=>{});mo.observe(document,{subtree:true,attributes:true,childList:true,characterData:true});
   const rec={t:t(),mode,label,entries:entries.map(e=>({target:name(e.target),rect:Math.round(e.contentRect.width)+'x'+Math.round(e.contentRect.height)}))};
   try{return cb(entries,o);}finally{const recs=mo.takeRecords();mo.disconnect();
    rec.writes=[...new Set(recs.map(r=>r.type+':'+name(r.target)+(r.attributeName?'@'+r.attributeName:'')))].slice(0,12);
    rec.after=[...targets].map(n=>name(n)+':'+size(n));T.deliveries.push(rec);}};
  super((entries,o)=>{const match=defer.length&&[...targets].some(n=>defer.some(s=>{try{return n.matches?.(s);}catch{return false;}}));
   if(!match)return run(entries,o,'entrega');
   deferred=entries;requestAnimationFrame(()=>{const e=deferred;deferred=null;if(e)run(e,o,'diferido');});});
  const obs=this.observe.bind(this);this.observe=(n,opts)=>{targets.add(n);return obs(n,opts);};}};};
async function instrument(ctx){await ctx.addInitScript(init,DEFER);const close=ctx.close.bind(ctx);
 ctx.close=async(...x)=>{try{for(const p of ctx.pages()){const d=await p.evaluate(()=>({url:location.href,...(window.__roTimeline||{})})).catch(()=>null);if(d&&OUT)fs.appendFileSync(OUT,JSON.stringify(d)+'\n');}}catch{}return close(...x);};return ctx;}
for(const n of ['chromium','firefox','webkit']){const e=pw[n],launch=e.launch.bind(e),persistent=e.launchPersistentContext.bind(e);
 e.launch=async(...a)=>{const b=await launch(...a),nc=b.newContext.bind(b);b.newContext=async(...c)=>instrument(await nc(...c));return b;};
 e.launchPersistentContext=async(...a)=>instrument(await persistent(...a));}
process.stderr.write(`[ro-timeline] salida ${OUT||'(sin RO_TIMELINE_OUTPUT)'} · diferidos ${DEFER.join(',')||'ninguno'}\n`);
