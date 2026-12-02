'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {launch}=require('./verify_browser.cjs');
const out=process.env.RUBIK_SCULPT_EVIDENCE||path.join(os.tmpdir(),'rubik-sculpt-breakdown-'+process.pid);
const url=process.env.RUBIK_SCULPT_URL||'http://127.0.0.1:8765';
async function trace(page,kind,points,metres){
  await page.locator('#tool').selectOption(kind);
  if(metres)await page.locator('#metres').fill(String(metres));
  const sheet=page.locator('#sheet');await sheet.scrollIntoViewIfNeeded();
  const xy=await sheet.evaluate((svg,points)=>points.map(p=>{
    const point=new DOMPoint(...p).matrixTransform(svg.getScreenCTM());return [point.x,point.y];
  }),points);
  for(const [x,y] of xy)await page.mouse.click(x,y);
  await page.locator('#finish').click();await page.locator('#tool:enabled').waitFor();
  assert.notEqual(await page.locator('#status').getAttribute('data-error'),'true');
}
async function measure(page,width,scale){
  const x=110,y=142,r=x+width*scale,b=y+3*scale;
  await trace(page,'primary',[[x,112],[r,112]],width);
  await trace(page,'check',[[80,y],[80,b]],3);
  await trace(page,'area',[[x,y],[r,y],[r,b],[x,b]]);
  await trace(page,'hole',[[x+scale,y+scale],[x+2*scale,y+scale],[x+2*scale,y+2*scale],[x+scale,y+2*scale]]);
}
async function exportSummary(page,name){
  await page.locator('#breakdownOpen').click();
  const [delivery]=await Promise.all([page.waitForEvent('download'),page.locator('#breakdownExport').click()]);
  const target=path.join(out,name);await delivery.saveAs(target);
  return JSON.parse(await fs.readFile(target,'utf8'));
}
(async()=>{
  await fs.mkdir(out,{recursive:true});
  const browser=await launch();
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  try{
    await page.goto(url);await page.locator('#plan').selectOption('expediente');await page.locator('#revisionSelect').selectOption('R1');
    await measure(page,4,60);
    await page.getByText('Asignar estancias a mediciones',{exact:true}).click();
    await page.locator('#breakdownAssignments input').fill('Cocina');
    await page.locator('#breakdownAssignments button').click();
    await page.locator('#approve').click();await page.locator('#apply').click();
    await page.locator('#sheetSelect').selectOption('A-02');
    await measure(page,5,50);
    await page.locator('#approve').click();await page.locator('#apply').click();
    const r1=await exportSummary(page,'cuadro-r1.json');
    assert.deepEqual(r1.totals,[{unit:'m2',value:25}]);
    assert.deepEqual(r1.groups.map(g=>[g.sheet,g.scope,g.value]),[['A-01','Cocina',11],['A-02',null,14]]);
    assert.deepEqual(r1.sheets.map(s=>s.status),['applied','applied','excluded']);
    await page.screenshot({path:path.join(out,'cuadro-por-hoja.png')});
    const close=()=>page.locator('#quantityBreakdown').getByRole('button',{name:'Cerrar'}).click();
    await close();
    await page.locator('#revisionSelect').selectOption('R2');
    const r2=await exportSummary(page,'cuadro-r2.json');
    assert.deepEqual(r2.totals,[]);assert.deepEqual(r2.sheets.map(s=>s.status),['unmeasured','unmeasured','excluded']);
    await close();
    await page.reload();await page.locator('#plan').selectOption('expediente');await page.locator('#revisionSelect').selectOption('R1');
    assert.deepEqual(await exportSummary(page,'cuadro-r1-reabierto.json'),r1);
    assert.deepEqual(errors,[]);
    console.log('PASS 25 m² en R1, dos hojas, una estancia asignada, R2 sin sumar y hoja excluida');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
