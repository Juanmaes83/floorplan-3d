'use strict';
const path=require('node:path');process.chdir(path.resolve(__dirname,'..','..'));
const kit=require('../../tests/ux07/kit.cjs');
const LIB='rubik-sota-project-library-v1',STORE='rubik-sota-floorplan-project-v1',BUD='rubik-budget-v1';
// Diferencias campo a campo entre dos valores JSON
function diff(a,b,p='',out=[]){if(out.length>40)return out;
 if(a===b)return out;if(typeof a!=='object'||typeof b!=='object'||!a||!b||Array.isArray(a)!==Array.isArray(b)){out.push(`${p}: ${JSON.stringify(a)?.slice(0,80)} -> ${JSON.stringify(b)?.slice(0,80)}`);return out;}
 for(const k of new Set([...Object.keys(a),...Object.keys(b)]))diff(a[k],b[k],p+'/'+k,out);return out;}
async function boot(env,{context,seed=null,example=false,url=''}={}){
 context=context||await env.browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});const page=await context.newPage();page.setDefaultTimeout(20000);
 page.errors=[];page.toasts=[];page.on('pageerror',e=>page.errors.push(e.message));page.on('dialog',d=>{page.dialogs=(page.dialogs||[]);page.dialogs.push(d.type()+': '+d.message());d.accept();});
 if(seed)await page.addInitScript(s=>{if(sessionStorage.getItem('qa'))return;sessionStorage.setItem('qa','1');for(const[k,v]of Object.entries(s))localStorage.setItem(k,v);},seed);
 await page.goto(env.base+url);await ready(page);if(example)await page.click('#welcomeExample').catch(()=>{});return page;}
async function ready(page){await page.waitForFunction(()=>document.documentElement.dataset.editorReady!=='loading'&&document.documentElement.dataset.editorReady,{timeout:30000});
 await page.evaluate(()=>{window.__t=[];const t=document.querySelector('#toast');if(t){if(t.textContent.trim())window.__t.push(t.textContent.trim());new MutationObserver(()=>{const x=t.textContent.trim();if(x&&window.__t.at(-1)!==x)window.__t.push(x);}).observe(t,{childList:true,characterData:true,subtree:true});}});}
const proj=p=>p.evaluate(()=>JSON.parse(JSON.stringify(FloorPlanApp.project)));
const ls=(p,k)=>p.evaluate(k=>localStorage.getItem(k),k);
const toasts=p=>p.evaluate(()=>window.__t);
const reload=async p=>{await p.reload();await ready(p);};
async function run(fn){const env=await kit.start();const t=setTimeout(()=>{console.log('TIMEOUT');process.exit(2);},110000);try{await fn(env);}catch(e){console.log('EXC',e.stack);}finally{clearTimeout(t);await env.stop();}}
module.exports={LIB,STORE,BUD,diff,boot,ready,proj,ls,toasts,reload,run};
