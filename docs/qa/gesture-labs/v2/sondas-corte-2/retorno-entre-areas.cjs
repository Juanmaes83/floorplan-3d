const path = require('node:path');
const assert = require('node:assert/strict');

async function inspect(root) {
  const { start } = require(path.join(root, 'tests/ux07/kit.cjs'));
  const server = await start();
  try {
    const page = await server.browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.setDefaultTimeout(15000);
    await page.goto(server.base);
    await page.locator('#welcomeExample').click();
    await page.waitForFunction(() => window.FloorPlanProfessionalUI);
    return await page.evaluate(async () => {
      const area = document.querySelector('#professionalWorkspace');
      const dialog = document.querySelector('#surfaceSheetDialog');
      const nav = (name) => document.querySelector('#workArea-' + name).click();
      const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
      async function waitFor(condition) {
        const deadline = performance.now() + 5000;
        while (!condition()) {
          if (performance.now() > deadline) throw Error('waitFor agotado');
          await sleep(12);
        }
      }
      async function enter(route, y) {
        const button = area.querySelector('[data-route="' + route + '"]');
        if (!button) throw Error('Ruta ausente ' + route);
        area.scrollTo({ top: y, behavior: 'instant' });
        button.focus({ preventScroll: true });
        const before = area.scrollTop;
        button.click();
        await waitFor(() => dialog.open);
        return before;
      }
      async function leave(route, delay = 110) {
        document.querySelector('#surfaceSheetClose').click();
        await waitFor(() => !dialog.open && document.activeElement?.dataset.route === route);
        await sleep(delay);
        return area.scrollTop;
      }
      nav('deliver');
      const firstRoute = 'surface-sheet';
      const firstY = await enter(firstRoute, 620);
      const deliverReturn = await leave(firstRoute);
      const started = performance.now();
      nav('budget');
      const secondRoute = 'budget-surfaces';
      const secondY = await enter(secondRoute, 0);
      const elapsedMs = Math.round(performance.now() - started);
      const budgetReturn = await leave(secondRoute, 900);
      return {
        deliver: { before: firstY, after: deliverReturn },
        budget: { before: secondY, after: budgetReturn, max: area.scrollHeight - area.clientHeight },
        elapsedMs,
        focus: document.activeElement?.dataset.route
      };
    });
  } finally { await server.stop(); }
}

(async () => {
  for (const root of process.argv.slice(2)) {
    const result = await inspect(path.resolve(root));
    assert(result.deliver.before > 0 && result.deliver.after === result.deliver.before);
    assert(result.elapsedMs < 2300 && result.focus === 'budget-surfaces');
    console.log(JSON.stringify({ worktree: path.basename(root), ...result }));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
