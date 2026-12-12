#!/usr/bin/env node
// figures.js — gera as figuras do manual «Animar à mão no After Effects» em
// docs/03-manuals/animating-by-hand-screenshots/, a partir da cena da Right
// view. O boneco é desenhado pelo render.js, com as formas e as expressões do
// script, e as anotações (medidas, ângulos, caminhos e tempos) calculam-se da
// mesma cena: se um parâmetro do script mudar, as figuras acompanham.
//
// Pré-requisitos: Node 22.12+, `npm ci`, e o Chromium ou o Google Chrome
// (caminho na variável CHROME, se não estiver no PATH).
// Ambientes: local; escreve só na pasta das figuras.
// Idempotente: sim — reescreve as figuras em cada corrida.
// Uso: npm run figures
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const puppeteer = require('puppeteer-core');
const { validate, sceneOf } = require('./lib/ae-sim');
const { findChrome } = require('./lib/chrome');

const ROOT = path.join(__dirname, '..');
const VIEW = 'right-view';
const OUT_DIR = path.join(ROOT, 'docs', '03-manuals', 'animating-by-hand-screenshots');
const SCALE = 2; // píxeis da imagem por píxel da figura: texto e linhas nítidos
const ACCENT = '#f28c38'; // anotações: legível sobre o fundo dos painéis e sobre o preto do boneco
const INK = '#ededed';
const MUTED = '#a3abb6';
const GRID = '#3d4550';
const PAGE = '#1f2329';
const FONT = '"Inter", "Noto Sans", "Ubuntu", "DejaVu Sans", sans-serif';
// As três curvas da aceleração: as três primeiras cores de uma paleta
// categórica validada (daltonismo e contraste) sobre o fundo dos painéis.
const SERIES = ['#338ced', '#e76624', '#00a888'];

// ------------------------------------------------------------- a cena

// O render.js corre aqui como no browser: desenha as camadas e avalia as
// expressões em cada instante.
function loadRenderer() {
  const context = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'lib', 'render.js'), 'utf8'), context);
  return context;
}

function findLayer(scene, name) {
  const layer = scene.layers.find((l) => l.name === name);
  if (!layer) throw new Error(`Falta a camada «${name}».`);
  return layer;
}
function firstOf(items, mn) {
  const item = items.find((i) => i.mn === mn);
  if (!item) throw new Error(`Falta ${mn}.`);
  return item;
}
// O grupo ao fim de uma sequência de nomes de grupos, a partir da raiz da camada.
function groupAt(layer, groups) {
  let items = layer.sub['ADBE Root Vectors Group'].items, group = null;
  for (const name of groups) {
    group = items.find((i) => i.mn === 'ADBE Vector Group' && i.name === name);
    if (!group) throw new Error(`Falta o grupo «${name}» em «${layer.name}».`);
    items = group.sub['ADBE Vectors Group'].items;
  }
  return group;
}
const itemsAt = (layer, groups) => groupAt(layer, groups).sub['ADBE Vectors Group'].items;
const toComp = (layer, [x, y]) => [x + layer.position[0], y + layer.position[1]];
const valueAt = (R, prop, t) => (prop.expression ? R.evaluate(prop.expression, t) : prop.value);

// Os pontos do primeiro caminho de um grupo, em coordenadas da composição.
function pathPoints(R, layer, groups, t) {
  const prop = firstOf(itemsAt(layer, groups), 'ADBE Vector Shape - Group').sub['ADBE Vector Shape'];
  return valueAt(R, prop, t).vertices.map((v) => toComp(layer, v));
}
// Todos os caminhos de um grupo (as duas pernas, por exemplo).
function allPaths(R, layer, groups, t) {
  return itemsAt(layer, groups).filter((i) => i.mn === 'ADBE Vector Shape - Group')
    .map((i) => valueAt(R, i.sub['ADBE Vector Shape'], t).vertices.map((v) => toComp(layer, v)));
}
function ellipseAt(R, layer, groups, t) {
  const e = firstOf(itemsAt(layer, groups), 'ADBE Vector Shape - Ellipse').sub;
  return { c: toComp(layer, valueAt(R, e['ADBE Vector Ellipse Position'], t)), r: valueAt(R, e['ADBE Vector Ellipse Size'], t)[0] / 2 };
}
const opacityOf = (layer, groups) => groupAt(layer, groups).sub['ADBE Vector Transform Group'].sub['ADBE Vector Group Opacity'];
function strokeOf(items) {
  const s = firstOf(items, 'ADBE Vector Graphic - Stroke').sub;
  return { width: s['ADBE Vector Stroke Width'].value, color: s['ADBE Vector Stroke Color'].value, prop: s['ADBE Vector Stroke Color'] };
}
// Espessuras e cores do braço que fuma, tal como o script as pôs.
function armStyle(arm) {
  return {
    fill: strokeOf(itemsAt(arm, ['Preenchimento', 'Membros'])),
    outline: strokeOf(itemsAt(arm, ['Contorno', 'Membros'])),
    hand: firstOf(itemsAt(arm, ['Preenchimento', 'Formas']), 'ADBE Vector Shape - Ellipse').sub['ADBE Vector Ellipse Size'].value[0] / 2,
    ring: strokeOf(itemsAt(arm, ['Contorno', 'Formas'])).width / 2,
  };
}
const headOf = (R, scene, t) => ellipseAt(R, findLayer(scene, 'Corpo'), ['Preenchimento', 'Formas'], t);

// O braço e o cigarro num instante: ombro, cotovelo, mão, filtro e ponta.
function poseAt(R, scene, t) {
  const [S, E, H] = pathPoints(R, findLayer(scene, 'Braço direito'), ['Preenchimento', 'Membros'], t);
  const [f, p] = pathPoints(R, findLayer(scene, 'Cigarro'), ['Papel'], t);
  return { t, S, E, H, f, p };
}
// O valor de Rotation de cada camada numa pose, com o braço desenhado em
// repouso: cada uma roda em relação à camada-pai.
function rotations(rest, q) {
  const turn = (a0, a1) => deg(Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)));
  const braco = turn(angleOf(rest.S, rest.E), angleOf(q.S, q.E));
  const forearm = turn(angleOf(rest.E, rest.H), angleOf(q.E, q.H));
  const cigarette = turn(angleOf(rest.f, rest.p), angleOf(q.f, q.p));
  return { braco, antebraco: forearm - braco, mao: cigarette - forearm };
}
// O primeiro instante, de 1 ms em 1 ms, em que o valor de uma propriedade
// passa no teste: os tempos da brasa e da baforada saem das próprias expressões.
// Com as rampas suaves do script, só um teste quase exato (`moves`, `stops`)
// apanha o keyframe: um de 1 % chegava uns centésimos depois do arranque.
const moves = (v) => v > 1e-9, stops = (v) => v <= 1e-9;
function firstTime(R, prop, from, to, test) {
  for (let i = Math.round(from * 1000); i <= Math.round(to * 1000); i++) {
    if (test(valueAt(R, prop, i / 1000))) return Math.round(i / 10) / 100;
  }
  throw new Error('O instante procurado não existe no ciclo.');
}

