/* Phase C1: «Cantidades del proyecto» in Presupuestar. Shows FloorPlanQuantitySchedule tables (rooms, floor finishes,
   walls, openings, furniture) with each figure's status, and exports them as one CSV for a Spanish spreadsheet.
   Read-only: nothing here changes the project. Unavailable figures read «—», never 0. */
(function(){
 'use strict';
 const app=window.FloorPlanApp,S=window.FloorPlanQuantitySchedule;if(!app||!S)return;
 const tx=(es,en,zh)=>({es,en,zh})[typeof LANG==='string'?LANG:'es']||es;
 const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;parent?.append(n);return n;};
 const btn=(text,parent,cls='btn')=>{const b=el('button',text,parent,cls);b.type='button';return b;};
 const local=v=>typeof nm==='function'?nm(v):v;
 const num=(v,d=2)=>v===null||v===undefined?'—':v.toLocaleString(typeof LANG==='string'&&LANG==='en'?'en-GB':'es-ES',{minimumFractionDigits:d,maximumFractionDigits:d});
 const STATUS=()=>({measured:tx('Medido','Measured','已测量'),estimated:tx('Estimado','Estimated','估算'),unavailable:tx('No disponible','Unavailable','不可用')});
 const KIND=()=>({door:tx('Puerta','Door','门'),'sliding-door':tx('Puerta corredera','Sliding door','推拉门'),window:tx('Ventana','Window','窗'),opening:tx('Hueco de paso','Opening','开口')});
 const LIFE=()=>({existing:tx('Muros existentes','Existing walls','现有墙'),new:tx('Muros nuevos','New walls','新墙'),demolished:tx('Muros a demoler','Walls to demolish','拆除墙')});
 const labels=()=>({section:tx('Apartado','Section','部分'),item:tx('Elemento','Item','项目'),quantity:tx('Cantidad','Quantity','数量'),unit:tx('Unidad','Unit','单位'),detail:tx('Detalle','Detail','详情'),status:tx('Estado','Status','状态'),
  rooms:tx('Estancias','Rooms','房间'),floors:tx('Pavimentos','Floor finishes','地面'),walls:tx('Muros','Walls','墙体'),openings:tx('Carpinterías','Doors and windows','门窗'),passages:tx('Huecos de paso','Open passages','门洞'),furniture:tx('Mobiliario','Furniture','家具'),
  perimeter:tx('perímetro','perimeter','周长'),wallNet:tx('paredes netas','net walls','净墙面'),excluded:tx('fuera del cómputo','excluded from total','不计入'),segments:tx('tramos','segments','段'),faceNet:tx('cara neta','net face','净面'),
  statusText:s=>STATUS()[s]||'',wallStatus:s=>LIFE()[s]||s,kind:k=>KIND()[k]||k});
 const slug=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w]+/g,'-').replace(/^-|-$/g,'').toLowerCase().slice(0,50)||'proyecto';
 const schedule=()=>S.build(app.project,{name:local});
 const dialog=el('dialog',undefined,document.body,'ai-render-dialog quantity-dialog');dialog.id='quantityDialog';dialog.setAttribute('aria-labelledby','quantityTitle');
 let returnFocus=null;dialog.addEventListener('close',()=>returnFocus?.focus?.({preventScroll:true}));
 function table(parent,caption,head,rows,id){const wrap=el('div',undefined,parent,'quantity-table-wrap');const t=el('table',undefined,wrap,'quantity-table');t.id=id;el('caption',caption,t);const tr=el('tr',undefined,el('thead',undefined,t));for(const h of head)el('th',h,tr).scope='col';const tb=el('tbody',undefined,t);for(const r of rows){const row=el('tr',undefined,tb);r.forEach((c,i)=>{const td=el(i===0?'th':'td',c,row);if(i===0)td.scope='row';else if(/^[\d—]/.test(c))td.className='is-num';});}return t;}
 function open(options){
  returnFocus=document.activeElement;const s=schedule(),st=STATUS(),L=labels();dialog.replaceChildren();
  const head=el('div',undefined,dialog,'ai-render-head');el('h2',tx('Cantidades del proyecto','Project quantities','项目工程量'),head).id='quantityTitle';
  const close=btn(tx('Cerrar','Close','关闭'),head);close.id='quantityClose';close.onclick=()=>dialog.close();
  const note=el('p',undefined,dialog,'ai-render-note');note.id='quantityNote';
  note.textContent=tx(`Cantidades calculadas desde la geometría del proyecto (${st[s.totals.floorStatus].toLowerCase()}: ${s.totals.floorStatus==='measured'?'escala calibrada':'escala sin calibrar con una medida conocida'}). Son la base de las partidas; los precios van aparte. «—» = no se puede calcular con la geometría actual.`,`Quantities calculated from the project geometry (${st[s.totals.floorStatus].toLowerCase()}). They are the base of budget items; prices are separate. «—» = cannot be calculated with the current geometry.`,'根据项目几何计算的工程量。');
  if(app.levelContext)el('p',tx('Edificio de varias plantas: las cantidades son de la planta activa.','Multi-level building: quantities are for the active level.','多层建筑：工程量为当前楼层。'),dialog,'quantity-level');
  const sum=el('dl',undefined,dialog,'quantity-summary');sum.id='quantitySummary';const fact=(k,v)=>{const g=el('div',undefined,sum);el('dt',k,g);el('dd',v,g);};
  fact(tx('Superficie útil','Usable area','使用面积'),`${num(s.totals.floorM2)} m²`);fact(tx('Muros','Walls','墙体'),`${num(s.totals.walls.lengthM)} m`);fact(tx('Paredes netas (caras)','Net wall faces','净墙面'),`${num(s.totals.walls.surfaceNetM2)} m²`);{const pas=s.totals.openingsByKind?.opening||0;fact(tx('Carpinterías','Doors and windows','门窗'),`${s.totals.openings-pas} ud`);if(pas)fact(tx('Huecos de paso','Open passages','门洞'),`${pas} ud`);}fact(tx('Mobiliario','Furniture','家具'),`${s.totals.furniture} ud`);
  const row=el('div',undefined,dialog,'tour-video-actions');const dl=btn(tx('Descargar cantidades (CSV)','Download quantities (CSV)','下载工程量 (CSV)'),row,'btn primary');dl.id='quantityDownload';
  dl.onclick=()=>{const blob=new Blob([S.csv(schedule(),labels())],{type:'text/csv;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`rubik-sota-cantidades-${slug(local(app.project.name))}.csv`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);};
  table(dialog,L.rooms,[tx('Estancia','Room','房间'),tx('Suelo m²','Floor m²','地面 m²'),tx('Perímetro m','Perimeter m','周长 m'),tx('Paredes netas m²','Net walls m²','净墙面 m²'),tx('Pavimento','Floor finish','地面材料'),L.status],
   s.rooms.map(r=>[local(r.name)+(r.counted?'':' *'),num(r.floorM2),num(r.perimeterM),num(r.wallNetM2)+(r.wallNetM2!==null&&!r.wallComplete?' ⚠':''),(r.floorMaterial?local(r.floorMaterial):'—'),st[r.status]]),'quantityRooms');
  el('p',tx('* Fuera del cómputo de superficie útil. ⚠ Paredes parciales: parte del contorno no coincide con un muro.','* Excluded from usable area. ⚠ Partial walls: part of the outline does not match a wall.','* 不计入面积。⚠ 部分墙体。'),dialog,'quantity-foot');
  const ids=new Set(window.FloorPlanBudgetUI?.summary()?.lines.map(l=>l.id));
  table(dialog,L.floors,[tx('Pavimento','Floor finish','地面材料'),'m²',L.rooms,L.status],s.floors.map(f=>[f.name?local(f.name):'—',num(f.areaM2),f.rooms.map(local).join(', '),st[f.status]]),'quantityFloors');
  table(dialog,L.walls,[tx('Tipo','Type','类型'),tx('Longitud m','Length m','长度 m'),tx('Tramos','Segments','段'),tx('Cara neta m²','Net face m²','净面 m²'),L.status],s.walls.map(w=>[L.wallStatus(w.lifecycle),num(w.lengthM),String(w.count),num(w.faceNetM2),st[w.status]]),'quantityWalls');
  table(dialog,L.openings,[tx('Tipo','Type','类型'),tx('Ancho × alto','Width × height','宽 × 高'),tx('Unidades','Units','数量')],s.openings.map(o=>[L.kind(o.kind),`${o.widthCm} × ${o.heightCm} cm`,String(o.count)]),'quantityOpenings');
  if(window.RubikCarpentryUI&&s.openings.length){const c=btn(tx('Cuadro de carpintería con marcas…','Door and window schedule with marks…','带标记的门窗表…'),dialog);c.id='quantityCarpentry';c.onclick=()=>{dialog.close();window.RubikCarpentryUI.open();};}
  table(dialog,L.furniture,[tx('Elemento','Item','项目'),tx('Unidades','Units','数量')],s.furniture.map(f=>[local(f.name),String(f.count)]),'quantityFurniture');
  function linkRows(tableId,items,map){
   dialog.querySelectorAll('#'+tableId+' tbody tr').forEach((row,index)=>{
    const id=map(items[index]);
    if(!ids.has(id))return;
    const jump=btn(tx('Ver partida','View item','查看条目'),row.lastElementChild);
    jump.onclick=()=>{dialog.close();window.FloorPlanBudgetUI.open({item:id,quantitySource:{tableId,index}})};
   });
  }
  linkRows('quantityRooms',s.rooms,r=>'floor:'+app.project.rooms.find(x=>x.id===r.id)?.floorMaterialId);
  linkRows('quantityFloors',s.floors,f=>'floor:'+f.materialId);
  linkRows('quantityOpenings',s.openings,o=>'opening:'+o.kind);
  linkRows('quantityWalls',s.walls,w=>({existing:'paint',new:'partition-new',demolished:'demolition'})[w.lifecycle]);
  const box=el('section');box.id='wallBreakdown';dialog.insertBefore(box,sum.nextSibling);
  const filters=el('div',undefined,box,'mod-filters');
  const scope=el('select',undefined,filters);scope.id='wallScope';scope.setAttribute('aria-label',L.walls);
  scope.add(new Option(tx('Todas las paredes','All walls','所有墙体'),''));
  for(const r of app.project.rooms)scope.add(new Option(local(r.name),r.id));
  const search=el('input',undefined,filters);search.type='search';search.placeholder=tx('Buscar muro','Find wall','搜索墙体');search.setAttribute('aria-label',search.placeholder);
  const label=el('label',undefined,filters),only=el('input',undefined,label);only.type='checkbox';only.id='onlyWalls';
  label.append(tx(' Solo selección',' Selected only',' 仅选中'));
  const all=btn(tx('Seleccionar visibles','Select visible','选择可见'),filters,'btn'),clear=btn(tx('Limpiar','Clear','清除'),filters,'btn');
  const info=el('output',undefined,box),list=el('div',undefined,box);list.className='mod-rows';
  const isolated=options?.singleWallId;
  if(isolated&&!app.project.walls.some(w=>w.id===isolated))return;
  const chosen=isolated?new Set([isolated]):window.RubikViews?.wallSelection()||new Set(),Q=window.FloorPlanQuantities;
  only.checked=!!isolated||options?.selectedOnly===true;
  if(isolated)el('small',tx('Selección temporal. Se conservan las marcas del plano.','Temporary selection. Plan marks are preserved.','临时选择，保留平面标记。'),filters);
  if(!chosen.size&&ui.sel?.kind==='wall'&&app.project.walls.some(w=>w.id===ui.sel.id))chosen.add(ui.sel.id);
  const lifecycle=el('select',undefined,filters);lifecycle.id='wallType';
  lifecycle.add(new Option(tx('Todos los tipos','All types','全部类型'),''));
  lifecycle.setAttribute('aria-label',lifecycle.options[0].text);
  for(const [id,title] of Object.entries(LIFE()))lifecycle.add(new Option(title,id));
  const item=el('select',undefined,filters);item.id='wallItem';
  item.add(new Option(tx('Todas las partidas','All items','全部项目'),''));
  item.setAttribute('aria-label',item.options[0].text);
  const groups={
   paint:{label:tx('Pintura · dos caras','Paint · both faces','油漆 · 双面'),types:['new','existing']},
   'partition-new':{label:tx('Tabiquería · neto','Partitions · net','隔墙 · 净面积'),types:['new']},
   demolition:{label:tx('Demolición · bruto','Demolition · gross','拆除 · 总面积'),types:['demolished']}
  };
  for(const [id,g] of Object.entries(groups))item.add(new Option(g.label,id));
  const actions=el('div',undefined,box,'mod-filters');
  const finish=btn(tx('Acabado del muro','Wall finish','墙面饰材'),actions),catalog=btn(tx('Mis catálogos','My catalogs','我的目录'),actions),budget=btn(tx('Revisar partida','Review item','检查项目'),actions);
  finish.id='modFinish';catalog.id='modCatalog';budget.id='modBudget';
  const ask=b=>confirm(b.textContent+' · '+tx('¿Continuar sin añadir partidas?','Continue without adding items?','继续且不添加项目？'));
  finish.onclick=()=>{if(chosen.size!==1||!ask(finish))return;dialog.close();window.FloorPlanSurfaceUI.open({kind:'wall',id:scope.value,wallId:[...chosen][0]});};
  catalog.onclick=()=>{if(!ask(catalog))return;dialog.close();window.RubikCatalogUI.open();};
  budget.onclick=()=>{
   if(!item.value||!ask(budget))return;
   dialog.close();window.FloorPlanBudgetUI.open();
   const tr=document.querySelector('dialog[open] tr[data-item="'+item.value+'"]');
   if(tr){tr.tabIndex=-1;tr.focus();tr.scrollIntoView({block:'center'});}
  };
  const walls=new Map(app.project.walls.map(w=>[w.id,w]));
  lifecycle.onchange=refresh;
  item.onchange=()=>{if(item.value)scope.value='';scope.disabled=!!item.value;refresh();};
  const coverage=el('small',undefined,box);
  coverage.id='modBudgetScope';coverage.setAttribute('role','status');
  budget.setAttribute('aria-describedby',coverage.id);
  const full=dl.onclick;
  function refresh(){
   const room=scope.value&&Q.room(app.project,scope.value);
   const names=new Map(app.project.walls.map((w,i)=>[w.id,tx('Muro','Wall','墙')+' '+(i+1)]));
   const records=room?(room.wallFaces.segments||[]):app.project.walls.map(w=>{
    const {quantities:q,status}=Q.wall(app.project,w);
    return {wallId:w.id,grossAreaM2:q.faceGrossAreaM2,openingAreaM2:q.faceOpeningAreaM2,netAreaM2:q.faceNetAreaM2,status};
   });
   const visible=records.filter(r=>{
    const type=walls.get(r.wallId)?.status;
    return (!lifecycle.value||type===lifecycle.value)&&(!item.value||groups[item.value].types.includes(type))&&(names.get(r.wallId)+' '+r.wallId).toLowerCase().includes(search.value.trim().toLowerCase());});
   window.RubikViews?.markWalls();
   const sole=chosen.size===1?[...chosen][0]:null;
   finish.disabled=!window.FloorPlanSurfaceUI||!sole||!visible.some(r=>r.wallId===sole)||walls.get(sole)?.status==='demolished';
   catalog.disabled=!window.RubikCatalogUI;
   budget.disabled=!item.value||!visible.length||!window.FloorPlanBudgetUI?.current()?.budget.items.some(i=>i.id===item.value);
   const filtered=visible.filter(r=>!only.checked||chosen.has(r.wallId));
   const subset=!!item.value&&(only.checked||!!search.value||!!lifecycle.value);
   coverage.hidden=!subset;
   coverage.textContent=subset?tx('El filtro limita las mediciones y el CSV. El presupuesto y sus precios abarcan toda la partida.','Filters apply to measurements and CSV. Budget prices cover the entire item.','筛选仅影响工程量和 CSV，预算价格适用于整个项目。'):'';
   if(!filtered.length)budget.disabled=true;
   all.onclick=()=>{visible.forEach(r=>chosen.add(r.wallId));refresh();};
   const amount=r=>item.value==='demolition'?r.grossAreaM2:item.value==='paint'?Q.wall(app.project,r.wallId).quantities.wallSurfaceNetAreaM2:r.netAreaM2;
   const head=[tx('Muro · cara','Wall · face','墙面'),tx('Bruto m²','Gross m²','总面积 m²'),tx('Huecos m²','Openings m²','洞口 m²'),tx('Neto m²','Net m²','净面积 m²'),L.status];
   const rows=filtered.map(r=>[names.get(r.wallId)+(room?' · '+(r.face===1?'A':'B'):''),num(r.grossAreaM2),num(r.openingAreaM2),num(r.netAreaM2),st[r.status||room?.wallFaces?.status||room?.status]||'—']);
   if(item.value){head.push(groups[item.value].label+' m²');rows.forEach((row,i)=>row.push(num(amount(filtered[i]))));}
   list.replaceChildren();const t=table(list,room?tx('Tramos por cara','Face segments','墙面分段'):tx('Muros físicos · una cara','Physical walls · one face','实体墙 · 单面'),head,rows,'modFaces');
   filtered.forEach((r,i)=>{
    const cell=t.tBodies[0].rows[i].cells[0],name=cell.textContent;cell.replaceChildren();
    const check=el('input',undefined,cell);check.type='checkbox';check.checked=chosen.has(r.wallId);check.setAttribute('aria-label',name);
    check.onchange=()=>{if(check.checked)chosen.add(r.wallId);else chosen.delete(r.wallId);refresh();};
    const locate=btn(name,cell,'btn');locate.onclick=()=>{dialog.close();window.FloorPlanProfessionalUI.close();window.select({kind:'wall',id:r.wallId});};
   });
   info.textContent=tx('Plano · selección de muros','Plan · selected walls','平面 · 已选墙体')+' '+chosen.size+' · '+(filtered.length&&filtered.every(r=>Number.isFinite(amount(r)))?num(filtered.reduce((a,r)=>a+amount(r),0))+' m²':'—');
   const limited=!!item.value||!!lifecycle.value||only.checked||!!scope.value||!!search.value;
   for(const wrap of dialog.querySelectorAll(':scope > .quantity-table-wrap'))wrap.hidden=limited;
   dl.textContent=limited?tx('Descargar muros filtrados (CSV)','Download filtered walls (CSV)','下载筛选墙体 (CSV)'):tx('Descargar cantidades (CSV)','Download quantities (CSV)','下载工程量 (CSV)');
   dl.disabled=limited&&!rows.length;
   dl.onclick=!limited?full:()=>{
    const csv=[['ID',tx('Estancia','Room','房间'),...head],...rows.map((r,i)=>[filtered[i].wallId,scope.options[scope.selectedIndex].text,...r])].map(row=>row.map(v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(';')).join('\r\n');
    const a=el('a');a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));a.download='rubik-walls.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
   };
  }
  clear.onclick=()=>{chosen.clear();only.checked=false;refresh();};
  search.oninput=scope.onchange=only.onchange=refresh;refresh();
  dialog.showModal();scope.focus({preventScroll:true});dialog.scrollTop=0;
 }
 window.FloorPlanQuantityUI={open,schedule};
})();
