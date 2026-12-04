// Schematic drawn from the breadboard: one-way and live. Every electrical node (net) on the
// board gets a name; each part is drawn as its symbol with the net names on its leads, so
// two leads with the same label are joined. A netlist lists what sits on every net.
import { svg, el, fmtSI } from '../shared/site.js';
import { body } from './schematic.js';
import { APADS, partHoles, partLabel, LEG_NAMES, DIP_PINS, CHIPS, isDip } from './atrainer.js';

const NAMED = [['g0', 'GND'], ['p12', '+12 V'], ['m12', '−12 V'], ['var1', 'VAR 1'], ['var2', 'VAR 2'], ['fg', 'FG']];
const COLORS = ['#2bb59a', '#e0a23a', '#d9634a', '#8fc93a', '#d6c25a', '#5fc9b8', '#ec8b4d', '#b7d36a', '#e6c79a', '#3fa58e'];

function pinNames(p) {
  if (p.type === 'R' || p.type === 'C' || p.type === 'L') return ['1', '2'];
  if (p.type === 'CE') return ['+', '−'];
  if (['D', 'LED', 'Z'].includes(p.type)) return ['A', 'K'];
  if (LEG_NAMES[p.type]) return LEG_NAMES[p.type];
  if (DIP_PINS[p.type]) return DIP_PINS[p.type];
  if (p.type === 'IC') return Array.from({ length: CHIPS[p.chip].pins }, (_, i) => (CHIPS[p.chip].names?.[i] || 'pin ' + (i + 1)));
  return partHoles(p).map((_, i) => String(i + 1));
}

// nets of the board: root → { name, members: [] }
export function boardNets(t) {
  if (t.dirty) t.compile();
  const root = t.nodeRoot, nets = new Map();
  const net = (r) => { if (!nets.has(r)) nets.set(r, { root: r, name: null, members: [] }); return nets.get(r); };
  for (const p of t.parts) partHoles(p).forEach((h, i) => net(root(h)).members.push({ part: p, pin: i, text: `${p.ref}.${pinNames(p)[i]}` }));
  const wired = new Set(t.wires.flatMap(w => [w.a, w.b]));
  for (const id of Object.keys(APADS)) if (wired.has(id) && nets.has(root(id))) net(root(id)).members.push({ pad: id, text: APADS[id].label.replace(' ⏚', ' ground') });
  for (const [id, name] of NAMED) if (nets.has(root(id)) && !nets.get(root(id)).name) nets.get(root(id)).name = name;
  let n = 1;
  for (const v of nets.values()) if (!v.name) v.name = 'N' + n++;
  [...nets.values()].forEach((v, i) => { v.color = v.name === 'GND' ? '#9aa7a0' : COLORS[i % COLORS.length]; });
  return nets;
}

