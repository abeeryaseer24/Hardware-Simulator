// DC machines: anatomy, DC shunt motor (3-point starter, speed control, Swinburne's test)
// and DC shunt generator (open-circuit characteristic, critical field resistance, load test).
//
// Connections follow the standard laboratory arrangements in the usual EEE machine texts
// (B. L. Theraja, Electrical Technology Vol. II; P. S. Bimbhra; J. B. Gupta). Terminal
// marks follow IEC 60034-8: armature A1–A2, shunt field E1–E2, series field D1–D2.
// Older machines in many labs use A–AA (armature), Z–ZZ (shunt field) and Y–YY (series field).
import { el, svg } from '../shared/site.js';
import { Y1, Y2 } from './wiring.js';
import { anatomyViewer } from './anatomy.js';
import { P, card, ol, ul, formula, table, note, testSection, vivaList, slider } from './common.js';

// ------------------------------------------------------------------ wiring diagrams
const SQ = [{ type: 'supply', id: 'S', x: 30, dc: true, label: 'DC supply', sub: '220 V' }, { type: 'dpst', id: 'Q', x: 180 }];
const SQW = [
  { a: 'S.L', b: 'Q.inL', kind: 'series' },
  { a: 'S.N', b: 'Q.inN', kind: 'return' },
];

const SPEED = {
  title: 'DC shunt motor: 3-point starter with armature and field rheostats',
  w: 1160, h: 520,
  parts: [
    ...SQ,
    { type: 'starter', id: 'ST', x: 340 },
    { type: 'rheostat', id: 'RA', name: 'Armature rheostat', x: 560, y: Y1, label: 'Armature rheostat', sub: 'e.g. 50 Ω, 10 A' },
    { type: 'meter', id: 'IA', name: 'Armature ammeter', letter: 'A', cx: 760, cy: Y1, range: 'PMMC 0–10 A' },
    { type: 'rheostat', id: 'RF', name: 'Field rheostat', x: 470, y: 260, label: 'Field rheostat', sub: 'e.g. 400 Ω, 1 A' },
    { type: 'meter', id: 'IF', name: 'Field ammeter', letter: 'A', cx: 660, cy: 260, range: 'PMMC 0–1 A', title: false },
    { type: 'field', id: 'F', fx: 760, y1: 260, y2: 400, name: 'Shunt field' },
    { type: 'meter', id: 'V', letter: 'V', v: true, cx: 860, cy: 290, range: '0–300 V', title: false },
    { type: 'armature', id: 'M', cx: 1000, cy: 290, side: 'left', letter: 'M', label: 'Motor armature', shaft: 1080 },
    { type: 'box', id: 'TA', x: 1080, y: 262, w: 66, h: 56, label: 'n', sub: 'tacho' },
  ],
  wires: [
    ...SQW,
    { a: 'Q.outL', b: 'ST.L', kind: 'series' },
    { a: 'ST.A', b: 'RA.a', kind: 'series' },
    { a: 'RA.b', b: 'IA.p', kind: 'series' },
    { a: 'IA.n', b: 'M.A1', kind: 'series', via: [[930, Y1]] },
    { a: 'ST.F', b: 'RF.a', kind: 'field', via: [[400, 260]] },
    { a: 'RF.b', b: 'IF.p', kind: 'field' },
    { a: 'IF.n', b: 'F.E1', kind: 'field' },
    { a: 'F.E2', b: 'Q.outN', kind: 'return', via: [[760, Y2]] },
    { a: 'M.A2', b: 'Q.outN', kind: 'return', via: [[930, 475], [290, 475]] },
    { a: 'V.p', b: 'M.A1', kind: 'volt', via: [[860, 240]] },
    { a: 'V.n', b: 'M.A2', kind: 'volt', via: [[860, 340]] },
  ],
};
// the starter's F terminal sits at x = 420 (x + 80)
SPEED.wires.find(w => w.a === 'ST.F').via = [[420, 260]];

const SWIN = {
  title: 'Swinburne\'s test: shunt motor running light at rated voltage and speed',
  w: 1150, h: 520,
  parts: [
    ...SQ,
    { type: 'meter', id: 'V', letter: 'V', v: true, cx: 340, cy: 290, range: '0–300 V', title: false },
    { type: 'meter', id: 'IL', name: 'Line ammeter', letter: 'A', cx: 440, cy: Y1, range: 'PMMC 0–5 A' },
    { type: 'starter', id: 'ST', x: 520 },
    { type: 'rheostat', id: 'RF', name: 'Field rheostat', x: 640, y: 260, label: 'Field rheostat', sub: 'set rated speed' },
    { type: 'meter', id: 'IF', name: 'Field ammeter', letter: 'A', cx: 830, cy: 260, range: '0–1 A', title: false },
    { type: 'field', id: 'F', fx: 920, y1: 260, y2: 400, name: 'Shunt field' },
    { type: 'armature', id: 'M', cx: 1060, cy: 290, side: 'left', letter: 'M', label: 'No load', sub: 'shaft free' },
  ],
  wires: [
    ...SQW,
    { a: 'Q.outL', b: 'IL.p', kind: 'series' },
    { a: 'IL.n', b: 'ST.L', kind: 'series' },
    { a: 'ST.A', b: 'M.A1', kind: 'series', via: [[990, Y1]] },
    { a: 'ST.F', b: 'RF.a', kind: 'field', via: [[600, 260]] },
    { a: 'RF.b', b: 'IF.p', kind: 'field' },
    { a: 'IF.n', b: 'F.E1', kind: 'field' },
    { a: 'F.E2', b: 'Q.outN', kind: 'return', via: [[920, Y2]] },
    { a: 'M.A2', b: 'Q.outN', kind: 'return', via: [[990, 475], [290, 475]] },
    { a: 'V.p', b: 'Q.outL', kind: 'volt', via: [[340, 195], [290, 195]] },
    { a: 'V.n', b: 'Q.outN', kind: 'volt', via: [[340, 390], [290, 390]] },
  ],
};

