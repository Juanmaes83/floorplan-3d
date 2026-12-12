const c=require(process.argv[2] || '../../js/pelicula-generar-core.js');
const assert=require('node:assert/strict'),fs=require('node:fs');
for(const name of ['salon.mp4','salon-preview.mp4']){
  const b=fs.readFileSync(name), info=c.inspectMp4(b);
  assert.equal(info.frames,600);
  if(name==='salon.mp4') assert.deepEqual(c.validateOutput(info),[]);
  else {
    assert.equal(info.width,1280);
    assert.equal(info.height,720);
    assert.equal(c.deliveryCheck(b.length).ok,true);
  }
  console.log(name,info,c.deliveryCheck(b.length));
}
