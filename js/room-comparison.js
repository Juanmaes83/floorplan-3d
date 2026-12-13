// A receipt binds the preference to one pair and one snapshot. It is not proof of identity.
async function roomChoiceCodes(snapshot,entry,room,ids){
  const key=JSON.stringify([entry,room,ids,snapshot]);
  return Promise.all(['A','B'].map(async side=>{
    const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key+side));
    const tag=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('').slice(0,32);
    return 'R360-'+tag+'-'+side;
  }));
}
window.mountRoom360=function(parent,visitRoomId){
  const app=window.FloorPlanApp;
  const es=document.documentElement.lang!=='en';
  const text=(a,b)=>es?a:b;
  const panel=document.createElement('details');
  panel.style.cssText='max-width:100%;width:100%;padding:10px 0';
  panel.dataset.roomComparison='';
  parent.append(panel);
  const el=(tag,content,target=panel)=>{
    const node=document.createElement(tag);node.textContent=content;target.append(node);return node;
  };
  el('summary',text('Comparar dos suelos de mi proyecto · 360°','Compare two floors in my project · 360°')).style.cursor='pointer';
  const fromVisit=typeof visitRoomId==='string'&&visitRoomId.length>0;
  let built=false;
  panel.ontoggle=()=>{
    if(!panel.open||built)return;
    const api=window.View3D;if(!api)return;
    built=true;
    const {rooms,materials}=api.options360();
    // Render rebuilds its settings as asynchronous thumbnails arrive.
    const entryAtOpen=app.entryId,langAtOpen=document.documentElement.lang;
    const projectAtOpen=JSON.stringify(app.project);
    panel.canReuse360=()=>panel.open&&app.entryId===entryAtOpen&&
      document.documentElement.lang===langAtOpen&&JSON.stringify(app.project)===projectAtOpen;
    function select(label,values){
      const wrap=el('label',label);wrap.style.display='block';
      const box=el('select','',wrap);box.style.cssText='width:100%;min-height:44px;margin:4px 0 8px';
      for(const [id,title] of values)box.add(new Option(title,id));
      return box;
    }
    if(fromVisit&&!rooms.some(([id])=>id===visitRoomId)){
      el('p',text('Esta zona no tiene vista 360° disponible.','No 360° view is available for this area.'));
      return;
    }
    const room=select(text('Estancia','Room'),rooms);
    if(fromVisit)room.value=visitRoomId;
    const a=select(text('Suelo A','Floor A'),materials),b=select(text('Suelo B','Floor B'),materials);
    room.onchange=()=>{
      const current=app.project.rooms.find(r=>r.id===room.value)?.floorMaterialId;
      if(materials.some(([id])=>id===current))a.value=current;
      if(fromVisit){a.value=materials.some(([id])=>id===current)?current:'';b.value='';return;}
      b.value=materials.find(([id])=>id==='mat_walnut'&&id!==a.value)?.[0]||materials.find(([id])=>id!==a.value)?.[0]||'';
    };room.onchange();
    // A project finish missing from the viewer must not silently become the first option.
    if(fromVisit){
      const chosen=a.value;
      a.add(new Option(text('Elegir suelo A','Choose floor A'),''),0);a.value=chosen;
      b.add(new Option(text('Elegir alternativa','Choose alternative'),''),0);b.value='';
    }
    const costs=el('div','');costs.dataset.floorCosts='';costs.role='status';
    const currency=new Intl.NumberFormat(es?'es-ES':'en-GB',{style:'currency',currency:'EUR'});
    function pricePreview(){
      costs.replaceChildren();
      if(fromVisit&&(!a.value||!b.value||a.value===b.value)){
        costs.textContent=text('Selecciona dos acabados distintos para comparar.','Choose two different finishes to compare.');return '';
      }
      let quote;
      try{quote=window.FloorPlanBudgetUI?.compareFloorCosts(room.value,[a.value,b.value])}
      catch{quote=null}
      if(!quote){costs.textContent=text('Estimación no disponible','Estimate unavailable');return ''}
      const {area,status,lines,delta}=quote;
      const surface=area.toLocaleString(es?'es-ES':'en-GB',{maximumFractionDigits:2})+' m²';
      el('strong',(status==='estimated'?'≈ ':'')+surface+text(' · Pavimento sin IVA',' · Flooring excl. VAT'),costs);
      lines.forEach((line,i)=>{
        const desc=line?currency.format(line.net)+' · '+currency.format(line.unitPrice)+'/m² · '+line.waste+text(' % merma','% waste'):text('Sin precio revisado','No reviewed price');
        el('div',(i?'B':'A')+' · '+desc,costs);
      });
      if(delta!==null)el('strong',text('Diferencia B − A','Difference B − A')+' · '+(delta>0?'+':'')+currency.format(delta),costs);
      else el('small',text('Revisa los precios por m² en Presupuestar para calcular la diferencia.','Review prices per m² in Budget to compare.'),costs);
      return JSON.stringify(quote);
    }
    for(const choice of [room,a,b])choice.addEventListener('change',pricePreview);
    pricePreview();
    const button=el('button',text('Generar vistas 360°','Generate 360° views'));
    button.className='btn primary';button.type='button';button.disabled=!room.value||materials.length<2;
    const update=()=>{button.disabled=!room.value||materials.length<2||(fromVisit&&(!a.value||!b.value||a.value===b.value));};
    if(fromVisit){
      for(const field of [room,a,b])field.addEventListener('change',update);
      update();
    }
    let syncFilm=()=>{};
    // Only the supervised local editor supplies this binding.
    if(typeof window.rubikLocalFilm==='function'){
      const film=el('button',text('Preparar película 360° en Blender','Prepare 360° film in Blender'));
      film.type='button';film.className='btn';film.dataset.localFilm='';
      const note=el('p','');note.role='status';
      let busy=false;
      const outside=()=>['terrace','balcony'].includes(app.project.rooms.find(r=>r.id===room.value)?.family);
      const supported=()=>!!room.value&&!outside()&&a.value==='mat_wood'&&b.value==='mat_walnut';
      function refreshFilm(){
        const allowed=supported();
        film.disabled=busy||!allowed;
        if(outside()){
          note.textContent=text('La película local requiere un interior con techo. Puedes seguir comparando acabados sin iniciar Blender.','The local film needs an interior with a ceiling. You can compare finishes without starting Blender.');
          return;
        }
        note.textContent=allowed
          ?text('Piloto local · 25 s · 1440p. Una estancia por sesión. Confirma en la ventana de producción.','Local pilot · 25 s · 1440p. One room per session. Confirm in the production window.')
          :text('Para esta película elige Roble en A y Nogal en B.','For this film choose Oak for A and Walnut for B.');
      }
      for(const field of [room,a,b])field.addEventListener('change',refreshFilm);
      syncFilm=refreshFilm;refreshFilm();
      film.onclick=async()=>{
        if(busy||film.disabled||!supported())return;
        busy=true;film.disabled=true;
        const selection=[room.value,a.value,b.value];
        try{
          const opened=panel.canReuse360()&&await window.rubikLocalFilm(...selection);
          note.textContent=opened
            ?text('Producción local abierta. Vuelve aquí para comparar.','Local production is open. Return here to compare.')
            :text('Comprueba la revisión de origen y los acabados originales antes de continuar.','Check the source revision and original finishes before continuing.');
        }catch{
          note.textContent=text('No se pudo abrir la producción local. Revisa la consola del operador.','Local production unavailable. Check the operator console.');
        }finally{
          busy=false;
          if(selection.some((v,i)=>v!==[room.value,a.value,b.value][i]))refreshFilm();
          else film.disabled=!supported();
        }
      };
    }
    const msg=el('p',text('Vista orientativa de la planta activa. Se conserva el proyecto.','Illustrative view of the active level. Your project stays unchanged.'));
    msg.role='status';
    const review=el('details','');
    el('summary',text('Revisar respuesta del cliente','Review client reply'),review);
    el('p',text('Selecciona la misma estancia y los dos suelos en el orden enviado. Pega la respuesta y verifica el remitente. El código solo comprueba la comparación.','Select the same room and floors in the original order. Paste the reply and check the sender. The code only checks the comparison.'),review);
    const input=el('textarea','',review);
    input.setAttribute('aria-label',text('Respuesta del cliente','Client reply'));
    input.style.cssText='width:100%;min-height:80px';input.maxLength=4096;
    const inspect=el('button',text('Comprobar elección','Check choice'),review);
    inspect.type='button';inspect.className='btn';
    const result=el('p','',review);result.role='status';
    const apply=el('button',text('Confirmar y aplicar suelo','Confirm and apply floor'),review);
    apply.type='button';apply.className='btn primary';apply.hidden=true;
    let version=0,proposal;
    function clear(){version++;proposal=null;apply.hidden=true;result.textContent=''}
    for(const item of [room,a,b,input])item.addEventListener('input',clear);
    const outdated=text('La respuesta no corresponde a esta comparación. Comprueba proyecto, revisión, estancia y acabados.','Reply does not match. Check project, revision, room and floors.');
    inspect.onclick=async()=>{
      clear();const v=version;
      const snapshot=JSON.stringify(app.project),entry=app.entryId,id=room.value,ids=[a.value,b.value];
      const codes=input.value.match(/R360-[a-f0-9]{32}-[AB]\b/g)||[];
      if(codes.length!==1||ids[0]===ids[1]){result.textContent=outdated;return}
      try{
        const expected=await roomChoiceCodes(snapshot,entry,id,ids);
        if(version!==v)return;
        const side=expected.indexOf(codes[0]);
        if(side<0||app.entryId!==entry||JSON.stringify(app.project)!==snapshot){result.textContent=outdated;return}
        const current=app.project.rooms.find(r=>r.id===id)?.floorMaterialId;
        const label=k=>materials.find(([key])=>key===k)?.[1]||'—';
        result.textContent=room.selectedOptions[0].text+' · '+label(current)+' → '+label(ids[side]);
        if(current===ids[side]){result.textContent+=text(' · Ya aplicado',' · Already applied');return}
        proposal={snapshot,entry,id,material:ids[side],quote:pricePreview()};
        apply.hidden=false;
      }catch{result.textContent=outdated}
    };
    apply.onclick=()=>{
      const next=proposal;clear();
      if(next&&next.quote!==pricePreview()){result.textContent=text('El presupuesto ha cambiado. Comprueba la elección de nuevo.','Budget changed. Check the choice again.');return}
      if(!next||!app.applyReviewedFloor360(next)){result.textContent=outdated;return}
      panel.closest('dialog')?.close();
    };
    const restoreLabel=el('label',text('Recuperar comparación guardada · solo profesional','Restore saved comparison · professional only'));
    const restore=el('input','',restoreLabel);
    restore.type='file';restore.accept='.rubik360';restore.style.cssText='display:block;width:100%;margin:8px 0';
    const invalid=text('Archivo 360° dañado o incompatible.','Damaged or incompatible 360° file.');
    const stale=text('Abre el proyecto y la revisión originales para recuperar esta comparación.','Open the original project and revision to restore this comparison.');
    const format='rubik360-v1',limit=32*1024*1024;
    async function checksum(payload){
      const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload)));
      return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
    }
    function showPair({images,labels,codes,title,revision,camera},refs){
        if(!panel.isConnected)return;
        const data={images,labels,codes,title,revision};
        const modal=document.createElement('dialog');
        modal.setAttribute('data-assistant-inline','');
        modal.style.cssText='display:flex;flex-direction:column;padding:0;border:0;width:96vw;height:92dvh;background:#102829;color:white';
        const bar=el('div','',modal);
        bar.style.cssText='display:flex;flex-wrap:wrap;gap:4px;justify-content:space-between';
        const close=el('button',text('Volver al proyecto','Back to project'),bar);
        const save=el('button',text('Guardar archivo de trabajo','Save working file'),bar);
        save.type='button';save.className='btn';
        save.title=text('Archivo privado del profesional. Para el cliente usa la entrega HTML.','Private working copy. Use the HTML delivery for clients.');
        save.onclick=async()=>{
          const payload={...data,camera,room:refs.room,ids:refs.ids};
          const blob=new Blob([JSON.stringify({format,payload,checksum:await checksum(payload)})],{type:'application/octet-stream'});
          if(blob.size>limit){save.textContent=invalid;return}
          const link=document.createElement('a');
          link.download='comparacion-'+revision+'.rubik360';link.href=URL.createObjectURL(blob);
          link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
        };
        close.className='btn';close.type='button';close.onclick=()=>modal.close();
        const frame=el('iframe','',modal);
        frame.style.cssText='width:100%;flex:1;min-height:0;border:0';
        frame.title=data.title;
        frame.src='salon360/index.html?proyecto';
        const ready=e=>{
          if(e.origin!==location.origin||e.source!==frame.contentWindow||e.data!=='pair-ready')return;
          frame.contentWindow.postMessage({type:'pair',data},location.origin);
          window.removeEventListener('message',ready);
        };
        window.addEventListener('message',ready);
        modal.onclose=()=>{window.removeEventListener('message',ready);modal.remove();button.focus()};
        document.body.append(modal);modal.showModal();msg.textContent=data.title;
    }
    async function run(task){
      button.disabled=restore.disabled=true;
      msg.textContent=text('Preparando la comparación…','Preparing comparison…');
      try{await task()}catch(e){msg.textContent=e.message}
      finally{restore.disabled=false;update()}
    }
    button.onclick=()=>run(async()=>{
      const refs={room:room.value,ids:[a.value,b.value]};
      showPair(await api.compareRoom360(refs.room,refs.ids),refs);
    });
    restore.onchange=()=>{
      const file=restore.files[0];restore.value='';
      if(!file)return;
      run(async()=>{
        const snapshot=JSON.stringify(app.project),entry=app.entryId;
        let archive;
        if(file.size>limit)throw Error(invalid);
        try{archive=JSON.parse(await file.text())}catch{throw Error(invalid)}
        const x=archive?.payload;
        const pair=v=>Array.isArray(v)&&v.length===2&&v.every(i=>typeof i==='string');
        if(archive?.format!==format||!x||!pair(x.images)||!pair(x.ids)||!pair(x.labels)||!pair(x.codes)||
          x.ids[0]===x.ids[1]||x.images[0]===x.images[1]||typeof x.title!=='string'||
          typeof x.revision!=='string'||!/^[a-f0-9]{12}$/.test(x.revision)||
          !Array.isArray(x.camera)||x.camera.length!==3||!x.camera.every(Number.isFinite)||
          archive.checksum!==await checksum(x))throw Error(invalid);
        const expected=await roomChoiceCodes(snapshot,entry,x.room,x.ids);
        if(!rooms.some(([id])=>id===x.room)||!x.ids.every(k=>materials.some(([id])=>k===id))||
          expected.some((code,i)=>code!==x.codes[i]))throw Error(stale);
        for(const src of x.images){
          if(!src.startsWith('data:image/jpeg;base64,/9j/')||/[^a-zA-Z0-9+/=]/.test(src.slice(23)))throw Error(invalid);
          const img=new Image();img.src=src;
          try{await img.decode()}catch{throw Error(invalid)}
          if(img.naturalWidth!==3072||img.naturalHeight!==1536)throw Error(invalid);
        }
        if(entry!==app.entryId||JSON.stringify(app.project)!==snapshot)throw Error(stale);
        clear();input.value='';room.value=x.room;[a.value,b.value]=x.ids;pricePreview();syncFilm();
        showPair(x,x);
      });
    };
  };
  if(fromVisit)panel.open=true;
};
