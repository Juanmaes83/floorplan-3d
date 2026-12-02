'use strict';
/* A0 · selector de navegador para las pruebas de A0 sin tocarlas (node --require). PW_BROWSER=firefox|webkit hace que el
   `chromium.launch` del kit (tests/r02a/editor-kit.cjs) lance ese motor de Playwright. Quita solo lo que es exclusivo de
   Chromium (executablePath de CHROME y argumentos --use-angle/--enable-unsafe-swiftshader/--ignore-gpu-blocklist/--no-sandbox).
   Sin PW_BROWSER, o con chromium, no cambia nada. */
const pw=require('playwright'),which=(process.env.PW_BROWSER||'chromium').toLowerCase();
if(which!=='chromium'){
 const engine=pw[which];if(!engine)throw Error('PW_BROWSER desconocido: '+which);
 pw.chromium.launch=async(opts={})=>{const {executablePath,args,...rest}=opts;return engine.launch(rest);};
 process.stderr.write(`[browser-select] ${which}\n`);
}
// A0_VIEWPORT=390x844 fuerza ese tamaño en cada contexto que abra el kit (las pruebas de la puerta de escritores abren el
// editor a 1440×900; así se repiten a 390×844 sin tocarlas).
const vp=/^(\d+)x(\d+)$/.exec(process.env.A0_VIEWPORT||'');
if(vp){const size={width:+vp[1],height:+vp[2]};
 for(const name of ['chromium','firefox','webkit']){const e=pw[name],launch=e.launch.bind(e);
  e.launch=async(...a)=>{const b=await launch(...a),nc=b.newContext.bind(b);b.newContext=(o={})=>nc({...o,viewport:size});return b;};}
 process.stderr.write(`[browser-select] viewport ${size.width}x${size.height}\n`);}
// Control de entorno, solo con WEBKIT_VIDEOENCODER_UNSUPPORTED=1: en WebKit 26.5 de Linux (contenedor de Claude),
// VideoEncoder.isConfigSupported derriba el proceso de la página con cualquier códec, también en una página vacía; el
// editor lo consulta al cargar (js/tour-video-ui.js → tour-recorder). Se responde lo que respondería un WebKit sin ese
// códec: { supported:false }. No toca el producto ni las pruebas; las ejecuciones con este control se registran como tales.
if(process.env.WEBKIT_VIDEOENCODER_UNSUPPORTED==='1'){
 const stub=()=>{if(typeof VideoEncoder==='function')VideoEncoder.isConfigSupported=config=>Promise.resolve({supported:false,config});};
 const e=pw.webkit,launch=e.launch.bind(e),persistent=e.launchPersistentContext.bind(e);
 e.launch=async(...a)=>{const b=await launch(...a),nc=b.newContext.bind(b);b.newContext=async(...c)=>{const ctx=await nc(...c);await ctx.addInitScript(stub);return ctx;};return b;};
 e.launchPersistentContext=async(...a)=>{const ctx=await persistent(...a);await ctx.addInitScript(stub);return ctx;};
 process.stderr.write('[browser-select] control de entorno: VideoEncoder.isConfigSupported → no soportado (WebKit)\n');
}
// Control de entorno, solo con WEBKIT_PERSISTENT_CONTEXTS=1 y PW_BROWSER=webkit: en un contexto efímero de WebKit,
// IndexedDB rechaza guardar Blob/File (igual en master y en A0; «No se pudo guardar o leer la imagen»). Cada contexto que
// pida el kit pasa a ser un perfil persistente temporal propio (launchPersistentContext), como en la batería de Codex en
// Windows. Las pruebas no cambian; las ejecuciones con este control se registran como tales.
if(process.env.WEBKIT_PERSISTENT_CONTEXTS==='1'&&which==='webkit'){
 const os=require('node:os'),fs=require('node:fs'),path=require('node:path'),engine=pw.webkit;
 pw.chromium.launch=async(opts={})=>{const {executablePath,args,...rest}=opts;const real=await engine.launch(rest),open=[];
  const vpm=/^(\d+)x(\d+)$/.exec(process.env.A0_VIEWPORT||''),force=vpm?{viewport:{width:+vpm[1],height:+vpm[2]}}:{};
  return {version:()=>real.version(),isConnected:()=>real.isConnected(),contexts:()=>open.map(o=>o.ctx),browserType:()=>engine,
   async newContext(o={}){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'a0-wk-'));const ctx=await engine.launchPersistentContext(dir,{...rest,...o,...force});
    open.push({ctx,dir});const close=ctx.close.bind(ctx);ctx.close=async(...x)=>{try{return await close(...x);}finally{fs.rmSync(dir,{recursive:true,force:true});}};return ctx;},
   async close(){for(const {ctx} of open)await ctx.close().catch(()=>{});await real.close();}};};
 process.stderr.write('[browser-select] control de entorno: WebKit con un perfil persistente temporal por contexto\n');
}
