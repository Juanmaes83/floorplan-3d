'use strict';
// Local P7 contract only. The caller supplies a trusted publication and authenticated
// principals. These values must never be accepted directly from an HTTP request.
const {createHash}=require('node:crypto');
const expiry=require('../../js/share-expiry-core.js');
const CHUNK=2**20, MAX=64*CHUNK;
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');

function original({publication,owner,recipient,now=Date.now}){
 const pub=expiry.publication(publication,now());
 if(!pub||![owner,recipient].every(v=>typeof v==='string'&&v.trim())||owner===recipient)throw Error('configuration');
 let state='empty',meta,parts=[],data;
 function discard(next){state=next;parts=[];data=meta=undefined}
 function check(actor,write=false){
  if(expiry.state(pub,now())!=='active')discard('expired');
  if(state==='expired'||state==='revoked'||(actor!==owner&&(write||actor!==recipient)))throw Error('unavailable');
 }
 return Object.freeze({
  begin(actor,{bytes,sha256}){
   check(actor,true);
   if(state!=='empty'||!Number.isSafeInteger(bytes)||bytes<12||bytes>MAX||
      typeof sha256!=='string'||!/^[a-f0-9]{64}$/.test(sha256))throw Error('invalid');
   meta=Object.freeze({publicationId:pub.id,expiresAt:pub.expiresAt,bytes,sha256});
   state='uploading';
  },
  progress(actor){
   check(actor,true);
   return {state,bytes:meta?.bytes,sha256:meta?.sha256,next:state==='ready'?Math.ceil(meta.bytes/CHUNK):parts.length,chunkSize:CHUNK};
  },
  append(actor,index,chunk){
   check(actor,true);
   if(state!=='uploading'||!Number.isSafeInteger(index)||index<0||index>parts.length||
      !Buffer.isBuffer(chunk)||chunk.length===0||chunk.length!==Math.min(CHUNK,meta.bytes-index*CHUNK))throw Error('part');
   if(index===parts.length)parts.push(Buffer.from(chunk));
   else if(!parts[index].equals(chunk))throw Error('conflict');
   return parts.length;
  },
  finish(actor){
   check(actor,true);
   if(state==='ready')return meta;
   if(state!=='uploading'||parts.length!==Math.ceil(meta.bytes/CHUNK))throw Error('incomplete');
   const bytes=Buffer.concat(parts);
   if(hash(bytes)!==meta.sha256||bytes.toString('hex',4,8)!=='66747970'){
    discard('empty');throw Error('integrity');
   }
   data=bytes;parts=[];state='ready';return meta;
  },
  describe(actor){
   check(actor);
   if(state!=='ready')throw Error('unavailable');
   return meta;
  },
  download(actor){
   check(actor);
   if(state!=='ready')throw Error('unavailable');
   return {meta,bytes:Buffer.from(data)};
  },
  revoke(actor){check(actor,true);discard('revoked')}
 });
}
module.exports={original,CHUNK,MAX,hash};
