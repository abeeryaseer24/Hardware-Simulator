// Single-phase transformer: anatomy, theory, open-circuit, short-circuit and polarity tests,
// a results calculator, viva questions and a revision sheet.
//
// Wiring follows the standard laboratory arrangements found in the usual EEE texts
// (B. L. Theraja, Electrical Technology Vol. II; P. S. Bimbhra, Electrical Machinery;
// J. B. Gupta; Chapman, Electric Machinery Fundamentals): OC test on the LV side with HV
// open and a low power factor wattmeter; SC test on the HV side with LV shorted and the
// variac starting from zero; polarity test with one HV and one LV terminal linked.
import { el, svg } from '../shared/site.js';
import { wiringViewer, Y1, Y2 } from './wiring.js';
import { anatomyViewer } from './anatomy.js';

// rating used for the worked numbers and meter ranges
const R = { S: 1000, hv: 230, lv: 115 };
const I_HV = R.S / R.hv, I_LV = R.S / R.lv;   // 4.35 A, 8.70 A

// ------------------------------------------------------------------ small helpers
const P = (...t) => el('p', {}, ...t);
const card = (title, ...kids) => el('section', { class: 'hw-card' }, title ? el('h3', {}, title) : null, ...kids);
const ol = (items) => el('ol', {}, ...items.map(i => el('li', { html: i })));
const ul = (items) => el('ul', {}, ...items.map(i => el('li', { html: i })));
const formula = (rows) => el('div', { class: 'hw-formulas' }, ...rows.map(([k, v]) => el('div', { class: 'hw-f' }, el('span', { html: k }), el('code', { html: v }))));
const table = (head, rows, cls = '') => el('div', { class: 'hw-tablewrap' }, el('table', { class: 'table ' + cls },
  el('thead', {}, el('tr', {}, ...head.map(h => el('th', { html: h })))),
  el('tbody', {}, ...rows.map(r => el('tr', {}, ...r.map(c => el('td', { html: c })))))));
const note = (html, cls = '') => el('div', { class: 'note ' + cls, html });

// ------------------------------------------------------------------ wiring diagrams
const LEFT = (x) => [
  { type: 'supply', id: 'S', x },
  { type: 'dpst', id: 'Q', x: x + 150 },
  { type: 'variac', id: 'T', x: x + 320 },
];
const CHAIN = [
  { a: 'S.L', b: 'Q.inL', kind: 'series' },
  { a: 'S.N', b: 'Q.inN', kind: 'return' },
  { a: 'Q.outL', b: 'T.inL', kind: 'series' },
  { a: 'Q.outN', b: 'T.inN', kind: 'return' },
];

const OC = {
  title: 'Open-circuit test wiring: supply to LV side, HV open',
  w: 1220, h: 520,
  parts: [
    ...LEFT(30),
    { type: 'meter', id: 'A', letter: 'A', cx: 575, cy: Y1, range: 'MI 0–1 A' },
    { type: 'wattmeter', id: 'W', x: 672, range: 'LPF 150 V, 1 A' },
    { type: 'meter', id: 'V', letter: 'V', v: true, cx: 920, cy: 290, range: 'MI 0–150 V' },
    { type: 'transformer', id: 'X', x: 980, sub: '230/115 V, 1 kVA', left: { t: ['a1', 'a2'], v: '115 V' }, right: { t: ['A1', 'A2'], v: '230 V', hv: true } },
  ],
  wires: [
    ...CHAIN,
    { a: 'T.outL', b: 'A.p', kind: 'series' },
    { a: 'A.n', b: 'W.M', kind: 'series' },
    { a: 'W.C', b: 'W.M', kind: 'link', via: [[712, 290], [660, 290]], note: 'joins the pressure coil to the supply side of the current coil' },
    { a: 'W.L', b: 'X.a1', kind: 'series' },
    { a: 'T.outN', b: 'X.a2', kind: 'return' },
    { a: 'W.V', b: 'X.a2', kind: 'volt', via: [[792, 480], [980, 480]], note: 'pressure coil across the LV winding' },
    { a: 'V.p', b: 'X.a1', kind: 'volt', via: [[920, 195], [980, 195]] },
    { a: 'V.n', b: 'X.a2', kind: 'volt', via: [[920, 390], [980, 390]] },
  ],
};

const SC = {
  title: 'Short-circuit test wiring: supply to HV side, LV shorted',
  w: 1250, h: 520,
  parts: [
    ...LEFT(30),
    { type: 'meter', id: 'A', letter: 'A', cx: 575, cy: Y1, range: 'MI 0–5 A' },
    { type: 'wattmeter', id: 'W', x: 672, range: 'UPF 75 V, 5 A' },
    { type: 'meter', id: 'V', letter: 'V', v: true, cx: 920, cy: 290, range: 'MI 0–30 V' },
    { type: 'transformer', id: 'X', x: 980, sub: '230/115 V, 1 kVA', left: { t: ['A1', 'A2'], v: '230 V', hv: true }, right: { t: ['a1', 'a2'], v: '115 V' } },
  ],
  wires: [
    ...CHAIN,
    { a: 'T.outL', b: 'A.p', kind: 'series' },
    { a: 'A.n', b: 'W.M', kind: 'series' },
    { a: 'W.C', b: 'W.M', kind: 'link', via: [[712, 290], [660, 290]], note: 'joins the pressure coil to the supply side of the current coil' },
    { a: 'W.L', b: 'X.A1', kind: 'series' },
    { a: 'T.outN', b: 'X.A2', kind: 'return' },
    { a: 'W.V', b: 'X.A2', kind: 'volt', via: [[792, 480], [980, 480]], note: 'pressure coil across the HV winding' },
    { a: 'V.p', b: 'X.A1', kind: 'volt', via: [[920, 195], [980, 195]] },
    { a: 'V.n', b: 'X.A2', kind: 'volt', via: [[920, 390], [980, 390]] },
    { a: 'X.a1', b: 'X.a2', kind: 'link', via: [[1225, Y1], [1225, Y2]], note: 'a short, thick copper link across the LV winding' },
  ],
};