const OCC = {
  title: 'Open-circuit characteristic: field separately excited through a potential divider',
  w: 1210, h: 520,
  parts: [
    ...SQ,
    { type: 'rheostat', id: 'PD', name: 'Potential divider', x: 360, y: Y1, w: 160, slider: true, label: 'Rheostat as potential divider', sub: '' },
    { type: 'meter', id: 'IF', name: 'Field ammeter', letter: 'A', cx: 640, cy: 70, range: 'PMMC 0–1 A' },
    { type: 'field', id: 'F', fx: 760, y1: 200, y2: 380, name: 'Shunt field' },
    { type: 'meter', id: 'V', letter: 'V', v: true, cx: 840, cy: 290, range: '0–300 V', title: false },
    { type: 'armature', id: 'G', cx: 980, cy: 290, side: 'left', letter: 'G', label: 'Generator armature', sub: 'no load', shaft: 1060 },
    { type: 'box', id: 'PM', x: 1060, y: 250, w: 130, h: 80, label: 'Prime mover', sub: 'rated speed' },
  ],
  wires: [
    ...SQW,
    { a: 'Q.outL', b: 'PD.a', kind: 'field' },
    { a: 'PD.b', b: 'Q.outN', kind: 'return', via: [[560, Y1], [560, 395], [290, 395]] },
    { a: 'PD.s', b: 'IF.p', kind: 'field', via: [[440, 70]] },
    { a: 'IF.n', b: 'F.E1', kind: 'field', via: [[760, 70]] },
    { a: 'F.E2', b: 'Q.outN', kind: 'return', via: [[760, Y2]] },
    { a: 'V.p', b: 'G.A1', kind: 'volt', via: [[840, 240]] },
    { a: 'V.n', b: 'G.A2', kind: 'volt', via: [[840, 340]] },
  ],
};

const LOAD = {
  title: 'Load test of a self-excited DC shunt generator',
  w: 1180, h: 530,
  parts: [
    { type: 'box', id: 'PM', x: 30, y: 250, w: 120, h: 80, label: 'Prime mover', sub: 'rated speed' },
    { type: 'armature', id: 'G', cx: 230, cy: 290, side: 'right', letter: 'G', label: 'Generator', sub: '', shaft: 150 },
    { type: 'rheostat', id: 'RF', name: 'Field rheostat', x: 360, y: 64, label: 'Field rheostat', sub: '' },
    { type: 'meter', id: 'IF', name: 'Field ammeter', letter: 'A', cx: 580, cy: 64, range: '0–1 A' },
    { type: 'field', id: 'F', fx: 1110, y1: 200, y2: 380, name: 'Shunt field', label: 'Shunt field' },
    { type: 'dpst', id: 'Q', x: 400, title: false },
    { type: 'meter', id: 'IL', name: 'Load ammeter', letter: 'A', cx: 600, cy: Y1, range: 'PMMC 0–10 A', title: false },
    { type: 'load', id: 'LD', x: 820 },
    { type: 'meter', id: 'V', letter: 'V', v: true, cx: 980, cy: 290, range: '0–300 V', title: false },
  ],
  wires: [
    { a: 'G.A1', b: 'RF.a', kind: 'field', via: [[300, 64]] },
    { a: 'RF.b', b: 'IF.p', kind: 'field' },
    { a: 'IF.n', b: 'F.E1', kind: 'field', via: [[1110, 64]] },
    { a: 'F.E2', b: 'G.A2', kind: 'field', via: [[1110, 495], [300, 495]] },
    { a: 'G.A1', b: 'Q.inL', kind: 'series', via: [[340, 240], [340, Y1]] },
    { a: 'G.A2', b: 'Q.inN', kind: 'return', via: [[340, 340], [340, Y2]] },
    { a: 'Q.outL', b: 'IL.p', kind: 'series' },
    { a: 'IL.n', b: 'LD.t1', kind: 'series' },
    { a: 'LD.t2', b: 'Q.outN', kind: 'return' },
    { a: 'V.p', b: 'LD.t1', kind: 'volt', via: [[980, 195], [820, 195]] },
    { a: 'V.n', b: 'LD.t2', kind: 'volt', via: [[980, 390], [820, 390]] },
  ],
};

// ------------------------------------------------------------------ anatomy (4-pole cross-section)
const CX = 300, CY = 232;
const pt = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return [CX + r * Math.cos(a), CY + r * Math.sin(a)]; };
const arc = (r, a0, a1) => { const [x0, y0] = pt(r, a0), [x1, y1] = pt(r, a1); return `M${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1}`; };

