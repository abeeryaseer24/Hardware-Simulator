// The 60-second first build: a resistor and an LED on VAR 1, then a voltage measurement.
// A small card just above the board says what to do next and moves on by itself as
// soon as the board shows the step is done.
import { el } from '../shared/site.js';
import { partHoles } from './atrainer.js';

const DONE_KEY = 'bn-tour-done';
export const tourDone = () => { try { return !!localStorage.getItem(DONE_KEY); } catch { return true; } };

export function startTour(bench, { phone = false } = {}) {
  const pane = bench.host.closest('.pane') || bench.host.parentElement;
  pane.querySelector('.coach')?.remove();
  const where = phone ? 'in the Parts list below the board' : 'in the Parts list on the right';
  const card = el('div', { class: 'coach', role: 'status', 'aria-live': 'polite' });
  bench.host.before(card); // in the page flow above the board, so it never covers the breadboard
  let step = -1, finished = false;
  const end = (done) => { try { localStorage.setItem(DONE_KEY, '1'); } catch { /* private mode */ } card.remove(); finished = true; void done; };

  function state() {
    const t = bench.t;
    if (t.dirty) t.compile();
    const n = (h) => t.nodeRoot(h);
    const R = t.parts.find(p => p.type === 'R'), D = t.parts.find(p => p.type === 'LED');
    const st = { R, D };
    if (!R || !D) return st;
    const rh = partHoles(R), dh = partHoles(D);
    const shared = rh.find(h => dh.some(k => n(k) === n(h)));
    if (!shared) return st;
    st.joined = true;
    const rFree = rh.find(h => n(h) !== n(shared));
    const dFree = dh.find(h => n(h) !== n(shared));
    st.fed = !!rFree && (n(rFree) === n('var1') || n(dFree || rFree) === n('var1'));
    st.grounded = st.fed && !!dFree && (n(dFree) === n('g0') || n(rFree) === n('g0'));
    const s = t.partState(D);
    st.lit = st.grounded && t.settings.power && (s?.I ?? 0) > 1e-3;
    st.reversed = st.grounded && !st.lit && t.settings.power;
    const [an, ca] = dh;
    st.measured = st.lit && n('dmmV') === n(an) && n('dmmC') === n(ca);
    return st;
  }
  const STEPS = [
    { ok: (s) => !!s.R, text: () => `Tap "1 kΩ" ${where}, then tap two holes on the breadboard to place the resistor.` },
    { ok: (s) => !!s.D, text: () => `Now tap "Red LED" and place it with one leg in the same five-hole strip as one end of the resistor.` },
    { ok: (s) => s.joined, text: () => 'Move the LED so one of its legs shares a strip (a column of five holes) with one end of the resistor. Holes in one strip are joined inside the board.' },
    { ok: (s) => s.fed, text: () => 'Drag a wire from the VAR 1 terminal on the power supply to a hole in the strip of the resistor\'s free end.' },
    { ok: (s) => s.grounded, text: () => 'Drag a wire from any GND terminal to a hole in the strip of the LED\'s free leg.' },
    { ok: (s) => s.lit, text: (s) => (s.reversed ? 'The circuit is complete but the LED is dark: it is in backwards. Select it and drag its legs to swap them, so the long leg (anode) goes toward the resistor.' : 'Switch the power on.') },
    { ok: (s) => s.measured, text: () => 'The LED is lit. Measure it: wire the multimeter\'s V terminal to the LED\'s anode strip (resistor side) and COM to its other leg.' },
  ];
  function update() {
    if (finished) return;
    const s = state();
    let k = STEPS.findIndex(x => !x.ok(s));
    if (k === -1) {
      const v = bench.readings?.dmm;
      card.replaceChildren(el('p', { class: 'coach-k' }, 'Done'), el('p', {}, `You built and measured your first circuit${v != null ? `: the LED drops ${v.toFixed(2)} V` : ''}. Try another LED colour or a different resistor and watch the reading change.`),
        el('div', { class: 'coach-acts' }, el('button', { class: 'btn btn--sm btn--primary', onclick: () => end(true) }, 'Finish')));
      step = STEPS.length;
      return;
    }
    if (k === step && card.childElementCount) { card.querySelector('.coach-t').textContent = STEPS[k].text(s); return; }
    step = k;
    card.replaceChildren(el('p', { class: 'coach-k' }, `First build · step ${k + 1} of ${STEPS.length}`), el('p', { class: 'coach-t' }, STEPS[k].text(s)),
      el('div', { class: 'coach-acts' }, el('button', { class: 'btn btn--sm btn--ghost', onclick: () => end(false) }, 'Skip tutorial')));
  }
  update();
  return { update, get active() { return !finished; } };
}
