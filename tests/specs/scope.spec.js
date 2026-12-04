// Scope: measurements, trigger and FFT.
const { test, expect } = require('@playwright/test');
const { watchErrors, openWith } = require('./helpers');

const SET = (fg) => ({ power: true, var1: 5, var2: 5, fg, cc: 0.005, pot: { r: 10000, pos: 0.5 }, s1: false, s2: false });

test('measure(): 1 kHz square, 25 % duty, and an RC edge of 2.2 τ', async ({ page }) => {
  await page.goto('analog.html');
  const r = await page.evaluate(async () => {
    const { measure } = await import('/js/analog/scope.js');
    const sq = [], rc = [], tau = 1e-4;
    for (let i = 0; i <= 5000; i++) { const t = i * 1e-6; sq.push([t, (t * 1000) % 1 < 0.25 ? 5 : 0]); }
    for (let i = 0; i <= 2000; i++) { const t = i * 1e-6; rc.push([t, 1 - Math.exp(-t / tau)]); }
    return { sq: measure(sq), rc: measure(rc) };
  });
  expect(r.sq.freq).toBeCloseTo(1000, 0);
  expect(r.sq.duty).toBeCloseTo(0.25, 2);
  expect(r.sq.vpp).toBeCloseTo(5, 5);
  expect(r.rc.rise / 1e-4).toBeCloseTo(2.197, 1); // ln 9 · τ
});

test('spectrum(): a 1 kHz sine of 1 V peak peaks at 1 kHz, 1 V', async ({ page }) => {
  await page.goto('analog.html');
  const r = await page.evaluate(async () => {
    const { spectrum } = await import('/js/analog/scope.js');
    const pts = []; for (let i = 0; i <= 20000; i++) { const t = i * 1e-6; pts.push([t, Math.sin(2 * Math.PI * 1000 * t)]); }
    const sp = spectrum(pts); let best = 1; for (let i = 2; i < sp.length; i++) if (sp[i][1] > sp[best][1]) best = i;
    return sp[best];
  });
  expect(Math.abs(r[0] - 1000)).toBeLessThan(60);
  expect(r[1]).toBeGreaterThan(0.85); expect(r[1]).toBeLessThan(1.05);
});

test('scope panel: generator square wave shows 1 kHz and 50 % duty, triggered', async ({ page }) => {
  const w = watchErrors(page);
  const d = { v: 1, parts: [], wires: [{ a: 'fg', b: 'ch1' }], settings: SET({ wave: 'square', freq: 1000, amp: 2, offset: 0 }) };
  await openWith(page, 'analog.html', { 'bn-al-free': d });
  await page.locator('[data-mt="scope"]').click();
  const t = page.locator('#myScope .scope-t');
  await expect(t).toContainText(/1(\.00)? kHz/, { timeout: 10000 });
  await expect(t).toContainText(/(49\.\d|50\.\d) %/);
  await expect(page.locator('#myScope .scope-info')).toContainText('triggered on CH1');
  await page.locator('#myScope button', { hasText: 'FFT' }).click();
  await expect(page.locator('#myScope .scope-info')).toContainText(/CH1 peak (9\d\d Hz|1(\.\d+)? kHz)/, { timeout: 5000 });
  await page.locator('#myScope button', { hasText: 'X-Y' }).click();
  w.done();
});
