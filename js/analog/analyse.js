// "Analyse" panel for the user's board: a live schematic drawn from the breadboard, a Bode
// plot of the circuit on the board (small-signal AC analysis at its operating point), and a
// curve tracer for single parts. All of them use the same circuit model as the bench.
import { el, fmtSI } from '../shared/site.js';
import { boardSchematic } from './liveschem.js';
import { AnalogTrainer, partLabel } from './atrainer.js';
import { Circuit, acSweep } from './engine.js';
import { drawPlot } from './plot.js';

const cols = (host) => Math.max(2, Math.min(4, Math.floor((host.clientWidth || 300) / 150)));

// ---------------------------------------------------------------- Bode plot
export function bode(data, { f0 = 10, f1 = 1e6, perDecade = 20 } = {}) {
  const t = new AnalogTrainer();
  t.load(data);
  if (!t.settings.power) return { error: 'Switch the trainer’s power on first.' };
  t.compile();
  const c = t.circuit;
  const src = c.els.find(e => e.type === 'AC');
  if (!src) return { error: 'Wire the function generator into your circuit: it is the input signal for the sweep.' };
  if (!t.connected('ch2')) return { error: 'Connect CH2 to the output you want to plot. CH1 on the input is optional; without it the generator output is the reference.' };
  const inPt = t.connected('ch1') ? t.pointOf('ch1') : t.pointOf('fg');
  const outPt = t.pointOf('ch2');
  const n = Math.round(Math.log10(f1 / f0) * perDecade);
  const freqs = Array.from({ length: n + 1 }, (_, i) => f0 * 10 ** (i / perDecade));
  const res = acSweep(c, src, freqs, [inPt, outPt]);
  let prev = null, wrap = 0;
  const pts = res.map(({ f, v: [[ar, ai], [br, bi]] }) => {
    const m2 = ar * ar + ai * ai || 1e-30;
    const hr = (br * ar + bi * ai) / m2, hi = (bi * ar - br * ai) / m2;
    let ph = Math.atan2(hi, hr) * 180 / Math.PI;
    if (prev != null) { while (ph + wrap - prev > 180) wrap -= 360; while (ph + wrap - prev < -180) wrap += 360; }
    ph += wrap; prev = ph;
    return { f, db: 20 * Math.log10(Math.hypot(hr, hi) || 1e-12), ph };
  });
  const peak = pts.reduce((a, b) => (b.db > a.db ? b : a));
  const cross = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], lvl = peak.db - 3;
    if ((a.db - lvl) * (b.db - lvl) < 0) {
      const k = (lvl - a.db) / (b.db - a.db);
      cross.push({ f: 10 ** (Math.log10(a.f) + k * (Math.log10(b.f) - Math.log10(a.f))), ph: a.ph + k * (b.ph - a.ph) });
    }
  }
  return { pts, peak, cross, ref: t.connected('ch1') ? 'CH1' : 'the generator' };
}

function bodeTool(bench, host) {
  const range = el('select', { class: 'input', 'aria-label': 'Frequency range' },
    ...[['1 Hz to 100 kHz', 1, 1e5], ['10 Hz to 1 MHz', 10, 1e6], ['100 Hz to 10 MHz', 100, 1e7]].map(([t, a, b], i) => el('option', { value: `${a},${b}`, selected: i === 1 }, t)));
  const run = el('button', { class: 'btn btn--sm btn--primary', onclick: go }, 'Run sweep');
  const cvM = el('canvas', { class: 'plot-cv an-cv' }), cvP = el('canvas', { class: 'plot-cv an-cv' });
  const out = el('div', { class: 'an-out' });
  host.replaceChildren(
    el('p', { class: 'hint' }, 'Sweeps the function generator from low to high frequency and plots CH2 against CH1 (or against the generator if CH1 is not connected). It is a small-signal analysis around the circuit\'s DC operating point, so it shows gain and phase without clipping. Op-amps have a 1 MHz gain-bandwidth here.'),
    el('div', { class: 'an-ctl' }, range, run), out, cvM, cvP);
  function go() {
    const [f0, f1] = range.value.split(',').map(Number);
    const r = bode(bench.t.serialize(), { f0, f1 });
    if (r.error) { out.replaceChildren(el('p', { class: 'note' }, r.error)); cvM.hidden = cvP.hidden = true; return; }
    cvM.hidden = cvP.hidden = false;
    const marks = r.cross.map((c, i) => ({ x: c.f, label: `−3 dB ${fmtSI(c.f, 'Hz')}`, row: i }));
    drawPlot(cvM, { series: [{ pts: r.pts.map(p => [p.f, p.db]), color: '#f2c40f' }], xlog: true, xUnit: 'Hz', yLabel: 'gain (dB)', xLabel: 'frequency', marks, hlines: [{ y: r.peak.db - 3, color: 'rgba(242,196,15,.35)' }] });
    drawPlot(cvP, { series: [{ pts: r.pts.map(p => [p.f, p.ph]), color: '#23b5c9' }], xlog: true, xUnit: 'Hz', yLabel: 'phase (°)', xLabel: 'frequency', marks: r.cross.map(c => ({ x: c.f })) });
    out.replaceChildren(el('ul', { class: 'an-facts' },
      el('li', {}, `Highest gain ${r.peak.db.toFixed(2)} dB (×${(10 ** (r.peak.db / 20)).toPrecision(3)}) at ${fmtSI(r.peak.f, 'Hz')}, measured against ${r.ref}.`),
      ...(r.cross.length ? r.cross.map(c => el('li', {}, `−3 dB at ${fmtSI(c.f, 'Hz')}, phase ${c.ph.toFixed(1)}° there.`)) : [el('li', {}, 'No −3 dB point in this range.')])));
  }
  go();
}

