// AC meters, the multimeter selector and Realistic mode.
const { test, expect } = require('@playwright/test');
const { watchErrors, openWith } = require('./helpers');

const SET = (extra = {}) => ({ power: true, var1: 5, var2: 5, fg: { wave: 'sine', freq: 1000, amp: 5, offset: 0 }, cc: 0.005, pot: { r: 10000, pos: 0.5 }, s1: false, s2: false, dmm: 'dcv', acv: 15, aca: 0.01, ...extra });
// function generator → AC ammeter → 1 kΩ → GND; AC voltmeter and multimeter across the resistor
const AC = (settings) => ({
  v: 1, parts: [{ ref: 'R1', type: 'R', holes: ['c5', 'c10'], value: 1000 }],
  wires: [{ a: 'fg', b: 'acaA' }, { a: 'acaB', b: 'a5' }, { a: 'g3', b: 'a10' }, { a: 'acvA', b: 'b5' }, { a: 'acvB', b: 'b10' }, { a: 'dmmV', b: 'd5' }, { a: 'dmmC', b: 'd10' }],
  settings,
});
const needle = (page, i) => page.locator('#myHost .a-needle').nth(i).getAttribute('transform').then(t => +/rotate\(([-\d.]+)/.exec(t)[1]);

test('5 V peak sine: both RMS meters read 3.536', async ({ page }) => {
  const w = watchErrors(page);
  await openWith(page, 'analog.html', { 'bn-al-free': AC(SET({ dmm: 'acv' })) });
  await expect(page.locator('#myHost .a-digits.big')).toHaveText(/3\.53[4-7] V~/, { timeout: 10000 });
  // 3.536/15 of full scale on the crowded moving-iron scale: (0.2357 − 0.1)/0.9 → −50° + 15.1°
  await expect.poll(() => needle(page, 0), { timeout: 8000 }).toBeCloseTo(-34.9, 0);
  // 3.536 mA on the 10 mA range
  await expect.poll(() => needle(page, 1), { timeout: 8000 }).toBeCloseTo(-21.9, 0);
  w.done();
});

test('true RMS of a square wave equals its peak', async ({ page }) => {
  await openWith(page, 'analog.html', { 'bn-al-free': AC(SET({ dmm: 'acv', fg: { wave: 'square', freq: 1000, amp: 2, offset: 0 } })) });
  await expect(page.locator('#myHost .a-digits.big')).toHaveText(/(1\.99\d|2\.00\d) V~/, { timeout: 10000 });
});

test('the multimeter AC range ignores DC, the moving-iron meter does not', async ({ page }) => {
  // 1 V peak sine on 2 V DC: DMM (AC-coupled) 0.707; moving iron sqrt(4 + 0.5) = 2.121
  await openWith(page, 'analog.html', { 'bn-al-free': AC(SET({ dmm: 'acv', acv: 3, fg: { wave: 'sine', freq: 1000, amp: 1, offset: 2 } })) });
  await expect(page.locator('#myHost .a-digits.big')).toHaveText(/0\.70[6-8] V~/, { timeout: 10000 });
  // 2.121/3 → (0.707 − 0.1)/0.9 = 0.674 → −50 + 67.4
  await expect.poll(() => needle(page, 0), { timeout: 8000 }).toBeCloseTo(17.4, 0);
});

test('overload pins the needle and shows OVER', async ({ page }) => {
  await openWith(page, 'analog.html', { 'bn-al-free': AC(SET({ acv: 3 })) });
  await expect(page.locator('#myHost .a-dial-over').first()).toHaveClass(/on/, { timeout: 10000 });
  await expect.poll(() => needle(page, 0), { timeout: 8000 }).toBeGreaterThan(50);
});

test('ohms: 4.7 k reads 4.7 k with the power off, an open part reads OL', async ({ page }) => {
  const R = (extra) => ({ v: 1, parts: [{ ref: 'R1', type: 'R', holes: ['c5', 'c10'], value: 4700, ...extra }], wires: [{ a: 'dmmV', b: 'a5' }, { a: 'dmmC', b: 'a10' }], settings: SET({ power: false, dmm: 'ohm' }) });
  await openWith(page, 'analog.html', { 'bn-al-free': R({}) });
  await expect(page.locator('#myHost .a-digits.big')).toHaveText(/4\.70? kΩ/, { timeout: 10000 });
  await page.evaluate((d) => { localStorage.setItem('bn-al-free', JSON.stringify(d)); }, R({ open: true }));
  await page.reload();
  await expect(page.locator('#myHost .a-digits.big')).toHaveText(/OL/, { timeout: 10000 });
});

test('the selector switches modes from the trainer', async ({ page }) => {
  await openWith(page, 'analog.html', { 'bn-al-free': AC(SET()) });
  await page.locator('#myHost [data-act="dmm-acv"]').dispatchEvent('pointerdown');
  await expect(page.locator('#myHost [data-act="dmm-acv"]')).toHaveClass(/active/);
});

test('Realistic mode: overloading an LED burns it out', async ({ page }) => {
  const d = { v: 1, parts: [{ ref: 'R1', type: 'R', holes: ['c3', 'c5'], value: 47 }, { ref: 'D1', type: 'LED', holes: ['d5', 'd8'], color: 'red' }], wires: [{ a: 'p12', b: 'a3' }, { a: 'g0', b: 'a8' }], settings: SET({ realistic: true }) };
  await openWith(page, 'analog.html', { 'bn-al-free': d });
  await expect(page.locator('#myHost g.apart.is-burnt')).toHaveCount(1, { timeout: 10000 });
  await expect(page.locator('#myCheck')).toContainText(/burnt out/);
});

test('an LED straight across 12 V no longer stops the solver; in Realistic mode it burns out', async ({ page }) => {
  const w = watchErrors(page);
  const d = { v: 1, parts: [{ ref: 'D1', type: 'LED', holes: ['c5', 'c8'], color: 'red' }], wires: [{ a: 'p12', b: 'a5' }, { a: 'g0', b: 'a8' }], settings: SET({ realistic: true }) };
  await openWith(page, 'analog.html', { 'bn-al-free': d });
  await expect(page.locator('#myHost g.apart.is-burnt')).toHaveCount(1, { timeout: 10000 });
  w.done();
});