const POL = {
  title: 'Polarity test wiring: A2 linked to a2, voltmeters V1, V2 and V3',
  w: 1110, h: 530,
  parts: [
    ...LEFT(30),
    { type: 'meter', id: 'V1', name: 'Voltmeter V1', letter: 'V1', v: true, cx: 600, cy: 290, range: '0–300 V' },
    { type: 'transformer', id: 'X', x: 720, title: false, left: { t: ['A1', 'A2'], v: '230 V', hv: true }, right: { t: ['a1', 'a2'], v: '115 V' } },
    { type: 'meter', id: 'V2', name: 'Voltmeter V2', letter: 'V2', v: true, cx: 1030, cy: 290, range: '0–150 V' },
    { type: 'meter', id: 'V3', name: 'Voltmeter V3', letter: 'V3', cx: 820, cy: 60, title: false },
  ],
  wires: [
    ...CHAIN,
    { a: 'T.outL', b: 'X.A1', kind: 'series' },
    { a: 'T.outN', b: 'X.A2', kind: 'return' },
    { a: 'V1.p', b: 'X.A1', kind: 'volt', via: [[600, 195], [720, 195]] },
    { a: 'V1.n', b: 'X.A2', kind: 'volt', via: [[600, 390], [720, 390]] },
    { a: 'X.A2', b: 'X.a2', kind: 'link', via: [[720, 495], [920, 495]], note: 'joins one HV and one LV terminal' },
    { a: 'V2.p', b: 'X.a1', kind: 'volt', via: [[1030, 195], [920, 195]] },
    { a: 'V2.n', b: 'X.a2', kind: 'volt', via: [[1030, 390], [920, 390]] },
    { a: 'V3.p', b: 'X.A1', kind: 'volt', via: [[720, 60]] },
    { a: 'V3.n', b: 'X.a1', kind: 'volt', via: [[920, 60]] },
  ],
};

// ------------------------------------------------------------------ anatomy figure
function anatomyFigure() {
  const s = svg('svg', { viewBox: '0 0 680 470', class: 'an-svg', role: 'img', 'aria-label': 'Single-phase core-type transformer, front view' });
  s.innerHTML = `
  <defs>
    <pattern id="lamH" width="8" height="6" patternUnits="userSpaceOnUse"><rect width="8" height="6" class="an-steel"/><path d="M0 5.5H8" class="an-lam"/></pattern>
    <pattern id="lamV" width="6" height="8" patternUnits="userSpaceOnUse"><rect width="6" height="8" class="an-steel"/><path d="M5.5 0V8" class="an-lam"/></pattern>
    <linearGradient id="cu" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e0a060"/><stop offset=".5" stop-color="#b8692a"/><stop offset="1" stop-color="#7d4118"/></linearGradient>
    <marker id="fluxArrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="an-flux-head"/></marker>
  </defs>
  <g data-part="clamps" class="an-p">
    <rect x="140" y="56" width="400" height="12" class="an-clamp"/><rect x="140" y="402" width="400" height="12" class="an-clamp"/>
    <circle cx="156" cy="62" r="6" class="an-bolt"/><circle cx="524" cy="62" r="6" class="an-bolt"/><circle cx="156" cy="408" r="6" class="an-bolt"/><circle cx="524" cy="408" r="6" class="an-bolt"/>
  </g>
  <g data-part="yoke" class="an-p">
    <rect x="150" y="70" width="380" height="70" fill="url(#lamH)" class="an-core"/>
    <rect x="150" y="330" width="380" height="70" fill="url(#lamH)" class="an-core"/>
  </g>
  <g data-part="limb" class="an-p">
    <rect x="150" y="140" width="80" height="190" fill="url(#lamV)" class="an-core"/>
    <rect x="450" y="140" width="80" height="190" fill="url(#lamV)" class="an-core"/>
  </g>
  <g data-part="insulation" class="an-p">
    <rect x="138" y="162" width="104" height="146" class="an-ins"/>
    <rect x="438" y="162" width="104" height="146" class="an-ins"/>
  </g>
  <g data-part="primary" class="an-p">
    ${Array.from({ length: 14 }, (_, i) => `<rect x="128" y="${175 + i * 8.6}" width="124" height="7.4" class="an-turn"/>`).join('')}
    <path d="M128 179 H56" class="an-wire"/><path d="M128 291 H56" class="an-wire"/>
  </g>
  <g data-part="secondary" class="an-p">
    ${Array.from({ length: 8 }, (_, i) => `<rect x="426" y="${175 + i * 15}" width="128" height="13" class="an-turn"/>`).join('')}
    <path d="M554 182 H624" class="an-wire an-wire--thick"/><path d="M554 288 H624" class="an-wire an-wire--thick"/>
  </g>
  <g data-part="hvterm" class="an-p">
    <rect x="20" y="150" width="36" height="170" class="an-board"/>
    <circle cx="38" cy="179" r="8" class="an-post"/><circle cx="38" cy="291" r="8" class="an-post"/>
    <text x="38" y="207" class="an-tl">A1</text><text x="38" y="319" class="an-tl">A2</text>
  </g>
  <g data-part="lvterm" class="an-p">
    <rect x="624" y="150" width="36" height="170" class="an-board"/>
    <circle cx="642" cy="182" r="8" class="an-post"/><circle cx="642" cy="288" r="8" class="an-post"/>
    <text x="642" y="210" class="an-tl">a1</text><text x="642" y="316" class="an-tl">a2</text>
  </g>
  <g data-part="leakage" class="an-p an-leak">
    <path d="M128 172 C 92 190, 92 280, 128 298" class="an-leakline"/>
    <path d="M554 172 C 590 190, 590 280, 554 298" class="an-leakline"/>
  </g>
  <g data-part="flux" class="an-p an-fluxg">
    <rect x="190" y="105" width="300" height="260" class="an-fluxline" marker-mid="url(#fluxArrow)"/>
    <path d="M190 260 V215" class="an-fluxline an-fluxdir" marker-end="url(#fluxArrow)"/>
    <path d="M490 215 V260" class="an-fluxline an-fluxdir" marker-end="url(#fluxArrow)"/>
    <text x="340" y="232" class="an-cap an-cap--flux">Φ</text>
  </g>
  <g data-part="laminations" class="an-p">
    ${Array.from({ length: 6 }, (_, i) => `<path d="M${572 + i * 4} ${402 - i * 5} h70 l-14 22 h-70 z" class="an-sheet"/>`).join('')}
    <text x="606" y="452" class="an-cap">0.35 mm sheets</text>
  </g>
  <text x="38" y="340" class="an-cap">HV 230 V</text>
  <text x="642" y="340" class="an-cap">LV 115 V</text>
  <text x="340" y="190" class="an-cap an-cap--dim">window</text>`;
  return s;
}

