'use strict';
/* A0 · traza ligera del aviso «ResizeObserver loop…» (node --require, después de browser-select-preload.cjs). Solo prueba.
   Pensada para la ejecución NATURAL de la batería (sin cambiar su ritmo más de lo imprescindible). Por página registra, en
   milisegundos desde la carga:
   - errors: cada aviso de ResizeObserver que llega a la ventana, con el foco, el estado del aviso de A0 (#a0Banner) y una
     foto de la geometría (cabecera, plano, .app, body, #a0Banner, #persistenceDialog) y de las clases de <body>;
   - deliveries: cada entrega de cada observador del producto (inicio de su código, elementos y tamaños recibidos);
   - geometry: cada cambio de tamaño de esos elementos, medido con un ResizeObserver propio que no escribe nada;
   - banner: cada cambio de estado del aviso de A0.
   Con RO_TRAZA_MUTACIONES=1 añade a cada entrega las mutaciones del DOM hechas dentro de la devolución y en las microtareas
   encadenadas tras ella (MutationObserver de los productos incluidos): más pesado; usar en una segunda pasada.
   RO_TRAZA_OUTPUT=<archivo.jsonl> recibe una línea por página al cerrarse su contexto (una sola vez por página). */
const fs=require('node:fs'),pw=require('playwright'),OUT=process.env.RO_TRAZA_OUTPUT,MUT=process.env.RO_TRAZA_MUTACIONES==='1';
const init=withMutations=>{const RO=window.ResizeObserver;if(!RO||window.__roTraza)return;const t=()=>Math.round(performance.now()*10)/10;
 const T=window.__roTraza={errors:[],deliveries:[],geometry:[],banner:[]};
 const name=n=>n?(n.id?(n.tagName||'').toLowerCase()+'#'+n.id:(n.className&&typeof n.className==='string'?(n.tagName||'').toLowerCase()+'.'+n.className.split(/\s+/)[0]:(n.tagName||'').toLowerCase())):'?';
 const KEYS=['header','#plan','.app','body','#a0Banner','#persistenceDialog'];
 const shot=()=>{const o={};for(const s of KEYS){const n=document.querySelector(s);if(n){const r=n.getBoundingClientRect();o[s]=Math.round(r.top)+','+Math.round(r.width)+'x'+Math.round(r.height);}}return o;};
 addEventListener('error',e=>{if(/ResizeObserver/i.test(e.message||''))T.errors.push({t:t(),message:e.message,focus:name(document.activeElement),banner:document.getElementById('a0Banner')?.dataset.state||null,geometry:shot(),body:document.body.className});},true);
 window.ResizeObserver=class extends RO{constructor(cb){const label=cb.toString().replace(/\s+/g,' ').slice(0,90);
  super((entries,o)=>{const rec={t:t(),label,entries:entries.map(e=>name(e.target)+':'+Math.round(e.contentRect.width)+'x'+Math.round(e.contentRect.height))};T.deliveries.push(rec);
   if(!withMutations)return cb(entries,o);
   const mo=new MutationObserver(()=>{});mo.observe(document,{subtree:true,attributes:true,childList:true,characterData:true});
   const done=()=>{const r=mo.takeRecords();mo.disconnect();if(r.length)rec.writes=[...new Set(r.map(x=>x.type+':'+name(x.target)+(x.attributeName?'@'+x.attributeName:'')))].slice(0,12);};
   try{return cb(entries,o);}finally{Promise.resolve().then(()=>{}).then(()=>{}).then(done);}});}};
 // Geometría: un observador propio y pasivo (solo registra).
 const passive=new RO(es=>{for(const e of es)T.geometry.push({t:t(),el:name(e.target),size:Math.round(e.contentRect.width)+'x'+Math.round(e.contentRect.height)});});
 const watchKeys=()=>{for(const s of KEYS){const n=document.querySelector(s);if(n&&!n.__roTraza){n.__roTraza=1;passive.observe(n);}}};
 const banner=()=>{const b=document.getElementById('a0Banner'),s=b?.dataset.state||null;if(T.banner.at(-1)?.state!==s)T.banner.push({t:t(),state:s});watchKeys();};
 addEventListener('DOMContentLoaded',()=>{watchKeys();new MutationObserver(banner).observe(document.body,{childList:true,subtree:false,attributes:true,attributeFilter:['class']});banner();});};
// Una sola línea por página, aunque el contexto se cierre dos veces (perfil persistente) o se instrumente por dos vías.
const dumped=new WeakSet(),instrumented=new WeakSet();
async function instrument(ctx){if(instrumented.has(ctx))return ctx;instrumented.add(ctx);await ctx.addInitScript(init,MUT);const close=ctx.close.bind(ctx);
 ctx.close=async(...x)=>{try{for(const p of ctx.pages()){if(dumped.has(p))continue;dumped.add(p);const d=await p.evaluate(()=>window.__roTraza?{url:location.href,...window.__roTraza}:null).catch(()=>null);if(d&&OUT)fs.appendFileSync(OUT,JSON.stringify(d)+'\n');}}catch{}return close(...x);};return ctx;}
for(const n of ['chromium','firefox','webkit']){const e=pw[n],launch=e.launch.bind(e),persistent=e.launchPersistentContext.bind(e);
 e.launch=async(...a)=>{const b=await launch(...a),nc=b.newContext.bind(b);b.newContext=async(...c)=>instrument(await nc(...c));return b;};
 e.launchPersistentContext=async(...a)=>instrument(await persistent(...a));}
process.stderr.write(`[ro-traza] salida ${OUT||'(sin RO_TRAZA_OUTPUT)'} · mutaciones ${MUT?'sí':'no'}\n`);
