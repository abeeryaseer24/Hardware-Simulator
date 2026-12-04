// Small building blocks shared by the hardware experiment pages.
import { el } from '../shared/site.js';
import { wiringViewer } from './wiring.js';

export const P = (...t) => el('p', {}, ...t);
export const card = (title, ...kids) => el('section', { class: 'hw-card' }, title ? el('h3', {}, title) : null, ...kids);
export const ol = (items) => el('ol', {}, ...items.map(i => el('li', { html: i })));
export const ul = (items) => el('ul', {}, ...items.map(i => el('li', { html: i })));
export const formula = (rows) => el('div', { class: 'hw-formulas' }, ...rows.map(([k, v]) => el('div', { class: 'hw-f' }, el('span', { html: k }), el('code', { html: v }))));
export const table = (head, rows, cls = '') => el('div', { class: 'hw-tablewrap' }, el('table', { class: 'table ' + cls },
  el('thead', {}, el('tr', {}, ...head.map(h => el('th', { html: h })))),
  el('tbody', {}, ...rows.map(r => el('tr', {}, ...r.map(c => el('td', { html: c })))))));
export const note = (html, cls = '') => el('div', { class: 'note ' + cls, html });

// a test page: wiring diagram on top, then the cards a student needs in the lab
export function testSection({ diagram, gives, why, apparatus, appTitle = 'Apparatus', steps, obs, calc, caution, extra }) {
  return [
    el('div', { class: 'hw-wiring' }, wiringViewer(diagram)),
    el('div', { class: 'hw-grid' },
      gives ? card('What it gives', ul(gives)) : null,
      why ? card('Why this way', ...why.map(t => el('p', { html: t }))) : null,
      apparatus ? card(appTitle, table(['Item', 'Type', 'Range'], apparatus), el('p', { class: 'hint' }, 'Choose ranges from your own machine\'s nameplate.')) : null,
      steps ? card('Procedure', ol(steps)) : null,
      obs ? card('Observation table', table(obs, [obs.map(() => ''), obs.map(() => ''), obs.map(() => '')], 'hw-obs')) : null,
      calc ? card('Calculations', formula(calc)) : null,
      caution ? note(caution, 'hw-caution') : null,
      ...(extra || [])),
  ];
}

// viva list with an "open all" toggle
export function vivaList(items) {
  const list = el('div', { class: 'hw-viva' }, ...items.map(([q, a], i) => el('details', { class: 'hw-qa' }, el('summary', {}, el('span', { class: 'hw-qn' }, String(i + 1).padStart(2, '0')), q), el('p', { html: a }))));
  const btn = el('button', { type: 'button', class: 'btn btn--sm', onclick: () => {
    const open = btn.textContent === 'Open all answers';
    btn.textContent = open ? 'Close all answers' : 'Open all answers';
    list.querySelectorAll('.hw-qa').forEach(d => { d.open = open; });
  } }, 'Open all answers');
  return [el('div', { class: 'hw-viva-bar' }, btn, el('button', { type: 'button', class: 'btn btn--sm', onclick: () => window.print() }, 'Print')), list];
}

// a labelled range slider that reports its value
export function slider(label, { min, max, step, value, unit = '', fmt = (v) => v }, onInput) {
  const out = el('output', { class: 'hw-sl-v' });
  const inp = el('input', { type: 'range', min, max, step, value, class: 'hw-sl', 'aria-label': label });
  const paint = () => { out.textContent = fmt(+inp.value) + (unit ? ' ' + unit : ''); };
  inp.addEventListener('input', () => { paint(); onInput(); });
  paint();
  const wrap = el('label', { class: 'hw-sl-row' }, el('span', {}, label), inp, out);
  return { wrap, get v() { return +inp.value; } };
}
