// Hardware experiments that cannot be built on a breadboard: transformers and machines.
// To add one, write a module like transformer.js (id, title, group, sub, aim, sections)
// and list it here. The page builds the side list, tabs and links from this list.
export const EXPERIMENTS = [
  { id: 'transformer', title: 'Single-phase transformer', group: 'Transformers', sub: 'Anatomy · OC · SC · polarity', load: () => import('./transformer.js') },
  { id: 'dc-motor', title: 'DC shunt motor', group: 'DC machines', sub: 'Anatomy · starter · speed · Swinburne', load: () => import('./dc.js').then(m => ({ default: m.motor })) },
  { id: 'dc-generator', title: 'DC shunt generator', group: 'DC machines', sub: 'OCC · critical resistance · load test', load: () => import('./dc.js').then(m => ({ default: m.generator })) },
];
