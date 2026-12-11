// ae-sim.js — imitação mínima do After Effects para correr e validar os
// scripts .jsx deste projeto sem o After Effects.
//
// Valida a sintaxe ES3 (ExtendScript), os matchNames usados (contra a lista
// fechada abaixo), o fecho do grupo de Undo e o motor de expressões, e avalia
// todas as expressões em todos os frames: sintaxe ES5 e tipo e intervalo do
// valor. Nos rigs com braço e cigarro, confirma ainda que os segmentos do
// braço nunca mudam de comprimento e que o filtro chega aos lábios.
// Devolve a cena (camadas, grupos, valores e expressões) para a
// pré-visualização.
//
// Pré-requisitos: Node 20+ e `npm ci`.
// Ambientes: local; só lê o .jsx que lhe for dado.
// Idempotente: sim.
'use strict';

const vm = require('vm');
const acorn = require('acorn');

// matchNames aceites, por propriedade-mãe. Uma gralha num matchName rebenta
// aqui em vez de rebentar no After Effects. A lista só cresce quando um script
// passa a usar uma propriedade nova, confirmada na documentação do AE.
const SHAPE_ITEMS = [
  'ADBE Vector Group', 'ADBE Vector Shape - Group', 'ADBE Vector Shape - Rect',
  'ADBE Vector Shape - Ellipse', 'ADBE Vector Graphic - Stroke', 'ADBE Vector Graphic - Fill',
];
const SCHEMA = {
  'ADBE Root Vectors Group': { add: SHAPE_ITEMS },
  'ADBE Vectors Group': { add: SHAPE_ITEMS },
  'ADBE Vector Group': { props: ['ADBE Vectors Group', 'ADBE Vector Transform Group'] },
  'ADBE Vector Transform Group': { props: ['ADBE Vector Group Opacity'] },
  'ADBE Vector Shape - Group': { props: ['ADBE Vector Shape'] },
  'ADBE Vector Shape - Rect': { props: ['ADBE Vector Rect Size', 'ADBE Vector Rect Position', 'ADBE Vector Rect Roundness'] },
  'ADBE Vector Shape - Ellipse': { props: ['ADBE Vector Ellipse Size', 'ADBE Vector Ellipse Position'] },
  'ADBE Vector Graphic - Stroke': { props: ['ADBE Vector Stroke Color', 'ADBE Vector Stroke Width', 'ADBE Vector Stroke Line Cap', 'ADBE Vector Stroke Line Join'] },
  'ADBE Vector Graphic - Fill': { props: ['ADBE Vector Fill Color'] },
  'ADBE Effect Parade': { add: ['ADBE Gaussian Blur 2'] },
  'ADBE Gaussian Blur 2': { props: ['ADBE Gaussian Blur 2-0001'] },
  'ADBE Transform Group': { props: ['ADBE Position'] },
};
const LAYER_PROPS = ['ADBE Root Vectors Group', 'ADBE Transform Group', 'ADBE Effect Parade'];

function makeProperty(matchName) {
  const p = { mn: matchName, name: matchName, items: [], sub: {}, value: undefined, expression: '' };
  // Métodos não enumeráveis: a cena serializa-se para JSON sem eles.
  Object.defineProperties(p, {
    addProperty: { value(m) {
      const s = SCHEMA[matchName];
      if (!s || !s.add || !s.add.includes(m)) throw new Error(`addProperty("${m}") não é válido em ${matchName}`);
      const child = makeProperty(m);
      p.items.push(child);
      return child;
    } },
    property: { value(m) {
      const s = SCHEMA[matchName];
      if (!s || !s.props || !s.props.includes(m)) throw new Error(`property("${m}") não é válido em ${matchName}`);
      return p.sub[m] || (p.sub[m] = makeProperty(m));
    } },
    setValue: { value(v) {
      if (SCHEMA[matchName]) throw new Error(`setValue() num grupo (${matchName})`);
      p.value = JSON.parse(JSON.stringify(v));
    } },
  });
  return p;
}

