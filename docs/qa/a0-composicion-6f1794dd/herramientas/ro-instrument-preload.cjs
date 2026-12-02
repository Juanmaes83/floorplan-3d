'use strict';
// Preload (node --require), solo prueba: instrumenta ResizeObserver en cada contexto (como tests/a0-browser-residuals) y, al
// cerrar el contexto, escribe en $RO_OUT cada callback que cambió en la misma entrega el tamaño de algo observado, con su
// origen (primeros 140 caracteres del callback), cuándo (ms desde la carga) y qué elementos observa.
const fs=require('node:fs'),pw=require('playwright'),OUT=process.env.RO_OUT;
const init=()=>{window.__roSync=[];window.__roErrors=[];const RO=window.ResizeObserver;if(!RO)return;
 addEventListener('error',e=>{if(/ResizeObserver/i.test(e.message||''))__roErrors.push({t:Math.round(performance.now()),m:e.message});});
 const targets=new Set();window.ResizeObserver=class extends RO{constructor(cb){const label=cb.toString().replace(/\s+/g,' ').slice(0,140);
  const sizes=()=>[...targets].map(t=>{const r=t.getBoundingClientRect();return `${t.id||t.tagName}:${Math.round(r.width)}x${Math.round(r.height)}`;}).join('|');
  super((entries,o)=>{const a=sizes(),r=cb(entries,o),b=sizes();if(a!==b)__roSync.push({t:Math.round(performance.now()),label,before:a,after:b,url:location.pathname});return r;});
  const obs=this.observe.bind(this);this.observe=(t,o)=>{targets.add(t);return obs(t,o);};}};};
// Instrumenta un contexto: script de inicio y, al cerrarlo, vuelca lo registrado por cada página.
async function instrument(ctx){await ctx.addInitScript(init);const close=ctx.close.bind(ctx);
 ctx.close=async(...x)=>{try{for(const p of ctx.pages()){const d=await p.evaluate(()=>({url:location.href,sync:window.__roSync||[],errors:window.__roErrors||[]})).catch(()=>null);if(d&&OUT)fs.appendFileSync(OUT,JSON.stringify(d)+'\n');}}catch{}return close(...x);};return ctx;}
for(const name of ['chromium','firefox','webkit']){const e=pw[name],launch=e.launch.bind(e),persistent=e.launchPersistentContext.bind(e);
 e.launch=async(...a)=>{const b=await launch(...a),nc=b.newContext.bind(b);b.newContext=async(...c)=>instrument(await nc(...c));return b;};
 // Batería con un perfil persistente por contexto (WebKit en Windows): también se instrumenta.
 e.launchPersistentContext=async(...a)=>instrument(await persistent(...a));}
