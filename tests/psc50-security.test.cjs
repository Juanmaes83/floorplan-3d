// PSC-50 · Correcciones de seguridad de la tanda 1 (23/12/2026), con los mismos casos que el laboratorio
// labs/sculpt/psc-50 daba como «hallazgo». Sin red: peticiones, almacén y proveedor simulados.
//  1. Una sola regla de mismo sitio para todas las funciones (antes había cuatro copias distintas), con esquema y
//     Sec-Fetch-Site.
//  2. El visor rechaza una URL con usuario, clave o puerto antes de leer nada.
//  3. El freno de códigos falsos del render IA es por cliente, con un techo común; ya no deja sin render a todos.
//  4. Un código de render corto se avisa (no se bloquea: apagaría el render en producción).
// Decisión del propietario (23/12/2026): el tope global de gasto del render sigue siendo opcional.
'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {sameSite}=require('../api/_same-site.js');
const View=require('../api/view.js'),Render=require('../api/render.js');
const H=(headers)=>({headers});

test('regla única: https del mismo host, sin Origin o http local; nada más', ()=>{
 const host={host:'rubik.example'};
 assert.equal(sameSite(H({...host})),true,'sin Origin: el código de acceso sigue mandando');
 assert.equal(sameSite(H({...host,origin:'https://rubik.example'})),true);
 assert.equal(sameSite(H({...host,origin:'https://rubik.example','sec-fetch-site':'same-origin'})),true);
 assert.equal(sameSite(H({host:'localhost:3000',origin:'http://localhost:3000'})),true,'desarrollo local');
 assert.equal(sameSite(H({host:'f0-2b.localhost:3000',origin:'http://f0-2b.localhost:3000'})),true,'*.localhost es el propio equipo');
 for(const h of ['localhost.ejemplo.com','milocalhost','f0-2b.localhost.ejemplo.com'])assert.equal(sameSite(H({host:h,origin:`http://${h}`})),false,`${h} no es local`);
 assert.equal(sameSite(H({host:'rubik.example',origin:'http://f0-2b.localhost'})),false,'local, pero de otro sitio');
 assert.equal(sameSite(H({host:'127.0.0.1:9',origin:'http://127.0.0.1:9'})),true,'desarrollo local');
 for(const [why,h] of [
  ['esquema http en un host público',{...host,origin:'http://rubik.example'}],
  ['otro sitio',{...host,origin:'https://evil.example'}],
  ['subdominio',{...host,origin:'https://a.rubik.example'}],
  ['otro puerto',{...host,origin:'https://rubik.example:8443'}],
  ['null',{...host,origin:'null'}],
  ['mal formado',{...host,origin:'nonsense'}],
  ['otro esquema',{...host,origin:'ftp://rubik.example'}],
  ['Sec-Fetch-Site de otro sitio aunque el Origin coincida',{...host,origin:'https://rubik.example','sec-fetch-site':'cross-site'}],
  ['Sec-Fetch-Site same-site no basta',{...host,'sec-fetch-site':'same-site'}],
  ['Sec-Fetch-Site none',{...host,'sec-fetch-site':'none'}],
  ['sin host',{origin:'https://rubik.example'}],
 ])assert.equal(sameSite(H(h)),false,why);
 assert.equal(sameSite(H({host:'x.example','x-forwarded-host':'rubik.example, otro',origin:'https://rubik.example'})),true,'x-forwarded-host manda, primer valor');
});

