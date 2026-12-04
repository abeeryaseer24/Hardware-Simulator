// Bode plot and curve tracer give the textbook numbers.
const { test, expect } = require('@playwright/test');
const { watchErrors } = require('./helpers');

const SET = { power: true, var1: 5, var2: 5, fg: { wave: 'sine', freq: 1000, amp: 1, offset: 0 }, cc: 0.005, pot: { r: 10000, pos: 0.5 }, s1: false, s2: false };
const RC = { v: 1, parts: [{ ref: 'R1', type: 'R', holes: ['c5', 'c10'], value: 1000 }, { ref: 'C1', type: 'C', holes: ['d10', 'd15'], value: 100e-9 }],
  wires: [{ a: 'fg', b: 'a5' }, { a: 'g3', b: 'a15' }, { a: 'ch1', b: 'b5' }, { a: 'ch2', b: 'b10' }], settings: SET };

async function run(page, fn, ...args) {
  await page.goto('analog.html');
  return page.evaluate(async ([src, a]) => { const m = await import('/js/analog/analyse.js'); return (new Function('m', 'a', `return (${src})(m, a)`))(m, a); }, [fn.toString(), args]);
}

test('RC low-pass 1 kΩ, 100 nF: −3 dB at 1.59 kHz with −45° phase', async ({ page }) => {
  const r = await run(page, (m, [d]) => m.bode(d, { f0: 10, f1: 1e6 }), RC);
  expect(r.cross.length).toBe(1);
  expect(r.cross[0].f).toBeGreaterThan(1550); expect(r.cross[0].f).toBeLessThan(1630);
  expect(r.cross[0].ph).toBeCloseTo(-45, 0);
  expect(r.peak.db).toBeCloseTo(0, 1);
});

test('non-inverting 741 amplifier, gain 11: 20.8 dB and about 91 kHz bandwidth', async ({ page }) => {
  // feedback 10 k from OUT to IN−, 1 k from IN− to GND
  // col 20 → pin 1 f21, pin 2 (IN−) f22, pin 3 (IN+) f23, pin 4 (V−) f24, pin 6 (OUT) e23, pin 7 (V+) e22
  const d = { v: 1, parts: [{ ref: 'U1', type: 'OA', col: 20 }, { ref: 'R1', type: 'R', holes: ['b23', 'b30'], value: 10000 }, { ref: 'R2', type: 'R', holes: ['h22', 'h15'], value: 1000 }],
    wires: [{ a: 'p12', b: 'a22' }, { a: 'm12', b: 'j24' }, { a: 'fg', b: 'j23' }, { a: 'g1', b: 'j15' }, { a: 'a30', b: 'i22' }, { a: 'ch1', b: 'i23' }, { a: 'ch2', b: 'c23' }],
    settings: SET };
  const r = await run(page, (m, [x]) => m.bode(x, { f0: 10, f1: 1e7 }), d);
  expect(r.error).toBeUndefined();
  expect(r.peak.db).toBeCloseTo(20.8, 0);
  expect(r.cross[0].f).toBeGreaterThan(80e3); expect(r.cross[0].f).toBeLessThan(100e3);
});

test('curve tracer: red LED ≈ 1.8 V at 10 mA, Zener breaks down near −5.1 V, 1 k is 1 k', async ({ page }) => {
  const at = (pts, i) => { for (let k = 1; k < pts.length; k++) if ((pts[k - 1][1] - i) * (pts[k][1] - i) <= 0) return pts[k][0]; return null; };
  const led = await run(page, (m) => m.traceCurves({ type: 'LED', color: 'red' }).series[0].pts);
  expect(at(led, 0.01)).toBeCloseTo(1.8, 1);
  const z = await run(page, (m) => m.traceCurves({ type: 'Z', value: 5.1 }).series[0].pts);
  expect(at(z, -0.01)).toBeCloseTo(-5.1, 0);
  const r = await run(page, (m) => m.traceCurves({ type: 'R', value: 1000 }).series[0].pts);
  const a = r[0], b = r[r.length - 1];
  expect((b[0] - a[0]) / (b[1] - a[1])).toBeCloseTo(1000, -1);
});

test('curve tracer: BC547 at Ib = 20 µA gives Ic ≈ β·Ib = 3 mA', async ({ page }) => {
  const s = await run(page, (m) => m.traceCurves({ type: 'NPN' }).series[1].pts);
  const ic = s.find(p => p[0] >= 5)[1];
  expect(ic).toBeGreaterThan(2.8e-3); expect(ic).toBeLessThan(3.2e-3);
});

test('the Analyse tab runs each tool without errors', async ({ page }) => {
  const w = watchErrors(page);
  await page.addInitScript((d) => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('bn-al-free', JSON.stringify(d)); } }, RC);
  await page.goto('analog.html');
  await page.locator('[data-mt="analyse"]').click();
  await page.locator('#myAnalyse .an-seg button', { hasText: 'Bode plot' }).click();
  await expect(page.locator('#myAnalyse .an-facts')).toContainText('−3 dB at 1.5');
  await page.locator('#myAnalyse .an-seg button', { hasText: 'Curve tracer' }).click();
  await expect(page.locator('#myAnalyse .an-facts')).toContainText('R = ΔV / ΔI = 1');
  w.done();
});
