// Reproduce de verdad cada MP4 en un <video> hasta el final. Uso: node play.cjs <chromium|webkit|firefox> archivo.mp4...
// Requiere el paquete playwright y el navegador correspondiente. Salida: una línea JSON por archivo.
const pw=require(process.env.PW||'playwright'),fs=require('fs'),path=require('path');
(async()=>{const kind=process.argv[2],files=process.argv.slice(3);
 const b=await pw[kind].launch(kind==='chromium'&&process.env.CHROME?{executablePath:process.env.CHROME,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']}:{});
 for(const f of files){const page=await b.newPage();const bytes=fs.readFileSync(f);
  await page.route('http://localhost/v.mp4',r=>r.fulfill({status:200,contentType:'video/mp4',body:bytes,headers:{'accept-ranges':'bytes'}}));
  await page.route('http://localhost/',r=>r.fulfill({contentType:'text/html',body:'<video id=v muted playsinline src="/v.mp4" width=320></video>'}));
  await page.goto('http://localhost/');
  const r=await page.evaluate(()=>new Promise(res=>{const v=document.getElementById('v');let t0=performance.now();
   const out=k=>res({result:k,duration:v.duration,currentTime:+v.currentTime.toFixed(3),ended:v.ended,error:v.error&&v.error.code,readyState:v.readyState,w:v.videoWidth,h:v.videoHeight,ms:Math.round(performance.now()-t0)});
   v.onerror=()=>out('error');v.onended=()=>out('ended');
   v.play().catch(e=>out('play-rejected:'+e.name));
   // Tope: la duración real del archivo más 30 s (o 60 s si el navegador no llega a conocerla).
   v.onloadedmetadata=()=>{const d=Number.isFinite(v.duration)?v.duration:30;setTimeout(()=>out('timeout'),(d+30)*1000);};
   setTimeout(()=>{if(!(v.readyState>0))out('no-metadata');},20000);}));
  console.log(JSON.stringify({engine:kind,file:path.basename(f),...r}));await page.close();}
 await b.close();})().catch(e=>{console.error(e.message);process.exit(1);});
