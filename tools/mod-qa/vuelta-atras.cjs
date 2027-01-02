'use strict';
/* Ensayo de vuelta atrás: el mismo navegador y la misma dirección, primero con la versión NUEVA, luego con la ANTERIOR y otra vez
   con la nueva. Comprueba que los proyectos guardados con la nueva se abren, se editan y no se pierden al retroceder.
   Uso: node tools/mod-qa/vuelta-atras.cjs <carpeta de la versión anterior> [carpeta de capturas] */
const fs=require('node:fs/promises'),path=require('node:path'),{createServer}=require('node:http'),{chromium}=require('playwright');
const NUEVA=path.resolve(__dirname,'..','..'),VIEJA=path.resolve(process.argv[2]||'.'),CAP=process.argv[3];
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const KEY='rubik-sota-project-library-v1',K=require('../../tests/ingles-kit.cjs');
(async()=>{
 let root=NUEVA;const server=createServer(async(q,r)=>{try{let p=new URL(q.url,'http://l').pathname;if(p.endsWith('/'))p+='index.html';const f=path.resolve(root,'.'+decodeURIComponent(p));if(!f.startsWith(root+path.sep))throw 0;r.setHeader('Content-Type',TYPES[path.extname(f)]||'application/octet-stream');r.setHeader('Cache-Control','no-store');r.end(await fs.readFile(f));}catch{r.statusCode=404;r.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/`;
 const b=await chromium.launch({args:['--no-sandbox']}),c=await b.newContext({viewport:{width:1440,height:900}}),p=await c.newPage();await c.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
 let errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{errs.push('diálogo: '+d.message());d.accept();});
 const abrir=async()=>{errs=[];await p.goto('about:blank');await p.goto(base);await p.waitForSelector('html[data-editor-ready=true]',{timeout:60000}).catch(()=>{});await p.waitForTimeout(1500);if(await p.locator('#welcomeReturn').isVisible().catch(()=>false))await p.locator('#welcomeReturn').click();await p.waitForTimeout(800);};
 const estado=()=>p.evaluate(K=>{const l=JSON.parse(localStorage.getItem(K)||'null'),P=window.FloorPlanApp?.project;return {claves:Object.keys(localStorage).filter(k=>/library|recover|quarant|corrupt|backup|damaged/i.test(k)),entradas:l?.entries.map(e=>({id:e.id,tipo:e.kind||'proyecto',plantas:e.building?.levels.length,version:e.building?e.building.levels.map(x=>x.project.schemaVersion).join('/'):e.project?.schemaVersion,marcas:(e.building?e.building.levels.flatMap(x=>x.project.openings):e.project?.openings||[]).filter(o=>o.mark).length,muros:(e.building?e.building.levels.flatMap(x=>x.project.walls):e.project?.walls||[]).length})),activa:l?.activeId,entrada:window.FloorPlanApp?.entryId,abierto:P&&{version:P.schemaVersion,muros:P.walls.length,marcas:P.openings.filter(o=>o.mark).length},aviso:document.querySelector('#toast')?.textContent};},KEY);
 const di=(n,e)=>console.log(`\n## ${n}\n`+JSON.stringify(e,null,1)+(errs.length?'\nerrores: '+JSON.stringify(errs):''));
 const marcar=()=>p.evaluate(()=>{const P=FloorPlanApp.project;return FloorPlanApp.applyOpeningMarks(Object.fromEntries(P.openings.map((o,i)=>[o.id,'P'+String(i+1).padStart(2,'0')])),{});});
 const lib=K.library();lib.activeId='ent_en-b';
 await p.addInitScript(([k,l])=>{if(window.top===window&&location.protocol==='http:'&&!sessionStorage.getItem('sembrado')){localStorage.clear();localStorage.setItem(k,l);localStorage.setItem('rubik-sota-floorplan-lang','es');sessionStorage.setItem('sembrado','1');}},[KEY,JSON.stringify(lib)]);
 const foto=async n=>{if(CAP)await p.screenshot({path:path.join(CAP,'vuelta-'+n+'.png')});};
 const conMarcas=!process.env.SIN_MARCAS;
 await abrir();if(conMarcas)console.log('marcas',JSON.stringify(await marcar()).slice(0,150));await p.waitForTimeout(2500);di('1 · NUEVA: edificio guardado',await estado());await foto('1');
 root=VIEJA;await abrir();di('2 · ANTERIOR: al abrir',await estado());await foto('2');
 const ed=await p.evaluate(()=>{try{const r=FloorPlanApp.project.rooms[0];if(!r)return 'sin estancias';const i=document.querySelector('#projectName,#projectTitle');return 'estancias '+FloorPlanApp.project.rooms.length+' · '+(i?.value||i?.textContent||'');}catch(e){return e.message;}});console.log(ed);
 await p.waitForTimeout(1500);await abrir();di('3 · ANTERIOR: recargada',await estado());
 root=NUEVA;await abrir();di('4 · NUEVA otra vez',await estado());await foto('4');
 await b.close();server.close();
})().catch(e=>{console.error(e);process.exit(1);});
