// Shared helpers for the regression specs.
const { expect } = require('@playwright/test');

// collect page errors and console errors; call done() at the end of a test
function watchErrors(page) {
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.text())) errs.push('console: ' + m.text()); });
  return { errs, done: () => expect(errs, errs.join('\n')).toEqual([]) };
}

// open a page with some localStorage already set (before any script runs)
async function openWith(page, url, store = {}) {
  await page.addInitScript((s) => {
    if (sessionStorage.getItem('__seeded')) return;
    sessionStorage.setItem('__seeded', '1');
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, store);
  await page.goto(url);
}

// a resistor divider on the analog free board: VAR 1 → R1 → R2 → GND, multimeter across R2
const DIVIDER = {
  v: 1,
  parts: [
    { ref: 'R1', type: 'R', holes: ['c5', 'c10'], value: 1000 },
    { ref: 'R2', type: 'R', holes: ['d10', 'd15'], value: 1000 },
  ],
  wires: [
    { a: 'var1', b: 'a5', color: 'red' },
    { a: 'g1', b: 'a15', color: 'black' },
    { a: 'dmmV', b: 'b10', color: 'red' },
    { a: 'dmmC', b: 'b15', color: 'black' },
  ],
  settings: { power: true, var1: 5, var2: 5, fg: { wave: 'sine', freq: 1000, amp: 1, offset: 0 }, cc: 0.005, pot: { r: 10000, pos: 0.5 }, s1: false, s2: false },
};

module.exports = { watchErrors, openWith, DIVIDER };