// As camadas pedidas, como no AE (a de cima desenha-se por último), sem o
// fundo; o fumo leva o Gaussian Blur, como na pré-visualização.
function drawLayers(R, scene, names, t, id = 'f') {
  return scene.layers.filter((l) => names.includes(l.name)).reverse().map((l, i) => {
    const effects = l.sub['ADBE Effect Parade'];
    const blur = effects && effects.items.find((e) => e.mn === 'ADBE Gaussian Blur 2');
    let filter = '', defs = '';
    if (blur) {
      const fid = `${id}-desfoque-${i}`;
      defs = `<filter id="${fid}" filterUnits="userSpaceOnUse" x="${-scene.w}" y="${-scene.h}" width="${3 * scene.w}" height="${3 * scene.h}">` +
        `<feGaussianBlur stdDeviation="${valueAt(R, blur.sub['ADBE Gaussian Blur 2-0001'], t) / 2}"/></filter>`;
      filter = ` filter="url(#${fid})"`;
    }
    return defs + `<g transform="translate(${l.position[0]} ${l.position[1]})"${filter}>${R.renderItems(l.sub['ADBE Root Vectors Group'].items, t)}</g>`;
  }).join('');
}
// Um só grupo de uma camada.
const drawGroup = (R, layer, groups, t) =>
  `<g transform="translate(${layer.position[0]} ${layer.position[1]})">${R.renderItems([groupAt(layer, groups)], t)}</g>`;
// O contorno das elipses e dos retângulos de um grupo.
const shapeOutlines = (R, layer, groups, t, attrs) => itemsAt(layer, groups).filter((i) => /Ellipse|Rect/.test(i.mn))
  .map((i) => `<path transform="translate(${layer.position[0]} ${layer.position[1]})" d="${R.pathData(i, t)}" fill="none" ${attrs}/>`).join('');

// --------------------------------------------------------- geometria e SVG

const n = (x) => +x.toFixed(2);
const deg = (rad) => (rad * 180) / Math.PI;
const angleOf = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const toward = (c, a, r) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
const midpoint = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
// Números como no manual: vírgula decimal, sinal de menos tipográfico, e zero
// sem casas decimais.
function fmtNum(x, d = 1) {
  const s = Math.abs(x).toFixed(d);
  return Number(s) === 0 ? '0' : (x < 0 ? '−' : '') + s.replace('.', ',');
}
const fmtDeg = (g, d = 1) => fmtNum(g, d) + '°';
const fmtSec = (t) => String(Math.round(t * 100) / 100).replace('.', ',') + ' s';
const fmtTenth = (t) => fmtNum(t, 1) + ' s'; // como nas listas do manual: 2,3 s, 4,0 s
const fmtXY = (p) => `${Math.round(p[0])}, ${Math.round(p[1])}`;

const pt = (q) => `${n(q[0])} ${n(q[1])}`;
const poly = (pts, attrs) => `<path d="M${pts.map(pt).join('L')}" fill="none" ${attrs}/>`;
const circle = (c, r, attrs) => `<circle cx="${n(c[0])}" cy="${n(c[1])}" r="${n(r)}" ${attrs}/>`;
// Texto; com halo, lê-se por cima de linhas e do boneco.
function label(q, s, { anchor = 'start', color = INK, size = 13, halo = null, weight = 600 } = {}) {
  const h = halo ? ` stroke="${halo}" stroke-width="${n(size * 0.32)}" stroke-linejoin="round" paint-order="stroke"` : '';
  return `<text x="${n(q[0])}" y="${n(q[1])}" text-anchor="${anchor}" dominant-baseline="middle" font-size="${n(size)}" font-weight="${weight}" fill="${color}"${h}>${s}</text>`;
}
// Texto ao longo do segmento de a a b, a `off` píxeis da linha do centro: fica
// por dentro de um membro, sem tocar no contorno. Nunca fica de pernas para o ar.
function along(a, b, text, off = 12, opts = {}) {
  let g = deg(angleOf(a, b));
  if (g > 90) g -= 180;
  else if (g <= -90) g += 180;
  const q = toward(midpoint(a, b), ((g - 90) * Math.PI) / 180, off);
  return `<g transform="rotate(${n(g)} ${pt(q)})">${label(q, text, { anchor: 'middle', ...opts })}</g>`;
}
// Arco à volta de c, do ângulo a0 ao a1 (radianos), com seta no fim.
function arc(c, r, a0, a1, attrs) {
  const p0 = toward(c, a0, r), p1 = toward(c, a1, r);
  const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0, sweep = a1 > a0 ? 1 : 0;
  return `<path d="M${pt(p0)}A${n(r)} ${n(r)} 0 ${large} ${sweep} ${pt(p1)}" fill="none" marker-end="url(#seta)" ${attrs}/>`;
}
const badge = (q, k, r, ring) => circle(q, r, `fill="${ACCENT}" stroke="${ring}" stroke-width="${n(r * 0.25)}"`) +
  label(q, String(k), { anchor: 'middle', color: PAGE, size: r * 1.25, weight: 700 });
