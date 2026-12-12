// render.js — desenha no browser uma cena exportada pelo ae-sim (as camadas de
// shape layers que um script cria no After Effects, com os valores e as
// expressões) como SVG. Partilhado pela pré-visualização de cada vista e pela
// visualização das quatro: o build embute-o nas páginas, que funcionam sem
// internet. O figures.js corre-o em Node, para as figuras do manual.

function createPath(points, inTangents, outTangents, isClosed) {
  return { vertices: points, closed: isClosed === undefined ? true : isClosed };
}
function evaluate(expression, time) { return eval(expression); }
function valueOf(prop, t) { return prop ? (prop.expression ? evaluate(prop.expression, t) : prop.value) : undefined; }
function rgb(c) { return 'rgb(' + c.slice(0, 3).map((x) => Math.round(x * 255)).join(',') + ')'; }

function pathData(item, t) {
  const s = item.sub;
  if (item.mn === 'ADBE Vector Shape - Group') {
    const p = valueOf(s['ADBE Vector Shape'], t);
    return 'M' + p.vertices.map((v) => v[0] + ' ' + v[1]).join('L') + (p.closed ? 'Z' : '');
  }
  if (item.mn === 'ADBE Vector Shape - Rect') {
    const [w, h] = valueOf(s['ADBE Vector Rect Size'], t);
    const [cx, cy] = valueOf(s['ADBE Vector Rect Position'], t) || [0, 0];
    const r = Math.min(valueOf(s['ADBE Vector Rect Roundness'], t) || 0, w / 2, h / 2), x = cx - w / 2, y = cy - h / 2;
    return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}` +
           `H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
  }
  if (item.mn === 'ADBE Vector Shape - Ellipse') {
    const [w, h] = valueOf(s['ADBE Vector Ellipse Size'], t);
    const [cx, cy] = valueOf(s['ADBE Vector Ellipse Position'], t) || [0, 0];
    return `M${cx - w / 2} ${cy}A${w / 2} ${h / 2} 0 1 0 ${cx + w / 2} ${cy}A${w / 2} ${h / 2} 0 1 0 ${cx - w / 2} ${cy}Z`;
  }
  return '';
}

const CAPS = { 1: 'butt', 2: 'round', 3: 'square' }, JOINS = { 1: 'miter', 2: 'round', 3: 'bevel' };

// Regras dos shape layers: o que está mais acima na lista fica à frente, e um
// traço ou preenchimento pinta os caminhos que estão acima dele no mesmo grupo.
function renderItems(items, t) {
  let out = '';
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i], s = item.sub;
    if (item.mn === 'ADBE Vector Group') {
      const tr = s['ADBE Vector Transform Group'];
      const opacity = tr ? valueOf(tr.sub['ADBE Vector Group Opacity'], t) : undefined;
      out += '<g' + (opacity !== undefined ? ` opacity="${opacity / 100}"` : '') + '>' + renderItems(s['ADBE Vectors Group'].items, t) + '</g>';
    } else if (item.mn === 'ADBE Vector Graphic - Fill' || item.mn === 'ADBE Vector Graphic - Stroke') {
      const d = items.slice(0, i).map((x) => pathData(x, t)).join('');
      if (!d) continue;
      if (item.mn === 'ADBE Vector Graphic - Fill') {
        out += `<path d="${d}" fill="${rgb(valueOf(s['ADBE Vector Fill Color'], t))}"/>`;
      } else {
        out += `<path d="${d}" fill="none" stroke="${rgb(valueOf(s['ADBE Vector Stroke Color'], t))}" stroke-width="${valueOf(s['ADBE Vector Stroke Width'], t)}"` +
               ` stroke-linecap="${CAPS[valueOf(s['ADBE Vector Stroke Line Cap'], t) || 1]}" stroke-linejoin="${JOINS[valueOf(s['ADBE Vector Stroke Line Join'], t) || 1]}"/>`;
      }
    }
  }
  return out;
}

// O conteúdo SVG de uma cena no instante t. `prefix` distingue os ids dos
// filtros quando há várias cenas na mesma página.
function renderScene(scene, t, prefix) {
  let out = `<rect x="${-scene.w}" y="${-scene.h}" width="${3 * scene.w}" height="${3 * scene.h}" fill="${rgb(scene.bg)}"/>`;
  scene.layers.slice().reverse().forEach((layer, i) => {
    const effects = layer.sub['ADBE Effect Parade'];
    const blur = effects && effects.items.find((e) => e.mn === 'ADBE Gaussian Blur 2');
    let filter = '';
    if (blur) {
      // O Blurriness do AE fica perto do dobro do desvio-padrão do SVG.
      const id = `${prefix}-blur-${i}`;
      out += `<filter id="${id}" filterUnits="userSpaceOnUse" x="${-scene.w}" y="${-scene.h}" width="${2 * scene.w}" height="${2 * scene.h}">` +
             `<feGaussianBlur stdDeviation="${valueOf(blur.sub['ADBE Gaussian Blur 2-0001'], t) / 2}"/></filter>`;
      filter = ` filter="url(#${id})"`;
    }
    out += `<g transform="translate(${layer.position[0]} ${layer.position[1]})"${filter}>` +
           renderItems(layer.sub['ADBE Root Vectors Group'].items, t) + '</g>';
  });
  return out;
}
