// Hardware Lab page: experiments on real machines (transformers first), one tab per section.
// Address: hardware.html#<experiment>/<section>, e.g. #transformer/oc
import { mountChrome, $, el } from './shared/site.js';
import { bindSideToggle } from './shared/lab-side.js';
import { EXPERIMENTS } from './hardware/registry.js';

mountChrome('hardware');
bindSideToggle();

const side = $('#hwSide'), tabs = $('#hwTabs'), view = $('#hwView');
const cache = new Map();
let current = null;

function renderSide(activeId) {
  side.replaceChildren();
  const groups = [...new Set(EXPERIMENTS.map(e => e.group))];
  for (const g of groups) {
    side.append(el('p', { class: 'tk-cat' }, g));
    for (const e of EXPERIMENTS.filter(x => x.group === g)) {
      side.append(el('a', { class: 'tk-link hw-side-link', href: `#${e.id}`, 'aria-current': e.id === activeId ? 'page' : false },
        e.title, el('small', {}, e.sub)));
    }
  }
  side.append(el('p', { class: 'hint tk-note' }, 'These experiments use real machines, so they are learned from diagrams rather than built on the breadboard.'));
}

async function show(hash) {
  const [eid, sid] = (hash || '').replace(/^#/, '').split('/');
  const meta = EXPERIMENTS.find(e => e.id === eid) || EXPERIMENTS[0];
  if (!cache.has(meta.id)) cache.set(meta.id, (await meta.load()).default);
  const exp = cache.get(meta.id);
  const sec = exp.sections.find(s => s.id === sid) || exp.sections[0];

  if (current !== exp.id) {
    current = exp.id;
    renderSide(exp.id);
    $('#hwTitle').textContent = exp.title;
    $('#hwAim').textContent = exp.aim;
    $('#hwCrumb').textContent = exp.group;
    document.title = `${exp.title} · Hardware Lab · Benchnote`;
    tabs.replaceChildren(...exp.sections.map((s, i) => el('button', { role: 'tab', 'data-sec': s.id, 'aria-selected': 'false', onclick: () => { location.hash = `${exp.id}/${s.id}`; } },
      el('span', { class: 'num' }, String(i + 1)), s.label)));
    view.replaceChildren();
  }
  tabs.querySelectorAll('[role=tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.sec === sec.id)));
  tabs.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  // each section is built once and kept, so diagram progress survives switching tabs
  let pane = view.querySelector(`[data-pane="${sec.id}"]`);
  if (!pane) {
    pane = el('section', { class: 'hw-pane', 'data-pane': sec.id, role: 'tabpanel' }, ...sec.render());
    view.append(pane);
  }
  view.querySelectorAll('.hw-pane').forEach(p => { p.hidden = p !== pane; });
  view.scrollTop = 0;
  document.querySelector('.lab-side')?.classList.remove('is-open');
}

// printing the revision sheet: show every viva answer
addEventListener('beforeprint', () => document.querySelectorAll('.hw-qa').forEach(d => { d.open = true; }));
addEventListener('hashchange', () => show(location.hash));
show(location.hash);