function dcFigure() {
  const s = svg('svg', { viewBox: '0 0 600 470', class: 'an-svg', role: 'img', 'aria-label': 'Four-pole DC machine, cross-section' });
  const rot = (a, inner) => `<g transform="rotate(${a} ${CX} ${CY})">${inner}</g>`;
  const poles = [0, 90, 180, 270];
  const shoe = (() => { const [a, b] = [pt(114, -30), pt(114, 30)], [c, d] = [pt(128, 30), pt(128, -30)];
    return `M${a[0]},${a[1]} A114,114 0 0 1 ${b[0]},${b[1]} L${c[0]},${c[1]} A128,128 0 0 0 ${d[0]},${d[1]} Z`; })();
  const slots = Array.from({ length: 28 }, (_, i) => i * 360 / 28);
  const segs = Array.from({ length: 18 }, (_, i) => i * 20);
  s.innerHTML = `
  <defs>
    <linearGradient id="cuDC" x1="0" x2="1"><stop offset="0" stop-color="#e0a060"/><stop offset=".5" stop-color="#b8692a"/><stop offset="1" stop-color="#7d4118"/></linearGradient>
  </defs>
  <g data-part="yoke" class="an-p"><path d="M${CX - 206},${CY} a206,206 0 1 0 412,0 a206,206 0 1 0 -412,0 Z M${CX - 176},${CY} a176,176 0 1 1 352,0 a176,176 0 1 1 -352,0 Z" fill-rule="evenodd" class="an-yoke"/></g>
  <g data-part="pole" class="an-p">${poles.map(a => rot(a, `<rect x="${CX - 26}" y="${CY - 176}" width="52" height="48" class="an-polecore"/>`)).join('')}</g>
  <g data-part="shoe" class="an-p">${poles.map(a => rot(a, `<path d="${shoe}" class="an-polecore an-shoe"/>`)).join('')}</g>
  <g data-part="fieldw" class="an-p">${poles.map(a => rot(a, `<rect x="${CX - 42}" y="${CY - 172}" width="16" height="40" class="an-coil"/><rect x="${CX + 26}" y="${CY - 172}" width="16" height="40" class="an-coil"/>`)).join('')}</g>
  <g data-part="interpole" class="an-p">${[45, 135, 225, 315].map(a => rot(a, `<rect x="${CX - 9}" y="${CY - 176}" width="18" height="56" class="an-polecore"/><rect x="${CX - 18}" y="${CY - 170}" width="8" height="34" class="an-coil"/><rect x="${CX + 10}" y="${CY - 170}" width="8" height="34" class="an-coil"/>`)).join('')}</g>
  <g data-part="gap" class="an-p"><circle cx="${CX}" cy="${CY}" r="111" class="an-gap"/></g>
  <g data-part="armcore" class="an-p"><circle cx="${CX}" cy="${CY}" r="108" class="an-armcore"/>
    ${slots.map(a => rot(a, `<rect x="${CX - 4}" y="${CY - 108}" width="8" height="14" class="an-slot"/>`)).join('')}</g>
  <g data-part="armw" class="an-p">${slots.map(a => { const [x, y] = pt(101, a); return `<circle cx="${x}" cy="${y}" r="3.4" class="an-cond"/>`; }).join('')}</g>
  <g data-part="comm" class="an-p"><circle cx="${CX}" cy="${CY}" r="44" class="an-comm"/>
    ${segs.map(a => { const [x0, y0] = pt(20, a), [x1, y1] = pt(44, a); return `<path d="M${x0},${y0} L${x1},${y1}" class="an-mica"/>`; }).join('')}</g>
  <g data-part="brush" class="an-p">${poles.map(a => rot(a, `<rect x="${CX - 7}" y="${CY - 64}" width="14" height="20" class="an-brushc"/><path d="M${CX},${CY - 64} v-8" class="an-spring"/>`)).join('')}</g>
  <g data-part="shaft" class="an-p"><circle cx="${CX}" cy="${CY}" r="18" class="an-shaftc"/><rect x="${CX - 4}" y="${CY - 22}" width="8" height="7" class="an-key"/></g>
  ${[['N', 0], ['S', 90], ['N', 180], ['S', 270]].map(([t, a]) => { const [x, y] = pt(152, a); return `<text x="${x}" y="${y + 5}" class="an-pole-l">${t}</text>`; }).join('')}
  <text x="${CX}" y="458" class="an-cap">commutator and brushes are at one end: drawn in the centre here</text>`;
  return s;
}

const DC_PARTS = {
  yoke: { name: 'Yoke (frame)', badge: [CX, CY - 191],
    fn: 'Mechanical support for the poles and a protective cover. It also carries the flux from one pole to the next, completing the magnetic circuit.',
    where: 'The outer cylindrical frame.', connects: 'No electrical connection. Earthed.',
    build: 'Cast iron in small machines; cast or rolled steel in larger ones, which carries flux better.' },
  pole: { name: 'Main pole (pole core)', badge: pt(152, 90).map((v, i) => v + (i ? 18 : 0)),
    fn: 'Carries the field winding and guides the main flux into the air gap.',
    where: 'Bolted to the inside of the yoke, alternately N and S.', connects: 'Magnetic only.',
    build: 'Laminated steel, riveted together, to reduce eddy-current loss from flux ripple.' },
  shoe: { name: 'Pole shoe', badge: pt(121, 180),
    fn: 'Spreads the flux over a wider arc of the armature, lowers the reluctance of the air gap and holds the field coil in place.',
    where: 'The curved face at the inner end of each main pole.', connects: 'Magnetic only.',
    build: 'Part of the laminated pole.' },
  fieldw: { name: 'Field winding', badge: pt(150, -17),
    fn: 'Carries the field current that produces the main flux Φ.',
    where: 'Coils around each main pole, connected so the poles are alternately N and S.',
    connects: 'Shunt field E1–E2 across the armature (many turns of thin wire, high resistance). A series field D1–D2 is in series with the armature (few turns of thick wire).',
    build: 'Enamelled copper former-wound coils.' },
  interpole: { name: 'Interpoles (commutating poles)', badge: pt(150, 45),
    fn: 'Neutralise the reactance voltage in the coils being commutated and the armature reaction in that zone, so commutation is sparkless.',
    where: 'Narrow poles midway between the main poles.',
    connects: 'In series with the armature, so their strength follows the load current.',
    build: 'Few turns of thick wire on a narrow pole.' },
  gap: { name: 'Air gap', badge: pt(111, 210),
    fn: 'The small clearance that lets the armature turn. Most of the field ampere-turns are spent driving flux across it, so it is kept as small as practical.',
    where: 'Between the pole shoes and the armature surface.', connects: '—', build: 'A few millimetres in lab machines.' },
  armcore: { name: 'Armature core', badge: pt(80, 250),
    fn: 'Holds the armature conductors and gives a low-reluctance path for the flux between poles.',
    where: 'The rotating drum keyed to the shaft.', connects: 'Magnetic only.',
    build: 'Slotted silicon-steel laminations about 0.5 mm thick. The armature rotates in the field, so its flux reverses: laminations keep eddy loss low.' },
  armw: { name: 'Armature winding', badge: pt(101, 130),
    fn: 'EMF is induced in it as it cuts the flux (generator), or force acts on it as it carries current in the flux (motor).',
    where: 'Copper conductors in the armature slots.',
    connects: 'Coil ends are soldered to the commutator segments. Out to A1–A2 through the brushes.',
    build: 'Lap winding (A = P parallel paths: high current) or wave winding (A = 2 paths: high voltage).' },
  comm: { name: 'Commutator', badge: pt(32, 45),
    fn: 'A mechanical rectifier: it turns the alternating EMF in each conductor into a unidirectional voltage at the brushes (generator), or keeps torque in one direction (motor).',
    where: 'On the shaft at one end of the armature.', connects: 'Each segment joins the end of one coil to the start of the next.',
    build: 'Wedge-shaped hard-drawn copper segments insulated from each other by mica.' },
  brush: { name: 'Brushes', badge: pt(54, 270),
    fn: 'Make sliding contact with the commutator to carry current between the armature and the external circuit.',
    where: 'In brush holders around the commutator, pressed on by springs.', connects: 'Brush leads go to terminals A1 and A2.',
    build: 'Carbon or graphite: self-lubricating, and their contact resistance helps commutation.' },
  shaft: { name: 'Shaft and bearings', badge: [CX, CY],
    fn: 'Transmit mechanical power: to the load in a motor, from the prime mover in a generator.',
    where: 'Through the centre, supported in ball bearings in the end covers.', connects: 'Coupled to the load or prime mover.',
    build: 'Mild steel. The armature is fixed to it with a key.' },
};

