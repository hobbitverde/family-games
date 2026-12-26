// Mi Taller: the design on AJ, and the tab that is open. Plain rules, no drawing.
import { CUTS, EXTRAS, PATTERNS, PIECES, START, cleanDesign, surprise, twoTone } from '../../data/clothes.js';

export const TABS = ['pieza', 'corte', 'color', 'dibujo', 'extras'];

export function createStudio({ design = START, id = null, rng = Math.random } = {}) {
  const g = {
    tab: 'pieza', part: 'c1', id, d: cleanDesign(design), changes: 0,
    openTab(name) { g.tab = name; g.part = 'c1'; },
    set(patch) { g.d = cleanDesign({ ...g.d, ...patch }); if (!twoTone(g.d)) g.part = 'c1'; g.changes++; },
    piece(i) { if (g.d.piece !== PIECES[i]) g.set({ piece: PIECES[i], cut: 0 }); },
    cut(i) { if (i < CUTS[g.d.piece].length) g.set({ cut: i }); },
    sleeve(i) { g.set({ sleeve: i }); },
    // one-piece clothes are all one colour, so both parts take it
    color(i) { g.set(twoTone(g.d) ? { [g.part]: i } : { c1: i, c2: i }); },
    pattern(i) { g.set({ pattern: PATTERNS[i] }); },
    patternColor(i) { g.set({ c3: i }); },
    extra(i) { const e = EXTRAS[i], on = g.d.extras.includes(e); g.set({ extras: on ? g.d.extras.filter((x) => x !== e) : [...g.d.extras, e] }); },
    surprise() { g.set(surprise(rng)); },
    stats: (isNew) => ({ isNew, piece: g.d.piece, extras: g.d.extras.length, bow: g.d.extras.includes('mono') }),
  };
  return g;
}
