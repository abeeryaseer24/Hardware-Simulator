// The K-map solver gives the textbook minimal forms.
const { test, expect } = require('@playwright/test');

test('default 4-variable map simplifies to B′D′ + BD', async ({ page }) => {
  await page.goto('kmap.html');
  // complemented letters are drawn with an overline span
  const html = await page.locator('#sopOut').innerHTML();
  expect(html).toContain('<span class="olb">B</span><span class="olb">D</span> + BD');
});

test('odd minterms of 3 variables give F = C', async ({ page }) => {
  await page.goto('kmap.html#n=3&v=ABC&m=1.3.5.7&d=');
  await expect(page.locator('#sopOut')).toHaveText(/^\s*(F\s*=\s*)?C\s*$/);
});

test('clicking a cell changes the result', async ({ page }) => {
  await page.goto('kmap.html#n=2&v=AB&m=3&d=');
  await expect(page.locator('#sopOut')).toContainText('AB');
  await page.locator('.km-cell[data-m="2"]').first().click();
  await expect(page.locator('#sopOut')).toContainText('A');
  await expect(page.locator('#sopOut')).not.toContainText('B');
});
