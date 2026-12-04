// Named projects, export/import, the help overlay and the first-build tutorial.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const { watchErrors, openWith, DIVIDER } = require('./helpers');

test('save a named project, duplicate, rename, open and delete it', async ({ page }) => {
  const w = watchErrors(page);
  page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? 'Renamed divider' : undefined));
  await openWith(page, 'analog.html', { 'bn-al-free': DIVIDER, 'bn-tour-done': '1' });
  await page.locator('#myTools .tb-proj').click();
  const dlg = page.locator('dialog.proj-dlg');
  await dlg.getByLabel('Project name').fill('Divider lab');
  await dlg.getByRole('button', { name: 'Save this board' }).click();
  await expect(dlg.locator('.proj-item')).toHaveCount(1);
  await expect(dlg.locator('.proj-thumb')).toHaveAttribute('src', /^data:image\/svg\+xml/);
  await dlg.getByRole('button', { name: 'Duplicate' }).click();
  await expect(dlg.locator('.proj-item')).toHaveCount(2);
  await expect(dlg).toContainText('Divider lab copy');
  await dlg.getByRole('button', { name: 'Rename' }).first().click();
  await expect(dlg).toContainText('Renamed divider');
  // clear the board, then open the project again
  await dlg.getByRole('button', { name: 'Close' }).click();
  await page.locator('#myTools button[title^="Remove every"]').click();
  await expect(page.locator('#myHost g.apart')).toHaveCount(0);
  await page.locator('#myTools .tb-proj').click();
  await dlg.getByRole('button', { name: 'Open' }).first().click();
  await expect(page.locator('#myHost g.apart')).toHaveCount(2);
  await page.locator('#myTools .tb-proj').click();
  await dlg.getByRole('button', { name: 'Delete' }).first().click();
  await expect(dlg.locator('.proj-item')).toHaveCount(1);
  w.done();
});

test('export a project file and import it back', async ({ page }, info) => {
  await openWith(page, 'analog.html', { 'bn-al-free': DIVIDER, 'bn-tour-done': '1' });
  await page.locator('#myTools .tb-proj').click();
  const dlg = page.locator('dialog.proj-dlg');
  const [dl] = await Promise.all([page.waitForEvent('download'), dlg.getByRole('button', { name: 'Export this board' }).click()]);
  const file = info.outputPath('board.json');
  await dl.saveAs(file);
  const json = JSON.parse(fs.readFileSync(file, 'utf8'));
  expect(json.app).toBe('benchnote'); expect(json.kind).toBe('analog'); expect(json.data.parts.length).toBe(2);
  await dlg.locator('input[type=file]').setInputFiles(file);
  await expect(dlg.locator('.proj-item')).toHaveCount(1);
  // a digital file is refused in the analog lab
  const bad = info.outputPath('digital.json');
  fs.writeFileSync(bad, JSON.stringify({ ...json, kind: 'digital' }));
  await dlg.locator('input[type=file]').setInputFiles(bad);
  await expect(page.locator('body')).toContainText('open it in the Digital Lab');
});

test('digital lab has projects too', async ({ page }) => {
  await page.goto('digital.html');
  await page.locator('#myTools .tb-proj').click();
  const dlg = page.locator('dialog.proj-dlg');
  await dlg.getByLabel('Project name').fill('Half adder');
  await dlg.getByRole('button', { name: 'Save this board' }).click();
  await expect(dlg.locator('.proj-item')).toHaveCount(1);
});

test('help overlay opens from the toolbar @phone', async ({ page }) => {
  await openWith(page, 'analog.html', { 'bn-tour-done': '1' });
  await page.locator('#myTools .tb-help').click();
  await expect(page.locator('dialog.help-dlg')).toContainText('Moving around');
});

test('first-build tutorial: steps advance as the board is built, and it finishes', async ({ page }) => {
  const w = watchErrors(page);
  page.on('dialog', (d) => d.accept());
  await page.goto('analog.html');
  const coach = page.locator('.coach');
  await expect(coach).toContainText('step 1 of 7');
  const S = DIVIDER.settings;
  const R = { ref: 'R1', type: 'R', holes: ['c5', 'c10'], value: 1000 };
  const D = { ref: 'D1', type: 'LED', holes: ['d10', 'd14'], color: 'red' };
  const stages = [
    [{ parts: [R], wires: [] }, 'step 2 of 7'],
    [{ parts: [R, D], wires: [] }, 'step 4 of 7'],
    [{ parts: [R, D], wires: [{ a: 'var1', b: 'a5' }] }, 'step 5 of 7'],
    [{ parts: [R, D], wires: [{ a: 'var1', b: 'a5' }, { a: 'g1', b: 'a14' }] }, 'step 7 of 7'],
    [{ parts: [R, D], wires: [{ a: 'var1', b: 'a5' }, { a: 'g1', b: 'a14' }, { a: 'dmmV', b: 'b10' }, { a: 'dmmC', b: 'b14' }] }, 'Done'],
  ];
  const dlg = page.locator('dialog.proj-dlg');
  // each stage goes onto the board through Projects → Import → Open, as a student could do
  for (const [i, [board, want]] of stages.entries()) {
    await page.locator('#myTools .tb-proj').click();
    const data = JSON.stringify({ app: 'benchnote', kind: 'analog', name: 'stage ' + i, data: { v: 1, ...board, settings: S } });
    await dlg.locator('input[type=file]').setInputFiles({ name: `stage${i}.json`, mimeType: 'application/json', buffer: Buffer.from(data) });
    await dlg.locator('.proj-item', { hasText: `stage ${i}` }).getByRole('button', { name: 'Open' }).click();
    await expect(coach).toContainText(want, { timeout: 8000 });
  }
  await expect(coach).toContainText(/drops 1\.\d\d V/, { timeout: 8000 });
  await coach.getByRole('button', { name: 'Finish' }).click();
  await expect(coach).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('bn-tour-done'))).toBe('1');
  w.done();
});

test('a reversed LED gets a hint', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('analog.html');
  await expect(page.locator('.coach')).toBeVisible();
  const dlg = page.locator('dialog.proj-dlg');
  await page.locator('#myTools .tb-proj').click();
  const data = JSON.stringify({ app: 'benchnote', kind: 'analog', name: 'rev', data: { v: 1, parts: [{ ref: 'R1', type: 'R', holes: ['c5', 'c10'], value: 1000 }, { ref: 'D1', type: 'LED', holes: ['d14', 'd10'], color: 'red' }], wires: [{ a: 'var1', b: 'a5' }, { a: 'g1', b: 'a14' }], settings: DIVIDER.settings } });
  await dlg.locator('input[type=file]').setInputFiles({ name: 'rev.json', mimeType: 'application/json', buffer: Buffer.from(data) });
  await dlg.getByRole('button', { name: 'Open' }).click();
  await expect(page.locator('.coach')).toContainText('in backwards', { timeout: 8000 });
});
