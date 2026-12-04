// Practical wiring diagrams for the hardware experiments.
//
// A diagram is plain data: parts (supply, switch, variac, meters, wattmeter, transformer)
// placed on a canvas, and wires between named terminals ("W.M", "X.a1"). The viewer draws
// it and offers three ways to learn it:
//   Diagram         - the full connection; tap a wire or a terminal to trace that node
//   Step by step    - the wires appear one at a time, in the order you would connect them
//   Wire it yourself- only the equipment is shown; join terminals and press Check
// The check compares electrical nodes, not drawn lines, so any wiring that joins the same
// terminals the same way is accepted.
import { el, svg } from '../shared/site.js';

const Y1 = 150, Y2 = 430;        // phase-side and return-side rows
const KIND = {
  series: { name: 'series current path', cls: 'w-series' },
  return: { name: 'return path', cls: 'w-return' },
  volt: { name: 'voltage connection', cls: 'w-volt' },
  link: { name: 'link / short', cls: 'w-link' },
  field: { name: 'field circuit', cls: 'w-field' },
};

// ------------------------------------------------------------------ part drawings
const txt = (x, y, s, cls = 'hw-t', anchor = 'middle') => { const t = svg('text', { x, y, class: cls, 'text-anchor': anchor }); t.textContent = s; return t; };
const line = (pts, cls) => svg('polyline', { points: pts.map(p => p.join(',')).join(' '), class: cls, fill: 'none' });
// a coil drawn as bumps along a vertical (or horizontal) run
function coil(x, y0, y1, n, side = 1) {
  const h = (y1 - y0) / n; let d = `M${x},${y0}`;
  for (let i = 0; i < n; i++) d += ` a${h / 2},${h / 2} 0 0 ${side > 0 ? 1 : 0} 0,${h}`;
  return svg('path', { d, class: 'hw-coil', fill: 'none' });
}
function hcoil(x0, x1, y, n) {
  const w = (x1 - x0) / n; let d = `M${x0},${y}`;
  for (let i = 0; i < n; i++) d += ` a${w / 2},${w / 2} 0 0 1 ${w},0`;
  return svg('path', { d, class: 'hw-coil', fill: 'none' });
}
const T = (x, y, label, lx, ly, anchor = 'start', full = label) => ({ x, y, label, lx, ly, anchor, full });

