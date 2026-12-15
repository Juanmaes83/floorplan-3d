/* Private sidecar. Metadata + original file bytes commit in one transaction. The project
   image collector cannot preserve attachments outside the project image manifest. */
(function() {
  'use strict';
  const core = window.RubikSiteVisitCore;
  let upgraded = false;
  function connect() {
    return new Promise((resolve,reject)=>{
      if (upgraded) return reject(Error('reload'));
      window.FloorPlanSchemaEpoch.check();
      const r = indexedDB.open('rubik-site-visits',1);
      r.onupgradeneeded = ()=>{
        try { window.FloorPlanSchemaEpoch.check(); r.result.createObjectStore('visits',{keyPath:'key'}); }
        catch { r.transaction.abort(); }
      };
      r.onblocked = ()=>reject(Error('reload'));
      r.onerror = ()=>reject(r.error);
      r.onsuccess = ()=>{
        const db = r.result;
        db.onversionchange = ()=>{ upgraded=true; db.close(); };
        resolve(db);
      };
    });
  }
  // A deleted and re-created visit may again be at v1. Its first record has a different UUID.
  function matches(a,b) { return a.key===b.key && a.sequence===b.sequence && a.items[0]?.id===b.items[0]?.id && a.notes?.[0]?.id===b.notes?.[0]?.id; }
  // Some WebKit sessions reject a Blob in IndexedDB. Read bytes before the
  // transaction starts so waiting for a file cannot auto-commit the transaction.
  function attachments(record,convert) {
    const convertFiles=files=>Object.fromEntries(Object.entries(files).map(([kind,file])=>[kind,convert(file)]));
    const convertItem=item=>({...item,files:convertFiles(item.files),
      ...(item.history?{history:item.history.map(h=>h.files?{...h,files:convertFiles(h.files)}:h)}:{})});
    return {...record,items:record.items.map(convertItem),...(record.notes?{notes:record.notes.map(convertItem)}:{})};
  }
  async function encode(record) {
    const files=[...record.items,...(record.notes||[])].flatMap(i=>[i,...(i.history||[])].flatMap(h=>Object.values(h.files||{})));
    const unique=[...new Map(files.map(f=>[f.id,f])).values()];
    if(unique.reduce((n,f)=>n+f.blob.size,0)>48*1024*1024)throw Error('capacity');
    const data=new Map();
    for(const f of unique)data.set(f.id,{id:f.id,type:f.blob.type,bytes:await f.blob.arrayBuffer()});
    return attachments(record,f=>data.get(f.id));
  }
  function decode(record) {
    return attachments(record,f=>{
      if(f.blob instanceof Blob)return f; // records from the original preview
      if(!(f.bytes instanceof ArrayBuffer)||!f.bytes.byteLength||typeof f.type!=='string')throw Error('invalid');
      return {id:f.id,blob:new Blob([f.bytes],{type:f.type})};
    });
  }
  async function access(key, change) {
    const db = await connect();
    try {
      if (change) window.FloorPlanSchemaEpoch.check();
      return await new Promise((resolve,reject)=>{
        const tx = db.transaction('visits',change?'readwrite':'readonly');
        const store = tx.objectStore('visits');
        let result, failure;
        tx.oncomplete = ()=>{if(change)window.FloorPlanSchemaEpoch.recordWriter();resolve(result);};
        tx.onabort = ()=>reject(failure || tx.error || Error('write'));
        const request = store.get(key);
        request.onsuccess = ()=>{
          try {
            result = core.read(request.result,key);
            if (!change) {result=decode(result);return;}
            window.FloorPlanSchemaEpoch.check();
            if (!change.active() || !matches(result,change.previous)) throw Error('conflict');
            if (change.remove) {store.delete(key);return;}
            result = core.read(change.next,key);
            if (result.sequence!==change.previous.sequence+1 && !(change.previous.sequence===0 && result.importedSequence===result.sequence)) throw Error('conflict');
            store.put(change.encoded);
          } catch(e) { failure=e; tx.abort(); }
        };
      });
    } finally { db.close(); }
  }
  // Private handoff. A random key is shown separately. Bind the encrypted
  // packet to the project floor and revision, never to a browser library slot.
  function context(key,revision){
    return new TextEncoder().encode(JSON.stringify(['visit-1',JSON.parse(key)[1],revision]));
  }
  async function backup(record,revision){
    const files=new Map(),parts=[];
    let offset=0;
    const manifest=attachments(record,f=>{
      if(!files.has(f.id)){
        files.set(f.id,{id:f.id,type:f.blob.type,offset,length:f.blob.size});
        offset+=f.blob.size;parts.push(f.blob);
      }
      return files.get(f.id);
    });
    const data=new TextEncoder().encode(JSON.stringify(manifest));
    if(data.length>2**20)throw Error('capacity');
    const size=new DataView(new ArrayBuffer(4));size.setUint32(0,data.length);
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt']);
    const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:context(record.key,revision)},key,
      await new Blob([size,data,...parts]).arrayBuffer());
    const code=btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey('raw',key))));
    return {code,blob:new Blob([iv,cipher],{type:'application/octet-stream'})};
  }
  async function restore(file,code,empty,revision){
    if(empty.sequence||file.size>50*1024*1024||code.length!==44)throw Error('packet');
    try{
      const data=await file.arrayBuffer();
      const key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(code),c=>c.charCodeAt(0)),'AES-GCM',false,['decrypt']);
      const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12),additionalData:context(empty.key,revision)},key,data.slice(12));
      const start=4+new DataView(raw).getUint32(0);
      if(start>2**20+4||start>raw.byteLength)throw Error();
      const meta=JSON.parse(new TextDecoder().decode(raw.slice(4,start)));
      if(!Number.isSafeInteger(meta.sequence)||meta.sequence<1||JSON.parse(meta.key)[1]!==JSON.parse(empty.key)[1])throw Error();
      for(const row of [...meta.items,...(meta.notes||[])]){
        for(const entry of [row,...(row.history||[])]){
          for(const [type,file] of Object.entries(entry.files||{})){
            if(['manufacturerPdf','offerPdf'].includes(type)){if(file.type!=='application/pdf')throw Error();}
            else if(!['audio','sketch','photo','detailPhoto'].includes(type)||!file.type.startsWith(type==='audio'?'audio/':'image/'))throw Error();
          }
        }
      }
      const cache=new Map();
      let total=0;
      const result=attachments(meta,f=>{
        const {id,offset,length,type}=f;
        if(!id||typeof id!=='string'||!Number.isInteger(offset)||offset<0||!Number.isInteger(length)||length<=0||
           length>10*1024*1024||start+offset+length>raw.byteLength||typeof type!=='string'||
           !/^(?:application\/pdf|image\/(?:png|jpeg|webp)|audio\/[a-z0-9.+-]+(?:;[^\r\n]*)?)$/i.test(type))throw Error();
        if(cache.has(id)){
          const saved=cache.get(id);
          if(saved.offset!==offset||saved.length!==length||saved.type!==type)throw Error();
          return saved;
        }
        total+=length;if(total>48*1024*1024)throw Error();
        const saved={id,offset,length,type,blob:new Blob([raw.slice(start+offset,start+offset+length)],{type})};
        cache.set(id,saved);return saved;
      });
      return core.read({...result,key:empty.key,importedSequence:meta.sequence},empty.key);
    }catch{throw Error('packet');}
  }
  window.RubikSiteVisitStore = {
    backup,restore,
    matches,
    async removeEntry(id) {
      if(typeof indexedDB.databases==='function' && !(await indexedDB.databases()).some(d=>d.name==='rubik-site-visits'))return;
      const db=await connect();
      try {
        window.FloorPlanSchemaEpoch.check();
        await new Promise((resolve,reject)=>{
          const tx=db.transaction('visits','readwrite'), store=tx.objectStore('visits');
          tx.oncomplete=()=>{window.FloorPlanSchemaEpoch.recordWriter();resolve();};
          tx.onabort=()=>reject(tx.error || Error('write'));
          const keys=store.getAllKeys();
          keys.onsuccess=()=>{
            try {
              window.FloorPlanSchemaEpoch.check();
              for (const key of keys.result) if (JSON.parse(key)[0]===id) store.delete(key);
            } catch { tx.abort(); }
          };
        });
      } finally { db.close(); }
    },
    async has(key) {
      if(typeof indexedDB.databases==='function' && !(await indexedDB.databases()).some(d=>d.name==='rubik-site-visits'))return false;
      const db=await connect();
      try {
        return await new Promise((resolve,reject)=>{
          const r=db.transaction('visits').objectStore('visits').count(key);
          r.onsuccess=()=>resolve(r.result>0);r.onerror=()=>reject(r.error);
        });
      } finally {db.close();}
    },
    read:key=>access(key),
    async write(next,previous,active){
      window.FloorPlanSchemaEpoch.check();
      const encoded=await encode(next);
      return access(next.key,{next,encoded,previous,active});
    },
    remove:(record,active)=>access(record.key,{previous:record,remove:true,active})
  };
})();
