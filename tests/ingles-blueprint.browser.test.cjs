'use strict';
// Blueprint 3D y Despiece 3D en inglés: tarjetas de Entregar, visores, paneles, firma, láminas (incluido lo que se dibuja en
// la imagen), rótulos del vídeo y las dos demostraciones de la Home. En español no cambia nada.
const assert=require('node:assert/strict'),{test,before,after}=require('node:test'),path=require('node:path'),{start,open,spanish}=require('./ingles-kit.cjs');
let kit;before(async()=>{kit=await start();});after(()=>kit?.stop());
// Palabras españolas de estas pantallas que no llevan acento ni artículo: el detector general no las ve.
const PROPIAS=/(?<![a-z-])(vivienda|separad[ao]s?|ensambla\w*|sistemas?|constructiv[ao]s?|piezas?|mallas?|capas?|vistas?|firma|montaje|despiece|muebles?|mobiliario|techos?|suelos?|cubierta|alzados?|fachada|cotas?|modelado|estimado|vigente|escala|aislar|volver|norte|sur|este|oeste|pausa|cocina|dormitorio|pilar|viga|tabique|cerramientos?)(?![a-z])|(?<![A-Za-z])E 1:/i;
const H='dialog.bpdp-host',SIZES=[{width:1440,height:900},{width:390,height:844}];
// Todo texto pintado en un lienzo (láminas, vídeo, firma) queda anotado.
const PINTADO=()=>{window.pintado=new Set();const f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(s,...a){window.pintado.add(String(s));return f.call(this,s,...a);};};
const propio=(l,w)=>assert.deepEqual([...new Set(l.filter(x=>PROPIAS.test(x)))],[],w+' (palabras propias)');
const shot=(p,n)=>process.env.CAPTURAS&&p.screenshot({path:path.join(process.env.CAPTURAS,n+'.png')});
async function enter(t,o){
 const k=await open(t,kit,o),{p,area}=k,general=k.english;k.english=(l,w,d)=>{general(l,w,d);propio(l,w);};k.screen=async(s,w,d)=>k.english(await k.read(s),w,d);await p.evaluate(PINTADO);await area('deliver');
 await p.evaluate(async()=>{if(document.querySelector('#bpdpOpen3d-blueprint'))document.querySelector('#bpdpOpen3d-blueprint').click();});
 await p.waitForSelector('#bpdpOpen-blueprint',{state:'attached',timeout:60000});
 const abrir=async m=>{await p.evaluate(m=>document.querySelector('#bpdpOpen-'+m).click(),m);await p.waitForFunction(()=>window.BPDP?.studio,null,{timeout:60000});await p.waitForTimeout(400);};
 const cerrar=async()=>{await p.evaluate(()=>BPDP.close());await p.waitForFunction(()=>!window.BPDP);};
 return {...k,abrir,cerrar};
}
const pulsa=(p,sel)=>p.evaluate(s=>{const b=document.querySelector(s);if(!b)throw Error('no está '+s);b.click();},sel);
// Abre la ficha de una pieza del sistema pedido tocándola en el modelo (Blueprint ofrece además select()).
const elige=sys=>{const S=BPDP.studio,c=S.canvas,r=c.getBoundingClientRect(),de=k=>S.model.byKey.get(k)?.system;
 if(BPDP.app.select){BPDP.app.select(S.model.components.find(x=>x.system===sys).key);return true;}
 for(let i=1;i<40;i++)for(let j=1;j<40;j++){const x=r.left+r.width*i/40,y=r.top+r.height*j/40;if(de(S.pickAt(x,y))!==sys)continue;
  for(const e of ['pointerdown','pointerup'])c.dispatchEvent(new PointerEvent(e,{clientX:x,clientY:y,bubbles:true,pointerId:1}));return true;}return false;};
