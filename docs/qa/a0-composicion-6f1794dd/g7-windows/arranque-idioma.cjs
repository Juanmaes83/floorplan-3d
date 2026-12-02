'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const K = require(path.join(process.cwd(), 'tests/photo-project/kit.cjs'));
const env = awaitEnv();
async function saved(page) {
  return page.evaluate(async () => {
    const db = await FloorPlanPersistence.open();
    try {
      const loaded = await FloorPlanPersistence.load(db);
      return { revision: loaded.revision, docs: [...loaded.docs] };
    } finally { db.close(); }
  });
}
function visibleCjk() {
  const re = /\p{Script=Han}/u;
  const nodes = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node; (node = walker.nextNode());) {
    const p = node.parentElement;
    if (!p || p.closest('script,style,template') || !re.test(node.nodeValue)) continue;
    if (getComputedStyle(p).visibility !== 'visible') continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const rects = [...range.getClientRects()];
    if (rects.some(r => r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight)) {
      nodes.push(p.closest('[id]')?.id || p.tagName);
    }
  }
  const dialog = document.querySelector('#persistenceDialog');
  return {
    documentLanguage: document.documentElement.lang,
    storedLanguage: localStorage.getItem('rubik-sota-floorplan-lang'),
    bodyVisibility: getComputedStyle(document.body).visibility,
    ready: document.documentElement.classList.contains('lang-ready'),
    hasWriter: Boolean(window.FloorPlanPersistenceEditor?.session),
    title: dialog?.querySelector('h2')?.textContent,
    dialogText: dialog?.innerText.trim().split('\n').filter(Boolean).slice(0, 3),
    visibleCjkCount: nodes.length,
    visibleCjkElements: [...new Set(nodes)]
  };
}
async function awaitEnv() {
  const env = await K.start();
  try {
    const host = { ...env, base: env.base.replace('127.0.0.1', 'f0-2b.localhost') };
    for (const language of ['es', 'en']) {
      const { context, page, watch } = await K.editor(host);
      try {
        await page.evaluate(async lang => {
          localStorage.setItem('rubik-sota-floorplan-lang', lang);
          FloorPlanApp.applyExtension(p => ({ ok: true, project: { ...p, name: 'A0 G7 valid' } }));
          const res = await FloorPlanPersistenceEditor.session.flush();
          if (res.status !== 'saved') throw Error('valid write did not save');
        }, language);
        const before = await saved(page);
        assert.ok(JSON.stringify(before).includes('A0 G7 valid'));
        const sender = await context.newPage();
        await sender.goto(host.base + 'tests/fixtures/manual-plan.png');
        await sender.addScriptTag({ path: path.join(K.ROOT, 'js/schema-epoch.js') });
        await sender.evaluate(() => FloorPlanSchemaEpoch.announce(2));
        await page.waitForFunction(() => document.getElementById('a0Banner')?.dataset.state === 'outdated');
        await page.evaluate(() => FloorPlanApp.applyExtension(p => ({ ok: true, project: { ...p, name: 'A0 G7 stale' } })));
        const staleWrite = await page.evaluate(async () => (await FloorPlanPersistenceEditor.session.flush()).error?.code);
        assert.equal(staleWrite, 'schema-outdated');
        const reopened = await context.newPage();
        const errors = [];
        reopened.on('pageerror', e => errors.push(e.message));
        await reopened.route('https://cdn.jsdelivr.net/**', r => r.abort());
        await reopened.goto(host.base);
        await reopened.waitForFunction(() => document.getElementById('persistenceDialog')?.open && document.getElementById('a0Banner')?.dataset.state === 'outdated');
        await reopened.waitForFunction(() => getComputedStyle(document.body).visibility === 'visible', null, { timeout: 8000 });
        const observed = await reopened.evaluate(visibleCjk);
        const after = await saved(page);
        assert.deepEqual(after, before);
        assert.equal(observed.hasWriter, false);
        assert.equal(observed.storedLanguage, language);
        console.log(JSON.stringify({ language, staleWrite, persistedUnchanged: true, editorPageErrors: watch.errors, reopenedPageErrors: errors, ...observed }));
      } finally {
        await context.close();
      }
    }
  } finally { await env.stop(); }
}
env.catch(error => { console.error(error); process.exitCode = 1; });