// Retângulo [x, y, largura, altura] à volta dos pontos, com margens.
function cropAround(points, m) {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const x = Math.floor(Math.min(...xs) - m.l), y = Math.floor(Math.min(...ys) - m.t);
  return [x, y, Math.ceil(Math.max(...xs) + m.r) - x, Math.ceil(Math.max(...ys) + m.b) - y];
}
function panel(crop, bg, content, scale = 1) {
  return `<svg viewBox="${crop.join(' ')}" width="${n(crop[2] * scale)}" height="${n(crop[3] * scale)}">` +
    `<defs><marker id="seta" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">` +
    `<path d="M0 0L10 5L0 10Z" fill="${ACCENT}"/></marker></defs>` +
    `<rect x="${crop[0]}" y="${crop[1]}" width="${crop[2]}" height="${crop[3]}" fill="${bg}"/>${content}</svg>`;
}
const caption = (title, text) => `<figcaption><b>${title}</b><span>${text}</span></figcaption>`;
const swatch = (color) => `<i class="sw" style="background:${color}"></i>`;
const lineKey = (color, style = 'solid') => `<i class="ln" style="border-top: 2px ${style} ${color}"></i>`;
function page(body) {
  return `<!DOCTYPE html><html lang="pt-PT"><head><meta charset="utf-8"><style>
  html, body { margin: 0; background: ${PAGE}; }
  body { font: 15px/1.4 ${FONT}; color: ${INK}; }
  #fig { display: inline-block; padding: 16px; }
  .row { display: flex; gap: 16px; align-items: flex-start; }
  .row > * { flex: none; }
  /* Em tabela, a figura fica da largura do que leva, e a legenda parte as
     linhas nessa largura. */
  figure { margin: 0; display: table; }
  svg { display: block; border-radius: 6px; font-family: ${FONT}; }
  figcaption { display: table-caption; caption-side: bottom; margin-top: 8px; }
  figcaption b { display: block; font-weight: 600; }
  figcaption span, .legend, .side { color: ${MUTED}; font-size: 13px; }
  .legend { display: flex; flex-wrap: wrap; gap: 4px 18px; margin-top: 10px; }
  .legend span { white-space: nowrap; }
  .ln { display: inline-block; width: 26px; vertical-align: middle; margin-right: 6px; }
  .side { min-width: 230px; }
  .side p { margin: 10px 0 0; }
  table { border-collapse: collapse; }
  th { text-align: left; font-weight: 600; color: ${INK}; padding: 0 14px 6px 0; border-bottom: 1px solid ${GRID}; white-space: nowrap; }
  td { padding: 4px 14px 4px 0; border-bottom: 1px solid ${GRID}; white-space: nowrap; }
  td.xy { color: ${INK}; font-variant-numeric: tabular-nums; }
  .num { display: inline-block; width: 18px; height: 18px; line-height: 18px; border-radius: 50%; text-align: center;
         background: ${ACCENT}; color: ${PAGE}; font-weight: 700; font-size: 12px; }
  .sw { display: inline-block; width: 12px; height: 12px; margin-right: 8px; vertical-align: -1px; border: 1px solid #6b7480; }
</style></head><body><div id="fig">${body}</div></body></html>`;
}

// ------------------------------------------------------------- as figuras

// 1. Decalque: a captura do manual no sítio certo da composição.
function tracing(R, scene, view) {
  const [x, y, w, h] = view.crop, s = 0.34, u = 1 / s;
  const shot = fs.readFileSync(path.join(ROOT, 'docs', '03-manuals', `${VIEW}-screenshots`, 'pose-1.png')).toString('base64');
  const c = [x + w / 2, y + h / 2], tag = [x + w + 40 * u, c[1]];
  const line = (a, b, more = '') => poly([a, b], `stroke="${ACCENT}" stroke-width="${2 * u}"${more}`);
  const content =
    `<image href="data:image/png;base64,${shot}" x="${x}" y="${y}" width="${w}" height="${h}" opacity="0.6"/>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${ACCENT}" stroke-width="${2 * u}" stroke-dasharray="${7 * u} ${5 * u}"/>` +
    line([c[0] - 10 * u, c[1]], [c[0] + 10 * u, c[1]]) + line([c[0], c[1] - 10 * u], [c[0], c[1] + 10 * u]) +
    line([c[0] + 14 * u, c[1]], [tag[0] - 8 * u, tag[1]], ` stroke-dasharray="${4 * u} ${4 * u}"`) +
    label(tag, `Position ${fmtXY(c)}`, { color: ACCENT, size: 14 * u }) +
    label([x + w + 40 * u, y + 18 * u], `captura de ${w}×${h}`, { color: MUTED, size: 13 * u, weight: 500 }) +
    label([20 * u, 22 * u], `composição de ${scene.w}×${scene.h}`, { color: MUTED, size: 13 * u, weight: 500 });
  return page(`<figure>${panel([0, 0, scene.w, scene.h], R.rgb(scene.bg), content, s)}` +
    caption('Decalque', `A captura do manual, convertida em Guide Layer, com a Position no centro dela, (${fmtXY(c)}): coincide píxel a píxel com a composição.`) + '</figure>');
}

// 2. A pose de repouso em coordenadas da composição: os pontos para desenhar.
function restPose(R, scene, poses) {
  const arm = findLayer(scene, 'Braço direito'), st = armStyle(arm), bg = R.rgb(scene.bg);
  const q = poseAt(R, scene, poses.rest), head = headOf(R, scene, poses.rest);
  const crop = cropAround([q.S, q.E, q.H, q.f, q.p, [head.c[0] - head.r, head.c[1] - head.r]], { l: 30, r: 46, t: 14, b: 56 });
  const points = [['ombro', q.S], ['cotovelo', q.E], ['mão (centro)', q.H], ['filtro', q.f], ['ponta', q.p]];
  const content = drawLayers(R, scene, ['Braço esquerdo', 'Corpo', 'Braço direito', 'Cigarro'], poses.rest) +
    poly([q.S, q.E, q.H], `stroke="${ACCENT}" stroke-width="2"`) +
    along(q.S, q.E, `${Math.round(dist(q.S, q.E))} px`) + along(q.E, q.H, `${Math.round(dist(q.E, q.H))} px`) +
    points.map(([, p], i) => badge(p, i + 1, 9, bg)).join('');
  const rows = points.map(([name, p], i) => `<tr><td><span class="num">${i + 1}</span></td><td>${name}</td><td class="xy">${fmtXY(p)}</td></tr>`).join('');
  return page(`<figure><div class="row">${panel(crop, bg, content)}
    <div class="side"><table><thead><tr><th></th><th>Ponto</th><th>Coordenadas</th></tr></thead><tbody>${rows}</tbody></table>
      <p>Braço ${Math.round(dist(q.S, q.E))} px e antebraço ${Math.round(dist(q.E, q.H))} px, com ${st.fill.width} px de grossura.<br>
      Mão de Ø${2 * st.hand}. Cigarro de ${Math.round(dist(q.f, q.p))} px a ${fmtDeg(deg(angleOf(q.f, q.p)), 0)}.</p></div></div>` +
    caption('Repouso, em coordenadas da composição', 'É a pose em que se desenha o braço e o cigarro.') + '</figure>');
}