// ---------------------------------------------------------------- curve tracer
const LIB = [
  { key: 'lib-D', label: '1N4007 diode', part: { type: 'D' } },
  { key: 'lib-LED', label: 'Red LED', part: { type: 'LED', color: 'red' } },
  { key: 'lib-LEDg', label: 'Green LED', part: { type: 'LED', color: 'green' } },
  { key: 'lib-Z', label: '5.1 V Zener', part: { type: 'Z', value: 5.1 } },
  { key: 'lib-NPN', label: 'BC547 (NPN)', part: { type: 'NPN' } },
  { key: 'lib-PNP', label: 'BC557 (PNP)', part: { type: 'PNP' } },
  { key: 'lib-BD139', label: 'BD139 (NPN power)', part: { type: 'BD139' } },
  { key: 'lib-IRF540', label: 'IRF540 (N-MOSFET)', part: { type: 'IRF540' } },
];
const TRACEABLE = ['R', 'D', 'LED', 'Z', 'NPN', 'PNP', 'BD139', 'IRF540'];

function model(p) {
  switch (p.type) {
    case 'R': return { type: 'R', value: p.value };
    case 'D': return { type: 'D' };
    case 'LED': return { type: 'LED', color: p.color || 'red' };
    case 'Z': return { type: 'Z', vz: p.value ?? 5.1 };
    case 'NPN': return { type: 'NPN', beta: 150 };
    case 'PNP': return { type: 'PNP', beta: 150 };
    case 'BD139': return { type: 'NPN', beta: 100 };
    case 'IRF540': return { type: 'NMOS', k: 2, vt: 3 };
  }
  return null;
}

export function traceCurves(p) {
  const m = model(p);
  const G = [0, 0], A = [20, 0], B = [40, 0], X = [60, 0];
  const c = new Circuit();
  c.dt = 1e-5;
  const sweep = (from, to, n) => Array.from({ length: n + 1 }, (_, i) => from + (to - from) * i / n);
  if (['R', 'D', 'LED', 'Z'].includes(p.type)) {
    // source → 100 Ω → part → ground; plot the part's own voltage and current
    const vs = { type: 'V', value: 0, p: [G, A] }, rs = { type: 'R', value: 100, p: [A, B] }, dut = { ...m, p: [B, G] };
    c.els = [{ type: 'GND', p: [G] }, vs, rs, dut];
    const lo = p.type === 'Z' ? -(m.vz + 6) : p.type === 'R' ? -5 : -6, hi = p.type === 'R' ? 5 : 6;
    const pts = [];
    for (const dir of [sweep(0, hi, 120), sweep(0, lo, 120)]) {
      c.reset();
      for (const v of dir) { vs.value = v; c.dcOperatingPoint(); pts.push([c.voltageAt(B), dut.cur]); }
    }
    pts.sort((a, b) => a[0] - b[0]);
    return { kind: 'two', series: [{ pts, label: '' }], xLabel: 'voltage across the part (V)', yLabel: 'current (A)' };
  }
  const npn = m.type === 'NPN', mos = m.type === 'NMOS', pol = p.type === 'PNP' ? -1 : 1;
  const steps = mos ? [3.5, 4, 4.5, 5, 5.5] : (p.type === 'BD139' ? [0.5e-3, 1e-3, 1.5e-3, 2e-3, 2.5e-3] : [10e-6, 20e-6, 30e-6, 40e-6, 50e-6]);
  const series = steps.map(drive => {
    const vce = { type: 'V', value: 0, p: [G, A] };
    const dev = mos ? { ...m, p: [X], terms: [X, A, G] } : { ...m, p: [X], terms: [X, A, G] };
    const base = mos ? { type: 'V', value: drive, p: [G, X] } : { type: 'I', value: pol * drive, p: [G, X] };
    c.els = [{ type: 'GND', p: [G] }, vce, base, dev];
    c.reset();
    const pts = sweep(0, 10, 50).map(v => { vce.value = pol * v; c.dcOperatingPoint(); return [v, pol * (mos ? dev.cur : dev.ic)]; });
    return { pts, label: mos ? `Vgs ${drive} V` : `Ib ${fmtSI(drive, 'A')}` };
  });
  void npn;
  return { kind: 'family', series, xLabel: mos ? 'drain–source voltage (V)' : (pol < 0 ? 'emitter–collector voltage (V)' : 'collector–emitter voltage (V)'), yLabel: mos ? 'drain current (A)' : 'collector current (A)', drives: steps, mos };
}

