// "Analyse" panel for the user's board: a live schematic drawn from the breadboard, and
// analysis tools that run on the same circuit model.
import { el } from '../shared/site.js';
import { boardSchematic } from './liveschem.js';

export const TOOLS = [
  { id: 'schem', label: 'Schematic', render: (bench, host, opts) => host.replaceChildren(
    el('p', { class: 'hint' }, 'Drawn from your breadboard and kept in step with it. Leads with the same net name are connected. Tap a part to select it on the board.'),
    boardSchematic(bench.t, { onPick: opts.onPick, cols: Math.max(2, Math.min(4, Math.floor((host.clientWidth || 300) / 150))) })) },
];

export function analysePanel(bench, host, opts = {}) {
  let tool = TOOLS[0].id;
  const seg = el('div', { class: 'seg an-seg', role: 'group', 'aria-label': 'Analysis tool' });
  const body = el('div', { class: 'an-body' });
  function paintSeg() {
    seg.replaceChildren(...TOOLS.map(t => el('button', { 'aria-pressed': String(t.id === tool), onclick: () => { tool = t.id; paintSeg(); refresh(true); } }, t.label)));
  }
  function refresh(force) {
    if (!force && host.offsetParent === null) return;
    const t = TOOLS.find(x => x.id === tool);
    if (!force && t.live === false) return; // tools that run on demand keep their result
    t.render(bench, body, opts);
  }
  paintSeg();
  host.replaceChildren(TOOLS.length > 1 ? seg : '', body);
  return { refresh, rebuild() { paintSeg(); host.replaceChildren(TOOLS.length > 1 ? seg : '', body); refresh(true); } };
}
