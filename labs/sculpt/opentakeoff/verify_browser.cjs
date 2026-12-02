'use strict';
const {chromium,firefox,webkit}=require('playwright');

function launch() {
  const engine=process.env.RUBIK_SCULPT_ENGINE || 'chromium';
  const browser={chromium,firefox,webkit}[engine];
  if(!browser)throw Error('Motor de navegador desconocido: '+engine);
  return browser.launch(engine==='chromium'?{channel:'chrome'}:{});
}
module.exports={launch};
