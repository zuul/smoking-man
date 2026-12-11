#!/usr/bin/env node
// overview.js — gera dist/vistas.html: as vistas lado a lado, sincronizadas,
// com a legenda das fases do ciclo, os detalhes de cada uma e uma explicação
// curta de como funciona. É também a página do site do projeto, que o
// workflow .github/workflows/pages.yml publica no GitHub Pages a cada versão.
//
// Valida cada src/<vista>/*.jsx no After Effects simulado (como o
// `npm run check`) e embute as cenas numa só página, que funciona sem
// internet. Os links para o código e os manuais apontam para a tag da versão
// do package.json, no repositório do campo `repository`. Falha se as vistas
// não tiverem todas o mesmo ciclo, porque a página as toca sincronizadas.
//
// Pré-requisitos: Node 22.12+ e `npm ci`.
// Ambientes: local; escreve só em dist/ e na pasta de --destino.
// Idempotente: sim — reescreve a página em cada corrida.
// Uso: npm run overview [-- --destino <pasta>]
'use strict';

const fs = require('fs');
const path = require('path');
const { validate, sceneOf } = require('./lib/ae-sim');

const ROOT = path.join(__dirname, '..');
const OUTPUT = 'vistas.html';

function fail(message) {
  console.error(`✘ ${message}`);
  process.exit(1);
}

function parseArgs(argv) {
  let target = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--destino' && argv[i + 1]) target = argv[++i];
    else fail(`Argumento desconhecido: ${argv[i]}. Uso: npm run overview [-- --destino <pasta>]`);
  }
  return target;
}

function loadView(id) {
  const dir = path.join(ROOT, 'src', id);
  const config = JSON.parse(fs.readFileSync(path.join(dir, 'view.json'), 'utf8'));
  const { comp, report } = validate(fs.readFileSync(path.join(dir, config.script), 'utf8'));
  if (!report.rig) fail(`${id}: sem rig de braço com cigarro, não há ciclo para sincronizar.`);
  const body = report.layers.indexOf('Corpo');
  return {
    order: config.order,
    label: config.label,
    summary: config.summary,
    script: config.script,
    scriptPath: `src/${id}/${config.script}`,
    manual: config.manual,
    still: `docs/03-manuals/${id}-screenshots/pose-3.png`,
    crop: config.crop,
    comp: { name: comp.name, width: comp.width, height: comp.height, fps: comp.fps, duration: comp.duration },
    layers: report.layers,
    behind: body >= 0 ? report.layers.slice(body + 1) : [],
    arm: report.rig.armSegments,
    expressions: report.expressions,
    frames: Math.round(comp.duration * comp.fps) + 1,
    cycle: report.rig.cycle,
    scene: sceneOf(comp),
  };
}

// O projeto no GitHub, a partir do package.json: links para o código e os
// manuais na tag desta versão, e o endereço do site. Sem `repository`, a
// página sai sem links.
function siteOf(pkg) {
  const match = /github\.com[/:]([^/]+)\/([^/#]+?)(?:\.git)?$/.exec((pkg.repository && pkg.repository.url) || '');
  const site = { version: pkg.version, author: pkg.author, license: pkg.license, home: pkg.homepage || null };
  if (!match) return { ...site, repo: null, blob: null, raw: null };
  const [, owner, name] = match;
  const ref = `v${pkg.version}`;
  return {
    ...site,
    repo: `https://github.com/${owner}/${name}`,
    blob: `https://github.com/${owner}/${name}/blob/${ref}`,
    raw: `https://raw.githubusercontent.com/${owner}/${name}/${ref}`,
  };
}

const attr = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Etiquetas para os motores de busca e para a pré-visualização do link nas
// redes e nas apps de mensagens.
function metaOf(site, title, description, image) {
  const tags = [
    ['name', 'description', description],
    ['property', 'og:type', 'website'],
    ['property', 'og:locale', 'pt_PT'],
    ['property', 'og:title', title],
    ['property', 'og:description', description],
  ];
  if (site.home) tags.push(['property', 'og:url', site.home]);
  if (site.raw) tags.push(['property', 'og:image', `${site.raw}/${image}`]);
  return tags.map(([key, name, content]) => `<meta ${key}="${name}" content="${attr(content)}">`).join('\n');
}

function main() {
  const target = parseArgs(process.argv.slice(2));
  const ids = fs.readdirSync(path.join(ROOT, 'src'))
    .filter((id) => fs.existsSync(path.join(ROOT, 'src', id, 'view.json')));
  const views = ids.map(loadView).sort((a, b) => a.order - b.order);

  const cycle = JSON.stringify(views[0].cycle);
  const odd = views.filter((v) => JSON.stringify(v.cycle) !== cycle || v.comp.fps !== views[0].comp.fps);
  if (odd.length) fail(`As vistas não têm todas o mesmo ciclo e fps: ${odd.map((v) => v.label).join(', ')}.`);

  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const site = siteOf(pkg);
  const template = fs.readFileSync(path.join(__dirname, 'lib', 'overview-template.html'), 'utf8');
  const title = /<title>([^<]*)<\/title>/.exec(template)[1];
  const description = /<meta name="description" content="([^"]*)">/.exec(template)[1];
  const render = fs.readFileSync(path.join(__dirname, 'lib', 'render.js'), 'utf8');
  const html = template
    .replace(/<meta name="description" content="[^"]*">/, () => metaOf(site, title, description, views[0].still))
    .replace('/*RENDER*/', () => render)
    .replace('/*SITE*/null', () => JSON.stringify(site))
    .replace('/*VIEWS*/null', () => JSON.stringify(views));

  const outDir = path.join(ROOT, 'dist');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, OUTPUT), html);
  console.log(`✔ ${views.length} vistas validadas: ${views.map((v) => v.label).join(', ')}`);
  console.log(`✔ visualização: dist/${OUTPUT}`);

  if (target) {
    fs.mkdirSync(target, { recursive: true });
    fs.copyFileSync(path.join(outDir, OUTPUT), path.join(target, OUTPUT));
    console.log(`✔ copiada para ${target}`);
  }
}

main();
