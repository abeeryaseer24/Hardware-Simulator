// Phone: a swipe that starts on a switch scrolls the page instead of flipping the switch;
// a tap still flips it.
const { test, expect } = require('@playwright/test');

async function touchSwipe(page, x, y, dy) {
  const c = await page.context().newCDPSession(page);
  const pt = (yy) => [{ x, y: yy, id: 1 }];
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(y) });
  for (let i = 1; i <= 6; i++) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(y + (dy * i) / 6) });
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

test('digital board: swipe over S1 does not toggle it, a tap does @phone', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone only');
  await page.goto('digital.html');
  const sw = page.locator('#myHost [data-act="sw0"]');
  await sw.scrollIntoViewIfNeeded();
  const box = await sw.boundingBox();
  const before = await sw.getAttribute('aria-checked');
  await touchSwipe(page, box.x + box.width / 2, box.y + box.height / 2, -120);
  await page.waitForTimeout(300);
  expect(await sw.getAttribute('aria-checked')).toBe(before);
  const box2 = await sw.boundingBox();
  await page.touchscreen.tap(box2.x + box2.width / 2, box2.y + box2.height / 2);
  await expect(sw).not.toHaveAttribute('aria-checked', before);
});
