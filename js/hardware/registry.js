// Hardware experiments that cannot be built on a breadboard: transformers and machines.
// To add one, write a module like transformer.js (id, title, group, sub, aim, sections)
// and list it here. The page builds the side list, tabs and links from this list.
export const EXPERIMENTS = [
  { id: 'transformer', title: 'Single-phase transformer', group: 'Transformers', sub: 'Anatomy · OC · SC · polarity', load: () => import('./transformer.js') },
];
