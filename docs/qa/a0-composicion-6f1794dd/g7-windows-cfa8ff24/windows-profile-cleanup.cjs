'use strict';
// A Windows WebKit profile can remain locked for a moment after context.close.
// Retry the pre-existing cleanup only for the selector's temporary directories.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const remove = fs.rmSync;
const tmp = path.resolve(os.tmpdir()).toLowerCase();
fs.rmSync = function (target, options) {
  if (typeof target === 'string' && options?.recursive && options.force) {
    const absolute = path.resolve(target);
    if (path.dirname(absolute).toLowerCase() === tmp && /^a0-wk-[a-zA-Z0-9]{6}$/.test(path.basename(absolute))) {
      return remove.call(this, target, { ...options, maxRetries: 8, retryDelay: 125 });
    }
  }
  return remove.call(this, target, options);
};
