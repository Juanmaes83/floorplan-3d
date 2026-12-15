'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {startLab}=require('../labs/salon360/original-http.cjs');
const {hash}=require('../labs/salon360/original.cjs');
function sample(n){
 const bytes=Buffer.alloc(5*1024*1024+13,n);
 bytes.write('ftyp',4);return bytes;
}
function request(file,authorization,method='GET'){
 return fetch(file.url,{method,headers:authorization?{authorization}:{}});
}
test('P7 loopback: two recipients, separate grants, original digest and owner withdrawal',async t=>{
 const lab=await startLab();t.after(()=>lab.close());
 const owner=lab.session(),alice=lab.session(),bob=lab.session();
 const a=lab.prepare(owner,alice,sample(1)),b=lab.prepare(owner,bob,sample(2));
 for(const [file,actor] of [[a,bob],[b,alice],[a,undefined],[a,lab.session()],[a,a.meta.publicationId]]){
  const r=await request(file,actor);
  assert.equal(r.status,404);assert.equal(await r.text(),'');
  assert.match(r.headers.get('cache-control'),/no-store/);
 }
 assert.equal((await request(a,alice,'DELETE')).status,404);
 assert.equal((await request(a,bob,'DELETE')).status,404);
 const res=await request(a,alice);
 assert.equal(res.status,200);
 assert.equal(res.headers.get('content-type'),'video/mp4');
 assert.match(res.headers.get('content-disposition'),/^attachment/);
 assert.equal(res.headers.get('cache-control'),'private, no-store');
 const bytes=Buffer.from(await res.arrayBuffer());
 assert.equal(hash(bytes),a.meta.sha256);
 assert.equal(res.headers.get('content-digest'),'sha-256=:'+Buffer.from(hash(bytes),'hex').toString('base64')+':');
 assert.ok(bytes.equals(sample(1)));
 assert.equal((await request(a,owner,'DELETE')).status,204);
 assert.equal((await request(a,alice)).status,404);
 assert.ok(Buffer.from(await (await request(b,bob)).arrayBuffer()).equals(sample(2)));
});
test('P7 loopback: exact expiry, invalid sessions and publication lifetime',async t=>{
 let time=Date.now();
 const lab=await startLab({now:()=>time});t.after(()=>lab.close());
 const owner=lab.session(),client=lab.session();
 assert.throws(()=>lab.prepare(owner,'missing',sample(3)),/configuration/);
 assert.throws(()=>lab.prepare(owner,client,sample(3),1),/ttl/);
 const file=lab.prepare(owner,client,sample(3));
 time=file.meta.expiresAt-1;
 const r=await request(file,client);assert.equal(r.status,200);await r.arrayBuffer();
 time++;assert.equal((await request(file,client)).status,404);
});
const {CHUNK}=require('../labs/salon360/original.cjs');
async function uploadCase(t,bytes=sample(4)){
 const lab=await startLab();t.after(()=>lab.close());
 const owner=lab.session(),buyer=lab.session();
 const file=lab.reserve(owner,buyer,{bytes:bytes.length,sha256:hash(bytes)});
 const call=(suffix,method='GET',body,authorization=owner)=>fetch(file.url+'/'+suffix,{method,headers:{authorization},body});
 const chunk=i=>bytes.subarray(i*CHUNK,(i+1)*CHUNK);
 return {owner,buyer,file,call,chunk,bytes};
}
test('P7 HTTP: resume from server, verify original before release and repeat finish',async t=>{
 const {buyer,file,call,chunk,bytes}=await uploadCase(t);
 assert.equal((await call('progress','GET',undefined,buyer)).status,404);
 assert.equal((await call(0,'PUT',chunk(0),buyer)).status,404);
 assert.equal((await call(1,'PUT',chunk(1))).status,409);
 assert.equal((await call(0,'PUT',chunk(0))).status,200);
 assert.equal((await call(0,'PUT',chunk(0))).status,200);
 assert.equal((await call(0,'PUT',Buffer.alloc(CHUNK))).status,409);
 assert.equal((await request(file,buyer)).status,404);
 assert.equal((await call('finish','POST')).status,409);
 const {next,chunkSize}=await (await call('progress')).json();
 assert.equal(next,1);assert.equal(chunkSize,CHUNK);
 for(let i=next;i*chunkSize<bytes.length;i++)assert.equal((await call(i,'PUT',chunk(i))).status,200);
 assert.equal((await request(file,buyer)).status,404);
 assert.equal((await call('finish','POST',undefined,buyer)).status,404);
 for(let i=0;i<2;i++)assert.equal((await (await call('finish','POST')).json()).sha256,hash(bytes));
 assert.equal((await call(0,'PUT',chunk(0))).status,409);
 assert.ok(Buffer.from(await (await request(file,buyer)).arrayBuffer()).equals(bytes));
});
test('P7 HTTP: reject oversized or corrupt upload and prevent reads',async t=>{
 const {buyer,file,call,chunk}=await uploadCase(t,sample(6).subarray(0,200));
 assert.equal((await call(0,'PUT',Buffer.alloc(CHUNK+1))).status,413);
 assert.equal((await call(0,'PUT',Buffer.alloc(10))).status,409);
 const bad=Buffer.from(chunk(0));bad[33]^=1;
 assert.equal((await call(0,'PUT',bad)).status,200);
 assert.equal((await call('finish','POST')).status,422);
 assert.equal((await request(file,buyer)).status,404);
});
test('P7 HTTP: revoke during upload',async t=>{
 const {owner,buyer,file,call,chunk}=await uploadCase(t);
 assert.equal((await call(0,'PUT',chunk(0))).status,200);
 assert.equal((await request(file,owner,'DELETE')).status,204);
 assert.equal((await call(1,'PUT',chunk(1))).status,404);
 assert.equal((await call('finish','POST')).status,404);
 assert.equal((await request(file,buyer)).status,404);
});
test('P7 HTTP: client page and metadata respect recipient and expiry',async t=>{
 let time=Date.now();
 const lab=await startLab({now:()=>time});t.after(()=>lab.close());
 const owner=lab.session(),buyer=lab.session(),other=lab.session();
 const file=lab.prepare(owner,buyer,sample(9));
 const get=(part,token)=>fetch(file.url+'/'+part,{headers:{authorization:token}});
 for(const part of ['info','client']){
  assert.equal((await get(part,other)).status,404);
  const r=await get(part,buyer);
  assert.equal(r.status,200);
  assert.match(r.headers.get('cache-control'),/no-store/);
  if(part==='info')assert.deepEqual(await r.json(),file.meta);
  else assert.ok(!(await r.text()).includes(buyer));
 }
 time=file.meta.expiresAt;
 const page=await get('client',buyer);
 assert.equal(page.status,404);
 assert.match(await page.text(),/Solicita un nuevo enlace/);
 assert.equal((await get('info',buyer)).status,404);
});

test('P7 loopback drops expired reservations without waiting for their link to reopen',async t=>{
 let time=Date.now();
 const lab=await startLab({now:()=>time});t.after(()=>lab.close());
 const owner=lab.session(),recipient=lab.session(),bytes=sample(7);
 const expired=lab.prepare(owner,recipient,bytes,7);
 const pending=lab.reserve(owner,recipient,{bytes:bytes.length,sha256:hash(bytes)},7);
 const live=lab.prepare(owner,recipient,bytes,30);
 assert.equal(lab.activeReservations(),3);
 time=expired.meta.expiresAt;
 const current=await request(live,recipient);
 assert.equal(current.status,200);
 await current.arrayBuffer();
 assert.equal(lab.activeReservations(),1);
 assert.equal((await request(expired,recipient)).status,404);
 assert.equal((await request(pending,owner,'DELETE')).status,404);
});
