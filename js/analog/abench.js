// Analog bench: trainer model + board + real-time loop + scope buffer + undo.
import { el } from '../shared/site.js';
import { AnalogTrainer, ACV_RANGES, ACA_RANGES, DMM_MODES, spread, pointXY, partHoles, VIEW } from './atrainer.js';
import { projectsButton, thumbSVG } from '../shared/projects.js';
import { helpButton } from '../shared/help.js';
import { FEATURES } from '../shared/features.js';
import { trueRms, beep, gauss } from './meters.js';
import { AnalogBoard, AWIRE_COLORS } from './aboard.js';
import { shareCircuit, SHARE_ICON } from '../shared/share.js';
import { wideButton } from '../shared/wide.js';
import { lockButton } from '../shared/viewlock.js';

const benches = new Set();
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  for (const b of benches) if (b.visible()) b.tick(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

export class AnalogBench {
  constructor(host, { readonly = false, storeKey, onChange, onSelect, onHover, notify } = {}) {
    this.host = host;
    this.t = new AnalogTrainer();
    this.storeKey = storeKey;
    this.onChange = onChange || (() => {});
    this.notify = notify || (() => {});
    this.undo = []; this.redo = []; this.lastSnap = '';
    this.buf = [];
    this.carry = 0;
    this.frame = 0;
    this.dmmAvg = null;
    this.acBuf = [];            // [t, acv, aca, dmm] for the true-RMS meters
    this.needle = { acv: 0, aca: 0 };
    this.stress = new Map();    // Realistic mode: how long each part has been overloaded
    this.board = new AnalogBoard(host, this.t, {
      change: () => this.changed(),
      select: (sel) => onSelect?.(sel, this),
      hover: (h) => onHover?.(h, this),
      notify: (m, k) => this.notify(m, k),
      control: (act) => this.control(act),
      placed: () => onSelect?.({ kind: 'placed' }, this),
    });
    this.board.readonly = readonly;
    benches.add(this);
  }

  visible() { return this.host.offsetParent !== null; }

  // topology or value change
  changed(snap = true) {
    this.t.dirty = true;
    this.buf = [];
    this.board.render();
    if (snap) this.snapshot();
    this.save();
    this.onChange(this);
  }
  settingsChanged() {
    this.t.dirty = true;
    this.buf = [];
    this.acBuf = [];
    this.dmmAvg = null;
    this.save();
    this.board.renderIndicators(this.t.readings ? null : null);
    this.onChange(this, 'settings');
  }
  save() { if (this.storeKey) try { localStorage.setItem(this.storeKey, JSON.stringify(this.t.serialize())); } catch { /* full */ } }

  load(data, { fresh = true } = {}) {
    this.t.load(data);
    this.board.selected = null;
    this.stress.clear();
    this.host.closest('.pane')?.querySelector('.tb-real')?.setAttribute('aria-pressed', String(!!this.t.settings.realistic));
    if (fresh) { this.undo = []; this.redo = []; this.lastSnap = ''; }
    this.buf = [];
    this.board.render();
    this.snapshot();
    this.onChange(this);
  }
  restoreStored() {
    if (!this.storeKey) return false;
    try { const s = localStorage.getItem(this.storeKey); if (!s) return false; this.load(JSON.parse(s)); return true; } catch { return false; }
  }
  snapshot() {
    const s = JSON.stringify({ parts: this.t.serialize().parts, wires: this.t.serialize().wires });
    if (s === this.lastSnap) return;
    if (this.lastSnap) { this.undo.push(this.lastSnap); if (this.undo.length > 100) this.undo.shift(); }
    this.redo.length = 0;
    this.lastSnap = s;
  }
  applySnap(json) {
    const d = JSON.parse(json);
    this.t.load({ ...d, settings: this.t.settings });
    this.lastSnap = json;
    this.board.selected = null;
    this.changed(false);
  }
  doUndo() { if (!this.undo.length) return; this.redo.push(this.lastSnap); this.applySnap(this.undo.pop()); }
  doRedo() { if (!this.redo.length) return; this.undo.push(this.lastSnap); this.applySnap(this.redo.pop()); }
  clear() { this.t.parts = []; this.t.wires = []; this.changed(); }

  control(act) {
    const s = this.t.settings;
    if (act === 's1' || act === 's2') { s[act] = !s[act]; this.notify(`${act.toUpperCase()} ${s[act] ? 'closed' : 'opened'}`); }
    else if (act === 'power') s.power = !s.power;
    else if (act === 'pot-up') s.pot.pos = Math.min(1, +(s.pot.pos + 0.02).toFixed(3));
    else if (act === 'pot-dn') s.pot.pos = Math.max(0, +(s.pot.pos - 0.02).toFixed(3));
    else if (act === 'cc-up') s.cc = Math.min(0.05, +(s.cc + 0.0005).toFixed(5));
    else if (act === 'cc-dn') s.cc = Math.max(0, +(s.cc - 0.0005).toFixed(5));
    else if (act.startsWith('dmm-') && DMM_MODES[act.slice(4)]) { s.dmm = act.slice(4); this.notify('Multimeter: ' + { dcv: 'DC volts', acv: 'AC volts (true RMS)', ohm: 'resistance', cont: 'continuity' }[s.dmm]); if (s.dmm === 'cont') beep(0.06); }
    else if (act === 'acv-range') s.acv = ACV_RANGES[(ACV_RANGES.indexOf(s.acv) + 1) % ACV_RANGES.length];
    else if (act === 'aca-range') s.aca = ACA_RANGES[(ACA_RANGES.indexOf(s.aca) + 1) % ACA_RANGES.length];
    this.settingsChanged();
  }

  setWindow(w) { this.t.window = w; this.t.dirty = true; this.buf = []; this.acBuf = []; }

  tick(dtReal) {
    const t = this.t;
    if (!t.parts.length && !t.wires.length) { this.board.renderIndicators({ dmm: null, a1: null, a2: null }, { buf: [], window: t.window, vdiv: 1 }); return; }
    if (t.dirty) { t.compile(); this.buf = []; }
    const c = t.circuit;
    this.carry += (t.window / 2.5) * dtReal / c.dt;
    let n = Math.floor(this.carry);
    this.carry = Math.min(this.carry - n, 50);
    const t0 = performance.now();
    for (let i = 0; i < n; i++) {
      if (!c.step()) { this.notify(c.error || 'The circuit cannot be solved.', 'bad'); t.settings.power = false; t.dirty = true; break; }
      const r = t.readings();
      if (t.settings.realistic) { // a little probe noise, about 2 mV
        if (r.ch1 != null) r.ch1 += gauss() * 0.002;
        if (r.ch2 != null) r.ch2 += gauss() * 0.002;
      }
      this.buf.push([c.t, r.ch1, r.ch2]);
      this.acBuf.push([c.t, r.acv, r.aca, r.dmm]);
      if (performance.now() - t0 > 12) break;
    }
    // the scope keeps two screens of history so a trigger point can be found
    const cut = c.t - t.window * 2.05;
    let k = 0;
    while (k < this.buf.length && this.buf[k][0] < cut) k++;
    if (k) this.buf.splice(0, k);
    if (this.buf.length > 3000) this.buf = this.buf.filter((_, i) => i % 2 === 0);
    const r = t.readings();
    const s = t.settings;
    // true RMS over whole cycles of the signal (the function generator's period when it is in use)
    const period = t.connected('fg') && s.fg.freq > 0 ? 1 / s.fg.freq : t.window;
    const keep = Math.max(period * 4, t.window);
    let k2 = 0;
    while (k2 < this.acBuf.length && this.acBuf[k2][0] < c.t - keep) k2++;
    if (k2) this.acBuf.splice(0, k2);
    if (this.acBuf.length > 6000) this.acBuf = this.acBuf.filter((_, i) => i % 2 === 0);
    const rmsV = trueRms(this.acBuf, 1, period), rmsI = trueRms(this.acBuf, 2, period);
    r.acvRms = r.acv == null ? null : rmsV.rms;
    r.acaRms = r.aca == null ? null : Math.abs(rmsI.rms);
    const real = s.realistic;
    if (real) { // class 1.0 moving-iron meters: up to ±1 % of full scale, fixed for each meter
      if (r.acvRms != null) r.acvRms = Math.max(0, r.acvRms + 0.01 * s.acv * spread('acv-meter'));
      if (r.acaRms != null) r.acaRms = Math.max(0, r.acaRms + 0.01 * s.aca * spread('aca-meter'));
    }
    // needles move like a damped movement, and stop at the end of the scale when overloaded
    for (const [k, v, range] of [['acv', r.acvRms, s.acv], ['aca', r.acaRms, s.aca]]) {
      const target = v == null ? 0 : Math.min(v / range, 1.06);
      this.needle[k] += (target - this.needle[k]) * Math.min(1, dtReal * 4);
    }
    r.needle = { ...this.needle, acvOver: r.acvRms != null && r.acvRms > s.acv * 1.05, acaOver: r.acaRms != null && r.acaRms > s.aca * 1.05 };
    if (r.dmm != null && s.dmm === 'acv') { const d = trueRms(this.acBuf, 3, period); r.dmm = d.acRms; } // AC-coupled true RMS, like a bench DMM
    // a DC meter shows the average, not the instantaneous value
    if (r.dmm != null) { this.dmmAvg = this.dmmAvg == null ? r.dmm : this.dmmAvg + (r.dmm - this.dmmAvg) * Math.min(1, dtReal * 6); r.dmm = this.dmmAvg; } else this.dmmAvg = null;
    if (real && r.dmm != null && s.dmm !== 'ohm' && s.dmm !== 'cont') r.dmm = r.dmm * (1 + 0.003 * spread('dmm-gain')) + Math.round(gauss()) * 0.001; // ±0.5 % + 1 count
    if (real && r.dmm != null) { if (this.frame % 20 === 0 || this.dmmShown == null) this.dmmShown = r.dmm; r.dmm = this.dmmShown; } else this.dmmShown = null; // a real DMM updates about 3 times a second
    if (r.ohm != null && real && isFinite(r.ohm)) r.ohm *= 1 + 0.005 * spread('dmm-ohm');
    if (s.dmm === 'cont' && r.ohm != null && r.ohm < 50) { if (!this.beeping) beep(0.25); this.beeping = true; } else this.beeping = false;
    if (real) this.checkDamage(dtReal);
    this.readings = r;
    this.frame++;
    const vals = this.buf.flatMap(b => [b[1], b[2]]).filter(v => v != null);
    const mx = vals.length ? Math.max(...vals.map(Math.abs)) : 1;
    const steps = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10];
    const vdiv = steps.find(s => mx <= s * 3.8) || 10;
    this.vdiv = vdiv;
    this.board.renderIndicators(r, { buf: this.buf, window: t.window, vdiv });
    if (this.frame % 10 === 0) this.onChange(this, 'tick');
  }
}

