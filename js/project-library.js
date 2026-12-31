/* Local project collection. Canonical project validation stays in FloorPlanCore. */
(function(root){
  const Core=typeof module==='object'?require('./project-core.js'):root.FloorPlanCore;
  const Building=typeof module==='object'?require('./building-core.js'):root.FloorPlanBuilding;
  // A building entry {kind:'building',building,activeLevelId} stores the whole building as one unit. The editor always
  // works on the active level's 1.x project; project()/save() address that level and never the container.
  const KEY='rubik-sota-project-library-v1';
  // Phase C (D-C1): an entry may carry `variantOf` = id of another *library entry* (never a project/entity id).
  // It is local collection metadata only: it is not part of FloorPlanProjectV1 and never travels in exported JSON.
  const MAX_VARIANTS=2,NAME_MAX=120;
  /* IDENTITY CONTRACT (consolidation, P1): one project.id per independent project of the collection — single entries
     and every level of every building. The documents that hang from a project are keyed by that id (the budget
     rubik-budget-v1[project.id], the Assistant log…), so two stored projects with one id would read and write the
     same budget. Three cases are told apart:
     - INTERNAL COPY (duplicate, variant, single project → building): new id, and the budget is FORKED — an
       independent copy of the saved FloorPlanBudgetV1 (prices, own VAT, units, reviews, references) addressed to the
       new id (`subject.id`, `id`). Original and copy never share an economic write again.
     - EXTERNAL IMPORT (a project or building file): the file's id is kept when it is free (portability: its budget
       file still matches) and replaced when it is taken. Nothing is copied from the local project that happened to
       have that id. The file's id is remembered as local metadata `origin.projectId` (never exported), so a review
       by file still answers to the project the file came from.
     - MIGRATION (collections written before this contract): on load, later entries that share an id are
       re-identified and the budget they were already sharing is forked to them (nothing is deleted or invented).
       It runs once: afterwards there is nothing to migrate. If it cannot be written, nothing changes.
     Geometry ids (walls, rooms, objects, levels) are never regenerated here. The budget copy is a storage-level copy
     of the saved document: no amount is computed (that stays in FloorPlanBudget.calculateBudget). */
  const BUDGETS='rubik-budget-v1';
  const projectsIn=e=>e.kind==='building'?e.building.levels.map(l=>l.project):[e.project];
  // Deterministic prj_ + 32 hex from a string (four FNV-1a 32-bit lanes); random when there is nothing to derive from.
  function seedEntryId(from){if(typeof from!=='string'||!from)return Core.id('prj');let out='';
    for(const basis of [0x811c9dc5,0x050c5d1f,0x1b873593,0x27d4eb2f]){let h=basis>>>0;for(const ch of 'entry:'+from){h^=ch.codePointAt(0);h=Math.imul(h,0x01000193)>>>0;}out+=h.toString(16).padStart(8,'0');}
    return 'prj_'+out;}
  // One entry that cannot be read never hides the others: it is set apart inside the same document (`unreadable`), exactly
  // as stored, and tried again on every load. The collection only fails as a whole when no entry can be opened.
  function read(raw){
    const data=JSON.parse(raw);
    if(data.version!==1||!Array.isArray(data.entries)||!data.entries.length)throw Error('Invalid local project collection');
    const ids=new Set(),good=[],bad=[];let first=null;
    const check=e=>{if(typeof e?.id!=='string'||ids.has(e.id)||typeof e.name!=='string'||!e.name.trim()||e.variantOf!==undefined&&typeof e.variantOf!=='string')throw Error('Invalid local project entry');
      if(e.kind==='building'){Building.validate(e.building);if(!e.building.levels.some(l=>l.id===e.activeLevelId))throw Error('Invalid active level');}else Core.validate(e.project);ids.add(e.id);};
    for(const e of [...data.entries,...(Array.isArray(data.unreadable)?data.unreadable:[])])try{check(e);good.push(e);}catch(error){first=first||error;bad.push(e);}
    if(!good.length)throw first;
    data.entries=good;if(bad.length)data.unreadable=bad;else delete data.unreadable;
    if(!ids.has(data.activeId)){if(!bad.some(e=>e?.id===data.activeId))throw Error('Invalid active project');data.activeId=good[0].id;}
    return data;
  }
  function load(storage,seed){
    let data;const raw=storage.getItem(KEY);let stored=raw;
    if(raw!==null){
      data=read(raw);
    }else{
      // Not written yet: the initial entry gets an identity derived from its seed project, so it is the SAME on every load
      // until the first write (which then keeps it). Records keyed by entry (price history, plans, deliveries, brand…) made
      // before that write survive a reload. Same format as Core.id, never equal to the project id. Loading writes nothing.
      const id=seedEntryId(seed&&seed.id);data={version:1,activeId:id,entries:[{id,name:'Proyecto inicial',project:Core.clone(seed)}]};}
    const idsOf=n=>new Set(n.entries.flatMap(e=>projectsIn(e).map(p=>p.id)));
    // Copies budget[from] → budget[to] for each pair (never over an existing one). Returns the previous raw value when
    // it wrote, so a failed collection write can put it back; throws if the budgets cannot be written.
    function forkBudgets(pairs){if(!pairs.length)return undefined;const raw=storage.getItem(BUDGETS);if(raw===null)return undefined;let all;try{all=JSON.parse(raw);}catch{return undefined;}
      if(!all||typeof all!=='object'||Array.isArray(all))return undefined;let n=0;
      for(const {from,to} of pairs){const src=all[from];if(!src||typeof src!=='object'||Array.isArray(src)||Object.prototype.hasOwnProperty.call(all,to))continue;
        const b=Core.clone(src);if(b.id===`bud_${from}`)b.id=`bud_${to}`;if(b.subject&&b.subject.type==='project'&&b.subject.id===from)b.subject={...b.subject,id:to};all[to]=b;n++;}
      if(!n)return undefined;storage.setItem(BUDGETS,JSON.stringify(all));return raw;}
    // One write of the collection, preceded by the budget forks it needs. Either both are stored or neither is.
    function commit(next,forks){const before=forkBudgets(forks);try{const value=JSON.stringify(next);storage.setItem(KEY,value);stored=value;}catch(e){if(before!==undefined){try{storage.setItem(BUDGETS,before);}catch{}}throw e;}}
    // External file: keep its id if free, otherwise a new one (returns the id it came with, or null).
    const reidentify=(n,p)=>{if(!idsOf(n).has(p.id))return null;const from=p.id;p.id=Core.id('prj');return from;};
    let migration={reidentified:[],failed:false};
    if(raw!==null){const seen=new Set();let clash=false;for(const e of data.entries)for(const p of projectsIn(e)){if(seen.has(p.id))clash=true;seen.add(p.id);}
      if(clash){const next=Core.clone(data),taken=new Set(),forks=[];
        for(const e of next.entries)for(const p of projectsIn(e)){if(taken.has(p.id)){const from=p.id;p.id=Core.id('prj');forks.push({from,to:p.id,entryId:e.id});if(e.kind!=='building'&&!e.origin)e.origin={projectId:from};}taken.add(p.id);}
        try{commit(next,forks);data=next;migration={reidentified:forks,failed:false};}catch{migration={reidentified:[],failed:true};}}}
    const current=()=>data.entries.find(e=>e.id===data.activeId);
    const levelOf=e=>e.building.levels.find(l=>l.id===e.activeLevelId);
    const projectOf=e=>e.kind==='building'?levelOf(e).project:e.project;
    const view=e=>e.kind==='building'?{...e,project:projectOf(e)}:e;
    // A link counts only if it points to an existing, non-variant entry other than itself; stale links (e.g. written
    // by another version) are ignored at read time, never presented as working and never destructively rewritten on load.
    const rootOf=(n,e)=>{const o=e.variantOf&&e.variantOf!==e.id&&n.entries.find(x=>x.id===e.variantOf);return o&&!(o.variantOf&&n.entries.some(x=>x.id===o.variantOf))?o.id:null;};
    const variantsOf=(n,id)=>n.entries.filter(e=>rootOf(n,e)===id);
    // Another tab may have written since this one read. If it left OUR open project alone, continue over its version, so
    // both tabs keep their work; if both changed the same project, nobody's work is overwritten: say it and stop.
    function rebase(){const now=storage.getItem(KEY);if(now===stored||now===null)return;
      let fresh=null;try{fresh=read(now);}catch{}
      const mine=current(),theirs=fresh?.entries.find(e=>e.id===mine.id);
      if(!theirs||JSON.stringify(theirs)!==JSON.stringify(mine)){const e=Error('Otra pestaña de RUBIK ha cambiado este proyecto. Descarga una copia (JSON) y recarga la página.');e.code='other-tab';throw e;}
      fresh.activeId=mine.id;data=fresh;stored=now;}
    function change(fn){rebase();const next=Core.clone(data),forks=[];fn(next,forks);commit(next,forks);data=next;return Core.clone(projectOf(current()));}
    function name(value){if(typeof value!=='string'||!value.trim()||value.trim().length>120)throw Error('El nombre debe tener entre 1 y 120 caracteres');return value.trim();}
    // Stores the editor's 1.x project into an entry: the active level for buildings, the project otherwise.
    function store(e,project){if(e.kind==='building')e.building=Building.setProject(e.building,e.activeLevelId,project);else e.project=Core.clone(project);}
    function entry(next,id){const e=next.entries.find(e=>e.id===id);if(!e)throw Error('Proyecto no encontrado');return e;}
    return {
      matchesStorage:()=>storage.getItem(KEY)===stored,
      // H-13 · ¿otra pestaña ha cambiado el proyecto ABIERTO aquí? La misma regla que rebase() aplica al guardar, sin lanzar
      // ni cambiar nada: si solo tocó otros proyectos, esta pestaña puede seguir y no hay que avisar.
      activeChangedElsewhere(){const now=storage.getItem(KEY);if(now===stored||now===null)return false;
        let fresh=null;try{fresh=read(now);}catch{return true;}
        const mine=current(),theirs=fresh?.entries.find(e=>e.id===mine.id);return !theirs||JSON.stringify(theirs)!==JSON.stringify(mine);},
      // Entries that could not be read, exactly as stored.
      unreadable:()=>Core.clone(data.unreadable||[]),
      sculptAlternatives(){
        const active=current();
        const original=active.sculpt?.root?data.entries.find(e=>e.id===active.sculpt.root):active;
        if(!original||rootOf(data,original))return null;
        return {original:{id:original.id,name:original.name},activeId:active.id,
          alternatives:['A','B','C'].flatMap(slot=>{
            const item=data.entries.find(e=>e.sculpt?.root===original.id&&e.sculpt.slot===slot);
            return item?[{id:item.id,name:item.name,slot}]:[];
          })};
      },
      sculptSource(){
        const active=current();
        const original=active.sculpt&&data.entries.find(e=>e.id===active.sculpt.root);
        if(!original)return null;
        const project=original.kind==='building'?
          original.building.levels.find(l=>l.order===levelOf(active).order)?.project:original.project;
        return project?{id:original.id,project:Core.clone(project)}:null;
      },
      createSculptAlternatives(visible){
        Core.validate(visible);
        if(storage.getItem(KEY)!==stored)throw Error('changed');
        return change((next,forks)=>{
          const original=entry(next,next.activeId);
          if(original.sculpt||rootOf(next,original)||projectOf(original).id!==visible.id||
            next.entries.some(e=>e.sculpt?.root===original.id))throw Error('changed');
          store(original,visible);
          for(const slot of ['A','B','C']){
            const id=Core.id('prj');
            const suffix=' · Opción '+slot;
            const title=original.name.slice(0,NAME_MAX-suffix.length).trimEnd()+suffix;
            const sculpt={root:original.id,slot};
            if(original.kind==='building'){
              const building=Building.duplicate(original.building,title),order=levelOf(original).order;
              original.building.levels.forEach((level,i)=>forks.push({from:level.project.id,to:building.levels[i].project.id}));
              next.entries.push({id,name:title,kind:'building',building,activeLevelId:building.levels[order].id,sculpt});
            }else{
              const copy=Core.clone(visible);
              copy.id=Core.id('prj');copy.name=title;Core.validate(copy);
              forks.push({from:visible.id,to:copy.id});
              next.entries.push({id,name:title,project:copy,sculpt});
            }
          }
        });
      },
      // Building entries also expose `project` (their active level) for read-only callers such as the guide.
      all:()=>Core.clone(data.entries.map(view)),
      // Every 1.x project stored in the collection, including all levels of every building (image cleanup uses it).
      projects:()=>Core.clone(data.entries.flatMap(e=>e.kind==='building'?e.building.levels.map(l=>l.project):[e.project])),
      list:()=>data.entries.map(e=>{const root=rootOf(data,e),x={id:e.id,name:e.name};if(root)x.variantOf=root;if(e.kind==='building'){x.kind='building';x.levels=e.building.levels.length;}return x;}),activeId:()=>data.activeId,project:()=>Core.clone(projectOf(current())),
      isBuilding:()=>current().kind==='building',building:()=>current().kind==='building'?Core.clone(current().building):null,activeLevelId:()=>current().activeLevelId??null,
      setActiveLevel(levelId){return change(n=>{const e=entry(n,n.activeId);if(e.kind!=='building'||!e.building.levels.some(l=>l.id===levelId))throw Error('Planta no encontrada');e.activeLevelId=levelId;});},
      // `visible` (optional) is stored into the active level first, so unsaved edits on screen are kept.
      saveBuilding(building,{activeLevelId,visible}={}){Building.validate(building);return change(n=>{const e=entry(n,n.activeId);if(e.kind!=='building')throw Error('El proyecto abierto no es un edificio');let b=Core.clone(building);const level=activeLevelId||e.activeLevelId;
        if(visible){Core.validate(visible);b=Building.setProject(b,e.activeLevelId,visible);}e.building=b;e.activeLevelId=b.levels.some(l=>l.id===level)?level:b.levels[0].id;e.name=b.name;});},
      // Creates a new building entry; the 1.x entry it may come from is left untouched.
      // Internal derivation (a single project becomes a building, its entry stays): a level whose project id is
      // already stored gets a new one and its budget is forked.
      addBuilding(building,{activeLevelId}={}){Building.validate(building);return change((n,forks)=>{const id=Core.id('prj'),b=Core.clone(building);for(const l of b.levels){const from=reidentify(n,l.project);if(from)forks.push({from,to:l.project.id});}
        Building.validate(b);n.entries.push({id,name:b.name,kind:'building',building:b,activeLevelId:activeLevelId||b.levels[0].id});n.activeId=id;});},
      importBuilding(visible,building,value){Core.validate(visible);Building.validate(building);const title=name(value);return change(n=>{const active=entry(n,n.activeId);if(active.kind==='building')active.building=Building.setProject(active.building,active.activeLevelId,visible);else active.project=Core.clone(visible);const id=Core.id('prj'),b=Core.clone(building);b.name=title;for(const l of b.levels)reidentify(n,l.project);Building.validate(b);n.entries.push({id,name:title,kind:'building',building:b,activeLevelId:b.levels[0].id});n.activeId=id;});},
      add(project,value){Core.validate(project);const title=name(value);return change(n=>{const id=Core.id('prj'),p=Core.clone(project);reidentify(n,p);n.entries.push({id,name:title,project:p});n.activeId=id;});},
      // File imports preserve the visible original and create a separate entry in one atomic write.
      // External import: see the identity contract above (no budget is copied from the project that had the id).
      // `originProjectId` (optional): the id the file had when the caller already gave the project a new one (the
      // expediente restore decides ids before writing, js/expediente-core.js); kept as the same local `origin` metadata.
      importProject(visible,project,value,{originProjectId}={}){Core.validate(visible);Core.validate(project);const title=name(value);return change(n=>{store(entry(n,n.activeId),visible);const id=Core.id('prj'),p=Core.clone(project),from=reidentify(n,p)||(typeof originProjectId==='string'&&originProjectId!==p.id?originProjectId:null);
        n.entries.push({id,name:title,project:p,...(from?{origin:{projectId:from}}:{})});n.activeId=id;});},
      // Id of the project file the open entry was imported from, when it had to be re-identified here (else null).
      origin:()=>{const o=current().origin;return o&&typeof o.projectId==='string'?o.projectId:null;},
      // What the load-time migration did: {reidentified:[{from,to,entryId}],failed}.
      migration:()=>Core.clone(migration),
      save(project){Core.validate(project);return change(n=>{store(entry(n,n.activeId),project);});},
      open(id){return change(n=>{entry(n,id);n.activeId=id;});},
      rename(id,value){const title=name(value);return change(n=>{const e=entry(n,id);e.name=title;if(e.kind==='building'){e.building.name=title;Building.validate(e.building);}else e.project.name=title;});},
      create(value){const title=name(value);return change(n=>{const id=Core.id('prj'),project=Core.initial();project.id=Core.id('prj');project.name=title;n.entries.push({id,name:title,project});n.activeId=id;});},
      duplicate(id,value){const title=name(value);return change((n,forks)=>{const source=entry(n,id),newId=Core.id('prj');if(source.kind==='building'){const b=Building.duplicate(source.building,title),order=levelOf(source).order;source.building.levels.forEach((l,i)=>forks.push({from:l.project.id,to:b.levels[i].project.id}));n.entries.push({id:newId,name:title,kind:'building',building:b,activeLevelId:b.levels[order].id});}else{const project=Core.clone(source.project);project.id=Core.id('prj');project.name=title;forks.push({from:source.project.id,to:project.id});n.entries.push({id:newId,name:title,project});}n.activeId=newId;});},
      // Removing an original keeps its variants as independent projects (link dropped, so nothing points to a missing
      // entry). Removing the active variant reopens its original.
      remove(id){return change(n=>{const e=entry(n,id),root=rootOf(n,e);if(n.entries.length===1)throw Error('Conserva al menos un proyecto');for(const v of variantsOf(n,id))delete v.variantOf;for(const alternative of n.entries)if(alternative.sculpt?.root===id)delete alternative.sculpt;n.entries=n.entries.filter(x=>x.id!==id);if(n.activeId===id)n.activeId=root||n.entries[0].id;});},
      // Distributions comparable with `id`: its original first, then up to MAX_VARIANTS variants (local links only).
      // For buildings each card compares the level with the same order as the requested entry's active level.
      group(id){const e=data.entries.find(x=>x.id===id);if(!e)throw Error('Proyecto no encontrado');const root=rootOf(data,e)||e.id,order=e.kind==='building'?levelOf(e).order:0;return [root,...variantsOf(data,root).map(v=>v.id)].map(x=>{const y=data.entries.find(z=>z.id===x),level=y.kind==='building'?(y.building.levels[order]||y.building.levels[0]):null;return {id:y.id,name:y.name,variantOf:x===root?undefined:root,project:Core.clone(level?level.project:y.project),...(level?{levelName:level.name,building:Core.clone(y.building)}:{})};});},
      variantName(id){const e=data.entries.find(x=>x.id===id);if(!e)throw Error('Proyecto no encontrado');const root=data.entries.find(x=>x.id===(rootOf(data,e)||e.id)),names=new Set(data.entries.map(x=>x.name));
        for(let i=1;;i++){const suffix=` · ${typeof FloorPlanText==='function'?FloorPlanText('Variante','Variant'):'Variante'} ${i}`,candidate=root.name.slice(0,NAME_MAX-suffix.length).trimEnd()+suffix;if(!names.has(candidate))return candidate;}},
      // Creates a variant from the project the person is seeing (`visible`), which may be ahead of the stored copy.
      // One storage write: the active entry stores `visible` and the new variant entry is added and opened. On any
      // failure (e.g. QuotaExceededError) nothing is written and the in-memory collection is unchanged.
      variant(visible,value){Core.validate(visible);return change((n,forks)=>{const active=entry(n,n.activeId),root=rootOf(n,active)||active.id;
        if(variantsOf(n,root).length>=MAX_VARIANTS)throw Error(`Cada distribución admite hasta ${MAX_VARIANTS} variantes (${MAX_VARIANTS+1} distribuciones para comparar).`);
        const title=name(value===undefined?this.variantName(n.activeId):value);if(n.entries.some(x=>x.name===title))throw Error('Ya existe un proyecto con ese nombre');
        store(active,visible);const id=Core.id('prj');
        if(active.kind==='building'){const b=Building.duplicate(active.building,title),order=levelOf(active).order;active.building.levels.forEach((l,i)=>forks.push({from:l.project.id,to:b.levels[i].project.id}));n.entries.push({id,name:title,kind:'building',building:b,activeLevelId:b.levels[order].id,variantOf:root});}
        else{const project=Core.clone(visible);project.id=Core.id('prj');project.name=title;Core.validate(project);forks.push({from:visible.id,to:project.id});n.entries.push({id,name:title,project,variantOf:root});}n.activeId=id;});}
    };
  }
  const api={load,KEY,MAX_VARIANTS};if(typeof module==='object')module.exports=api;else root.FloorPlanLibrary=api;
})(typeof globalThis==='object'?globalThis:this);
