/* QA-01: funciones de api/ ante fallos y entradas hostiles (sin red: fetch simulado). */
const {Readable}=require('stream');const R='../../api/';
const mk=(body,headers={},method='POST',url='/')=>Object.assign(Readable.from(body===undefined?[]:[Buffer.from(body)]),{method,headers,url});
const res=()=>({h:{},setHeader(k,v){this.h[k]=v},end(b){this.body=b;this.ended=true}});
const run=async(l,fn)=>{const r=res();try{await fn(r);console.log(l,'→',r.statusCode,String(r.body).slice(0,140));}catch(e){console.log(l,'→ EXCEPCIÓN SIN RESPUESTA:',e.message);}};
(async()=>{const T='s'.repeat(40),env={BLOB_READ_WRITE_TOKEN:'vercel_blob_rw_abc_x',RUBIK_SHARE_TOKEN:T};const f='https://abc.public.blob.vercel-storage.com/rubik-share/a--'+'a'.repeat(24)+'--x209901010000.html';
const V=require(R+'view.js').handler,D=require(R+'delivery.js').handler,S=require(R+'share.js').handler,A=require(R+'assistant.js'),N=require(R+'render.js').handler;
await run('view · cuerpo del almacén se corta',r=>V({method:'GET',url:'/?f='+encodeURIComponent(f),headers:{}},r,{env,fetchImpl:async()=>({ok:true,text:async()=>{throw Error('terminated')}})}));
await run('delivery · cuerpo se corta (control)',r=>D({method:'GET',url:'/?f='+encodeURIComponent(f.replace('.html','.delivery.json')),headers:{}},r,{env,fetchImpl:async()=>({ok:true,text:async()=>{throw Error('terminated')}})}));
await run('view · URL ajena',r=>V({method:'GET',url:'/?f='+encodeURIComponent('https://evil.invalid/rubik-share/a.html'),headers:{}},r,{env}));
await run('share · html que no es html',r=>S(mk('<svg onload=1>',{'x-rubik-share-token':T,'x-rubik-share-kind':'html'}),r,{env,fetchImpl:async()=>{throw 1}}));
await run('share · kind __proto__',r=>S(mk('x',{'x-rubik-share-token':T,'x-rubik-share-kind':'__proto__'}),r,{env}));
await run('share · código erróneo',r=>S(mk('x',{'x-rubik-share-token':'z','x-rubik-share-kind':'html'}),r,{env}));
/* render: el proveedor corta la conexión tras recibir la petición: ¿qué se liquida? */
const png=Buffer.alloc(64);png.writeUInt32BE(0x89504e47,0);png.writeUInt32BE(100,16);png.writeUInt32BE(100,20);const M=require(R+'render.js').MODEL;
const renv={RUBIK_RENDER_ENABLED:'1',OPENAI_API_KEY:'k',RUBIK_RENDER_TOKEN:T,RUBIK_RENDER_GLOBAL_QUOTA:'1',RUBIK_RENDER_QUOTA_BOUND_MODEL:M,RUBIK_RENDER_MAX_INPUT_TOKENS:'10000',RUBIK_RENDER_MAX_OUTPUT_TOKENS:'10000',RUBIK_RENDER_PRICE_INPUT_TEXT:'5',RUBIK_RENDER_PRICE_INPUT_IMAGE:'8',RUBIK_RENDER_PRICE_OUTPUT:'30'};
for(const [l,ff] of [['conexión cortada',async()=>{throw Error('socket hang up')}],['HTTP 500',async()=>({ok:false,status:500,json:async()=>({})})]]){const settled=[];const store={get:async()=>null,reserve:async o=>(settled.push('reserva '+o.usd),{ok:true}),settle:async(id,o)=>(settled.push('liquida '+o.usd+' units '+o.units),{settled:true})};
await run('render · '+l,r=>N({method:'POST',headers:{'x-rubik-render-token':T},body:{style:require('../../js/render-styles.js').ids?.[0]||Object.keys(require('../../js/render-styles.js').prompts)[0],image:'data:image/png;base64,'+png.toString('base64')}},r,{env:renv,store,fetchImpl:ff,log:()=>{},meter:require(R+'render.js').createMeter()}));console.log('   libro:',settled.join(' → '));}
})();
