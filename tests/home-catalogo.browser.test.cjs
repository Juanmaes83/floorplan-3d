'use strict';
/* Home y catálogo de Entregar · prioridades visuales del relevo móvil (08/12/2026, §5 punto 4 del Documento Maestro).
   - Home: cada fase del caso muestra un resultado reconocible (captura real cargada) y UNA acción principal con aspecto de
     botón; la ficha que necesita un código o permiso (P7, el enlace) lo dice antes de entrar.
   - Catálogo de Entregar («Ver todos los documentos y entregables»): la búsqueda, los filtros y «Cerrar catálogo» siguen a
     la vista al recorrerlo; buscar y filtrar llevan al primer resultado; Render IA y el enlace avisan del código o permiso
     ANTES de entrar (y su acción lo lee con aria-describedby); las fichas usan imágenes reales del producto que cargan.
   - ES y EN; escritorio 1440×900 con teclado y móvil 390×844 con toque; el Asistente no tapa ningún control; sin chino.
   Capturas opcionales: HOME_CATALOGO_SHOTS=<dir>. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const K=require('./ux07/kit.cjs'),three=require('./helpers/three-module.cjs');
const shots=process.env.HOME_CATALOGO_SHOTS||null;if(shots)fs.mkdirSync(shots,{recursive:true});
const CJK=/[㐀-鿿豈-﫿]/;
let env;test.before(async()=>{env=await K.start({authority:true});});test.after(async()=>{await env?.stop();});
const TXT={es:{search:'Buscar en el catálogo',close:'Cerrar catálogo',open:'Ver todos los documentos y entregables',all:'Todo',need:/Necesita el código de Render IA/,link:/permiso y el código de publicación/,q:'vídeo',p7:/El enlace necesita tu permiso/},
 en:{search:'Search the catalogue',close:'Close catalogue',open:'View all documents and deliverables',all:'All',need:/Needs the Render AI code/,link:/permission and the publishing code/,q:'video',p7:/The link needs your permission/}};
// Ningún control queda debajo de otro elemento (el Asistente incluido): el punto central del control es el propio control.
const uncovered=(p,sel)=>p.evaluate(sel=>[...document.querySelectorAll(sel)].filter(n=>n.getClientRects().length).map(n=>{n.scrollIntoView({block:'center'});const r=n.getBoundingClientRect();const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return hit&&(hit===n||n.contains(hit))?'':(n.id||n.textContent.trim())+' tapado por '+(hit?.id||hit?.className||hit?.tagName);}).filter(Boolean),sel);

async function page(dev,lang,t){
 const ctx=await env.browser.newContext({viewport:dev.viewport,isMobile:!!dev.touch,hasTouch:!!dev.touch});t.after(()=>ctx.close());
 const p=await ctx.newPage();p.setDefaultTimeout(120000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('https://cdn.jsdelivr.net/**',async r=>{if(!process.env.THREE_LOCAL_DIR)return r.continue();try{await r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:await three(r.request().url(),()=>Promise.reject(Error('sin three local')))});}catch{await r.abort();}});
 if(lang==='en')await p.addInitScript(()=>{try{localStorage.setItem('rubik-sota-floorplan-lang','en');}catch{}});
 await p.goto(env.base);await p.locator('#welcomeCase').waitFor();
 return {p,errors};
}
const tap=async(p,l,touch)=>{if(touch)await l.tap();else await l.click();};

for(const dev of [{id:'escritorio',viewport:{width:1440,height:900}},{id:'movil',viewport:{width:390,height:844},touch:true}])
for(const lang of ['es','en'])
test(`Home y catálogo: fases con acción, aviso de código y barra fija del catálogo · ${dev.id} · ${lang.toUpperCase()}`,{timeout:300000},async t=>{
 const {p,errors}=await page(dev,lang,t);const L=TXT[lang];

 // ── Home: cinco fases, cada una con su captura real cargada y UNA acción principal con borde (botón reconocible) ──
 // Las capturas se cargan al acercarse (IntersectionObserver): se recorre el caso y se espera a que TODAS estén pintadas.
 await p.locator('#welcomeCase').evaluate(n=>n.scrollIntoView({block:'center'}));
 await p.waitForFunction(()=>{const im=[...document.querySelectorAll('#welcomeCase .welcome-case-step figure img')];return im.length===5&&im.every(i=>i.complete&&i.naturalWidth>40);},null,{timeout:30000});
 const steps=await p.evaluate(()=>[...document.querySelectorAll('#welcomeCase .welcome-case-step')].map(li=>{const img=li.querySelector('figure img');const btns=[...li.querySelectorAll('button')].filter(b=>b.getClientRects().length);const cs=btns[0]&&getComputedStyle(btns[0]);
  return {step:li.dataset.step,img:!!img,src:img?.getAttribute('src')||'',btns:btns.length,border:cs?parseFloat(cs.borderTopWidth):0,h:btns[0]?.getBoundingClientRect().height||0,label:btns[0]?.textContent.trim()||''};}));
 assert.equal(steps.length,5,'cinco fases del caso');
 for(const s of steps){assert.ok(s.img&&s.src,'captura real en '+s.step);assert.equal(s.btns,1,'una acción principal en '+s.step);assert.ok(s.border>=1,'la acción de '+s.step+' tiene borde de botón');assert.ok(s.h>=44,'objetivo táctil de 44 px en '+s.step);assert.ok(s.label.length>2);}
 // P7 avisa del permiso y del código ANTES de entrar en Entregar.
 const p7=p.locator('#welcomeDeliverables .deliverable-cards>.deliverable[data-entrega-code="P7"] .deliverable-need');
 assert.equal(await p7.count(),1,'P7 con aviso de permiso');assert.match(await p7.textContent(),L.p7);
 // El Asistente sigue accesible y no tapa ninguna acción principal de la Home.
 assert.deepEqual(await uncovered(p,'#welcomeCase .welcome-case-step>button, #welcomeDeliverables .deliverable-cards button.guide-link'),[]);
 assert.ok(await p.evaluate(()=>[...document.querySelectorAll('button')].some(b=>/^(Asistente|Assistant)$/.test(b.textContent.trim())&&b.getClientRects().length)),'el Asistente sigue a la vista');
 // Sin desbordes laterales; lo que vive en una fila con desplazamiento propio (los filtros) no cuenta (el aviso de P7 ensanchaba la ficha en el teléfono antes de corregirlo).
 const wide=root=>p.evaluate(root=>{const R=document.querySelector(root);return [...R.querySelectorAll('*')].filter(e=>{const r=e.getBoundingClientRect();if(!r.width||r.right<=innerWidth+1)return false;for(let n=e.parentElement;n&&n!==R;n=n.parentElement)if(/auto|scroll/.test(getComputedStyle(n).overflowX))return false;return true;}).map(e=>e.className||e.tagName).slice(0,5);},root);
 assert.deepEqual(await wide('#welcomeDialog'),[],'Home sin desbordes');
 if(shots){await p.locator('#welcomeCase').scrollIntoViewIfNeeded();await p.locator('#welcomeCase').screenshot({path:path.join(shots,`${dev.id}-${lang}-home-fases.png`)});}

 // ── Abrir el ejemplo y el catálogo de Entregar (teclado en escritorio, toque en móvil) ──
 await p.locator('#welcomeExample').click();await p.waitForFunction(()=>document.documentElement.dataset.editorReady==='true');
 await p.locator('#workArea-deliver').click();const toggle=p.locator('#perlaCatToggle');await toggle.waitFor();
 assert.equal((await toggle.textContent()).trim(),L.open);
 if(dev.touch)await toggle.tap();else{await toggle.focus();await p.keyboard.press('Enter');}
 const bar=p.locator('#perlaCatalog .perla-cat-bar');await bar.waitFor();
 const search=p.locator('#perlaCatSearch'),close=p.locator('#perlaCatClose');
 assert.equal(await p.locator('label.perla-cat-search').evaluate(l=>l.querySelector('.perla-cat-search-label').textContent),L.search,'la búsqueda tiene nombre accesible');
 assert.equal((await close.textContent()).trim(),L.close);
 const chips=await p.locator('.perla-cat-chip').evaluateAll(c=>c.map(x=>({f:x.dataset.catFilter,t:x.textContent.trim(),pressed:x.getAttribute('aria-pressed')})));
 assert.equal(chips.length,7,'Todo + seis grupos');assert.equal(chips[0].t,L.all);assert.equal(chips[0].pressed,'true');

 assert.deepEqual(await wide('#perlaCatalog'),[],'catálogo sin desbordes');
 // Código o permiso a la vista antes de entrar; la acción lo lee con aria-describedby.
 for(const [id,re] of [['render-ia',L.need],['enlace',L.link]]){
  const it=p.locator(`.perla-cat-item[data-cat-id="${id}"]`);const need=it.locator('.perla-cat-need');
  assert.equal(await need.count(),1,id+' avisa');assert.match(await need.textContent(),re);
  const ids=(await it.locator('.perla-cat-action').getAttribute('aria-describedby')||'').split(' ');assert.ok(ids.includes(await need.getAttribute('id')),id+': la acción lee el aviso');}
 // Imágenes reales del producto: las fichas con portada cargan una imagen que existe.
 const thumbs=await p.locator(".perla-cat-thumb img").evaluateAll(a=>[...new Set(a.map(i=>i.getAttribute('src')))]);
 assert.ok(thumbs.length>=12,'al menos doce imágenes reales distintas, hay '+thumbs.length);
 for(const src of thumbs)assert.ok(await p.evaluate(async s=>{const r=await fetch(s);if(!r.ok)return false;const b=await r.blob();try{const bm=await createImageBitmap(b);return bm.width>40;}catch{return false;}},src),src+' es una imagen real que se decodifica');
 assert.equal(await p.locator('.perla-cat-item[data-cat-id="render-ia"] .perla-cat-thumb img').count(),0,'sin imagen inventada para Render IA');assert.equal(await p.locator('.perla-cat-item[data-cat-id="render-ia"] .perla-cat-thumb.is-empty').count(),1,'portada neutra con el formato');

 // ── Recorrer el catálogo: la barra (búsqueda, filtros, Cerrar) sigue a la vista y nada la tapa ──
 const ws=p.locator('#professionalWorkspace');
 for(const dy of [900,1800,2700]){await ws.evaluate((n,dy)=>{n.scrollTop=n.querySelector('#perlaCatalog').offsetTop+dy;},dy);await p.waitForTimeout(150);
  const r=await p.evaluate(()=>{const top=document.querySelector('#professionalWorkspace').getBoundingClientRect().top;const hit=s=>{const n=document.querySelector(s),b=n.getBoundingClientRect(),h=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return {ok:!!h&&(h===n||n.contains(h)),top:b.top,bottom:b.bottom};};
   return {wtop:top,bar:document.querySelector('.perla-cat-bar').getBoundingClientRect().top,search:hit('#perlaCatSearch'),close:hit('#perlaCatClose'),chip:hit('.perla-cat-chip[data-cat-filter="docs"]'),vh:innerHeight};});
  assert.ok(Math.abs(r.bar-r.wtop)<=2,`barra pegada arriba tras ${dy}px (barra ${r.bar}, área ${r.wtop})`);
  for(const k of ['search','close','chip']){assert.ok(r[k].ok,`${k} visible y sin tapar tras ${dy}px`);assert.ok(r[k].bottom<=r.vh&&r[k].top>=0);}}
 if(shots)await p.screenshot({path:path.join(shots,`${dev.id}-${lang}-catalogo-recorrido.png`)});

 // ── Buscar desde abajo: solo coincidencias y el primer resultado justo bajo la barra ──
 if(dev.touch)await search.tap();else await search.focus();await p.keyboard.type(L.q);
 const found=await p.locator('.perla-cat-item:not([hidden]) h5').allTextContents();
 assert.ok(found.length>=3&&found.every(t=>/v[ií]deo/i.test(t)),'resultados de vídeo: '+found.join(' | '));
 assert.match(await p.locator('.perla-cat-results').textContent(),new RegExp('^'+found.length+' '));
 const under=await p.evaluate(()=>{const b=document.querySelector('.perla-cat-bar').getBoundingClientRect().bottom;const f=document.querySelector('.perla-cat-item:not([hidden])').getBoundingClientRect();return {b,top:f.top,vh:innerHeight};});
 assert.ok(under.top>=under.b-1&&under.top<under.vh-60,`primer resultado visible bajo la barra (${under.top} / ${under.b})`);
 if(shots)await p.screenshot({path:path.join(shots,`${dev.id}-${lang}-catalogo-busqueda.png`)});
 // Sin coincidencias: lo dice y cómo salir.
 await search.fill('zzzz');assert.match(await p.locator('.perla-cat-results').textContent(),lang==='en'?/Nothing matches/:/Nada coincide/);
 await search.fill('');

 // ── Filtro por tipo (toque o teclado): solo ese grupo; «Todo» devuelve el catálogo entero ──
 const img=p.locator('.perla-cat-chip[data-cat-filter="img"]');
 if(dev.touch)await img.tap();else{await img.focus();await p.keyboard.press('Space');}
 assert.equal(await img.getAttribute('aria-pressed'),'true');
 const groups=await p.locator('.perla-cat-group:not([hidden])').evaluateAll(g=>g.map(x=>x.dataset.catGroup));assert.deepEqual(groups,['img']);
 await tap(p,p.locator('.perla-cat-chip[data-cat-filter=""]'),dev.touch);
 assert.equal(await p.locator('.perla-cat-group:not([hidden])').count(),6);
 assert.equal(await p.locator('.perla-cat-item[hidden]').count(),0);

 // La búsqueda sobrevive a un repintado de estado del catálogo (no se pierde lo escrito ni el foco).
 if(!dev.touch){await search.focus();await p.keyboard.type('PDF');await p.evaluate(()=>document.querySelector('#perlaCatToggle')._paint(true));
  assert.equal(await search.inputValue(),'PDF');assert.equal(await p.evaluate(()=>document.activeElement?.id),'perlaCatSearch');
  assert.ok((await p.locator('.perla-cat-item:not([hidden])').count())>=3);await search.fill('');}

 // Sin chino visible en el catálogo ni en la Home.
 assert.ok(!CJK.test(await p.locator('#perlaCatalog').innerText()),'sin chino en el catálogo');

 // ── Cerrar desde abajo (Enter o toque): el catálogo se oculta y el foco vuelve al botón que lo abrió ──
 await ws.evaluate(n=>{n.scrollTop=n.querySelector('#perlaCatalog').offsetTop+1500;});
 if(dev.touch)await close.tap();else{await close.focus();await p.keyboard.press('Enter');}
 assert.equal(await p.locator('#perlaCatalog').isHidden(),true);
 assert.equal(await p.evaluate(()=>document.activeElement?.id),'perlaCatToggle');
 assert.equal(await toggle.getAttribute('aria-expanded'),'false');
 assert.ok(await toggle.evaluate(b=>{const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}),'el botón del catálogo queda a la vista');
 // Reabrir conserva el filtro «Todo» y la lista completa.
 await tap(p,toggle,dev.touch);assert.equal(await p.locator('.perla-cat-item[hidden]').count(),0);
 assert.deepEqual(errors,[]);
});
