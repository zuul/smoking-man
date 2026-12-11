#!/usr/bin/env node
// check.js — valida todos os scripts .jsx do projeto fora do After Effects.
//
// Corre cada src/<vista>/*.jsx no After Effects simulado (scripts/lib/ae-sim.js)
// e falha ao primeiro problema: sintaxe, matchName desconhecido, expressão
// com erro ou valor inválido em algum frame, rig desencaixado.
//
// Pré-requisitos: Node 20+ e `npm ci`.
// Ambientes: local; só lê src/.
// Idempotente: sim.
// Uso: npm run check
'use strict';

const fs = require('fs');
const path = require('path');
const { validate } = require('./lib/ae-sim');

const SRC = path.join(__dirname, '..', 'src');
let failed = false;

const views = fs.existsSync(SRC) ? fs.readdirSync(SRC).sort() : [];
if (!views.length) console.log('Ainda não há vistas em src/.');

for (const view of views) {
  const dir = path.join(SRC, view);
  if (!fs.statSync(dir).isDirectory()) continue;
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.jsx'))) {
    const rel = path.join('src', view, file);
    try {
      const { report } = validate(fs.readFileSync(path.join(dir, file), 'utf8'));
      console.log(`✔ ${rel}`);
      console.log(`    ${report.composition}`);
      console.log(`    camadas (topo primeiro): ${report.layers.join(' | ')}`);
      console.log(`    ${report.expressions} expressões, ${report.evaluations} avaliações, todas válidas`);
      if (report.rig) {
        const arm = report.rig.armSegments ? `braço ${report.rig.armSegments.join(' + ')} px sem deformar` : 'braço por poses';
        console.log(`    rig: ${arm}; filtro nos lábios (erro ${report.rig.filterMissPx.toFixed(4)} px)`);
      }
    } catch (err) {
      failed = true;
      console.error(`✘ ${rel}\n    ${err.message}`);
    }
  }
}

process.exit(failed ? 1 : 0);
