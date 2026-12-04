// Every page loads and runs its scripts without errors.
const { test, expect } = require('@playwright/test');
const { watchErrors } = require('./helpers');

const PAGES = ['index.html', 'analog.html', 'practice.html', 'digital.html', 'kmap.html', 'sandbox.html',
  'breadboard.html', 'revision.html', 'toolkit.html', 'about.html', 'hardware.html'];

for (const p of PAGES) {
  test(`${p} loads cleanly @phone`, async ({ page }) => {
    const w = watchErrors(page);
    await page.goto(p);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toBeVisible();
    await page.waitForTimeout(400);
    w.done();
  });
}

test('navigation lists every lab', async ({ page }) => {
  await page.goto('index.html');
  for (const name of ['Digital Lab', 'Analog Lab', 'Hardware Lab']) await expect(page.locator('nav').getByText(name, { exact: true }).first()).toBeAttached();
});
