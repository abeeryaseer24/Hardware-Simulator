// Analog bench: the solver, the multimeter and saving.
const { test, expect } = require('@playwright/test');
const { watchErrors, openWith, DIVIDER } = require('./helpers');

test('a 1 k + 1 k divider on 5 V reads 2.500 V', async ({ page }) => {
  const w = watchErrors(page);
  await openWith(page, 'analog.html', { 'bn-al-free': DIVIDER });
  await expect(page.locator('#myHost .a-digits.big')).toHaveText(/2\.50\d V/, { timeout: 8000 });
  w.done();
});

test('the board is saved on the device and comes back after reload', async ({ page }) => {
  await openWith(page, 'analog.html', { 'bn-al-free': DIVIDER });
  await expect(page.locator('#myHost .a-digits.big')).toHaveText(/2\.50\d V/, { timeout: 8000 });
  await page.reload();
  await expect(page.locator('#myHost g.apart')).toHaveCount(2);
});

test('a reference experiment opens and runs', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('analog.html?exp=divider&view=reference');
  await expect(page.locator('#refHost g.apart').first()).toBeAttached();
  await page.waitForTimeout(800);
  w.done();
});
