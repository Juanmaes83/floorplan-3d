'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const {chromium} = require('playwright');
const out = process.env.RUBIK_SCULPT_EVIDENCE || path.join(os.tmpdir(), 'rubik-sculpt-finishes-'+process.pid);
const url = process.env.RUBIK_SCULPT_URL || 'http://127.0.0.1:8765';
(async () => {
  await fs.mkdir(out,{recursive:true});
  const browser=await chromium.launch({channel:'chrome'});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:1000}});
    const errors=[];
    page.on('pageerror', e=>errors.push(e.message));
    await page.goto(url);
    await page.locator('#finishOpen').click();
    await page.locator('#finishTotal').getByText(/53,7 m de rodapié neto · 3,2 m de juntas/).waitFor();
    assert.equal(await page.locator('#finishSkirting tr').count(),4);
    assert.equal(await page.locator('#finishJoints tr').count(),2);
    assert.match(await page.locator('#finishRecipes').innerText(),/118,8 kg[\s\S]*125 kg/);
    assert.match(await page.locator('#finishRecipes').innerText(),/38,52 m²[\s\S]*39,6 m²/);
    await page.screenshot({path:path.join(out,'cantidades-acabados.png')});
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#finishDownload').click()]);
    const target=path.join(out,'acabados.json');await download.saveAs(target);
    const report=JSON.parse(await fs.readFile(target,'utf8'));
    assert.equal(report.skirtingTotal,53.7);
    assert.equal(report.jointTotal,3.2);
    await page.setViewportSize({width:390,height:844});
    assert.ok(await page.locator('#finishDialog').evaluate(node=>node.scrollWidth<=node.clientWidth+1));
    await page.screenshot({path:path.join(out,'acceso-movil.png')});
    assert.deepEqual(errors,[]);
    console.log('PASS pantalla, exportación y layout táctil');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
