#!/usr/bin/env node
// build.js — gera o pacote de entrega de uma vista em dist/<vista>/: o script,
// a pré-visualização e o manual em PDF.
//
//   1. valida o .jsx, como o `npm run check`;
//   2. gera dist/<vista>/pre-visualizacao.html;
//   3. captura as poses do manual em docs/03-manuals/<vista>-screenshots/;
//   4. converte docs/03-manuals/<vista>.md em dist/<vista>/LEIA-ME.pdf, com o
//      manual comum às vistas (working-in-after-effects.md) em anexo;
//   5. copia o .jsx para dist/<vista>/;
//   6. com --destino <pasta>, copia o pacote para essa pasta.
//
// Pré-requisitos: Node 22.12+, `npm ci`, e o Chromium ou o Google Chrome para
// as capturas e o PDF (caminho na variável CHROME, se não estiver no PATH).
// O browser controla-se com o puppeteer-core, que usa o que está instalado e
// não descarrega outro.
// Ambientes: local; escreve só em dist/, nas capturas do manual e na pasta de
// --destino.
// Idempotente: sim — reescreve tudo em cada corrida.
// Uso: npm run build -- <vista> [--destino <pasta>]
'use strict';

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { marked } = require('marked');
const puppeteer = require('puppeteer-core');
const { validate, sceneOf } = require('./lib/ae-sim');

const ROOT = path.join(__dirname, '..');
const PACKAGE_FILES = ['LEIA-ME.pdf', 'pre-visualizacao.html'];
// O manual comum às vistas, que o PDF de cada uma leva em anexo.
const COMMON_MANUAL = path.join(ROOT, 'docs', '03-manuals', 'working-in-after-effects.md');

function fail(message) {
  console.error(`✘ ${message}`);
  console.error('Uso: npm run build -- <vista> [--destino <pasta>]');
  process.exit(2);
}

function parseArgs(argv) {
  const args = { view: null, target: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--destino') {
      args.target = argv[++i];
      if (!args.target) fail('Falta a pasta de --destino.');
    } else if (!args.view) {
      args.view = argv[i];
    } else {
      fail(`Argumento a mais: ${argv[i]}`);
    }
  }
  if (!args.view) fail('Falta a vista (ex.: right-view).');
  return args;
}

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

async function main() {
  const { view, target } = parseArgs(process.argv.slice(2));
  const viewDir = path.join(ROOT, 'src', view);
  const configPath = path.join(viewDir, 'view.json');
  if (!fs.existsSync(configPath)) fail(`Vista desconhecida: ${view} (falta src/${view}/view.json).`);
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

  const outDir = path.join(ROOT, 'dist', view);
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  // 1–2. Validação e pré-visualização
  const jsxPath = path.join(viewDir, config.script);
  const { comp, report } = validate(fs.readFileSync(jsxPath, 'utf8'));
  console.log(`✔ ${config.script}: ${report.expressions} expressões validadas em ${report.evaluations} avaliações`);
  const template = fs.readFileSync(path.join(__dirname, 'lib', 'preview-template.html'), 'utf8');
  const previewPath = path.join(outDir, 'pre-visualizacao.html');
  const render = fs.readFileSync(path.join(__dirname, 'lib', 'render.js'), 'utf8');
  fs.writeFileSync(previewPath, template.replace('/*RENDER*/', () => render).replace('/*SCENE*/null', () => JSON.stringify(sceneOf(comp))));
  console.log(`✔ pré-visualização: ${path.relative(ROOT, previewPath)}`);

  const browser = await puppeteer.launch({ executablePath: findChrome(), headless: true });
  try {
    const page = await browser.newPage();

    // 3. Poses do manual
    const shotsDir = path.join(ROOT, 'docs', '03-manuals', `${view}-screenshots`);
    fs.mkdirSync(shotsDir, { recursive: true });
    const [, , cropW, cropH] = config.crop;
    await page.setViewport({ width: cropW, height: cropH });
    for (const [i, t] of config.poses.entries()) {
      await page.goto(`${pathToFileURL(previewPath).href}?t=${t}&crop=${config.crop.join(',')}`, { waitUntil: 'load' });
      await page.screenshot({ path: path.join(shotsDir, `pose-${i + 1}.png`) });
    }
    console.log(`✔ ${config.poses.length} poses: ${path.relative(ROOT, shotsDir)}/`);

    // 4. Manual em PDF, com o manual comum em anexo. No PDF, um link para o
    // .md do manual comum ficava morto: passa a apontar para o anexo.
    const manualPath = path.join(ROOT, config.manual);
    const css = fs.readFileSync(path.join(__dirname, 'lib', 'manual.css'), 'utf8');
    const commonLink = new RegExp(`href="${path.basename(COMMON_MANUAL).replace(/\./g, '\\.')}(#[^"]*)?"`, 'g');
    const body = marked.parse(fs.readFileSync(manualPath, 'utf8')).replace(commonLink, 'href="#anexo"') +
      `<section id="anexo">${marked.parse(fs.readFileSync(COMMON_MANUAL, 'utf8'))}</section>`;
    const html = '<!DOCTYPE html><html lang="pt-PT"><head><meta charset="utf-8">' +
      `<base href="${pathToFileURL(path.dirname(manualPath)).href}/">` +
      `<title>${config.title}</title><style>${css}</style></head><body>` +
      body + '</body></html>';
    const htmlPath = path.join(outDir, '.manual.html');
    fs.writeFileSync(htmlPath, html);
    await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
    await page.pdf({ path: path.join(outDir, 'LEIA-ME.pdf'), preferCSSPageSize: true, printBackground: true });
    fs.rmSync(htmlPath);
    console.log(`✔ manual: ${path.relative(ROOT, path.join(outDir, 'LEIA-ME.pdf'))}`);
  } finally {
    await browser.close();
  }

  // 5. Script
  fs.copyFileSync(jsxPath, path.join(outDir, config.script));

  // 6. Cópia para o destino
  if (target) {
    fs.mkdirSync(target, { recursive: true });
    for (const file of [config.script, ...PACKAGE_FILES]) fs.copyFileSync(path.join(outDir, file), path.join(target, file));
    console.log(`✔ pacote copiado para ${target}`);
  }
}

main().catch((err) => {
  console.error(`✘ ${err.message}`);
  process.exit(1);
});