class Shape {
  constructor() { this.vertices = []; this.inTangents = []; this.outTangents = []; this.closed = true; }
}

function makeComp(name, width, height, pixelAspect, duration, fps) {
  const comp = { name, width, height, duration, fps, bgColor: [0, 0, 0], layers: [] };
  Object.defineProperty(comp.layers, 'addShape', { value() {
    const layer = { name: '', position: [width / 2, height / 2], sub: {} };
    Object.defineProperty(layer, 'property', { value(m) {
      if (!LAYER_PROPS.includes(m)) throw new Error(`property("${m}") não é válido numa camada`);
      return layer.sub[m] || (layer.sub[m] = makeProperty(m));
    } });
    comp.layers.unshift(layer); // no AE, a camada nova fica no topo
    return layer;
  } });
  Object.defineProperty(comp, 'openInViewer', { value() {} });
  return comp;
}

// Corre o .jsx e devolve a composição que ele criou.
function runJsx(source) {
  acorn.parse(source.replace(/^﻿/, ''), { ecmaVersion: 3 });
  const comps = [];
  let undoDepth = 0;
  const app = {
    project: {
      expressionEngine: 'extendscript',
      items: { addComp(...args) { const c = makeComp(...args); comps.push(c); return c; } },
    },
    beginUndoGroup() { undoDepth++; },
    endUndoGroup() { undoDepth--; },
  };
  vm.runInNewContext(source, { app, Shape });
  if (undoDepth !== 0) throw new Error('O grupo de Undo ficou por fechar.');
  if (app.project.expressionEngine !== 'javascript-1.0') throw new Error('O motor de expressões do projeto não ficou em JavaScript.');
  if (comps.length !== 1) throw new Error(`O script criou ${comps.length} composições; esperava-se uma.`);
  return comps[0];
}

function createPath(points, inTangents, outTangents, isClosed) {
  return { vertices: points, closed: isClosed === undefined ? true : isClosed };
}

// Cada expressão corre no seu próprio contexto, como no AE: uma expressão que
// use uma variável que só outra define falha aqui, e não só no AE.
function makeEvaluator() {
  const compiled = new Map();
  return (expression, time) => {
    let entry = compiled.get(expression);
    if (!entry) {
      entry = { script: new vm.Script(expression), context: vm.createContext({ createPath, time: 0 }) };
      compiled.set(expression, entry);
    }
    entry.context.time = time;
    return entry.script.runInContext(entry.context);
  };
}

function collectExpressions(comp) {
  const found = [];
  const walk = (prop, trail) => {
    if (prop.expression) found.push({ prop, trail: trail.join(' › ') });
    for (const item of prop.items) walk(item, trail.concat(item.name));
    for (const key of Object.keys(prop.sub)) walk(prop.sub[key], trail.concat(key));
  };
  for (const layer of comp.layers) {
    for (const key of Object.keys(layer.sub)) walk(layer.sub[key], [layer.name]);
  }
  return found;
}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
function checkValue(matchName, v) {
  if (matchName === 'ADBE Vector Shape') return !!v && Array.isArray(v.vertices) && v.vertices.every((q) => isNum(q[0]) && isNum(q[1]));
  if (/Position$/.test(matchName)) return Array.isArray(v) && v.length === 2 && v.every(isNum);
  if (/Size$/.test(matchName)) return Array.isArray(v) && v.length === 2 && v.every((x) => isNum(x) && x >= 0);
  if (/Opacity$/.test(matchName)) return isNum(v) && v >= 0 && v <= 100;
  if (/Color$/.test(matchName)) return Array.isArray(v) && v.length === 4 && v.every((x) => isNum(x) && x >= 0 && x <= 1);
  return v !== undefined;
}

