'use strict';
// Loopback laboratory only. Publications and credentials come from the test harness,
// never from request parameters. No production endpoints or external storage.
const http=require('node:http');
const {randomBytes}=require('node:crypto');
const {once}=require('node:events');
const expiry=require('../../js/share-expiry-core.js');
const {original,CHUNK,hash}=require('./original.cjs');

async function startLab({now=Date.now}={}){
 const page=require('node:fs').readFileSync(require('node:path').join(__dirname,'subir.html'));
 const clientPage=require('node:fs').readFileSync(require('node:path').join(__dirname,'descargar.html'));
 const sessions=new Map(),publications=new Map();
 function pruneExpired(){
  const stamp=now();
  for(const [id,pub] of publications)if(stamp>=pub.expiresAt)publications.delete(id);
 }
 const pruneTimer=setInterval(pruneExpired,30000);
 pruneTimer.unref();
 function session(){
  const token=randomBytes(32).toString('hex');
  sessions.set('Bearer '+token,randomBytes(16).toString('hex'));
  return 'Bearer '+token;
 }
 function reserve(owner,recipient,info,ttl=7){
  pruneExpired();
  const days=expiry.ttl(ttl);
  if(!days)throw Error('ttl');
  const pub={id:randomBytes(12).toString('hex'),expiresAt:expiry.expiresFrom(now(),days)};
  const studio=sessions.get(owner);
  const store=original({publication:expiry.header(pub),owner:studio,recipient:sessions.get(recipient),now});
  store.begin(studio,info);
  publications.set(pub.id,{store,expiresAt:pub.expiresAt});
  return {url:base+'/original/'+pub.id,id:pub.id};
 }
 function prepare(owner,recipient,bytes,ttl=7){
  const {url,id}=reserve(owner,recipient,{bytes:bytes.length,sha256:hash(bytes)},ttl);
  const {store}=publications.get(id),studio=sessions.get(owner);
  for(let i=0;i*CHUNK<bytes.length;i++)store.append(studio,i,bytes.subarray(i*CHUNK,(i+1)*CHUNK));
  const meta=store.finish(studio);
  return {url,meta};
 }
 const server=http.createServer({requestTimeout:30000},async(req,res)=>{
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  const deny=()=>{
   if(req.method==='GET'&&path?.[2]==='client'){
    res.writeHead(404,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"});
    return res.end('<!doctype html><html lang="es"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RUBIK</title><main><h1>Entrega no disponible</h1><p>Solicita un nuevo enlace al profesional.</p></main></html>');
   }
   res.writeHead(404);res.end();
  };
  const path=/^\/original\/([a-f0-9]{24})(?:\/(client|info|upload|progress|finish|0|[1-9][0-9]?))?$/.exec(req.url);
  const actor=sessions.get(req.headers.authorization);
  if(actor)pruneExpired();
  const store=path&&publications.get(path[1])?.store;
  if(!actor||!store||req.headers.host!==host||req.headers.origin&&req.headers.origin!==base)return deny();
  try{
   if(path[2]){
    const client=path[2]==='client'||path[2]==='info';
    const progress=client?store.describe(actor):store.progress(actor);
    if((path[2]==='upload'||path[2]==='client')&&req.method==='GET'){
     res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'"});
     return res.end(client?clientPage:page);
    }
    const json=value=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value))};
    if((path[2]==='progress'||path[2]==='info')&&req.method==='GET')return json(progress);
    if(path[2]==='finish'&&req.method==='POST')return json(store.finish(actor));
    if(req.method!=='PUT'||!/^\d+$/.test(path[2]))return deny();
    const length=Number(req.headers['content-length']);
    if(!Number.isInteger(length)||length<1||length>CHUNK){
     res.writeHead(413,{'Connection':'close'});return res.end();
    }
    const chunks=[];let total=0;
    for await(const piece of req){
     total+=piece.length;
     if(total>length){res.writeHead(413);return res.end()}
     chunks.push(piece);
    }
    if(!req.complete||total!==length){res.writeHead(400);return res.end()}
    // append rechecks the owner, expiry and revocation after reading the body.
    store.append(actor,Number(path[2]),Buffer.concat(chunks));
    return json(store.progress(actor));
   }
   if(req.method==='DELETE'){
    store.revoke(actor);
    publications.delete(path[1]);
    res.writeHead(204);return res.end();
   }
   if(req.method!=='GET')return deny();
   const {meta,bytes}=store.download(actor);
   res.writeHead(200,{'Content-Type':'video/mp4','Content-Disposition':'attachment; filename="RUBIK.mp4"',
    'Content-Length':meta.bytes,'Content-Digest':'sha-256=:'+Buffer.from(meta.sha256,'hex').toString('base64')+':'});
   res.end(bytes);
  }catch(e){
   if(res.destroyed)return;
   if(e.message==='unavailable')return deny();
   res.writeHead(e.message==='integrity'?422:['conflict','part','incomplete'].includes(e.message)?409:500);
   res.end();
  }
 });
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 const host='127.0.0.1:'+server.address().port,base='http://'+host;
 return {session,reserve,prepare,activeReservations:()=>publications.size,close:async()=>{
  clearInterval(pruneTimer);sessions.clear();publications.clear();
  const closed=once(server,'close');server.close();server.closeAllConnections();await closed;
 }};
}
module.exports={startLab};