// ------------------------------------------------------------------ interactive explorers
// Speed control: a 220 V shunt motor driving a constant-torque load.
function speedExplorer() {
  const V = 220, Ra = 0.6, Rsh = 200, IfR = V / Rsh;
  const phi = (If) => (1.6 * If / (0.6 + If)) / (1.6 * IfR / (0.6 + IfR));   // per-unit flux, with saturation
  const K = (V - 8 * Ra) / 1500;                                                // rated: 8 A, 1500 rpm
  const out = el('div', { class: 'hw-kpis' });
  const plot = svg('svg', { viewBox: '0 0 420 220', class: 'hw-plot', role: 'img', 'aria-label': 'Speed against field current' });
  const run = () => {
    const rf = sRf.v, ra = sRa.v, T = sT.v;
    const speed = (If, r) => { const ph = phi(If); const Ia = 0.6 + T * 7.4 / ph; return { Ia, N: Math.max(0, (V - Ia * (Ra + r)) / (K * ph)) }; };
    const If = V / (Rsh + rf), { Ia, N } = speed(If, ra);
    out.replaceChildren(
      el('div', {}, el('span', {}, 'Speed'), el('b', {}, Math.round(N) + ' rpm')),
      el('div', {}, el('span', {}, 'Armature current'), el('b', {}, Ia.toFixed(2) + ' A')),
      el('div', {}, el('span', {}, 'Field current'), el('b', {}, If.toFixed(3) + ' A')),
      el('div', {}, el('span', {}, 'Back EMF'), el('b', {}, Math.max(0, V - Ia * (Ra + ra)).toFixed(1) + ' V')));
    // N against If for the field rheostat range, at the present armature resistance
    const pts = [];
    for (let r = 0; r <= 300; r += 10) { const i = V / (Rsh + r); pts.push([i, speed(i, ra).N]); }
    const x = (i) => 40 + (i - 0.4) / (1.15 - 0.4) * 360, y = (n) => 190 - n / 2600 * 170;
    plot.innerHTML = `<path d="M40 20 V190 H400" class="hw-axis"/>
      ${[0, 1000, 2000].map(n => `<text x="34" y="${y(n) + 4}" class="hw-tick" text-anchor="end">${n}</text><path d="M40 ${y(n)} H400" class="hw-grid"/>`).join('')}
      ${[0.5, 0.75, 1].map(i => `<text x="${x(i)}" y="206" class="hw-tick" text-anchor="middle">${i}</text>`).join('')}
      <polyline points="${pts.map(([i, n]) => `${x(i)},${y(n)}`).join(' ')}" class="hw-curve"/>
      <circle cx="${x(If)}" cy="${y(N)}" r="6" class="hw-pt"/>
      <text x="400" y="216" class="hw-tick" text-anchor="end">field current (A)</text><text x="44" y="14" class="hw-tick">speed (rpm)</text>`;
  };
  const sRf = slider('Field rheostat', { min: 0, max: 300, step: 5, value: 0, unit: 'Ω' }, run);
  const sRa = slider('Armature rheostat', { min: 0, max: 20, step: 0.5, value: 0, unit: 'Ω' }, run);
  const sT = slider('Load torque', { min: 0.1, max: 1.2, step: 0.05, value: 1, fmt: (v) => Math.round(v * 100), unit: '% of rated' }, run);
  run();
  return el('div', { class: 'hw-explore' },
    el('div', { class: 'hw-explore-in' }, sRf.wrap, sRa.wrap, sT.wrap,
      el('p', { class: 'hint' }, 'A 220 V, 1500 rpm shunt motor (Rₐ = 0.6 Ω, field 200 Ω) driving a constant-torque load. Raise the field resistance and the speed rises above rated. Add armature resistance and it falls below rated.')),
    el('div', { class: 'hw-explore-out' }, out, plot));
}

