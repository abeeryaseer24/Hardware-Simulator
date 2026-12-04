// Named projects for a bench: save the board under a name with a small picture, open,
// rename, duplicate, delete, and export or import a .json file. Projects live in this
// browser's storage; a file is how a project moves to another device.
import { el, toast } from './site.js';

const key = (kind) => 'bn-projects-' + kind;
export function listProjects(kind) { try { return JSON.parse(localStorage.getItem(key(kind)) || '[]'); } catch { return []; } }
function store(kind, list) {
  try { localStorage.setItem(key(kind), JSON.stringify(list)); return true; }
  catch { toast('Not enough storage left on this device. Export some projects to files and delete them here.', 'bad'); return false; }
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const when = (t) => new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const safeName = (s) => (s || 'project').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'project';

export function saveProject(kind, name, data, thumb) {
  const list = listProjects(kind);
  const now = Date.now();
  const same = list.find(p => p.name.toLowerCase() === name.toLowerCase());
  if (same) Object.assign(same, { data, thumb, updated: now });
  else list.unshift({ id: uid(), name, created: now, updated: now, thumb, data });
  return store(kind, list) ? (same || list[0]) : null;
}

export function exportFile(kind, name, data) {
  const blob = new Blob([JSON.stringify({ app: 'benchnote', kind, name, version: 1, saved: new Date().toISOString(), data }, null, 1)], { type: 'application/json' });
  const a = el('a', { href: URL.createObjectURL(blob), download: `${safeName(name)}.benchnote.json` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
export function parseFile(kind, text) {
  const f = JSON.parse(text);
  if (f?.app !== 'benchnote' || !f.data) throw new Error('This is not a Benchnote project file.');
  if (f.kind !== kind) throw new Error(`This file is a ${f.kind} project; open it in the ${f.kind === 'digital' ? 'Digital' : 'Analog'} Lab.`);
  return f;
}

// the toolbar button and its dialog
export function projectsButton({ kind, getData, loadData, thumb, isEmpty }) {
  const btn = el('button', { type: 'button', title: 'Save this board under a name, open saved boards, or move them as files', class: 'tb-proj',
    html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h6l2 2h8v12H4z"/></svg><span>Projects</span>' });
  btn.addEventListener('click', () => openDialog({ kind, getData, loadData, thumb, isEmpty }));
  return btn;
}

function openDialog({ kind, getData, loadData, thumb, isEmpty }) {
  const dlg = el('dialog', { class: 'proj-dlg', 'aria-label': 'Projects' });
  const name = el('input', { class: 'input', placeholder: 'Name, e.g. RC filter lab 3', maxlength: 60, 'aria-label': 'Project name' });
  const list = el('div', { class: 'proj-list' });
  const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true });
  const close = () => { dlg.close(); dlg.remove(); };
  function paint() {
    const items = listProjects(kind);
    list.replaceChildren(...(items.length ? items.map(p => el('div', { class: 'proj-item' },
      el('img', { class: 'proj-thumb', src: p.thumb || '', alt: '' }),
      el('div', { class: 'proj-meta' }, el('b', {}, p.name), el('span', {}, `saved ${when(p.updated)}`)),
      el('div', { class: 'proj-acts' },
        el('button', { class: 'btn btn--sm btn--primary', onclick: () => {
          if (!isEmpty() && !confirm(`Open "${p.name}"? It replaces the board you have now.`)) return;
          loadData(structuredClone(p.data)); toast(`Opened "${p.name}".`, 'ok'); close();
        } }, 'Open'),
        el('button', { class: 'btn btn--sm', onclick: () => {
          const n = prompt('New name', p.name)?.trim();
          if (!n) return; const all = listProjects(kind); const q = all.find(x => x.id === p.id); if (q) { q.name = n; store(kind, all); paint(); }
        } }, 'Rename'),
        el('button', { class: 'btn btn--sm', onclick: () => {
          const all = listProjects(kind); const i = all.findIndex(x => x.id === p.id);
          let n = p.name + ' copy', k = 2; while (all.some(x => x.name === n)) n = `${p.name} copy ${k++}`;
          all.splice(i + 1, 0, { ...structuredClone(p), id: uid(), name: n, created: Date.now(), updated: Date.now() });
          if (store(kind, all)) paint();
        } }, 'Duplicate'),
        el('button', { class: 'btn btn--sm', onclick: () => exportFile(kind, p.name, p.data) }, 'Export'),
        el('button', { class: 'btn btn--sm btn--ghost proj-del', onclick: () => {
          if (!confirm(`Delete "${p.name}" from this device? This cannot be undone. Export it first if you want to keep a copy.`)) return;
          store(kind, listProjects(kind).filter(x => x.id !== p.id)); paint();
        } }, 'Delete'))))
      : [el('p', { class: 'hint' }, 'No saved projects yet. Name the board above and press Save.')]));
  }
  function save() {
    const n = name.value.trim();
    if (!n) { name.focus(); toast('Give the project a name first.'); return; }
    const exists = listProjects(kind).some(p => p.name.toLowerCase() === n.toLowerCase());
    if (exists && !confirm(`Replace the saved project "${n}" with this board?`)) return;
    const data = getData();
    if (saveProject(kind, n, data, thumb(data))) { toast(`Saved "${n}" on this device.`, 'ok'); name.value = ''; paint(); }
  }
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
  file.addEventListener('change', async () => {
    const f = file.files?.[0]; file.value = '';
    if (!f) return;
    try {
      const p = parseFile(kind, await f.text());
      const saved = saveProject(kind, p.name || f.name.replace(/\..*$/, ''), p.data, thumb(p.data));
      if (saved) { toast(`Imported "${saved.name}". Press Open to put it on the board.`, 'ok'); paint(); }
    } catch (err) { toast(err.message || 'That file could not be read.', 'bad'); }
  });
  dlg.append(
    el('div', { class: 'proj-head' }, el('h2', {}, 'Projects'), el('button', { class: 'btn btn--sm btn--ghost', 'aria-label': 'Close', onclick: close }, 'Close')),
    el('div', { class: 'proj-save' }, name, el('button', { class: 'btn btn--primary', onclick: save }, 'Save this board')),
    list,
    el('div', { class: 'proj-foot' },
      el('button', { class: 'btn btn--sm', onclick: () => file.click() }, 'Import a file'),
      el('button', { class: 'btn btn--sm', onclick: () => exportFile(kind, 'board ' + new Date().toISOString().slice(0, 10), getData()) }, 'Export this board'),
      file),
    el('p', { class: 'hint' }, 'Projects are kept in this browser on this device. Export a file to keep a backup or to open the project on another device.'));
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  document.body.append(dlg);
  paint();
  dlg.showModal();
}

// a small picture of a board: the case, the breadboard, wires as lines and parts as blocks
export function thumbSVG({ w, h, board, wires, parts }) {
  const L = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#1c2a30"/>`,
    `<rect x="${board.x}" y="${board.y}" width="${board.w}" height="${board.h}" fill="#e9e4d6"/>`];
  for (const [a, b, c] of wires) L.push(`<line x1="${a.x | 0}" y1="${a.y | 0}" x2="${b.x | 0}" y2="${b.y | 0}" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`);
  for (const p of parts) L.push(`<rect x="${p.x | 0}" y="${p.y | 0}" width="${Math.max(10, p.w) | 0}" height="${Math.max(10, p.h) | 0}" fill="${p.c}"/>`);
  L.push('</svg>');
  return 'data:image/svg+xml,' + encodeURIComponent(L.join(''));
}
