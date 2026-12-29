/* QA-10: quién retiene cada Inicio cerrado. Cuenta altas en objetos globales por apertura + camino de retención (heap snapshot). */
const {boot,run,OUT}=require('./lib.cjs');const fs=require('fs');
run(async()=>{const {page,ctx,w,stop}=await boot();const c=await ctx.newCDPSession(page);await c.send('HeapProfiler.enable');await c.send('Performance.enable');
 const m=async()=>{for(let i=0;i<3;i++)await c.send('HeapProfiler.collectGarbage');const p=Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));return [p.Nodes,p.JSEventListeners].join('/');};
 const abre=()=>page.evaluate(async()=>{document.getElementById('welcomeBtn').click();await new Promise(r=>setTimeout(r,700));});
 const cierra=()=>page.keyboard.press('Escape');
 await abre();await cierra();await page.waitForTimeout(300);
 await page.evaluate(()=>{window.__L=[];const o=EventTarget.prototype.addEventListener;EventTarget.prototype.addEventListener=function(t,f,op){if(this===window||this===document||this===document.body||this===document.documentElement||this instanceof MediaQueryList||(this instanceof Element&&this.isConnected&&!this.closest('#welcomeDialog')))__L.push(['listener',this.id||this.constructor.name,t,new Error().stack.split('\n').slice(2,5).map(s=>s.trim().replace(/http.*?\/js\//,'js/')).join(' < ')]);return o.call(this,t,f,op);};
  for(const n of ['MutationObserver','ResizeObserver','IntersectionObserver']){const O=window[n];const ob=O.prototype.observe;O.prototype.observe=function(...a){__L.push([n,a[0].id||a[0].tagName,'',new Error().stack.split('\n').slice(2,4).map(s=>s.trim().replace(/http.*?\/js\//,'js/')).join(' < ')]);return ob.apply(this,a);};}});
 console.log('antes',await m());
 for(let k=0;k<4;k++){await page.evaluate(()=>{__L.length=0});await abre();await cierra();await page.waitForTimeout(400);console.log('apertura',k+1,await m());}
 (await page.evaluate(()=>__L)).forEach(l=>console.log(' ',l.join(' | ').slice(0,330)));
 let s='';c.on('HeapProfiler.addHeapSnapshotChunk',e=>s+=e.chunk);await c.send('HeapProfiler.takeHeapSnapshot',{});const g=JSON.parse(s),S=g.strings,N=g.nodes,E=g.edges,nf=g.snapshot.meta.node_fields.length,ef=3,cn=N.length/nf;
 const et=g.snapshot.meta.edge_types[0],par=new Int32Array(cn).fill(-1),pe=new Int32Array(cn),first=new Int32Array(cn+1);let a=0;for(let i=0;i<cn;i++){first[i]=a;a+=N[i*nf+4]*ef;}first[cn]=a;
 const q=[0];par[0]=0;for(let h=0;h<q.length;h++){const i=q[h];for(let e=first[i];e<first[i+1];e+=ef){if(et[E[e]]==='weak')continue;const t=E[e+2]/nf;if(par[t]<0){par[t]=i;pe[t]=e;q.push(t);}}}
 const nm=i=>S[N[i*nf+1]].slice(0,60);const en=e=>['element','hidden'].includes(et[E[e]])?'['+E[e+1]+']':S[E[e+1]];const caminos={};
 for(let i=0;i<cn;i++){if(N[i*nf+6]===2&&/^(Detached )?<(section|article|canvas|header|main)/.test(nm(i))&&par[i]>=0){const p=[];for(let j=i,k=0;j&&k<14;k++){p.push(en(pe[j])+'->'+nm(j));j=par[j];}const key=p.slice(1).reverse().join(' ').slice(0,900);caminos[key]=(caminos[key]||0)+1;}}
 Object.entries(caminos).sort((a,b)=>b[1]-a[1]).slice(0,6).forEach(([k,n])=>console.log(n,k));
 console.log(w);await stop();});
