// Mi Taller: pick a colour, then put a bow on. Nothing can go wrong here.
import { TAB, COLOR, EXTRA } from './scene.js';
import { TABS } from './logic.js';

const mid = (r) => ({ type: 'tap', x: r.x + r.w / 2, y: r.y + r.h / 2 });
const step = (text, tab, gesture, done) => ({ text, slow: 1, after: 1000, waits: true, still: true, opts: {}, setup: (g) => { g.openTab(tab); }, ready: () => true, gesture, done });
export const STEPS = [
  step('tu_cloth', 'color', () => mid(COLOR(6)), (g) => g.changes > 0),
  step('tu_bow', 'color', (g) => mid(g.tab === 'extras' ? EXTRA(0) : TAB(TABS.indexOf('extras'))), (g) => g.d.extras.includes('mono')),
];