function findGroup(items, name) { return items.find((i) => i.mn === 'ADBE Vector Group' && i.name === name); }
function firstPathExpression(prop) {
  if (prop.mn === 'ADBE Vector Shape' && prop.expression) return prop.expression;
  for (const item of prop.items) { const e = firstPathExpression(item); if (e) return e; }
  for (const key of Object.keys(prop.sub)) { const e = firstPathExpression(prop.sub[key]); if (e) return e; }
  return null;
}
// O bloco comum de todas as expressões é tudo menos a última linha.
const libraryOf = (expression) => expression.slice(0, expression.lastIndexOf('\n'));

// Invariantes do rig de braço com cigarro, quando a composição o tem. Os
// comprimentos do braço só se verificam quando o rig os fixa (L1 e L2, na
// cinemática inversa); de frente, o braço encurta de propósito.
function checkRig(comp, evaluate) {
  const arm = comp.layers.find((l) => l.name === 'Braço direito');
  const cigarette = comp.layers.find((l) => l.name === 'Cigarro');
  if (!arm || !cigarette) return null;
  const armExpr = firstPathExpression(arm.sub['ADBE Root Vectors Group']);
  const paper = findGroup(cigarette.sub['ADBE Root Vectors Group'].items, 'Papel');
  const paperExpr = paper && firstPathExpression(paper);
  if (!armExpr || !paperExpr) throw new Error('Rig incompleto: falta o caminho do braço ou o do papel do cigarro.');

  const fixed = (name) => `typeof ${name}==='undefined'?null:${name}`;
  const [L1, L2, P, T1, T2, T3, T4, LB] = evaluate(libraryOf(armExpr) + `\n[${fixed('L1')},${fixed('L2')},P,T1,T2,T3,T4,LB];`, 0);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (L1 !== null && L2 !== null) {
    let worst = 0;
    for (let f = 0; f <= comp.duration * comp.fps; f++) {
      const [S, E, H] = evaluate(armExpr, f / comp.fps).vertices;
      worst = Math.max(worst, Math.abs(dist(S, E) - L1), Math.abs(dist(E, H) - L2));
    }
    if (worst > 1e-6) throw new Error(`Os segmentos do braço mudam de comprimento (até ${worst.toFixed(3)} px).`);
  }
  const filter = evaluate(paperExpr, (T2 + T3) / 2).vertices[0];
  const miss = dist(filter, LB);
  if (miss > 0.01) throw new Error(`O filtro fica a ${miss.toFixed(2)} px dos lábios a meio da fumaça.`);
  return {
    armSegments: L1 !== null && L2 !== null ? [L1, L2] : null,
    filterMissPx: miss,
    cycle: { length: P, raise: T1, reach: T2, leave: T3, rest: T4 },
  };
}

// Validação completa; lança um erro ao primeiro problema.
function validate(source) {
  const comp = runJsx(source);
  const evaluate = makeEvaluator();
  const expressions = collectExpressions(comp);
  const frames = Math.round(comp.duration * comp.fps);
  for (const { prop, trail } of expressions) {
    acorn.parse(prop.expression, { ecmaVersion: 5 });
    for (let f = 0; f <= frames; f++) {
      const t = f / comp.fps;
      const v = evaluate(prop.expression, t);
      if (!checkValue(prop.mn, v)) throw new Error(`Valor inválido em ${trail} a t=${t.toFixed(2)} s: ${JSON.stringify(v)}`);
    }
  }
  const rig = checkRig(comp, evaluate);
  return {
    comp,
    report: {
      composition: `${comp.name} · ${comp.width}×${comp.height} · ${comp.fps} fps · ${comp.duration} s`,
      layers: comp.layers.map((l) => l.name),
      expressions: expressions.length,
      evaluations: expressions.length * (frames + 1),
      rig,
    },
  };
}

// A cena, pronta a embutir na pré-visualização.
function sceneOf(comp) {
  return { name: comp.name, w: comp.width, h: comp.height, dur: comp.duration, fps: comp.fps, bg: comp.bgColor, layers: comp.layers };
}

module.exports = { validate, sceneOf };
