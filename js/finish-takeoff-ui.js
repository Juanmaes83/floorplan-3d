(function () {
  'use strict';
  const F=window.FloorPlanFinishTakeoff, app=window.FloorPlanApp;
  if (!F || !app || window.RUBIK_DELIVERY) return;
  const KEY='rubik-finish-recipes-v1', R=window.FloorPlanRollPlan;
  const tx=(es,en,zh)=>({es,en,zh})[typeof LANG==='string'?LANG:'es']||es;
  const name=value=>String(value??'').replace(typeof LANG==='string'&&LANG==='zh'?/[\u0000-\u001f]/g:/[\u0000-\u001f\u3400-\u9fff\uf900-\ufaff\u{20000}-\u{323af}]/gu,' ').trim();
  const modelName=record=>name(window.FloorPlanDisplayName?.(record?.name,'room')||record?.name)||tx('Estancia','Room','房间');
  const recipeName=recipe=>name(recipe.name)||tx('Receta','Recipe','配方');
  const units=()=>({kg:'kg',l:'l',m:'m',m2:'m²',unit:tx('ud','pcs','件')});
  const number=v=>v==null?'—':new Intl.NumberFormat(tx('es-ES','en-GB','zh-CN'),{maximumFractionDigits:3}).format(v);
  const qty=(v,unit='m')=>v==null?'—':number(v)+' '+units()[unit];

  function el(tag,parent,props={}) {
    const node=Object.assign(document.createElement(tag),props);
    parent?.append(node);
    return node;
  }
  const text=(tag,parent,value)=>el(tag,parent,{textContent:value});
  const button=(parent,label,onclick,id)=>el('button',parent,{type:'button',className:'btn',textContent:label,onclick,...(id?{id}:{})});
  const label=(parent,caption,control)=>{
    const node=text('label',parent,caption);
    node.append(control);
  };
  const select=(parent,id,caption,values,current)=>{
    const node=el('select',null,{id});
    node.append(...values.map(([id,n])=>new Option(n,id)));
    if (values.some(([id])=>id===current)) node.value=current;
    label(parent,caption,node);
    return node;
  };
  el('link',document.head,{rel:'stylesheet',href:'css/finish-takeoff.css'});
  const dialog=el('dialog',document.body,{id:'finishDialog',className:'ai-render-dialog finish-dialog'});
  dialog.setAttribute('aria-labelledby','finishDialogTitle');
  const head=el('div',dialog,{className:'ai-render-head'});
  const heading=el('h2',head,{id:'finishDialogTitle',tabIndex:-1});
  const close=button(head,'',()=>dialog.close(),'finishClose');
  const body=el('div',dialog);
  const status=el('p',dialog,{id:'finishStatus'});
  status.setAttribute('role','status');

  let rollDraft;
  let mode, busy=false, closeBack, focusFrom, session=0, selectedRecipe='', selectedMaterial='';
  const scope=()=>app.entryId+'\0'+app.project.id;
  const strings={
    finishes:()=>tx('Mediciones de acabados','Finish takeoff','饰面算量'),
    recipes:()=>tx('Recetas de consumos','Material recipes','材料用量配方'),
    unavailable:()=>tx('Requiere revisión','Needs review','需要复查'),
  };
  const materialName=m=>name(window.FloorPlanDisplayName?.(m?.name)||m?.name)||tx('Material','Material','材料');

  function recipes() {
    try {
      const value=JSON.parse(localStorage.getItem(KEY)||'[]');
      return Array.isArray(value)?value.flatMap(row=>{try{return [F.recipe(row)];}catch{return [];}}):[];
    } catch {return [];}
  }

  function table(parent,headers,rows) {
    const scroll=el('div',parent,{className:'finish-table'});
    const table=el('table',scroll);
    const top=el('tr',el('thead',table));
    headers.forEach(caption=>{text('th',top,caption).scope='col';});
    const body=el('tbody',table);
    for(const row of rows) {
      const tr=el('tr',body);
      row.forEach((value,i)=>{
        const cell=text(i?'td':'th',tr,value);
        if (!i) cell.scope='row';
      });
    }
  }

  function fact(parent,caption,value,id) {
    const pair=el('div',parent);
    text('dt',pair,caption);
    const amount=text('dd',pair,value);
    amount.id=id;
  }

  function statusText(value,error=false) {
    status.dataset.error=String(error);
    status.textContent=value;
  }

  async function run(action, success) {
    if (busy) return;
    const token=session;
    busy=true;
    close.disabled=true;
    body.inert=true;
    try {
      await action();
      if (token===session && dialog.open) {render();statusText(success);}
    } catch {
      if (token===session && dialog.open) statusText(tx('No se pudo guardar. Comprueba los campos o recarga si otra pestaña cambió el proyecto.',
        'Could not save. Check the fields, or reload if another tab changed the project.','无法保存。请检查字段；若其他标签页修改了项目，请重新加载。'),true);
    } finally {
      busy=false;
      close.disabled=false;
      body.inert=false;
    }
  }

  async function saveProject(event,change) {
    const key=scope(), token=session;
    await window.FloorPlanImages.lockSafely(navigator.locks,'rubik-finish:'+key,async()=>{
      await app.persistence?.requireSaved(event);
      if (key!==scope() || session!==token || !dialog.open) throw Error('project changed');
      const result=app.applyExtension(project=>{
        const next=F.settings(project);
        change(next,project);
        project.extensions={...project.extensions,[F.KEY]:next};
        return {ok:true,project};
      },{requireSave:true,requireCurrentLibrary:true});
      if(!result.ok)throw Error('save');
      await app.persistence?.requireSaved(event);
    });
  }

  function renderRecipes() {
    text('p',body,tx('Guarda consumos reutilizables en este navegador. En cada proyecto eliges el material al que aplicar la receta.',
      'Save reusable rates in this browser. In each project, choose the material the recipe applies to.','在此浏览器保存可复用的用量。在每个项目中选择使用配方的材料。'));
    const existing=recipes(), current=existing.find(r=>r.id===selectedRecipe);
    const list=select(body,'finishRecipeEdit',tx('Receta guardada','Saved recipe','已保存的配方'),
      [['',tx('Nueva receta','New recipe','新配方')],...existing.map(r=>[r.id,recipeName(r)])],current?.id||'');
    list.onchange=()=>{selectedRecipe=list.value;render();};
    const form=el('form',body,{className:'finish-form'});
    const field=(id,caption,value,options={})=>{
      const input=el('input',null,{id,value:String(value??''),required:true,...options});
      label(form,caption,input);
      return input;
    };
    const title=field('finishRecipeName',tx('Nombre','Name','名称'),name(current?.name),{maxLength:100});
    const unit=select(form,'finishRecipeUnit',tx('Unidad de consumo','Consumption unit','用量单位'),F.UNITS.map(id=>[id,units()[id]]),current?.unit||'kg');
    const rate=field('finishRecipeRate',tx('Consumo por m²','Consumption per m²','每平方米用量'),current?.rate,{type:'number',min:'0.000001',max:'100000',step:'any'});
    const waste=field('finishRecipeWaste',tx('Merma (%)','Waste (%)','损耗 (%)'),current?.waste??0,{type:'number',min:'0',max:'100',step:'any'});
    const pack=field('finishRecipePack',tx('Contenido por envase','Quantity per pack','每包数量'),current?.pack,{type:'number',min:'0.000001',max:'100000',step:'any'});
    el('button',form,{type:'submit',className:'btn primary',id:'finishRecipeSave',textContent:tx('Guardar receta','Save recipe','保存配方')});
    form.onsubmit=event=>{
      event.preventDefault();
      run(async()=>{
        const draft=F.recipe({id:current?.id||'recipe-'+crypto.randomUUID(),name:title.value,unit:unit.value,
          rate:rate.valueAsNumber,waste:waste.valueAsNumber,pack:pack.valueAsNumber});
        await window.FloorPlanImages.lockSafely(navigator.locks,KEY,()=>{
          const latest=recipes(), at=latest.findIndex(r=>r.id===draft.id);
          if (current && JSON.stringify(latest[at])!==JSON.stringify(current)) throw Error('recipe changed');
          if (at<0 && latest.length>=100) throw Error('limit');
          if(at<0)latest.push(draft);else latest[at]=draft;
          localStorage.setItem(KEY,JSON.stringify(latest));
          selectedRecipe=draft.id;
        });
      },tx('Receta guardada en Mi estudio.','Recipe saved in My studio.','配方已保存到我的事务所。'));
    };
  }

  function renderFinishes() {
    const project=app.project, result=F.calculate(project), prefs=F.settings(project);
    const s=result.skirting, j=result.joints;
    const rooms=new Map(project.rooms.map(r=>[r.id,r]));
    const materials=new Map(project.materials.map(m=>[m.id,m]));
    const info=el('dl',body,{className:'finish-facts'});
    fact(info,tx('Perímetro bruto','Gross room perimeter','房间总周长'),qty(s.grossM),'finishGross');
    fact(info,tx('Descuento comprobado','Verified deduction','已核实扣减'),qty(s.deductedM),'finishDeducted');
    fact(info,s.complete?tx('Rodapié neto','Net skirting','净踢脚线'):tx('Neto provisional','Provisional net','暂定净值'),qty(s.netM),'finishNet');
    fact(info,tx('Borde pendiente','Boundary to review','待复核边界'),qty(s.unresolvedM),'finishUnresolved');
    fact(info,j.complete?tx('Juntas entre acabados','Floor transitions','饰面过渡条'):tx('Juntas comprobadas','Verified transitions','已核实过渡条'),qty(j.totalM),'finishJoints');
    if (s.status==='estimated') text('p',body,tx('Mediciones estimadas según la escala del proyecto.','Estimated measurements based on the project scale.','用量根据项目比例估算。'));
    if (!s.complete || !j.complete) text('p',body,tx('Hay bordes o pasos sin verificar. Completa la geometría antes de aplicar estas cantidades.',
      'Some boundaries or passages are unverified. Complete the geometry before applying these quantities.','部分边界或通道未核实。请完善几何形状后应用。'));
    const choices=el('div',body,{className:'finish-actions'});
    const linked=window.FloorPlanBudgetUI?.current()?.budget.items || [];
    const linkedPdf=id=>linked.some(item=>item.id===id&&item.quantity.source?.pdf);
    const applyGeometry=(key,id,itemId,active,ready,title,remove)=>{
      const usesPdf=linkedPdf(itemId);
      if(usesPdf)text('p',body,tx('La partida mantiene su medición vinculada al PDF.',
        'This item keeps its linked PDF measurement.','此预算项保留关联的 PDF 测量。'));
      const b=button(choices,active?remove:title,event=>run(()=>saveProject(event,next=>{
        if (!active && !ready) throw Error('geometry');
        next[key]=!active;
      }),tx('Selección guardada para el presupuesto.','Selection saved for the budget.','选择已保存到预算。')),id);
      b.disabled=!active&&(!ready||usesPdf);
    };
    applyGeometry('net','finishApplyNet','skirting',prefs.net,s.complete,tx('Aplicar rodapié neto','Apply net skirting','应用净踢脚线'),
      tx('Volver a perímetro bruto','Use gross perimeter','改用总周长'));
    applyGeometry('joints','finishApplyJoints','finish:joints',prefs.joints,j.complete&&j.totalM>0,tx('Aplicar juntas','Apply transitions','应用过渡条'),
      tx('Retirar juntas del presupuesto','Remove transitions from budget','从预算移除过渡条'));
    const perRoom=el('details',body);
    text('summary',perRoom,tx('Desglose por estancia','Breakdown by room','按房间明细'));
    table(perRoom,[tx('Estancia','Room','房间'),tx('Bruto','Gross','总量'),tx('Descuento','Deduction','扣减'),
      tx('Neto','Net','净值'),tx('Borde pendiente','Boundary to review','待复核边界'),tx('Estado','Status','状态')],
      result.rooms.map(r=>[modelName(rooms.get(r.roomId)),qty(r.grossM),qty(r.deductedM),qty(r.netM),qty(r.unresolvedM),
        r.complete?tx('Comprobado','Verified','已核实'):strings.unavailable()]));
    if (j.rows.length) {
      const matching=el('details',body);
      text('summary',matching,tx('Juntas comprobadas','Verified transitions','已核实过渡条'));
      table(matching,[tx('Estancias','Rooms','房间'),tx('Materiales','Materials','材料'),tx('Longitud','Length','长度')],
        j.rows.map(r=>[r.roomIds.map(id=>modelName(rooms.get(id))).join(' / '),
          r.materialIds.map(id=>materialName(materials.get(id))).join(' / '),qty(r.lengthM)]));
    }
    const currentRecipes=recipes();
    text('h3',body,strings.recipes());
    const palette=result.floorMaterials.filter(row=>materials.has(row.materialId));
    if (currentRecipes.length && palette.length) {
      const row=el('div',body,{className:'finish-form'});
      const recipeSelect=select(row,'finishPickRecipe',tx('Receta','Recipe','配方'),currentRecipes.map(r=>[r.id,recipeName(r)]),selectedRecipe);
      const materialSelect=select(row,'finishPickMaterial',tx('Material de pavimento','Floor material','地面材料'),
        palette.map(m=>[m.materialId,materialName(materials.get(m.materialId))]),selectedMaterial);
      recipeSelect.onchange=()=>{selectedRecipe=recipeSelect.value;render();};
      materialSelect.onchange=()=>{selectedMaterial=materialSelect.value;render();};
      const r=currentRecipes.find(r=>r.id===recipeSelect.value);
      const material=palette.find(m=>m.materialId===materialSelect.value);
      let estimate;
      if (material.complete) try { estimate=F.purchase(r,material.areaM2); } catch { /* Invalid purchase range. */ }
      if (estimate) {
        const summary=el('dl',body,{className:'finish-facts'});
        fact(summary,material.status==='estimated'?tx('Superficie estimada','Estimated area','估算面积'):tx('Superficie','Area','面积'),qty(material.areaM2,'m2'),'finishRecipeArea');
        fact(summary,tx('Consumo base','Base consumption','基础用量'),qty(estimate.base,r.unit),'finishRecipeBase');
        fact(summary,tx('Con merma','With waste','含损耗'),qty(estimate.required,r.unit),'finishRecipeRequired');
        fact(summary,tx('Envases a comprar','Packs to buy','采购包数'),number(estimate.packages),'finishRecipePackages');
        fact(summary,tx('Compra total','Total purchase','采购总量'),qty(estimate.purchased,r.unit),'finishRecipePurchase');
        button(body,tx('Aplicar compra por envases','Apply pack purchase','应用按包采购'),event=>run(()=>saveProject(event,next=>{
          const purchases=next.purchases.filter(p=>p.materialId!==material.materialId || p.recipe.id!==r.id);
          if (purchases.length>=100) throw Error('limit');
          next.purchases=[...purchases,{materialId:material.materialId,recipe:r}];
        }),tx('La compra se ha incorporado al presupuesto. El precio es por envase.','The purchase was added to the budget. Price is per pack.','采购已加入预算，价格按包计算。')),'finishApplyPurchase');
      } else text('p',body,tx('La superficie de ese material está incompleta.','This material has incomplete floor area.','该材料的铺装面积不完整。'));
    } else text('p',body,tx('Crea una receta en Mi estudio y usa un material de pavimento en el proyecto.',
      'Create a recipe in My studio and assign a floor material in the project.','请在我的事务所创建配方并在项目中使用地面材料。'));
    if (prefs.purchases.length) {
      const list=el('ul',body,{className:'finish-purchases'});
      for(const saved of prefs.purchases){
        const li=text('li',list,[recipeName(saved.recipe),materialName(materials.get(saved.materialId)),
          qty(saved.recipe.pack,saved.recipe.unit)].join(' · '));
        button(li,tx('Retirar compra','Remove purchase','移除采购'),event=>run(()=>saveProject(event,next=>{
          next.purchases=next.purchases.filter(p=>p.materialId!==saved.materialId || p.recipe.id!==saved.recipe.id);
        }),tx('Compra retirada del presupuesto.','Purchase removed from the budget.','采购已从预算移除。')));
      }
    }
    button(body,strings.recipes(),()=>{mode='recipes';render();},'finishManageRecipes');
    button(body,tx('Plan de cortes de rollo','Roll cutting plan','卷材裁切方案'),()=>{
      rollDraft=structuredClone(app.project.extensions?.[R.KEY]?.input || {width:0,limit:0,step:0,repeat:0,trim:0,pieces:[{width:0,length:0}]});
      mode='roll';render();
    },'finishOpenRoll');
  }

  function renderRoll(){
    text('p',body,tx('Confirma el ancho, el stock y el escalón de compra del proveedor. Usa mm y mantén la dirección en todas las piezas rectangulares.',
      'Confirm roll width, stock and order increment with the supplier. Use mm and keep the direction of all rectangular pieces.','请向供应商确认卷宽、库存和采购步长。用毫米输入所有矩形块并保持卷材方向。'));
    const form=el('div',body,{className:'finish-form'});
    const field=(parent,key,labelText,object,id,min=1)=>{
      const input=el('input',null,{id,type:'number',step:'1',min:String(min),max:'1000000',value:String(object[key]||'')});
      label(parent,labelText,input);
      input.oninput=()=>{object[key]=input.valueAsNumber;reset();};
      return input;
    };
    field(form,'width',tx('Ancho de rollo','Roll width','卷材宽度'),rollDraft,'rollWidth');
    field(form,'limit',tx('Longitud disponible del rollo','Available roll length','卷材可用长度'),rollDraft,'rollLimit');
    field(form,'step',tx('Escalón de compra','Purchase increment','采购步长'),rollDraft,'rollStep');
    field(form,'repeat',tx('Repetición longitudinal (0 si lisa)','Longitudinal repeat (0 if plain)','纵向重复（无图案填 0）'),rollDraft,'rollRepeat',0).value=String(rollDraft.repeat||0);
    field(form,'trim',tx('Margen por lado','Trim per edge','每边余量'),rollDraft,'rollTrim',0).value=String(rollDraft.trim||0);
    rollDraft.pieces.forEach((piece,i)=>{
      const row=el('div',body,{className:'finish-form'});
      field(row,'width',tx('Ancho de pieza ','Piece width ','块宽 ')+(i+1),piece,'rollPartWidth'+i);
      field(row,'length',tx('Largo de pieza ','Piece length ','块长 ')+(i+1),piece,'rollPartLength'+i);
      const remove=button(row,tx('Quitar pieza ','Remove piece ','移除块 ')+(i+1),()=>{rollDraft.pieces.splice(i,1);render();});
      remove.disabled=rollDraft.pieces.length===1;
    });
    const add=button(body,tx('Añadir pieza','Add piece','添加块'),()=>{rollDraft.pieces.push({width:0,length:0});render();},'rollAdd');
    add.disabled=rollDraft.pieces.length>=48;
    const result=el('section',body,{id:'rollResult'});
    let plan;
    button(body,tx('Calcular cortes','Calculate cuts','计算裁切'),compute,'rollCalculate');
    const save=button(body,tx('Guardar plan en proyecto','Save plan to project','保存方案'),event=>run(()=>saveProject(event,(_next,project)=>{
      if(!plan)throw Error('plan');
      project.extensions={...project.extensions,[R.KEY]:{input:structuredClone(rollDraft)}};
    }),tx('Plan guardado en el proyecto.','Plan saved in the project.','方案已保存。')),'rollSave');
    const download=button(body,tx('Descargar plan JSON','Download plan JSON','下载方案 JSON'),()=>{
      if(!plan)return;
      const data={projectId:app.project.id,input:rollDraft,result:plan};
      const href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
      const link=el('a',document.body,{href,download:'rubik-plan-rollo.json'});link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(href),4000);
    },'rollDownload');
    button(body,strings.finishes(),()=>{mode='finishes';render();});
    function reset(){plan=null;save.disabled=download.disabled=true;result.replaceChildren();}
    function compute() {
      reset();
      try{
        plan=R.layout(rollDraft);
        const info=el('dl',result,{className:'finish-facts'});
        fact(info,tx('Longitud de compra','Purchase length','采购长度'),qty(plan.purchase/1000),'rollPurchase');
        fact(info,tx('Área neta','Net area','净面积'),qty(plan.netArea,'m2'),'rollNetArea');
        fact(info,tx('Área comprada','Purchased area','采购面积'),qty(plan.purchaseArea,'m2'),'rollPurchasedArea');
        table(result,[tx('Pieza','Piece','块'),tx('Inicio transversal','Across roll','横向起点'),tx('Inicio longitudinal','Along roll','纵向起点'),tx('Corte','Cut','裁切')],
          plan.bands.flatMap(b=>b.parts.map(p=>[String(p.id),qty(p.x/1000),qty(b.start/1000),qty(p.cutWidth/1000)+' × '+qty(p.cutLength/1000)])));
        save.disabled=download.disabled=false;
      }catch(error){
        const errors={
          dimensions:tx('Revisa las medidas en mm.','Check the dimensions in mm.','请检查毫米尺寸。'),
          wide:tx('Una pieza supera el ancho con margen. Requiere un despiece revisado.','A piece exceeds roll width with trim. Revise the cut list.','一块含余量后超出卷宽，请修改裁切单。'),
          stock:tx('El plan supera la longitud disponible. Se requiere otro lote de cortes.','The plan exceeds available length. Use a separate cut batch.','方案超出可用长度，请另建裁切批次。'),
        };
        text('p',result,errors[error.message] || errors.dimensions);
      }
    }
    reset();
    if(app.project.extensions?.[R.KEY] && JSON.stringify(app.project.extensions[R.KEY].input)===JSON.stringify(rollDraft))compute();
  }

  function render() {
    heading.textContent=mode==='recipes'?strings.recipes():mode==='roll'?tx('Plan de cortes de rollo','Roll cutting plan','卷材裁切方案'):strings.finishes();
    close.textContent=tx('Cerrar','Close','关闭');
    body.replaceChildren();
    if(mode==='recipes') {
      renderRecipes();
      button(body,strings.finishes(),()=>{mode='finishes';render();},'finishBackToTakeoff');
    } else if(mode==='roll')renderRoll();else renderFinishes();
  }

  function open(next,back) {
    if(dialog.open)return;
    session++;focusFrom=document.activeElement;closeBack=back;mode=next;
    statusText('');render();dialog.showModal();heading.focus();
  }
  dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
  dialog.addEventListener('close',()=>{
    session++;
    const back=closeBack;
    closeBack=null;
    if(back)back();
    else if(focusFrom?.isConnected)focusFrom.focus();
  });
  window.addEventListener('floorplan-project-switched',()=>{
    if(dialog.open){closeBack=null;dialog.close();}
  });

  window.FloorPlanFinishUI={open,finishesLabel:strings.finishes,recipesLabel:strings.recipes};
})();
