const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const [width,height] of [[390,844],[844,390],[768,1024],[960,600],[1440,900]]){
   const touch=width<1000,size={width,height},dir='output/board-focus/'+width;
   const ctx=await b.newContext({viewport:size,hasTouch:touch,isMobile:touch,locale:'es-ES',recordVideo:{dir,size}});
   try{
    const p=await ctx.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(7500);
    const press=sel=>touch?p.tap(sel):p.click(sel);
    const expectFocus=sel=>p.waitForFunction(s=>document.activeElement?.matches(s),sel);
    await p.goto(process.env.MOD_URL||'http://127.0.0.1:8197/');
    await press('#welcomeExample');
    await p.evaluate(()=>FloorPlanMoodboardUI.open());
    await press('#palettePreviewBtn');await expectFocus('#paletteOpen');
    const data=await p.evaluate(()=>{
     const c=document.createElement('canvas');c.width=320;c.height=200;
     const g=c.getContext('2d');
     ['#783B4B','#C7B4A0','#E4DDCA','#64908B'].forEach((a,i)=>{g.fillStyle=a;g.fillRect(i*80,0,80,200);});
     return c.toDataURL().split(',')[1];
    });
    const [chooser]=await Promise.all([p.waitForEvent('filechooser'),press('#paletteOpen')]);
    await chooser.setFiles({name:'colores.png',mimeType:'image/png',buffer:Buffer.from(data,'base64')});
    await p.waitForSelector('#paletteCanvas');
    await p.check('[data-sample-include="0"]');
    const name='[data-sample-name="0"]';
    await p.fill(name,'');await press('#palettePreviewBtn');await expectFocus(name);
    await p.fill(name,'Cerámica vino');await press('#palettePreviewBtn');await expectFocus('#palettePreview');
    await p.waitForFunction(()=>document.querySelector('#palettePreview')?.naturalWidth>0);
    await p.waitForFunction(()=>{
     const img=document.querySelector('#palettePreview'),box=img.getBoundingClientRect();
     const bounds=img.closest('dialog').getBoundingClientRect();
     return box.top>=bounds.top-1&&box.bottom<=bounds.bottom+1;
    });
    assert.ok(await p.isEnabled('#paletteAdd'));
    await p.screenshot({path:dir+'/board.png'});assert.deepEqual(errors,[]);
    console.log('PASS',width);
   }finally{await ctx.close();}
  }
 }finally{await b.close();}
})();
