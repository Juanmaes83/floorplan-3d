'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const file = path.resolve('tests/a0-writer-fence.browser.test.cjs');
const compile = require.extensions['.cjs'] || require.extensions['.js'];

function replaceOnce(source, before, after) {
  assert.equal(source.split(before).length, 2, 'expected exactly one instance of ' + before);
  return source.replace(before, after);
}

require.extensions['.cjs'] = function (module, filename) {
  if (filename !== file) return compile(module, filename);
  let source = fs.readFileSync(filename, 'utf8');
  source = replaceOnce(source, 'window.__bootSamples=[];const re=', 'window.__bootSamples=[];window.__bootFrameCount=0;window.__bootLast=0;const re=');
  source = replaceOnce(source, 'const sample=()=>{const b=document.body;', 'const sample=()=>{window.__bootFrameCount++;window.__bootLast=performance.now();const b=document.body;');
  source = replaceOnce(source, 'performance.now()>4500', 'window.__bootLast>=6000');
  source = replaceOnce(source, 'samples:window.__bootSamples,', 'samples:window.__bootSamples,frameCount:window.__bootFrameCount,sampledUntilMs:window.__bootLast,');
  source = replaceOnce(source, "assert.deepEqual(v.samples.slice(0,5),[],'en ningún fotograma se ve el editor ni texto chino');",
    "assert.deepEqual(v.samples,[],'no visible editor or Han text');\n" +
    "      assert.ok(v.frameCount>1,'the sampler ran');\n" +
    "      console.log(JSON.stringify({language:lang,frameCount:v.frameCount,sampledUntilMs:Math.round(v.sampledUntilMs),visibleViolations:v.samples.length}));");
  source = replaceOnce(source, 'if(performance.now()<6000)requestAnimationFrame(sample);', 'if(window.__bootLast<6000)requestAnimationFrame(sample);');
  return module._compile(source, filename);
};
