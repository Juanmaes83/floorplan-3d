// Cada ruta de las áreas: abre con teclado (Enter), sonda del diálogo, Escape y devolución de foco. Uso: node dialogos.cjs 390x844 [analyze,budget,deliver]
const fs=require('node:fs'),[w,h]=(process.argv[2]||'1440x900').split('x').map(Number),areas=(process.argv[3]||'analyze,budget,deliver').split(','),touch=w<1200;
const dir='output/qa/dlg-'+w+'x'+h;fs.mkdirSync(dir,{recursive:true});
const inspect=()=>{
 const d=[...document.querySelectorAll('dialog[open]')].at(-1);if(!d)return {dlg:'',foc:document.activeElement?.id||document.activeElement?.dataset?.route||document.activeElement?.tagName};
 const o={dlg:d.id||d.className,rol:d.getAttribute('aria-label')||d.getAttribute('aria-labelledby')||'SIN NOMBRE',focDentro:d.contains(document.activeElement)},dr=d.getBoundingClientRect();
 const vis=e=>e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true});
 const box=[...d.querySelectorAll('*'),d].filter(e=>e.scrollWidth>e.clientWidth+3&&/auto|scroll/.test(getComputedStyle(e).overflowX)&&vis(e)&&e.clientWidth>40);if(box.length)o.scrollX=box.slice(0,3).map(e=>(e.id||e.className||e.tagName)+` ${e.scrollWidth}>${e.clientWidth}`);
 const close=[...d.querySelectorAll('button,a')].filter(b=>vis(b)&&/^(cerrar|volver|×|✕|← volver.*|cancelar)$/i.test((b.innerText||b.getAttribute('aria-label')||'').trim()));o.cerrar=close.map(b=>{const r=b.getBoundingClientRect(),q=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return (b.innerText.trim()||b.ariaLabel)+(r.bottom<0||r.top>innerHeight||r.right>innerWidth||r.right>dr.right?' FUERA':'')+(q&&b.contains(q)?'':' tapado')+(b.scrollWidth>b.clientWidth+1?' cortado':'');});
 const as=d.querySelector('#assistantAccess');if(as&&vis(as)){const r=as.getBoundingClientRect(),c=getComputedStyle(as);if(c.position==='sticky'){const under=[...d.querySelectorAll('*')].filter(e=>e!==as&&!e.contains(as)&&!e.children.length&&e.innerText?.trim()&&vis(e)&&e.getBoundingClientRect().top>=r.bottom-2&&e.getBoundingClientRect().top<Math.min(innerHeight,dr.bottom)-4).length;o.asist='hueco inferior '+Math.round(Math.min(innerHeight,dr.bottom)-r.bottom)+' con '+under+' textos debajo; padB '+getComputedStyle(d).paddingBottom;
  const t=[...d.querySelectorAll('button,a[href],input,select')].filter(b=>vis(b)&&!as.contains(b)).filter(b=>{const q=b.getBoundingClientRect();return q.width&&q.left<r.right-2&&q.right>r.left+2&&q.top<r.bottom-2&&q.bottom>r.top+2;}).map(b=>(b.innerText||b.id).trim().slice(0,30));if(t.length)o.tapaAsist=t;}}
 const L=c=>{const v=c.map(x=>(x/=255)<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2];},rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number),bad=new Set;
 const tw=document.createTreeWalker(d,NodeFilter.SHOW_TEXT);for(let n;n=tw.nextNode();){const e=n.parentElement,t=n.data.trim();if(!t||e.closest('svg,script,style,option,:disabled')||!vis(e))continue;const c=getComputedStyle(e),f=rgb(c.color);let b=null;for(let p=e;p;p=p.parentElement){const q=getComputedStyle(p);if(q.backgroundImage!=='none')break;const g=rgb(q.backgroundColor);if(g.length===3||g[3]===1){b=g;break;}if(g[3]>0)break;}
  if(!b||(f[3]??1)<1)continue;const [x,y]=[L(f),L(b)].sort((a,z)=>z-a),k=(x+.05)/(y+.05),px=parseFloat(c.fontSize),big=px>=24||px>=18.66&&+c.fontWeight>=700;if(k<(big?3:4.5))bad.add(`${k.toFixed(2)} ${c.color}/${b} «${t.slice(0,30)}»`);}
 if(bad.size)o.contraste=[...bad].slice(0,6);
 o.sinNombre=[...d.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,summary')].filter(e=>vis(e)&&!(e.ariaLabel||e.getAttribute('aria-labelledby')||e.innerText?.trim()||e.title||[...(e.labels||[])].some(l=>l.innerText.trim())||e.placeholder||e.querySelector('img[alt]:not([alt=""])'))).map(e=>e.outerHTML.slice(0,90));if(!o.sinNombre.length)delete o.sinNombre;
 return o;
};
(async()=>{const kit=await require('../../tests/ux07/kit.cjs').start();
 const ctx=await kit.browser.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,locale:'es-ES',acceptDownloads:true});
 await ctx.route('**/*',r=>r.request().url().startsWith(kit.base)||/^(blob|data):/.test(r.request().url())?r.continue():r.abort());
 const p=await ctx.newPage(),errs=[];p.setDefaultTimeout(20000);p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{errs.push('nativo:'+d.message().slice(0,60));d.dismiss();});
 await p.goto(kit.base);await p.waitForSelector('html[data-editor-ready=true] #welcomeExample');await p.locator('#welcomeExample').click({noWaitAfter:true});await p.waitForTimeout(800);
 for(const a of areas){await p.evaluate(a=>FloorPlanProfessionalUI.open(a),a);await p.waitForTimeout(500);
  const routes=await p.evaluate(()=>[...new Set([...document.querySelectorAll('#professionalWorkspace [data-route]')].filter(b=>b.checkVisibility()&&!b.disabled).map(b=>b.dataset.route))]);
  for(const r of routes){try{
   if(!await p.evaluate(a=>{const w=document.querySelector('#professionalWorkspace');return !!w?.checkVisibility()&&w.dataset.area===a;},a).catch(()=>false)){await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();}).catch(()=>{});if(!p.url().startsWith(kit.base)||!await p.evaluate(()=>!!window.FloorPlanProfessionalUI)){await p.goto(kit.base);await p.waitForSelector('html[data-editor-ready=true]');}await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});await p.evaluate(a=>FloorPlanProfessionalUI.open(a),a);await p.waitForTimeout(400);}
   const b=p.locator(`#professionalWorkspace [data-route="${r}"]`).filter({visible:true}).first();await b.focus();await p.keyboard.press('Enter');await p.waitForTimeout(1300);
   const o=await p.evaluate(inspect);await p.screenshot({path:`${dir}/${a}-${r}.jpg`,type:'jpeg',quality:60});
   if(o.dlg){await p.keyboard.press('Escape');await p.waitForTimeout(350);const z=await p.evaluate(()=>({abierto:[...document.querySelectorAll('dialog[open]')].map(d=>d.id||d.className).join(),foco:document.activeElement?.dataset?.route||document.activeElement?.id||document.activeElement?.tagName}));o.esc=z.abierto?'SIGUE '+z.abierto:'ok';if(z.foco!==r)o.focoTras=z.foco;if(z.abierto)await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();});}
   if(errs.length)o.errores=errs.splice(0);console.log(a,r,JSON.stringify(o));
  }catch(e){console.log(a,r,'EXC',e.message.split('\n')[0]);}}
 }
 await kit.stop();process.exit(0);})().catch(e=>{console.error(e.message);process.exit(1);});
