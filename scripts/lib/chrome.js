// chrome.js — encontra o Chromium ou o Google Chrome instalado, para o
// puppeteer-core, que não descarrega nenhum. Usado pelo build.js e pelo
// figures.js.
'use strict';

const fs = require('fs');
const path = require('path');

// O caminho do browser: o da variável CHROME ou o primeiro que estiver no PATH.
function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const dirs = (process.env.PATH || '').split(path.delimiter);
  for (const name of ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable']) {
    for (const dir of dirs) {
      const bin = path.join(dir, name);
      try { fs.accessSync(bin, fs.constants.X_OK); return bin; } catch { /* seguinte */ }
    }
  }
  throw new Error('Não encontrei o Chromium nem o Chrome: indicar o caminho na variável CHROME.');
}

module.exports = { findChrome };