// Build-up of a self-excited shunt generator: OCC against the field-resistance line.
function buildUpExplorer() {
  const Er = 8, Emax = 330, b = 0.55;
  const occ = (If, n) => (n / 1500) * (Er + Emax * If / (b + If));
  const out = el('div', { class: 'hw-kpis' });
  const plot = svg('svg', { viewBox: '0 0 420 240', class: 'hw-plot', role: 'img', 'aria-label': 'Open-circuit characteristic and field resistance line' });
  const run = () => {
    const R = sR.v, n = sN.v;
    const Rc = (n / 1500) * Emax / b;               // slope of the OCC's straight initial part
    let lo = 0, hi = 3;
    const g = (i) => occ(i, n) - R * i;
    if (g(hi) > 0) hi = 6;
    for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (g(m) > 0) lo = m; else hi = m; }
    const If = (lo + hi) / 2, E = occ(If, n), builds = R < Rc;
    out.replaceChildren(
      el('div', {}, el('span', {}, 'Critical resistance'), el('b', {}, Math.round(Rc) + ' Ω')),
      el('div', {}, el('span', {}, 'Critical speed (this R)'), el('b', {}, Math.round(1500 * R * b / Emax) + ' rpm')),
      el('div', {}, el('span', {}, 'Voltage builds to'), el('b', {}, E.toFixed(0) + ' V')),
      el('div', { class: builds ? 'is-ok' : 'is-bad' }, el('span', {}, 'Result'), el('b', {}, builds ? 'Builds up' : 'Fails')));
    const x = (i) => 40 + i / 2 * 360, y = (v) => 210 - v / 320 * 190;
    const curve = []; for (let i = 0; i <= 2.001; i += 0.04) curve.push(`${x(i)},${y(occ(i, n))}`);
    const iEnd = Math.min(2, 320 / R);
    plot.innerHTML = `<path d="M40 14 V210 H400" class="hw-axis"/>
      ${[0, 100, 200, 300].map(v => `<text x="34" y="${y(v) + 4}" class="hw-tick" text-anchor="end">${v}</text><path d="M40 ${y(v)} H400" class="hw-grid"/>`).join('')}
      ${[0.5, 1, 1.5, 2].map(i => `<text x="${x(i)}" y="226" class="hw-tick" text-anchor="middle">${i}</text>`).join('')}
      <path d="M${x(0)},${y(0)} L${x(Math.min(2, 320 / Rc))},${y(Math.min(320, 2 * Rc))}" class="hw-tangent"/>
      <polyline points="${curve.join(' ')}" class="hw-curve"/>
      <path d="M${x(0)},${y(0)} L${x(iEnd)},${y(R * iEnd)}" class="hw-line2"/>
      <circle cx="${x(If)}" cy="${y(E)}" r="6" class="hw-pt"/>
      <text x="400" y="238" class="hw-tick" text-anchor="end">field current I<tspan dy="3" font-size="8">f</tspan> (A)</text><text x="44" y="11" class="hw-tick">generated EMF (V)</text>`;
  };
  const sR = slider('Field circuit resistance', { min: 100, max: 900, step: 10, value: 250, unit: 'Ω' }, run);
  const sN = slider('Speed', { min: 600, max: 1800, step: 20, value: 1500, unit: 'rpm' }, run);
  run();
  return el('div', { class: 'hw-explore' },
    el('div', { class: 'hw-explore-in' }, sR.wrap, sN.wrap,
      el('div', { class: 'hw-legend2' }, el('span', { class: 'k-curve' }, 'OCC at this speed'), el('span', { class: 'k-line2' }, 'field resistance line'), el('span', { class: 'k-tan' }, 'critical resistance line')),
      el('p', { class: 'hint' }, 'The voltage settles where the field-resistance line meets the OCC. If the line is steeper than the OCC\'s initial straight part (R above critical), it meets the curve only near the residual voltage, and the generator fails to build up. Lowering the speed lowers the OCC, and the critical resistance falls with it.')),
    el('div', { class: 'hw-explore-out' }, out, plot));
}

// Swinburne efficiency calculator
function swinCalc() {
  const f = [['v', 'V (V)', 220], ['i0', 'No-load line current I₀ (A)', 1.6], ['ish', 'Field current I<sub>sh</sub> (A)', 0.8], ['ra', 'Armature resistance Rₐ (Ω)', 0.6], ['il', 'Load line current I (A)', 10]];
  const ins = {};
  const grid = el('div', { class: 'hw-calc-in' }, ...f.map(([k, l, v]) => { const i = el('input', { class: 'input mono', type: 'number', step: 'any', value: v, 'aria-label': l.replace(/<[^>]+>/g, '') }); ins[k] = i; return el('label', { class: 'field' }, el('span', { html: l }), i); }));
  const out = el('div', { class: 'hw-calc-out' });
  const run = () => {
    const g = Object.fromEntries(Object.entries(ins).map(([k, i]) => [k, parseFloat(i.value)]));
    const ia0 = g.i0 - g.ish, wc = g.v * g.i0 - ia0 * ia0 * g.ra;
    const iam = g.il - g.ish, inM = g.v * g.il, lossM = wc + iam * iam * g.ra, etaM = (inM - lossM) / inM * 100;
    const iag = g.il + g.ish, outG = g.v * g.il, lossG = wc + iag * iag * g.ra, etaG = outG / (outG + lossG) * 100;
    const r = (v, d = 3) => (isFinite(v) ? +v.toPrecision(d) : '—');
    out.replaceChildren(
      table(['Quantity', 'Value'], [
        ['No-load armature current I<sub>a0</sub> = I₀ − I<sub>sh</sub>', r(ia0) + ' A'],
        ['Constant losses W<sub>c</sub> = V I₀ − I<sub>a0</sub>² Rₐ', r(wc) + ' W'],
      ], 'mono-cells'),
      table(['At line current I', 'As a motor', 'As a generator'], [
        ['Armature current', `I − I<sub>sh</sub> = ${r(iam)} A`, `I + I<sub>sh</sub> = ${r(iag)} A`],
        ['Armature Cu loss', r(iam * iam * g.ra) + ' W', r(iag * iag * g.ra) + ' W'],
        ['Total loss', r(lossM) + ' W', r(lossG) + ' W'],
        ['Efficiency', `<b>${r(etaM, 4)} %</b>`, `<b>${r(etaG, 4)} %</b>`],
      ], 'mono-cells'));
  };
  grid.addEventListener('input', run);
  run();
  return el('div', { class: 'hw-calc' }, grid, out);
}

// ------------------------------------------------------------------ sections: motor
const sAnatomy = () => [
  anatomyViewer({ figure: dcFigure(), parts: DC_PARTS, prompt: 'Tap any part of the machine, or a name in the list, to see what it does.' }),
  el('div', { class: 'hw-grid' },
    card('Terminal marks', table(['Winding', 'IEC 60034-8', 'Older marks'], [['Armature', 'A1–A2', 'A–AA'], ['Shunt field', 'E1–E2', 'Z–ZZ'], ['Series field', 'D1–D2', 'Y–YY'], ['Separately excited field', 'F1–F2', '—'], ['Interpole', 'B1–B2', '—']]),
      el('p', { class: 'hint' }, 'Check your machine\'s terminal board: many lab machines still carry the older marks.')),
    card('Types by excitation', ul(['<b>Separately excited</b>: field fed from a separate supply.', '<b>Shunt</b>: field across the armature. Nearly constant speed (motor) or voltage (generator).', '<b>Series</b>: field in series with the armature. High starting torque; never run a series motor without load.', '<b>Compound</b>: both, cumulative or differential.'])))
];