// 3. O corpo: os grupos Membros e Formas, e o contorno do Layer Style.
function bodyGroups(R, scene, poses) {
  const t = poses.rest, body = findLayer(scene, 'Corpo'), bg = R.rgb(scene.bg), s = 0.72, u = 1 / s;
  const legs = allPaths(R, body, ['Preenchimento', 'Membros'], t), head = headOf(R, scene, t);
  const limb = strokeOf(itemsAt(body, ['Preenchimento', 'Membros'])).width;
  const outline = strokeOf(itemsAt(body, ['Contorno', 'Formas'])).width / 2;
  const crop = cropAround([...legs.flat(), [head.c[0] - head.r, head.c[1] - head.r], [head.c[0] + head.r, head.c[1]]],
    { l: 34, r: 34, t: 14, b: limb / 2 + outline + 16 });
  const centre = legs.map((pts) => poly(pts, `stroke="${ACCENT}" stroke-width="${2 * u}" stroke-linejoin="round"`) +
    pts.map((p) => circle(p, 4 * u, `fill="${ACCENT}"`)).join('')).join('');
  const shapes = shapeOutlines(R, body, ['Preenchimento', 'Formas'], t, `stroke="${ACCENT}" stroke-width="${2 * u}" stroke-dasharray="${6 * u} ${5 * u}"`);
  const figure = (content, title, text) => `<figure>${panel(crop, bg, content, s)}${caption(title, text)}</figure>`;
  return page(`<div class="row">
    ${figure(drawGroup(R, body, ['Preenchimento', 'Membros'], t) + centre, 'Membros', `Caminhos abertos, só com Stroke de ${limb} px.`)}
    ${figure(drawGroup(R, body, ['Preenchimento', 'Formas'], t) + shapes, 'Formas', 'Ellipse e Rectangle, só com Fill.')}
    ${figure(drawLayers(R, scene, ['Corpo'], t), 'Layer Style › Stroke', `${outline} px, Outside: uma só silhueta.`)}
  </div>`);
}

// 4. A cadeia FK: as três camadas, as âncoras, e a ordem e o parent na timeline.
function fkChain(R, scene, poses) {
  const arm = findLayer(scene, 'Braço direito'), st = armStyle(arm), bg = R.rgb(scene.bg);
  const q = poseAt(R, scene, poses.rest), head = headOf(R, scene, poses.rest);
  const paper = R.rgb(strokeOf(itemsAt(findLayer(scene, 'Cigarro'), ['Papel'])).color);
  const crop = cropAround([q.S, q.E, q.H, q.f, q.p, [head.c[0] - head.r, head.c[1] - head.r]], { l: 30, r: 70, t: 14, b: 56 });
  const ring = (p) => circle(p, 7, `fill="none" stroke="${ACCENT}" stroke-width="2.5"`);
  const content = drawLayers(R, scene, ['Braço esquerdo', 'Corpo', 'Braço direito', 'Cigarro'], poses.rest) +
    poly([q.S, q.E, q.H], `stroke="${ACCENT}" stroke-width="2"`) + ring(q.S) + ring(q.E) + ring(q.H) +
    along(q.S, q.E, 'Braço') + along(q.E, q.H, 'Antebraço') +
    label([q.H[0] + st.hand + 16, q.H[1] + 16], 'Mão', { halo: bg }) + label([q.p[0] + 12, q.p[1] - 10], 'Cigarro', { halo: bg });
  const black = R.rgb(st.fill.color), white = R.rgb(st.outline.color);
  const stack = [['Cigarro', 'Mão', paper], ['Mão', 'Antebraço', black], ['Antebraço', 'Braço', black], ['Braço', '—', black],
    ['Mão contorno', 'Mão', white], ['Antebraço contorno', 'Antebraço', white], ['Braço contorno', 'Braço', white],
    ['Corpo', '—', black], ['Braço esquerdo', '—', black]];
  const rows = stack.map(([layer, parent, color]) => `<tr><td>${swatch(color)}${layer}</td><td>${parent}</td></tr>`).join('');
  return page(`<figure><div class="row">${panel(crop, bg, content)}
    <div class="side"><table><thead><tr><th>Camada, de cima para baixo</th><th>Parent</th></tr></thead><tbody>${rows}</tbody></table></div></div>` +
    caption('Três camadas, cada uma com a âncora na sua articulação', 'O parent encadeia-as. As cópias brancas ficam por baixo das pretas, cada uma filha da sua gémea.') + '</figure>');
}

// 5. Porquê as cópias brancas: com um Layer Style em cada peça, o contorno de
// cada uma risca a de baixo; com os contornos todos por baixo, fica uma silhueta.
function whiteCopies(R, scene, poses) {
  const t = poses.mouth; // na boca, o cotovelo está bem dobrado
  const arm = findLayer(scene, 'Braço direito'), st = armStyle(arm), bg = R.rgb(scene.bg);
  const q = poseAt(R, scene, t), { S, E, H } = q, head = headOf(R, scene, t);
  const seg = (a, b, s) => poly([a, b], `stroke="${R.rgb(s.color)}" stroke-width="${s.width}" stroke-linecap="round"`);
  const hand = (r, c) => circle(H, r, `fill="${R.rgb(c)}"`);
  const handOutline = hand(st.hand + st.ring, st.outline.color), handFill = hand(st.hand, st.fill.color);
  const perPiece = seg(S, E, st.outline) + seg(S, E, st.fill) + seg(E, H, st.outline) + seg(E, H, st.fill) + handOutline + handFill;
  const copies = seg(S, E, st.outline) + seg(E, H, st.outline) + handOutline + seg(S, E, st.fill) + seg(E, H, st.fill) + handFill;
  const crop = cropAround([S, E, H, q.f, q.p, [head.c[0] - head.r, head.c[1] - head.r]], { l: 40, r: 60, t: 18, b: 70 });
  const under = drawLayers(R, scene, ['Braço esquerdo', 'Corpo'], t), over = drawLayers(R, scene, ['Cigarro'], t);
  // Os riscos: no cotovelo, o contorno do antebraço por cima do braço; no
  // pulso, o da mão por cima do antebraço.
  const ring = (c, r) => circle(c, r, `fill="none" stroke="${ACCENT}" stroke-width="2.5" stroke-dasharray="6 5"`);
  const marks = ring(toward(E, angleOf(E, S), 14), 36) + ring(toward(H, angleOf(H, E), 30), 24);
  return page(`<div class="row">
    <figure>${panel(crop, bg, under + perPiece + over + marks)}${caption('Layer Style em cada peça', 'Cada contorno risca a peça de baixo: no cotovelo e no pulso.')}</figure>
    <figure>${panel(crop, bg, under + copies + over)}${caption('Cópias brancas por baixo', 'Os contornos todos por baixo: uma só silhueta, como no script.')}</figure>
  </div>`);
}

