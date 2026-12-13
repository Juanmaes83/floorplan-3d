'use strict';
// Windows only. Supply a completed project service folder, not a CLI directory.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {createInterface}=require('node:readline');
const assert=require('node:assert/strict');
const hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const [src,room,base]=process.argv.slice(2);
async function exercise(browser,project,dir,change){
  const child=spawn('python',['-B',path.join(__dirname,'servicio.py'),project,dir,'--room',room,
    '--port','0','--blender',path.join(dir,'never-render.exe')],{stdio:['ignore','pipe','inherit']});
  const exit=once(child,'exit');
  try{
    const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();
    const url=(await lines.next()).value;
    assert.match(url,/^http:\/\/127\.0\.0\.1:\d+$/);
    const key=(await lines.next()).value.split(' ').pop();
    const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true});
    assert.equal((await page.request.get(url+'/salon.mp4')).status(),403);
    await page.goto(url);
    await page.fill('input',key);
    await page.click('button');
    await page.waitForSelector('#start');
    assert.match(await page.textContent('h1'),/Estancia 360/);
    if(change){
      fs.appendFileSync(project,' ');
      const response=page.waitForResponse(r=>r.url()===url+'/generate');
      await page.click('#start');
      assert.equal((await response).status(),412);
      await page.waitForSelector('text=Ha cambiado el proyecto');
      assert.equal(fs.readdirSync(dir).filter(n=>n.startsWith('attempt-')).length,0);
      console.log('PASS revised input blocked before rendering');
    }else{
      await page.waitForSelector('#files');
      const attempts=fs.readdirSync(dir).filter(n=>n.startsWith('attempt-'));
      assert.equal(attempts.length,1);
      const job=JSON.parse(fs.readFileSync(path.join(dir,attempts[0],'delivery','job.json')));
      assert.equal(job.revision,hash(fs.readFileSync(project)));
      assert.equal(job.room,room);
      for(const name of ['Salon360.html','salon.mp4','salon-preview.mp4']){
        const download=page.waitForEvent('download');
        await page.click('a[href="/'+name+'"]');
        const result=await download;
        assert.equal(hash(fs.readFileSync(await result.path())),job.outputs[name]);
        console.log('PASS verified mobile download',name);
      }
    }
    await page.close();
  }finally{child.kill();await exit}
}
(async()=>{
  const browser=await require('playwright').chromium.launch({executablePath:process.env.CHROME});
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'p12-check-'));
  try{
    const copy=path.join(tmp,'copy.json');
    fs.copyFileSync(src,copy);
    await exercise(browser,copy,path.join(tmp,'empty'),true);
    if(base)await exercise(browser,src,base,false);
  }finally{await browser.close();fs.rmSync(tmp,{recursive:true,force:true})}
})().catch(err=>{console.error(err);process.exitCode=1});
