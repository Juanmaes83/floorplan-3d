/* SCULPT · visit an existing project or start a blank one without changing the open drawing. */
(function() {
  'use strict';
  const C=window.RubikSiteVisitCore, store=window.RubikSiteVisitStore;
  const t=(es,en)=>typeof LANG==='string' && LANG==='es'?es:en;
  const display=value=>window.FloorPlanDisplayName(value);
  const localDate=()=>{const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10);};
  const dimensions=()=>[t('Ancho del hueco','Opening width'),t('Alto del hueco','Opening height'),
    t('Fondo lateral','Reveal depth'),t('Ancho','Width'),t('Alto','Height'),t('Fondo','Depth')];
  const sources=()=>({manual:t('Medición directa','On site'),sketch:t('Croquis','Sketch'),photo:t('Foto acotada','Marked photo')});
  const status=()=>({draft:t('Por comprobar','To check'),verified:t('Comprobado','Checked'),stale:t('Revisar cambios','Review changes'),
    na:t('No aplica','N/A'),pending:t('Sin medir','Not measured'),entered:t('Por comprobar','To check')});
  const types=()=>({radiator:t('Radiador','Radiator'),window:t('Ventana','Window'),door:t('Puerta','Door'),cabinet:t('Mueble','Cabinet'),fixture:t('Equipamiento','Fixture'),other:t('Otro','Other')});
  const kindOf=i=>types()[C.profile(i).kind];
  const describe=i=>[kindOf(i),display(i.label||''),i.zone==='inside'?t('Interior','Indoor'):i.zone==='outside'?t('Exterior','Outdoor'):''].filter(Boolean).join(' · ');
  function el(parent,tag,text,cls) {
    const n=document.createElement(tag);
    if(text!=null)n.textContent=text;
    if(cls)n.className=cls;
    parent.append(n);
    return n;
  }
  function button(parent,text,fn,cls='') {
    const b=el(parent,'button',text,cls);
    b.type='button';
    b.onclick=fn;
    return b;
  }
  function input(parent,title,name,value='',type='text',limit=70) {
    const l=el(parent,'label',title,'sv-field');
    const field=el(l,'input');field.name=name;field.type=type;
    field.value=value;field.maxLength=limit;field.autocomplete='off';
    return field;
  }
  // A translated label is for display only. Preserve the stored string if left untouched.
  const original=(field,previous)=>previous && field.value===display(previous)?previous:field.value;
  function toggle(parent,title,checked=false) {
    const l=el(parent,'label',null,'sv-check'), box=el(l,'input');
    box.type='checkbox';box.checked=checked;el(l,'span',title);return box;
  }
  function message(code) {
    const texts={
      packet:t('Comprueba la copia, la clave y que sea la misma planta y revisión.','Check the backup, key and matching floor and revision.'),
      measure:t('Usa centímetros positivos con hasta dos decimales. Deja en blanco lo que falte.','Enter positive cm with up to two decimals. Leave unknown values blank.'),
      origin:t('Elige el origen de cada medida introducida.','Choose a source for every dimension entered.'),
      source:t('Adjunta la fuente seleccionada o corrige el origen de la medida.','Attach the selected evidence or correct the source.'),
      reason:t('Explica qué ha cambiado antes de sustituir una comprobación anterior.','Explain the correction before replacing a previous check.'),
      date:t('Comprueba la fecha de la visita.','Check the visit date.'),
      file:t('Usa una imagen JPG, PNG o WebP legible o un audio compatible, hasta 10 MB por archivo.','Use a readable JPG, PNG or WebP image or supported audio, up to 10 MB each.'),
      conflict:t('La visita cambió en otra ventana. No se ha sobrescrito. Conserva tus notas y vuelve a abrirla.','Visit changed in another window. Nothing overwritten. Keep your notes and reopen.'),
      invalid:t('Versión o datos incompatibles. Conservamos el original sin cambios.','Incompatible data or version. Original unchanged.'),
      capacity:t('La visita supera 48 MB. Reduce los adjuntos y vuelve a guardar.','Visit exceeds 48 MB. Reduce the attachments and save again.'),
      changed:t('El proyecto ha cambiado. Cierra y vuelve a revisar la visita.','Project changed. Close and review the visit again.'),
      pdf:t('No se pudo preparar el PDF. Revisa las fotos o prueba sin imágenes.','PDF failed. Check photos or try without images.')
    };
    return texts[code]||t('No se pudo confirmar el almacenamiento local. Comprueba el espacio y la versión de RUBIK. Vuelve a intentarlo.','Local storage not confirmed. Check space and RUBIK version. Please retry.');
  }
  function identity() {
    const app=window.FloorPlanApp;
    if(!app.entryInfo()) throw Error('identity');
    return C.scope(app.entryId,app.project.id);
  }
  async function revision() {
    const bytes=new TextEncoder().encode(window.FloorPlanGuide.revision(window.FloorPlanApp.project));
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  }
  function open(mode='start',preferredRoom,returnToBoard,preferredView) {
    if(document.getElementById('siteVisitDialog'))return;
    const app=window.FloorPlanApp;
    const dialog=el(document.body,'dialog',null,'sv');
    dialog.id='siteVisitDialog';dialog.setAttribute('data-assistant-inline','');dialog.setAttribute('aria-labelledby','svTitle');
    const header=el(dialog,'div',null,'sv-head'),brand=el(header,'div');
    el(brand,'div',t('RUBIK   /   REFORMAS','RUBIK   /   RENOVATION'),'sv-kicker');
    const title=el(brand,'h2',t('Visita de obra','Site visit'));title.id='svTitle';
    const close=button(header,t('Cerrar','Close'),()=>leave());
    const body=el(dialog,'div',null,'sv-body'),notice=el(dialog,'div',null,'sv-notice');
    notice.setAttribute('role','status');
    const foot=el(dialog,'div',null,'sv-foot');
    let key,rev,record,dirty=false,busy=false,creating=false;
    let readProductView,productView,backToProducts;
    const urls=[];
    const link=blob=>{const url=URL.createObjectURL(blob);urls.push(url);return url;};
    const release=()=>{for(const url of urls.splice(0)) URL.revokeObjectURL(url);};
    let itemVoice=null;
    function leave() {
      if(busy)return;
      if(dirty&&!confirm(t('Hay cambios sin guardar. ¿Descartarlos y cerrar?','Discard unsaved changes and close?')))return;
      dialog.close();
    }
    function warn(e) {notice.textContent=e.name==='SchemaEpochError'?e.message:message(e.message);notice.className='sv-notice sv-error';}
    function reset(name) {
      notesUI.stop();itemVoice?.dispose();itemVoice=null;release();dirty=false;title.textContent=name;title.tabIndex=-1;
      body.replaceChildren();foot.replaceChildren();notice.textContent='';notice.className='sv-notice';
      body.scrollTop=0;title.focus({preventScroll:true});
    }
    const active=()=>dialog.open && key===identity();
    function switched(){if(!creating)dialog.close();}
    const unloading=e=>{if(dirty){e.preventDefault();e.returnValue='';}};
    dialog.oncancel=e=>{e.preventDefault();leave();};
    dialog.onclose=()=>{
      notesUI.stop();itemVoice?.dispose();itemVoice=null;release();dialog.remove();
      window.removeEventListener('floorplan-project-switched',switched);
      window.removeEventListener('beforeunload',unloading);
      window.dispatchEvent(new Event('rubik:visit-close'));
    };
    async function run(fn) {
      if(busy)return;
      busy=true;close.disabled=true;body.inert=true;foot.inert=true;dialog.setAttribute('aria-busy','true');
      try {await fn();}
      catch(e){warn(e);}
      finally {busy=false;close.disabled=false;body.inert=false;foot.inert=false;dialog.removeAttribute('aria-busy');}
    }
    const name=()=>display(app.entryInfo()?.name||app.project.name);
    function summary() {
      const row=el(body,'div',null,'sv-context');
      el(row,'strong',name());el(row,'span',t('Solo en este navegador','Only in this browser'));
      if(record?.originVisit)el(body,'p',t('Visita copiada del estado actual. Revisión de origen ','Visit copied from the existing project. Source revision ')+
        record.originVisit.revision.slice(0,8),'sv-help');
    }
    const hasData=()=>!!(record.items.length||record.notes?.length);
    async function load(target) {
      key=identity();
      [record,rev]=await Promise.all([store.read(key),revision()]);
      if(!active())return;
      if(target==='products')showProducts(preferredRoom,preferredView);
      else if(target==='start')start();
      else if(!record.items.length && record.notes?.length)review();
      else if(!record.items.length && target!=='edit'){
        reset(t('Visita de obra','Site visit'));summary();
        const card=el(body,'section',null,'sv-card');
        el(card,'h3',t('Inventario vacío','Empty inventory'));
        el(card,'p',t('Añade la primera ficha de esta planta para preparar el informe. Puedes completar las medidas más tarde.','Add the first record for this floor to prepare a report. You can finish the measurements later.'));
        notesUI.action(card);privacy();
        button(foot,t('Añadir elemento','Add item'),()=>edit(),'sv-main').id='svAdd';
      }
      else if(!record.items.length)edit();
      else if(target==='report')report();
      else review();
    }
    function start() {
      reset(t('Visita de obra','Site visit'));
      el(body,'p',t('¿Dónde quieres guardar la visita?','Where do you want to save this visit?'),'sv-intro');
      const current=el(body,'section',null,'sv-card');
      el(current,'span',t('PROYECTO ABIERTO','OPEN PROJECT'),'sv-kicker');
      el(current,'h3',name());
      if(record.items.length)el(current,'p',record.items.length+t(' fichas de inventario',' inventory records'));
      if(record.notes?.length)el(current,'p',record.notes.length+t(' notas de visita',' visit notes'));
      notesUI.action(current);
      button(current,hasData()?t('Continuar visita','Resume visit'):t('Usar este proyecto','Use this project'),
        ()=>hasData()?review():edit(),hasData()?'sv-main':'').id='svUseCurrent';
      if(!hasData())transfer(current);
      // Auditoría 14/12 · corte 7.1: parte móvil de la primera visita (cinco pasos, captura dentro de RUBIK, lista antes de enviar).
      if(window.RubikParte){const parte=el(body,'section',null,'sv-card');el(parte,'h3',t('Parte de la primera visita','First-visit report'));
        el(parte,'p',t('Desde el móvil: dónde y qué, fotos, vídeo y audio, formulario de tu perfil, vista previa y envío. Se guarda en este navegador a cada paso.','From your phone: where and what, photos, video and audio, your profile form, preview and send. Saved in this browser at every step.'));
        button(parte,t('Abrir parte de visita','Open visit report'),()=>window.RubikParte.open()).id='svParte';}
      const next=el(body,'form',null,'sv-card');
      el(next,'h3',t('Empezar sin plano','Start without a plan'));
      const field=input(next,t('Nombre del nuevo proyecto','New project name'),'projectName');
      field.required=true;field.pattern='.*\\S.*';
      el(next,'p',t('Se creará un proyecto vacío. El anterior se conserva en tu colección.','Creates a blank project and keeps the previous one in your collection.'));
      const create=el(next,'button',t('Crear proyecto y empezar','Create project and start'),hasData()?'':'sv-main');
      create.type='submit';create.id='svCreate';
      next.onsubmit=e=>{
        e.preventDefault();
        if(!field.value.trim())return;
        run(async()=>{
          creating=true;
          try {await app.startSiteVisitProject(field.value.trim(),e);}
          catch(e){if(!active())startRecovery();throw e;}
          finally {creating=false;}
          await load('edit');
        });
      };
      privacy();
    }
    function transfer(parent){
      const section=el(parent,'details',null,'sv-card');
      el(section,'summary',hasData()?t('Trasladar visita','Transfer visit'):t('Restaurar visita','Restore visit'));
      el(section,'p',t('Copia privada con originales, audios e historial. Solo para una planta vacía de visitas con la misma identidad y revisión. Guarda la clave por separado.','Private backup including originals, audio and history. Requires the same floor ID and revision with no visit. Keep the key separately.'));
      if(hasData()){
        const code=input(section,t('Clave privada','Private key'),'transferKey');
        code.onclick=()=>code.select();
        code.readOnly=true;
        const a=el(section,'a',t('Descargar copia cifrada','Download encrypted backup'));a.hidden=true;
        button(section,t('Preparar copia privada','Prepare private backup'),()=>run(async()=>{
          await notesUIFresh();
          const packet=await store.backup(record,rev);
          await notesUIFresh();
          code.value=packet.code;section.querySelector('#svBackup').disabled=true;a.href=link(packet.blob);a.download='RUBIK-v'+record.sequence+'.rubikvisit';a.hidden=false;
        })).id='svBackup';
      }else{
        const file=input(section,t('Copia cifrada','Encrypted backup'),'packet','','file');file.accept='.rubikvisit';
        const code=input(section,t('Clave privada','Private key'),'transferKey','','password');
        button(section,t('Restaurar en esta planta','Restore on this floor'),e=>run(async()=>{
          if(!file.files[0])throw Error('packet');
          const next=await store.restore(file.files[0],code.value.trim(),record,rev);
          await app.persistence.requireSaved(e);await checkCurrent();
          record=await store.write(next,record,active);
          if(active())review();
        })).id='svRestore';
      }
    }
    async function notesUIFresh(){
      await checkCurrent();
      if(!store.matches(await store.read(key),record)||!active())throw Error('conflict');
    }
    function startRecovery() {
      reset(t('Comprueba tu colección','Check your collection'));
      el(body,'p',t('Revisa el proyecto activo antes de volver a crear una ficha.','Check your active project before creating another record.'));
    }
    function privacy() {
      el(body,'p',t('Archivo local independiente. Las fichas y los adjuntos no viajan en el ZIP del proyecto. Descarga las notas y el informe por separado antes de borrar los datos del navegador.','Separate local storage. Records and attachments are not part of the project ZIP. Download notes and report separately before clearing browser data.'),'sv-help');
    }
    async function checkCurrent() {
      const hash=await revision();
      if(!active() || hash!==rev)throw Error('changed');
    }
    const technical=()=>({position:t('Posición','Position'),connections:t('Conexiones','Connections'),obstacles:t('Obstáculos','Obstacles')});
    function inventory(list){
      const groups=new Map();
      for(const [index,item] of record.items.entries()){
        const key=JSON.stringify([item.roomId,item.room,item.zone]);
        if(!groups.has(key))groups.set(key,[]);
        groups.get(key).push({index,item});
      }
      const pending=el(list,'details');pending.id='svPending';
      el(pending,'summary',t('Revisar pendientes','Review outstanding checks'));
      const table=[[t('Estancia','Room'),t('Ámbito','Location'),t('Elemento','Item'),t('Ficha','Record'),t('Fecha','Date'),t('Estado','Status'),
        ...dimensions().map((d,i)=>(i>2?t('Elemento · ','Item · '):'')+d+' (cm)'),t('Revisión','Revision')]];
      for(const group of groups.values()){
        let heading=false;
        for(const {index,item} of group){
          const state=C.state(item,rev);
          const missing=C.fields.filter(id=>!['verified','na'].includes(item.values[id].status));
          const zone=item.zone==='outside'?t('Exterior','Outdoor'):item.zone==='inside'?t('Interior','Indoor'):'';
          const area=[display(item.room),zone].filter(Boolean).join(' · ');
          if((missing.length||state==='stale')&&!heading){el(pending,'h4',area);heading=true;}
          const label=(index+1)+' · '+kindOf(item);
          if(state==='stale')button(pending,label+' · '+status().stale,()=>edit(item));
          else for(const id of missing){
            const i=C.fields.indexOf(id);
            const action=label+' · '+dimensions()[i]+' · '+status()[item.values[id].status];
            button(pending,action,()=>{
              edit(item);
              const field=body.querySelector('[name="'+id+'"]');
              field.focus();field.scrollIntoView({block:'center'});
            }).dataset.pending=id;
          }
          table.push([display(item.room),zone,describe(item),item.id,item.date,status()[state],
            ...C.fields.map(id=>C.confirmed(item,id,rev)),item.revision]);
        }
      }
      pending.hidden=!pending.querySelector('button');
      button(list,t('Descargar inventario CSV','Download inventory CSV'),()=>run(async()=>{
        await notesUIFresh();
        const a=el(list,'a');a.download='RUBIK-'+t('inventario','inventory')+'-v'+record.sequence+'.csv';
        a.href=link(new Blob([C.csv(table)],{type:'text/csv;charset=utf-8'}));a.click();a.remove();
      })).id='svCsv';
      el(list,'small',t('CSV por estancia. Solo cotas comprobadas y vigentes. Sin notas ni archivos.','CSV by room. Current checked dimensions only. Excludes notes and files.'));
    }
    function showProducts(id,view){
      reset(t('Productos por zona','Products by zone'));summary();
      backToProducts=false;
      readProductView=notesUI.products(id,view);
      if(returnToBoard)button(foot,t('Volver a Material board','Back to Material board'),()=>{
        const selected=readProductView?.();
        dialog.addEventListener('close',()=>returnToBoard(selected?.roomId,selected),{once:true});
        leave();
      });
      button(foot,t('Revisar visita','Review visit'),()=>{
        productView=readProductView?.();backToProducts=true;review();
      });
    }
    // Auditoría 14/12 · corte 5: cambiar entre estado actual y A/B/C desde Productos por zona. Abrir otra opción cambia de proyecto
    // (este diálogo se cierra con él); se vuelve a abrir en la misma estancia, selección y cámara para comparar con la misma luz.
    dialog.addEventListener('rubik-products-option',e=>{
      if(busy||dirty)return;
      const {id,event,view}=e.detail||{};
      run(async()=>{
        if(!await app.openSculptAlternative(id,event))return;
        const reopen=()=>open('products',view?.roomId,returnToBoard,view);
        if(document.getElementById('siteVisitDialog')){dialog.addEventListener('close',()=>setTimeout(reopen),{once:true});if(dialog.open)dialog.close();}
        else reopen();
      }).catch(()=>{});
    });
    dialog.addEventListener('rubik-products',e=>{if(!busy&&!dirty)run(async()=>{await notesUIFresh();showProducts(e.detail);});});
    function review() {
      reset(t('Revisar visita','Review visit'));summary();
      if(backToProducts)button(foot,t('Volver a Productos por zona','Back to Products by zone'),()=>showProducts(productView?.roomId,productView));
      notesUI.list();
      const list=el(body,'section',null,'sv-card');
      list.hidden=!record.items.length;
      const pending=record.items.filter(i=>C.state(i,rev)!=='verified').length;
      el(list,'h3',t('Inventario del estado actual','Existing conditions inventory')+' · '+record.items.length);
      el(list,'p',pending?t('Pendientes de revisión','Awaiting review')+' · '+pending:t('Todas las fichas comprobadas','All records checked'));
      if(record.items.length)inventory(list);
      for(const [index,item] of record.items.entries()){
        const state=C.state(item,rev);
        const row=button(list,'',()=>edit(item),'sv-row');row.dataset.state=state;
        const text=el(row,'span');
        el(text,'strong',String(index+1).padStart(2,'0')+'   '+display(item.room));
        el(text,'small',describe(item));
        el(text,'small',item.date+' · '+display(item.author));
        el(row,'span',status()[state]+'  ›','sv-state');
        if(item.notes||item.files.audio)notesUI.shareButton(list,{...item,text:item.notes});
      }
      privacy();
      transfer(body);
      button(body,t('Eliminar visita y sus adjuntos','Delete visit and attachments'),()=>{
        if(!confirm(t('Se eliminarán todas las fichas y los archivos de esta visita en este navegador. ¿Continuar?','All visit records and attachments will be deleted from this browser. Continue?')))return;
        run(async()=>{await checkCurrent();await store.remove(record,active);await load('start');});
      },'sv-subtle');
      button(foot,t('Añadir elemento','Add item'),()=>edit()).id='svAdd';
      if(record.items.length)button(foot,t('Revisar informe','Review report'),report,'sv-main').id='svReport';
    }
    function edit(item) {
      reset(item?t('Revisar ficha','Review record'):t('Añadir elemento','Add item'));
      summary();
      if(!item)notesUI.action(body);
      const last=record.items.find(i=>i.id===record.current);
      const form=el(body,'form');form.id='svForm';
      const changed=()=>{dirty=true;notice.textContent=t('Cambios sin guardar','Unsaved changes');notice.className='sv-notice';};
      form.oninput=changed;
      if(item && item.revision!==rev)el(form,'p',t('Ha cambiado el plano. Vuelve a comprobar las medidas antes de validarlas.','The plan has changed. Check measurements again before confirming.'),'sv-alert');
      const info=el(form,'section',null,'sv-card sv-details');
      function choose(title,name,options,initial){
        const select=el(el(info,'label',title,'sv-field'),'select');select.name=name;
        for(const [k,v] of Object.entries(options))el(select,'option',v).value=k;
        select.value=initial;return select;
      }
      const kind=choose(t('Tipo de elemento','Item type'),'kind',types(),item?.kind||'radiator');
      const detail=input(info,t('Referencia o descripción','Reference or description'),'label',display(item?.label||''));
      const zone=choose(t('Ubicación','Location'),'zone',{'':t('Sin indicar','Unspecified'),inside:t('Interior','Indoor'),outside:t('Exterior','Outdoor')},item?.zone||'');
      const room=input(info,t('Estancia o zona','Room or area'),'room',display(item?.room||''));
      const author=input(info,t('Responsable','Surveyor'),'author',display(item?.author||last?.author||''));
      const date=input(info,t('Fecha de visita','Visit date'),'date',item?.date||localDate(),'date');
      date.max=localDate();
      for(const field of [room,author,date])field.required=true;
      for(const field of [room,author])field.pattern='.*\\S.*';
      const data=el(form,'datalist');data.id='svRooms';room.setAttribute('list',data.id);
      for(const value of new Set([...app.project.rooms.map(r=>display(r.name)),...record.items.map(r=>display(r.room))])) {
        if(value)el(data,'option',value).value=value;
      }
      const files={...item?.files},cols={};
      const surfaces=window.RubikVisitSurfaces;
      const rooms=app.project.rooms.filter(r=>r.id&&r.name);
      const planRoom=choose(t('Vincular al plano','Link to plan'),'planRoom',{'':t('Sin vincular','Unlinked')},'');
      for(const [i,r] of rooms.entries())el(planRoom,'option',(i+1)+' · '+display(r.name)).value=r.id;
      const host=choose(t('Pared de referencia','Reference wall'),'planWall',{},'');
      const map=el(info,'div',null,'sv-surface');
      let faces=[];
      function plot(){
        map.replaceChildren();
        const selected=faces.find(o=>o.key===host.value);
        if(selected)surfaces.diagram(map,rooms.find(r=>r.id===planRoom.value),selected,t('Eje del muro seleccionado','Selected wall axis'));
        return selected?.ref||null;
      }
      function bind(initial){
        const r=rooms.find(r=>r.id===planRoom.value);
        room.readOnly=!!r;
        if(r)room.value=display(r.name);
        else if(!initial)room.value='';
        host.replaceChildren();el(host,'option',t('Sin pared asignada','No wall assigned')).value='';
        faces=surfaces.targets(app.project,r?.id,window.FloorPlanQuantities).filter(o=>o.wall&&!o.curved)
          .map((o,i)=>({...o,key:String(i+1)}));
        host.parentElement.hidden=!r;
        for(const o of faces){
          el(host,'option',t('Pared ','Wall ')+o.key).value=o.key;
          if(initial&&item?.wall?.wallId===o.ref.wallId&&item.wall.face===o.ref.face)host.value=o.key;
        }
        plot();
      }
      if(item?.roomId&&rooms.some(r=>r.id===item.roomId))planRoom.value=item.roomId;
      bind(true);
      planRoom.onchange=()=>{bind(false);room.oninput();};
      host.onchange=()=>{plot();room.oninput();};
      if(item?.roomId&&(!planRoom.value||item.wall&&!host.value))el(info,'p',t('Vínculo anterior no disponible. Revisa la ubicación.','Previous link unavailable. Review location.'),'sv-alert');
      const attachments=el(form,'section',null,'sv-card');
      el(attachments,'h3',t('Evidencias de la visita','Visit evidence'));
      el(attachments,'p',t('Hasta 10 MB por archivo. Solo se incluyen imágenes en el PDF si lo eliges.','Up to 10 MB each. Images are included in the PDF only if selected.'));
      const tray=el(attachments,'div',null,'sv-tray');
      for(const [kind,text] of [['photo',t('Fotografía','Photo')],['detailPhoto',t('Foto de detalle','Detail photo')],['sketch',t('Croquis','Sketch')],['audio',t('Nota de voz','Voice memo')]]) {
        const cell=el(tray,'div');
        const pick=el(cell,'input');pick.type='file';pick.hidden=true;pick.name=kind;
        pick.accept=kind==='audio'?'audio/*':'image/jpeg,image/png,image/webp';
        // Auditoría 14/12 · corte 6: la nota de voz de la ficha se graba aquí mismo; si el micrófono falla, las fotos y el formulario siguen intactos.
        if(kind==='audio'){
          cell.classList.add('sv-voice-cell');el(cell,'strong',text,'sv-voice-title');
          const playable=blob=>blob?.size&&blob.size<=10*1024*1024&&blob.type.startsWith('audio/')&&document.createElement('audio').canPlayType(blob.type.split(';')[0]);
          const voice=itemVoice=window.RubikVoiceRecorder.mount(cell,{t,el,button,blob:files.audio?.blob,recordId:'svItemRecord',
            shareName:'RUBIK-'+t('nota-de-voz','voice-note'),saveHint:t('Guarda la ficha con este audio.','Saves the record with this audio.'),
            play:(host,blob)=>{const a=el(host,'audio');a.src=link(blob);a.controls=true;a.preload='metadata';return a;},
            onBusy:on=>{for(const b of [document.getElementById('svSave'),attach])if(b)b.disabled=on;},
            onBlob:blob=>{if(blob&&!playable(blob))throw Error('file');if(blob)files.audio={id:crypto.randomUUID(),blob};else delete files.audio;touch();changed();},
            onSave:()=>{const b=document.getElementById('svSave');if(b&&!b.disabled)form.requestSubmit(b);}});
          const attach=button(cell,t('Adjuntar audio','Attach audio'),()=>pick.click(),'sv-subtle');
          if(!window.RubikVoiceRecorder.supported())el(cell,'small',t('Grabación no disponible en este navegador. Adjunta un audio.','Recording unavailable in this browser. Attach audio.'));
          function touch(){for(const f of Object.values(cols))if(f.source.value===kind)f.checked.checked=false;}
          pick.onchange=()=>run(async()=>{
            const blob=pick.files[0];if(!blob)return;
            pick.value='';
            if(!playable(blob))throw Error('file');
            files.audio={id:crypto.randomUUID(),blob};voice.use(blob);touch();changed();
          });
          continue;
        }
        button(cell,text,()=>pick.click());
        const view=el(cell,'div');
        function refresh(){
          view.replaceChildren();
          const saved=files[kind];if(!saved)return;
          const url=link(saved.blob);
          if(kind==='audio'){const player=el(view,'audio');player.src=url;player.controls=true;player.setAttribute('aria-label',text);}
          else {const img=el(view,'img');img.src=url;img.alt=text;
            const a=el(view,'a',t('Ver original','View original'));a.href=url;a.target='_blank';a.rel='noopener';}
          button(view,t('Quitar','Remove'),()=>{delete files[kind];pick.value='';touch();refresh();changed();},'sv-subtle');
        }
        function touch(){for(const f of Object.values(cols))if(f.source.value===kind)f.checked.checked=false;}
        pick.onchange=()=>run(async()=>{
          const blob=pick.files[0];if(!blob)return;
          pick.value='';
          if(!blob.size||blob.size>10*1024*1024)throw Error('file');
          if(kind==='audio'){if(!blob.type.startsWith('audio/') || !document.createElement('audio').canPlayType(blob.type))throw Error('file');}
          else {
            if(!['image/jpeg','image/png','image/webp'].includes(blob.type))throw Error('file');
            try{const bitmap=await createImageBitmap(blob);bitmap.close();}catch{throw Error('file');}
          }
          files[kind]={id:crypto.randomUUID(),blob};touch();refresh();changed();
        });
        refresh();
      }
      const measures=el(form,'section',null,'sv-card');
      el(measures,'h3',t('Medidas en centímetros','Measurements in centimetres'));
      el(measures,'p',t('Deja en blanco lo que falte. Marca «Comprobado» solo si has contrastado el dato con su origen.','Leave unknown values empty. Only check values verified against their source.'));
      const absent=toggle(measures,t('Sin hueco en la pared','No wall recess'),item?.noOpening);
      absent.name='noOpening';
      let group;
      for(const [i,id] of C.fields.entries()){
        if(i===0||i===3){
          group=el(measures,'fieldset');
          el(group,'legend',i===0?t('Hueco','Recess'):types()[kind.value]);
        }
        const old=item?.values[id],row=el(group,'div',null,'sv-line');
        const value=input(row,dimensions()[i],id,old?.raw||'','text',9);
        value.inputMode='decimal';value.placeholder='—';
        const label=el(row,'label',t('Origen','Source'),'sv-field'),source=el(label,'select');
        source.name=id+'Source';source.setAttribute('aria-label',t('Origen','Source')+' · '+dimensions()[i]);
        el(source,'option',t('Elige origen','Select source')).value='';
        for(const [key,name] of Object.entries(sources()))el(source,'option',name).value=key;
        source.value=old?.source||'';
        const checked=toggle(row,t('Comprobado','Checked'),old?.status==='verified'&&item.revision===rev);
        checked.name=id+'Check';checked.setAttribute('aria-label',t('Comprobado','Checked')+' · '+dimensions()[i]);
        checked.disabled=!value.value;
        cols[id]={value,source,checked};
        value.oninput=()=>{checked.checked=false;checked.disabled=!value.value.trim();value.setCustomValidity('');source.setCustomValidity('');};
        source.onchange=()=>{checked.checked=false;source.setCustomValidity('');};
      }
      function visibility(){
        const first=measures.querySelector('fieldset');
        first.hidden=first.disabled=absent.checked;
        for(const id of C.fields.slice(0,3))if(absent.checked)cols[id].checked.checked=false;
      }
      visibility();absent.onchange=visibility;
      function template(){
        group.querySelector('legend').textContent=types()[kind.value];
        detail.required=kind.value==='other';detail.pattern=detail.required?'.*\\S.*':'.*';
      }
      template();
      room.oninput=date.oninput=kind.oninput=zone.oninput=detail.oninput=()=>{
        template();for(const col of Object.values(cols))col.checked.checked=false;
      };
      const notes=el(form,'section',null,'sv-card');
      el(notes,'h3',t('Datos internos de la ficha','Internal record details'));
      el(notes,'p',t('Se guardan en la copia privada. El PDF y el CSV los excluyen.','Saved in the private backup. Excluded from PDF and CSV.'));
      const extra=Object.entries(technical()).map(([key,title])=>input(notes,title,key,display(item?.[key]||''),'text',160));
      const comment=input(notes,t('Nota interna · se excluye del PDF','Internal note · excluded from PDF'),'notes',display(item?.notes||''),'text',400);
      const why=item?input(notes,t('Motivo si cambias la visita o una cota comprobada','Reason for changing visit details or checked dimensions'),'reason','','text',160):null;
      if(item?.history.length) {
        const past=el(notes,'details');
        el(past,'summary',t('Versiones anteriores','Previous versions')+' · '+item.history.length);
        for(const h of item.history.slice().reverse()){
          el(past,'p',describe(h)+' · '+display(h.room)+' · '+h.date+' · '+display(h.by));
          el(past,'p',C.fields.map((id,i)=>dimensions()[i]+' '+(h.values[id].raw?h.values[id].raw+' cm':status()[h.values[id].status])).join(' · '));
          for(const [key,title] of Object.entries(technical()))if(h[key])el(past,'p',title+' · '+display(h[key]));
          for(const [key,f] of Object.entries(h.files||{})){
            const a=el(past,'a',t('Descargar original','Download original')+' · '+({audio:t('Audio','Audio'),photo:t('Foto','Photo'),detailPhoto:t('Foto de detalle','Detail photo'),sketch:sources().sketch})[key]);
            a.href=link(f.blob);a.download='RUBIK-'+key+'-'+f.id;
            el(past,'br');
          }
          if(h.notes)el(past,'p',display(h.notes));
          if(h.reason)el(past,'p',display(h.changedBy)+' · '+display(h.reason));
        }
      }
      privacy();
      button(foot,t('Volver','Back'),()=>{
        if(dirty&&!confirm(t('¿Descartar los cambios sin guardar?','Discard unsaved changes?')))return;
        if(hasData())review();else start();
      });
      const commit=el(foot,'button',t('Guardar y revisar','Save and review'),'sv-main');
      commit.id='svSave';commit.type='submit';commit.setAttribute('form',form.id);
      const id=item?.id||crypto.randomUUID();
      form.onsubmit=e=>{
        e.preventDefault();
        const values={};
        for(const [index,name] of C.fields.entries()){
          const {value,source,checked}=cols[name];
          if(!(index<3 && absent.checked)){
            if(value.value.trim()&&!source.value){source.setCustomValidity(message('origin'));source.reportValidity();return;}
            try{C.parseCm(value.value);}catch{value.setCustomValidity(message('measure'));value.reportValidity();return;}
          }
          values[name]={raw:value.value,source:source.value,checked:checked.checked};
        }
        run(async()=>{
          const next=C.save(record,{id,kind:kind.value,label:original(detail,item?.label),zone:zone.value,roomId:planRoom.value||null,wall:plot(),
            room:rooms.find(r=>r.id===planRoom.value)?.name||original(room,item?.room),
            ...Object.fromEntries(extra.map(v=>[v.name,original(v,item?.[v.name])])),
            author:original(author,item?.author||last?.author),
            date:date.value,notes:original(comment,item?.notes),
            noOpening:absent.checked,reason:why?.value||'',files,values},rev,new Date().toISOString());
          await app.persistence.requireSaved(e);
          await checkCurrent();
          const saved=await store.write(next,record,active);
          if(!active())return;
          record=saved;review();
          notice.textContent=t('Visita guardada en este navegador','Visit saved in this browser')+' · '+display(saved.items.find(i=>i.id===id).room);
        });
      };
    }
    function report() {
      reset(t('Informe de visita de obra','Site visit report'));summary();
      if(record.notes?.length||record.items.some(i=>i.notes||i.files.audio))button(body,t('Ver y compartir notas','View and share notes'),review);
      const stale=record.items.some(item=>item.revision!==rev);
      const partial=record.items.some(item=>C.state(item,rev)!=='verified');
      const health=el(body,'p',stale?t('Ha cambiado el plano. Revisa las fichas antes de emitir el informe.','Plan changed. Review records before issuing the report.'):
        partial?t('Borrador parcial. Las cotas pendientes se identifican en cada página.','Partial draft. Unchecked dimensions are marked on each page.'):
        t('Medidas comprobadas por el profesional.','Measurements checked by the professional.'),'sv-alert');
      el(body,'p',t('Incluye el proyecto y el responsable. Las notas y los audios quedan fuera. Revisa los datos privados de cada imagen.','Includes project and surveyor. Notes and audio excluded. Check each image for private data.'));
      const options=el(body,'section',null,'sv-card');
      options.classList.add('sv-order');
      const rfq=toggle(options,t('Solicitar oferta al instalador','Request a quote from the installer'));
      rfq.id='svQuote';
      const order=el(options,'div');order.hidden=true;
      el(order,'p',t('Selecciona las fichas comprobadas. Se pide desglose de suministro, transporte, retirada e instalación, impuestos, plazos y vigencia.','Select checked records. Request itemised supply, delivery, removal, installation, taxes, lead time and validity.'));
      const scope=input(order,t('Trabajo solicitado · visible en el PDF','Work requested · shown in PDF'),'scope','','text',95);
      const chosen=new Set(),permissions=new Set(),rows=[];
      const count=el(order,'p');
      function update(){
        order.hidden=!rfq.checked;
        health.hidden=rfq.checked&&!stale;
        title.textContent=rfq.checked?t('Solicitud de oferta','Request for quotation'):t('Informe de visita de obra','Site visit report');
        count.textContent=t('Fichas seleccionadas','Selected records')+' · '+chosen.size+' / '+record.items.length;
        download.disabled=stale||(rfq.checked&&(!chosen.size||!scope.value.trim()));
        download.textContent=rfq.checked?t('Descargar solicitud','Download request'):t('Descargar PDF','Download PDF');
        for(const [row,pick] of rows){
          pick.parentElement.hidden=!rfq.checked;
          for(const box of row.querySelectorAll('.sv-media input'))box.disabled=rfq.checked&&!pick.checked;
        }
      }
      for(const [i,item] of record.items.entries()){
        const card=el(body,'section',null,'sv-card');
        el(card,'h3',(i+1)+' · '+display(item.room)+'  /  '+status()[C.state(item,rev)]);
        el(card,'p',describe(item));
        const ok=C.state(item,rev)==='verified';
        const pick=toggle(card,ok?t('Incluir en la solicitud','Include in request'):t('Completa la revisión para solicitar oferta','Finish checking before requesting a quote'));
        pick.disabled=!ok;pick.name='quoteItem';rows.push([card,pick]);
        pick.onchange=()=>{if(pick.checked)chosen.add(item.id);else chosen.delete(item.id);update();};
        el(card,'p',item.date+' · '+display(item.author));
        for(const [j,id] of C.fields.entries()){
          const f=item.values[id],row=el(card,'div',null,'sv-data');
          el(row,'span',(j>=3?kindOf(item)+' · ':'')+dimensions()[j]);
          el(row,'strong',f.raw?f.raw+' cm':'—');
          el(row,'span',[status()[f.status],sources()[f.source],f.by&&display(f.by)].filter(Boolean).join(' · '));
        }
        for(const kind of ['photo','detailPhoto','sketch'])if(item.files[kind]){
          const row=el(card,'div',null,'sv-media'),img=el(row,'img');img.alt=kind==='detailPhoto'?t('Foto de detalle','Detail photo'):sources()[kind];img.src=link(item.files[kind].blob);
          const box=toggle(row,t('Incluir imagen en el PDF','Include image in PDF')+' · '+(kind==='photo'?t('Fotografía','Photo'):img.alt));
          box.onchange=()=>box.checked?permissions.add(item.files[kind].id):permissions.delete(item.files[kind].id);
        }
      }
      button(foot,t('Revisar visita','Review visit'),review);
      const download=button(foot,t('Descargar PDF','Download PDF'),()=>run(async()=>{
        await checkCurrent();
        notice.textContent=t('Preparando informe…','Preparing report…');
        const fresh=async()=>{if(!store.matches(await store.read(key),record))throw Error('conflict');await checkCurrent();};
        await fresh();
        const quote=rfq.checked?display(scope.value.trim()):null;
        const items=rfq.checked?record.items.filter(i=>chosen.has(i.id)):record.items;
        if(rfq.checked&&(!quote||!items.length||items.some(i=>C.state(i,rev)!=='verified')))throw Error('invalid');
        const pdf=await window.RubikSiteVisitPdf({...record,items},{quote,kindOf,describe,t,display,dimensions:dimensions(),status:status(),sources:sources(),
          name:name(),partial,permissions});
        await fresh();
        const a=el(body,'a');a.download='RUBIK-'+(quote?t('solicitud','request'):t('visita','visit'))+'-v'+record.sequence+'.pdf';a.href=link(pdf);a.click();a.remove();
        notice.textContent=t('PDF preparado','PDF prepared');
      }),'sv-main');
      download.id='svDownload';rfq.onchange=scope.oninput=update;update();
    }
    const notesUI=window.RubikVisitNotes({
      app,dialog,body,foot,notice,t,display,el,input,button,toggle,reset,summary,run,link,review,
      getRecord:()=>record,revision:()=>rev,dirty:()=>{dirty=true;},
      discard:()=>!dirty||confirm(t('¿Descartar cambios sin guardar?','Discard unsaved changes?')),
      back:()=>hasData()?review():start(),
      async save(n,e,valid){
        await app.persistence.requireSaved(e);
        await checkCurrent();
        if(valid&&!valid())throw Error('changed');
        record=await store.write(C.addNote(record,n),record,active);
        if(active()){review();notice.textContent=t('Nota guardada en este navegador','Note saved in this browser')+(n.files?.audio?t(' · con nota de voz',' · with voice note'):'');}
      },
      async saveBands(slot,ids,e){
        await app.persistence.requireSaved(e);
        await notesUIFresh();
        record=await store.write(C.saveBands(record,slot,ids),record,active);
        if(active())review();
      },
      async linkProduct(id,ref,valid,e){
        await app.persistence.requireSaved(e);
        await notesUIFresh();
        if(!valid())throw Error('changed');
        record=await store.write(C.linkProduct(record,id,ref,rev),record,active);
        if(active())review();
      },
      async saveCommercial(id,ref,values,files,e){
        await app.persistence.requireSaved(e);
        await notesUIFresh();
        record=await store.write(C.saveCommercial(record,id,ref,values,files,rev),record,active);
      },
      fresh:notesUIFresh
    });
    window.addEventListener('floorplan-project-switched',switched);
    window.addEventListener('beforeunload',unloading);
    dialog.showModal();
    return run(()=>load(mode));
  }
  async function label(button) {
    try {
      const key=identity();
      const saved=await store.has(key);
      if(button.isConnected && key===identity())button.textContent=saved?t('Continuar visita','Resume visit'):t('Iniciar visita de obra','Start site visit');
    }catch{ /* Opening the visit itself reports local storage errors. */ }
  }
  window.addEventListener('rubik:visit-close',()=>{const b=document.getElementById('welcomeVisit');if(b)label(b);});
  async function whenRecorded(node,draw) {
    try {
      const key=identity();
      if(await store.has(key) && node.isConnected && key===identity())draw();
    }catch{ /* Survey entry remains available under Analyze. */ }
  }
  function products(roomId,returnToBoard,view){
    const existing=document.getElementById('siteVisitDialog');
    if(existing)existing.dispatchEvent(new CustomEvent('rubik-products',{detail:roomId}));
    else return open('products',roomId,returnToBoard,view);
  }
  window.RubikSiteVisit={open,label,async summary(){
    const k=identity(),record=await store.read(k);
    if(k===identity())return {notes:record.notes?.length||0,items:record.items?.length||0};
  },whenRecorded,products};
})();
