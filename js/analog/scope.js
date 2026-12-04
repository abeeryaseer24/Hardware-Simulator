// Bench oscilloscope panel: edge trigger, timebase and V/div, automatic measurements
// (Vpp, max, min, mean, RMS, frequency, period, duty cycle, rise time), X-Y mode and an FFT.
import { el, fmtSI } from '../shared/site.js';

const COL = { 1: '#f2c40f', 2: '#23b5c9' };
const TIMEBASE = [10e-6, 20e-6, 50e-6, 100e-6, 200e-6, 500e-6, 1e-3, 2e-3, 5e-3, 10e-3, 20e-3, 50e-3];
const VDIV = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5];

// automatic measurements on [[t, v], ...]
export function measure(pts) {
  const n = pts.length;
  if (n < 2) return null;
  let vmax = -Infinity, vmin = Infinity, sum = 0, sq = 0;
  for (const [, v] of pts) { if (v > vmax) vmax = v; if (v < vmin) vmin = v; sum += v; sq += v * v; }
  const out = { vmax, vmin, vpp: vmax - vmin, mean: sum / n, rms: Math.sqrt(sq / n), freq: null, period: null, duty: null, rise: null, fall: null };
  if (out.vpp < 1e-3) return out;
  const mid = (vmax + vmin) / 2, hy = out.vpp * 0.1, lo = vmin + out.vpp * 0.1, hi = vmin + out.vpp * 0.9;
  const at = (a, b, lvl) => a[0] + (lvl - a[1]) / ((b[1] - a[1]) || 1e-30) * (b[0] - a[0]);
  const ups = [], downs = [];
  let state = pts[0][1] > mid ? 1 : 0;
  for (let i = 1; i < n; i++) {
    const v = pts[i][1];
    if (state === 0 && v > mid + hy) { let k = i; while (k > 0 && pts[k - 1][1] > mid) k--; ups.push(k > 0 ? at(pts[k - 1], pts[k], mid) : pts[k][0]); state = 1; }
    else if (state === 1 && v < mid - hy) { let k = i; while (k > 0 && pts[k - 1][1] < mid) k--; downs.push(k > 0 ? at(pts[k - 1], pts[k], mid) : pts[k][0]); state = 0; }
  }
  if (ups.length >= 2) {
    out.period = (ups[ups.length - 1] - ups[0]) / (ups.length - 1);
    out.freq = 1 / out.period;
    let high = 0;
    const A = ups[0], B = ups[ups.length - 1];
    for (let i = 1; i < n; i++) {
      let t0 = pts[i - 1][0], t1 = pts[i][0], v0 = pts[i - 1][1], v1 = pts[i][1];
      if (t1 <= A || t0 >= B) continue;
      // clip the segment to [A, B] and count the part of it above the middle level
      const lerp = (t) => v0 + (t - pts[i - 1][0]) / ((pts[i][0] - pts[i - 1][0]) || 1e-30) * (v1 - v0);
      if (t0 < A) { v0 = lerp(A); t0 = A; }
      if (t1 > B) { v1 = lerp(B); t1 = B; }
      if (v0 > mid && v1 > mid) high += t1 - t0;
      else if ((v0 > mid) !== (v1 > mid)) { const tc = t0 + (mid - v0) / ((v1 - v0) || 1e-30) * (t1 - t0); high += v0 > mid ? tc - t0 : t1 - tc; }
    }
    out.duty = high / (ups[ups.length - 1] - ups[0]);
  }
  // 10 %–90 % rise and 90 %–10 % fall, averaged over the edges on screen
  const edges = (rising) => {
    const res = []; let tStart = null;
    for (let i = 1; i < n; i++) {
      const a = pts[i - 1], b = pts[i];
      const from = rising ? lo : hi, to = rising ? hi : lo, cross = (lvl, up) => (up ? a[1] < lvl && b[1] >= lvl : a[1] > lvl && b[1] <= lvl);
      if (cross(from, rising)) tStart = at(a, b, from);
      if (tStart != null && cross(to, rising)) { res.push(at(a, b, to) - tStart); tStart = null; }
      if (tStart != null && cross(from, !rising)) tStart = null;
    }
    return res.length ? res.reduce((s, x) => s + x, 0) / res.length : null;
  };
  out.rise = edges(true); out.fall = edges(false);
  out.dt = (pts[n - 1][0] - pts[0][0]) / (n - 1); // sample spacing: edges faster than this cannot be resolved
  return out;
}