// 6. O cigarro ampliado e na horizontal: os grupos, as medidas e onde os dedos
// o seguram.
function cigaretteParts(R, scene, poses) {
  const t = poses.rest, cig = findLayer(scene, 'Cigarro'), arm = findLayer(scene, 'Braço direito'), st = armStyle(arm);
  const q = poseAt(R, scene, t), a = angleOf(q.f, q.p);
  const ux = [Math.cos(a), Math.sin(a)], uy = [-Math.sin(a), Math.cos(a)];
  const local = (p) => [(p[0] - q.f[0]) * ux[0] + (p[1] - q.f[1]) * ux[1], (p[0] - q.f[0]) * uy[0] + (p[1] - q.f[1]) * uy[1]];
  const span = (g) => pathPoints(R, cig, [g], t).map((p) => local(p)[0]);
  const style = (g) => strokeOf(itemsAt(cig, [g]));
  const paper = span('Papel'), filt = span('Filtro'), ember = span('Brasa'), outline = span('Contorno'), hand = local(q.H);
  const s = 4, u = 1 / s, bg = R.rgb(scene.bg), handR = st.hand + st.ring;
  const crop = cropAround([[outline[0], -52], [outline[1], 0], [hand[0] - handR, hand[1] + handR]], { l: 26, r: 14, t: 0, b: 8 });
  const seg = ([x0, x1], g) => poly([[x0, 0], [x1, 0]], `stroke="${R.rgb(style(g).color)}" stroke-width="${style(g).width}" stroke-linecap="butt"`);
  const len = ([x0, x1]) => Math.round(x1 - x0);
  const line = (pts, w = 1.5) => poly(pts, `stroke="${ACCENT}" stroke-width="${w * u}"`);
  // A cota: o texto 12 px acima da linha, para não a tapar.
  const dim = ([x0, x1], y, text) => line([[x0, y], [x1, y]]) + line([[x0, y - 3 * u], [x0, y + 3 * u]]) + line([[x1, y - 3 * u], [x1, y + 3 * u]]) +
    label([(x0 + x1) / 2, y - 12 * u], text, { anchor: 'middle', size: 12 * u, halo: bg });
  const edge = style('Contorno').width / 2, end = (paper[1] + outline[1]) / 2;
  const content =
    circle(hand, handR, `fill="${R.rgb(st.outline.color)}"`) + circle(hand, st.hand, `fill="${R.rgb(st.fill.color)}"`) +
    seg(outline, 'Contorno') + seg(paper, 'Papel') + seg(filt, 'Filtro') + seg(ember, 'Brasa') +
    dim(paper, -13, `Papel ${len(paper)} px`) + dim(filt, -27, `Filtro ${len(filt)} px`) + dim(ember, -27, `Brasa ${len(ember)} px`) +
    dim([0, hand[0]], -41, `dedos a ${Math.round(hand[0])} px do filtro`) +
    line([[hand[0], 0], hand], 2) + circle([hand[0], 0], 2.4, `fill="none" stroke="${ACCENT}" stroke-width="${2 * u}"`) + circle(hand, 1.6, `fill="${ACCENT}"`) +
    label([hand[0] + 3, hand[1] / 2 + 2], `${Math.round(hand[1])} px`, { size: 12 * u, halo: '#000' }) +
    label([hand[0] + 3, hand[1] + 6], 'centro da mão', { size: 12 * u, halo: '#000', weight: 500 }) +
    // O contorno: a ponta preta que sobra para lá do papel, com o texto por baixo.
    line([[end, edge], [end, edge + 4]], 1.2) +
    label([outline[1], edge + 7], `Contorno de ${style('Contorno').width} px,`, { anchor: 'end', size: 11 * u, halo: bg, weight: 500 }) +
    label([outline[1], edge + 11], `${len([paper[1], outline[1]])} px a mais em cada ponta`, { anchor: 'end', size: 11 * u, halo: bg, weight: 500 });
  return page(`<figure>${panel(crop, bg, content, s)}` +
    caption('O cigarro, na horizontal para se ver melhor', `Desenha-se do filtro (${fmtXY(q.f)}) à ponta (${fmtXY(q.p)}), a ${fmtDeg(deg(a), 0)}, com ${style('Papel').width} px de grossura e pontas retas.`) + '</figure>');
}

