'use strict';
// Panel de Presentación 3D: cabecera (Volver a editar, Capas, Vídeo, Más) y barra inferior (‹, selector, ›, Preparar esta
// vista). La lista de vistas y las acciones de «Más» viven en menús plegados; estas ayudas abren el menú que contiene un
// control, como haría el profesional, antes de pulsarlo. Lo que no está en un menú se pulsa tal cual.
async function reveal(page,target){
  const loc=typeof target==='string'?page.locator(target).first():target;
  const where=await loc.evaluate(e=>e.closest('#presentationStopMenu')?'stops':e.closest('#presentationCardBody')?'more':'');
  const open=async()=>{
    if(where==='stops'&&await page.locator('#presentationStopMenu').isHidden())await page.locator('#presentationStopPicker').click();
    if(where==='more'&&await page.locator('#presentationCardBody').isHidden())await page.locator('#presentationMoreBtn').click();};
  await open();
  // Un reencuadre tardío (fin de una historia en un renderizador lento) puede cerrar el menú recién abierto: se
  // reabre una vez, como haría el profesional, y queda anotado en la salida de la prueba.
  if(where&&!await loc.waitFor({state:'visible',timeout:5000}).then(()=>true,()=>false)){
    console.log(`# presentation-panel: menu «${where}» closed right after opening; reopened`);await open();}
  return loc;
}
async function click(page,target,options){const loc=await reveal(page,target);await loc.click(options);}
async function tap(page,target){const loc=await reveal(page,target);await loc.tap();}
// Vista n.º i de la lista (0 = la primera), desde el selector de la barra inferior.
const stop=(page,i)=>click(page,page.locator('.presentation-stops button').nth(i));
// Cierra «Más» o la lista si están abiertos (Escape, como el teclado del profesional).
async function closeMenus(page){if(await page.locator('#presentationOverlay[data-menu="more"],#presentationOverlay[data-menu="stops"]').count())await page.keyboard.press('Escape');}
module.exports={reveal,click,tap,stop,closeMenus};