export function boardSchematic(t, { onPick, cols: wantCols } = {}) {
  const nets = boardNets(t);
  const root = t.nodeRoot;
  const netOf = (hole) => nets.get(root(hole)) || { name: '—', color: '#666', members: [] };
  const items = [];
  for (const p of t.parts) {
    const holes = partHoles(p), names = pinNames(p);
    const sym = { R: 'R', C: 'C', CE: 'C', L: 'L', D: 'D', LED: 'LED', Z: 'Z' }[p.type];
    if (sym) items.push({ kind: 'two', p, sym, nets: holes.map(netOf), label: p.ref, value: partLabel(p), polar: p.type === 'CE' });
    else {
      let pins = holes.map((h, i) => ({ name: names[i], net: netOf(h), used: netOf(h).members.length > 1 || (t.usage.get(root(h)) || 0) > 1 }));
      if (isDip(p.type)) pins = pins.filter(x => x.used);
      items.push({ kind: ['NPN', 'PNP', 'BD139'].includes(p.type) ? 'bjt' : 'box', p, pins, label: p.ref, value: partLabel(p), pnp: p.type === 'PNP' });
    }
  }
  // instruments that are wired in are part of the circuit too
  const used = (id) => (t.usage.get(root(id)) || 0) > 0;
  const inst = (a, b, sym, label, value) => { if (used(a) || used(b)) items.push({ kind: 'two', sym, nets: [netOf(b), netOf(a)], label, value, inst: true }); };
  const s = t.settings;
  inst('a1in', 'a1out', 'AM', 'A1', 'ammeter'); inst('a2in', 'a2out', 'AM', 'A2', 'ammeter');
  inst('acaA', 'acaB', 'AM', 'A~', 'AC ammeter');
  if (used('dmmV') && used('dmmC')) items.push({ kind: 'two', sym: 'VM', nets: [netOf('dmmV'), netOf('dmmC')], label: 'DMM', value: { dcv: 'V⎓', acv: 'V~', ohm: 'Ω', cont: 'continuity' }[s.dmm || 'dcv'], inst: true });
  if (used('acvA') && used('acvB')) items.push({ kind: 'two', sym: 'VM', nets: [netOf('acvA'), netOf('acvB')], label: 'V~', value: 'AC voltmeter', inst: true });
  if (used('fg')) items.push({ kind: 'two', sym: 'AC', wave: s.fg.wave, nets: [netOf('fg'), netOf('g0')], label: 'FG', value: `${fmtSI(s.fg.amp, 'V')} ${fmtSI(s.fg.freq, 'Hz')}`, inst: true });
  if (used('ccp') || used('ccn')) items.push({ kind: 'two', sym: 'I', nets: [netOf('ccn'), netOf('ccp')], label: 'I', value: fmtSI(s.cc, 'A'), inst: true });
  for (const k of ['s1', 's2']) if (used(k + 'a') || used(k + 'b')) items.push({ kind: 'two', sym: 'SW', closed: s[k], nets: [netOf(k + 'a'), netOf(k + 'b')], label: k.toUpperCase(), value: s[k] ? 'closed' : 'open', inst: true });
  if (used('pot1') || used('potw') || used('pot3')) items.push({ kind: 'box', pins: [['1', 'pot1'], ['W', 'potw'], ['3', 'pot3']].map(([n, id]) => ({ name: n, net: netOf(id) })), label: 'POT', value: fmtSI(s.pot.r, 'Ω'), inst: true });

  const wrap = el('div', { class: 'ls' });
  if (!items.length) { wrap.append(el('p', { class: 'hint' }, 'Nothing on the board yet. Parts and wired instruments appear here as a schematic, kept in step with the board.')); return wrap; }

  const W = 150, H = 176, cols = Math.max(1, Math.min(wantCols || 4, items.length));
  const sv = svg('svg', { class: 'schem ls-svg', role: 'img', 'aria-label': 'Schematic of the board', viewBox: `0 0 ${cols * W} ${Math.ceil(items.length / cols) * H}` });
  const flag = (g, x, y, net, up) => {
    if (net.name === 'GND') { g.append(svg('path', { d: `M${x},${y} v${up ? -6 : 6} M${x - 10},${y + (up ? -6 : 6)} h20 M${x - 6},${y + (up ? -10 : 10)} h12 M${x - 2},${y + (up ? -14 : 14)} h4`, class: 'sc-s thin' })); return; }
    const w = Math.max(30, net.name.length * 7 + 10), yy = up ? y - 20 : y;
    g.append(svg('rect', { x: x - w / 2, y: yy, width: w, height: 18, class: 'ls-flag', style: `stroke:${net.color}` }));
    const tx = svg('text', { x, y: yy + 13, class: 'ls-net', style: `fill:${net.color}` }); tx.textContent = net.name; g.append(tx);
  };
  const text = (g, x, y, t, cls, anchor = 'middle') => { const n = svg('text', { x, y, class: cls, 'text-anchor': anchor }); n.textContent = t; g.append(n); return n; };
  items.forEach((it, i) => {
    const ox = (i % cols) * W, oy = Math.floor(i / cols) * H;
    const g = svg('g', { class: 'ls-item' + (it.inst ? ' is-inst' : ''), transform: `translate(${ox},${oy})`, ...(it.p ? { 'data-part': it.p.id } : {}) });
    g.append(svg('rect', { x: 4, y: 4, width: W - 8, height: H - 8, class: 'ls-cell' }));
    const cx = W / 2;
    if (it.kind === 'two') {
      const y1 = 44, y2 = 132;
      const b = body(it.sym, y2 - y1, { wave: it.wave });
      b.setAttribute('transform', `translate(${cx},${y1}) rotate(90)`);
      if (it.sym === 'SW' && it.closed) b.querySelector('line:last-child')?.setAttribute('y2', '0');
      g.append(b);
      if (it.polar) text(g, cx + 12, y1 + 34, '+', 'sc-pm');
      flag(g, cx, y1, it.nets[0], true);
      flag(g, cx, y2, it.nets[1], false);
      text(g, cx + 26, 84, it.label, 'ls-ref', 'start');
      text(g, cx + 26, 98, it.value, 'sc-val', 'start');
    } else if (it.kind === 'bjt') {
      const [nb, nc, ne] = [1, 0, 2].map(k => it.pins[k]); // holes are C, B, E for BC547/557
      const order = it.p.type === 'BD139' ? { c: it.pins[1], b: it.pins[2], e: it.pins[0] } : { c: nc, b: nb, e: ne };
      g.append(svg('circle', { cx: cx + 6, cy: 88, r: 22, class: 'sc-s fillbg' }));
      const arrow = it.pnp ? `M${cx + 4},${100} l8,-1 l-4,6 z` : `M${cx + 22},${108} l-2,-8 l-6,5 z`;
      g.append(svg('path', { d: `M${cx - 36},88 H${cx - 4} M${cx - 4},74 V102 M${cx - 4},82 L${cx + 22},66 V44 M${cx - 4},94 L${cx + 22},110 V132`, class: 'sc-s' }), svg('path', { d: arrow, class: 'sc-s fill' }));
      flag(g, cx + 22, 44, order.c.net, true); flag(g, cx + 22, 132, order.e.net, false);
      const bw = Math.max(30, order.b.net.name.length * 7 + 10);
      g.append(svg('rect', { x: cx - 38 - bw, y: 79, width: bw, height: 18, class: 'ls-flag', style: `stroke:${order.b.net.color}` }));
      text(g, cx - 38 - bw / 2, 92, order.b.net.name, 'ls-net').setAttribute('style', `fill:${order.b.net.color}`);
      text(g, cx + 34, 84, it.label, 'ls-ref', 'start'); text(g, cx + 34, 98, it.value, 'sc-val', 'start');
      text(g, cx + 30, 52, 'C', 'ls-pin', 'start'); text(g, cx + 30, 128, 'E', 'ls-pin', 'start'); text(g, cx - 32, 82, 'B', 'ls-pin', 'start');
    } else {
      const pins = it.pins, half = Math.ceil(pins.length / 2), bh = Math.max(40, half * 22 + 10), top = 96 - bh / 2;
      g.append(svg('rect', { x: cx - 26, y: top, width: 52, height: bh, class: 'sc-s fillbg' }));
      text(g, cx, top - 6, `${it.label} ${it.value}`, 'ls-ref');
      pins.forEach((pin, k) => {
        const left = k < half, row = left ? k : k - half, y = top + 16 + row * 22, x0 = left ? cx - 26 : cx + 26, x1 = left ? cx - 40 : cx + 40;
        g.append(svg('line', { x1: x0, y1: y, x2: x1, y2: y, class: 'sc-w' }));
        text(g, left ? x0 + 3 : x0 - 3, y + 3, pin.name, 'ls-pin', left ? 'start' : 'end');
        const n = pin.net, w = Math.max(24, n.name.length * 6.4 + 8);
        if (n.name === 'GND') { g.append(svg('path', { d: `M${x1},${y} h${left ? -6 : 6} M${x1 + (left ? -6 : 6)},${y - 7} v14 M${x1 + (left ? -10 : 10)},${y - 4} v8`, class: 'sc-s thin' })); return; }
        g.append(svg('rect', { x: left ? x1 - w : x1, y: y - 8, width: w, height: 16, class: 'ls-flag', style: `stroke:${n.color}` }));
        const tx = svg('text', { x: left ? x1 - w / 2 : x1 + w / 2, y: y + 4, class: 'ls-net small', style: `fill:${n.color}` }); tx.textContent = n.name; g.append(tx);
      });
    }
    sv.append(g);
  });
  sv.addEventListener('click', (e) => { const g = e.target.closest('[data-part]'); if (g && onPick) onPick(g.dataset.part); });

  const list = [...nets.values()].filter(n => n.members.length).sort((a, b) => (a.name === 'GND' ? -1 : b.name === 'GND' ? 1 : a.name.localeCompare(b.name, undefined, { numeric: true })));
  const table = el('table', { class: 'table ls-nets' },
    el('thead', {}, el('tr', {}, el('th', {}, 'Net'), el('th', {}, 'Connects'))),
    el('tbody', {}, ...list.map(n => el('tr', { class: n.members.length < 2 ? 'is-lone' : '' },
      el('td', {}, el('b', { style: `color:${n.color}` }, n.name)),
      el('td', {}, n.members.map(m => m.text).join(', ') + (n.members.length < 2 ? ' (connected to nothing else)' : ''))))));
  wrap.append(sv, el('p', { class: 'panel-label' }, 'Netlist'), el('div', { class: 'tt-wrap' }, table));
  return wrap;
}