// Recorre los estados de un visor abierto y llama a ver(nombre) en cada uno.
async function recorre(p,m,ver,root=H){
 const X=s=>root+' '+s;await ver('al abrir');
 if(m==='blueprint'){
  for(const v of ['plan','axon','section','elev']){await pulsa(p,X(`[data-view=${v}]`));await p.waitForTimeout(150);await ver(v);}
  for(const i of ['spaces','measure','inspect','present','clean']){await pulsa(p,X(`[data-intent=${i}]`));await p.waitForTimeout(250);await ver(i);}
 }else{for(const i of ['film','explore']){await pulsa(p,X(`[data-intent=${i}]`));await p.waitForTimeout(250);await ver(i);}
  await ver('fases',await p.evaluate(()=>BPDP.studio.assembly.PHASES.map(x=>x.label)));}
 await pulsa(p,X('[data-a=layers]'));await ver('capas');await pulsa(p,X('[data-a=close-panel]'));
 let fichas=0;for(const sys of await p.evaluate(()=>BPDP.studio.model.systems.map(s=>s.id))){if(await p.evaluate(elige,sys)){fichas++;await ver('ficha '+sys);}}
 assert.ok(fichas>=3,'fichas vistas: '+fichas);
 const o=await p.evaluate(r=>[...document.querySelector(r+' [data-scope]').options].map(x=>x.value).filter(Boolean)[0],root);
 await p.locator(X('select[data-scope]')).selectOption(o);await pulsa(p,X('[data-a=layers]'));await ver('una estancia');await pulsa(p,X('[data-a=close-panel]'));await p.locator(X('select[data-scope]')).selectOption('');
 await pulsa(p,X('[data-a=firma]'));await p.waitForSelector(X('.modal .firma-form'));await p.waitForTimeout(200);await ver('firma');await pulsa(p,X('.modal [data-a=cancel]'));
}
for(const size of SIZES)for(const m of ['blueprint','despiece'])test(`${m} en inglés · ${size.width}`,{timeout:240000},async t=>{
 const {p,read,english,screen,abrir,cerrar,errors}=await enter(t,{size});await screen('#bpdpCard-'+m,'tarjeta');
 await abrir(m);await recorre(p,m,async(w,extra)=>english(extra||await read(H),`${m} · ${w}`));
 if(size.width>1000)assert.ok(await p.evaluate(H=>document.querySelector(H+' .top').getBoundingClientRect().right-document.querySelector(H+' [data-a=back]').getBoundingClientRect().right<40,H),'acciones a la derecha');await shot(p,`${m}-${size.width}`);
 await pulsa(p,H+' [data-a=layers]');assert.ok(await p.evaluate(H=>document.querySelector(H+' .drawer').getBoundingClientRect().right-document.querySelector(H+' [data-a=close-panel]').getBoundingClientRect().right<40,H),'la ✕ a la derecha');await shot(p,`${m}-capas-${size.width}`);await pulsa(p,H+' [data-a=close-panel]');
 await pulsa(p,H+' [data-a=sheet]');await p.waitForSelector(H+' .modal img',{timeout:90000});await p.waitForFunction(()=>document.querySelector('dialog.bpdp-host .modal .vigencia').textContent);await screen(H,'lámina');
 if(process.env.CAPTURAS&&size.width>1000){const b=await p.evaluate(async()=>{const r=await fetch(document.querySelector('dialog.bpdp-host .modal img').src);const a=new Uint8Array(await r.arrayBuffer());let s='';for(const x of a)s+=String.fromCharCode(x);return btoa(s);});require('node:fs').writeFileSync(path.join(process.env.CAPTURAS,m+'-lamina.png'),Buffer.from(b,'base64'));}
 english(await p.evaluate(()=>[...pintado]),'textos dibujados');
 await cerrar();await p.waitForFunction(m=>/Last sheet: current/.test(document.querySelector('#bpdpState-'+m).textContent),m);await screen('#bpdpCard-'+m,'tarjeta con lámina');assert.deepEqual(errors,[]);
});

