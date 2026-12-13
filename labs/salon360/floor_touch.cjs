'use strict';
// Experimental single-touch activation for the local framing prototype only.
module.exports=function floorTouch(button,activate){
  let start,handled;
  button.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch')return;
    handled=null;
    start=e.isPrimary?e:null;
  });
  const moved=e=>Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>9;
  button.addEventListener('pointermove',e=>{
    if(start?.pointerId===e.pointerId && moved(e))start=null;
  });
  button.addEventListener('pointercancel',()=>{start=null});
  button.addEventListener('pointerup',e=>{
    if(e.pointerType!=='touch')return;
    const valid=start?.pointerId===e.pointerId && !moved(e) &&
      button.contains(document.elementFromPoint(e.clientX,e.clientY));
    start=null;
    handled=e.pointerId;
    if(valid && !button.disabled)activate();
  });
  button.addEventListener('click',e=>{
    // Preserve keyboard, mouse and assistive activation.
    if(e.pointerType==='touch' && e.pointerId===handled)return;
    activate();
  });
};