const ANATOMY = {
  yoke: { name: 'Yokes', badge: [340, 105],
    fn: 'Join the two limbs at the top and bottom so the flux has a complete, low-reluctance closed path.',
    where: 'The horizontal top and bottom parts of the core.',
    connects: 'No electrical connection. Part of the magnetic circuit only.',
    build: 'Laminated silicon steel like the limbs. The joints with the limbs are staggered (interleaved) layer by layer so the air gap, and with it the magnetising current, stays small.' },
  limb: { name: 'Limbs (legs)', badge: [490, 157],
    fn: 'Carry the windings. The flux set up by the primary runs up one limb, across a yoke and down the other, linking both windings.',
    where: 'The two vertical parts of the core, inside the windings.',
    connects: 'No electrical connection. The core and frame are earthed for safety.',
    build: 'Stacked laminations. In a real core-type transformer each limb carries half of both windings, LV inside and HV outside, to cut leakage. Here primary and secondary are drawn on separate limbs to keep the picture clear.' },
  laminations: { name: 'Laminations', badge: [592, 386],
    fn: 'Thin, insulated sheets break up the paths of eddy currents, so eddy-current loss (which rises with the square of thickness) stays small.',
    where: 'The whole core is built from them.',
    connects: 'Each sheet is insulated from the next by a thin varnish or oxide coat.',
    build: 'Cold-rolled grain-oriented (CRGO) silicon steel, about 0.35 to 0.5 mm thick. About 3 to 4 % silicon raises resistivity (less eddy loss) and narrows the hysteresis loop (less hysteresis loss).' },
  primary: { name: 'Primary winding', badge: [190, 236],
    fn: 'Takes power from the AC supply and sets up the alternating flux in the core. Its induced EMF is E₁ = 4.44 f N₁ Φm.',
    where: 'Wound on the core limb, over the insulation former.',
    connects: 'Ends brought out to the terminals. "Primary" means whichever side the supply is connected to.',
    build: 'Enamelled copper wire. Here the primary is the HV side: more turns of thinner wire, because it carries the smaller current.' },
  secondary: { name: 'Secondary winding', badge: [490, 236],
    fn: 'The changing flux induces E₂ = 4.44 f N₂ Φm in it, and it delivers power to the load. V₁/V₂ ≈ N₁/N₂ = I₂/I₁.',
    where: 'Wound on the core, linked by the same mutual flux as the primary.',
    connects: 'Ends brought out to the terminals, then to the load.',
    build: 'Here the secondary is the LV side: fewer turns of thicker wire, because it carries the larger current.' },
  insulation: { name: 'Insulation and former', badge: [252, 168],
    fn: 'Withstands the voltage between turns, between the windings, and between the windings and the earthed core.',
    where: 'Between core and winding (former), between layers, and between LV and HV.',
    connects: 'Separates conductors. It carries no current.',
    build: 'Pressboard former, insulating paper or varnish between layers, and enamel on every wire. The LV winding sits next to the core because it needs less insulation from it.' },
  hvterm: { name: 'HV terminals A1, A2', badge: [38, 128],
    fn: 'Bring the HV winding out for connection. Marked A1–A2 (H1–H2 on ANSI nameplates).',
    where: 'Terminal board on the HV side.',
    connects: 'SC test: the supply goes here. OC test: left open, but rated HV appears here, so never touch it while the supply is on.',
    build: 'Brass studs on an insulating board.' },
  lvterm: { name: 'LV terminals a1, a2', badge: [642, 128],
    fn: 'Bring the LV winding out for connection. Marked a1–a2 (X1–X2 on ANSI nameplates).',
    where: 'Terminal board on the LV side.',
    connects: 'OC test: the supply goes here. SC test: shorted with a thick link.',
    build: 'Heavier studs, because the LV side carries the larger current.' },
  clamps: { name: 'Clamping frame and bolts', badge: [540, 46],
    fn: 'Hold the laminations tight, which cuts hum and vibration, and hold the windings against the forces of a short circuit.',
    where: 'Steel channels across the top and bottom yokes.',
    connects: 'Bolted to the frame, which is earthed.',
    build: 'Bolts through the core are insulated from the laminations. Bare bolts would short the sheets together and let eddy currents flow again.' },
  flux: { name: 'Mutual flux Φ', badge: [340, 365],
    fn: 'The alternating flux in the core that links both windings and carries energy from primary to secondary.',
    where: 'Inside the core, around the window.',
    connects: 'Links N₁ and N₂ turns. Φm ≈ V₁ / (4.44 f N₁), so it is set by the supply voltage and stays almost the same from no load to full load. That is why core loss is constant.',
    build: 'Press "Show flux" to see it flow. It reverses direction every half cycle.' },
  leakage: { name: 'Leakage flux', badge: [96, 236],
    fn: 'The small part of each winding\'s flux that closes through air without linking the other winding.',
    where: 'In the air around each winding.',
    connects: 'Appears as leakage reactance X₁ and X₂ in the equivalent circuit. The SC test measures it as X₀₁.',
    build: 'Kept small by placing LV and HV concentric (one inside the other) or interleaved.' },
};

