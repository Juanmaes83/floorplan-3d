'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const expiry=require('../js/share-expiry-core.js');
const {original,CHUNK,hash}=require('../labs/salon360/original.cjs');
const bytes=Buffer.alloc(5*CHUNK+37,8);
bytes.write('ftyp',4);
const info={bytes:bytes.length,sha256:hash(bytes)};
function fixture(){
 let time=Date.now();
 const pub={id:'a'.repeat(24),expiresAt:expiry.expiresFrom(time,7)};
 const store=original({publication:expiry.header(pub),owner:'studio',recipient:'buyer',now:()=>time});
 store.begin('studio',info);
 return {store,expire:()=>{time=pub.expiresAt}};
}
function send(store){
 for(let i=0;i*CHUNK<bytes.length;i++)store.append('studio',i,bytes.subarray(i*CHUNK,(i+1)*CHUNK));
 return store.finish('studio');
}
test('P7 original: owner upload, isolated recipient, immutable download, revocation',()=>{
 const {store}=fixture();
 assert.throws(()=>store.download('buyer'),/unavailable/);
 assert.throws(()=>store.append('buyer',0,bytes.subarray(0,CHUNK)),/unavailable/);
 const meta=send(store);
 assert.equal(meta,store.finish('studio'));
 assert.throws(()=>store.download('other'),/unavailable/);
 const file=store.download('buyer');
 assert.equal(hash(file.bytes),info.sha256);
 file.bytes.fill(0);
 assert.ok(store.download('buyer').bytes.equals(bytes));
 assert.throws(()=>store.revoke('buyer'),/unavailable/);
 store.revoke('studio');
 assert.throws(()=>store.download('buyer'),/unavailable/);
 assert.throws(()=>store.begin('studio',info),/unavailable/);
});
test('P7 original: exact expiry and withdrawal during upload',()=>{
 const {store,expire}=fixture();send(store);expire();
 assert.throws(()=>store.download('buyer'),/unavailable/);
 const other=fixture().store;other.revoke('studio');
 assert.throws(()=>send(other),/unavailable/);
});
test('P7 original: reject gaps, oversize, partial and corrupted data, allow identical retries',()=>{
 const {store}=fixture();
 assert.throws(()=>store.append('studio',1,bytes.subarray(0,CHUNK)),/part/);
 assert.throws(()=>store.append('studio',0,bytes),/part/);
 assert.equal(store.append('studio',0,bytes.subarray(0,CHUNK)),1);
 assert.throws(()=>store.append('studio',0,Buffer.alloc(CHUNK)),/conflict/);
 assert.throws(()=>store.finish('studio'),/incomplete/);
 send(store);
 const bad=fixture().store;
 bad.append('studio',0,Buffer.alloc(CHUNK));
 for(let i=1;i*CHUNK<bytes.length;i++)bad.append('studio',i,bytes.subarray(i*CHUNK,(i+1)*CHUNK));
 assert.throws(()=>bad.finish('studio'),/integrity/);
 assert.throws(()=>bad.download('buyer'),/unavailable/);
 bad.begin('studio',info);send(bad);
});

test('The delivery panel reports oversized originals without reserving or retrying',async()=>{
 const {localDelivery}=require('../labs/salon360/local_delivery.cjs');
 const url='http://127.0.0.1:1234',frame={url:()=>url+'/'};
 let prepare,disposed=0,read=0,declared=true;
 const production={mainFrame:()=>frame,exposeBinding:async(_,fn)=>{prepare=fn;},
   request:{get:async()=>({status:()=>200,headers:()=>({'content-disposition':'attachment; filename=salon.mp4',
     'content-length':declared?String(64*CHUNK+1):undefined}),
     body:async()=>{read++;return {length:64*CHUNK+1};},dispose:async()=>{disposed++;}})}};
 const session=await localDelivery(null,production,url,async()=>true);
 try{
  assert.equal(await prepare({frame},'prepare'),'large');
  assert.equal(read,0);
  declared=false;
  assert.equal(await prepare({frame},'prepare'),'large');
  assert.equal(read,1);assert.equal(disposed,2);assert.equal(session.client(),undefined);
 }finally{await session.close();}
});

test('The local Blender handoff drops an unpublished original if the revision changes at finish',async()=>{
 const {localDelivery}=require('../labs/salon360/local_delivery.cjs');
 const url='http://127.0.0.1:1234',frame={url:()=>url+'/'};
 let prepare,checks=0,opened=0,content=Buffer.from(bytes);
 const production={mainFrame:()=>frame,exposeBinding:async(_,fn)=>{prepare=fn;},
   request:{get:async()=>({status:()=>200,headers:()=>({'content-disposition':'attachment; filename=salon.mp4'}),
     body:async()=>content,dispose:async()=>{}})}};
 const browser={newPage:async()=>{opened++;return {route:async()=>{},goto:async()=>{}}}};
 const session=await localDelivery(browser,production,url,async()=>++checks!==3);
 try{
  assert.equal(await prepare({frame},'prepare'),'blocked');
  assert.equal(opened,0);
  content[content.length-1]^=1;
  assert.equal(await prepare({frame},'prepare'),'ready');
  assert.equal(opened,1);
  assert.equal(await prepare({frame},'revoke'),'revoked');
 }finally{await session.close();}
});
