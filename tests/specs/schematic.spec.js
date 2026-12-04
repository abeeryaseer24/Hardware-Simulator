// The schematic drawn from the breadboard follows the board.
const { test, expect } = require('@playwright/test');
const { watchErrors, openWith, DIVIDER } = require('./helpers');

test('divider: schematic shows both resistors, the meter, and the right nets', async ({ page }) => {
  const w = watchErrors(page);
  await openWith(page, 'analog.html', { 'bn-al-free': DIVIDER });
  await page.locator('[data-mt="analyse"]').click();
  const pane = page.locator('#myAnalyse');
  await expect(pane.locator('.ls-item')).toHaveCount(3); // R1, R2, DMM
  const nets = pane.locator('.ls-nets');
  await expect(nets).toContainText('GND');
  await expect(nets).toContainText('VAR 1');
  // the middle node joins R1, R2 and the meter's V input
  await expect(nets.locator('tr', { hasText: 'R1.2' })).toContainText('R2.1');
  await expect(nets.locator('tr', { hasText: 'R1.2' })).toContainText('V');
  w.done();
});

test('the schematic updates when the board changes', async ({ page }) => {
  await openWith(page, 'analog.html', { 'bn-al-free': DIVIDER });
  await page.locator('[data-mt="analyse"]').click();
  await expect(page.locator('#myAnalyse .ls-item')).toHaveCount(3);
  await page.locator('#myTools button[title^="Undo"]').click(); // nothing to undo after load, so clear instead
  await page.locator('#myTools button[title^="Remove every"]').click();
  await expect(page.locator('#myAnalyse')).toContainText('Nothing on the board yet');
});

test('reference build has a schematic tab', async ({ page }) => {
  await page.goto('analog.html?exp=divider&view=reference');
  await page.locator('[data-rt="schem"]').click();
  await expect(page.locator('#refSchem .ls-item').first()).toBeVisible();
});
