// Hardware Lab: every experiment and section renders; the wire-it-yourself check works.
const { test, expect } = require('@playwright/test');
const { watchErrors } = require('./helpers');

const SECTIONS = {
  transformer: ['anatomy', 'theory', 'oc', 'sc', 'polarity', 'calc', 'viva'],
  'dc-motor': ['anatomy', 'theory', 'speed', 'swinburne', 'viva'],
  'dc-generator': ['theory', 'occ', 'load', 'viva'],
};

for (const [exp, secs] of Object.entries(SECTIONS)) {
  test(`${exp}: all sections render`, async ({ page }) => {
    const w = watchErrors(page);
    for (const s of secs) {
      await page.goto(`hardware.html#${exp}/${s}`);
      await expect(page.locator(`.hw-pane[data-pane="${s}"]`)).toBeVisible();
    }
    w.done();
  });
}

test('wiring quiz: an empty answer is not accepted', async ({ page }) => {
  await page.goto('hardware.html#transformer/oc');
  const pane = page.locator('.hw-pane[data-pane="oc"]');
  await pane.getByRole('button', { name: /wire it yourself/i }).click();
  await pane.getByRole('button', { name: /^check/i }).click();
  await expect(pane).toContainText('Place some wires first');
});
