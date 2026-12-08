const {chromium}=require('playwright');const http=require('http');
(async()=>{const srv=http.createServer((q,r)=>{r.setHeader('content-type','text/html');r.end('<p>x</p>');}).listen(0);const u='http://127.0.0.1:'+srv.address().port+'/';
const b=await chromium.launch({executablePath:process.env.CHROME,headless:false});const ctx=await b.newContext({acceptDownloads:true});const p=await ctx.newPage();await p.goto(u);
for(const n of ['Casa-sintetica.json','Casa-sintética.json','Salón.json','a-é.json','planta-baja.json']){const [d]=await Promise.all([p.waitForEvent('download'),p.evaluate(n=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['{}'],{type:'application/json'}));a.download=n;a.click();},n)]);console.log(n,'→',d.suggestedFilename());}
await b.close();srv.close();})();