// 7. As três poses, lado a lado: o repouso como se desenha, com as âncoras, e
// as poses a meio e na boca com a rotação de cada camada. O tracejado é a
// direção da camada antes da sua rotação (o desenho, ou a herdada do pai); o
// arco vai dela à direção final.
function threePoses(R, scene, poses, cycle) {
  const rest = poseAt(R, scene, poses.rest), mid = poseAt(R, scene, poses.mid), mouth = poseAt(R, scene, poses.mouth);
  const head = headOf(R, scene, poses.rest), bg = R.rgb(scene.bg);
  const crop = cropAround([rest, mid, mouth].flatMap((q) => [q.S, q.E, q.H, q.f, q.p])
    .concat([[head.c[0] - head.r, head.c[1] - head.r]]), { l: 14, r: 34, t: 14, b: 44 });
  const stroke = `stroke="${ACCENT}" stroke-width="2.5"`;
  const dashed = `stroke="${ACCENT}" stroke-width="1.5" stroke-dasharray="4 4"`;
  const pivot = (c) => circle(c, 6, `fill="none" stroke="${ACCENT}" stroke-width="2.5"`);
  // O fim do arco fica a menos de meia volta do início, para ir pelo lado curto.
  const turn = (from, to) => ({ from, to: from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) });
  const joints = (q) => {
    const a0 = angleOf(rest.S, rest.E), a = angleOf(q.S, q.E);
    const e0 = angleOf(rest.E, rest.H) + (a - a0), e = angleOf(q.E, q.H);
    const c0 = angleOf(rest.f, rest.p) + (e - angleOf(rest.E, rest.H)), c = angleOf(q.f, q.p);
    return [{ at: q.S, r: 46, ...turn(a0, a) }, { at: q.E, r: 40, ...turn(e0, e) }, { at: q.H, r: 36, ...turn(c0, c) }];
  };
  const handPath = (q) => {
    const pts = [];
    for (let f = Math.round(cycle.raise * scene.fps); f <= Math.round(q.t * scene.fps); f++) pts.push(poseAt(R, scene, f / scene.fps).H);
    return pts.length > 1 ? poly(pts, `stroke="${ACCENT}" stroke-width="2" stroke-dasharray="0.1 6" stroke-linecap="round" opacity="0.8"`) : '';
  };
  const figure = (q) => {
    const arcs = (q === rest ? [] : joints(q))
      .map((j) => poly([j.at, toward(j.at, j.from, j.r + 22)], dashed) + arc(j.at, j.r, j.from, j.to, stroke)).join('');
    return panel(crop, bg, drawLayers(R, scene, ['Braço esquerdo', 'Corpo', 'Braço direito', 'Cigarro'], q.t) +
      handPath(q) + poly([q.S, q.E, q.H], `stroke="${ACCENT}" stroke-width="2"`) + pivot(q.S) + pivot(q.E) + pivot(q.H) + arcs);
  };
  const list = (q) => { const r = rotations(rest, q); return `Braço ${fmtDeg(r.braco)} · Antebraço ${fmtDeg(r.antebraco)} · Mão ${fmtDeg(r.mao)}`; };
  return page(`<div class="row">
    <figure>${figure(rest)}${caption(`Repouso · 0 a ${fmtSec(cycle.raise)}`, 'Desenha-se assim, com as rotações a 0°. Âncoras no ombro, no cotovelo e no centro da mão.')}</figure>
    <figure>${figure(mid)}${caption(`A meio · ${fmtSec(poses.mid)}`, list(mid))}</figure>
    <figure>${figure(mouth)}${caption(`Na boca · ${fmtSec(cycle.reach).replace(' s', '')} a ${fmtSec(cycle.leave)}`, list(mouth))}</figure>
  </div>
  <div class="legend"><span>${lineKey(ACCENT, 'dashed')}direção antes da rotação da camada; o arco vai dela à direção final</span>
    <span>○ âncora</span><span>· · · caminho da mão</span></div>`);
}

// 8. A timeline do ciclo: os keyframes de cada propriedade, com o tipo de
// interpolação, os valores das rotações e os tempos da brasa e da baforada.
function timeline(R, scene, poses, cycle) {
  const L = cycle.length, bg = R.rgb(scene.bg), X0 = 200, K = 125, x = (t) => X0 + K * t, W = x(L) + 28;
  const rest = poseAt(R, scene, poses.rest);
  const rot = { rest: rotations(rest, rest), mid: rotations(rest, poseAt(R, scene, poses.mid)), mouth: rotations(rest, poseAt(R, scene, poses.mouth)) };
  const down = cycle.leave + (poses.mid - cycle.raise); // a pose a meio, na descida
  const armKeys = [[0, 'rest', 'ease'], [cycle.raise, 'rest', 'ease'], [poses.mid, 'mid', 'auto'], [cycle.reach, 'mouth', 'ease'],
    [cycle.leave, 'mouth', 'ease'], [down, 'mid', 'auto'], [cycle.rest, 'rest', 'ease'], [L, 'rest', 'ease']];
  // Brasa e brilho: quando o brilho começa a subir, fica no máximo, começa a descer e se apaga.
  const cig = findLayer(scene, 'Cigarro'), glow = opacityOf(cig, ['Brilho']);
  const top = valueAt(R, glow, (cycle.reach + cycle.leave) / 2);
  const on0 = firstTime(R, glow, cycle.raise, L, moves), on1 = firstTime(R, glow, on0, L, (v) => top - v <= 1e-9);
  const off0 = firstTime(R, glow, on1, L, (v) => top - v > 1e-9), off1 = firstTime(R, glow, off0, L, stops);
  const emberColor = strokeOf(itemsAt(cig, ['Brasa'])).prop;
  const ember = (t) => R.rgb(valueAt(R, emberColor, t));
  const emberKeys = [[on0, ember(cycle.raise)], [on1, ember(on1)], [off0, ember(on1)], [off1, ember(cycle.raise)]];
  // Baforada: o início de cada círculo, arredondado a frames, e a duração que
  // os deixa acabar antes do fim do ciclo.
  const puff = findLayer(scene, 'Fumo da boca');
  const puffs = puff.sub['ADBE Root Vectors Group'].items.filter((i) => i.mn === 'ADBE Vector Group').length;
  const first = firstTime(R, opacityOf(puff, ['Baforada 1']), cycle.leave, L, moves);
  const second = firstTime(R, opacityOf(puff, ['Baforada 2']), first, L, moves);
  const gap = Math.round((second - first) * scene.fps) / scene.fps, last = first + (puffs - 1) * gap, life = L - 1 / scene.fps - last;

  const rows = [['Braço', 'Rotation'], ['Antebraço', 'Rotation'], ['Mão', 'Rotation'], ['Brasa', 'Stroke Color'],
    ['Brilho', 'Size e Opacity'], ['Fumo', 'Producer Position'], ['Baforada', `${puffs} círculos`]];
  const Y0 = 78, DY = 38, y = (i) => Y0 + i * DY, bottom = y(rows.length - 1) + 26;
  const icon = (t, yy, type, fill = INK) => {
    const cx = x(t);
    if (type === 'ease') return `<path d="M${n(cx - 6)} ${yy - 6}L${n(cx + 6)} ${yy - 6}L${n(cx - 6)} ${yy + 6}L${n(cx + 6)} ${yy + 6}Z" fill="${fill}" stroke="${PAGE}" stroke-width="1"/>`;
    if (type === 'auto') return circle([cx, yy], 5.5, `fill="${fill}" stroke="${PAGE}" stroke-width="1"`);
    return `<path d="M${n(cx)} ${yy - 6.5}L${n(cx + 6.5)} ${yy}L${n(cx)} ${yy + 6.5}L${n(cx - 6.5)} ${yy}Z" fill="${fill}" stroke="${PAGE}" stroke-width="1"/>`;
  };
  const phases = [[0, cycle.raise, 'parado'], [cycle.raise, cycle.reach, 'leva à boca'], [cycle.reach, cycle.leave, 'fuma'],
    [cycle.leave, cycle.rest, 'afasta'], [cycle.rest, L, 'parado']];
  let svg = phases.map(([a, b, name], i) =>
    `<rect x="${n(x(a))}" y="22" width="${n(x(b) - x(a))}" height="26" fill="${i % 2 ? '#ffffff14' : '#ffffff0a'}"/>` +
    label([(x(a) + x(b)) / 2, 35], name, { anchor: 'middle', color: MUTED, size: 12, weight: 500 })).join('');
  for (let s = 0; s <= L; s++) { // as linhas dos segundos começam por baixo das fases
    svg += poly([[x(s), 52], [x(s), bottom]], `stroke="${GRID}" stroke-width="1"`) +
      label([x(s), bottom + 14], fmtSec(s), { anchor: 'middle', color: MUTED, size: 12, weight: 500 });
  }
  rows.forEach(([layer, prop], i) => {
    svg += `<text x="16" y="${y(i)}" dominant-baseline="middle" font-size="13"><tspan fill="${INK}" font-weight="600">${layer}</tspan>` +
      `<tspan fill="${MUTED}"> · ${prop}</tspan></text>` + poly([[x(0), y(i)], [x(L), y(i)]], `stroke="${GRID}" stroke-width="1.5"`);
  });
  ['braco', 'antebraco', 'mao'].forEach((k, i) => armKeys.forEach(([t, pose, type]) => {
    svg += icon(t, y(i), type) + label([x(t), y(i) - 15], fmtDeg(rot[pose][k]), { anchor: 'middle', color: MUTED, size: 11, weight: 500, halo: bg });
  }));
  emberKeys.forEach(([t, color]) => { svg += icon(t, y(3), 'linear', color); });
  [on0, on1, off0, off1].forEach((t) => { svg += icon(t, y(4), 'linear'); });
  armKeys.forEach(([t, , type]) => { svg += icon(t, y(5), type); });
  for (let k = 0; k < puffs; k++) {
    const t0 = first + k * gap, yy = y(6) - 9 + k * 3;
    svg += poly([[x(t0), yy], [x(t0 + life), yy]], `stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity="0.75"`);
  }
  const legendIcon = (type, fill = INK) => `<svg width="16" height="16" viewBox="${X0 - 8} 0 16 16" style="display:inline;vertical-align:-3px;margin-right:6px">${icon(0, 8, type, fill)}</svg>`;
  return page(`<figure>${panel([0, 0, W, bottom + 30], bg, svg)}
    <div class="legend"><span>${legendIcon('ease')}Easy Ease</span><span>${legendIcon('auto')}Auto Bezier</span>
      <span>${legendIcon('linear')}Linear, por omissão</span><span>${lineKey(INK)}baforada: um círculo por linha, ${Math.round(gap * scene.fps)} frames entre cada um</span></div>` +
    caption(`O ciclo de ${fmtSec(L)} na timeline`, `Os valores são as rotações da secção 3.5. A brasa acende entre ${fmtTenth(on0)} e ${fmtTenth(on1)} e apaga entre ${fmtTenth(off0)} e ${fmtTenth(off1)}.`) + '</figure>');
}