const PARTS = {
  supply(p) {
    const { x } = p, g = svg('g');
    g.append(svg('rect', { x, y: Y1 - 40, width: 80, height: Y2 - Y1 + 80, class: 'hw-box' }));
    const my = (Y1 + Y2) / 2;
    if (p.dc) {
      // battery-style DC symbol: long plate positive, short plate negative
      g.append(line([[x + 40, Y1 + 20], [x + 40, my - 8]], 'hw-lead'), line([[x + 40, my + 8], [x + 40, Y2 - 20]], 'hw-lead'));
      g.append(line([[x + 22, my - 8], [x + 58, my - 8]], 'hw-sym'), line([[x + 31, my + 8], [x + 49, my + 8]], 'hw-sym hw-sym--thick'));
      g.append(line([[x + 40, Y1 + 20], [x + 40, Y1], [x + 80, Y1]], 'hw-lead'), line([[x + 40, Y2 - 20], [x + 40, Y2], [x + 80, Y2]], 'hw-lead'));
    } else {
      g.append(svg('circle', { cx: x + 40, cy: my, r: 22, class: 'hw-sym' }));
      g.append(svg('path', { d: `M${x + 26},${my} q7,-14 14,0 t14,0`, class: 'hw-sym', fill: 'none' }));
    }
    g.append(line([[x + 80, Y1], [x + 92, Y1]], 'hw-lead'), line([[x + 80, Y2], [x + 92, Y2]], 'hw-lead'));
    return { g, name: p.name || 'Supply', title: [p.label || '1-φ AC supply', p.sub || '230 V, 50 Hz'], tx: x + 40, ty: Y1 - 58,
      terms: p.dc
        ? { L: T(x + 92, Y1, '+', -16, -12, 'end', '+'), N: T(x + 92, Y2, '−', -16, 24, 'end', '−') }
        : { L: T(x + 92, Y1, 'L', -16, -12, 'end'), N: T(x + 92, Y2, 'N', -16, 24, 'end') } };
  },
  dpst(p) {
    const { x } = p, g = svg('g');
    g.append(svg('rect', { x, y: Y1 - 40, width: 110, height: Y2 - Y1 + 80, class: 'hw-box hw-box--dash' }));
    for (const y of [Y1, Y2]) {
      g.append(line([[x, y], [x + 16, y]], 'hw-lead'));
      g.append(svg('rect', { x: x + 16, y: y - 6, width: 28, height: 12, class: 'hw-fuse' }));
      g.append(line([[x + 44, y], [x + 60, y]], 'hw-lead'));
      g.append(svg('circle', { cx: x + 62, cy: y, r: 2.6, class: 'hw-dot' }), svg('circle', { cx: x + 92, cy: y, r: 2.6, class: 'hw-dot' }));
      g.append(line([[x + 62, y], [x + 90, y - 15]], 'hw-lead'));
      g.append(line([[x + 92, y], [x + 110, y]], 'hw-lead'));
    }
    g.append(line([[x + 78, Y1 - 8], [x + 78, Y2 - 8]], 'hw-mech'));
    g.append(txt(x + 30, Y1 + 24, 'fuse', 'hw-t hw-t--s'));
    return { g, name: 'Switch', title: ['DPST switch', 'with fuses'], tx: x + 55, ty: Y1 - 58,
      terms: { inL: T(x, Y1, 'in', 4, -14, 'start', 'in L'), inN: T(x, Y2, 'in', 4, 26, 'start', 'in N'), outL: T(x + 110, Y1, 'out', -4, -14, 'end', 'out L'), outN: T(x + 110, Y2, 'out', -4, 26, 'end', 'out N') } };
  },
  variac(p) {
    const { x } = p, g = svg('g'), cx = x + 50, mid = (Y1 + Y2) / 2;
    g.append(svg('rect', { x, y: Y1 - 40, width: 140, height: Y2 - Y1 + 80, class: 'hw-box' }));
    g.append(line([[x, Y1], [cx, Y1], [cx, Y1 + 50]], 'hw-lead'));
    g.append(coil(cx, Y1 + 50, Y2 - 50, 9, 1));
    g.append(line([[x, Y2], [cx, Y2], [cx, Y2 - 50]], 'hw-lead'));
    g.append(line([[cx, Y2], [x + 140, Y2]], 'hw-lead'));
    g.append(line([[x + 140, Y1], [x + 100, Y1], [x + 100, mid - 20], [cx + 18, mid - 20]], 'hw-lead'));
    g.append(svg('path', { d: `M${cx + 14},${mid - 20} l9,-5 v10 z`, class: 'hw-arrow' }));
    g.append(txt(x + 104, mid + 30, '0–270 V', 'hw-t hw-t--s', 'start'));
    return { g, name: 'Variac', title: ['Variac', '1-φ auto-transformer'], tx: x + 70, ty: Y1 - 58,
      terms: { inL: T(x, Y1, 'in L', 4, -14), inN: T(x, Y2, 'in N', 4, 26), outL: T(x + 140, Y1, 'out', -4, -14, 'end', 'output'), outN: T(x + 140, Y2, 'com', -4, 26, 'end', 'common') } };
  },
  meter(p) {
    const { cx, cy, letter, v } = p, g = svg('g');
    const a = v ? [[cx, cy - 40], [cx, cy + 40]] : [[cx - 40, cy], [cx + 40, cy]];
    g.append(line([a[0], a[1]], 'hw-lead'));
    g.append(svg('circle', { cx, cy, r: 24, class: 'hw-meter' }));
    g.append(txt(cx, cy + 7, letter, 'hw-t hw-t--meter'));
    const names = { A: 'Ammeter', V: 'Voltmeter' };
    const name = p.name || names[letter[0]];
    const terms = v
      ? { p: T(cx, cy - 40, '+', 12, 4), n: T(cx, cy + 40, '−', 12, 4) }
      : { p: T(cx - 40, cy, '+', -6, -12, 'end'), n: T(cx + 40, cy, '−', 6, -12) };
    return { g, name, title: [name, p.range || ''], tx: v ? cx - 34 : cx, ty: v ? cy - 4 : cy - 46, tanchor: v ? 'end' : 'middle', terms };
  },
  wattmeter(p) {
    const { x } = p, y = Y1 - 30, g = svg('g');
    g.append(svg('rect', { x, y, width: 160, height: 130, class: 'hw-box hw-box--meter' }));
    g.append(line([[x - 12, Y1], [x + 40, Y1]], 'hw-lead'));
    g.append(hcoil(x + 40, x + 120, Y1, 4));
    g.append(line([[x + 120, Y1], [x + 172, Y1]], 'hw-lead hw-lead--cc'));
    g.append(line([[x - 12, Y1], [x + 40, Y1]], 'hw-lead hw-lead--cc'));
    g.append(line([[x + 40, y + 142], [x + 40, y + 98], [x + 52, y + 98]], 'hw-lead'));
    g.append(hcoil(x + 52, x + 108, y + 98, 4));
    g.append(line([[x + 108, y + 98], [x + 120, y + 98], [x + 120, y + 142]], 'hw-lead'));
    g.append(txt(x + 80, Y1 + 30, 'CC', 'hw-t hw-t--s'), txt(x + 80, y + 124, 'PC', 'hw-t hw-t--s'));
    return { g, name: 'Wattmeter', title: ['Wattmeter', p.range || ''], tx: x + 80, ty: Y1 - 58,
      terms: { M: T(x - 12, Y1, 'M', -4, -14, 'end'), L: T(x + 172, Y1, 'L', 4, -14), C: T(x + 40, y + 142, 'C', -10, 6, 'end'), V: T(x + 120, y + 142, 'V', 10, 6) } };
  },
  transformer(p) {
    const { x, left, right } = p, g = svg('g');
    g.append(svg('rect', { x: x + 12, y: Y1 - 40, width: 176, height: Y2 - Y1 + 80, class: 'hw-box' }));
    const lc = x + 60, rc = x + 140;
    const side = (px, cx, info, dir) => {
      g.append(line([[px, Y1], [cx, Y1], [cx, Y1 + 50]], 'hw-lead'));
      g.append(coil(cx, Y1 + 50, Y2 - 50, info.hv ? 10 : 6, dir));
      g.append(line([[cx, Y2 - 50], [cx, Y2], [px, Y2]], 'hw-lead'));
    };
    side(x, lc, left, 1); side(x + 200, rc, right, -1);
    g.append(line([[x + 95, Y1 + 40], [x + 95, Y2 - 40]], 'hw-core'), line([[x + 105, Y1 + 40], [x + 105, Y2 - 40]], 'hw-core'));
    g.append(txt(lc - 18, (Y1 + Y2) / 2 + 4, left.hv ? 'HV' : 'LV', 'hw-t hw-t--side', 'end'));
    g.append(txt(rc + 18, (Y1 + Y2) / 2 + 4, right.hv ? 'HV' : 'LV', 'hw-t hw-t--side', 'start'));
    g.append(txt(lc - 18, (Y1 + Y2) / 2 + 22, left.v, 'hw-t hw-t--s', 'end'), txt(rc + 18, (Y1 + Y2) / 2 + 22, right.v, 'hw-t hw-t--s', 'start'));
    return { g, name: 'Transformer', title: ['Transformer', p.sub || ''], tx: x + 100, ty: Y1 - 58,
      terms: {
        [left.t[0]]: T(x, Y1, left.t[0], 10, -12), [left.t[1]]: T(x, Y2, left.t[1], 10, 24),
        [right.t[0]]: T(x + 200, Y1, right.t[0], -10, -12, 'end'), [right.t[1]]: T(x + 200, Y2, right.t[1], -10, 24, 'end'),
      } };
  },
  // 3-point starter: L (line), F (field), A (armature) along the bottom edge
  starter(p) {
    const { x } = p, y0 = Y1 - 112, g = svg('g');
    g.append(svg('rect', { x, y: y0, width: 160, height: 104, class: 'hw-box' }));
    const cx = x + 80, cy = y0 + 88;
    const studs = [];
    for (let i = 0; i < 6; i++) { const a = Math.PI * (0.95 - i * 0.14); studs.push([cx + 58 * Math.cos(a), cy - 58 * Math.sin(a)]); }
    let d = `M${studs[0][0]},${studs[0][1]}`;
    for (let i = 1; i < studs.length; i++) d += ` L${studs[i][0]},${studs[i][1]}`;
    g.append(svg('path', { d, class: 'hw-res' }));
    studs.forEach(([sx, sy]) => g.append(svg('circle', { cx: sx, cy: sy, r: 3, class: 'hw-dot' })));
    g.append(line([[cx, cy], [studs[0][0] + 4, studs[0][1] + 2]], 'hw-handle'));
    g.append(svg('circle', { cx, cy, r: 4, class: 'hw-dot' }));
    g.append(svg('rect', { x: x + 120, y: y0 + 14, width: 26, height: 14, class: 'hw-fuse' }));
    g.append(txt(x + 133, y0 + 42, 'NVC', 'hw-t hw-t--s'), txt(x + 24, y0 + 24, 'OLR', 'hw-t hw-t--s'));
    g.append(svg('rect', { x: x + 12, y: y0 + 30, width: 24, height: 12, class: 'hw-fuse' }));
    g.append(line([[x + 20, Y1], [x + 20, y0 + 42]], 'hw-lead'), line([[x + 24, y0 + 42], [cx, cy]], 'hw-lead hw-lead--int'));
    g.append(line([[x + 80, Y1], [x + 80, y0 + 104]], 'hw-lead'));
    g.append(line([[studs[5][0], studs[5][1]], [x + 133, y0 + 28]], 'hw-lead hw-lead--int'));
    g.append(line([[x + 140, Y1], [x + 140, y0 + 104]], 'hw-lead'), line([[studs[0][0], studs[0][1]], [studs[0][0], y0 + 96], [x + 140, y0 + 96], [x + 140, y0 + 104]], 'hw-lead hw-lead--int'));
    return { g, name: 'Starter', title: ['3-point starter', ''], tx: x + 80, ty: y0 - 10,
      terms: { L: T(x + 20, Y1, 'L', -8, 24, 'end'), F: T(x + 80, Y1, 'F', 10, 24), A: T(x + 140, Y1, 'A', 10, 24) } };
  },
  // variable resistor (rheostat); slider: true adds a third terminal for a potential divider
  rheostat(p) {
    const { x, y, w = 120 } = p, g = svg('g');
    const x0 = x + 18, x1 = x + w - 18, n = 8, st = (x1 - x0) / n;
    let d = `M${x},${y} H${x0}`;
    for (let i = 0; i < n; i++) d += ` l${st / 2},${i % 2 ? 9 : -9} l${st / 2},${i % 2 ? -9 : 9}`;
    d += ` H${x + w}`;
    g.append(svg('path', { d, class: 'hw-res' }));
    const terms = { a: T(x, y, '', -2, -12, 'end', 'end 1'), b: T(x + w, y, '', 2, -12, 'start', 'end 2') };
    if (p.slider) {
      const sx = x + w / 2;
      g.append(line([[sx, y - 40], [sx, y - 14]], 'hw-lead'));
      g.append(svg('path', { d: `M${sx - 5},${y - 20} l5,9 l5,-9 z`, class: 'hw-arrow' }));
      terms.s = T(sx, y - 40, 'slider', 10, -6, 'start', 'slider');
    } else {
      g.append(line([[x + 22, y + 18], [x + w - 22, y - 18]], 'hw-lead'));
      g.append(svg('path', { d: `M${x + w - 22},${y - 18} l-11,2 l6,7 z`, class: 'hw-arrow' }));
    }
    return { g, name: p.name || 'Rheostat', title: [p.label || 'Rheostat', p.sub || ''], tx: x + w / 2, ty: p.slider ? y + 34 : y - 46, terms };
  },
  // shunt (or series) field winding, drawn vertical between E1 (top) and E2 (bottom)
  field(p) {
    const { fx, y1, y2 } = p, g = svg('g');
    g.append(line([[fx, y1], [fx, y1 + 24]], 'hw-lead'), coil(fx, y1 + 24, y2 - 24, p.turns || 9, 1), line([[fx, y2 - 24], [fx, y2]], 'hw-lead'));
    const mid = (y1 + y2) / 2;
    g.append(txt(fx - 14, mid, p.label || 'Shunt field', 'hw-t hw-t--name', 'end'));
    return { g, name: p.name || 'Field', title: false, terms: { E1: T(fx, y1, p.t?.[0] || 'E1', 10, 4, 'start'), E2: T(fx, y2, p.t?.[1] || 'E2', 10, 4, 'start') } };
  },
  // armature: circle with two brushes; terminals on one side, shaft on the other
  armature(p) {
    const { cx, cy, side = 'left' } = p, g = svg('g'), sgn = side === 'left' ? -1 : 1, tx = cx + sgn * 70;
    g.append(svg('circle', { cx, cy, r: 34, class: 'hw-meter' }));
    g.append(txt(cx, cy + 8, p.letter || 'M', 'hw-t hw-t--machine'));
    g.append(svg('rect', { x: cx - 7, y: cy - 46, width: 14, height: 12, class: 'hw-brush' }), svg('rect', { x: cx - 7, y: cy + 34, width: 14, height: 12, class: 'hw-brush' }));
    g.append(line([[cx, cy - 46], [cx, cy - 50], [tx, cy - 50]], 'hw-lead'), line([[cx, cy + 46], [cx, cy + 50], [tx, cy + 50]], 'hw-lead'));
    if (p.shaft) {
      const x0 = cx - sgn * 34, x1 = p.shaft;
      g.append(line([[x0, cy - 5], [x1, cy - 5]], 'hw-shaft'), line([[x0, cy + 5], [x1, cy + 5]], 'hw-shaft'));
    }
    return { g, name: p.name || 'Armature', title: [p.label || 'Armature', p.sub || ''], tx: cx, ty: cy + 76,
      terms: { A1: T(tx, cy - 50, 'A1', sgn * 10, -8, sgn < 0 ? 'end' : 'start'), A2: T(tx, cy + 50, 'A2', sgn * 10, 18, sgn < 0 ? 'end' : 'start') } };
  },
  // a labelled box with no terminals: prime mover, tachometer
  box(p) {
    const { x, y, w, h } = p, g = svg('g');
    g.append(svg('rect', { x, y, width: w, height: h, class: 'hw-box hw-box--meter' }));
    g.append(txt(x + w / 2, y + h / 2 - 2, p.label, 'hw-t hw-t--name'));
    if (p.sub) g.append(txt(x + w / 2, y + h / 2 + 15, p.sub, 'hw-t hw-t--sub'));
    return { g, name: p.label, title: false, terms: {} };
  },
  // lamp load bank between the two rows, each lamp with its own switch
  load(p) {
    const { x } = p, g = svg('g');
    g.append(svg('rect', { x: x - 46, y: Y1 + 40, width: 92, height: Y2 - Y1 - 80, class: 'hw-box hw-box--dash' }));
    g.append(line([[x, Y1], [x, Y1 + 60]], 'hw-lead'), line([[x, Y2], [x, Y2 - 60]], 'hw-lead'));
    g.append(line([[x - 30, Y1 + 60], [x + 30, Y1 + 60]], 'hw-lead'), line([[x - 30, Y2 - 60], [x + 30, Y2 - 60]], 'hw-lead'));
    for (const lx of [x - 30, x, x + 30]) {
      g.append(line([[lx, Y1 + 60], [lx, Y1 + 100]], 'hw-lead'));
      g.append(svg('circle', { cx: lx, cy: Y1 + 112, r: 11, class: 'hw-sym' }));
      g.append(svg('path', { d: `M${lx - 8},${Y1 + 104} l16,16 M${lx + 8},${Y1 + 104} l-16,16`, class: 'hw-sym' }));
      g.append(line([[lx, Y1 + 123], [lx, Y1 + 160]], 'hw-lead'));
      g.append(line([[lx, Y1 + 160], [lx + 9, Y1 + 176]], 'hw-lead'), svg('circle', { cx: lx, cy: Y1 + 160, r: 2.4, class: 'hw-dot' }));
      g.append(line([[lx, Y1 + 182], [lx, Y2 - 60]], 'hw-lead'), svg('circle', { cx: lx, cy: Y1 + 182, r: 2.4, class: 'hw-dot' }));
    }
    return { g, name: 'Load', title: [p.label || 'Lamp load', p.sub || 'switch lamps on one by one'], tx: x, ty: Y2 + 34,
      terms: { t1: T(x, Y1, '+', 10, -10), t2: T(x, Y2, '−', 10, 22) } };
  },
};

