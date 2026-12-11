'use strict';
/* Blueprint 3D y Despiece 3D · elegir una estancia y volver a «Proyecto completo» (relevo móvil, 08/12/2026).
   - El selector «Mostrar» ofrece «Proyecto completo» y las estancias de la planta que se ve, con nombres visibles (nunca chino).
   - Al elegir Cocina solo se ven sus piezas (suelo, techo, muros de su contorno, sus huecos, luminaria y muebles); las
     capas, la leyenda, los rótulos de Espacios y las cotas de Medición son de la Cocina; la lámina lleva «Alcance: Cocina».
   - «Volver» (o Escape) desde una estancia vuelve a «Proyecto completo» con todas las piezas; el siguiente «Volver» sale.
   - Desde Entregar (proyecto abierto en RUBIK) la estancia no cambia el proyecto y la vuelta deja el foco en la tarjeta.
   - Escritorio 1440×900 (ratón y teclado) y móvil 390×844 → giro a 844×390 (toque), sin desbordes ni texto chino.
   Capturas opcionales: BPDP_ESTANCIA_SHOTS=<dir>. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const K=require('./ux07/kit.cjs'),three=require('./helpers/three-module.cjs'),M=require('../bpdp/runtime/model.js');
const shots=process.env.BPDP_ESTANCIA_SHOTS||null;if(shots)fs.mkdirSync(shots,{recursive:true});
const CJK=/[\u3400-\u9fff\uf900-\ufaff]/;
const PKG=JSON.parse(fs.readFileSync(path.join(__dirname,'..','bpdp','data','rubik-real','package.json'),'utf8'));
let env;test.before(async()=>{env=await K.start({authority:true});});test.after(async()=>{await env?.stop();});
async function page(viewport,touch){
  const ctx=await env.browser.newContext({viewport,isMobile:!!touch,hasTouch:!!touch,acceptDownloads:true});const p=await ctx.newPage();p.setDefaultTimeout(60000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://cdn.jsdelivr.net/**',async r=>{if(!process.env.THREE_LOCAL_DIR)return r.continue();try{await r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:await three(r.request().url(),()=>Promise.reject(Error('no cdn')))});}catch{await r.abort();}});
  return {ctx,p,errors};
}
const shot=async(p,name)=>{if(shots)await p.screenshot({path:path.join(shots,name)});};
const press=async(p,sel,touch)=>{const l=p.locator(sel).first();if(touch)await l.tap();else await l.click();};
// Lo que se ve: piezas visibles, alcance, rótulos de estancia y cotas dibujadas.
const visto=p=>p.evaluate(()=>{const S=BPDP.studio,vis=S.model.components.filter(c=>S.groupOf(c.key).visible).map(c=>c.key);
  return {vis,scope:S.scope?.keys||null,select:document.querySelector('select[data-scope]').value,mark:document.querySelector('.mark small').textContent,
    labels:[...document.querySelectorAll('.annot .lbl')].map(l=>l.firstChild.textContent),
    layers:[...document.querySelectorAll('.drawer .layer label')].map(l=>l.textContent.trim()),
    hscroll:document.documentElement.scrollWidth>innerWidth+1,cjk:/[\u3400-\u9fff\uf900-\ufaff]/.test(document.body.innerText)};});
// El modelo cabe en el lienzo libre (entre barra y dock): proyección de la caja de la estancia.
const encuadre=p=>p.evaluate(()=>{const S=BPDP.studio,b=S.activeBox,c=S.canvas.getBoundingClientRect(),pts=[];
  for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])pts.push(S.project([x,y,z]));
  const top=document.querySelector('.top').getBoundingClientRect().bottom-c.top,dock=Math.min(...[...document.querySelectorAll('.dock>*')].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect().top))-c.top;
  const xs=pts.map(q=>q.x),ys=pts.map(q=>q.y);return {l:Math.min(...xs),r:Math.max(...xs),t:Math.min(...ys),b:Math.max(...ys),w:c.width,top,dock,fill:(Math.max(...ys)-Math.min(...ys))/Math.max(1,dock-top)};});

test('scopeForRoom (puro): Cocina de la vivienda de ejemplo, sin piezas de otras estancias',()=>{
  const m=M.build(PKG),s=M.scopeForRoom(m,PKG,'rom_kitchen'),sys=Object.fromEntries(s.counts);
  assert.ok(s.keys.includes('floors:rom_kitchen')&&s.keys.includes('ceilings:rom_kitchen'),'suelo y techo de la Cocina');
  assert.equal(s.keys.filter(k=>/^(floors|ceilings):/.test(k)).length,2,'ningún suelo ni techo de otra estancia');
  assert.ok(sys.walls>=4,'los muros de su contorno');assert.ok(sys.furniture>=1,'sus muebles');
  // Cada mueble elegido está dentro del polígono de la Cocina.
  const poly=PKG.project.rooms.find(r=>r.id==='rom_kitchen').polygon,o=PKG.frame.originPlanMm;
  const inside=pt=>{let k=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.y>pt.y)!==(b.y>pt.y)&&pt.x<(b.x-a.x)*(pt.y-a.y)/(b.y-a.y)+a.x)k=!k;}return k;};
  for(const k of s.keys.filter(k=>k.startsWith('furniture:'))){const c=m.byKey.get(k);assert.ok(inside({x:c.center[0]*1000+o.x,y:c.center[2]*1000+o.y}),k);}
  assert.equal(M.scopeForRoom(m,PKG,'no-existe'),null);
  // Todas las estancias del ejemplo tienen alcance y suelo propio.
  for(const r of PKG.project.rooms)assert.ok(M.scopeForRoom(m,PKG,r.id).keys.includes('floors:'+r.id),r.id);
});

for(const [mod,label] of [['blueprint','Blueprint 3D'],['despiece','Despiece 3D']])
for(const vp of [{width:1440,height:900,tag:'escritorio'},{width:390,height:844,tag:'movil',touch:true}])
test(`${label} · ${vp.tag}: Cocina y vuelta a «Proyecto completo»`,{timeout:300000},async()=>{
  const {ctx,p,errors}=await page(vp,vp.touch);
  try{
    await p.goto(env.base+'bpdp/#'+mod+'-rubik-real');await p.waitForFunction(()=>!!window.BPDP?.app,null,{timeout:180000});await p.waitForTimeout(600);
    const total=await p.evaluate(()=>BPDP.studio.model.components.length);
    let v=await visto(p);assert.equal(v.select,'');assert.equal(v.vis.length,total,'al abrir se ve el proyecto completo');
    const ops=await p.evaluate(()=>[...document.querySelectorAll('select[data-scope] option')].map(o=>o.textContent));
    assert.equal(ops[0],'Proyecto completo');assert.ok(ops.includes('Cocina'));assert.equal(ops.some(o=>CJK.test(o)),false,'ninguna estancia en chino');
    await shot(p,`${mod}-${vp.tag}-0-completo.png`);
    // Elegir Cocina (selector nativo: teclado/ratón o toque).
    if(vp.touch)await p.locator('select[data-scope]').tap();
    await p.selectOption('select[data-scope]','rom_kitchen');await p.waitForTimeout(1000);
    v=await visto(p);const scope=new Set(v.scope);
    assert.ok(v.scope.length>5&&v.scope.length<total/4,`solo las piezas de la Cocina (${v.scope.length} de ${total})`);
    assert.deepEqual(v.vis.filter(k=>!scope.has(k)),[],'ninguna pieza fuera de la Cocina');
    assert.ok(v.vis.includes('floors:rom_kitchen'));assert.match(v.mark,/Cocina/,'la barra rotula la estancia');
    const e=await encuadre(p);assert.ok(e.t>=e.top-2&&e.b<=e.dock+2&&e.l>=-2&&e.r<=e.w+2,`la Cocina cabe en el lienzo libre ${JSON.stringify(e)}`);
    assert.ok(e.fill>=.35,`la Cocina se ve grande (${Math.round(e.fill*100)} % del alto libre)`);
    if(mod==='blueprint'){
      await press(p,'[data-intent="spaces"]',vp.touch);await p.waitForTimeout(900);v=await visto(p);assert.deepEqual(v.labels,['Cocina'],'Espacios: solo el rótulo de la Cocina');
      await press(p,'[data-intent="measure"]',vp.touch);await p.waitForTimeout(900);
      const dims=await p.evaluate(()=>BPDP.app.dims(null).map(d=>d.id)),walls=new Set(await p.evaluate(()=>BPDP.studio.scope.keys.filter(k=>k.startsWith('walls:')).map(k=>k.slice(6))));
      assert.ok(dims.length>=2&&dims.every(id=>walls.has(id)),'Medición: solo cotas de muros de la Cocina');
    }else{
      const legend=await p.evaluate(()=>[...document.querySelectorAll('.legend .it')].map(b=>[b.dataset.sys,+(b.querySelector('small').textContent.match(/\d+/)||[0])[0]]));
      assert.ok(legend.length>=3,'leyenda con los sistemas de la Cocina');assert.deepEqual(legend.find(x=>x[0]==='walls'),['walls',v.scope.filter(k=>k.startsWith('walls:')).length],'la leyenda cuenta los muros de la Cocina');
      await press(p,'[data-sepgo="0"]',vp.touch);await p.waitForFunction(()=>!BPDP.app.state.playing&&BPDP.app.state.A<.05,null,{timeout:30000});
      v=await visto(p);assert.deepEqual(v.vis.filter(k=>!scope.has(k)),[],'separada, sigue siendo solo la Cocina');
    }
    await press(p,'[data-a="layers"]',vp.touch);await p.waitForTimeout(500);v=await visto(p);
    assert.ok(v.layers.length>=3,'capas de la Cocina');
    const notas=await p.evaluate(()=>document.querySelector('.drawer .scope-note')?.textContent||'');assert.match(notas,/Cocina/,'Capas avisa de que son las piezas de la Cocina');
    await shot(p,`${mod}-${vp.tag}-1-cocina-capas.png`);
    await press(p,'[data-a="close-panel"]',vp.touch);
    // Giro a horizontal (solo móvil): se conserva la Cocina y sigue encuadrada.
    if(vp.touch){await p.setViewportSize({width:844,height:390});await p.waitForTimeout(1200);v=await visto(p);
      assert.equal(v.select,'rom_kitchen','el giro conserva la estancia');assert.deepEqual(v.vis.filter(k=>!scope.has(k)),[]);
      const h=await encuadre(p);assert.ok(h.t>=h.top-2&&h.b<=h.dock+2,`horizontal: la Cocina cabe ${JSON.stringify(h)}`);assert.equal(v.hscroll,false);
      await shot(p,`${mod}-${vp.tag}-2-cocina-horizontal.png`);await p.setViewportSize({width:vp.width,height:vp.height});await p.waitForTimeout(800);}
    // Lámina de la estancia.
    const meta=await p.evaluate(async()=>{const r=await BPDP.app.buildSheet();return window.__bpdpLastSheetMeta;});
    assert.equal(meta.alcance?.nombre,'Cocina','la lámina es de la Cocina');
    // Volver: primero a «Proyecto completo» (sin salir), con todas las piezas.
    for(let i=0;i<3&&await p.evaluate(()=>!!BPDP.app.state.intent&&BPDP.app.state.intent!=='clean'&&BPDP.app.state.intent!=='explore');i++)await press(p,'.top [data-a="back"]',vp.touch);
    await press(p,'.top [data-a="back"]',vp.touch);await p.waitForTimeout(900);
    v=await visto(p);assert.equal(v.select,'','«Volver» desde la Cocina vuelve a «Proyecto completo»');assert.equal(v.scope,null);
    assert.equal(v.vis.length,total,'todas las piezas otra vez');assert.doesNotMatch(v.mark,/Cocina/);
    assert.equal(await p.evaluate(()=>!!window.BPDP),true,'sigue abierto');assert.equal(v.cjk,false);assert.equal(v.hscroll,false);
    await shot(p,`${mod}-${vp.tag}-3-completo-otra-vez.png`);
    assert.deepEqual(errors,[]);
  }finally{await ctx.close();}
});

// Ruta real: proyecto de ejemplo abierto en RUBIK → Entregar → tarjeta → Cocina → Volver ×2 → tarjeta de Entregar.
async function entregar(p){
  await p.goto(env.base+'?bpdp=blueprint,despiece');await p.waitForFunction(()=>window.FloorPlanApp&&document.getElementById('welcomeExample')&&window.BpdpEntregar,null,{timeout:120000});
  await p.evaluate(()=>document.getElementById('welcomeExample').click());await p.waitForFunction(()=>!document.querySelector('#welcomeDialog[open]'));
  await p.evaluate(()=>document.querySelector('button[data-view="3d"]').click());
  await p.waitForFunction(()=>{const m=View3D.lifecycleMetrics;return document.getElementById('stage')?.classList.contains('is3d')&&m&&!m.animating&&!m.flying&&!m.pendingAssets;},null,{timeout:240000});
  await p.evaluate(()=>FloorPlanProfessionalUI.open('deliver'));await p.waitForSelector('#professionalWorkspace [data-group="experience"]');
}
for(const vp of [{width:1440,height:900,tag:'escritorio'},{width:390,height:844,tag:'movil',touch:true}])
test(`Entregar → Blueprint y Despiece · ${vp.tag}: Cocina sin cambiar el proyecto y vuelta a la tarjeta`,{timeout:420000},async()=>{
  const {ctx,p,errors}=await page(vp,vp.touch);
  try{
    await entregar(p);
    for(const mod of ['blueprint','despiece']){
      const btn=`#bpdpOpen-${mod}`;await p.locator(btn).scrollIntoViewIfNeeded();
      const before=await p.evaluate(()=>FloorPlanApp.project.updatedAt);
      await press(p,btn,vp.touch);await p.waitForFunction(()=>!!window.BPDP?.studio,null,{timeout:180000});await p.waitForTimeout(600);
      const rooms=await p.evaluate(()=>BPDP.app.rooms.map(r=>r.nombre));assert.ok(rooms.includes('Cocina'),rooms.join());
      await p.selectOption('dialog.bpdp-host select[data-scope]',{label:'Cocina'});await p.waitForTimeout(900);
      const v=await visto(p);assert.ok(v.scope&&v.vis.every(k=>v.scope.includes(k)),'solo la Cocina');assert.equal(v.cjk,false);
      await shot(p,`entregar-${mod}-${vp.tag}-cocina.png`);
      await press(p,'dialog.bpdp-host .top [data-a="back"]',vp.touch);await p.waitForTimeout(600);
      assert.equal(await p.evaluate(()=>BPDP.studio.scope),null,'primer «Volver»: proyecto completo');
      const done=p.evaluate(()=>new Promise(r=>{const t=setInterval(()=>{if(!window.BPDP){clearInterval(t);r(true);}},50);}));
      await press(p,'dialog.bpdp-host .top [data-a="back"]',vp.touch);await done;
      await p.waitForFunction(id=>document.activeElement?.id===id,btn.slice(1),{timeout:8000});
      assert.equal(await p.evaluate(()=>FloorPlanProfessionalUI.area),'deliver','de vuelta en Entregar');
      assert.equal(await p.evaluate(()=>FloorPlanApp.project.updatedAt),before,'elegir una estancia no cambia el proyecto');
    }
    assert.deepEqual(errors,[]);
  }finally{await ctx.close();}
});