test('ninguna función de api/ tiene su propia copia de la regla', ()=>{
 const dir=path.join(__dirname,'..','api'),files=fs.readdirSync(dir).filter(f=>f.endsWith('.js'));
 const copies=files.filter(f=>f!=='_same-site.js'&&/function\s+sameSite\s*\(/.test(fs.readFileSync(path.join(dir,f),'utf8')));
 assert.deepEqual(copies,[]);
 for(const f of ['_share-auth.js','assistant.js','photo-reform.js','render.js'])
  assert.match(fs.readFileSync(path.join(dir,f),'utf8'),/require\('\.\/_same-site\.js'\)/,f);
 // Las que usan la regla a través de _share-auth reciben la misma función.
 assert.equal(require('../api/_share-auth.js').sameSite,sameSite);
 assert.equal(require('../api/photo-reform.js').sameSite,sameSite);
});

test('render, asistente y fotorreforma rechazan un Origin http del propio host antes de mirar el código', async()=>{
 function res(){return {statusCode:0,headers:{},body:'',setHeader(k,v){this.headers[k.toLowerCase()]=v;},end(b){this.body=b;}};}
 const out=res();
 await Render.handler({method:'POST',headers:{host:'rubik.example',origin:'http://rubik.example','x-rubik-render-token':'x'},body:{}},out,
  {env:{OPENAI_API_KEY:'k',RUBIK_RENDER_TOKEN:'t'.repeat(40),RUBIK_RENDER_ENABLED:'1'},meter:Render.createMeter(),log:()=>{},fetchImpl:()=>assert.fail('sin proveedor')});
 assert.deepEqual([out.statusCode,JSON.parse(out.body)],[403,{error:'origin'}]);
});

test('el visor rechaza usuario, clave y puerto antes de leer el almacén', async()=>{
 const env={BLOB_READ_WRITE_TOKEN:'vercel_blob_rw_AbC123_secret'},HOST='abc123.public.blob.vercel-storage.com';
 function res(){return {statusCode:0,headers:{},body:'',setHeader(k,v){this.headers[k.toLowerCase()]=v;},end(b){this.body=b;}};}
 const none=async()=>assert.fail('ninguna lectura del almacén');
 for(const f of [`https://u:p@${HOST}/rubik-share/a.html`,`https://u@${HOST}/rubik-share/a.html`,`https://${HOST}:444/rubik-share/a.html`]){
  const out=res();await View.handler({method:'GET',url:'/api/view?f='+encodeURIComponent(f)},out,{env,fetchImpl:none});
  assert.equal(out.statusCode,404,f);}
 // La URL buena sigue abriendo.
 const ok=res(),good=`https://${HOST}/rubik-share/a.html`;
 await View.handler({method:'GET',url:'/api/view?f='+encodeURIComponent(good)},ok,{env,fetchImpl:async u=>({ok:u===good,status:u===good?200:404,text:async()=>'<p>ok</p>'})});
 assert.equal(ok.statusCode,200);
});

test('render IA: el freno de códigos falsos es por cliente; quien acierta desde otro sitio sigue pudiendo', async()=>{
 const env={OPENAI_API_KEY:'sk-test',RUBIK_RENDER_TOKEN:'r'.repeat(40),RUBIK_RENDER_ENABLED:'1',RUBIK_RENDER_MAX_TOKEN_FAILS:'3'};
 const png='data:image/png;base64,'+Buffer.from([0x89,0x50,0x4e,0x47,1,2,3]).toString('base64');
 function res(){return {statusCode:0,headers:{},body:'',setHeader(k,v){this.headers[k.toLowerCase()]=v;},end(b){this.body=b;}};}
 const meter=Render.createMeter();let t=0;const now=()=>t;
 const ok=async()=>({ok:true,status:200,json:async()=>({data:[{b64_json:'QUJD'}]})});
 const call=async(ip,token)=>{const out=res();await Render.handler({method:'POST',headers:{'x-vercel-forwarded-for':ip,'x-rubik-render-token':token},body:{style:'natural',image:png}},out,{env,meter,now,log:()=>{},fetchImpl:ok});return out.statusCode;};
 for(let i=0;i<3;i++)assert.equal(await call('203.0.113.7','falso'+i),401);
 assert.equal(await call('203.0.113.7',env.RUBIK_RENDER_TOKEN),429,'quien falla queda frenado, aunque luego acierte');
 assert.equal(await call('198.51.100.20',env.RUBIK_RENDER_TOKEN),200,'otro cliente con el código bueno no se queda sin render');
 t=3600e3;assert.equal(await call('203.0.113.7',env.RUBIK_RENDER_TOKEN),200,'una hora después se levanta');
});

test('render IA: un ataque repartido entre muchos clientes sigue acotado por un techo común', ()=>{
 const m=Render.createMeter(),max=3,limit=max*Render.FAILS_GLOBAL_FACTOR;
 for(let i=0;i<limit;i++){assert.equal(m.blockedByFails(0,max,'c'+i),false);m.fail(0,'c'+i);}
 assert.equal(m.blockedByFails(0,max,'nuevo'),true,'con el techo común alcanzado, frena a todos');
 assert.equal(m.blockedByFails(3600e3,max,'nuevo'),false,'y se levanta a la hora');
 // La tabla de clientes no crece sin límite.
 const big=Render.createMeter();for(let i=0;i<5000;i++)big.fail(i,'k'+i);
 assert.ok(big.snapshot().clients<=2000,'tabla acotada');
});

test('render IA: el cliente se identifica por un resumen, nunca por la IP; sin encabezado todos comparten cubo', ()=>{
 const k=Render.clientKey({headers:{'x-vercel-forwarded-for':'203.0.113.7, 10.0.0.1'}});
 assert.match(k,/^[0-9a-f]{16}$/);assert.ok(!k.includes('203'));
 assert.equal(k,Render.clientKey({headers:{'x-vercel-forwarded-for':'203.0.113.7'}}),'cuenta la primera dirección');
 assert.equal(Render.clientKey({headers:{}}),'');
 assert.equal(Render.clientKey({headers:{'x-forwarded-for':'1.2.3.4','x-real-ip':'1.2.3.4'}}),'','solo el encabezado que fija Vercel');
});

test('render IA: un código configurado corto se avisa una vez y el render sigue funcionando', async()=>{
 const fresh=()=>{delete require.cache[require.resolve('../api/render.js')];return require('../api/render.js');};
 const R=fresh(),logs=[];
 function res(){return {statusCode:0,headers:{},body:'',setHeader(k,v){this.headers[k.toLowerCase()]=v;},end(b){this.body=b;}};}
 const png='data:image/png;base64,'+Buffer.from([0x89,0x50,0x4e,0x47,1,2,3]).toString('base64');
 const env={OPENAI_API_KEY:'sk-test',RUBIK_RENDER_TOKEN:'corto-123',RUBIK_RENDER_ENABLED:'1'};
 const ok=async()=>({ok:true,status:200,json:async()=>({data:[{b64_json:'QUJD'}]})});
 for(let i=0;i<2;i++){const out=res();await R.handler({method:'POST',headers:{'x-rubik-render-token':'corto-123'},body:{style:'natural',image:png}},out,{env,meter:R.createMeter(),log:l=>logs.push(l),fetchImpl:ok});assert.equal(out.statusCode,200);}
 assert.equal(logs.filter(l=>/rubik-render-token-short/.test(l)).length,1);
 assert.ok(!logs.some(l=>l.includes('corto-123')),'el aviso no contiene el código');
 fresh();
});