// ------------------------------------------------------------------ equivalent circuit
function equivCircuit() {
  const s = svg('svg', { viewBox: '0 0 640 250', class: 'hw-eq', role: 'img', 'aria-label': 'Approximate equivalent circuit referred to the primary' });
  const res = (x, y, vertical) => vertical
    ? `M${x} ${y} v10 l8 4 l-16 8 l16 8 l-16 8 l16 8 l-16 8 l8 4 v10`
    : `M${x} ${y} h10 l4 -8 l8 16 l8 -16 l8 16 l8 -16 l8 16 l4 -8 h10`;
  const ind = (x, y, vertical) => {
    let d = `M${x} ${y}`;
    if (vertical) { d += ' v10'; for (let i = 0; i < 4; i++) d += ' a7 7 0 0 1 0 14'; d += ' v10'; }
    else { d += ' h10'; for (let i = 0; i < 4; i++) d += ' a7 7 0 0 1 14 0'; d += ' h10'; }
    return d;
  };
  s.innerHTML = `
  <g class="eq-wire">
    <path d="M40 60 H250"/><path d="M326 60 H360"/><path d="M436 60 H600"/>
    <path d="M40 200 H600"/>
    <path d="M120 60 V96"/><path d="M120 172 V200"/><path d="M200 60 V96"/><path d="M200 172 V200"/>
  </g>
  <g class="eq-oc"><path d="${res(120, 96, true)}"/><path d="${ind(200, 96, true)}"/></g>
  <g class="eq-sc"><path d="${res(250, 60, false)}"/><path d="${ind(360, 60, false)}"/></g>
  <circle cx="40" cy="60" r="5" class="eq-t"/><circle cx="40" cy="200" r="5" class="eq-t"/>
  <circle cx="600" cy="60" r="5" class="eq-t"/><circle cx="600" cy="200" r="5" class="eq-t"/>
  <text x="96" y="140" class="eq-l eq-l--oc" text-anchor="end">R₀</text>
  <text x="222" y="140" class="eq-l eq-l--oc">X₀</text>
  <text x="288" y="40" class="eq-l eq-l--sc" text-anchor="middle">R₀₁</text>
  <text x="398" y="40" class="eq-l eq-l--sc" text-anchor="middle">X₀₁</text>
  <text x="26" y="136" class="eq-l" text-anchor="middle">V₁</text>
  <text x="616" y="136" class="eq-l" text-anchor="middle">V₂′</text>
  <text x="66" y="50" class="eq-s">I₁ →</text>
  <text x="140" y="88" class="eq-s">I_w</text><text x="210" y="88" class="eq-s">I_μ</text>
  <text x="520" y="50" class="eq-s">I₂′ →</text>
  <text x="130" y="232" class="eq-k eq-l--oc" text-anchor="middle">shunt branch · from the OC test</text>
  <text x="430" y="232" class="eq-k eq-l--sc" text-anchor="middle">series branch · from the SC test</text>`;
  return s;
}

