'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const crypto=require('node:crypto');
const {chromium}=require('playwright');
const out=process.env.RUBIK_SCULPT_EVIDENCE||path.join(os.tmpdir(),'rubik-sculpt-search-'+process.pid);
const url=process.env.RUBIK_SCULPT_URL||'http://127.0.0.1:8765';

async function search(page,query,status) {
  await page.locator('#sheetSearchQuery').fill(query);
  await page.locator('#sheetSearchForm').getByRole('button',{name:'Buscar',exact:true}).click();
  await page.locator('#sheetSearchStatus').getByText(status).waitFor();
}
(async()=>{
  await fs.mkdir(out,{recursive:true});
  const browser=await chromium.launch({channel:'chrome'});
  const page=await browser.newPage({viewport:{width:1440,height:950}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  try{
    await page.goto(url);
    await page.locator('#plan').selectOption('acabados');
    await page.locator('#sheetSearchOpen').click();
    await search(page,'salon',/2 coincidencia/);
    assert.equal(await page.locator('#sheetSearchResults li').count(),2);
    assert.match(await page.locator('#sheetSearchResults').innerText(),/F-01[\s\S]*F-02/);
    await search(page,'TAR-09',/1 coincidencia/);
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#sheetSearchSave').click()]);
    const citationFile=path.join(out,'citas.json');await download.saveAs(citationFile);
    const {citations}=JSON.parse(await fs.readFile(citationFile,'utf8'));
    const [hit]=citations;
    assert.deepEqual([hit.sheet,hit.page,hit.revision,hit.source],['F-02',2,'R1','vector-text']);
    const bytes=await (await page.request.get(new URL('/fixtures/acabados-index.pdf',url).href)).body();
    assert.equal(hit.sha256,crypto.createHash('sha256').update(bytes).digest('hex'));
    await page.getByRole('button',{name:/F-02.*Tarima de fresno/}).click();
    assert.equal(await page.locator('#sheetSelect').inputValue(),'F-02');
    assert.equal(await page.locator('#sheet [data-citation]').count(),1);
    assert.equal(await page.locator('#tool').isDisabled(),true);
    await page.screenshot({path:path.join(out,'cita-hoja-F02.png')});
    await page.locator('#sheetSearchOpen').click();
    await search(page,'acabado-inexistente',/0 coincidencia/);
    assert.equal(await page.locator('#sheetSearchSave').isDisabled(),true);
    await page.locator('#sheetSearch').getByRole('button',{name:'Cerrar'}).click();
    await page.locator('#plan').selectOption('rotado');
    await page.locator('#sheetSearchOpen').click();
    await search(page,'pavimento',/sin capa de texto en R-90/);
    assert.equal(await page.locator('#sheetSearchResults li').count(),0);
    assert.deepEqual(errors,[]);
    await fs.writeFile(path.join(out,'resultado.json'),JSON.stringify({
      multipleMatches:2,uniqueCode:'TAR-09',citation:hit,matchingSourceBytes:true,jumpToExactPage:true,
      excludedSheetRemainsUnmeasurable:true,noTextReported:true,unknownCodeNoResults:true,errors,
    },null,2));
    console.log('PASS resultados ambiguos, código exacto, cita, hoja correcta y escaneado sin texto');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
