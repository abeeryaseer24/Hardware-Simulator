// Digital bench: a switch wired to an LED lights it.
const { test, expect } = require('@playwright/test');
const { openWith } = require('./helpers');

test('switch S1 wired to L1 lights the LED when on', async ({ page }) => {
  await openWith(page, 'digital.html', { 'bn-dl-free': { v: 1, chips: [], wires: [{ a: 'sw1', b: 'led1', color: 'green' }], switches: [1, 0, 0, 0, 0, 0, 0, 0] } });
  await expect(page.locator('#myHost .led.on')).toHaveCount(1, { timeout: 8000 });
});
