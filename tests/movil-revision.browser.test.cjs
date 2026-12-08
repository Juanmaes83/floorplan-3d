'use strict';
/* Revisión móvil del propietario (08/12/2026, fotos de un teléfono real de 360 px de ancho).
   - Diseñar: la fila de herramientas es UNA sola línea (2D y 3D); el lienzo conserva al menos el 60 % de la pantalla;
     el paso de la guía viaja como insignia «n/m» del botón de tareas; 2D/3D conservan su nombre accesible.
   - Escena 3D: «Navegación» abierta es una hoja inferior (deja ver la maqueta arriba) que se cierra con un toque;
     con Construir abierto, ni etiquetas ni chips de la maqueta se pintan encima del panel.
   - Entregar: la barra «Descargar archivo para el cliente» llega al borde inferior (no asoman fichas por debajo) y la
     miniatura de P5 es la lámina, sin texto recortado de la pantalla.
   - Evolución (demo): cabecera compacta, reproductor mínimo (« ▶ » y semana; línea de tiempo debajo; sin ‹ › ⏮ ⏭ ni
     velocidad, que repetían funciones) y el calendario (Gantt) a la vista sin desplazar la página; «SEM nn» legibles y el cursor del día siempre dentro de la vista del calendario.
   Segunda ronda (mismo día): «Proyectos locales» con «← Volver» fijo en su cabecera (una sola salida); Blueprint 3D y
   Despiece 3D con el lienzo primero (acciones en una fila, dock en filas deslizables, leyenda en tira); «Dibujo vivo» con
   una tarjeta compacta y estable y las paradas por estancia primero; el recorrido deja libre el centro de la vista.
   Ningún texto chino visible. Capturas opcionales: MOVIL_SHOTS=<dir>. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const K=require('./ux07/kit.cjs');
const shots=process.env.MOVIL_SHOTS||null;if(shots)fs.mkdirSync(shots,{recursive:true});
const CJK=/[㐀-鿿豈-﫿]/;
let env;test.before(async()=>{env=await K.start({authority:true});});test.after(async()=>{await env?.stop();});
async function page(viewport){
  const ctx=await env.browser.newContext({viewport,isMobile:true,hasTouch:true});const p=await ctx.newPage();p.setDefaultTimeout(60000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://cdn.jsdelivr.net/**',async r=>{if(!process.env.THREE_LOCAL_DIR)return r.abort();try{await r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:await require('./helpers/three-module.cjs')(r.request().url(),()=>Promise.reject(Error('no cdn')))});}catch{await r.abort();}});
  return {ctx,p,errors};
}
const shot=async(p,name)=>{if(shots)await p.screenshot({path:path.join(shots,name)});};
async function editor(viewport){
  const o=await page(viewport);await o.p.goto(env.base);await o.p.locator('#welcomeExample').tap();
  await o.p.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');await o.p.waitForTimeout(600);return o;}
// Fila de herramientas: todos sus controles visibles en la misma línea; altura de la fila y fracción del lienzo.
const toolbar=p=>p.evaluate(()=>{const r2=document.querySelector('.perla-r2'),vis=[...r2.children].filter(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden'&&n.getBoundingClientRect().width>2);
  const tops=vis.map(n=>Math.round(n.getBoundingClientRect().top+n.getBoundingClientRect().height/2));
  return {ids:vis.map(n=>n.id||n.className),spread:Math.max(...tops)-Math.min(...tops),h:Math.round(r2.getBoundingClientRect().height),
    stage:document.getElementById('stage').getBoundingClientRect().height/innerHeight,step:document.getElementById('perlaTasks')?.dataset.step||'',
    hscroll:document.documentElement.scrollWidth-innerWidth>1,cjk:/[㐀-鿿]/.test(document.body.innerText)};});

for(const vp of [{width:360,height:740},{width:390,height:844}])
test(`Diseñar ${vp.width}×${vp.height}: una sola fila de herramientas en 2D y 3D, lienzo ≥ 60 %`,{timeout:240000},async()=>{
  const {ctx,p,errors}=await editor(vp);
  try{
    for(const view of ['2d','3d']){
      if(view==='3d'){await p.locator('#viewSeg button[data-view="3d"]').tap();await p.waitForFunction(()=>window.FloorPlanApp?.viewMode==='3d'&&!document.body.classList.contains('busy'),null,{timeout:90000});await p.waitForTimeout(800);}
      const t=await toolbar(p);
      assert.ok(t.spread<=4,`${view}: todos los controles en una línea (${t.spread} px) ${t.ids.join(',')}`);
      assert.ok(t.h<=54,`${view}: la fila mide ${t.h} px`);assert.ok(t.stage>=.6,`${view}: lienzo ${Math.round(t.stage*100)} %`);
      assert.match(t.step,/^\d+\/\d+$/,'la insignia del botón de tareas lleva el paso de la guía');
      assert.equal(t.hscroll,false);assert.equal(t.cjk,false);
      await shot(p,`disenar-${view}-${vp.width}x${vp.height}.png`);
    }
    // 2D / 3D: rótulo corto, mismo nombre accesible.
    assert.equal(await p.getByRole('button',{name:'Escena 3D',exact:true}).count(),1);assert.equal(await p.getByRole('button',{name:'Plano 2D',exact:true}).count(),1);
    // Navegación: hoja inferior, la maqueta sigue visible arriba; un toque en su cabecera la cierra.
    await p.locator('#nav3dToggle').tap();await p.waitForFunction(()=>document.getElementById('nav3d').classList.contains('open'));await p.waitForTimeout(300);
    const sheet=await p.evaluate(()=>{const s=document.getElementById('nav3d').getBoundingClientRect(),v=document.getElementById('view3d').getBoundingClientRect(),t=document.getElementById('territoryLayers');
      return {top:(s.top-v.top)/v.height,bottom:v.bottom-s.bottom,terr:t?getComputedStyle(t).visibility:'hidden'};});
    assert.ok(sheet.top>=.4,`la hoja empieza en la mitad inferior (${sheet.top.toFixed(2)})`);assert.ok(sheet.bottom>=0&&sheet.bottom<=24);assert.equal(sheet.terr,'hidden');
    await shot(p,`navegacion-${vp.width}x${vp.height}.png`);
    await p.locator('#nav3dToggle').tap();await p.waitForFunction(()=>!document.getElementById('nav3d').classList.contains('open'));
    // Construir con la escena 3D: el panel queda por encima; ninguna etiqueta ni chip de la maqueta se pinta sobre él.
    await p.locator('#mobileDock button:has-text("Construir")').tap();await p.locator('#palette3dNote').waitFor({state:'visible'});await p.waitForTimeout(400);
    const over=await p.evaluate(()=>{const a=document.querySelector('aside.lib.open').getBoundingClientRect(),hits=[];
      for(let x=a.left+8;x<a.right-8;x+=24)for(let y=a.top+8;y<a.bottom-8;y+=24){const e=document.elementFromPoint(x,y);if(e&&!e.closest('aside.lib')&&!e.closest('#mobileDock'))hits.push((e.id||e.className||e.tagName)+'');}
      return [...new Set(hits)];});
    assert.deepEqual(over,[],'nada de la maqueta encima del panel Construir');
    await shot(p,`construir-3d-${vp.width}x${vp.height}.png`);
    assert.deepEqual(errors,[]);
  }finally{await ctx.close();}
});

test('Entregar 360×740: la barra de descarga llega al borde y la miniatura de P5 es la lámina',{timeout:180000},async()=>{
  const {ctx,p,errors}=await editor({width:360,height:740});
  try{
    await p.evaluate(()=>FloorPlanProfessionalUI.open('deliver'));await p.waitForSelector('#professionalWorkspace [data-entrega-code="P5"]',{state:'attached'});
    // Cabecera del área: «Proyecto ▾» completo (el menú no se corta) y el asistente como icono con su nombre accesible.
    const hd=await p.evaluate(()=>{const g=s=>document.querySelector(s)?.getBoundingClientRect();const m=g('#perlaProjectMenu'),l=g('.perla-left'),b=g('#projectsBtn'),a=document.querySelector('.perla-assistant-slot #assistantOpen');
      return {menuIn:!!m&&m.right<=l.right+0.5&&m.width>20,btn:Math.round(b.width),aW:a?Math.round(a.getBoundingClientRect().width):0,aName:a?.textContent.trim()||''};});
    assert.ok(hd.menuIn&&hd.btn>=60,`«Proyecto ▾» cabe en la cabecera (${JSON.stringify(hd)})`);assert.ok(hd.aW>0&&hd.aW<=40&&/Asistente/.test(hd.aName),'asistente como icono accesible');
    await p.evaluate(()=>{document.getElementById('professionalWorkspace').scrollTop=900;});await p.waitForTimeout(500);
    const d=await p.evaluate(()=>{const w=document.getElementById('professionalWorkspace').getBoundingClientRect(),k=document.querySelector('#professionalWorkspace .professional-dock').getBoundingClientRect();return {gap:Math.round(w.bottom-k.bottom)};});
    assert.ok(Math.abs(d.gap)<=1,`sin franja bajo la barra de descarga (${d.gap} px)`);
    const card=p.locator('#professionalWorkspace [data-entrega-code="P5"]');await card.scrollIntoViewIfNeeded();
    const img=await card.locator('.thumb img').evaluate(async i=>{await i.decode().catch(()=>{});return {src:i.getAttribute('src')||i.src,w:i.naturalWidth,h:i.naturalHeight};});
    assert.match(img.src,/p5-material-board\.jpg$/);
    const file=path.join(K.ROOT,'assets/delivery/perla/p5-material-board.jpg'),buf=fs.readFileSync(file);
    // JPEG SOF0/SOF2: la lámina recortada mide 987×571 (antes 1023×657 con una línea de pantalla cortada encima).
    let i=2,size=null;while(i<buf.length){if(buf[i]!==0xFF){i++;continue;}const m=buf[i+1];if(m===0xC0||m===0xC2){size={h:buf.readUInt16BE(i+5),w:buf.readUInt16BE(i+7)};break;}i+=2+buf.readUInt16BE(i+2);}
    assert.deepEqual(size,{w:987,h:571});
    await shot(p,'entregar-p5-360x740.png');
    assert.equal(CJK.test(await p.evaluate(()=>document.body.innerText)),false);assert.deepEqual(errors,[]);
  }finally{await ctx.close();}
});

for(const vp of [{width:360,height:640},{width:390,height:844}])
test(`Evolución (demo) ${vp.width}×${vp.height}: visor, reproductor y calendario a la vez, sin desplazar la página`,{timeout:180000},async()=>{
  const {ctx,p,errors}=await page(vp);
  try{
    await p.goto(env.base+'evolucion/?demo=obra');await p.waitForFunction(()=>window.__ft3dFidelity&&document.querySelector('#gantt [data-role=cursor]'),null,{timeout:90000});
    await p.evaluate(()=>{const o=document.getElementById('introOverlay');if(o)o.hidden=true;});
    for(const date of ['2027-03-29','2027-06-10','2027-10-12']){
      await p.evaluate(d=>{window.__ft3dFidelity.setDate(d);},date);await p.waitForTimeout(500);
      const m=await p.evaluate(()=>{const R=s=>document.querySelector(s).getBoundingClientRect(),H=innerHeight,W=innerWidth;
        const vis=n=>n.getClientRects().length>0,tb=[...document.querySelectorAll('#panel-evolucion .transport>button')].filter(vis).map(b=>b.getBoundingClientRect());
        const g=R('#ganttWrap'),c=document.querySelector('#gantt [data-role=cursor]').getBoundingClientRect();
        const wk=[...document.querySelectorAll('#ganttWrap .ghead .wk')].filter(w=>{const r=w.getBoundingClientRect();return r.right>g.left+130&&r.left<g.right;});
        return {scrollY,hscroll:document.documentElement.scrollWidth-W>1,top:Math.round(R('.topbar').height),stage:Math.round(R('#stage').height),transport:Math.round(R('#panel-evolucion .transport').height),
          ganttTop:Math.round(g.top),H,rows:[...document.querySelectorAll('#gantt .row')].filter(r=>r.getBoundingClientRect().bottom<=H).length,
          buttonsRow:Math.max(...tb.map(r=>r.top))-Math.min(...tb.map(r=>r.top)),visibleButtons:[...document.querySelectorAll('#panel-evolucion .transport>button')].filter(vis).map(b=>b.id),speed:vis(document.querySelector('#panel-evolucion .transport>.speed')),weekSel:vis(document.getElementById('weekSel')),buttonsIn:tb.every(r=>r.left>=0&&r.right<=W&&r.width>=30&&r.height>=32),
          wkCut:wk.filter(w=>getComputedStyle(w).overflowX!=='visible'&&w.scrollWidth>w.clientWidth+1).map(w=>w.textContent),wkText:wk.map(w=>w.textContent).slice(0,3),
          cursorIn:c.left>=g.left+120&&c.right<=g.right,cjk:/[㐀-鿿]/.test(document.body.innerText)};});
      assert.equal(m.scrollY,0);assert.equal(m.hscroll,false);assert.equal(m.cjk,false);
      assert.ok(m.top<=84,`cabecera de la demo ${m.top} px`);assert.ok(m.stage>=260,`visor ${m.stage} px`);assert.ok(m.transport<=72,`reproductor ${m.transport} px`);
      // Reproductor mínimo: sin controles repetidos ni velocidad en el teléfono (decisión del propietario).
      assert.deepEqual(m.visibleButtons,['wback','play','wfwd']);assert.equal(m.speed,false);assert.equal(m.weekSel,true);
      assert.ok(m.buttonsRow<=2&&m.buttonsIn,'los botones en una fila, enteros y tocables');
      assert.ok(m.ganttTop<=m.H-150,`el calendario empieza a ${m.ganttTop} px de ${m.H}`);assert.ok(m.rows>=5,`${m.rows} partidas visibles sin desplazar`);
      assert.deepEqual(m.wkCut,[],'«SEM nn» enteros');assert.ok(m.wkText.every(t=>/^SEM \d{2}$/.test(t)),m.wkText.join('|'));
      assert.ok(m.cursorIn,`${date}: el cursor del día está dentro de la vista del calendario`);
    }
    await shot(p,`evolucion-${vp.width}x${vp.height}.png`);
    assert.deepEqual(errors,[]);
  }finally{await ctx.close();}
});

// ── Segunda ronda de fotos (08/12/2026): Proyectos locales, Blueprint/Despiece, Dibujo vivo y recorrido. ──
const hits=(p,sel)=>p.evaluate(s=>{const e=document.querySelector(s);if(!e||!e.getClientRects().length)return false;const r=e.getBoundingClientRect();const h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!h&&(h===e||e.contains(h));},sel);

test('Proyectos locales 360×740: «← Volver» fijo en la cabecera, una sola salida; cabecera del editor sin solapes',{timeout:180000},async()=>{
  const {ctx,p,errors}=await editor({width:360,height:740});
  try{
    // Cabecera: el grupo «Proyecto ▾» no invade la lupa y el ✓ duplicado no se pinta (la barra inferior ya lo dice).
    const head=await p.evaluate(()=>{const g=s=>document.querySelector(s).getBoundingClientRect();const w=g('.perla-left .perla-projwrap'),m=g('#perlaProjectMenu'),u=g('.perla-utils'),l=g('.perla-left');
      return {wrapRight:Math.round(w.right),menuRight:Math.round(m.right),leftRight:Math.round(l.right),utilsLeft:Math.round(u.left),saved:!!document.getElementById('perlaSaved')?.getClientRects().length,status:document.getElementById('persistenceStatus')?.textContent.trim()};});
    assert.ok(head.menuRight<=head.leftRight&&head.wrapRight<=head.utilsLeft,`el menú ▾ cabe y no pisa la lupa (${JSON.stringify(head)})`);
    assert.equal(head.saved,false,'el ✓ de guardado no se repite en la cabecera del teléfono');assert.match(head.status,/Guardado/);
    await p.locator('#projectsBtn').tap();await p.locator('#projectsDialog[open]').waitFor();
    const exits=await p.evaluate(()=>[...document.querySelectorAll('#projectsDialog button')].filter(b=>b.getClientRects().length&&/^(Cerrar|Volver)$/.test(b.textContent.trim())).map(b=>b.id));
    assert.deepEqual(exits,['projectClose'],'una sola salida');
    assert.equal(await p.evaluate(()=>!!document.querySelector('#projectsDialog>.dlg-head>#projectClose')),true,'la salida vive en la cabecera');
    await p.evaluate(()=>{document.getElementById('projectsDialog').scrollTop=1e5;});await p.waitForTimeout(200);
    const pos=await p.evaluate(()=>{const d=document.getElementById('projectsDialog').getBoundingClientRect(),b=document.getElementById('projectClose').getBoundingClientRect();return {dTop:d.top,bTop:b.top,bBottom:b.bottom,scrolled:document.getElementById('projectsDialog').scrollTop>0};});
    assert.ok(pos.scrolled&&pos.bTop>=pos.dTop-1&&pos.bBottom<=pos.dTop+64,`«Volver» sigue arriba al desplazar (${JSON.stringify(pos)})`);
    assert.equal(await hits(p,'#projectClose'),true,'«Volver» se puede tocar');
    await shot(p,'proyectos-360x740.png');
    await p.locator('#projectClose').tap();await p.locator('#projectsDialog:not([open])').waitFor({state:'attached'});
    await p.locator('#projectsBtn').tap();await p.locator('#projectsDialog[open]').waitFor();await p.keyboard.press('Escape');await p.locator('#projectsDialog:not([open])').waitFor({state:'attached'});
    assert.equal(CJK.test(await p.evaluate(()=>document.body.innerText)),false);assert.deepEqual(errors,[]);
  }finally{await ctx.close();}
});

for(const [demo,label] of [['blueprint','Blueprint 3D'],['despiece','Despiece 3D']])
test(`${label} (demo) 360×740: el lienzo primero, acciones en una fila, sin «Volver al inicio» duplicado`,{timeout:240000},async()=>{
  const {ctx,p,errors}=await page({width:360,height:740});
  try{
    await p.goto(env.base+'bpdp/?demo='+demo);await p.waitForFunction(()=>!!(window.BPDP?.app&&document.getElementById('bpdpDemoAction')),null,{timeout:180000});await p.waitForTimeout(800);
    const g=await p.evaluate(()=>{const t=document.querySelector('.top').getBoundingClientRect(),d=document.querySelector('.dock').getBoundingClientRect(),acts=[...document.querySelectorAll('.top .acts>.btn')].map(b=>b.getBoundingClientRect().top),lg=document.querySelector('.legend');
      return {free:(d.top-t.bottom)/innerHeight,spread:Math.max(...acts)-Math.min(...acts),n:acts.length,home:!!document.getElementById('bpdpDemoHome').getClientRects().length,back:[...document.querySelectorAll('.top .acts>.btn')].sort((x,y)=>x.getBoundingClientRect().left-y.getBoundingClientRect().left)[0].dataset.a,legend:lg?lg.getBoundingClientRect().height:0,hscroll:document.documentElement.scrollWidth>innerWidth+1,ident:document.querySelector('.demo-tag').innerText};});
    assert.ok(g.free>=0.55,`lienzo libre ≥ 55 % (${(g.free*100).toFixed(0)} %)`);
    assert.ok(g.n>=5&&g.spread<=1,`acciones en una sola fila (${g.n}, ${g.spread} px)`);assert.equal(g.back,'back','«← Volver» encabeza la fila');
    assert.equal(g.home,false,'«Volver al inicio» no repite a «Volver»');assert.ok(g.legend<=48,`leyenda en una tira (${g.legend} px)`);
    assert.equal(g.hscroll,false);assert.match(g.ident,/Demostración/);
    assert.equal(await hits(p,'#bpdpDemoAction'),true,'la acción de la demostración se puede tocar');
    await shot(p,`${demo}-360x740.png`);assert.deepEqual(errors,[]);
  }finally{await ctx.close();}
});

for(const [demo,label] of [['blueprint','Blueprint 3D'],['despiece','Despiece 3D']])
test(`${label} (demo) 844×390 horizontal: barra en una fila, demostración en una línea, todo dentro de la ventana`,{timeout:240000},async()=>{
  const {ctx,p,errors}=await page({width:844,height:390});
  try{
    await p.goto(env.base+'bpdp/?demo='+demo);await p.waitForFunction(()=>!!(window.BPDP?.app&&document.getElementById('bpdpDemoAction')),null,{timeout:180000});await p.waitForTimeout(800);
    const g=await p.evaluate(()=>{const t=document.querySelector('.top').getBoundingClientRect(),d=document.querySelector('.dock').getBoundingClientRect();
      const btns=[...document.querySelectorAll('.top .btn,.demo-bar .btn')].filter(b=>b.getClientRects().length).map(b=>{const r=b.getBoundingClientRect();return {id:b.id||b.dataset.a,l:r.left,r:r.right,t:r.top,h:r.height};});
      const acts=btns.filter(b=>!/^bpdpDemo/.test(b.id)),bar=btns.filter(b=>/^bpdpDemo/.test(b.id));
      return {topH:t.bottom,free:(d.top-t.bottom)/innerHeight,out:btns.filter(b=>b.l<-1||b.r>innerWidth+1).map(b=>b.id),minH:Math.min(...btns.map(b=>b.h)),
        actsSpread:Math.max(...acts.map(b=>b.t))-Math.min(...acts.map(b=>b.t)),barSpread:Math.max(...bar.map(b=>b.t))-Math.min(...bar.map(b=>b.t)),
        home:!!document.getElementById('bpdpDemoHome').getClientRects().length,hscroll:document.documentElement.scrollWidth>innerWidth+1,
        ident:document.querySelector('.demo-tag').textContent,badge:document.querySelector('.top .badge').textContent,badgeCut:(e=>e.scrollWidth>e.clientWidth+1)(document.querySelector('.top .badge'))};});
    assert.deepEqual(g.out,[],'ningún botón fuera de la ventana');
    assert.ok(g.actsSpread<=1,`acciones de la barra en una fila (${g.actsSpread} px)`);assert.ok(g.barSpread<=1,`demostración en una línea (${g.barSpread} px)`);
    assert.ok(g.topH<=100,`barra superior ≤ 100 px de 390 (${Math.round(g.topH)} px)`);assert.ok(g.free>=0.45,`lienzo libre ≥ 45 % (${(g.free*100).toFixed(0)} %)`);
    assert.ok(g.minH>=34,`controles de ≥ 34 px (${g.minH})`);assert.equal(g.home,false,'«Volver al inicio» no repite a «Volver»');
    assert.match(g.ident,/^Demostración · .+/,'el rótulo conserva su texto completo');assert.match(g.badge,/SINTÉTICA|DATOS REALES/);assert.equal(g.badgeCut,false,'el sello no se recorta');
    assert.equal(g.hscroll,false);
    assert.equal(await hits(p,'#bpdpDemoAction'),true,'la acción de la demostración se puede tocar');
    if(demo==='despiece')assert.equal(await hits(p,'#bpdpDemoScene'),true,'el cambio de escena se puede tocar');
    assert.equal(CJK.test(await p.evaluate(()=>document.body.innerText)),false);
    await shot(p,`${demo}-844x390.png`);assert.deepEqual(errors,[]);
  }finally{await ctx.close();}
});

test('Dibujo vivo (demo) 360×740: tarjeta compacta y estable; en pausa, las estancias primero',{timeout:300000},async()=>{
  const {ctx,p,errors}=await page({width:360,height:740});
  try{
    await p.goto(env.base+'?demo=dibujo-vivo');await p.locator('#homeDemoStart').waitFor({timeout:180000});await p.locator('#homeDemoStart').tap();
    // Sin depender del reloj: en CI (SwiftShader) el hilo principal va tan cargado que la historia puede terminar
    // mientras se mide. Se pausa nada más empezar, se mide la pausa y luego, desde el principio, la reproducción
    // se mide en el mismo instante en que vuelve a estar en marcha.
    await p.locator('#presentationOverlay[data-story="playing"]').waitFor({timeout:180000});
    await p.locator('#presentationStoryPlay').tap();await p.locator('#presentationOverlay[data-story="paused"]').waitFor();await p.waitForTimeout(600);
    const GEO=()=>{const r=s=>{const b=document.querySelector(s).getBoundingClientRect();return [b.left,b.top,b.width,b.height].map(Math.round);};
      return {state:document.getElementById('presentationOverlay').dataset.story,card:r('#presentationOverlay .presentation-card'),play:r('#presentationStoryPlay'),slider:r('#presentationStorySlider'),cap:r('#presentationStoryCaption'),close:r('#presentationClose'),video:r('#presentationVideo'),title:r('#presentationOverlay .presentation-card h2'),H:innerHeight};};
    const b=await p.evaluate(GEO);assert.equal(b.state,'paused');
    const order=await p.evaluate(()=>{const s=document.querySelector('.presentation-stops').getBoundingClientRect(),n=document.querySelector('.presentation-nav').getBoundingClientRect();return {stops:s.top,nav:n.top,stopsVisible:s.height>20};});
    assert.ok(order.stopsVisible&&order.stops<order.nav,'las paradas por estancia van antes que «Anterior / Siguiente»');
    await shot(p,'dibujo-vivo-360x740-pausa.png');
    assert.equal(CJK.test(await p.evaluate(()=>document.body.innerText)),false);
    await p.evaluate(()=>{const s=document.querySelector('#presentationStorySlider');s.value='0';s.dispatchEvent(new Event('input',{bubbles:true}));});
    await p.locator('#presentationStoryPlay').tap();
    const a=await (await p.waitForFunction(`(()=>{const g=(${GEO})();return g.state==='playing'&&g;})()`,null,{timeout:60000})).jsonValue();
    assert.ok(a.card[3]<=a.H*0.45+1,`tarjeta ≤ 45 % de la pantalla (${a.card[3]} de ${a.H})`);
    const mid=x=>x[1]+x[3]/2;assert.ok(Math.abs(mid(a.close)-mid(a.video))<=2&&Math.abs(mid(a.title)-mid(a.close))<=6,'título, vídeo y ✕ en una sola fila');
    assert.ok(a.close[2]>=44&&a.close[3]>=44&&a.video[3]>=44,'objetivos táctiles de 44 px');
    for(const k of ['card','play','slider','cap'])assert.deepEqual(b[k],a[k],`${k} no se mueve entre reproducir y pausar`);
    assert.equal(await p.locator('#presentationClose').evaluate(b=>b.textContent.trim()),'Volver a editar','el nombre accesible no cambia');
    assert.deepEqual(errors,[]);
  }finally{await ctx.close();}
});

test('Recorrido 390×844: el centro de la vista queda libre para mirar; sin «Capas de contexto» mientras se camina',{timeout:240000},async()=>{
  const {ctx,p,errors}=await editor({width:390,height:844});
  try{
    await p.locator('#viewSeg button[data-view="3d"]').tap();await p.waitForFunction(()=>window.FloorPlanApp?.viewMode==='3d'&&!document.body.classList.contains('busy'),null,{timeout:90000});await p.waitForTimeout(800);
    await p.locator('[data-mode="walk"]').first().tap();await p.locator('#walkOverlay').tap();await p.waitForFunction(()=>document.body.classList.contains('perla-walking'));await p.waitForTimeout(600);
    const r=await p.evaluate(()=>{const c=document.querySelector('#view3d canvas').getBoundingClientRect();const free=[];for(const fx of [.3,.5,.7])for(const fy of [.4,.5])free.push(document.elementFromPoint(c.left+c.width*fx,c.top+c.height*fy)?.tagName);
      const t=document.getElementById('territoryLayers');return {free,territory:!!t&&t.getClientRects().length>0&&getComputedStyle(t).visibility!=='hidden'};});
    assert.deepEqual([...new Set(r.free)],['CANVAS'],`centro libre para arrastrar (${r.free})`);assert.equal(r.territory,false);
    await shot(p,'recorrido-390x844.png');assert.deepEqual(errors,[]);
  }finally{await ctx.close();}
});

test('Dibujo vivo (demo) 360×740: elegir estancias y ambientación antes de ver la historia',{timeout:300000},async()=>{
  const {ctx,p,errors}=await page({width:360,height:740});
  try{
    await p.goto(env.base+'?demo=dibujo-vivo');await p.locator('#homeDemoRooms').waitFor({timeout:180000});await p.locator('#homeDemoRooms').tap();
    const chips=await p.$$eval('#homeDemoRoomList .btn',bs=>bs.map(b=>({id:b.dataset.room,name:b.textContent.trim(),pressed:b.getAttribute('aria-pressed')})));
    assert.ok(chips.length>=10&&chips.every(c=>c.pressed==='false'&&c.name),'todas las estancias del ejemplo, sin elegir');
    assert.equal(await p.locator('#homeDemoRoomsGo').isDisabled(),true,'sin estancias no se puede empezar');
    for(const n of ['Cocina','Salón']){const b=p.locator('#homeDemoRoomList .btn',{hasText:n}).first();await b.tap();assert.equal(await b.getAttribute('aria-pressed'),'true');}
    await p.locator('#homeDemoAmbience').tap();assert.equal(await p.locator('#homeDemoRoomsGo').isDisabled(),false);
    assert.equal(await p.evaluate(()=>{const c=document.getElementById('homeDemoCard').getBoundingClientRect();return c.top>=0&&c.bottom<=innerHeight&&document.documentElement.scrollWidth<=innerWidth+1;}),true,'la tarjeta cabe');
    await shot(p,'dibujo-vivo-360x740-estancias.png');
    await p.locator('#homeDemoRoomsGo').tap();
    await p.waitForFunction(()=>window.FloorPlanPresentation?.story?.kind==='living-drawing',null,{timeout:180000});
    const r=await p.evaluate(()=>({stops:[...document.querySelectorAll('.presentation-stops .btn')].map(b=>b.textContent.trim()),amb:document.getElementById('presentationLivingAmbience')?.checked}));
    assert.deepEqual(r.stops,['Vista general','Cocina','Salón'],'la historia recorre las estancias elegidas');assert.equal(r.amb,true,'con la ambientación elegida');
    await p.waitForFunction(()=>/Ambientación sugerida/.test(document.getElementById('presentationStoryCaption').textContent),null,{timeout:60000});
    assert.equal(await p.evaluate(()=>{const c=document.getElementById('presentationStoryCaption');return c.scrollHeight<=c.clientHeight+1;}),true,'la aclaración de la ambientación se lee entera');
    assert.equal(CJK.test(await p.evaluate(()=>document.body.innerText)),false);assert.deepEqual(errors,[]);
  }finally{await ctx.close();}
});

// ── #48 · Elegir una estancia en Blueprint 3D y Despiece 3D (Capas › Estancia), sobre la vivienda de ejemplo. ──
for(const [demo,label,q] of [['blueprint','Blueprint 3D',''],['despiece','Despiece 3D','&escena=rubik-real']])
test(`${label} (demo) 360×740: elegir una estancia la aísla y la encuadra; «Toda la vivienda» lo deshace`,{timeout:240000},async()=>{
  const {ctx,p,errors}=await page({width:360,height:740});
  try{
    await p.goto(env.base+'bpdp/?demo='+demo+q);await p.waitForFunction(()=>!!(window.BPDP?.app&&document.getElementById('bpdpDemoAction')),null,{timeout:180000});await p.waitForTimeout(600);
    await p.locator('.top [data-a="layers"]').tap();await p.locator('.drawer [data-room]').first().waitFor();
    const names=await p.locator('.drawer [data-room]').allTextContents();
    assert.equal(names[0],'Toda la vivienda');assert.ok(names.length>=10,names.join('|'));assert.ok(names.every(n=>n&&!CJK.test(n)),'nombres visibles sin chino');
    const kitchen=p.locator('.drawer [data-room]',{hasText:/^Cocina$/});await kitchen.scrollIntoViewIfNeeded();await kitchen.tap();
    const r=await p.evaluate(()=>{const A=window.BPDP.app,S=window.BPDP.studio,id=A.state.room,iso=S.state.isolate,keys=A.roomKeys(id),M=S.model,cv=S.canvas.getBoundingClientRect();
      let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const k of keys){const c=M.byKey.get(k);for(const cx of [c.bounds.min[0],c.bounds.max[0]])for(const cy of [c.bounds.min[1],c.bounds.max[1]])for(const cz of [c.bounds.min[2],c.bounds.max[2]]){const s=S.project([cx,cy,cz]);x0=Math.min(x0,s.x);x1=Math.max(x1,s.x);y0=Math.min(y0,s.y);y1=Math.max(y1,s.y);}}
      return {id,type:iso?.type,size:iso?.keys?.size,keys:keys.length,pressed:document.querySelector('.drawer [data-room][aria-pressed="true"]')?.textContent,caption:document.querySelector('.caption').textContent,fill:Math.max((x1-x0)/cv.width,(y1-y0)/cv.height),inside:x0>=-2&&y0>=-2&&x1<=cv.width+2&&y1<=cv.height+2};});
    assert.ok(r.id,'estancia elegida');assert.equal(r.type,'keys');assert.equal(r.size,r.keys);assert.ok(r.keys>=5&&r.keys<40,`piezas de la cocina (${r.keys})`);
    assert.equal(r.pressed,'Cocina');assert.match(r.caption,/^Estancia: Cocina/);
    await p.locator('.top [data-a="layers"]').tap();await p.waitForTimeout(900);
    const f=await p.evaluate(()=>{const A=window.BPDP.app,S=window.BPDP.studio,keys=A.roomKeys(A.state.room),M=S.model,cv=S.canvas.getBoundingClientRect();let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
      for(const k of keys){const c=M.byKey.get(k);for(const cx of [c.bounds.min[0],c.bounds.max[0]])for(const cy of [c.bounds.min[1],c.bounds.max[1]])for(const cz of [c.bounds.min[2],c.bounds.max[2]]){const s=S.project([cx,cy,cz]);x0=Math.min(x0,s.x);x1=Math.max(x1,s.x);y0=Math.min(y0,s.y);y1=Math.max(y1,s.y);}}
      return {fill:Math.max((x1-x0)/cv.width,(y1-y0)/cv.height)};});
    assert.ok(f.fill>=0.4,`la estancia llena el lienzo (${(f.fill*100).toFixed(0)} %)`);
    await shot(p,`${demo}-estancia-360x740.png`);
    await p.locator('.top [data-a="layers"]').tap();const all=p.locator('.drawer [data-room=""]');await all.scrollIntoViewIfNeeded();await all.tap();
    assert.deepEqual(await p.evaluate(()=>[window.BPDP.app.state.room,window.BPDP.studio.state.isolate,document.querySelector('.caption').textContent]),[null,null,'']);
    assert.equal(CJK.test(await p.evaluate(()=>document.body.innerText)),false);assert.deepEqual(errors,[]);
  }finally{await ctx.close();}
});