const SERIES_COL = ['#f2c40f', '#23b5c9', '#e0a23a', '#8fc93a', '#d9634a'];
function tracerTool(bench, host) {
  const board = bench.t.parts.filter(p => TRACEABLE.includes(p.type)).map(p => ({ key: p.id, label: `${p.ref} on your board (${partLabel(p)})`, part: p }));
  const opts = [...board, ...LIB];
  const sel = el('select', { class: 'input', 'aria-label': 'Part to trace' }, ...opts.map(o => el('option', { value: o.key }, o.label)));
  const cv = el('canvas', { class: 'plot-cv an-cv tall' });
  const out = el('div', { class: 'an-out' });
  sel.addEventListener('change', go);
  host.replaceChildren(
    el('p', { class: 'hint' }, 'Sweeps a voltage across one part and plots its current, using the same part models as the breadboard. Diodes, LEDs and Zeners are fed through 100 Ω; transistors get a family of curves, one for each base current (or gate voltage).'),
    el('div', { class: 'an-ctl' }, sel), out, cv);
  function go() {
    const o = opts.find(x => x.key === sel.value);
    const r = traceCurves(o.part);
    drawPlot(cv, { series: r.series.map((s, i) => ({ pts: s.pts, color: SERIES_COL[i % 5] })), xLabel: r.xLabel, yLabel: r.yLabel, xUnit: 'V', yUnit: 'A' });
    const facts = [];
    if (r.kind === 'two') {
      const pts = r.series[0].pts;
      const at = (iTarget) => { for (let i = 1; i < pts.length; i++) if ((pts[i - 1][1] - iTarget) * (pts[i][1] - iTarget) <= 0) { const a = pts[i - 1], b = pts[i]; return a[0] + (iTarget - a[1]) / ((b[1] - a[1]) || 1) * (b[0] - a[0]); } return null; };
      if (o.part.type === 'R') { const a = pts[0], b = pts[pts.length - 1]; facts.push(`Straight line through the origin: R = ΔV / ΔI = ${fmtSI((b[0] - a[0]) / (b[1] - a[1]), 'Ω')}.`); }
      else {
        const vf = at(10e-3); if (vf != null) facts.push(`Forward voltage at 10 mA: ${vf.toFixed(3)} V.`);
        const v1 = at(1e-3); if (v1 != null) facts.push(`At 1 mA: ${v1.toFixed(3)} V (the "knee").`);
        if (o.part.type === 'Z') { const vz = at(-10e-3); if (vz != null) facts.push(`Reverse breakdown at −10 mA: ${vz.toFixed(3)} V.`); }
        else facts.push('Reverse current stays near zero across the swept range.');
      }
    } else {
      facts.push(...r.series.map((s, i) => { const ic = s.pts.find(p => p[0] >= 5)?.[1] ?? 0; return `${s.label}: ${fmtSI(ic, 'A')} at 5 V${r.mos ? '' : `, β ≈ ${(ic / r.drives[i]).toFixed(0)}`}`; }));
      facts.push(r.mos ? 'Below about Vgs − Vt the curves rise steeply (ohmic region); past it they flatten (saturation).' : 'Below about 0.2 V the transistor is saturated; past it the curves flatten into the active region.');
    }
    out.replaceChildren(el('ul', { class: 'an-facts' }, ...facts.map((f, i) => el('li', { style: r.kind === 'family' && i < r.series.length ? `--dot:${SERIES_COL[i % 5]}` : '' , class: r.kind === 'family' && i < r.series.length ? 'has-dot' : '' }, f))));
  }
  go();
}

export const TOOLS = [
  { id: 'schem', label: 'Schematic', render: (bench, host, opts) => host.replaceChildren(
    el('p', { class: 'hint' }, 'Drawn from your breadboard and kept in step with it. Leads with the same net name are connected. Tap a part to select it on the board.'),
    boardSchematic(bench.t, { onPick: opts.onPick, cols: cols(host) })) },
  { id: 'bode', label: 'Bode plot', live: false, render: (bench, host) => bodeTool(bench, host) },
  { id: 'tracer', label: 'Curve tracer', live: false, render: (bench, host) => tracerTool(bench, host) },
];

export function analysePanel(bench, host, opts = {}) {
  let tool = TOOLS[0].id, shown = null;
  const seg = el('div', { class: 'seg an-seg', role: 'group', 'aria-label': 'Analysis tool' });
  const body = el('div', { class: 'an-body' });
  function paintSeg() {
    seg.replaceChildren(...TOOLS.map(t => el('button', { 'aria-pressed': String(t.id === tool), onclick: () => { tool = t.id; paintSeg(); refresh(true); } }, t.label)));
  }
  function refresh(force) {
    if (host.offsetParent === null && !force) return;
    const t = TOOLS.find(x => x.id === tool);
    if (!force && t.live === false && shown === tool) return; // on-demand tools keep their result
    shown = tool;
    t.render(bench, body, opts);
  }
  paintSeg();
  host.replaceChildren(seg, body);
  return { refresh };
}