const PART_COL = { R: '#c9a46a', C: '#c9772f', CE: '#2f4f7a', L: '#2e7d4f', D: '#222', LED: '#e0463a', Z: '#d98a3a' };
export function analogThumb(d) {
  const wires = (d.wires || []).map(w => [pointXY(w.a), pointXY(w.b), AWIRE_COLORS[w.color] || '#2b8a6e']).filter(x => x[0] && x[1]);
  const parts = (d.parts || []).map(p => {
    let pts = [];
    try { pts = partHoles(p).map(pointXY).filter(Boolean); } catch { /* unknown part */ }
    if (!pts.length) return null;
    const xs = pts.map(q => q.x), ys = pts.map(q => q.y);
    return { x: Math.min(...xs) - 6, y: Math.min(...ys) - 6, w: Math.max(...xs) - Math.min(...xs) + 12, h: Math.max(...ys) - Math.min(...ys) + 12, c: PART_COL[p.type] || '#1d2124' };
  }).filter(Boolean);
  return thumbSVG({ w: VIEW.w, h: VIEW.h, board: { x: 36, y: 204, w: 940, h: 284 }, wires, parts });
}

// Realistic mode: parts pushed well past their ratings for a while burn out, visibly
AnalogBench.prototype.checkDamage = function (dtReal) {
  const t = this.t;
  let burnt = null;
  for (const p of t.parts) {
    if (p.damaged) continue;
    const st = t.partState(p);
    if (!st) continue;
    let over = 0;
    if (p.type === 'LED' && st.I > 0.06) over = st.I / 0.06;
    else if (p.type === 'R' && st.V != null && Math.abs(st.V * st.I) > 1) over = Math.abs(st.V * st.I); // 4× a ¼ W rating
    else if (p.type === 'CE' && st.V < -3) over = -st.V / 3;
    const acc = over ? (this.stress.get(p.id) || 0) + dtReal * over : 0;
    this.stress.set(p.id, acc);
    if (acc > 0.6) { p.damaged = 'burnt'; burnt = p; }
  }
  if (burnt) { this.notify(`${burnt.ref} burnt out. Delete it and place a new one.`, 'bad'); this.changed(false); }
};

