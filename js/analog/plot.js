// Small canvas plotter for the analysis tools: linear or log x, grid, labels, several series.
import { fmtSI } from '../shared/site.js';

export function niceTicks(lo, hi, n = 5) {
  if (!(hi > lo)) { lo -= 1; hi += 1; }
  const step0 = (hi - lo) / n, mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(x => x >= step0);
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-6; v += step) out.push(+v.toPrecision(6));
  return out;
}

// series: [{ pts: [[x, y]], color, width, dash, label }]
export function drawPlot(cv, { series, xlog = false, xr, yr, xLabel = '', yLabel = '', xUnit = '', yUnit = '', marks = [], hlines = [] }) {
  const dpr = devicePixelRatio || 1, w = cv.clientWidth || 320, h = cv.clientHeight || 220;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#06110d'; g.fillRect(0, 0, w, h);
  const all = series.flatMap(s => s.pts).filter(p => Number.isFinite(p[0]) && Number.isFinite(p[1]));
  if (!all.length) return null;
  const tx = (x) => (xlog ? Math.log10(x) : x);
  let [x0, x1] = xr || [Math.min(...all.map(p => tx(p[0]))), Math.max(...all.map(p => tx(p[0])))];
  if (xr && xlog) { x0 = tx(xr[0]); x1 = tx(xr[1]); }
  let [y0, y1] = yr || [Math.min(...all.map(p => p[1])), Math.max(...all.map(p => p[1]))];
  if (y1 - y0 < 1e-12) { y0 -= 1; y1 += 1; }
  const pad = (y1 - y0) * 0.06; if (!yr) { y0 -= pad; y1 += pad; }
  const L = 48, R = 10, T = 10, B = 30;
  const X = (x) => L + (tx(x) - x0) / (x1 - x0 || 1) * (w - L - R);
  const Y = (y) => h - B - (y - y0) / (y1 - y0) * (h - T - B);
  g.font = '10px "IBM Plex Mono", monospace'; g.lineWidth = 1;
  g.strokeStyle = 'rgba(160,220,190,.12)'; g.fillStyle = 'rgba(200,230,215,.7)';
  const xt = xlog ? Array.from({ length: Math.floor(x1) - Math.ceil(x0) + 1 }, (_, i) => 10 ** (Math.ceil(x0) + i)) : niceTicks(x0, x1);
  g.textAlign = 'center';
  for (const v of xt) { const px = X(v); g.beginPath(); g.moveTo(px, T); g.lineTo(px, h - B); g.stroke(); g.fillText(fmtSI(v, xUnit).replace(' ', ''), px, h - B + 13); }
  if (xlog) { g.strokeStyle = 'rgba(160,220,190,.05)'; for (let d = Math.floor(x0); d < x1; d++) for (let m = 2; m < 10; m++) { const v = m * 10 ** d; if (tx(v) < x0 || tx(v) > x1) continue; const px = X(v); g.beginPath(); g.moveTo(px, T); g.lineTo(px, h - B); g.stroke(); } g.strokeStyle = 'rgba(160,220,190,.12)'; }
  g.textAlign = 'right';
  for (const v of niceTicks(y0, y1)) { const py = Y(v); g.beginPath(); g.moveTo(L, py); g.lineTo(w - R, py); g.stroke(); g.fillText(fmtSI(v, yUnit).replace(' ', ''), L - 5, py + 3); }
  g.textAlign = 'center'; g.fillText(xLabel, L + (w - L - R) / 2, h - 3);
  g.save(); g.translate(10, T + (h - T - B) / 2); g.rotate(-Math.PI / 2); g.fillText(yLabel, 0, 0); g.restore();
  for (const hl of hlines) { g.strokeStyle = hl.color; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(L, Y(hl.y)); g.lineTo(w - R, Y(hl.y)); g.stroke(); g.setLineDash([]); }
  for (const s of series) {
    g.strokeStyle = s.color; g.lineWidth = s.width || 2; g.setLineDash(s.dash || []);
    g.beginPath(); let started = false;
    for (const p of s.pts) { if (!Number.isFinite(p[1])) { started = false; continue; } const px = X(p[0]), py = Y(p[1]); started ? g.lineTo(px, py) : g.moveTo(px, py); started = true; }
    g.stroke(); g.setLineDash([]);
  }
  for (const m of marks) {
    g.strokeStyle = m.color || '#f3d27f'; g.fillStyle = m.color || '#f3d27f'; g.setLineDash([3, 3]);
    const px = X(m.x); g.beginPath(); g.moveTo(px, T); g.lineTo(px, h - B); g.stroke(); g.setLineDash([]);
    if (m.label) { g.textAlign = px > w - 90 ? 'right' : 'left'; g.fillText(m.label, px + (px > w - 90 ? -4 : 4), T + 12 + (m.row || 0) * 12); }
  }
  return { X, Y };
}
