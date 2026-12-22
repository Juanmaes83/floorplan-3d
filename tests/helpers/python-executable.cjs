'use strict';
// Same ZIP checks on hosted Linux and on Windows with the standard Python installer.
module.exports = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
