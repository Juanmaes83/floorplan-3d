// Validación grabada de las tareas 1 a 6 (UNION-TAREAS-2026-12-29.md): vídeo MP4, una captura por comprobación y resultado.json.
// Uso: URL_=http://127.0.0.1:8123/ OUT=<carpeta> [WK=<WebKit>] node tools/mod-qa/validacion-tareas.cjs <escenario> <es|en> <ordenador|android|iphone>
// Escenarios: decimales · terraza · chino · documentos · ifc. Cada comprobación mira además chino visible, desbordes y errores.
const pw=require('playwright'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const [,,ESC,LANG,DEV]=process.argv,U=process.env.URL_,DIR=path.join(process.env.OUT,`${ESC}-${LANG}-${DEV}`),HOUSE=path.join(__dirname,'casa-almendro/casa-almendro.json');
const mobile=DEV!=='ordenador',ios=DEV==='iphone',es=LANG==='es',dev=mobile?pw.devices[ios?'iPhone 15':'Pixel 7']:{viewport:{width:1440,height:900}};
const CJK=/[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/,MAL=es?/\d\.\d{1,2}\s*(m²|m\b|€|%)/:/\d,\d{1,2}\s*(m²|m\b|€|%)/;
const ESP=/[áéíóúñ¿¡]|(?<![a-z])(el|la|los|las|de|del|en|con|sin|una?|por|muro|puerta|hueco|estancia|suelo|paredes|avisos?|hallazgos)(?![a-z])/i;
// En inglés: texto de los diálogos abiertos, la barra de plantas y los avisos, sin los nombres que escribió el usuario.
const sinEspanol=async()=>{if(es)return;const r=await p.evaluate(()=>{const b=FloorPlanBuildingUI.snapshot?.(),ps=b?b.levels.map(l=>l.project):[FloorPlanApp.project],names=[b?.name,...(b?.levels||[]).map(l=>l.name),...ps.flatMap(q=>[q.name,...['rooms','objects','materials'].flatMap(k=>(q[k]||[]).map(o=>o.name))])].filter(Boolean).sort((a,b)=>b.length-a.length);
  let t=[...document.querySelectorAll('dialog[open],#levelBar,#levelConflicts,#relocationPanel,#toast')].map(e=>e.innerText).join('\n');for(const n of names)t=t.split(n).join('·');return t.split('\n');});const bad=r.filter(l=>ESP.test(l.replace(/«[^»]*»/g,'·')));need(!bad.length,'español: '+bad.slice(0,3).join(' | '));};
const rows=[],E=[],need=(x,m)=>{if(!x)throw Error(m);};let p,k=0;
async function step(que,fn){E.length=0;const r={que,estado:'pasa'};try{const d=await fn();if(d!==undefined)r.dato=d;}catch(e){r.estado='falla';r.error=e.message.split('\n')[0].slice(0,300);}
 await p.waitForTimeout(700);const g=await p.evaluate(()=>({ancho:document.documentElement.scrollWidth-innerWidth,txt:document.body.innerText}));
 if(g.ancho>1){r.estado='falla';r.desborda=g.ancho;}if(CJK.test(g.txt)){r.estado='falla';r.chino=true;}if(E.length){r.estado='falla';r.errores=[...new Set(E)];}
 r.captura=String(++k).padStart(2,'0')+'.png';await p.screenshot({path:path.join(DIR,r.captura)});rows.push(r);console.log(r.estado==='pasa'?'PASA ':'FALLA',ESC,LANG,DEV,JSON.stringify(r).slice(0,500));}
const wait=ms=>p.waitForTimeout(ms),shut=()=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
const press=async l=>{l=(typeof l==='string'?p.locator(l):l).filter({visible:true}).first();await l.scrollIntoViewIfNeeded();await(mobile?l.tap():l.click());};
const subir=doc=>p.setInputFiles('#uploadIn',{name:'casa.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(doc))}).then(()=>p.waitForFunction(()=>FloorPlanBuildingUI.context?.levels===2,null,{timeout:60000})).then(()=>wait(1800));
const nivel=i=>press(p.locator('button[data-level]').nth(i)).then(()=>wait(900));
const panel=async on=>{if(mobile&&await p.evaluate(()=>document.querySelector('aside.right').classList.contains('open'))!==on){await press('#tgPanel');await wait(700);}};
const lento=async sel=>{const h=await p.evaluate(s=>{const e=document.querySelector(s);return [e.scrollHeight,e.clientHeight];},sel);for(let y=0;y<=h[0]-h[1];y+=Math.max(120,(h[0]-h[1])/12)){await p.evaluate(([s,y])=>document.querySelector(s).scrollTo(0,y),[sel,y]);await wait(180);}await p.evaluate(s=>document.querySelector(s).scrollTo(0,0),sel);};
const casa=()=>JSON.parse(fs.readFileSync(HOUSE,'utf8'));

const S={
 async decimales(){await step('Casa abierta',()=>subir(casa()));
  for(const [i,util] of [[0,'120,51'],[1,'84,64']]){await nivel(i);await panel(true);await step('Superficies de la planta '+i,async()=>{const t=await p.locator('aside.right').innerText();need(!MAL.test(t),'decimal mal escrito: '+t.match(MAL));const u=es?util:util.replace(',','.');need(t.includes(u),'no aparece '+u);return u+' m²';});await panel(false);}
  await step('Rótulos del plano',async()=>{const t=await p.evaluate(()=>document.querySelector('#stage').innerText);need(!MAL.test(t),'decimal mal escrito: '+t.match(MAL));});},
 async terraza(){const d=casa();let n=0;for(const l of d.levels)for(const r of l.project.rooms)if(/^Terraza/.test(r.name)){delete r.family;n++;}
  await step('Casa con la terraza sin tipo',async()=>{need(n,'la casa no tiene terraza');await subir(d);});await nivel(1);
  await step('La ficha sugiere el tipo de «Terraza sobre el salón»',async()=>{await p.evaluate(()=>select({kind:'room',id:FloorPlanApp.project.rooms.find(r=>/^Terraza/.test(r.name)).id}));await panel(true);await wait(500);
   const s=p.locator('aside.right button,aside.right p,aside.right small').filter({hasText:es?/suger|propone|parece/i:/suggest|looks like/i}).first();await s.scrollIntoViewIfNeeded();const t=(await s.innerText()).trim();need(es?/Terraza|Exterior|Balc/i.test(t):/Terrace|Outdoor|Balcon/i.test(t),t);need(!(es?/Salón/:/Living/).test(t.replace(/«[^»]*»/g,'')),t);return t;});},
 async chino(){const d=casa();d.name='杏树之家';d.levels.forEach((l,i)=>{l.name=['底层甲','上层乙'][i];l.project.name='项目丙'+i;for(const r of l.project.rooms)r.name='房间丁';for(const o of l.project.objects)o.name='家具戊';});
  const s=d.stairs[0];d.levels[0].project.objects[0].position={x:s.startMm.x,y:s.startMm.y+1500};
  await step('Edificio con todos los nombres en chino',()=>subir(d));
  await step('Diálogo de plantas',async()=>{await p.evaluate(()=>FloorPlanBuildingUI.open());await wait(500);await sinEspanol();await lento('#levelsDialog');return p.evaluate(()=>[0,1].map(i=>document.querySelector('#levelName-'+i).value));});await shut();
  await step('Muebles sobre la escalera',async()=>{await p.evaluate(()=>FloorPlanBuildingUI.openConflicts());await p.locator('#conflictsDialog[open] li').first().waitFor();await sinEspanol();});await shut();
  await nivel(1);await panel(true);await step('Panel de la planta alta',()=>{});await panel(false);
  for(const a of ['analyze','budget','deliver'])await step('Área '+a,async()=>{await press('#workArea-'+a);await wait(900);});
  await step('El proyecto conserva los nombres originales',async()=>need(await p.evaluate(()=>FloorPlanBuildingUI.snapshot().levels.map(l=>l.name).join())===d.levels.map(l=>l.name).join(),'cambiados'));},
 async documentos(){await step('Casa abierta',()=>subir(casa()));
  for(const [kind,que] of [['verify','Verificar proyecto'],['materials','Lista de materiales']]){const d='dialog.pd-dialog[open]';
   await step(que,async()=>{await p.evaluate(k=>FloorPlanProjectDocuments[k](),kind);await wait(700);const all=await p.locator(d).innerText();need(!MAL.test(all),'decimal: '+all.match(MAL));
    // En inglés, los nombres propios de la casa (escritos por el usuario) siguen en español: se quitan antes de buscar español.
    if(!es){const names=await p.evaluate(()=>[FloorPlanApp.project.name,...['rooms','objects','materials'].flatMap(k=>FloorPlanApp.project[k].map(o=>o.name))].filter(Boolean).sort((a,b)=>b.length-a.length));let t=all;for(const n of names)t=t.split(n).join('·');const bad=t.split('\n').filter(l=>ESP.test(l));need(!bad.length,'español: '+bad.slice(0,3).join(' | '));}
    await lento('dialog.pd-dialog[open] .pd-body');return all.split('\n').slice(0,4).join(' · ').slice(0,200);});
   if(kind==='materials')await step('CSV de materiales',async()=>{const [f]=await Promise.all([p.waitForEvent('download'),press('#materialListCsv')]);const o=path.join(DIR,f.suggestedFilename());await f.saveAs(o);const t=fs.readFileSync(o,'utf8');need(!CJK.test(t),'chino');need(es?/"Estancia"/.test(t)&&/"\d+,\d+"/.test(t):/"Room"/.test(t)&&/"\d+\.\d+"/.test(t),'idioma o decimales');return f.suggestedFilename();});
   await shut();}},
 async ifc(){let file;await step('Casa abierta',()=>subir(casa()));
  await step('Exportar IFC con el botón',async()=>{await p.evaluate(()=>RubikAssistantUI.open());await wait(600);const [f]=await Promise.all([p.waitForEvent('download'),press('#modIfcExport')]);file=path.join(DIR,f.suggestedFilename());await f.saveAs(file);const t=fs.readFileSync(file,'utf8');const n=x=>(t.match(new RegExp('='+x+'\\(','g'))||[]).length;const r={forjados:n('IFCSLAB'),escaleras:n('IFCSTAIR'),muros:n('IFCWALL')+n('IFCWALLSTANDARDCASE')};need(r.forjados===1&&r.escaleras===1,JSON.stringify(r));return r;});
  await step('Volver a abrir ese IFC en RUBIK',async()=>{await p.reload();await p.waitForSelector('html[data-editor-ready=true]');await p.evaluate(l=>setLang(l),LANG);await p.setInputFiles('#uploadIn',file);const d=p.locator('dialog[open]').filter({hasText:es?'Elegir cota IFC':'Choose IFC elevation'});await d.waitFor({timeout:40000});await sinEspanol();return (await d.innerText()).slice(0,400);});
  await step('Importar todas las cotas',async()=>{await press(p.getByRole('button',{name:es?'Importar todas las cotas':'Import all elevations'}));await p.waitForFunction(()=>FloorPlanBuildingUI.context?.levels===2,null,{timeout:40000});await wait(1200);await sinEspanol();
   const r=await p.evaluate(()=>({plantas:FloorPlanBuildingUI.snapshot().levels.map(l=>[l.project.walls.length,l.project.openings.length,l.project.rooms.length].join('/')),aviso:document.querySelector('#toast').innerText}));const w=casa().levels.map(l=>[l.project.walls.length,l.project.openings.length,l.project.rooms.length].join('/'));need(r.plantas.join()===w.join(),JSON.stringify(r)+' ≠ '+w);return r;});
  await nivel(1);await step('La planta alta importada',()=>{});}
};
(async()=>{fs.mkdirSync(DIR,{recursive:true});const b=await(ios?pw.webkit.launch({executablePath:process.env.WK}):pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}));
 const size=mobile?dev.viewport:{width:1440,height:900},raw=path.join(DIR,'crudo'),c=await b.newContext({...dev,locale:es?'es-ES':'en-GB',acceptDownloads:true,recordVideo:{dir:raw,size}});p=await c.newPage();
 p.on('pageerror',e=>E.push('página: '+e.message.slice(0,200)));p.on('console',m=>m.type()==='error'&&!/ERR_FAILED|Failed to load resource|Blocked by|favicon/.test(m.text())&&E.push('consola: '+m.text().slice(0,200)));p.on('dialog',d=>d.dismiss());
 await p.goto(U);await p.waitForSelector('html[data-editor-ready=true]');await p.evaluate(l=>setLang(l),LANG);await wait(600);
 try{await S[ESC]();}catch(e){rows.push({que:'el escenario se interrumpió',estado:'falla',error:e.message.split('\n')[0].slice(0,300)});console.log('FALLA',ESC,LANG,DEV,e.message.slice(0,300));}
 fs.writeFileSync(path.join(DIR,'resultado.json'),JSON.stringify(rows,null,1));const v=p.video();await c.close();
 execFileSync('ffmpeg',['-y','-loglevel','error','-i',await v.path(),'-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-preset','veryfast','-crf','28','-pix_fmt','yuv420p','-an',path.join(DIR,`${ESC}-${LANG}-${DEV}.mp4`)]);fs.rmSync(raw,{recursive:true,force:true});await b.close();
 process.exit(rows.every(r=>r.estado==='pasa')?0:1);})();
