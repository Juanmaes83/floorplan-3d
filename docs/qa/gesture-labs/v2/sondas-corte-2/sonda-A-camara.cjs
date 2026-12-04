'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const root = process.argv[2];
const { start } = require(path.join(root, 'tests', 'ux07', 'kit.cjs'));
const { accion } = require(path.join(root, 'tests', 'helpers-perla-entregar.cjs'));
(async () => {
  const env = await start({ authority: true });
  try {
    const context = await env.browser.newContext();
    const page = await context.newPage();
    await context.addInitScript(() => {
      window.__glTracks = [];
      navigator.mediaDevices.getUserMedia = async () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        let n = 0;
        setInterval(() => { ctx.fillStyle = n++ % 2 ? '#070' : '#007'; ctx.fillRect(0, 0, canvas.width, canvas.height); }, 40);
        const stream = canvas.captureStream(20);
        window.__glTracks.push(...stream.getTracks());
        return stream;
      };
    });
    await context.route('**/@mediapipe/hands@0.4.1675469240/hands.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: "window.Hands = class {setOptions() {} onResults() {} close() {window.__closed = true;} async send() {window.__errors = (window.__errors || 0) + 1; throw new Error('inference failed');}};"
    }));
    await page.goto(env.base);
    await page.waitForFunction(() => document.documentElement.dataset.editorReady === 'true');
    assert.equal(await page.evaluate(() => !!window.RubikGestureLab), false);
    await page.goto(env.base + '?gesture-lab=1');
    await page.waitForFunction(() => document.documentElement.dataset.editorReady === 'true' && !!window.RubikGestureLab);
    if (await page.locator('#welcomeDialog').evaluate(d => d.open).catch(() => false)) await page.keyboard.press('Escape');
    await page.locator('#workArea-deliver').click();
    const card = page.locator('[data-entrega-code="P11"]');
    await card.waitFor();
    const details = await card.evaluate(c => ({ hasLegacyCopy: c.textContent.includes('Antes y después'), visibleInCard: c.innerText.includes('Antes y después') })); await page.evaluate(() => { window.__requireSavedCalls = 0; const f = FloorPlanApp.persistence.requireSaved; FloorPlanApp.persistence.requireSaved = (...x) => { window.__requireSavedCalls++; return f(...x); }; });
    const go = await accion(page, '#professionalWorkspace [data-route="gesture-presentation"]');
    await go.click();
    await page.locator('#gestureLab[open]').waitFor();
    await page.locator('#glCam').click();
    await page.waitForFunction(() => window.__errors >= 1); await page.waitForTimeout(1500);
    const afterError = await page.evaluate(() => ({
      errors: window.__errors,
      camera: RubikGestureLab.camera,
      label: document.getElementById('glCamText').textContent,
      closed: !!window.__closed
    }));
    await page.locator('#glCam').click();
    const afterManualStop = await page.evaluate(() => ({
      camera: RubikGestureLab.camera,
      tracks: window.__glTracks.map(track => track.readyState),
      closed: !!window.__closed
    }));
    console.log(JSON.stringify({ guardedLoading: true, details, savedGuard: await page.evaluate(() => ({ calls: window.__requireSavedCalls, visibleLabel: document.getElementById('glRev').textContent, revState: RubikGestureLab.revState })), afterError, afterManualStop }, null, 2));
  } finally { await env.stop(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
