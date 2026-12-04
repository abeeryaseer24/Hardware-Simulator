// Touch gate for the boards: on a phone, a locked board lets the page scroll natively.
//
// A one-finger swipe that starts moving straight away is a scroll, wherever it starts
// (on a chip, a part, a leg, a switch or an empty spot): the browser scrolls the page with
// its own momentum and the board never sees the swipe. To act on the board, touch and
// rest the finger for a moment (HOLD ms) before moving, or just tap. Pinch and two-finger
// moves still belong to the board. Unlocked boards are untouched by this gate.
//
// Turn the whole gate off by setting ENABLED to false: the boards then behave exactly as
// before (touch-action: none, page scroll emulated by the board).
import { isLocked } from './viewlock.js';

const ENABLED = true;
const HOLD = 140;   // ms a finger must rest before a drag acts on the board
const SLOP = 8;     // px a finger may wander before a gesture is decided

export function addTouchGate(board, { press, release } = {}) {
  if (!ENABLED) return;
  const s = board.svg;
  const paint = () => s.classList.toggle('is-touchscroll', isLocked());
  paint();
  document.addEventListener('viewlockchange', paint);

  const touches = new Set();
  let g = null;  // { id, x, y, t, state: 'wait' | 'board' | 'scroll' | 'ignore', act, pressed, timer }

  const decide = (x, y) => {
    if (!g || g.state !== 'wait') return;
    const dx = x - g.x, dy = y - g.y;
    if (dx * dx + dy * dy < SLOP * SLOP) return;
    clearTimeout(g.timer);
    if (performance.now() - g.t >= HOLD) g.state = 'board';
    else if (Math.abs(dy) >= Math.abs(dx)) g.state = 'scroll';   // the browser takes it
    else g.state = 'ignore';                                     // a quick sideways flick: nothing
    if (g.state !== 'board' && g.pressed) { release?.(g.act); g.pressed = false; }
  };

  s.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    touches.add(e.pointerId);
    if (touches.size > 1) { if (g) { clearTimeout(g.timer); g.state = 'board'; } return; }
    if (!isLocked()) { g = null; return; }
    const act = e.target.closest?.('[data-act]')?.dataset.act || null;
    g = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), state: 'wait', act, pressed: false };
    if (act) {
      // a switch or button waits a moment, so a scroll that starts on it doesn't flip it
      e.stopImmediatePropagation();
      g.timer = setTimeout(() => { if (g?.state === 'wait') { g.pressed = true; press?.(act); } }, HOLD);
    }
  }, true);

  s.addEventListener('pointermove', (e) => {
    if (!g || e.pointerId !== g.id || touches.size > 1) return;
    decide(e.clientX, e.clientY);
    if (g.act || g.state !== 'board') e.stopImmediatePropagation();
  }, true);

  // keep a gesture the board owns from scrolling the page
  s.addEventListener('touchmove', (e) => {
    if (e.touches.length > 1) { if (e.cancelable) e.preventDefault(); return; }
    if (!g) return;
    const t = e.touches[0];
    decide(t.clientX, t.clientY);
    if ((g.state === 'board' || g.state === 'ignore') && e.cancelable) e.preventDefault();
  }, { passive: false });

  const end = (e, cancelled) => {
    if (e.pointerType !== 'touch') return;
    touches.delete(e.pointerId);
    if (!g || e.pointerId !== g.id) return;
    const d = g; g = null;
    clearTimeout(d.timer);
    if (d.act) {
      e.stopImmediatePropagation();
      if (d.pressed) release?.(d.act);
      else if (!cancelled && d.state === 'wait') { press?.(d.act); setTimeout(() => release?.(d.act), 160); }
      return;
    }
    if (!cancelled && (d.state === 'scroll' || d.state === 'ignore')) {
      // the swipe was not for the board: drop its gesture without acting on it
      e.stopImmediatePropagation();
      s.dispatchEvent(new PointerEvent('pointercancel', { pointerId: e.pointerId, pointerType: 'touch' }));
    }
  };
  s.addEventListener('pointerup', (e) => end(e, false), true);
  s.addEventListener('pointercancel', (e) => end(e, true), true);
}