// ------------------------------------------------------------------ calculator
function calculator() {
  const fields = [
    ['S', 'Rating (VA)', R.S], ['hv', 'HV rated voltage (V)', R.hv], ['lv', 'LV rated voltage (V)', R.lv],
    ['v0', 'OC: V₀ on LV (V)', 115], ['i0', 'OC: I₀ (A)', 0.35], ['w0', 'OC: W₀ (W)', 15],
    ['vsc', 'SC: Vsc on HV (V)', 12], ['isc', 'SC: Isc (A)', 4.35], ['wsc', 'SC: Wsc (W)', 28],
    ['x', 'Load (fraction of full load)', 1], ['pf', 'Load power factor', 0.8],
  ];
  const inputs = {};
  const grid = el('div', { class: 'hw-calc-in' });
  for (const [k, label, v] of fields) {
    const inp = el('input', { class: 'input mono', type: 'number', step: 'any', value: v, inputmode: 'decimal', 'aria-label': label });
    inputs[k] = inp;
    grid.append(el('label', { class: 'field' }, el('span', { html: label }), inp));
  }
  const lead = el('select', { class: 'input', 'aria-label': 'Lagging or leading' }, el('option', { value: 'lag' }, 'lagging'), el('option', { value: 'lead' }, 'leading'));
  grid.append(el('label', { class: 'field' }, el('span', {}, 'Power factor is'), lead));
  const out = el('div', { class: 'hw-calc-out' });
  const f = (v, d = 3) => (isFinite(v) ? +v.toPrecision(d) : '—');

  function run() {
    const g = Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, parseFloat(i.value)]));
    const a = g.hv / g.lv;                                   // HV/LV
    const pf0 = g.w0 / (g.v0 * g.i0), sin0 = Math.sqrt(Math.max(0, 1 - pf0 * pf0));
    const iw = g.i0 * pf0, im = g.i0 * sin0;
    const r0 = g.v0 / iw, x0 = g.v0 / im;                    // LV side
    const z01 = g.vsc / g.isc, r01 = g.wsc / (g.isc ** 2), x01 = Math.sqrt(Math.max(0, z01 ** 2 - r01 ** 2)); // HV side
    const ihv = g.S / g.hv;
    const pcuFL = g.wsc * (ihv / g.isc) ** 2, pi = g.w0;
    const sinL = Math.sqrt(Math.max(0, 1 - g.pf * g.pf)) * (lead.value === 'lead' ? -1 : 1);
    const outP = g.x * g.S * g.pf, losses = pi + g.x * g.x * pcuFL;
    const eta = outP / (outP + losses) * 100;
    const xmax = Math.sqrt(pi / pcuFL);
    const etaMax = (xmax * g.S * g.pf) / (xmax * g.S * g.pf + 2 * pi) * 100;
    const reg = g.x * ihv * (r01 * g.pf + x01 * sinL) / g.hv * 100;
    const pfBad = !(pf0 > 0 && pf0 < 1);
    out.replaceChildren(
      el('div', { class: 'hw-calc-group' }, el('h4', {}, 'From the OC test (shunt branch)'),
        table(['Quantity', 'LV side', 'Referred to HV'], [
          ['No-load pf cos φ₀', f(pf0), ''],
          ['I<sub>w</sub> = I₀ cos φ₀', f(iw) + ' A', ''],
          ['I<sub>μ</sub> = I₀ sin φ₀', f(im) + ' A', ''],
          ['R₀ = V₀ / I<sub>w</sub>', f(r0) + ' Ω', f(r0 * a * a) + ' Ω'],
          ['X₀ = V₀ / I<sub>μ</sub>', f(x0) + ' Ω', f(x0 * a * a) + ' Ω'],
          ['Core loss P<sub>i</sub> ≈ W₀', f(pi) + ' W', ''],
        ], 'mono-cells')),
      el('div', { class: 'hw-calc-group' }, el('h4', {}, 'From the SC test (series branch)'),
        table(['Quantity', 'HV side', 'Referred to LV'], [
          ['Z₀₁ = Vsc / Isc', f(z01) + ' Ω', f(z01 / (a * a)) + ' Ω'],
          ['R₀₁ = Wsc / Isc²', f(r01) + ' Ω', f(r01 / (a * a)) + ' Ω'],
          ['X₀₁ = √(Z₀₁² − R₀₁²)', f(x01) + ' Ω', f(x01 / (a * a)) + ' Ω'],
          ['Full-load Cu loss', f(pcuFL) + ' W', ''],
          ['% impedance = Vsc / V<sub>rated</sub>', f(g.vsc / g.hv * 100 * (ihv / g.isc)) + ' %', ''],
        ], 'mono-cells')),
      el('div', { class: 'hw-calc-group' }, el('h4', {}, 'Performance at the chosen load'),
        el('div', { class: 'hw-kpis' },
          el('div', {}, el('span', {}, 'Efficiency η'), el('b', {}, f(eta, 4) + ' %')),
          el('div', {}, el('span', {}, 'Regulation'), el('b', {}, f(reg) + ' %')),
          el('div', {}, el('span', {}, 'η max at load'), el('b', {}, f(xmax) + ' × FL')),
          el('div', {}, el('span', {}, 'η max'), el('b', {}, f(etaMax, 4) + ' %')))),
      pfBad ? note('These OC readings give a power factor outside 0 to 1. Check V₀, I₀ and W₀.', 'hw-warn') : null);
  }
  grid.addEventListener('input', run);
  run();
  return el('div', { class: 'hw-calc' }, grid, out);
}

