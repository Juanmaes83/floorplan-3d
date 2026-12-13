'use strict';
// A single local publication per operator window. Credentials stay in Node.
const {startLab}=require('./original-http.cjs');
const {hash,CHUNK,MAX}=require('./original.cjs');
async function localDelivery(browser,production,url,current){
  let lab,owner,recipient,publication,digest,client,busy=false,closed=false;
  async function close(){
    closed=true;
    if(lab)await lab.close();
  }
  async function request(path,method='GET',body){
    const res=await fetch(publication.url+path,{method,headers:{authorization:owner},body,redirect:'error'});
    if(!res.ok)throw Error('delivery');
    return res.status===204?null:res.json();
  }
  async function stillCurrent(){
    if(closed)return false;
    let valid=false;
    try{valid=await current();}
    finally{
      // Only abandon a draft. An already-delivered link has its own explicit withdrawal.
      if(!valid&&!closed&&publication&&!client){
        await request('','DELETE');
        publication=digest=recipient=null;
      }
    }
    return valid&&!closed;
  }
  async function view(){
    if(client&&!client.isClosed()){await client.bringToFront();return;}
    const tab=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block',acceptDownloads:true});
    const origin=new URL(publication.url).origin,token=recipient;
    await tab.route('**/*',route=>{
      const req=route.request();
      if(new URL(req.url()).origin!==origin||req.method()!=='GET')return route.abort();
      return route.continue({headers:{...req.headers(),authorization:token}});
    });
    await tab.goto(publication.url+'/client');
    client=tab;
  }
  await production.exposeBinding('rubikLocalDelivery',async({frame},action)=>{
    if(closed||busy||frame!==production.mainFrame()||frame.url()!==url+'/')return 'blocked';
    busy=true;
    try{
      if(action==='revoke'&&publication){
        await request('','DELETE');
        publication=digest=client=null;
        return 'revoked';
      }
      if(action!=='prepare'||!await stillCurrent())return 'blocked';
      const response=await production.request.get(url+'/salon.mp4',{maxRedirects:0});
      let bytes;
      try{
        if(response.status()!==200||!response.headers()['content-disposition']?.includes('salon.mp4'))return 'blocked';
        if(Number(response.headers()['content-length'])>MAX)return 'large';
        bytes=await response.body();
      }finally{await response.dispose();}
      if(bytes.length>MAX)return 'large';
      const sha256=hash(bytes);
      if(!lab){
        lab=await startLab();
        if(closed){await lab.close();return 'blocked';}
        owner=lab.session();
      }
      if(!publication){
        recipient=lab.session();
        publication=lab.reserve(owner,recipient,{bytes:bytes.length,sha256});
        digest=sha256;
      }
      if(digest!==sha256)return 'blocked';
      const progress=await request('/progress');
      for(let i=progress.next;i*CHUNK<bytes.length;i++){
        await request('/'+i,'PUT',bytes.subarray(i*CHUNK,(i+1)*CHUNK));
      }
      if(!await stillCurrent())return 'blocked';
      const meta=await request('/finish','POST');
      if(meta.sha256!==digest||meta.bytes!==bytes.length)throw Error('integrity');
      if(!await stillCurrent())return 'blocked';
      await view();return 'ready';
    }catch{return 'retry';}
    finally{busy=false;}
  });
  return {close,client:()=>client};
}
module.exports={localDelivery};
