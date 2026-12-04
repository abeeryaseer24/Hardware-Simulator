// Interactive anatomy: a figure whose parts carry data-part="id", numbered badges on the
// figure, and a list of the same parts. Tap a part (on the figure or in the list) to see
// what it is, what it does, where it sits and what it connects to. "Hide names" turns the
// list into a self-test: name each numbered part, then reveal.
import { el } from '../shared/site.js';

export function anatomyViewer({ figure, parts, extraToggles = [], prompt = 'Tap any part of the transformer, or a name in the list, to see what it does.' }) {
  const root = el('div', { class: 'an' });
  const ids = Object.keys(parts);
  let sel = null, hideNames = false;

  const card = el('div', { class: 'an-card', 'aria-live': 'polite' });
  const list = el('ol', { class: 'an-list' });
  const btns = ids.map((id, i) => {
    const b = el('button', { type: 'button', class: 'an-item', onclick: () => pick(sel === id ? null : id) },
      el('span', { class: 'an-n' }, String(i + 1)), el('span', { class: 'an-name' }, parts[id].name));
    list.append(el('li', {}, b));
    return b;
  });
  const namesBtn = el('button', { type: 'button', class: 'btn btn--sm', 'aria-pressed': 'false', onclick: () => {
    hideNames = !hideNames; root.classList.toggle('is-quiz', hideNames);
    namesBtn.setAttribute('aria-pressed', String(hideNames));
    namesBtn.textContent = hideNames ? 'Show names' : 'Hide names';
  } }, 'Hide names');
  const tools = el('div', { class: 'an-tools' }, namesBtn, ...extraToggles);

  function pick(id) {
    sel = id;
    figure.querySelectorAll('[data-part]').forEach(n => n.classList.toggle('is-sel', n.dataset.part === id));
    figure.classList.toggle('has-sel', !!id);
    btns.forEach((b, i) => b.setAttribute('aria-pressed', String(ids[i] === id)));
    if (!id) {
      card.replaceChildren(el('p', { class: 'an-empty' }, prompt));
      return;
    }
    const p = parts[id];
    const row = (k, v) => v ? el('div', { class: 'an-row' }, el('dt', {}, k), el('dd', {}, v)) : null;
    card.replaceChildren(
      el('p', { class: 'an-kicker' }, `Part ${ids.indexOf(id) + 1}`),
      el('h3', {}, p.name),
      el('dl', {}, row('Function', p.fn), row('Location', p.where), row('Connections', p.connects), row('Construction', p.build)));
  }

  figure.addEventListener('click', (e) => {
    const n = e.target.closest('[data-part]');
    pick(n ? (sel === n.dataset.part ? null : n.dataset.part) : null);
  });
  // badges: numbered markers placed on the figure from each part's badge position
  const NS = 'http://www.w3.org/2000/svg';
  const badges = document.createElementNS(NS, 'g');
  ids.forEach((id, i) => {
    const [x, y] = parts[id].badge;
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'an-badge'); g.dataset.part = id;
    g.innerHTML = `<circle cx="${x}" cy="${y}" r="11"/><text x="${x}" y="${y + 4}" text-anchor="middle">${i + 1}</text>`;
    badges.append(g);
  });
  figure.append(badges);

  root.append(el('div', { class: 'an-fig' }, figure, tools), el('div', { class: 'an-side' }, card, list));
  pick(null);
  return root;
}