const sMotorTheory = () => [el('div', { class: 'hw-grid' },
  card('Working principle',
    P('A current-carrying conductor in a magnetic field feels a force F = B I l (Fleming\'s left-hand rule). The forces on the armature conductors produce torque, and the commutator keeps that torque in one direction as the armature turns.'),
    formula([['Torque', 'Tₐ = 0.159 P Φ Z Iₐ / A ∝ Φ Iₐ'], ['Back EMF', 'E<sub>b</sub> = P Φ Z N / (60 A)'], ['Voltage equation', 'V = E<sub>b</sub> + Iₐ Rₐ'], ['Speed', 'N ∝ (V − Iₐ Rₐ) / Φ']])),
  card('Why a starter',
    P('At standstill the back EMF is zero, so only the small armature resistance limits the current: Iₐ = V / Rₐ. For 220 V and Rₐ = 0.6 Ω that is about 370 A, many times rated. The starter puts resistance in series with the armature and cuts it out step by step as the speed, and with it E<sub>b</sub>, builds up.'),
    table(['Part', 'Job'], [
      ['Starting resistance (studs)', 'Limits the starting current; cut out as the handle moves to RUN.'],
      ['NVC (no-volt coil)', 'Holds the handle at RUN. The field current flows through it, so if the supply fails or the field circuit opens, the handle springs back to OFF. This protects against restarting without resistance and against run-away on an open field.'],
      ['OLR (overload release)', 'Carries the line current. On overload it shorts the NVC, and the handle returns to OFF.'],
    ])),
  card('Speed control of a shunt motor',
    table(['Method', 'How', 'Speed range', 'Note'], [
      ['Field control (flux)', 'Rheostat in series with the shunt field', '<b>Above</b> rated', 'Efficient: the field current is small.'],
      ['Armature control', 'Rheostat in series with the armature', '<b>Below</b> rated', 'Wasteful: the rheostat carries the full armature current.'],
      ['Voltage control', 'Vary the armature voltage (Ward-Leonard, converter)', 'Both', 'Smooth and efficient, but costly.'],
    ])),
  note('<b>Never open the field of a running shunt motor.</b> Φ falls to the residual value and the speed rises dangerously. Start with the field rheostat at <b>minimum</b> (full field) and the armature rheostat at <b>maximum</b>.', 'hw-caution'))];

const sSpeed = () => testSection({
  diagram: SPEED,
  gives: ['Speed against field current at constant armature voltage (field control)', 'Speed against armature voltage at constant field current (armature control)'],
  why: ['The <b>field rheostat</b> sits in series with the shunt field, between the starter\'s F terminal and E1. The <b>armature rheostat</b> sits in series with the armature, between the starter\'s A terminal and A1.', 'The field current passes through the starter\'s NVC, so an open field trips the starter.'],
  apparatus: [['Ammeter (armature)', 'PMMC', '0–10 A'], ['Ammeter (field)', 'PMMC', '0–1 A'], ['Voltmeter', 'PMMC', '0–300 V'], ['Field rheostat', 'Sliding', 'e.g. 400 Ω, 1 A'], ['Armature rheostat', 'Sliding', 'e.g. 50 Ω, 10 A'], ['Starter', '3-point', 'to suit the motor'], ['Tachometer', 'Digital or analog', '0–3000 rpm']],
  steps: ['Connect as shown. Set the field rheostat to <b>minimum</b> and the armature rheostat to <b>maximum</b>.', 'Close the DPST switch and move the starter handle slowly to RUN.', '<b>Field control:</b> cut the armature rheostat out fully. Increase the field resistance in steps; record I<sub>f</sub> and speed N each time.', '<b>Armature control:</b> keep the field current fixed. Increase the armature resistance in steps; record Vₐ (voltmeter) and N each time.', 'Return the rheostats to their starting positions and open the switch. The starter handle falls back by itself.'],
  obs: ['V (V)', 'I<sub>f</sub> (A)', 'Vₐ (V)', 'N (rpm)'],
  calc: [['Field control', 'plot N against I<sub>f</sub>: N rises as I<sub>f</sub> falls'], ['Armature control', 'plot N against Vₐ: nearly a straight line'], ['Speed ratio', 'N₂/N₁ = (E<sub>b2</sub>/E<sub>b1</sub>) × (Φ₁/Φ₂)']],
  caution: '<b>Caution:</b> do not raise the field resistance so far that the speed exceeds the machine\'s rated maximum.',
  extra: [card('Try it: speed control explorer', speedExplorer())],
});

const sSwin = () => testSection({
  diagram: SWIN,
  gives: ['Constant (no-load) losses: iron, friction and windage, and shunt field copper loss', 'Efficiency at any load, as motor or generator, without loading the machine'],
  why: ['The machine runs <b>light</b> (no load) as a motor at <b>rated voltage</b>, with the field rheostat set for <b>rated speed</b>. The input V I₀ then covers only the constant losses plus a tiny armature copper loss.', 'Rₐ is measured separately: pass a known DC current through the armature from a low-voltage supply (machine at rest) and use Rₐ = V / I.'],
  apparatus: [['Line ammeter', 'PMMC', '0–5 A'], ['Field ammeter', 'PMMC', '0–1 A'], ['Voltmeter', 'PMMC', '0–300 V'], ['Field rheostat', 'Sliding', 'e.g. 400 Ω, 1 A'], ['Starter', '3-point', '—'], ['Tachometer', '—', '0–3000 rpm']],
  steps: ['Connect as shown, with no load on the shaft and the field rheostat at minimum.', 'Close the switch and start the motor with the starter.', 'Adjust the field rheostat until the motor runs at rated speed.', 'Record V, I₀ and I<sub>sh</sub>.', 'Stop the motor. Measure Rₐ by the voltmeter–ammeter method.'],
  obs: ['V (V)', 'I₀ (A)', 'I<sub>sh</sub> (A)', 'N (rpm)'],
  calc: [['No-load armature current', 'I<sub>a0</sub> = I₀ − I<sub>sh</sub>'], ['Constant losses', 'W<sub>c</sub> = V I₀ − I<sub>a0</sub>² Rₐ'], ['Motor at line current I', 'η = (V I − W<sub>c</sub> − (I − I<sub>sh</sub>)² Rₐ) / V I'], ['Generator at output current I', 'η = V I / (V I + W<sub>c</sub> + (I + I<sub>sh</sub>)² Rₐ)']],
  extra: [card('Efficiency calculator', swinCalc()), card('Limits of the test', ul(['Iron loss is taken as constant, but armature reaction distorts the flux at full load and raises it.', 'Not suitable for series motors: they cannot run safely at no load.', 'Temperature rise on load raises Rₐ, which the test ignores.']))],
});

