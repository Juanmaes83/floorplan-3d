'use strict';
/* QA-only fault injection (never committed to the product): makes VideoEncoder.flush() hang (QA_FALLO=atasco) or
   reject (QA_FALLO=error) in every page/frame, to prove the N.12 wait tells a stalled or failed generation from a slow one. */
const pw=require('playwright');const MODE=process.env.QA_FALLO;
const launch=pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch=async(...a)=>{const b=await launch(...a);const nc=b.newContext.bind(b);
 b.newContext=async(...o)=>{const c=await nc(...o);await c.addInitScript(mode=>{if(typeof VideoEncoder==='undefined')return;
  VideoEncoder.prototype.flush=function(){return mode==='atasco'?new Promise(()=>{}):Promise.reject(new Error('Fallo inyectado en el codificador (QA)'));};},MODE);return c;};
 return b;};