// 9. A curva de aceleração: a do script e a do Easy Ease, com 33 % (por
// omissão) e com 67 % de Influence, em posição e em velocidade.
function easing(R, scene, cycle) {
  const N = 240;
  const script = Array.from({ length: N + 1 }, (_, i) => {
    const x = i / N;
    return [x, x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2, x < 0.5 ? 12 * x ** 2 : 12 * (1 - x) ** 2];
  });
  // Easy Ease: velocidade 0 nos dois keyframes, com as asas a Influence% do intervalo.
  const ease = (I) => Array.from({ length: N + 1 }, (_, i) => {
    const s = i / N, m = 1 - s;
    const x = 3 * m * m * s * I + 3 * m * s * s * (1 - I) + s ** 3, y = 3 * m * s * s + s ** 3;
    const dx = 3 * m * m * I + 6 * m * s * (1 - 2 * I) + 3 * s * s * I, dy = 6 * m * s;
    return [x, y, dy / dx];
  });
  const series = [
    { name: 'Script', pts: script, color: SERIES[0] },
    { name: 'Easy Ease com Influence de 67 %', pts: ease(2 / 3), color: SERIES[1] },
    { name: 'Easy Ease por omissão (33 %)', pts: ease(1 / 3), color: SERIES[2] },
  ];
  const PW = 330, PH = 180, ML = 74, MT = 34, MB = 44, MR = 18, W = ML + PW + MR, H = MT + PH + MB, bg = R.rgb(scene.bg);
  const chart = (key, title, yMax, ticks, notes) => {
    const X = (v) => ML + v * PW, Y = (v) => MT + PH - (v / yMax) * PH;
    let svg = label([ML, 16], title, { size: 13 });
    ticks.forEach(([v, text]) => {
      svg += poly([[X(0), Y(v)], [X(1), Y(v)]], `stroke="${GRID}" stroke-width="1"`) +
        label([ML - 10, Y(v)], text, { anchor: 'end', color: MUTED, size: 11, weight: 500 });
    });
    [[0, cycle.raise], [0.5, (cycle.raise + cycle.reach) / 2], [1, cycle.reach]].forEach(([v, t]) => {
      svg += label([X(v), MT + PH + 16], fmtSec(t), { anchor: 'middle', color: MUTED, size: 11, weight: 500 });
    });
    svg += series.slice().reverse().map((s) => poly(s.pts.map((p) => [X(p[0]), Y(p[key])]),
      `stroke="${s.color}" stroke-width="2" stroke-linejoin="round"`)).join('');
    return panel([0, 0, W, H], bg, svg + notes(X, Y));
  };
  const position = chart(1, 'Posição', 1, [[0, 'repouso'], [0.5, 'a meio'], [1, 'na boca']], () => '');
  const speed = chart(2, 'Velocidade', 3, [[0, '0'], [1, '1×'], [2, '2×'], [3, '3×']], (X, Y) =>
    label([X(0.5), Y(3) - 12], '3×: script e 67 %', { anchor: 'middle', size: 11, weight: 500, halo: bg }) +
    label([X(0.5), Y(1.5) + 14], '1,5×: 33 %', { anchor: 'middle', size: 11, weight: 500, halo: bg }));
  return page(`<figure><div class="legend" style="margin: 0 0 10px">${series.map((s) => `<span>${lineKey(s.color)}<span style="color:${INK}">${s.name}</span></span>`).join('')}</div>
    <div class="row">${position}${speed}</div>` +
    caption(`Um movimento, de ${fmtSec(cycle.raise)} a ${fmtSec(cycle.reach)}`, 'A velocidade em múltiplos da média. Com Influence de 67 %, o Easy Ease chega à velocidade máxima do script, 3 vezes a média; por omissão, fica-se pela metade.') + '</figure>');
}

