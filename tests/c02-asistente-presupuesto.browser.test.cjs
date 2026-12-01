'use strict';
/* C-02 · G7 de Codex sobre f94dea14: en la ficha Presupuesto, el acceso del Asistente va en su propia fila al final, alineado
   a la derecha, y su zona pulsable coincide con el botón visible, a 1440 y a 390 px. Pulsar cerca de cualquiera de sus bordes
   abre el panel; ninguna casilla «Revisado» queda tapada. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const K=require('./ux07/kit.cjs');
const shots=process.env.C02_SHOTS||null;if(shots)fs.mkdirSync(shots,{recursive:true});
let env;test.before(async()=>{env=await K.start({authority:true});});test.after(async()=>{await env?.stop();});

for(const vp of [{width:1440,height:900},{width:390,height:844,isMobile:true,hasTouch:true}])
test(`C-02 · Asistente en Presupuesto ${vp.width}px: fila propia, a la derecha, zona pulsable = botón; «Revisado» accesible`,{timeout:120000},async()=>{
  const {width,height,...dev}=vp;const ctx=await env.browser.newContext({viewport:{width,height},...dev});const page=await ctx.newPage();const w=K.watch(page,env.base);
  try{
    await page.route('https://cdn.jsdelivr.net/**',r=>r.abort());await page.goto(env.base);await require('./editor-fixture.cjs')(page);
    await page.waitForFunction(()=>!!window.RubikAssistantUI&&!!window.FloorPlanBudgetUI);
    await page.evaluate(()=>FloorPlanBudgetUI.open());await page.waitForFunction(()=>!!document.querySelector('#budgetDialog > rubik-assistant-access'));
    const geo=await page.evaluate(()=>{const d=document.getElementById('budgetDialog'),a=d.querySelector(':scope > #assistantAccess');a.scrollIntoView({block:'center'});
      const r=a.getBoundingClientRect(),prev=a.previousElementSibling.getBoundingClientRect(),cs=getComputedStyle(d),inner=d.getBoundingClientRect().right-parseFloat(cs.paddingRight)-parseFloat(cs.borderRightWidth);
      return {last:d.lastElementChild===a,w:r.width,h:r.height,left:r.left,right:r.right,top:r.top,bottom:r.bottom,prevBottom:prev.bottom,inner};});
    assert.ok(geo.last,'el acceso es el último elemento del diálogo');
    assert.ok(geo.h>=36&&geo.h<=48,`alto del acceso = alto del botón (${geo.h})`);
    assert.ok(geo.w>=60&&geo.w<=200,`ancho del acceso = ancho del botón, no una fila entera (${geo.w})`);
    assert.ok(Math.abs(geo.right-geo.inner)<=2,`alineado a la derecha del contenido (${geo.right} vs ${geo.inner})`);
    assert.ok(geo.top>=geo.prevBottom-1,'en su propia fila, debajo del contenido');
    // La zona pulsable coincide con el botón: un toque junto a cada borde abre el panel.
    for(const x of [geo.left+4,geo.right-4]){
      await page.mouse.click(x,(geo.top+geo.bottom)/2);
      await page.waitForFunction(()=>document.getElementById('assistantHost').open&&!document.getElementById('assistantPanel').hidden,null,{timeout:5000});
      await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.getElementById('assistantHost').open);
      assert.ok(await page.evaluate(()=>document.getElementById('budgetDialog').open),'Escape cierra el panel, no el presupuesto');}
    // «Revisado»: cada casilla visible recibe su propio toque (nada encima).
    const blocked=await page.evaluate(()=>[...document.querySelectorAll('#budgetDialog input[type=checkbox]')].filter(c=>c.getClientRects().length).map(c=>{c.scrollIntoView({block:'center'});const r=c.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return hit===c||c.contains(hit)||hit?.closest?.('label')?.contains(c)?null:(hit?.id||hit?.tagName);}).filter(Boolean));
    assert.deepEqual(blocked,[],'ninguna casilla «Revisado» queda tapada');
    if(shots){await page.evaluate(()=>document.querySelector('#budgetDialog > #assistantAccess').scrollIntoView({block:'end'}));await page.screenshot({path:`${shots}/c02-asistente-presupuesto-${width}.png`});}
    assert.deepEqual(w.errors.filter(e=>!/module script.*MIME type/.test(e)),[]);
  }finally{await ctx.close();}
});
