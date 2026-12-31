'use strict';
// Kit de las pruebas de pantallas en inglés: abre la app YA en el idioma pedido, siembra una casa con nombres en inglés y
// lee todo lo que ve o escucha el usuario (texto, etiquetas accesibles, títulos, ayudas y opciones). Con los datos en inglés,
// cualquier palabra española la ha escrito RUBIK.
const assert=require('node:assert/strict'),{start}=require('./ux07/kit.cjs');
const ESP=/[áéíóúñ¿¡]|(?<![a-z])(el|la|los|las|del?|en|con|sin|una?|por|para|que|muros?|puertas?|ventanas?|huecos?|estancias?|plantas?|escaleras?|cotas?|cancelar|cerrar|aplicar|guardar|eliminar|nombre|escala|revisar|activa|edificio|proyecto|partidas?|tareas?|precios?|obra|hecho|desconocido|sugerencias?|foto|imagen|pieza|piezas|vista|volver|terreno|parcela|colocar|muestra|ninguno|ninguna|todo|todos|este|esta|es|son|se|su|sus|tu|al|lo|le|ya|si|como|desde|hasta|entre|sobre|editar|añadir|duplicar|quitar|cambiar|cambios?|elige|abrir|ver|buscar|descargar|exportar|importar|confirmar|deshacer|estado|fecha|dato|datos|planos?|muebles?|suelos?|paredes?|techos?|cubierta|medidas?|modelo|variantes?|archivo|error de|sesi.n|[a-z]{3,}(?:ados|adas|idos|idas|ciones|mente))(?![a-z])/i;
const Y=/(?<![a-zA-Z])[yo](?![a-zA-Z])/,CJK=/[\u2E80-\u9FFF\uF900-\uFAFF]/;
const code=x=>x.replace(/\b(?=\w*\d)(?=\w*[a-f_])\w{7,}\b/g,'#'); // identificadores y huellas: «7de9» no es la palabra «de»
const spanish=x0=>{const x=code(x0);return ESP.test(x)||Y.test(x)||CJK.test(x);};
const clone=x=>JSON.parse(JSON.stringify(x));
function house(){
 const P=clone(require('../js/reference-project.js'));P.id='prj_test-house';P.name='Test house';
 P.rooms.forEach((r,k)=>r.name='Room '+(k+1));P.objects.forEach((o,k)=>o.name='Item '+(k+1));(P.materials||[]).forEach((m,k)=>m.name='Finish '+(k+1));return P;
}
function library(){
 const {building}=require('./fixtures/building-fixture.cjs').build(),B=clone(building);B.name='Test building';
 B.levels.forEach((l,i)=>{l.name=['Ground','Upper','Attic'][i];l.project.name='Level '+(i+1);l.project.rooms.forEach((r,k)=>r.name='Room '+(k+1));l.project.objects.forEach((o,k)=>o.name='Item '+(k+1));(l.project.materials||[]).forEach((m,k)=>m.name='Finish '+(k+1));});
 return {version:1,activeId:'ent_en-a',entries:[{id:'ent_en-a',name:'Test house',project:house()},{id:'ent_en-b',name:'Test building',kind:'building',building:B,activeLevelId:B.levels[0].id}]};
}
async function open(t,kit,{size={width:1440,height:900},lang='en',lib=library(),url=''}={}){
 const mobile=size.width<1000,c=await kit.browser.newContext({viewport:size,isMobile:mobile,hasTouch:mobile,acceptDownloads:true,locale:lang==='es'?'es-ES':'en-GB'});t.after(()=>c.close());
 const p=await c.newPage();p.setDefaultTimeout(20000);const errors=[],asked=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>{asked.push(d.message());d.accept();});
 await c.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
 await p.addInitScript(([l,g])=>{if(window.top!==window||sessionStorage.getItem('en-seeded'))return;localStorage.clear();if(l)localStorage.setItem('rubik-sota-project-library-v1',l);localStorage.setItem('rubik-sota-floorplan-lang',g);sessionStorage.setItem('en-seeded','1');},[lib&&JSON.stringify(lib),lang]);
 await p.goto(kit.base+url);await p.waitForSelector('html[data-editor-ready=true]');await p.waitForFunction(()=>window.FloorPlanConstructionUI&&window.FloorPlanBudgetUI);
 if(await p.locator('#welcomeReturn').isVisible())await p.locator('#welcomeReturn').click();
 assert.equal(await p.evaluate(()=>LANG),lang);
 await p.evaluate(()=>{window.avisos=[];const w=document.querySelector('#toast');new MutationObserver(()=>w.textContent&&avisos.push(w.textContent)).observe(w,{childList:true,characterData:true,subtree:true});});
 const read=(sel,root=p)=>root.evaluate(s=>[...document.querySelectorAll(s)].flatMap(r=>[r,...r.querySelectorAll('*')].filter(e=>!/^(SCRIPT|STYLE)$/.test(e.tagName)).flatMap(e=>[...[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.data),...['aria-label','title','placeholder','alt','aria-description'].map(a=>e.getAttribute(a))])).map(x=>x?.trim().replace(/\s+/g,' ')).filter(Boolean),sel);
 // `data`: textos que son datos (de un archivo, del usuario), no rótulos de RUBIK.
 const english=(list,where,data=[])=>{assert.ok(list.length,where+': sin texto');const clean=x=>data.reduce((s,d)=>s.split(d).join('·'),x);assert.deepEqual([...new Set(list.filter(x=>spanish(clean(x))))],[],where);};
 const screen=async(sel,where,data)=>english(await read(sel),where,data);
 const area=async k=>{await p.locator('#workArea-'+k).click();await p.waitForFunction(k=>document.getElementById('professionalWorkspace')?.dataset.area===k||document.querySelector('#professionalTitle'),k);};
 return {c,p,errors,asked,read,english,screen,area};
}
module.exports={start,open,house,library,spanish,clone};
