'use strict';
// H-24 (29/12/2026): superficies, longitudes e importes con coma en español y con punto en inglés, en toda la interfaz.
const test=require('node:test'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};let server,browser,url;
test.before(async()=>{server=http.createServer(async(q,r)=>{try{const p=decodeURIComponent(q.url.split('?')[0]),f=path.resolve(root,'.'+(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep))throw 0;const b=await fs.readFile(f);r.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');r.end(b);}catch{r.statusCode=404;r.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}/`;browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});});
test.after(async()=>{await browser?.close();await new Promise(r=>server?.close(r));});
// Cifras con decimales seguidas de unidad, en texto visible, aria-label y title.
const FIND=lang=>{const re=lang==='es'?/\d\.\d{1,2}\s*(m²|m\b|€|%)/:/\d,\d{1,2}\s*(m²|m\b|€|%)/,good=lang==='es'?/\d,\d{1,2}\s*m²/:/\d\.\d{1,2}\s*m²/,bad=[];let ok=0;
 const seen=t=>{const s=t.replace(/\s+/g,' ').trim();if(re.test(s))bad.push(s.slice(0,90));else if(good.test(s))ok++;};
 const visible=el=>{const r=el.getBoundingClientRect(),st=getComputedStyle(el);return r.width>0&&r.height>0&&st.visibility!=='hidden'&&st.display!=='none';};
 for(const el of document.body.querySelectorAll('*')){if(el.closest('script,style,template')||!visible(el))continue;
  if([...el.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim())&&el.textContent.length<600)seen(el.textContent);
  for(const a of ['aria-label','title'])if(el.getAttribute(a))seen(el.getAttribute(a));}
 return {bad:[...new Set(bad)],ok};};
for(const lang of ['es','en'])test(`decimales de la interfaz en ${lang.toUpperCase()}`,{timeout:180000},async t=>{
 const context=await browser.newContext({viewport:{width:1440,height:900},locale:'es-ES'});t.after(()=>context.close());
 const page=await context.newPage(),errors=[],found=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://cdn.jsdelivr.net/**',r=>r.abort());
 await page.goto(url);await require('./editor-fixture.cjs')(page);await page.evaluate(l=>setLang(l),lang);
 await page.setInputFiles('#uploadIn',path.join(root,'tools/mod-qa/casa-almendro/casa-almendro.json'));await page.waitForFunction(()=>FloorPlanBuildingUI.context?.levels===2);
 const seen={},scan=async at=>{await page.waitForTimeout(200);const r=await page.evaluate(FIND,lang);seen[at]=r.ok;for(const b of r.bad)found.push(`${at} · ${b}`);},shut=()=>page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 await scan('vista general');await page.locator('#panel tr[data-room]').first().click();await scan('estancia');
 await page.evaluate(()=>select({kind:'furn',id:project.objects[0].id}));await scan('mueble');await page.evaluate(()=>select(null));
 await page.evaluate(()=>FloorPlanBuildingUI.open());if(lang==='es')await scan('Plantas');await shut(); // El diálogo «Plantas…» está solo en español: sus cifras llevan coma en los dos idiomas.
 await page.evaluate(()=>{renderVariants();document.querySelector('#variantsDialog').showModal();});await scan('Variantes');await shut();
 for(const id of await page.evaluate(()=>[...document.querySelectorAll('[id^="workArea-"]')].map(b=>b.id))){await page.locator('#'+id).click();await scan(id);}
 await page.locator('#workArea-design').click().catch(()=>{});await shut();
 await page.evaluate(()=>FloorPlanPresentation.open());await page.waitForTimeout(1200);await scan('Presentar');
 assert.deepEqual([...new Set(found)],[]);
 for(const at of ['vista general','estancia','mueble','Plantas','Variantes'])assert.ok(seen[at]>0||(lang==='en'&&at==='Plantas'),`${at}: se esperaba alguna superficie (${JSON.stringify(seen)})`);
 assert.equal(await page.evaluate(()=>FloorPlanNumber(12.5)),lang==='es'?'12,50':'12.50');
 assert.deepEqual(errors,[]);
});
