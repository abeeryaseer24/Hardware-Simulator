// "How it works" overlay for the benches: gestures, shortcuts and what the instruments do.
import { el } from './site.js';

const COMMON = {
  wires: ['Wires', 'Drag from any hole or terminal to another hole or terminal. You can also tap one end, then the other. On a phone, rest your finger for a moment before you drag: a quick swipe scrolls the page instead.'],
  edit: ['Editing', 'Tap a part or wire to select it. Drag a part\'s body to move it, or drag one leg to move that end. Delete removes what is selected (the Delete key, or Delete in the bar under the board). Undo is Ctrl+Z, redo Ctrl+Y, and Esc cancels what you are placing.'],
  view: ['Moving around', 'Zoom with a pinch, Ctrl + scroll or the zoom buttons. Move the view with two fingers, or hold Space and drag. While "Locked" is on, the board stays put when you scroll the page. "Board" zooms to the breadboard and "Whole kit" shows the whole trainer.'],
  save: ['Saving', 'Your board is saved on this device as you work. Projects keeps named copies with a picture, and can export a file to move a project to another device. Share makes a link anyone can open.'],
};
const LAB = {
  analog: [
    ['Placing parts', 'Pick a part in the Parts list, then tap a hole. For a two-lead part, tap the first hole, then the second; on a phone, check the preview and press Place. Chips such as the 741 or 555 sit across the middle channel.'],
    COMMON.wires, COMMON.edit, COMMON.view,
    ['Instruments', 'The multimeter\'s selector picks DC volts, AC volts (true RMS), resistance or continuity. The AC voltmeter and AC ammeter on the bottom row are moving-iron pointer meters. Wire the scope\'s CH1 or CH2 to any point; the Scope tab has the trigger, measurements, X-Y and FFT. Analyse draws a schematic of your board, a Bode plot and part curves.'],
    ['Realistic mode', 'Off by default, so every reading matches the textbook. Turn it on for resistor and capacitor tolerances, meter accuracy and a little noise, meters that draw current from the circuit, and parts that burn out when overloaded.'],
    COMMON.save,
  ],
  digital: [
    ['Placing chips', 'Pick a chip in the Parts list and tap where it should sit: chips straddle the middle channel, pin 1 bottom-left.'],
    COMMON.wires, COMMON.edit, COMMON.view,
    ['Inputs and outputs', 'Tap a switch to flip it, press a pulser for a single clock edge, and use the clock for a steady square wave. LEDs and the 7-segment display show logic levels. "Logic levels" colours every wire by its level.'],
    COMMON.save,
  ],
};

export function helpButton({ lab, onTour }) {
  const btn = el('button', { type: 'button', title: 'How the board works: gestures, shortcuts and instruments', class: 'tb-help', 'aria-label': 'Help', html: '<span aria-hidden="true">?</span>' });
  btn.addEventListener('click', () => {
    const dlg = el('dialog', { class: 'proj-dlg help-dlg', 'aria-label': 'How it works' });
    const close = () => { dlg.close(); dlg.remove(); };
    dlg.append(
      el('div', { class: 'proj-head' }, el('h2', {}, 'How it works'), el('button', { class: 'btn btn--sm btn--ghost', onclick: close }, 'Close')),
      onTour ? el('div', { class: 'help-tour' }, el('button', { class: 'btn btn--primary', onclick: () => { close(); onTour(); } }, 'Start the 60-second tutorial'), el('span', { class: 'hint' }, 'Build and measure an LED circuit, one step at a time.')) : '',
      el('dl', { class: 'help-list' }, ...LAB[lab].flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)])));
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
    document.body.append(dlg);
    dlg.showModal();
  });
  return btn;
}
