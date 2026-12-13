/* Private sidecar. Metadata + original Blobs commit in one transaction. The project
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
  function matches(a,b) { return a.key===b.key && a.sequence===b.sequence && a.items[0]?.id===b.items[0]?.id; }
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
            if (!change) return;
            window.FloorPlanSchemaEpoch.check();
            if (!change.active() || !matches(result,change.previous)) throw Error('conflict');
            if (change.remove) {store.delete(key);return;}
            result = core.read(change.next,key);
            if (result.sequence!==change.previous.sequence+1) throw Error('conflict');
            const total = result.items.flatMap(i=>Object.values(i.files))
              .reduce((n,f)=>n+f.blob.size,0);
            if (total>48*1024*1024) throw Error('capacity');
            store.put(result);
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
    write:(next,previous,active)=>access(next.key,{next,previous,active}),
    remove:(record,active)=>access(record.key,{previous:record,remove:true,active})
  };
})();