export function aBenchToolbar(bench, { editable }) {
  const b = (label, title, fn, attrs = {}) => el('button', { title, onclick: fn, ...attrs, html: label });
  const groups = [el('div', { class: 'tool-group' },
    b('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M11 8v6M8 11h6M16 16l4.5 4.5"/></svg>', 'Zoom in', () => bench.board.zoom(1 / 1.25)),
    b('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M8 11h6M16 16l4.5 4.5"/></svg>', 'Zoom out', () => bench.board.zoom(1.25)),
    b('Board', 'Zoom to the breadboard', () => bench.board.focusBreadboard()),
    b('Whole kit', 'Show the whole trainer', () => bench.board.fit()),
    lockButton(),
    FEATURES.help ? helpButton({ lab: 'analog', onTour: editable && FEATURES.tour ? () => bench.onTour?.() : null }) : '',
  ), el('div', { class: 'tool-group' }, b('Labels', 'Show part names and values', (e) => {
    bench.board.showLabels = !bench.board.showLabels;
    e.currentTarget.setAttribute('aria-pressed', String(bench.board.showLabels));
    bench.board.render();
  }, { 'aria-pressed': 'false' }), !FEATURES.realistic ? '' : b('Realistic', 'Realistic mode: resistor and capacitor tolerances, meter accuracy, a little noise, meters that load the circuit, and parts that burn out when overloaded', (e) => {
    const s = bench.t.settings;
    s.realistic = !s.realistic;
    e.currentTarget.setAttribute('aria-pressed', String(s.realistic));
    bench.stress.clear();
    bench.notify(s.realistic ? 'Realistic mode on: ±5 % resistors, ±10 % capacitors, meter accuracy and noise, meters load the circuit, overloaded parts burn out.' : 'Ideal mode: exact values, perfect meters.');
    bench.settingsChanged();
  }, { 'aria-pressed': String(!!bench.t.settings.realistic), class: 'tb-real' }))];
  if (editable) {
    groups.push(el('div', { class: 'tool-group' },
      b('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>', 'Undo (Ctrl+Z)', () => bench.doUndo()),
      b('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></svg>', 'Redo (Ctrl+Y)', () => bench.doRedo()),
      b('Clear', 'Remove every part and wire', () => bench.clear())));
    groups.push(el('div', { class: 'tool-group' },
      !FEATURES.projects ? '' : projectsButton({ kind: 'analog', getData: () => bench.t.serialize(), loadData: (d) => bench.load(d, { fresh: false }), thumb: analogThumb, isEmpty: () => !bench.t.parts.length && !bench.t.wires.length }),
      b(SHARE_ICON + '<span>Share</span>', 'Send this circuit to a friend as a link', () => shareCircuit(bench.t.serialize(), 'My circuit'), { class: 'tb-share' })));
    groups.push(el('div', { class: 'tool-group' }, wideButton(bench.board.svg, () => bench.board.focusBreadboard())));
  }
  return el('div', { class: 'stage-toolbar' }, ...groups);
}