// ------------------------------------------------------------------ viva
const VIVA = [
  ['Why is the core laminated?', 'To reduce eddy-current loss. The thin sheets are insulated from each other, so the eddy-current paths are short and of high resistance. Eddy loss is proportional to the square of the lamination thickness.'],
  ['Why is silicon steel used for the core?', 'Silicon raises the resistivity (less eddy loss) and narrows the hysteresis loop (less hysteresis loss), while keeping the permeability high.'],
  ['Why is the OC test done on the LV side?', 'The rated LV voltage is lower, so it is easier to obtain from the variac and to measure with ordinary meters, and it is safer. The no-load current is small either way.'],
  ['Why is the SC test done on the HV side?', 'The rated current on the HV side is lower (4.35 A against 8.7 A for a 1 kVA, 230/115 V unit), so a smaller ammeter and supply will do. The voltage needed, 5 to 10 % of rated HV, is still large enough to measure accurately.'],
  ['Why is the OC wattmeter reading taken as core loss?', 'The no-load current is only 2 to 5 % of rated, so the copper loss I₀²R is negligible. Rated voltage is applied, so the flux and core loss are normal.'],
  ['Why is the SC wattmeter reading taken as copper loss?', 'Only 5 to 10 % of rated voltage is applied. Flux is proportional to voltage, and core loss falls roughly with its square, so it becomes negligible. Rated current flows, so the reading is the full-load copper loss.'],
  ['Why use a low power factor wattmeter in the OC test?', 'The no-load power factor is only about 0.1 to 0.3. A UPF wattmeter with rated current and voltage coils would barely move and read inaccurately. An LPF meter is calibrated to give full deflection at a low power factor.'],
  ['Why must the variac be at zero before switching on in the SC test?', 'The LV side is shorted, so only the small series impedance limits the current. Rated current flows at about 5 to 10 % of rated voltage. Full voltage would be a dead short and could destroy the winding and the meters.'],
  ['Why does a transformer draw current at no load?', 'To magnetise the core (I<sub>μ</sub>, lagging V by 90°) and to supply the core loss (I<sub>w</sub>, in phase with V). Together they make I₀.'],
  ['What happens if DC is applied to a transformer?', 'There is no changing flux, so no back-EMF. Only the small winding resistance limits the current, which becomes very large and burns the winding. A transformer transfers no power at DC.'],
  ['Why is a transformer rated in kVA, not kW?', 'Copper loss depends on current and core loss on voltage, neither on power factor. The maker does not know the load power factor, so the rating is the volt-amperes the transformer can carry.'],
  ['What is the condition for maximum efficiency?', 'Copper loss equals core loss. It happens at a load fraction x = √(P<sub>i</sub> / P<sub>cu,FL</sub>).'],
  ['Can voltage regulation be negative?', 'Yes. With a leading (capacitive) load the X sin φ term subtracts, and the full-load voltage can rise above the no-load voltage.'],
  ['What does the SC voltage tell you?', 'Vsc as a percentage of rated voltage is the per-unit (percentage) impedance. It fixes the fault current and decides how parallel transformers share load.'],
  ['Does a transformer change frequency?', 'No. Input and output frequency are the same. It changes only voltage and current levels.'],
  ['Why is core loss constant at all loads?', 'It depends on flux and frequency. Flux is set by the supply voltage, which stays constant, so core loss barely changes from no load to full load.'],
  ['How do you find the turns ratio during the OC test?', 'Connect a high-range voltmeter across the open HV terminals. At no load, a = V<sub>HV</sub> / V<sub>LV</sub> ≈ N<sub>HV</sub> / N<sub>LV</sub>.'],
  ['Why do the polarity test?', 'To know which terminals have the same instantaneous polarity. You need this before connecting transformers in parallel, in three-phase banks, or as instrument transformers.'],
  ['What is all-day efficiency?', 'Output energy divided by input energy over 24 hours (kWh). It matters for distribution transformers, which stay energised all day at varying load.'],
];

// ------------------------------------------------------------------ sections
function sAnatomy() {
  const fig = anatomyFigure();
  const fluxBtn = el('button', { type: 'button', class: 'btn btn--sm', 'aria-pressed': 'false', onclick: () => {
    const on = !fig.classList.contains('is-flux');
    fig.classList.toggle('is-flux', on);
    fluxBtn.setAttribute('aria-pressed', String(on));
    fluxBtn.textContent = on ? 'Hide flux' : 'Show flux';
  } }, 'Show flux');
  return [
    anatomyViewer({ figure: fig, parts: ANATOMY, extraToggles: [fluxBtn] }),
    el('div', { class: 'hw-grid' },
      card('Core type and shell type',
        table(['', 'Core type', 'Shell type'], [
          ['Windings', 'Surround the core limbs', 'The core surrounds the windings'],
          ['Magnetic paths', 'One', 'Two, in parallel (central limb carries full flux)'],
          ['Leakage', 'More', 'Less'],
          ['Typical use', 'High voltage, easier to insulate and repair', 'Low voltage, high current'],
        ])),
      card('On the nameplate',
        ul(['Rating in <b>kVA</b>, e.g. 1 kVA', 'Voltages, e.g. <b>230/115 V</b> (HV/LV)', 'Rated currents: S/V, so 4.35 A HV and 8.7 A LV for 1 kVA, 230/115 V', 'Frequency (50 Hz) and phases (1-φ)', 'Terminal marking: A1–A2 / a1–a2 (H1–H2 / X1–X2)'])))
  ];
}

function sTheory() {
  return [el('div', { class: 'hw-grid' },
    card('Working principle',
      P('An alternating voltage on the primary drives an alternating current, which sets up an alternating flux in the core. The same flux links the secondary, and by Faraday\'s law it induces an EMF there. This is mutual induction. Nothing moves, and the frequency does not change.'),
      formula([['EMF equation', 'E = 4.44 f N Φ<sub>m</sub>'], ['Turns ratio', 'a = N₁/N₂ = E₁/E₂ ≈ V₁/V₂ = I₂/I₁'], ['Ideal transformer', 'V₁ I₁ = V₂ I₂']])),
    card('At no load',
      P('The primary draws a small current I₀, typically 2 to 5 % of rated. It has two parts:'),
      formula([['Core-loss (working) part', 'I<sub>w</sub> = I₀ cos φ₀ (in phase with V)'], ['Magnetising part', 'I<sub>μ</sub> = I₀ sin φ₀ (lags V by 90°)'], ['No-load power', 'W₀ = V₁ I₀ cos φ₀ ≈ core loss']])),
    card('Losses',
      table(['Loss', 'Cause', 'Depends on', 'Measured by'], [
        ['Core (iron) loss P<sub>i</sub>', 'Hysteresis and eddy currents', 'Voltage and frequency: constant', 'OC test'],
        ['Copper loss P<sub>cu</sub>', 'I²R in the windings', 'Load current squared', 'SC test'],
      ])),
    card('Equivalent circuit (approximate, referred to primary)',
      equivCircuit(),
      P('The OC test gives the shunt branch R₀ ∥ X₀. The SC test gives the series branch R₀₁ + jX₀₁. To refer an impedance to the other side, multiply or divide by a², for example R₀₁ = R₁ + a²R₂.')),
    card('Efficiency',
      formula([['At load fraction x', 'η = x S cos φ / (x S cos φ + P<sub>i</sub> + x² P<sub>cu,FL</sub>)'], ['Maximum when', 'x² P<sub>cu,FL</sub> = P<sub>i</sub>, so x = √(P<sub>i</sub> / P<sub>cu,FL</sub>)']])),
    card('Voltage regulation',
      P('The change in secondary voltage from no load to full load, as a percentage of the no-load voltage.'),
      formula([['Definition', '% VR = (V<sub>NL</sub> − V<sub>FL</sub>) / V<sub>NL</sub> × 100'], ['Approximate', '% VR ≈ (I R₀₁ cos φ ± I X₀₁ sin φ) / V₁ × 100'], ['Sign', '+ for lagging pf, − for leading pf']])))];
}

