'use strict';
// Loopback laboratory only. Publications and credentials come from the test harness,
// never from request parameters. No production endpoints or external storage.
const http=require('node:http');
const {randomBytes}=require('node:crypto');
const {once}=require('node:events');
const expiry=require('../../js/share-expiry-core.js');
const {original,CHUNK,hash}=require('./original.cjs');

async function startLab({now=Date.now}={}){
 const sessions=new Map(),publications=new Map();
 function session(){
  const token=randomBytes(32).toString('hex');
  sessions.set('Bearer '+token,randomBytes(16).toString('hex'));
  return 'Bearer '+token;
 }
 function prepare(owner,recipient,bytes,ttl=7){
  const days=expiry.ttl(ttl);
  if(!days)throw Error('ttl');
  const pub={id:randomBytes(12).toString('hex'),expiresAt:expiry.expiresFrom(now(),days)};
  const studio=sessions.get(owner);
  const store=original({publication:expiry.header(pub),owner:studio,recipient:sessions.get(recipient),now});
  store.begin(studio,{bytes:bytes.length,sha256:hash(bytes)});
  for(let i=0;i*CHUNK<bytes.length;i++)store.append(studio,i,bytes.subarray(i*CHUNK,(i+1)*CHUNK));
  const meta=store.finish(studio);
  publications.set(pub.id,store);
  return {url:base+'/original/'+pub.id,meta};
 }
 const server=http.createServer((req,res)=>{
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  const deny=()=>{res.writeHead(404);res.end()};
  const path=/^\/original\/([a-f0-9]{24})$/.exec(req.url);
  const actor=sessions.get(req.headers.authorization);
  const store=path&&publications.get(path[1]);
  if(!actor||!store||req.headers.host!==host||req.headers.origin&&req.headers.origin!==base)return deny();
  try{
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
  }catch(e){if(e.message==='unavailable')return deny();res.writeHead(500);res.end()}
 });
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 const host='127.0.0.1:'+server.address().port,base='http://'+host;
 return {session,prepare,close:async()=>{
  sessions.clear();publications.clear();
  const closed=once(server,'close');server.close();server.closeAllConnections();await closed;
 }};
}
module.exports={startLab};
