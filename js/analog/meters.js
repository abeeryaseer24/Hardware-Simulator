// Instrument maths for the analog bench: true RMS over whole cycles, the continuity beeper,
// and a little Gaussian noise for Realistic mode.

// samples: [[t, a, b, c], ...] at a fixed time step; k: which column; period: the signal period.
// Uses the newest whole number of periods so a partial cycle does not bias the reading.
export function trueRms(samples, k, period) {
  const pts = [];
  for (let i = samples.length - 1; i >= 0; i--) { const v = samples[i][k]; if (v == null) break; pts.push(samples[i]); }
  if (pts.length < 2) return { rms: pts.length ? Math.abs(pts[0][k]) : 0, acRms: 0, mean: pts.length ? pts[0][k] : 0 };
  const tEnd = pts[0][0], span = tEnd - pts[pts.length - 1][0];
  const n = Math.floor(span / period + 1e-9);
  const tStart = n >= 1 ? tEnd - n * period : tEnd - span;
  let sum = 0, sq = 0, cnt = 0;
  for (const p of pts) { if (p[0] <= tStart) break; sum += p[k]; sq += p[k] * p[k]; cnt++; }
  if (!cnt) return { rms: 0, acRms: 0, mean: 0 };
  const mean = sum / cnt, ms = sq / cnt;
  return { rms: Math.sqrt(ms), acRms: Math.sqrt(Math.max(0, ms - mean * mean)), mean };
}

let ctx = null;
export function beep(seconds = 0.2, freq = 2700) {
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.04, ctx.currentTime);
    g.gain.setValueAtTime(0, ctx.currentTime + seconds);
    o.connect(g).connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + seconds + 0.02);
  } catch { /* no audio */ }
}

export function gauss() {
  let u = 0, v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// moving-iron scales are crowded near zero (deflection follows roughly the square of the
// current at the start); this maps a fraction of full scale to a fraction of the arc
export function miScale(x) {
  const a = Math.max(0, x);
  return (a < 0.2 ? (a * a) / 0.4 : a - 0.1) / 0.9;
}
