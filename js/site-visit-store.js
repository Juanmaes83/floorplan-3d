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
    const convertItem=item=>({...item,files:Object.fromEntries(
      Object.entries(item.files).map(([kind,file])=>[kind,convert(file)]))});
    return {...record,items:record.items.map(convertItem),...(record.notes?{notes:record.notes.map(convertItem)}:{})};
  }
  async function encode(record) {
    const files=[...record.items,...(record.notes||[])].flatMap(i=>Object.values(i.files));
    if(files.reduce((n,f)=>n+f.blob.size,0)>48*1024*1024)throw Error('capacity');
    const data=new Map();
    for(const f of files)data.set(f,{id:f.id,type:f.blob.type,bytes:await f.blob.arrayBuffer()});
    return attachments(record,f=>data.get(f));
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
            if (result.sequence!==change.previous.sequence+1) throw Error('conflict');
            store.put(change.encoded);
          } catch(e) { failure=e; tx.abort(); }
        };
      });
    } finally { db.close(); }
  }
  window.RubikSiteVisitStore = {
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