const MOTOR_VIVA = [
  ['What is back EMF?', 'The EMF induced in the motor armature as it rotates in the field. It opposes the applied voltage: E<sub>b</sub> = V − Iₐ Rₐ. It makes the motor self-regulating, drawing just enough current for the load.'],
  ['Why is a starter needed for a DC motor?', 'At standstill E<sub>b</sub> = 0, so Iₐ = V / Rₐ, which is many times rated and would damage the armature and commutator. The starter limits the current until the back EMF builds up.'],
  ['What do the NVC and OLR do in a 3-point starter?', 'The NVC holds the handle at RUN and releases it if the supply fails or the field opens. The OLR trips on overload by shorting the NVC.'],
  ['Why is the field rheostat kept at minimum while starting?', 'Maximum field current gives maximum flux, so the motor develops the needed torque with less armature current and starts at a safe speed.'],
  ['What happens if the shunt field opens while the motor runs?', 'Flux falls to the residual value, N ∝ E<sub>b</sub>/Φ shoots up and the armature current rises. In a 3-point starter the NVC releases and stops the motor.'],
  ['Why does field control give speeds above rated?', 'Adding field resistance reduces I<sub>f</sub> and Φ. Since N ∝ 1/Φ, the speed rises. The field cannot be strengthened beyond full field, so this method only raises speed.'],
  ['Why is armature control wasteful?', 'The rheostat carries the full armature current, so a large I²R loss is dissipated in it.'],
  ['Why must a series motor never be started without load?', 'At no load the current, and so the flux, is very small. Speed ∝ 1/Φ becomes dangerously high.'],
  ['What is the 4-point starter\'s advantage?', 'Its NVC is connected across the supply through a resistance, not in series with the field. Wide field control is then possible without the handle being released.'],
  ['What does Swinburne\'s test give, and what is its limitation?', 'It gives the constant losses and so the efficiency at any load without actually loading the machine. It ignores the extra iron loss due to armature reaction on load and cannot be used for series motors.'],
  ['Why are the brushes made of carbon?', 'Carbon is self-lubricating, wears the commutator little, and its contact resistance helps commutation.'],
  ['What is the function of interpoles?', 'They neutralise the reactance voltage in the commutating coils, so there is no sparking at the brushes.'],
  ['What is armature reaction?', 'The effect of the armature\'s own flux on the main field: it distorts the field and shifts the magnetic neutral axis, and at high load it reduces the flux.'],
];

// ------------------------------------------------------------------ sections: generator
const sGenTheory = () => [el('div', { class: 'hw-grid' },
  card('Working principle',
    P('When the armature conductors are driven through the magnetic field, an EMF is induced in them (Faraday\'s law; Fleming\'s right-hand rule gives the direction). The EMF in each conductor alternates, and the commutator makes the output at the brushes unidirectional.'),
    formula([['EMF equation', 'E<sub>g</sub> = P Φ Z N / (60 A)'], ['Shunt generator', 'Iₐ = I<sub>L</sub> + I<sub>sh</sub>,  V = E<sub>g</sub> − Iₐ Rₐ'], ['Lap / wave', 'A = P (lap),  A = 2 (wave)']])),
  card('Voltage build-up (self-excitation)',
    P('A self-excited shunt generator starts from the small residual flux in its poles. The residual EMF drives a small field current, which strengthens the flux, which raises the EMF, and so on until the OCC meets the field-resistance line.'),
    ul(['There must be <b>residual magnetism</b> in the poles.', 'The field must be connected so that its MMF <b>aids</b> the residual flux.', 'The field circuit resistance must be <b>below the critical resistance</b>.', 'The speed must be <b>above the critical speed</b> for that field resistance.'])),
  card('Characteristics',
    table(['Curve', 'Plot', 'Shows'], [
      ['Open-circuit (OCC, magnetisation)', 'E₀ against I<sub>f</sub> at constant speed, no load', 'Saturation of the iron; residual voltage; the critical resistance'],
      ['Internal', 'E<sub>g</sub> against Iₐ', 'Effect of armature reaction'],
      ['External (load)', 'V against I<sub>L</sub>', 'Terminal voltage falls with load'],
    ])),
  card('Why the terminal voltage falls on load', ol(['The armature resistance drop Iₐ Rₐ.', 'Armature reaction weakens the flux.', 'The lower terminal voltage reduces the field current, which reduces the flux further.'])))];

const sOCC = () => testSection({
  diagram: OCC,
  gives: ['The open-circuit (magnetisation) characteristic E₀ against I<sub>f</sub>', 'The residual voltage', 'The critical field resistance: the slope of the tangent to the straight initial part of the OCC'],
  why: ['The field is <b>separately excited</b> through a rheostat used as a <b>potential divider</b>, so I<sub>f</sub> can be varied smoothly from zero upward.', 'The prime mover runs the generator at <b>constant rated speed</b>. The generator delivers no load, so the voltmeter reads the generated EMF.'],
  apparatus: [['Field ammeter', 'PMMC', '0–1 A'], ['Voltmeter', 'PMMC', '0–300 V'], ['Rheostat', 'Potential divider', 'e.g. 400 Ω, 1.7 A'], ['Tachometer', '—', '0–3000 rpm'], ['Prime mover', 'DC shunt motor with starter', 'see DC shunt motor']],
  steps: ['Connect as shown, with the divider slider at the zero-voltage end.', 'Start the prime mover and bring the generator to rated speed. Keep it constant throughout.', 'With the field switch open, note the <b>residual voltage</b>.', 'Close the field switch. Increase I<sub>f</sub> in steps and record I<sub>f</sub> and E₀ each time, up to about 1.2× rated voltage.', 'Reduce I<sub>f</sub> in steps, <b>without going back up</b>, to observe hysteresis (the descending curve lies higher).', 'Bring the slider to zero, open the switches and stop the prime mover.'],
  obs: ['I<sub>f</sub> (A)', 'E₀ rising (V)', 'E₀ falling (V)', 'N (rpm)'],
  calc: [['Critical resistance', 'R<sub>c</sub> = slope of the tangent to the initial straight part of the OCC'], ['Critical speed', 'N<sub>c</sub> = N × R<sub>f</sub> / R<sub>c</sub>'], ['EMF at another speed', 'E₂ = E₁ × N₂ / N₁ (same I<sub>f</sub>)']],
  caution: '<b>Caution:</b> change I<sub>f</sub> in one direction only on each branch. Going back and forth gives minor hysteresis loops and wrong points.',
  extra: [card('Try it: voltage build-up explorer', buildUpExplorer())],
});

