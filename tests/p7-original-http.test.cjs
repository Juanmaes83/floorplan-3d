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
