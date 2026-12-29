const {boot,run,OUT}=require('./lib.cjs');
run(async()=>{const {page,w,stop}=await boot();await page.click('#workArea-deliver');await page.waitForTimeout(3500);
 await page.screenshot({path:OUT+'/e0.png',fullPage:false});
 console.log(await page.evaluate(()=>[...document.querySelectorAll('#professionalWorkspace [data-entrega-code]')].map(c=>c.dataset.entregaCode+' «'+(c.querySelector('h3,h4,h5')?.textContent)+'» ['+[...c.querySelectorAll('button')].map(b=>(b.id?'#'+b.id:'')+(b.dataset.route?'@'+b.dataset.route:'')+b.textContent.trim()+(b.disabled?'(x)':'')).join(' | ')+'] '+(c.querySelector('.perla-pill,.professional-state')?.textContent||'')).join('\n')));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('#professionalWorkspace button')].filter(b=>!b.closest('[data-entrega-code]')&&b.checkVisibility()).map(b=>b.id+':'+b.textContent.trim()).join(' | ')));
 console.log(await page.evaluate(()=>document.querySelector('#professionalWorkspace').innerText.slice(0,6000)));
 console.log(w);await stop();});