// in-place radix-2 FFT
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}
// amplitude spectrum (V peak per bin) of uniformly resampled data, Hann window
export function spectrum(pts, N = 1024) {
  const t0 = pts[0][0], t1 = pts[pts.length - 1][0], T = t1 - t0;
  if (!(T > 0)) return null;
  const re = new Float64Array(N), im = new Float64Array(N);
  let j = 0, wsum = 0;
  for (let i = 0; i < N; i++) {
    const t = t0 + T * i / (N - 1);
    while (j < pts.length - 2 && pts[j + 1][0] < t) j++;
    const a = pts[j], b = pts[j + 1], v = a[1] + (t - a[0]) / ((b[0] - a[0]) || 1) * (b[1] - a[1]);
    const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
    re[i] = v * w; wsum += w;
  }
  fft(re, im);
  const df = (N - 1) / T / N, bins = [];
  for (let k = 0; k <= N / 2; k++) bins.push([k * df, 2 * Math.hypot(re[k], im[k]) / wsum * (k ? 1 : 0.5)]);
  return bins;
}

export function scopePanel(bench, host) {
  const st = { mode: 'yt', trig: 'ch1', slope: 'rise', autoLevel: true, level: 0, vdiv: 'auto', frame: 0 };
  const cv = el('canvas', { class: 'scope-cv', height: 240 });
  const status = el('div', { class: 'scope-info' });
  const table = el('div', { class: 'scope-meas' });
  const seg = (items, key, on) => el('div', { class: 'seg' }, ...items.map(([v, t]) => el('button', { 'aria-pressed': String(st[key] === v), onclick: (e) => { st[key] = v; [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); on?.(); } }, t)));
  const tb = el('select', { class: 'input', 'aria-label': 'Time per division' }, ...TIMEBASE.map(v => el('option', { value: v }, fmtSI(v, 's') + '/div')));
  const syncTb = () => { const w = bench.t.window / 10; tb.value = String(TIMEBASE.reduce((a, b) => (Math.abs(Math.log(b / w)) < Math.abs(Math.log(a / w)) ? b : a))); };
  tb.addEventListener('change', () => bench.setWindow(+tb.value * 10));
  const vd = el('select', { class: 'input', 'aria-label': 'Volts per division' }, el('option', { value: 'auto' }, 'Auto V/div'), ...VDIV.map(v => el('option', { value: v }, fmtSI(v, 'V') + '/div')));
  vd.addEventListener('change', () => { st.vdiv = vd.value === 'auto' ? 'auto' : +vd.value; });
  const lvl = el('input', { class: 'input mono scope-lvl', type: 'number', step: '0.05', value: '0', 'aria-label': 'Trigger level in volts', disabled: true });
  lvl.addEventListener('input', () => { st.level = +lvl.value || 0; });
  const auto = el('label', { class: 'sw-tog' }, el('input', { type: 'checkbox', checked: true, onchange: (e) => { st.autoLevel = e.target.checked; lvl.disabled = st.autoLevel; } }), '50 %');
  host.replaceChildren(
    el('h3', {}, 'Oscilloscope'),
    el('p', { class: 'hint' }, 'CH1 is yellow, CH2 cyan, both measured against ground. The trigger holds a repeating wave still: it starts the trace where the signal crosses the trigger level.'),
    el('div', { class: 'scope-ctl' }, seg([['yt', 'Y-T'], ['xy', 'X-Y'], ['fft', 'FFT']], 'mode'), tb, vd),
    el('div', { class: 'scope-ctl' }, el('span', { class: 'scope-lab' }, 'Trigger'), seg([['ch1', 'CH1'], ['ch2', 'CH2'], ['off', 'Off']], 'trig'), seg([['rise', '↑'], ['fall', '↓']], 'slope'), lvl, el('span', { class: 'scope-lab' }, 'V'), auto),
    cv, status, table);
  syncTb();

  function draw() {
    if (cv.offsetParent === null) return;
    st.frame++;
    if (st.mode === 'fft' && st.frame % 4) return; // the spectrum does not need 60 frames a second
    if (st.frame % 30 === 1) syncTb();
    const dpr = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#06110d'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(160,220,190,.12)'; g.lineWidth = 1;
    for (let i = 0; i <= 10; i++) { const x = Math.round(w / 10 * i) + .5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let j = 0; j <= 8; j++) { const y = Math.round(h / 8 * j) + .5; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = 'rgba(160,220,190,.25)'; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    g.font = '11px "IBM Plex Mono", monospace';
    const buf = bench.buf, win = bench.t.window;
    if (!buf.length) { status.textContent = 'Nothing connected to CH1 or CH2.'; table.replaceChildren(); return; }
    const tEnd = buf[buf.length - 1][0];
    // trigger: the newest crossing that leaves a whole screen after it (10 % pre-trigger)
    let t0 = tEnd - win, trigText = 'free running';
    const k = st.trig === 'ch2' ? 2 : 1;
    const chPts = (c) => buf.filter(b => b[c] != null).map(b => [b[0], b[c]]);
    let level = st.level;
    if (st.trig !== 'off') {
      const src = chPts(k).filter(p => p[0] >= tEnd - win);
      if (src.length > 2 && st.autoLevel) { let mx = -Infinity, mn = Infinity; for (const p of src) { mx = Math.max(mx, p[1]); mn = Math.min(mn, p[1]); } level = (mx + mn) / 2; lvl.value = level.toFixed(3); }
      const all = chPts(k);
      let found = null;
      for (let i = all.length - 1; i > 0; i--) {
        const a = all[i - 1], b = all[i];
        if (b[0] + win * 0.9 > tEnd) continue;
        if (a[0] - win * 0.1 < buf[0][0]) break;
        const up = a[1] < level && b[1] >= level, dn = a[1] > level && b[1] <= level;
        if ((st.slope === 'rise' && up) || (st.slope === 'fall' && dn)) { found = a[0] + (level - a[1]) / ((b[1] - a[1]) || 1e-30) * (b[0] - a[0]); break; }
      }
      if (found != null) { t0 = found - win * 0.1; trigText = `triggered on CH${k} ${st.slope === 'rise' ? '↑' : '↓'} at ${fmtSI(level, 'V')}`; }
      else trigText = 'no trigger: free running (auto)';
    }
    const vis = (c) => buf.filter(b => b[c] != null && b[0] >= t0 && b[0] <= t0 + win).map(b => [b[0], b[c]]);
    const p1 = vis(1), p2 = vis(2);
    const mx = Math.max(1e-9, ...p1.map(p => Math.abs(p[1])), ...p2.map(p => Math.abs(p[1])));
    const vdiv = st.vdiv === 'auto' ? (VDIV.find(s => mx <= s * 3.8) || 5) : st.vdiv;
    bench.vdiv = vdiv;
    const Y = (v) => h / 2 - v / vdiv * (h / 8);
    if (st.mode === 'yt') {
      for (const [c, pts] of [[1, p1], [2, p2]]) {
        if (!pts.length) continue;
        g.strokeStyle = COL[c]; g.lineWidth = 1.8; g.beginPath();
        pts.forEach((p, i) => { const x = (p[0] - t0) / win * w; i ? g.lineTo(x, Y(p[1])) : g.moveTo(x, Y(p[1])); });
        g.stroke();
      }
      if (st.trig !== 'off') { g.fillStyle = COL[k]; const y = Y(level); g.beginPath(); g.moveTo(0, y - 5); g.lineTo(7, y); g.lineTo(0, y + 5); g.fill(); g.strokeStyle = 'rgba(243,210,127,.35)'; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(w * 0.1, 0); g.lineTo(w * 0.1, h); g.stroke(); g.setLineDash([]); }
      g.fillStyle = 'rgba(200,230,215,.75)';
      g.fillText(`${fmtSI(win / 10, 's')}/div   ${fmtSI(vdiv, 'V')}/div`, 8, 14);
    } else if (st.mode === 'xy') {
      if (p1.length && p2.length) {
        g.strokeStyle = '#8fe3a8'; g.lineWidth = 1.6; g.beginPath();
        const n = Math.min(p1.length, p2.length);
        const X = (v) => w / 2 + v / vdiv * (w / 10);
        for (let i = 0; i < n; i++) i ? g.lineTo(X(p1[i][1]), Y(p2[i][1])) : g.moveTo(X(p1[i][1]), Y(p2[i][1]));
        g.stroke();
      }
      g.fillStyle = 'rgba(200,230,215,.75)';
      g.fillText(`X: CH1  Y: CH2   ${fmtSI(vdiv, 'V')}/div`, 8, 14);
      if (!p1.length || !p2.length) g.fillText('X-Y needs both CH1 and CH2 connected.', 8, 30);
    } else {
      // FFT of the newest screen of each channel
      const L = 0, top = 6, bot = h - 18, dbTop = 20, dbBot = -80;
      const DB = (a) => 20 * Math.log10(Math.max(a / Math.SQRT2, 1e-6)); // dBV (RMS)
      const YF = (db) => top + (dbTop - Math.max(dbBot, Math.min(dbTop, db))) / (dbTop - dbBot) * (bot - top);
      const peaks = [];
      for (const c of [1, 2]) {
        const all = chPts(c).filter(p => p[0] >= tEnd - win);
        if (all.length < 8) continue;
        const sp = spectrum(all);
        if (!sp) continue;
        const fmax = sp[sp.length - 1][0];
        g.strokeStyle = COL[c]; g.lineWidth = 1.4; g.beginPath();
        sp.forEach(([f, a], i) => { const x = L + f / fmax * (w - L); i ? g.lineTo(x, YF(DB(a))) : g.moveTo(x, YF(DB(a))); });
        g.stroke();
        let best = 1;
        for (let i = 2; i < sp.length; i++) if (sp[i][1] > sp[best][1]) best = i;
        if (sp[best][1] > 1e-4) peaks.push(`CH${c} peak ${fmtSI(sp[best][0], 'Hz')} at ${DB(sp[best][1]).toFixed(1)} dBV`);
        g.fillStyle = 'rgba(200,230,215,.75)';
        g.fillText(`0 – ${fmtSI(fmax, 'Hz')}   ${fmtSI(fmax / 10, 'Hz')}/div   ${dbTop} dBV top, 10 dB/div`, 8, 14);
      }
      status.textContent = (peaks.join('  ·  ') || 'Nothing connected.') + `  ·  resolution ${fmtSI(1 / win, 'Hz')}`;
      table.replaceChildren();
      return;
    }
    status.textContent = trigText;
    const rows = [];
    for (const [c, pts] of [[1, p1], [2, p2]]) {
      const m = pts.length ? measure(pts) : null;
      if (!m) continue;
      const f = (v, u) => (v == null ? '—' : fmtSI(Math.abs(v) < 1e-7 ? 0 : v, u));
      rows.push(el('tr', {}, el('th', { style: `color:${COL[c]}` }, 'CH' + c), el('td', {}, f(m.vpp, 'V')), el('td', {}, f(m.rms, 'V')), el('td', {}, f(m.mean, 'V')),
        el('td', {}, f(m.freq, 'Hz')), el('td', {}, m.duty == null ? '—' : (m.duty * 100).toFixed(1) + ' %'), el('td', {}, m.rise != null && m.rise <= m.dt * 1.05 ? '< ' + fmtSI(m.dt, 's') : f(m.rise, 's'))));
    }
    table.replaceChildren(rows.length ? el('div', { class: 'tt-wrap' }, el('table', { class: 'table scope-t' },
      el('thead', {}, el('tr', {}, el('th', {}, ''), el('th', {}, 'Vpp'), el('th', {}, 'RMS'), el('th', {}, 'Mean'), el('th', {}, 'Freq'), el('th', {}, 'Duty'), el('th', {}, 'Rise'))),
      el('tbody', {}, ...rows))) : '');
  }
  return { draw };
}
