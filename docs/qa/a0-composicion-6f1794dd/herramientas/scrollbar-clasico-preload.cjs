'use strict';
/* Solo prueba (node --require, junto a browser-select-preload.cjs): SCROLLBAR_CLASICO=1 da a cada página barras de
   desplazamiento que OCUPAN espacio, como las clásicas de Windows (15 px), con ::-webkit-scrollbar (WebKit y Chromium las
   tratan como barras propias, no superpuestas). En Linux, WebKit y Chromium sin cabeza usan barras superpuestas que no
   cambian el tamaño de nada; así se reproduce en Linux la maquetación de escritorio de Windows. No toca producto ni pruebas. */
const pw=require('playwright');
if(process.env.SCROLLBAR_CLASICO==='1'){
 const css='::-webkit-scrollbar{width:15px;height:15px;background:#e6e6e6}::-webkit-scrollbar-thumb{background:#9a9a9a}';
 const inject=css=>{const add=()=>{if(document.getElementById('__scrollbarClasico'))return true;const r=document.head||document.documentElement;if(!r)return false;
   const s=document.createElement('style');s.id='__scrollbarClasico';s.textContent=css;r.appendChild(s);return true;};
  if(!add())new MutationObserver((_,o)=>{if(add())o.disconnect();}).observe(document,{childList:true,subtree:true});};
 for(const n of ['chromium','firefox','webkit']){const e=pw[n],launch=e.launch.bind(e),persistent=e.launchPersistentContext.bind(e);
  e.launch=async(...a)=>{const b=await launch(...a),nc=b.newContext.bind(b);b.newContext=async(...c)=>{const ctx=await nc(...c);await ctx.addInitScript(inject,css);return ctx;};return b;};
  e.launchPersistentContext=async(...a)=>{const ctx=await persistent(...a);await ctx.addInitScript(inject,css);return ctx;};}
 process.stderr.write('[scrollbar-clasico] barras de 15 px que ocupan espacio\n');}
