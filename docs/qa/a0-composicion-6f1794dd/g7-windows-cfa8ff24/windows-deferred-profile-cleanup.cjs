'use strict';
// Preserve only the selector's own test profiles until Node has exited.
// The PowerShell caller removes them from the isolated temp root afterward.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const root = path.resolve(process.env.A0_ISOLATED_PROFILES || '.');
assert.equal(path.resolve(os.tmpdir()).toLowerCase(), root.toLowerCase());
const make = fs.mkdtempSync;
const remove = fs.rmSync;
const profiles = new Set();

fs.mkdtempSync = function (prefix, ...args) {
  const created = make.call(this, prefix, ...args);
  if (typeof prefix === 'string' && typeof created === 'string'
      && path.resolve(prefix) === path.join(root, 'a0-wk-')) {
    profiles.add(path.resolve(created));
  }
  return created;
};

fs.rmSync = function (target, options) {
  if (typeof target === 'string' && options?.recursive && options.force && profiles.has(path.resolve(target))) {
    return;
  }
  return remove.call(this, target, options);
};