const sLoad = () => testSection({
  diagram: LOAD,
  gives: ['The external characteristic: terminal voltage V against load current I<sub>L</sub>', 'The internal characteristic, once Rₐ is known: E<sub>g</sub> = V + Iₐ Rₐ, with Iₐ = I<sub>L</sub> + I<sub>sh</sub>'],
  why: ['The field is connected <b>across the armature</b> through a field rheostat (self-excited shunt). The load is switched in through a DPST switch and an ammeter.', 'The voltmeter reads the terminal voltage. With the switch closed and every lamp off, it reads the no-load voltage.'],
  apparatus: [['Load ammeter', 'PMMC', '0–10 A'], ['Field ammeter', 'PMMC', '0–1 A'], ['Voltmeter', 'PMMC', '0–300 V'], ['Field rheostat', 'Sliding', 'e.g. 400 Ω, 1 A'], ['Load', 'Lamp or resistive bank', 'to rated current'], ['Prime mover', 'DC motor with starter', '—']],
  steps: ['Connect as shown, with every lamp off and the field rheostat at maximum.', 'Run the generator at rated speed. Reduce the field resistance until the voltage builds up to rated value.', 'If it does not build up, check: the speed; the field resistance (below critical); the field connections (reverse E1–E2 if the field opposes the residual flux).', 'Close the DPST switch. Switch the lamps on one by one, keeping the speed constant, and record V, I<sub>L</sub> and I<sub>f</sub> each time.', 'Switch the load off, then the field, and stop the prime mover.'],
  obs: ['I<sub>L</sub> (A)', 'V (V)', 'I<sub>f</sub> (A)', 'N (rpm)'],
  calc: [['Armature current', 'Iₐ = I<sub>L</sub> + I<sub>sh</sub>'], ['Generated EMF', 'E<sub>g</sub> = V + Iₐ Rₐ'], ['Regulation', '% = (V₀ − V<sub>FL</sub>) / V<sub>FL</sub> × 100']],
  caution: '<b>Caution:</b> do not exceed rated armature current. A shunt generator\'s voltage collapses on very heavy load, but switching suddenly into a short is still harmful.',
});

const GEN_VIVA = [
  ['What is residual magnetism and why is it needed?', 'The small flux left in the poles after the field current is removed. A self-excited generator needs it to begin building up voltage.'],
  ['State the conditions for voltage build-up in a shunt generator.', 'Residual magnetism; field MMF aiding the residual flux; field resistance below critical; speed above critical.'],
  ['What is critical field resistance?', 'The field-circuit resistance above which the generator fails to build up. It is the slope of the tangent to the initial straight part of the OCC at that speed.'],
  ['What is critical speed?', 'The speed at which the given field resistance just equals the critical resistance. Below it, the generator cannot build up.'],
  ['Why is the OCC not a straight line?', 'The iron saturates at higher field currents, so flux, and EMF, rise more slowly.'],
  ['Why doesn\'t the OCC start at zero?', 'Residual magnetism gives a small EMF even at zero field current.'],
  ['Why are the rising and falling OCC curves different?', 'Hysteresis: for the same field current, the flux is higher on the falling branch.'],
  ['Why is the field separately excited for the OCC test?', 'So that I<sub>f</sub> can be varied independently of the armature voltage, from zero upward, for a complete curve.'],
  ['Why does the terminal voltage of a shunt generator fall with load?', 'Armature resistance drop, armature reaction, and the reduced field current that follows the lower terminal voltage.'],
  ['What will you do if the generator fails to build up?', 'Check the speed; reduce the field resistance; reverse the field connections; if residual magnetism is lost, flash the field briefly from a DC supply.'],
  ['What is the function of the commutator in a generator?', 'It converts the alternating EMF induced in the armature conductors into a unidirectional voltage at the brushes.'],
  ['Why is the potential divider used for the OCC test?', 'It lets the field voltage, and so I<sub>f</sub>, be varied smoothly from zero to full value. A series rheostat cannot bring I<sub>f</sub> down to zero.'],
];

export const motor = {
  id: 'dc-motor',
  title: 'DC shunt motor',
  group: 'DC machines',
  sub: 'Anatomy · starter · speed control · Swinburne',
  aim: 'Know the parts of a DC machine, start a shunt motor safely with a 3-point starter, control its speed, and find its efficiency by Swinburne\'s test.',
  sections: [
    { id: 'anatomy', label: 'Anatomy', render: sAnatomy },
    { id: 'theory', label: 'Theory & starter', render: sMotorTheory },
    { id: 'speed', label: 'Speed control', render: sSpeed },
    { id: 'swinburne', label: 'Swinburne\'s test', render: sSwin },
    { id: 'viva', label: 'Viva', render: () => vivaList(MOTOR_VIVA) },
  ],
};

export const generator = {
  id: 'dc-generator',
  title: 'DC shunt generator',
  group: 'DC machines',
  sub: 'OCC · critical resistance · load test',
  aim: 'Plot the open-circuit characteristic of a DC shunt generator, find its critical field resistance, and take its load characteristic.',
  sections: [
    { id: 'theory', label: 'Theory', render: () => [...sGenTheory(), el('p', { class: 'hw-lead' }, el('a', { href: '#dc-motor/anatomy' }, 'Parts of a DC machine → DC shunt motor, Anatomy'))] },
    { id: 'occ', label: 'OCC test', render: sOCC },
    { id: 'load', label: 'Load test', render: sLoad },
    { id: 'viva', label: 'Viva', render: () => vivaList(GEN_VIVA) },
  ],
};
