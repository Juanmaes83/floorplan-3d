// QA-02/03/04/12 · Sonda de anchos: en cada tamaño y pantalla busca desbordamiento, controles tapados o fuera de alcance, texto cortado,
// botones sin nombre y dianas táctiles pequeñas. Uso: node tools/mod-qa/anchos.cjs 320x568,1024x768
const fs=require('node:fs'),out='output/anchos';fs.mkdirSync(out,{recursive:true});
const ALL='320x568 360x740 390x844 412x915 768x1024 844x390 960x540 1024x768 1280x720 1440x900 1920x1080 568x320 1024x600'.split(' ');
const sizes=(process.argv[2]?.split(',')||ALL).map(s=>s.split('x').map(Number));
const probe=touch=>{
 const top=[...document.querySelectorAll('dialog[open]')].at(-1),root=top||document.body,res={},add=(k,e,extra='')=>(res[k]??=[]).push(((e.id?'#'+e.id:'')+' '+(e.getAttribute('data-route')||'')+' '+(e.getAttribute('aria-label')||e.innerText||e.title||e.className||'')).replace(/\s+/g,' ').trim().slice(0,60)+extra);

 const vis=e=>e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&!e.closest('[inert],[aria-hidden=true]');
 const L=c=>{const v=c.map(x=>(x/=255)<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2];},rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number);
 const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);for(let n;n=tw.nextNode();){const e=n.parentElement,t=n.data.trim();if(!t||!e||e.closest('svg,script,style,option,:disabled,[aria-disabled=true]')||!vis(e))continue;const c=getComputedStyle(e),f=rgb(c.color);let b=null;for(let p=e;p;p=p.parentElement){const q=getComputedStyle(p);if(q.backgroundImage!=='none'){b=null;break;}const g=rgb(q.backgroundColor);if(g.length===3||g[3]===1){b=g;break;}if(g[3]>0){b=null;break;}}
  if(!b||(f[3]??1)<1)continue;const [x,y]=[L(f),L(b)].sort((a,z)=>z-a),k=(x+.05)/(y+.05),px=parseFloat(c.fontSize),big=px>=24||px>=18.66&&+c.fontWeight>=700;if(k<(big?3:4.5))add('contraste',e,` ${k.toFixed(2)} ${c.color} sobre ${b} «${t.slice(0,30)}»`);}
 if(document.documentElement.scrollWidth>innerWidth+1)res.desborda=[document.documentElement.scrollWidth+'>'+innerWidth];
 const scroller=(e,axis)=>{for(let p=e.parentElement;p;p=p.parentElement){const o=getComputedStyle(p)['overflow'+axis];if(/auto|scroll/.test(o)&&(axis==='X'?p.scrollWidth>p.clientWidth:p.scrollHeight>p.clientHeight))return p;}const d=document.scrollingElement;return axis==='Y'&&d.scrollHeight>innerHeight&&getComputedStyle(document.body).overflowY!=='hidden'?d:null;};
 for(const e of root.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab]')){
  if(!vis(e))continue;let r=e.getBoundingClientRect();if(r.width<2||r.height<2)continue;
  const name=e.getAttribute('aria-label')||e.getAttribute('aria-labelledby')||e.innerText?.trim()||e.title||e.labels?.length||e.placeholder||e.querySelector('img[alt]:not([alt=""]),svg title');
  if(!name)add('sinNombre',e,' <'+e.outerHTML.slice(0,80)+'>');
  if((r.right>innerWidth+2||r.left<-2)&&!scroller(e,'X')){add('fueraX',e,` ${Math.round(r.left)}..${Math.round(r.right)}`);continue;}
  if((r.top>=innerHeight||r.bottom<=0)&&!scroller(e,'Y')){add('fueraY',e,` y=${Math.round(r.top)}`);continue;}
  if(touch&&(r.width<24||r.height<24)&&!(e.matches('input')&&e.labels?.length)&&getComputedStyle(e).display!=='inline')add('diana<24',e,` ${Math.round(r.width)}x${Math.round(r.height)}`);
  const cs=getComputedStyle(e);if(e.matches('button,summary,[role=tab]')&&e.scrollWidth>e.clientWidth+2&&cs.overflowX!=='visible'&&cs.textOverflow!=='ellipsis')add('textoCortado',e,` ${e.scrollWidth}>${e.clientWidth}`);
  if(e.disabled)continue;e.scrollIntoView({block:'center',inline:'center',behavior:'instant'});r=e.getBoundingClientRect();
  const x=r.left+r.width/2,y=r.top+r.height/2,h=document.elementFromPoint(x,y);
  if(h&&h!==e&&!e.contains(h)&&!h.contains(e)&&!(e.labels&&[...e.labels].some(l=>l.contains(h))))add('tapado',e,' por '+(h.id?'#'+h.id:h.tagName+'.'+String(h.className?.baseVal??h.className).slice(0,40)));
 }
 window.scrollTo(0,0);
 return res;
};
(async()=>{
 const kit=await require('../../tests/ux07/kit.cjs').start(),all={};
 for(const [width,height] of sizes){
  const touch=width<1200,ctx=await kit.browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,locale:'es-ES'});
  await ctx.route('**/*',r=>r.request().url().startsWith(kit.base)||/^(blob|data):/.test(r.request().url())?r.continue():r.abort());
  const p=await ctx.newPage(),errs=[],key=width+'x'+height;p.setDefaultTimeout(60000);p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.dismiss());
  const look=async name=>{await p.waitForTimeout(500);const r=await p.evaluate(probe,touch);if(errs.length)r.errores=errs.splice(0);if(Object.keys(r).length)(all[key]??={})[name]=r;await p.evaluate(()=>{document.scrollingElement.scrollTop=0;});await p.screenshot({path:`${out}/${key}-${name}.jpg`,type:'jpeg',quality:60});};
  await p.goto(kit.base);await p.waitForSelector('html[data-editor-ready=true] #welcomeExample');await look('home');
  await p.locator('#welcomeExample').click();await p.waitForTimeout(500);await look('2d');
  await p.locator('[data-view="3d"]').filter({visible:true}).first().click({noWaitAfter:true});await p.waitForTimeout(2500);await look('3d');
  for(const area of ['analyze','budget','deliver']){await p.evaluate(a=>FloorPlanProfessionalUI.open(a),area);await look(area);}
  await ctx.close();
 }
 await kit.stop();fs.writeFileSync(`${out}/${sizes.map(s=>s.join('x')).join('_').slice(0,60)}.json`,JSON.stringify(all,null,1));
 for(const [k,v] of Object.entries(all))for(const [n,r] of Object.entries(v))for(const [t,l] of Object.entries(r))console.log(k,n,t,l.length,JSON.stringify([...new Set(l)].slice(0,12)));
})().catch(e=>{console.error(e.message.slice(0,300));process.exit(1);});