function testSection({ diagram, gives, why, apparatus, steps, obs, calc, caution, extra }) {
  return [
    el('div', { class: 'hw-wiring' }, wiringViewer(diagram)),
    el('div', { class: 'hw-grid' },
      card('What it gives', ul(gives)),
      card('Why this way', ...why.map(t => P(...[el('span', { html: t })]))),
      card('Apparatus (1 kVA, 230/115 V)', table(['Item', 'Type', 'Range'], apparatus), el('p', { class: 'hint' }, 'Choose ranges from your own nameplate: rated current = kVA / V.')),
      card('Procedure', ol(steps)),
      card('Observation table', table(obs, [obs.map(() => ''), obs.map(() => '')], 'hw-obs')),
      card('Calculations', formula(calc)),
      caution ? note(caution, 'hw-caution') : null,
      ...(extra || [])),
  ];
}

const sOC = () => testSection({
  diagram: OC,
  gives: ['Core (iron) loss P<sub>i</sub>', 'No-load current I₀ and power factor cos φ₀', 'Shunt branch R₀ and X₀ of the equivalent circuit', 'Turns ratio, if a voltmeter is added across HV'],
  why: ['Supply on the <b>LV side</b> at rated LV voltage, <b>HV open</b>. Rated LV voltage is easier and safer to obtain and measure.', 'The no-load power factor is low (0.1 to 0.3), so a <b>low power factor (LPF) wattmeter</b> is used.'],
  apparatus: [
    ['Voltmeter', 'MI', '0–150 V'], ['Ammeter', 'MI', '0–1 A (I₀ ≈ 2–5 % of 8.7 A)'], ['Wattmeter', 'LPF', '150 V, 1 A'],
    ['Variac', '1-φ auto-transformer', '230 V / 0–270 V'], ['Switch', 'DPST with fuses', '—']],
  steps: ['Connect the circuit as shown. Leave the HV terminals open.', 'Set the variac to <b>zero</b>, then close the DPST switch.', 'Raise the voltage slowly until the voltmeter reads rated LV voltage (115 V).', 'Record V₀, I₀ and W₀.', 'Turn the variac back to zero and open the switch.'],
  obs: ['V₀ (V)', 'I₀ (A)', 'W₀ (W)', 'cos φ₀'],
  calc: [['Power factor', 'cos φ₀ = W₀ / (V₀ I₀)'], ['Working current', 'I<sub>w</sub> = I₀ cos φ₀'], ['Magnetising current', 'I<sub>μ</sub> = I₀ sin φ₀'], ['Core-loss resistance', 'R₀ = V₀ / I<sub>w</sub>'], ['Magnetising reactance', 'X₀ = V₀ / I<sub>μ</sub>'], ['Core loss', 'P<sub>i</sub> ≈ W₀']],
  caution: '<b>Caution:</b> the open HV terminals reach about 230 V while the LV side is energised. Do not touch them.',
});

const sSC = () => testSection({
  diagram: SC,
  gives: ['Full-load copper loss P<sub>cu,FL</sub>', 'Equivalent impedance Z₀₁, resistance R₀₁ and reactance X₀₁, referred to HV', 'Percentage impedance'],
  why: ['Supply on the <b>HV side</b>, <b>LV shorted</b> with a thick link. Rated HV current (4.35 A) is smaller than rated LV current (8.7 A).', 'Only 5 to 10 % of rated voltage is needed, so core loss is negligible. The power factor is fairly high, so a <b>UPF wattmeter</b> on a low voltage range is used.'],
  apparatus: [
    ['Voltmeter', 'MI', '0–30 V'], ['Ammeter', 'MI', '0–5 A (rated HV 4.35 A)'], ['Wattmeter', 'UPF', '75 V, 5 A'],
    ['Variac', '1-φ auto-transformer', '230 V / 0–270 V'], ['Switch', 'DPST with fuses', '—'], ['Short link', 'Thick copper', 'across a1–a2']],
  steps: ['Connect the circuit as shown and short the LV terminals with a thick link.', 'Set the variac to <b>zero</b>. This is essential. Then close the DPST switch.', 'Raise the voltage <b>very slowly</b> until the ammeter reads rated HV current (4.35 A).', 'Record Vsc, Isc and Wsc.', 'Turn the variac back to zero and open the switch.'],
  obs: ['Vsc (V)', 'Isc (A)', 'Wsc (W)'],
  calc: [['Impedance', 'Z₀₁ = Vsc / Isc'], ['Resistance', 'R₀₁ = Wsc / Isc²'], ['Reactance', 'X₀₁ = √(Z₀₁² − R₀₁²)'], ['Full-load Cu loss', 'P<sub>cu,FL</sub> = Wsc × (I<sub>rated</sub> / Isc)²']],
  caution: '<b>Caution:</b> never switch on with the variac turned up. With the LV side shorted, full voltage acts as a dead short.',
});