test('demostraciones de la Home en inglés',{timeout:240000},async t=>{
 const {p,read,english,errors}=await open(t,kit,{});let n=0;
 for(const [m,q] of [['blueprint','?demo=blueprint'],['despiece','?demo=despiece&escena=rubik-real'],['despiece','?demo=despiece'],['blueprint','#blueprint-synthetic'],[null,'']]){
  await p.goto(kit.base+'bpdp/'+(q[0]==='?'?q+'&':'?')+'n='+(++n)+(q[0]==='#'?q:''));
  assert.equal(await p.evaluate(()=>document.documentElement.lang),'en');
  if(!m){english(await read('main'),'portada');continue;}
  await p.waitForFunction(()=>window.BPDP?.studio,null,{timeout:60000});await p.waitForTimeout(400);if(!/#/.test(q))await p.waitForSelector('.demo-bar');
  await recorre(p,m,async(w,extra)=>{const l=extra||await read('main > :not(.launch)');english(l,`${q} · ${w}`);propio(l,`${q} · ${w}`);},'main');await shot(p,'demo-'+(q.replace(/\W+/g,'-')));
 }
 assert.deepEqual(errors,[]);
});

test('en español no cambia, y al cambiar de idioma una salida no se ofrece en el otro',{timeout:240000},async t=>{
 const {p,read,abrir,cerrar,errors}=await enter(t,{lang:'es'});const fotos={};
 for(const m of ['blueprint','despiece']){await abrir(m);const v=[];await recorre(p,m,async(w,extra)=>v.push(w,...(extra||await read(H))));await cerrar();fotos[m]=v.join('\n');}
 if(process.env.VOLCADO)require('node:fs').writeFileSync(process.env.VOLCADO,JSON.stringify(fotos,null,1));
 for(const s of ['Visual limpio','Axonometría','Alzados','Registro del modelo','Afirmaciones','Nadie lo ha declarado','Firma profesional del cierre','Muro de ','Carpinterías y huecos','No modelado','Todos los muros ≥ 0,6 m'])assert.ok(fotos.blueprint.includes(s),s);
 for(const s of ['Montaje cinematográfico','Recuento honesto','Sistemas constructivos','Grado de separación','La casa separada','Aislar esta pieza','Llega en'])assert.ok(fotos.despiece.includes(s),s);
 await abrir('blueprint');await pulsa(p,H+' [data-a=sheet]');await p.waitForSelector(H+' .modal img',{timeout:90000});await cerrar();
 await p.waitForFunction(()=>/Última lámina: vigente/.test(document.querySelector('#bpdpState-blueprint').textContent));
 await p.evaluate(()=>setLang('en'));await p.waitForFunction(()=>/Open Blueprint/.test(document.querySelector('#bpdpCard-blueprint').textContent));await p.waitForTimeout(400);
 assert.ok(!(await read('#bpdpCard-blueprint')).some(spanish));assert.ok(!/Last sheet/.test(await p.locator('#bpdpState-blueprint').textContent()));
 await abrir('despiece');assert.ok(!(await read(H)).some(spanish));await cerrar();
 await p.evaluate(()=>setLang('es'));await p.waitForFunction(()=>/Última lámina: vigente/.test(document.querySelector('#bpdpState-blueprint').textContent));
 await abrir('despiece');const v=(await read(H)).join('\n');assert.ok(v.includes('Montaje cinematográfico')&&v.includes('Volver'));await cerrar();assert.deepEqual(errors,[]);
});

test('todos los nombres de las dos escenas de demostración tienen inglés y el paquete original no se toca',async()=>{
 const {nombreEn,paqueteEn}=await import('../bpdp/runtime/nombres-en.js');
 for(const s of ['synthetic','rubik-real']){const p=JSON.parse(require('node:fs').readFileSync(path.join(__dirname,`../bpdp/data/${s}/package.json`))),antes=JSON.stringify(p),q=paqueteEn(p);
  const v=[p.label,p.notice,p.project.name,...Object.values(p.displayNames||{}),...['levels','rooms','objects'].flatMap(k=>(p.project[k]||[]).map(x=>p.displayNames?.[x.id]?null:x.name)),...Object.values(p.components||{}).flatMap(c=>[c.name,c.dims,c.material?.name])].filter(x=>typeof x==='string'&&/[a-zA-Z]{3}/.test(x));
  assert.deepEqual([...new Set(v.filter(x=>nombreEn(x)===x))],[],s);assert.equal(JSON.stringify(p),antes);assert.equal(q.revision,p.revision);assert.equal(q.meshes,p.meshes);}
});