// 10. O fumo e a baforada: o caminho que o emissor faz atrás da ponta do
// cigarro, e o leque de círculos que sai dos lábios.
function smokeAndPuff(R, scene, poses, cycle) {
  const cig = findLayer(scene, 'Cigarro'), puff = findLayer(scene, 'Fumo da boca'), bg = R.rgb(scene.bg);
  const tip = (t) => pathPoints(R, cig, ['Papel'], t)[1];
  const trail = [];
  for (let f = Math.round(cycle.raise * scene.fps); f <= Math.round(cycle.reach * scene.fps); f++) trail.push(tip(f / scene.fps));
  const keys = [poses.rest, poses.mid, poses.mouth].map(tip);
  // Cada círculo da baforada: onde nasce (os lábios) e onde acaba.
  const groups = puff.sub['ADBE Root Vectors Group'].items.filter((i) => i.mn === 'ADBE Vector Group').map((g) => g.name);
  const circles = groups.map((g) => {
    const start = firstTime(R, opacityOf(puff, [g]), cycle.leave, cycle.length, moves);
    const end = firstTime(R, opacityOf(puff, [g]), start + 0.3, start + cycle.length, stops);
    return { start, from: ellipseAt(R, puff, [g], start).c, to: ellipseAt(R, puff, [g], end - 0.001).c };
  });
  const lips = circles[0].from, head = headOf(R, scene, poses.rest);
  const crop = cropAround([...trail, ...circles.map((c) => c.to), [head.c[0] - head.r, head.c[1] - head.r], tip(poses.rest),
    [keys[2][0], keys[2][1] - 180]], { l: 30, r: 80, t: 16, b: 70 });
  const all = ['Braço esquerdo', 'Corpo', 'Braço direito', 'Cigarro'];
  const tSmoke = cycle.reach + 0.4, tPuff = circles[0].start + 0.6;
  const left = drawLayers(R, scene, [...all, 'Fumo do cigarro'], tSmoke, 'fumo') +
    poly(trail, `stroke="${ACCENT}" stroke-width="2.5" stroke-dasharray="0.1 6" stroke-linecap="round"`) +
    keys.map((p) => circle(p, 5, `fill="${ACCENT}" stroke="${bg}" stroke-width="2"`) + label([p[0] + 12, p[1] + 2], fmtXY(p), { size: 12, halo: bg })).join('');
  // O círculo do meio, a cheio, com o ponto onde acaba: é o que o manual dá.
  const middle = circles[Math.floor(circles.length / 2)];
  const right = drawLayers(R, scene, [...all, 'Fumo da boca'], tPuff, 'baforada') +
    circles.map((c) => (c === middle ? poly([c.from, c.to], `stroke="${ACCENT}" stroke-width="2"`)
      : poly([c.from, c.to], `stroke="${ACCENT}" stroke-width="1.5" stroke-dasharray="4 4"`)) + circle(c.to, 3.5, `fill="${ACCENT}"`)).join('') +
    circle(lips, 5, `fill="${ACCENT}" stroke="${bg}" stroke-width="2"`) +
    label([middle.to[0] + 14, middle.to[1]], fmtXY(middle.to), { size: 12, halo: bg }) +
    label([lips[0] + 14, lips[1] + 18], `lábios, ${fmtXY(lips)}`, { size: 12, halo: bg });
  return page(`<div class="row">
    <figure>${panel(crop, bg, left)}${caption('Fumo do cigarro', `A Producer Position segue a ponta: em repouso, a meio e na boca. Imagem aos ${fmtSec(tSmoke)}.`)}</figure>
    <figure>${panel(crop, bg, right)}${caption('Baforada', `${circles.length} círculos em leque a partir dos lábios; o do meio acaba em (${fmtXY(middle.to)}). Imagem aos ${fmtSec(tPuff)}.`)}</figure>
  </div>`);
}

// -------------------------------------------------------------- principal

async function main() {
  const view = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', VIEW, 'view.json'), 'utf8'));
  const { comp, report } = validate(fs.readFileSync(path.join(ROOT, 'src', VIEW, view.script), 'utf8'));
  const scene = sceneOf(comp), R = loadRenderer(), cycle = report.rig.cycle;
  // Os instantes das capturas do manual: parado, a meio do caminho, a fumar.
  const poses = { rest: view.poses[0], mid: view.poses[1], mouth: view.poses[2] };
  const figures = [
    ['tracing.png', () => tracing(R, scene, view)],
    ['rest-pose.png', () => restPose(R, scene, poses)],
    ['body-groups.png', () => bodyGroups(R, scene, poses)],
    ['fk-chain.png', () => fkChain(R, scene, poses)],
    ['white-copies.png', () => whiteCopies(R, scene, poses)],
    ['cigarette.png', () => cigaretteParts(R, scene, poses)],
    ['three-poses.png', () => threePoses(R, scene, poses, cycle)],
    ['timeline.png', () => timeline(R, scene, poses, cycle)],
    ['easing.png', () => easing(R, scene, cycle)],
    ['smoke-and-puff.png', () => smokeAndPuff(R, scene, poses, cycle)],
  ];

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = await puppeteer.launch({ executablePath: findChrome(), headless: true });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1600, height: 1200, deviceScaleFactor: SCALE });
    for (const [file, build] of figures) {
      await page.setContent(build(), { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      const out = path.join(OUT_DIR, file);
      await (await page.$('#fig')).screenshot({ path: out });
      console.log(`✔ ${path.relative(ROOT, out)}`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(`✘ ${err.message}`);
  process.exit(1);
});