const sPol = () => [
  el('div', { class: 'hw-wiring' }, wiringViewer(POL)),
  el('div', { class: 'hw-grid' },
    card('Purpose', P('To find which HV and LV terminals have the same instantaneous polarity. You need this before parallel operation, three-phase connections, or using instrument transformers.')),
    card('Procedure', ol(['Link one HV terminal to one LV terminal: A2 to a2.', 'With the variac at zero, close the switch and apply a reduced voltage to the HV side.', 'Read V1 (across A1–A2), V2 (across a1–a2) and V3 (across A1–a1).', 'Turn the variac back to zero and switch off.'])),
    card('Result', table(['Reading', 'Polarity', 'Same polarity'], [['V3 = V1 − V2', '<b>Subtractive</b>', 'A1 and a1'], ['V3 = V1 + V2', '<b>Additive</b>', 'A1 and a2']]),
      P('Example: V1 = 100 V and V2 = 50 V. V3 = 50 V means subtractive, and V3 = 150 V means additive. Mark the terminals of the same polarity with dots.')),
    note('<b>Choose V3\'s range for V1 + V2</b>, in case the polarity turns out additive.', 'hw-caution')),
];

const sCalc = () => [
  el('p', { class: 'hw-lead' }, 'Enter your OC and SC readings to get the equivalent-circuit values, efficiency and regulation. The numbers already filled in are typical readings for a 1 kVA, 230/115 V transformer: replace them with your own.'),
  calculator(),
];

const sViva = () => [
  el('div', { class: 'hw-viva-bar' },
    el('button', { type: 'button', class: 'btn btn--sm', onclick: (e) => { const open = e.currentTarget.textContent === 'Open all answers'; e.currentTarget.textContent = open ? 'Close all answers' : 'Open all answers'; e.currentTarget.closest('.hw-pane').querySelectorAll('.hw-qa').forEach(d => { d.open = open; }); } }, 'Open all answers'),
    el('button', { type: 'button', class: 'btn btn--sm', onclick: () => window.print() }, 'Print revision sheet')),
  el('div', { class: 'hw-sheet' },
    el('h3', {}, 'Revision sheet: transformer tests'),
    table(['', 'Open-circuit test', 'Short-circuit test'], [
      ['Supply to', 'LV side, at rated voltage', 'HV side, at 5–10 % voltage'],
      ['Other side', 'Open', 'Shorted (thick link)'],
      ['Raise until', 'V = rated LV voltage', 'I = rated HV current'],
      ['Wattmeter', 'LPF', 'UPF, low voltage range'],
      ['Wattmeter reads', 'Core loss P<sub>i</sub>', 'Full-load copper loss'],
      ['Gives', 'R₀, X₀, I₀, cos φ₀', 'R₀₁, X₀₁, Z₀₁, % impedance'],
      ['Ammeter', 'Low range (2–5 % of rated)', 'Rated current'],
    ]),
    el('div', { class: 'hw-grid hw-grid--tight' },
      formula([['EMF', 'E = 4.44 f N Φ<sub>m</sub>'], ['Ratio', 'V₁/V₂ ≈ N₁/N₂ = I₂/I₁'], ['OC', 'cos φ₀ = W₀/(V₀I₀) · R₀ = V₀/I<sub>w</sub> · X₀ = V₀/I<sub>μ</sub>'], ['SC', 'Z₀₁ = V/I · R₀₁ = W/I² · X₀₁ = √(Z² − R²)']]),
      formula([['Efficiency', 'η = xS cos φ / (xS cos φ + P<sub>i</sub> + x²P<sub>cu</sub>)'], ['η max', 'P<sub>cu</sub> = P<sub>i</sub> · x = √(P<sub>i</sub>/P<sub>cu,FL</sub>)'], ['Regulation', '(IR cos φ ± IX sin φ)/V × 100'], ['Refer to HV', 'Z<sub>HV</sub> = a² Z<sub>LV</sub>']])),
    ul(['Variac at <b>zero</b> before every switch-on. This is critical in the SC test.', 'OC test: open HV terminals are live at rated HV.', 'Polarity: V3 = V1 − V2 → subtractive (A1, a1 alike); V3 = V1 + V2 → additive.'])),
  el('h3', { class: 'hw-h' }, 'Viva questions'),
  el('div', { class: 'hw-viva' }, ...VIVA.map(([q, a], i) => el('details', { class: 'hw-qa' }, el('summary', {}, el('span', { class: 'hw-qn' }, String(i + 1).padStart(2, '0')), q), el('p', { html: a })))),
];

export default {
  id: 'transformer',
  title: 'Single-phase transformer',
  group: 'Transformers',
  sub: 'Anatomy · OC · SC · polarity',
  aim: 'Know every part of a single-phase transformer, and wire and work out its open-circuit, short-circuit and polarity tests.',
  sections: [
    { id: 'anatomy', label: 'Anatomy', render: sAnatomy },
    { id: 'theory', label: 'Theory', render: sTheory },
    { id: 'oc', label: 'OC test', render: sOC },
    { id: 'sc', label: 'SC test', render: sSC },
    { id: 'polarity', label: 'Polarity test', render: sPol },
    { id: 'calc', label: 'Calculator', render: sCalc },
    { id: 'viva', label: 'Viva & revision', render: sViva },
  ],
};

export { I_HV, I_LV };
