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
