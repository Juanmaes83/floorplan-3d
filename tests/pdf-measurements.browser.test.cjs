'use strict';
const test = require('node:test');
const {execFile} = require('node:child_process');
const {mkdtemp} = require('node:fs/promises');
const {tmpdir} = require('node:os');
const {join, resolve} = require('node:path');
const {promisify} = require('node:util');

test('PDF externo → presupuesto → recarga → D4 y trazabilidad', {timeout: 180000}, async () => {
  const output = await mkdtemp(join(tmpdir(), 'rubik-pdf-qa-'));
  const runner = resolve(__dirname, '../docs/qa/pdf-measurements/verify.cjs');
  await promisify(execFile)(process.execPath, [runner], {
    timeout: 175000,
    env: {
      ...process.env,
      PDF_MEASURE_FIXTURES: join(__dirname, 'fixtures', 'pdf-measurements'),
      PDF_MEASURE_OUTPUT: output,
      PDF_MEASURE_AUTHORITY: '1',
      PDF_MEASURE_BROWSER: 'chromium',
      PDF_MEASURE_MOBILE: '0',
      PDF_MEASURE_RECORD: '0',
    },
  });
});
