'use strict';
/* UX-08 · control negativo (solo prueba, node --require): durante un arrastre la capa de cotas repite siempre su primer
   dibujo, como si las cotas se congelaran. La prueba UX-08 debe FALLAR con esta precarga (la cifra dibujada deja de ser la
   del núcleo). */
const pw=require('playwright');const launch=pw.chromium.launch.bind(pw.chromium);
const freeze=()=>{let ui;Object.defineProperty(window,'FloorPlanLiveDimensionsUI',{configurable:true,get:()=>ui,set:v=>{const markup=v.markup;let first=null;v={...v};
 v.markup=(...a)=>{const m=markup(...a);if(/data-mm/.test(m)){if(!first)first=m;return first;}return m;};ui=v;}});};
pw.chromium.launch=async(...a)=>{const b=await launch(...a),nc=b.newContext.bind(b);b.newContext=async(...c)=>{const ctx=await nc(...c);await ctx.addInitScript(freeze);return ctx;};return b;};
process.stderr.write('[congelar] cotas congeladas durante el arrastre\n');