// ------------------------------------------------------------------ nodes
function nets(wires) {
  const parent = new Map();
  const find = (a) => { if (!parent.has(a)) parent.set(a, a); let r = a; while (parent.get(r) !== r) r = parent.get(r); parent.set(a, r); return r; };
  for (const w of wires) parent.set(find(w.a), find(w.b));
  return find;
}

// ------------------------------------------------------------------ viewer
export function wiringViewer(d) {
  const root = el('div', { class: 'wv' });
  const parts = new Map();
  const termName = (id) => { const [pid, t] = id.split('.'); const pp = parts.get(pid); return `${pp.name} ${pp.terms[t].full}`; };
  const pos = (id) => { const [pid, t] = id.split('.'); const tt = parts.get(pid)?.terms[t]; if (!tt) throw new Error('No terminal ' + id); return tt; };

  // ---- controls
  const modeSeg = el('div', { class: 'seg', role: 'tablist', 'aria-label': 'Diagram mode' });
  const MODES = [['view', 'Diagram'], ['step', 'Step by step'], ['quiz', 'Wire it yourself']];
  const modeBtns = MODES.map(([m, label]) => el('button', { type: 'button', 'aria-pressed': 'false', onclick: () => setMode(m) }, label));
  modeSeg.append(...modeBtns);
  const labelBtn = el('button', { type: 'button', class: 'btn btn--sm wv-lbl', 'aria-pressed': 'true', onclick: () => { labels = !labels; paintLabels(); } }, 'Labels');
  const bar = el('div', { class: 'wv-bar' }, modeSeg, labelBtn);

  const s = svg('svg', { viewBox: `0 0 ${d.w} ${d.h}`, class: 'wv-svg', role: 'img', 'aria-label': d.title });
  const gBody = svg('g'), gWire = svg('g'), gUser = svg('g'), gPost = svg('g'), gLabel = svg('g', { class: 'wv-labels' });
  s.append(gBody, gWire, gUser, gPost, gLabel);
  const scroller = el('div', { class: 'wv-scroll' }, s);

  const status = el('div', { class: 'wv-status', role: 'status', 'aria-live': 'polite' });
  const actions = el('div', { class: 'wv-actions' });
  const legend = el('div', { class: 'wv-legend' }, ...Object.values(KIND).filter(k => d.wires.some(w => KIND[w.kind] === k)).map(k => el('span', { class: 'wv-key ' + k.cls }, el('i'), k.name)));
  const swipe = el('p', { class: 'wv-swipe' }, 'Swipe the diagram sideways, or turn your phone to see all of it.');
  root.append(bar, scroller, swipe, actions, status, legend);

  // ---- draw equipment
  for (const p of d.parts) {
    const r = PARTS[p.type](p);
    parts.set(p.id, r);
    gBody.append(r.g);
    if (p.title === false || r.title === false) continue;
    const [t1, t2] = r.title;
    const anchor = r.tanchor || 'middle';
    gLabel.append(txt(r.tx, r.ty, t1, 'hw-t hw-t--name', anchor));
    if (t2) gLabel.append(txt(r.tx, r.ty + 17, t2, 'hw-t hw-t--sub', anchor));
  }
  const postEls = new Map();
  for (const [pid, r] of parts) {
    for (const [t, tt] of Object.entries(r.terms)) {
      const id = `${pid}.${t}`;
      const g = svg('g', { class: 'wv-post', 'data-term': id });
      g.append(svg('circle', { cx: tt.x, cy: tt.y, r: 18, class: 'wv-hit' }));
      g.append(svg('circle', { cx: tt.x, cy: tt.y, r: 7, class: 'hw-post' }));
      g.append(svg('circle', { cx: tt.x, cy: tt.y, r: 2.4, class: 'hw-post-c' }));
      gPost.append(g);
      gLabel.append(txt(tt.x + tt.lx, tt.y + tt.ly, tt.label, 'hw-t hw-t--term', tt.anchor));
      postEls.set(id, g);
    }
  }

  // ---- wires
  const pathOf = (w) => { const a = pos(w.a), b = pos(w.b); return [[a.x, a.y], ...(w.via || []), [b.x, b.y]]; };
  const wireEls = d.wires.map((w, i) => {
    const pts = pathOf(w);
    const g = svg('g', { class: 'wv-wire ' + KIND[w.kind].cls, 'data-i': i });
    g.append(line(pts, 'wv-halo'), line(pts, 'wv-line'), line(pts, 'wv-hitline'));
    gWire.append(g);
    return g;
  });
  const describe = (w) => `${termName(w.a)} → ${termName(w.b)}`;
  const refNet = nets(d.wires);

  // ---- state
  let mode = 'view', labels = true, step = 0, picked = null;
  let user = [];
  const paintLabels = () => { gLabel.classList.toggle('is-hidden', !labels); labelBtn.setAttribute('aria-pressed', String(labels)); };

  const clearMarks = () => {
    wireEls.forEach(g => g.classList.remove('is-hi', 'is-dim', 'is-now', 'is-off'));
    postEls.forEach(g => g.classList.remove('is-hi', 'is-pick'));
  };
  const say = (html) => { status.innerHTML = html; };

  function traceNode(term) {
    clearMarks();
    const root = refNet(term);
    const members = [...postEls.keys()].filter(t => refNet(t) === root && d.wires.some(w => w.a === t || w.b === t));
    d.wires.forEach((w, i) => wireEls[i].classList.add(refNet(w.a) === root ? 'is-hi' : 'is-dim'));
    members.forEach(t => postEls.get(t).classList.add('is-hi'));
    if (members.length < 2) { say(`<b>${termName(term)}</b> is left open: nothing connects here.`); return; }
    say(`<b>One electrical node:</b> ${members.map(termName).join(' · ')}`);
  }
  function traceWire(i) {
    clearMarks();
    wireEls.forEach((g, j) => g.classList.add(j === i ? 'is-hi' : 'is-dim'));
    const w = d.wires[i];
    postEls.get(w.a).classList.add('is-hi'); postEls.get(w.b).classList.add('is-hi');
    say(`<b>${describe(w)}</b> <span class="wv-kind">${KIND[w.kind].name}</span>${w.note ? ` · ${w.note}` : ''}`);
  }

  function paintStep() {
    clearMarks();
    wireEls.forEach((g, i) => g.classList.toggle('is-off', i >= step));
    if (step > 0) wireEls[step - 1].classList.add('is-now');
    actions.replaceChildren(
      el('button', { type: 'button', class: 'btn btn--sm', disabled: step === 0, onclick: () => { step = Math.max(0, step - 1); paintStep(); } }, 'Back'),
      el('span', { class: 'wv-count' }, `${step} / ${d.wires.length}`),
      el('button', { type: 'button', class: 'btn btn--sm btn--primary', disabled: step === d.wires.length, onclick: () => { step = Math.min(d.wires.length, step + 1); paintStep(); } }, 'Next wire'),
      el('button', { type: 'button', class: 'btn btn--sm btn--ghost', onclick: () => { step = d.wires.length; paintStep(); } }, 'Show all'));
    if (step === 0) say('Start with the switch off and the variac turned to zero. Press <b>Next wire</b>.');
    else { const w = d.wires[step - 1]; say(`<b>${step}.</b> ${describe(w)} <span class="wv-kind">${KIND[w.kind].name}</span>${w.note ? ` · ${w.note}` : ''}`); }
  }

  function drawUser(marks = null) {
    gUser.replaceChildren();
    user.forEach((w, i) => {
      const a = pos(w.a), b = pos(w.b);
      const g = svg('g', { class: 'wv-uwire' + (marks ? (marks[i] ? ' is-ok' : ' is-bad') : ''), 'data-u': i });
      g.append(svg('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'wv-halo' }), svg('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'wv-line' }), svg('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'wv-hitline' }));
      gUser.append(g);
    });
  }
  function quizIdle() { say(user.length ? `${user.length} wire${user.length > 1 ? 's' : ''} placed. Tap a wire to remove it, or press <b>Check</b>.` : 'Tap one terminal, then another, to join them with a wire. Build the whole circuit, then press <b>Check</b>.'); }
  function check() {
    if (!user.length) { say('Place some wires first.'); return; }
    const mine = nets(user);
    const marks = user.map(w => refNet(w.a) === refNet(w.b));
    const missing = d.wires.filter(w => mine(w.a) !== mine(w.b));
    drawUser(marks);
    const wrong = marks.filter(m => !m).length;
    if (!wrong && !missing.length) { say('<b class="ok">Correct.</b> Every connection matches the reference circuit.'); return; }
    const parts = [];
    if (wrong) parts.push(`<b class="bad">${wrong} wrong wire${wrong > 1 ? 's' : ''}</b> (red): ${user.filter((w, i) => !marks[i]).map(w => `${termName(w.a)} ↔ ${termName(w.b)}`).join('; ')}`);
    if (missing.length) parts.push(`<b class="bad">${missing.length} connection${missing.length > 1 ? 's' : ''} missing</b>${revealMissing ? ': ' + missing.map(describe).join('; ') : ' · press Check again to list them'}`);
    revealMissing = true;
    say(parts.join('<br>'));
  }
  let revealMissing = false;

  function paintQuiz() {
    clearMarks();
    wireEls.forEach(g => g.classList.add('is-off'));
    drawUser();
    actions.replaceChildren(
      el('button', { type: 'button', class: 'btn btn--sm btn--primary', onclick: check }, 'Check'),
      el('button', { type: 'button', class: 'btn btn--sm', onclick: () => { user = []; picked = null; revealMissing = false; paintQuiz(); } }, 'Clear'),
      el('button', { type: 'button', class: 'btn btn--sm btn--ghost', onclick: () => setMode('view') }, 'Show answer'));
    quizIdle();
  }

  function setMode(m) {
    mode = m; picked = null;
    modeBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(MODES[i][0] === m)));
    root.dataset.mode = m;
    gUser.replaceChildren();
    if (m === 'view') {
      clearMarks();
      actions.replaceChildren();
      say('Tap any wire or terminal to trace it. Wires of one colour do the same job: see the key below.');
    } else if (m === 'step') { step = 0; paintStep(); }
    else { revealMissing = false; paintQuiz(); }
  }

  s.addEventListener('click', (e) => {
    const post = e.target.closest('[data-term]');
    const wire = e.target.closest('[data-i]');
    const uw = e.target.closest('[data-u]');
    if (mode === 'view') {
      if (post) traceNode(post.dataset.term);
      else if (wire) traceWire(+wire.dataset.i);
      else { clearMarks(); setMode('view'); }
    } else if (mode === 'step') {
      if (post) traceNode(post.dataset.term);
    } else {
      if (post) {
        const t = post.dataset.term;
        if (!picked) { picked = t; postEls.get(t).classList.add('is-pick'); say(`<b>${termName(t)}</b> selected. Now tap the terminal to join it to.`); return; }
        postEls.get(picked).classList.remove('is-pick');
        if (picked !== t && !user.some(w => (w.a === picked && w.b === t) || (w.a === t && w.b === picked))) user.push({ a: picked, b: t });
        picked = null; drawUser(); quizIdle();
      } else if (uw) { user.splice(+uw.dataset.u, 1); drawUser(); quizIdle(); }
    }
  });

  paintLabels();
  setMode('view');
  return root;
}

export { Y1, Y2 };
